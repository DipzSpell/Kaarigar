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
-- Flat verification by the society secretary (added later; safe to re-run).
alter table public.profiles add column if not exists flat_status text not null default 'pending';
alter table public.profiles add column if not exists is_secretary boolean not null default false;
alter table public.profiles add column if not exists verified_by uuid;
alter table public.profiles add column if not exists verified_at timestamptz;
alter table public.profiles drop constraint if exists profiles_flat_status_check;
alter table public.profiles add constraint profiles_flat_status_check
  check (flat_status in ('pending', 'verified', 'rejected'));

-- Is the current user the secretary of this society?
create or replace function public.is_secretary_of(society text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid() and is_secretary and role = 'resident' and society_id = society
  );
$$;

alter table public.profiles enable row level security;
drop policy if exists "read own profile" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "secretary or team updates" on public.profiles;
create policy "read own profile"   on public.profiles for select using (
  id = auth.uid() or public.is_team() or (role = 'resident' and public.is_secretary_of(society_id))
);
create policy "create own profile" on public.profiles for insert with check (id = auth.uid());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "secretary or team updates" on public.profiles for update using (
  public.is_team() or (role = 'resident' and public.is_secretary_of(society_id))
);

-- Phone always comes from the OTP-verified auth user; role, flat and society
-- can't be changed later by the user.
create or replace function public.profiles_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.phone := regexp_replace(coalesce((select phone from auth.users where id = new.id), ''), '^\+?91', '');
    if new.flat is not null then new.flat := upper(trim(new.flat)); end if;
    if not public.is_team() then
      new.flat_status := 'pending';
      new.is_secretary := false;
      new.verified_by := null;
      new.verified_at := null;
    end if;
    return new;
  end if;

  -- UPDATE. Phone and role never change.
  new.phone := old.phone;
  new.role := old.role;
  if public.is_team() then
    if new.flat_status is distinct from old.flat_status then
      new.verified_by := auth.uid();
      new.verified_at := now();
    end if;
    return new;
  end if;

  if old.id = auth.uid() then
    -- Your own profile: only the name can change. Flat, society and
    -- verification are locked, so nobody can hop flats to vouch again.
    old.name := new.name;
    return old;
  end if;

  -- A secretary confirming a resident of their own society: only the
  -- flat status may change.
  if public.is_secretary_of(old.society_id) and old.role = 'resident' then
    old.flat_status := new.flat_status;
    old.verified_by := auth.uid();
    old.verified_at := now();
    return old;
  end if;

  raise exception 'Not allowed';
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
      'visitCharge', least(greatest(coalesce((new.live ->> 'visitCharge')::int, 0), 0), 5000),
      -- rate card: a list of at most 8 { name, price } rows
      'rates', case
        when jsonb_typeof(new.live -> 'rates') = 'array' and jsonb_array_length(new.live -> 'rates') <= 8
        then new.live -> 'rates'
        else coalesce(old.live -> 'rates', '[]'::jsonb)
      end,
      -- work photos: at most 6, and only files from the kaarigar's own folder
      'photos', case
        when jsonb_typeof(new.live -> 'photos') = 'array'
         and jsonb_array_length(new.live -> 'photos') <= 6
         and not exists (
           select 1 from jsonb_array_elements(new.live -> 'photos') p
            where (p ->> 'id') not like 'sb:avatars/' || auth.uid()::text || '/%')
        then new.live -> 'photos'
        else coalesce(old.live -> 'photos', '[]'::jsonb)
      end);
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
drop view if exists public.public_listings;
create view public.public_listings as
select id,
       data ->> 'fullName'                                       as name,
       data ->> 'trade'                                          as trade,
       coalesce(data -> 'extraTrades', '[]'::jsonb)              as extra_trades,
       data -> 'societies'                                       as societies,
       phone,
       coalesce((data ->> 'experience')::int, 0)                 as experience,
       coalesce(data ->> 'about', '')                            as about,
       coalesce((live ->> 'visitCharge')::int, (data ->> 'visitCharge')::int, 0) as visit_charge,
       coalesce((live ->> 'availableToday')::boolean, true)      as available_today,
       docs ->> 'photo'                                          as photo,
       coalesce(live -> 'rates', data -> 'rates', '[]'::jsonb)   as rates,
       coalesce(live -> 'photos', '[]'::jsonb)                   as photos,
       updated_at
  from public.applications
 where type = 'application' and status = 'approved';
grant select on public.public_listings to anon, authenticated;

-- Vouches with whether the society has confirmed that resident's flat.
-- Exposes no names or phone numbers, only a yes/no per vouch.
drop view if exists public.public_vouches;
create view public.public_vouches as
select v.worker_id,
       v.flat_number,
       v.review,
       v.created_at,
       coalesce(p.flat_status = 'verified', false) as flat_verified
  from public.vouches v
  left join public.profiles p on p.id = v.account_id;
