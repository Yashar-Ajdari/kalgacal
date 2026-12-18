-- Our prayers: one row for each prayer one of us has ticked off.
--
--   prayer: 0 = Fajr, 1 = Zuhr, 2 = Asr, 3 = Maghrib, 4 = Isha
--   day:    the date it was ticked for (in UK time)
--
-- Unticking a prayer deletes its row. We can both see both of our ticks, but each of us can
-- only tick or untick our own, and never for a day that hasn't come yet (UK time). Only people
-- with a row in public.profiles (just the two of us) can see anything at all.
--
-- Needs 001_profiles.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

create table if not exists public.prayers (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  prayer smallint not null check (prayer between 0 and 4),
  created_at timestamptz not null default now(),
  primary key (user_id, day, prayer)
);

-- for the month and year views, which ask for everything between two dates
create index if not exists prayers_day_idx on public.prayers (day);

alter table public.prayers enable row level security;

revoke all on public.prayers from anon;
grant select, insert, delete on public.prayers to authenticated;

drop policy if exists "prayers: we can see both of ours" on public.prayers;
create policy "prayers: we can see both of ours"
  on public.prayers for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "prayers: we can tick our own" on public.prayers;
create policy "prayers: we can tick our own"
  on public.prayers for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and day <= (now() at time zone 'Europe/London')::date
  );

drop policy if exists "prayers: we can untick our own" on public.prayers;
create policy "prayers: we can untick our own"
  on public.prayers for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Live updates: when one of us ticks a prayer, it shows up for the other straight away
-- (without this it still catches up whenever the app is opened again).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'prayers'
     )
  then
    alter publication supabase_realtime add table public.prayers;
  end if;
end $$;
