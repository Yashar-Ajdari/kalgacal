-- The little sayings hanging from the fairy lights in our room, each on its own tiny paper
-- note. We can both hang a new one (••• menu → "Add a saying") and take one down again.
--
--   light_sayings: one row per saying.
--     text      exactly as we wrote it: never "corrected", they're ours
--     position  where it hangs along the string, left to right
--     pair_of   hangs right beside this other saying, as a pair (like the two "to be fair"s);
--               if that one's taken down, this one simply hangs on its own
--
-- Only people with a row in public.profiles (just the two of us) can see or change anything.
-- The first time it's run, it hangs up the sayings we started with.
--
-- Needs 001_profiles.sql to have been run first. Run once in Supabase → SQL Editor.
-- Safe to run again.

create table if not exists public.light_sayings (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(text) between 1 and 40 and text = btrim(text) and text !~ '[\n\r\t]'),
  position double precision not null,
  pair_of uuid references public.light_sayings (id) on delete set null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null
);

alter table public.light_sayings enable row level security;

revoke all on public.light_sayings from anon;
grant select, insert, delete on public.light_sayings to authenticated;

drop policy if exists "light sayings: we can see them" on public.light_sayings;
create policy "light sayings: we can see them"
  on public.light_sayings for select
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

drop policy if exists "light sayings: we can hang one up" on public.light_sayings;
create policy "light sayings: we can hang one up"
  on public.light_sayings for insert
  to authenticated
  with check (
    exists (select 1 from public.profiles p where p.id = (select auth.uid()))
    and created_by = (select auth.uid())
  );

drop policy if exists "light sayings: we can take one down" on public.light_sayings;
create policy "light sayings: we can take one down"
  on public.light_sayings for delete
  to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));

-- The sayings we started with (only if there aren't any yet). Spelled exactly as they are.
with first as (
  insert into public.light_sayings (text, position)
  select s.text, s.position
  from (values
    ('georgeous', 1),
    ('butt ahh', 2),
    ('mazza', 3),
    ('dem oness', 4),
    ('slay', 5),
    ('green aura', 6),
    ('brick', 7),
    ('shushh', 8),
    ('🤟', 9),
    ('to be fair though', 10),
    ('kiss', 12),
    ('ily', 13),
    ('buzz buzz', 14),
    ('nerd', 15),
    ('whatthehelly', 16),
    ('freebleed', 17),
    ('voetjevrijen', 18),
    ('JOE', 19),
    ('la dih', 20)
  ) as s (text, position)
  where not exists (select 1 from public.light_sayings)
  returning id, text
)
insert into public.light_sayings (text, position, pair_of)
select 'to be fair thought what', 11, first.id
from first
where first.text = 'to be fair though';

-- Live updates: when one of us hangs up a saying, it appears on the other's lights too.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'light_sayings'
     )
  then
    alter publication supabase_realtime add table public.light_sayings;
  end if;
end $$;

-- Shows what's hanging, left to right.
select text, pair_of is not null as beside_the_one_before from public.light_sayings order by position;
