-- NOT NEEDED YET: the quotes come later (the tracker doesn't show them for now).
--
-- Quotes we leave for each other on a day in the prayer tracker: a verse, a hadith, a du'a...
-- Each has its words and, if we like, where it's from (e.g. "Qur'an 94:6").
--
-- We can both read all of them, but each of us can only add or take down our own. Only people
-- with a row in public.profiles (just the two of us) can see anything at all.
--
-- Needs 003_prayers.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

create table if not exists public.prayer_quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day date not null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  source text check (source is null or char_length(source) <= 120),
  created_at timestamptz not null default now()
);

create index if not exists prayer_quotes_day_idx on public.prayer_quotes (day);

alter table public.prayer_quotes enable row level security;

drop policy if exists "prayer quotes: we can read both of ours" on public.prayer_quotes;
create policy "prayer quotes: we can read both of ours"
  on public.prayer_quotes for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "prayer quotes: we can leave our own" on public.prayer_quotes;
create policy "prayer quotes: we can leave our own"
  on public.prayer_quotes for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "prayer quotes: we can take down our own" on public.prayer_quotes;
create policy "prayer quotes: we can take down our own"
  on public.prayer_quotes for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Live updates: a quote one of us leaves shows up for the other straight away.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'prayer_quotes'
     )
  then
    alter publication supabase_realtime add table public.prayer_quotes;
  end if;
end $$;
