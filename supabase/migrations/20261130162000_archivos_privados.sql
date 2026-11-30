-- Empresa Talento — fotos y CV en un almacén privado.
-- Aplicar después de las dos migraciones anteriores.
-- Cada candidato solo puede leer y subir archivos dentro de su carpeta.
-- Una empresa no puede abrir estos archivos: el contacto se desbloquea más adelante.

insert into storage.buckets (id, name, public, file_size_limit)
values ('candidatos-archivos', 'candidatos-archivos', false, 10485760)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "candidato sube sus archivos" on storage.objects;
create policy "candidato sube sus archivos"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "candidato lee sus archivos" on storage.objects;
create policy "candidato lee sus archivos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "candidato actualiza sus archivos" on storage.objects;
create policy "candidato actualiza sus archivos"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "candidato borra sus archivos" on storage.objects;
create policy "candidato borra sus archivos"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
