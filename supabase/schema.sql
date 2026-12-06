-- Kaarigar shared backend (optional). Run this in the Supabase SQL editor,
-- then put the project URL and anon key in .env as VITE_SUPABASE_URL and
-- VITE_SUPABASE_ANON_KEY. Seed kaarigar stay in src/data.js; these tables
-- hold what neighbours add on top.

create table if not exists workers (
  id           text primary key,
  name         text not null check (char_length(name) between 1 and 80),
  category_id  text not null,
  society_id   text not null,
  phone        text not null check (phone ~ '^[6-9][0-9]{9}$'),
  note         text check (char_length(note) <= 80),
  years_active int  not null default 0 check (years_active between 0 and 60),
  created_at   timestamptz not null default now()
);

create table if not exists vouches (
  id          bigint generated always as identity primary key,
  worker_id   text not null,
  flat_number text not null check (char_length(flat_number) between 1 and 20),
  review      text check (char_length(review) <= 120),
  created_at  timestamptz not null default now()
);

-- One flat vouches once per worker. Normalised so "b 402", "B-402" and
-- "b402" are the same flat.
create unique index if not exists vouches_one_per_flat
  on vouches (worker_id, upper(regexp_replace(flat_number, '[^a-zA-Z0-9]', '', 'g')));

create table if not exists reports (
  id          bigint generated always as identity primary key,
  worker_id   text not null,
  flat_number text not null check (char_length(flat_number) between 1 and 20),
  reason      text not null check (reason in ('wrong-number', 'bad', 'stopped')),
  created_at  timestamptz not null default now()
);

create unique index if not exists reports_one_per_flat
  on reports (worker_id, upper(regexp_replace(flat_number, '[^a-zA-Z0-9]', '', 'g')));

-- Anyone with the app can read and add, nobody can edit or delete.
alter table workers enable row level security;
alter table vouches enable row level security;
alter table reports enable row level security;

create policy "read workers"  on workers for select using (true);
create policy "add workers"   on workers for insert with check (true);
create policy "read vouches"  on vouches for select using (true);
create policy "add vouches"   on vouches for insert with check (true);
create policy "read reports"  on reports for select using (true);
create policy "add reports"   on reports for insert with check (true);
