-- RABIT 10 · Archivos. "documents" es privado; el primer nivel de la ruta es el dueño
-- (id del usuario para repartidores, id del negocio para establecimientos).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('public-media', 'public-media', true, 5242880, '{image/jpeg,image/png,image/webp}'),
  ('documents', 'documents', false, 10485760, '{image/jpeg,image/png,application/pdf}');

create function private.owns_storage_path(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select split_part(p_name, '/', 1) = auth.uid()::text or exists (
    select 1 from public.merchant_members m
    where m.merchant_id::text = split_part(p_name, '/', 1)
      and private.is_merchant_member(m.merchant_id, '{owner,manager}'));
$$;
grant execute on function private.owns_storage_path(text) to authenticated;

create policy rabit_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media' and private.owns_storage_path(name));
create policy rabit_media_select on storage.objects for select to authenticated
  using (bucket_id = 'public-media' and private.owns_storage_path(name));
create policy rabit_media_update on storage.objects for update to authenticated
  using (bucket_id = 'public-media' and private.owns_storage_path(name))
  with check (bucket_id = 'public-media' and private.owns_storage_path(name));
create policy rabit_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'public-media' and private.owns_storage_path(name));
-- Los documentos no se pueden reemplazar ni borrar una vez enviados.
create policy rabit_documents_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and private.owns_storage_path(name));
create policy rabit_documents_read on storage.objects for select to authenticated
  using (bucket_id = 'documents'
    and (private.owns_storage_path(name) or private.has_role('admin')));
