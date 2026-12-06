-- =====================================================================
-- Kaarigar backend for Supabase.
-- Run this whole file once in: Supabase dashboard -> SQL Editor -> New query.
-- It is safe to run again (drops and recreates policies and triggers).
--
-- Who can do what (enforced here, not in the browser):
--   anyone            : read approved listings (safe columns only), vouches, reports
--   resident (login)  : vouch / report as THEIR OWN flat, recommend a kaarigar
--   kaarigar (login)  : create and update their own application, upload documents,
--                       change availability + visit charge once approved
--   team member       : read every application and document, approve / reject
-- =====================================================================

-- ---------- team ----------
create table if not exists public.team_members (
  user_id uuid primary key references auth.users on delete cascade,
  name    text
);
alter table public.team_members enable row level security;
drop policy if exists "team sees itself" on public.team_members;
create policy "team sees itself" on public.team_members for select using (user_id = auth.uid());

create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team_members where user_id = auth.uid());
$$;

-- ---------- profiles (one per logged-in user) ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  role       text not null check (role in ('resident', 'kaarigar')),
  name       text not null check (char_length(name) between 2 and 80),
  phone      text not null check (phone ~ '^[6-9][0-9]{9}$'),
  society_id text,
  flat       text check (char_length(flat) <= 20),
  created_at timestamptz not null default now(),
  constraint resident_has_flat check (role <> 'resident' or (society_id is not null and flat is not null))
);
alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
create policy "read own profile"   on public.profiles for select using (id = auth.uid() or public.is_team());
create policy "create own profile" on public.profiles for insert with check (id = auth.uid());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Phone always comes from the OTP-verified auth user; role, flat and society
-- can't be changed later by the user.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.phone := regexp_replace(coalesce((select phone from auth.users where id = new.id), ''), '^\+?91', '');
  if new.flat is not null then new.flat := upper(trim(new.flat)); end if;
  if tg_op = 'UPDATE' then
    new.role := old.role;
    -- Flat and society are locked once set, so nobody can hop flats to
    -- vouch again. Only the team can correct them.
    if not public.is_team() then
      new.flat := old.flat;
      new.society_id := old.society_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before insert or update on public.profiles
  for each row execute function public.profiles_guard();

