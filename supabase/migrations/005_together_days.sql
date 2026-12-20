-- Our "together" calendar: one row for each day that has something on it, shared by both of us.
--
--   together: we were together that day (shown in blue)
--   special:  an extra special day (a red heart)
--   note:     a little journal entry, what we did (free text; lines starting "• " are a list)
--
-- We can both see and change every day. Only people with a row in public.profiles (just the
-- two of us) can see or change anything at all. Rows are never deleted from the app: a day
-- that's been cleared just has nothing on it.
--
-- Needs 001_profiles.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

create table if not exists public.together_days (
  day date primary key,
  together boolean not null default false,
  special boolean not null default false,
  note text not null default '' check (char_length(note) <= 20000),
  updated_at timestamptz not null default now(),
  -- who changed it last (filled in by itself, below)
  updated_by uuid references public.profiles (id) on delete set null
);

-- Fill in when, and by which of us, a day was last changed.
create or replace function public.together_days_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

drop trigger if exists together_days_touch on public.together_days;
create trigger together_days_touch
  before insert or update on public.together_days
  for each row execute function public.together_days_touch();

alter table public.together_days enable row level security;

revoke all on public.together_days from anon;
grant select, insert, update on public.together_days to authenticated;

drop policy if exists "together days: we can see them" on public.together_days;
create policy "together days: we can see them"
  on public.together_days for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "together days: we can add them" on public.together_days;
create policy "together days: we can add them"
  on public.together_days for insert
  to authenticated
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "together days: we can change them" on public.together_days;
create policy "together days: we can change them"
  on public.together_days for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

-- Live updates: when one of us changes a day, it shows up on the other's phone straight away
-- (without this it still catches up whenever the app is opened again).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'together_days'
     )
  then
    alter publication supabase_realtime add table public.together_days;
  end if;
end $$;
