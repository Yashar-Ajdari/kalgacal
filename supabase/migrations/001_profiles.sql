-- Who's who: one row per person, with their colour (Mariam = pink, Yashar = green).
-- The app reads this to colour things like the "Welcome home" heart.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  color text not null check (color in ('pink', 'green'))
);

alter table public.profiles enable row level security;

-- Logged-in users can read both profiles. Nobody can change them from the app
-- (no insert/update/delete policies); the two rows are added once, below.
drop policy if exists "profiles are readable when logged in" on public.profiles;
create policy "profiles are readable when logged in"
  on public.profiles for select
  to authenticated
  using (true);

insert into public.profiles (id, display_name, color)
select id, 'Mariam', 'pink' from auth.users where email = 'MARIAM_EMAIL_HERE'
union all
select id, 'Yashar', 'green' from auth.users where email = 'YASHAR_EMAIL_HERE'
on conflict (id) do update
  set display_name = excluded.display_name,
      color = excluded.color;