-- ---------- applications (kaarigar applications + resident referrals) ----------
create table if not exists public.applications (
  id             text primary key,
  type           text not null check (type in ('application', 'referral')),
  account_id     uuid references public.profiles on delete set null,
  phone          text not null check (phone ~ '^[6-9][0-9]{9}$'),
  status         text not null default 'submitted'
                 check (status in ('submitted', 'in_review', 'needs_info', 'approved', 'rejected', 'invited')),
  data           jsonb not null default '{}',
  docs           jsonb not null default '{}',
  checks         jsonb not null default '{}',
  note           text not null default '',
  recommended_by jsonb,
  history        jsonb not null default '[]',
  live           jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index if not exists one_application_per_account
  on public.applications (account_id) where type = 'application';
alter table public.applications enable row level security;

drop policy if exists "read own, referred, or team" on public.applications;
drop policy if exists "kaarigar applies" on public.applications;
drop policy if exists "resident recommends" on public.applications;
drop policy if exists "owner or team updates" on public.applications;
create policy "read own, referred, or team" on public.applications for select using (
  public.is_team() or account_id = auth.uid() or (recommended_by ->> 'accountId') = auth.uid()::text
);
create policy "kaarigar applies" on public.applications for insert with check (
  type = 'application' and account_id = auth.uid()
  and exists (select 1 from public.profiles where id = auth.uid() and role = 'kaarigar')
);
create policy "resident recommends" on public.applications for insert with check (
  type = 'referral' and account_id is null
  and exists (select 1 from public.profiles where id = auth.uid() and role = 'resident')
);
create policy "owner or team updates" on public.applications for update using (
  public.is_team() or account_id = auth.uid()
);

-- Non-team users can never set status, checks or notes themselves.
create or replace function public.applications_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles;
  stamp jsonb := jsonb_build_object('at', (extract(epoch from now()) * 1000)::bigint);
begin
  new.updated_at := now();
  if public.is_team() then return new; end if;

  select * into me from public.profiles where id = auth.uid();

  if tg_op = 'INSERT' then
    new.status := 'submitted';
    new.note := '';
    if new.type = 'application' then
      new.phone := me.phone;
      new.checks := '{"phone": true}';
      new.live := jsonb_build_object('availableToday', true, 'visitCharge', new.data -> 'visitCharge');
      new.history := jsonb_build_array(stamp || '{"status":"submitted","by":"kaarigar"}');
    else
      new.checks := '{}';
      new.live := null;
      new.recommended_by := jsonb_build_object(
        'accountId', me.id, 'name', me.name, 'flat', me.flat, 'societyId', me.society_id);
      new.history := jsonb_build_array(stamp || '{"status":"submitted","by":"resident"}');
    end if;
    return new;
  end if;

  -- UPDATE by the kaarigar who owns it.
  if old.status = 'approved' then
    -- Once live, only availability and visit charge can change.
    old.live := jsonb_build_object(
      'availableToday', coalesce((new.live ->> 'availableToday')::boolean, true),
      'visitCharge', least(greatest(coalesce((new.live ->> 'visitCharge')::int, 0), 0), 5000));
    old.updated_at := now();
    return old;
  end if;
  if old.status = 'in_review' then
    raise exception 'Application is being reviewed';
  end if;
  new.id := old.id;
  new.type := old.type;
  new.account_id := old.account_id;
  new.phone := old.phone;
  new.status := 'submitted';
  new.checks := old.checks;
  new.note := old.note;
  new.recommended_by := old.recommended_by;
  new.created_at := old.created_at;
  new.history := old.history || jsonb_build_array(stamp || '{"status":"submitted","by":"kaarigar"}');
  return new;
end $$;
drop trigger if exists applications_guard on public.applications;
create trigger applications_guard before insert or update on public.applications
  for each row execute function public.applications_guard();

-- ---------- vouches ----------
create table if not exists public.vouches (
  id          bigint generated always as identity primary key,
  worker_id   text not null,
  account_id  uuid references public.profiles on delete set null,
  flat_number text not null check (char_length(flat_number) between 1 and 20),
  society_id  text,
  review      text check (char_length(review) <= 120),
  created_at  timestamptz not null default now()
);
-- Older versions of this schema had no account_id / society_id columns.
alter table public.vouches add column if not exists account_id uuid references public.profiles on delete set null;
alter table public.vouches add column if not exists society_id text;
create unique index if not exists vouches_one_per_flat
  on public.vouches (worker_id, upper(regexp_replace(flat_number, '[^a-zA-Z0-9]', '', 'g')));
alter table public.vouches enable row level security;
drop policy if exists "read vouches" on public.vouches;
drop policy if exists "add vouches" on public.vouches;
drop policy if exists "residents vouch" on public.vouches;
create policy "read vouches" on public.vouches for select using (true);
create policy "residents vouch" on public.vouches for insert with check (
  public.is_team() or exists (select 1 from public.profiles where id = auth.uid() and role = 'resident')
);

-- The flat always comes from the resident's profile, never from the request.
create or replace function public.vouches_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  if public.is_team() then return new; end if;
  select * into me from public.profiles where id = auth.uid();
  new.account_id := me.id;
  new.flat_number := me.flat;
  new.society_id := me.society_id;
  return new;
end $$;
drop trigger if exists vouches_guard on public.vouches;
create trigger vouches_guard before insert on public.vouches
  for each row execute function public.vouches_guard();

-- ---------- reports ----------
create table if not exists public.reports (
  id          bigint generated always as identity primary key,
  worker_id   text not null,
  account_id  uuid references public.profiles on delete set null,
  flat_number text not null check (char_length(flat_number) between 1 and 20),
  reason      text not null check (reason in ('wrong-number', 'bad', 'stopped')),
  created_at  timestamptz not null default now()
);
alter table public.reports add column if not exists account_id uuid references public.profiles on delete set null;
create unique index if not exists reports_one_per_flat
  on public.reports (worker_id, upper(regexp_replace(flat_number, '[^a-zA-Z0-9]', '', 'g')));
alter table public.reports enable row level security;
drop policy if exists "read reports" on public.reports;
drop policy if exists "add reports" on public.reports;
drop policy if exists "residents report" on public.reports;
create policy "read reports" on public.reports for select using (true);
create policy "residents report" on public.reports for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'resident')
);
create or replace function public.reports_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  new.account_id := me.id;
  new.flat_number := me.flat;
  return new;
