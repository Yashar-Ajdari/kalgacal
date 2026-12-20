-- Sharing our prayers: whether each of us has chosen to share their prayer tracker with the
-- other ("Share with wife" / "Share with husband" in the tracker). Off unless turned on: no
-- row means not shared.
--
--   user_id: whose choice it is
--   shared:  true = the other one of us can see their prayers
--
-- We can both read both choices (the app needs to know whether to show the other's prayers),
-- but each of us can only ever change our own. Only people with a row in public.profiles
-- (just the two of us) can see or change anything at all.
--
-- Needs 001_profiles.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

create table if not exists public.prayer_sharing (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  shared boolean not null default false
);

alter table public.prayer_sharing enable row level security;

revoke all on public.prayer_sharing from anon;
grant select, insert, update on public.prayer_sharing to authenticated;

drop policy if exists "prayer sharing: we can see both choices" on public.prayer_sharing;
create policy "prayer sharing: we can see both choices"
  on public.prayer_sharing for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "prayer sharing: I can make my own choice" on public.prayer_sharing;
create policy "prayer sharing: I can make my own choice"
  on public.prayer_sharing for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "prayer sharing: I can change my own choice" on public.prayer_sharing;
create policy "prayer sharing: I can change my own choice"
  on public.prayer_sharing for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Live updates: when one of us turns sharing on or off, the other's phone follows straight away.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'prayer_sharing'
     )
  then
    alter publication supabase_realtime add table public.prayer_sharing;
  end if;
end $$;
