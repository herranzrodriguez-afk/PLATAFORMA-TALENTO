-- Empresa Talento — catálogo de oficios y buscador.
-- Ejecutar después de las migraciones de acceso (20261130160000 en adelante).
-- El catálogo se edita en las tablas. Esta carga es la lista de partida:
-- si Javier ya cambió un nombre, este archivo NO lo pisa (solo inserta lo que falta
-- y reactiva las filas de esta lista).

alter table public.categorias add column if not exists icono text;
alter table public.subcategorias add column if not exists alias text not null default '';

alter table public.candidato_subcategorias add column if not exists experiencia text;
alter table public.candidato_subcategorias drop constraint if exists candidato_subcategorias_experiencia_chk;
alter table public.candidato_subcategorias
  add constraint candidato_subcategorias_experiencia_chk
  check (experiencia is null or experiencia in ('menos_1', 'de_1_a_3', 'mas_3'));

alter table public.perfiles_candidato add column if not exists foto_publica_ruta text;
comment on column public.perfiles_candidato.foto_publica_ruta is
  'Miniatura muy pequeña y borrosa para el buscador. La foto nítida sigue en el almacén privado.';

create table if not exists public.requisitos (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.subcategoria_requisitos (
  subcategoria_id text not null references public.subcategorias (id) on delete cascade,
  requisito_id text not null references public.requisitos (id) on delete cascade,
  primary key (subcategoria_id, requisito_id)
);

create table if not exists public.candidato_requisitos (
  user_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  subcategoria_id text not null,
  requisito_id text not null references public.requisitos (id) on delete restrict,
  primary key (user_id, subcategoria_id, requisito_id)
);

create table if not exists public.busquedas_guardadas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.perfiles_empresa (user_id) on delete cascade,
  nombre text not null,
  filtros jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
comment on table public.busquedas_guardadas is
  'Búsquedas guardadas por la empresa. Avisar cuando entre un candidato nuevo queda pendiente.';

insert into public.requisitos (id, nombre) values
  ('manipulador_alimentos', 'Carné de manipulador de alimentos'),
  ('tip', 'Tarjeta de identificación profesional (TIP)'),
  ('carne_c', 'Carné de conducir C'),
  ('carne_carretillero', 'Carné de carretillero')
on conflict (id) do update set nombre = excluded.nombre;

insert into public.categorias (id, nombre, icono, orden, activa) values
  ('hosteleria', 'Hostelería y restauración', '🍽️', 10, true),
  ('promocion', 'Promoción y trade marketing', '📣', 20, true),
  ('eventos', 'Eventos y protocolo', '🎪', 30, true),
  ('retail', 'Retail y atención al cliente', '🛍️', 40, true),
  ('logistica', 'Logística y almacén', '📦', 50, true),
  ('limpieza_mant', 'Limpieza y mantenimiento', '🧹', 60, true),
  ('recepcion_admin', 'Recepción y administración', '🛎️', 70, true),
  ('seguridad', 'Seguridad y servicios auxiliares', '🛡️', 80, true),
  ('industria', 'Industria y producción', '🏭', 90, true)
on conflict (id) do update set
  nombre = excluded.nombre,
  icono = excluded.icono,
  orden = excluded.orden,
  activa = true;

insert into public.subcategorias (id, categoria_id, nombre, alias, orden, activa) values
  ('camarero_sala', 'hosteleria', 'Camarero de sala', '', 10, true),
  ('camarero_barra', 'hosteleria', 'Camarero de barra', '', 20, true),
  ('camarero_banquetes', 'hosteleria', 'Camarero de banquetes', '', 30, true),
  ('camarero_eventos', 'hosteleria', 'Camarero de eventos', '', 40, true),
  ('barman_cocteleria', 'hosteleria', 'Barman de coctelería', 'barman cocteleria', 50, true),
  ('barman_discoteca', 'hosteleria', 'Barman de discoteca', '', 60, true),
  ('barman_eventos', 'hosteleria', 'Barman de eventos', '', 70, true),
  ('cocinero_mediterranea', 'hosteleria', 'Cocinero de cocina mediterránea', 'cocinero mediterraneo', 80, true),
  ('cocinero_italiano', 'hosteleria', 'Cocinero de cocina italiana', 'cocinero italiano', 90, true),
  ('cocinero_asiatica', 'hosteleria', 'Cocinero de cocina asiática', 'cocinero asiatico', 100, true),
  ('cocinero_colectividades', 'hosteleria', 'Cocinero de colectividades', '', 110, true),
  ('ayudante_de_cocina', 'hosteleria', 'Ayudante de cocina', '', 120, true),
  ('friegaplatos', 'hosteleria', 'Friegaplatos', '', 130, true),
  ('sumiller', 'hosteleria', 'Sumiller', '', 140, true),
  ('promotor_electronica', 'promocion', 'Promotor de electrónica', '', 10, true),
  ('promotor_telefonia', 'promocion', 'Promotor de telefonía', '', 20, true),
  ('promotor_alimentacion', 'promocion', 'Promotor de alimentación', '', 30, true),
  ('promotor_bebidas', 'promocion', 'Promotor de bebidas', '', 40, true),
  ('promotor_cosmetica', 'promocion', 'Promotor de cosmética', '', 50, true),
  ('promotor_automocion', 'promocion', 'Promotor de automoción', '', 60, true),
  ('demostrador_degustaciones', 'promocion', 'Demostrador de degustaciones', '', 70, true),
  ('demostrador_tecnologico', 'promocion', 'Demostrador de producto tecnológico', '', 80, true),
  ('demostrador_electrodomesticos', 'promocion', 'Demostrador de electrodomésticos', '', 90, true),
  ('reponedor', 'promocion', 'Reponedor', '', 100, true),
  ('merchandiser', 'promocion', 'Merchandiser', '', 110, true),
  ('gestor_punto_venta', 'promocion', 'Gestor de punto de venta', '', 120, true),
  ('azafata_congresos', 'eventos', 'Azafata/o de congresos', '', 10, true),
  ('azafata_ferias', 'eventos', 'Azafata/o de ferias', '', 20, true),
  ('azafata_protocolo', 'eventos', 'Azafata/o de protocolo', '', 30, true),
  ('azafata_deportivos', 'eventos', 'Azafata/o de eventos deportivos', '', 40, true),
  ('auxiliar_eventos', 'eventos', 'Auxiliar de eventos', '', 50, true),
  ('control_accesos', 'eventos', 'Control de accesos', '', 60, true),
  ('guardarropa', 'eventos', 'Guardarropa', '', 70, true),
  ('montaje_desmontaje', 'eventos', 'Montaje y desmontaje', '', 80, true),
  ('dependiente_moda', 'retail', 'Dependiente de moda', '', 10, true),
  ('dependiente_gran_superficie', 'retail', 'Dependiente de gran superficie', '', 20, true),
  ('dependiente_electronica', 'retail', 'Dependiente de electrónica', '', 30, true),
  ('cajero', 'retail', 'Cajero', '', 40, true),
  ('atencion_cliente', 'retail', 'Atención al cliente', '', 50, true),
  ('inventarios', 'retail', 'Inventarios', '', 60, true),
  ('mozo_almacen', 'logistica', 'Mozo de almacén', '', 10, true),
  ('carretillero', 'logistica', 'Carretillero', '', 20, true),
  ('preparador_pedidos', 'logistica', 'Preparador de pedidos (picking)', 'picking preparador', 30, true),
  ('repartidor', 'logistica', 'Repartidor', '', 40, true),
  ('conductor_furgoneta', 'logistica', 'Conductor de furgoneta', '', 50, true),
  ('conductor_c', 'logistica', 'Conductor con carné C', 'carne c camion', 60, true),
  ('limpieza_oficinas', 'limpieza_mant', 'Limpieza de oficinas', '', 10, true),
  ('limpieza_hoteles', 'limpieza_mant', 'Limpieza de hoteles', '', 20, true),
  ('limpieza_fin_obra', 'limpieza_mant', 'Limpieza de fin de obra', '', 30, true),
  ('limpieza_eventos', 'limpieza_mant', 'Limpieza de eventos', '', 40, true),
  ('camarera_pisos', 'limpieza_mant', 'Camarera/o de pisos', '', 50, true),
  ('mantenimiento_general', 'limpieza_mant', 'Mantenimiento general', '', 60, true),
  ('electricista', 'limpieza_mant', 'Electricista', '', 70, true),
  ('fontanero', 'limpieza_mant', 'Fontanero', '', 80, true),
  ('jardinero', 'limpieza_mant', 'Jardinero', '', 90, true),
  ('recepcionista_hotel', 'recepcion_admin', 'Recepcionista de hotel', '', 10, true),
  ('recepcionista_oficina', 'recepcion_admin', 'Recepcionista de oficina', '', 20, true),
  ('recepcionista_eventos', 'recepcion_admin', 'Recepcionista de eventos', '', 30, true),
  ('teleoperador', 'recepcion_admin', 'Teleoperador', '', 40, true),
  ('administrativo', 'recepcion_admin', 'Administrativo', '', 50, true),
  ('grabador_datos', 'recepcion_admin', 'Grabador de datos', '', 60, true),
  ('auxiliar_servicios', 'seguridad', 'Auxiliar de servicios', '', 10, true),
  ('conserje', 'seguridad', 'Conserje', '', 20, true),
  ('vigilante_seguridad', 'seguridad', 'Vigilante de seguridad (requiere TIP)', 'vigilante tip', 30, true),
  ('operario_produccion', 'industria', 'Operario de producción', '', 10, true),
  ('envasado_etiquetado', 'industria', 'Envasado y etiquetado', '', 20, true),
  ('control_calidad', 'industria', 'Control de calidad', '', 30, true)
on conflict (id) do update set
  categoria_id = excluded.categoria_id,
  nombre = excluded.nombre,
  alias = excluded.alias,
  orden = excluded.orden,
  activa = true;

update public.categorias set activa = false where id not in ('hosteleria', 'promocion', 'eventos', 'retail', 'logistica', 'limpieza_mant', 'recepcion_admin', 'seguridad', 'industria');
update public.subcategorias set activa = false where id not in ('camarero_sala', 'camarero_barra', 'camarero_banquetes', 'camarero_eventos', 'barman_cocteleria', 'barman_discoteca', 'barman_eventos', 'cocinero_mediterranea', 'cocinero_italiano', 'cocinero_asiatica', 'cocinero_colectividades', 'ayudante_de_cocina', 'friegaplatos', 'sumiller', 'promotor_electronica', 'promotor_telefonia', 'promotor_alimentacion', 'promotor_bebidas', 'promotor_cosmetica', 'promotor_automocion', 'demostrador_degustaciones', 'demostrador_tecnologico', 'demostrador_electrodomesticos', 'reponedor', 'merchandiser', 'gestor_punto_venta', 'azafata_congresos', 'azafata_ferias', 'azafata_protocolo', 'azafata_deportivos', 'auxiliar_eventos', 'control_accesos', 'guardarropa', 'montaje_desmontaje', 'dependiente_moda', 'dependiente_gran_superficie', 'dependiente_electronica', 'cajero', 'atencion_cliente', 'inventarios', 'mozo_almacen', 'carretillero', 'preparador_pedidos', 'repartidor', 'conductor_furgoneta', 'conductor_c', 'limpieza_oficinas', 'limpieza_hoteles', 'limpieza_fin_obra', 'limpieza_eventos', 'camarera_pisos', 'mantenimiento_general', 'electricista', 'fontanero', 'jardinero', 'recepcionista_hotel', 'recepcionista_oficina', 'recepcionista_eventos', 'teleoperador', 'administrativo', 'grabador_datos', 'auxiliar_servicios', 'conserje', 'vigilante_seguridad', 'operario_produccion', 'envasado_etiquetado', 'control_calidad');

insert into public.subcategoria_requisitos (subcategoria_id, requisito_id) values
  ('camarero_sala', 'manipulador_alimentos'),
  ('camarero_barra', 'manipulador_alimentos'),
  ('camarero_banquetes', 'manipulador_alimentos'),
  ('camarero_eventos', 'manipulador_alimentos'),
  ('barman_cocteleria', 'manipulador_alimentos'),
  ('barman_discoteca', 'manipulador_alimentos'),
  ('barman_eventos', 'manipulador_alimentos'),
  ('cocinero_mediterranea', 'manipulador_alimentos'),
  ('cocinero_italiano', 'manipulador_alimentos'),
  ('cocinero_asiatica', 'manipulador_alimentos'),
  ('cocinero_colectividades', 'manipulador_alimentos'),
  ('ayudante_de_cocina', 'manipulador_alimentos'),
  ('friegaplatos', 'manipulador_alimentos'),
  ('sumiller', 'manipulador_alimentos'),
  ('promotor_bebidas', 'manipulador_alimentos'),
  ('demostrador_degustaciones', 'manipulador_alimentos'),
  ('carretillero', 'carne_carretillero'),
  ('conductor_c', 'carne_c'),
  ('vigilante_seguridad', 'tip')
on conflict do nothing;


create or replace function public.guardar_seleccion_candidato(p_seleccion jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  elem jsonb;
  v_id text;
  v_exp text;
  req text;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if not exists (
    select 1
    from public.perfiles p
    join public.perfiles_candidato c on c.user_id = p.id
    where p.id = auth.uid() and p.rol = 'candidato'
  ) then
    raise exception 'No hay ficha de candidato';
  end if;

  delete from public.candidato_requisitos where user_id = auth.uid();
  delete from public.candidato_subcategorias where user_id = auth.uid();
  delete from public.candidato_categorias where user_id = auth.uid();

  insert into public.candidato_categorias (user_id, categoria_id)
  select auth.uid(), c.id
  from public.categorias c
  where c.activa
    and c.id in (
      select value from jsonb_array_elements_text(coalesce(p_seleccion->'categorias', '[]'::jsonb)) limit 12
    );

  if jsonb_typeof(p_seleccion->'oficios') = 'array' then
    for elem in select value from jsonb_array_elements(p_seleccion->'oficios') loop
      v_id := elem->>'id';
      v_exp := elem->>'experiencia';
      if v_exp is not null and v_exp not in ('menos_1', 'de_1_a_3', 'mas_3') then
        v_exp := null;
      end if;
      insert into public.candidato_subcategorias (user_id, subcategoria_id, experiencia)
      select auth.uid(), s.id, v_exp
      from public.subcategorias s
      join public.candidato_categorias cc
        on cc.categoria_id = s.categoria_id and cc.user_id = auth.uid()
      where s.activa and s.id = v_id
      on conflict do nothing;

      if jsonb_typeof(elem->'requisitos') = 'array' then
        for req in select value from jsonb_array_elements_text(elem->'requisitos') loop
          insert into public.candidato_requisitos (user_id, subcategoria_id, requisito_id)
          select auth.uid(), s.id, r.id
          from public.subcategorias s
          join public.subcategoria_requisitos sr on sr.subcategoria_id = s.id
          join public.requisitos r on r.id = sr.requisito_id and r.id = req
          where s.id = v_id
          on conflict do nothing;
        end loop;
      end if;
    end loop;
  end if;
end;
$$;

revoke all on function public.guardar_seleccion_candidato(jsonb) from public, anon, authenticated;
grant execute on function public.guardar_seleccion_candidato(jsonb) to authenticated;

-- Completa experiencia y requisitos declarados en el alta, cuando el correo
-- aún no tiene sesión. Las subcategorías en metadatos siguen siendo una lista
-- de códigos (la entiende la migración anterior) y el detalle va en "oficios".
create or replace function public.completar_oficios_alta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  elem jsonb;
  v_exp text;
  req text;
begin
  if coalesce(meta->>'rol', 'candidato') = 'empresa' then
    return new;
  end if;
  if jsonb_typeof(meta->'oficios') <> 'array' then
    return new;
  end if;
  if to_regclass('public.perfiles_candidato') is null then
    return new;
  end if;

  for elem in select value from jsonb_array_elements(meta->'oficios') loop
    v_exp := elem->>'experiencia';
    if v_exp is not null and v_exp not in ('menos_1', 'de_1_a_3', 'mas_3') then
      v_exp := null;
    end if;
    update public.candidato_subcategorias
      set experiencia = v_exp
    where user_id = new.id
      and subcategoria_id = elem->>'id';

    if jsonb_typeof(elem->'requisitos') = 'array' then
      for req in select value from jsonb_array_elements_text(elem->'requisitos') loop
        insert into public.candidato_requisitos (user_id, subcategoria_id, requisito_id)
        select new.id, s.id, r.id
        from public.subcategorias s
        join public.subcategoria_requisitos sr on sr.subcategoria_id = s.id
        join public.requisitos r on r.id = sr.requisito_id and r.id = req
        where s.id = elem->>'id'
        on conflict do nothing;
      end loop;
    end if;
  end loop;
  return new;
end;
$$;

drop trigger if exists on_auth_user_oficios on auth.users;
create trigger on_auth_user_oficios
  after insert on auth.users
  for each row execute function public.completar_oficios_alta();

revoke all on function public.completar_oficios_alta() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_oficios_alta() to supabase_auth_admin;
  end if;
end $$;

create or replace view public.v_candidatos_publicos
with (security_barrier = true, security_invoker = false) as
select
  pc.user_id as id,
  coalesce(cat.categorias, '{}'::text[]) as categorias,
  coalesce(sub.subcategorias, '{}'::text[]) as subcategorias,
  pc.provincia,
  pc.municipio,
  pc.latitud,
  pc.longitud,
  pc.tarifa_hora,
  pc.disponibilidad,
  pc.fechas_concretas,
  pc.fecha_inicio,
  pc.fecha_fin,
  coalesce(exp.experiencia, '{}'::jsonb) as experiencia,
  coalesce(req.requisitos, '{}'::text[]) as requisitos,
  pc.foto_publica_ruta
from public.perfiles_candidato pc
left join lateral (
  select array_agg(cc.categoria_id order by cc.categoria_id) as categorias
  from public.candidato_categorias cc
  where cc.user_id = pc.user_id
) cat on true
left join lateral (
  select array_agg(cs.subcategoria_id order by cs.subcategoria_id) as subcategorias
  from public.candidato_subcategorias cs
  where cs.user_id = pc.user_id
) sub on true
left join lateral (
  select jsonb_object_agg(cs.subcategoria_id, cs.experiencia) as experiencia
  from public.candidato_subcategorias cs
  where cs.user_id = pc.user_id and cs.experiencia is not null
) exp on true
left join lateral (
  select array_agg(distinct cr.requisito_id) as requisitos
  from public.candidato_requisitos cr
  where cr.user_id = pc.user_id
) req on true
where pc.visible_en_busqueda
  and pc.provincia is not null
  and pc.municipio is not null
  and pc.tarifa_hora is not null
  and pc.latitud is not null
  and pc.longitud is not null
offset 0;

grant select on public.v_candidatos_publicos to anon, authenticated;

alter table public.requisitos enable row level security;
alter table public.subcategoria_requisitos enable row level security;
alter table public.candidato_requisitos enable row level security;
alter table public.busquedas_guardadas enable row level security;

revoke all on public.requisitos from public, anon, authenticated;
revoke all on public.subcategoria_requisitos from public, anon, authenticated;
revoke all on public.candidato_requisitos from public, anon, authenticated;
revoke all on public.busquedas_guardadas from public, anon, authenticated;

grant select on public.requisitos to anon, authenticated;
grant select on public.subcategoria_requisitos to anon, authenticated;
grant insert, update, delete on public.requisitos to authenticated;
grant insert, update, delete on public.subcategoria_requisitos to authenticated;
grant select, insert, delete on public.candidato_requisitos to authenticated;
grant select, insert, update, delete on public.busquedas_guardadas to authenticated;

drop policy if exists "requisitos visibles" on public.requisitos;
create policy "requisitos visibles" on public.requisitos
  for select to anon, authenticated using (true);
drop policy if exists "admin escribe requisitos" on public.requisitos;
create policy "admin escribe requisitos" on public.requisitos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "vinculos de requisitos visibles" on public.subcategoria_requisitos;
create policy "vinculos de requisitos visibles" on public.subcategoria_requisitos
  for select to anon, authenticated using (true);
drop policy if exists "admin escribe vinculos" on public.subcategoria_requisitos;
create policy "admin escribe vinculos" on public.subcategoria_requisitos
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "candidato lee sus requisitos" on public.candidato_requisitos;
create policy "candidato lee sus requisitos" on public.candidato_requisitos
  for select to authenticated using (user_id = auth.uid() or public.es_admin());
drop policy if exists "candidato declara requisitos" on public.candidato_requisitos;
create policy "candidato declara requisitos" on public.candidato_requisitos
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "candidato quita requisitos" on public.candidato_requisitos;
create policy "candidato quita requisitos" on public.candidato_requisitos
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "empresa lee sus busquedas" on public.busquedas_guardadas;
create policy "empresa lee sus busquedas" on public.busquedas_guardadas
  for select to authenticated using (empresa_id = auth.uid());
drop policy if exists "empresa crea sus busquedas" on public.busquedas_guardadas;
create policy "empresa crea sus busquedas" on public.busquedas_guardadas
  for insert to authenticated with check (
    empresa_id = auth.uid()
    and exists (select 1 from public.perfiles p where p.id = auth.uid() and p.rol = 'empresa')
  );
drop policy if exists "empresa borra sus busquedas" on public.busquedas_guardadas;
create policy "empresa borra sus busquedas" on public.busquedas_guardadas
  for delete to authenticated using (empresa_id = auth.uid());
