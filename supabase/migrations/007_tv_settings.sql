-- Our TV: its settings, changed by Yashar from his little admin page (/admin). Mariam's TV
-- reads them too, and follows along live.
--
--   tv_settings: one row per setting, a name and its value.
--     'slides' → which slides are switched off, e.g. {"cosy": false}. A slide that isn't
--                listed is on, so with no row at all every slide shows.
--     (A new kind of setting, like an event that takes the TV over, is just a new row here.)
--
--   profiles.is_admin: who may change the TV's settings. Just Yashar.
--
-- We can both see the settings; only the admin can change them. Only people with a row in
-- public.profiles (just the two of us) can see anything at all.
--
-- Needs 001_profiles.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

-- Who's the admin. Nobody can change this from the app (profiles has no update policy).
alter table public.profiles add column if not exists is_admin boolean not null default false;
update public.profiles set is_admin = (display_name = 'Yashar');

create table if not exists public.tv_settings (
  key text primary key check (key ~ '^[a-z][a-z_]{0,39}$'),
  value jsonb not null default '{}'::jsonb check (pg_column_size(value) < 20000),
  updated_at timestamptz not null default now(),
  -- who changed it last (filled in by itself, below)
  updated_by uuid references public.profiles (id) on delete set null
);

-- Fill in when, and by whom, a setting was last changed.
create or replace function public.tv_settings_touch()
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

drop trigger if exists tv_settings_touch on public.tv_settings;
create trigger tv_settings_touch
  before insert or update on public.tv_settings
  for each row execute function public.tv_settings_touch();

alter table public.tv_settings enable row level security;

revoke all on public.tv_settings from anon;
grant select, insert, update on public.tv_settings to authenticated;

drop policy if exists "tv settings: we can see them" on public.tv_settings;
create policy "tv settings: we can see them"
  on public.tv_settings for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "tv settings: the admin can add them" on public.tv_settings;
create policy "tv settings: the admin can add them"
  on public.tv_settings for insert
  to authenticated
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

drop policy if exists "tv settings: the admin can change them" on public.tv_settings;
create policy "tv settings: the admin can change them"
  on public.tv_settings for update
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_admin));

-- Live updates: when the admin switches a slide on or off, both TVs follow straight away.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tv_settings'
     )
  then
    alter publication supabase_realtime add table public.tv_settings;
  end if;
end $$;

-- Shows who's who: Yashar should say true, Mariam false.
select display_name, is_admin from public.profiles order by display_name;
