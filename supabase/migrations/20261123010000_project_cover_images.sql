-- One cover image per project. The bucket is private and enforces its own size and type limits,
-- so a browser that skips the form checks still cannot upload anything else. A cover is readable
-- by its owner and by admins at any time, and by everyone only once its project is approved, so an
-- image waiting for review is never public.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-covers',
  'project-covers',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Uploads land in a folder named after the signed-in student.
create policy "students upload their own project covers" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.can_participate()
  );

create policy "students read their own project covers" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'project-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "admins read every project cover" on storage.objects
  for select to authenticated
  using (bucket_id = 'project-covers' and public.is_admin());

create policy "visitors read approved project covers" on storage.objects
  for select
  using (
    bucket_id = 'project-covers'
    and exists (
      select 1 from public.projects p
      where p.cover_image_path = storage.objects.name and p.status = 'approved'
    )
  );

-- A student may delete an upload only while no project uses it, which cleans up after a failed
-- submission without letting anyone remove a live cover.
create policy "students remove unused project covers" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'project-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (
      select 1 from public.projects p where p.cover_image_path = storage.objects.name
    )
  );