grant select on public.public_vouches to anon, authenticated;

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

-- ---------- job requests (resident -> approved kaarigar) ----------
create table if not exists public.job_requests (
  id             uuid primary key default gen_random_uuid(),
  worker_id      text not null,
  application_id text not null references public.applications on delete cascade,
  kaarigar_id    uuid references public.profiles on delete set null,
  resident_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  resident_name  text,
  flat           text,
  society_id     text,
  contact_phone  text,  -- the resident's number, shared only once accepted
  problem        text not null check (char_length(problem) between 5 and 300),
  when_needed    text not null check (when_needed in ('today', 'tomorrow', 'week')),
  slot           text not null check (slot in ('morning', 'afternoon', 'evening')),
  photo          text,
  status         text not null default 'sent'
                 check (status in ('sent', 'accepted', 'declined', 'done', 'cancelled')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.job_requests enable row level security;
drop policy if exists "parties read requests" on public.job_requests;
drop policy if exists "residents send requests" on public.job_requests;
drop policy if exists "parties update requests" on public.job_requests;
create policy "parties read requests" on public.job_requests for select using (
  resident_id = auth.uid() or kaarigar_id = auth.uid() or public.is_team()
);
create policy "residents send requests" on public.job_requests for insert with check (
  exists (select 1 from public.profiles where id = auth.uid() and role = 'resident')
);
create policy "parties update requests" on public.job_requests for update using (
  resident_id = auth.uid() or kaarigar_id = auth.uid() or public.is_team()
);

create or replace function public.job_requests_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  me public.profiles;
  app public.applications;
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    select * into me from public.profiles where id = auth.uid();
    select * into app from public.applications
     where id = new.application_id and type = 'application' and status = 'approved';
    if app.id is null then raise exception 'Kaarigar is not listed'; end if;
    new.resident_id := me.id;
    new.resident_name := me.name;
    new.flat := me.flat;
    new.society_id := me.society_id;
    new.kaarigar_id := app.account_id;
    new.worker_id := 'a-' || app.id || '-' || coalesce(me.society_id, '');
    new.status := 'sent';
    new.contact_phone := null;
    return new;
  end if;

  if public.is_team() then return new; end if;

  -- Only the status moves; everything else stays as it was.
  if auth.uid() = old.kaarigar_id
     and ((old.status = 'sent' and new.status in ('accepted', 'declined'))
       or (old.status = 'accepted' and new.status = 'done')) then
    old.status := new.status;
    if new.status = 'accepted' then
      old.contact_phone := (select phone from public.profiles where id = old.resident_id);
    end if;
  elsif auth.uid() = old.resident_id and old.status = 'sent' and new.status = 'cancelled' then
    old.status := 'cancelled';
  else
    raise exception 'Not allowed';
  end if;
  old.updated_at := now();
  return old;
end $$;
drop trigger if exists job_requests_guard on public.job_requests;
create trigger job_requests_guard before insert or update on public.job_requests
  for each row execute function public.job_requests_guard();

-- ---------- listing analytics (views, call and WhatsApp taps) ----------
create table if not exists public.listing_events (
  id             bigint generated always as identity primary key,
  worker_id      text not null,
  application_id text not null references public.applications on delete cascade,
  kind           text not null check (kind in ('view', 'call', 'whatsapp')),
  created_at     timestamptz not null default now()
);
create index if not exists listing_events_app_time on public.listing_events (application_id, created_at);
alter table public.listing_events enable row level security;
drop policy if exists "anyone logs events" on public.listing_events;
drop policy if exists "owner reads events" on public.listing_events;
-- Is this an approved listing? Runs as the owner, because logged-out
-- visitors can't read applications themselves.
create or replace function public.is_live_listing(app_id text, listing_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.applications a
     where a.id = app_id and a.type = 'application' and a.status = 'approved'
       and listing_id like 'a-' || a.id || '-%'
  );
$$;
-- Anyone (even logged out) can log an event for an approved listing...
create policy "anyone logs events" on public.listing_events for insert to anon, authenticated with check (
  public.is_live_listing(application_id, worker_id)
);
-- ...but only that kaarigar and the team can read the numbers.
create policy "owner reads events" on public.listing_events for select using (
  public.is_team()
  or exists (select 1 from public.applications a where a.id = application_id and a.account_id = auth.uid())
);

-- ---------- add a team member ----------
-- 1. Dashboard -> Authentication -> Users -> Add user (email + password).
-- 2. Then run, with their email:
--    insert into public.team_members (user_id, name)
--    select id, 'Team member' from auth.users where email = 'you@example.com';
