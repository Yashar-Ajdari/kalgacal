-- Our fridge: a private place for our photobooth strips.
--
-- A Storage bucket called "photobooth" that is NOT public: nobody can open a picture without
-- being logged in as one of us. Only people with a row in public.profiles (just the two of us)
-- can see, add or take down photos. Pictures are shown through private links that expire
-- after an hour.
--
-- Run once in Supabase → SQL Editor. Safe to run again.

-- The bucket: private, pictures only, at most 10 MB each (the app shrinks them first anyway).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photobooth', 'photobooth', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Who may do what (Storage keeps Row Level Security switched on for storage.objects).
drop policy if exists "photobooth: we can see our photos" on storage.objects;
create policy "photobooth: we can see our photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'photobooth'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "photobooth: we can add photos" on storage.objects;
create policy "photobooth: we can add photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'photobooth'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()))
  );

drop policy if exists "photobooth: we can take photos down" on storage.objects;
create policy "photobooth: we can take photos down"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'photobooth'
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()))
  );
