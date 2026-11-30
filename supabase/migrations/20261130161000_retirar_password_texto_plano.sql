-- Empresa Talento — retirar contraseñas en texto plano
-- Aplicar DESPUÉS de 20261130160000_acceso_y_perfiles.sql
--
-- Las contraseñas que hubiera en public.candidatos hay que darlas por
-- comprometidas: estaban en texto plano y el navegador las comparaba.
-- Esta migración NO las copia a ningún sitio. Las borra y archiva el resto
-- (nombre, correo, teléfono, zona, tarifa) para poder rehacer la ficha
-- cuando la persona elija una contraseña nueva en Supabase Auth.

do $$
begin
  if to_regclass('public.candidatos_archivo') is null then
    raise exception 'Falta aplicar antes 20261130160000_acceso_y_perfiles.sql';
  end if;
end $$;

-- 1. Archivar filas antiguas, quitando cualquier columna que parezca una clave.
do $$
declare
  r record;
  j jsonb;
  v_precio numeric;
begin
  if to_regclass('public.candidatos') is null then
    raise notice 'No existe public.candidatos. No hay filas antiguas que archivar.';
    return;
  end if;

  if exists (select 1 from public.candidatos_archivo limit 1) then
    raise notice 'candidatos_archivo ya tiene datos. No se vuelve a copiar.';
    return;
  end if;

  for r in select * from public.candidatos loop
    select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
      into j
    from jsonb_each(to_jsonb(r)) as e
    where e.key !~* '(pass|pwd|clave|contrase)';

    begin
      v_precio := nullif(coalesce(j->>'precio', j->>'price'), '')::numeric;
    exception when others then
      v_precio := null;
    end;

    insert into public.candidatos_archivo (
      email, nombre, telefono, provincia, municipio, precio, datos_originales
    ) values (
      left(coalesce(j->>'email', j->>'correo'), 320),
      left(coalesce(j->>'nombre', j->>'name'), 200),
      left(coalesce(j->>'telefono', j->>'phone', j->>'tel'), 40),
      left(coalesce(j->>'provincia', j->>'prov'), 120),
      left(coalesce(j->>'municipio', j->>'poblacion', j->>'city'), 120),
      v_precio,
      j
    );
  end loop;
end $$;

-- 2. Borrar columnas de contraseña. Si el nombre no está en la lista, no pasa nada.
do $$
declare
  col text;
begin
  if to_regclass('public.candidatos') is null then
    return;
  end if;

  for col in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'candidatos'
      and column_name ~* '(pass|pwd|clave|contrase)'
  loop
    execute format('alter table public.candidatos drop column %I', col);
    raise notice 'Columna eliminada de public.candidatos: %', col;
  end loop;
end $$;

-- 3. Cerrar la tabla vieja a la API. El editor SQL (postgres) sigue pudiendo leerla.
do $$
declare
  pol record;
begin
  if to_regclass('public.candidatos') is null then
    return;
  end if;

  execute 'alter table public.candidatos enable row level security';

  for pol in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'candidatos'
  loop
    execute format('drop policy %I on public.candidatos', pol.policyname);
  end loop;

  execute 'revoke all on table public.candidatos from public, anon, authenticated';
  execute 'comment on table public.candidatos is ''Tabla antigua cerrada. La contraseña se ha eliminado. No usar desde la web.''';
end $$;
