-- Who's who: one row per person, with their colour (Yashar = green, Mariam = pink).
-- The app reads this to know whose prayers are whose, and to colour things like the
-- "Welcome home" heart.
--
-- BEFORE RUNNING: replace the two placeholders at the bottom (YASHAR_EMAIL_HERE and
-- MARIAM_EMAIL_HERE) with the email addresses we each log in with. Keep the quote marks.
-- (Do that in the SQL Editor only, so our emails never end up in the code on GitHub.)
-- Both of us need to exist in Authentication → Users first; if one of us doesn't yet, run
-- this again once they do.
--
-- Run once in Supabase → SQL Editor. Safe to run again.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  color text not null check (color in ('pink', 'green'))
);

alter table public.profiles enable row level security;

-- Logged-in users can read both profiles. Nobody can change them from the app
-- (no insert/update/delete policies); the two rows are added once, below.
revoke all on public.profiles from anon;
grant select on public.profiles to authenticated;

drop policy if exists "profiles are readable when logged in" on public.profiles;
create policy "profiles are readable when logged in"
  on public.profiles for select
  to authenticated
  using (true);

insert into public.profiles (id, display_name, color)
select id, 'Yashar', 'green' from auth.users where lower(email) = lower('YASHAR_EMAIL_HERE')
union all
select id, 'Mariam', 'pink' from auth.users where lower(email) = lower('MARIAM_EMAIL_HERE')
on conflict (id) do update
  set display_name = excluded.display_name,
      color = excluded.color;

-- Shows who's in: there should be two rows, Yashar (green) and Mariam (pink).
select p.display_name, p.color, u.email
from public.profiles p join auth.users u on u.id = p.id
order by p.display_name;
