-- Miniatura pública y borrosa para las tarjetas del buscador.
-- La foto nítida sigue en el almacén privado candidatos-archivos.
-- Si esta consulta falla, el buscador funciona igual: la tarjeta sale sin foto.

insert into storage.buckets (id, name, public, file_size_limit)
values ('candidatos-publicos', 'candidatos-publicos', true, 512000)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit;

drop policy if exists "cualquiera ve la miniatura" on storage.objects;
create policy "cualquiera ve la miniatura"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'candidatos-publicos');

drop policy if exists "candidato sube su miniatura" on storage.objects;
create policy "candidato sube su miniatura"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'candidatos-publicos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "candidato cambia su miniatura" on storage.objects;
create policy "candidato cambia su miniatura"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'candidatos-publicos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'candidatos-publicos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