end $$;
drop trigger if exists reports_guard on public.reports;
create trigger reports_guard before insert on public.reports
  for each row execute function public.reports_guard();

-- The old "neighbours add workers directly" table is no longer used:
-- kaarigar are listed only after applying and being approved.
drop table if exists public.workers;

-- ---------- approval: referrals become first vouches ----------
create or replace function public.applications_on_approve() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.type = 'application' and new.status = 'approved' and old.status is distinct from 'approved' then
    insert into public.vouches (worker_id, account_id, flat_number, society_id)
    select 'a-' || new.id || '-' || (r.recommended_by ->> 'societyId'),
           (r.recommended_by ->> 'accountId')::uuid,
           r.recommended_by ->> 'flat',
           r.recommended_by ->> 'societyId'
      from public.applications r
     where r.type = 'referral' and r.phone = new.phone
       and new.data -> 'societies' ? (r.recommended_by ->> 'societyId')
    on conflict do nothing;

    update public.applications
       set status = 'approved',
           history = history || jsonb_build_array(jsonb_build_object(
             'status', 'approved', 'by', 'team', 'note', new.id,
             'at', (extract(epoch from now()) * 1000)::bigint))
     where type = 'referral' and phone = new.phone and status <> 'approved';
  end if;
  return new;
end $$;
drop trigger if exists applications_on_approve on public.applications;
create trigger applications_on_approve after update on public.applications
  for each row execute function public.applications_on_approve();

-- ---------- public listings ----------
-- A view (runs as its owner, so it bypasses RLS on purpose) that exposes
-- ONLY the safe columns of approved applications — never documents,
-- Aadhaar, address, references or emergency contacts.
create or replace view public.public_listings as
select id,
       data ->> 'fullName'                                       as name,
       data ->> 'trade'                                          as trade,
       data -> 'societies'                                       as societies,
       phone,
       coalesce((data ->> 'experience')::int, 0)                 as experience,
       coalesce(data ->> 'about', '')                            as about,
       coalesce((live ->> 'visitCharge')::int, (data ->> 'visitCharge')::int, 0) as visit_charge,
       coalesce((live ->> 'availableToday')::boolean, true)      as available_today,
       docs ->> 'photo'                                          as photo,
       updated_at
  from public.applications
 where type = 'application' and status = 'approved';
grant select on public.public_listings to anon, authenticated;

-- ---------- storage ----------
-- avatars: public (profile photos appear on listings).
-- kyc-docs: private (Aadhaar, certificates) — owner and team only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kyc-docs', 'kyc-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

drop policy if exists "upload own files" on storage.objects;
drop policy if exists "read own docs or team" on storage.objects;
drop policy if exists "delete own files" on storage.objects;
create policy "upload own files" on storage.objects for insert to authenticated with check (
  bucket_id in ('avatars', 'kyc-docs') and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "read own docs or team" on storage.objects for select to authenticated using (
  bucket_id = 'kyc-docs' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_team())
);
create policy "delete own files" on storage.objects for delete to authenticated using (
  bucket_id in ('avatars', 'kyc-docs') and (storage.foldername(name))[1] = auth.uid()::text
);

-- ---------- add a team member ----------
-- 1. Dashboard -> Authentication -> Users -> Add user (email + password).
-- 2. Then run, with their email:
--    insert into public.team_members (user_id, name)
--    select id, 'Team member' from auth.users where email = 'you@example.com';
