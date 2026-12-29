-- Catálogo de tres niveles: familia (categorias) > puesto (puestos) > especialidad (subcategorias).
-- Conserva los ids de subcategoría. Reasigna Friegaplatos y Camarera/o de pisos
-- antes de desactivarlos, sin borrar fichas.

create table if not exists public.puestos (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  categoria_id text not null references public.categorias (id) on delete restrict,
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  icono text,
  alias text not null default '',
  orden int not null default 100,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists puestos_categoria_idx
  on public.puestos (categoria_id, orden);

comment on table public.puestos is
  'Puestos de una familia. Un puesto sin especialidades se elige con su propio id, que coincide con la subcategoría hoja.';

alter table public.subcategorias add column if not exists puesto_id text;

insert into public.puestos (id, categoria_id, nombre, icono, alias, orden, activa) values
  ('camarero', 'hosteleria', 'Camarero/a', '🧑‍🍽️', 'camarero camarera', 10, true),
  ('barman', 'hosteleria', 'Barman', '🍸', 'barman coctelero', 20, true),
  ('cocinero', 'hosteleria', 'Cocinero/a', '👨‍🍳', 'cocinero cocinera', 30, true),
  ('ayudante_de_cocina', 'hosteleria', 'Ayudante de cocina', '🔪', '', 40, true),
  ('jefe_sala', 'hosteleria', 'Jefe de sala', '🎩', 'maitre jefe de sala', 50, true),
  ('sumiller', 'hosteleria', 'Sumiller', '🍷', '', 60, true),
  ('promotor', 'promocion', 'Promotor/a', '📣', 'promotor promotora', 10, true),
  ('demostrador', 'promocion', 'Demostrador/a', '🖥️', 'demostrador demostradora', 20, true),
  ('merchandiser', 'promocion', 'Merchandiser', '🛒', '', 30, true),
  ('reponedor', 'promocion', 'Reponedor/a', '📥', 'reponedor reponedora', 40, true),
  ('gestor_punto_venta', 'promocion', 'GPV - gestor de punto de venta', '📍', 'gpv gestor punto de venta', 50, true),
  ('azafata', 'eventos', 'Azafata/o', '🎗️', 'azafata azafato', 10, true),
  ('auxiliar_eventos', 'eventos', 'Auxiliar de eventos', '🎫', '', 20, true),
  ('control_accesos', 'eventos', 'Control de accesos', '🛂', '', 30, true),
  ('guardarropa', 'eventos', 'Guardarropa', '🧥', '', 40, true),
  ('montaje_desmontaje', 'eventos', 'Montaje y desmontaje', '🔧', '', 50, true),
  ('dependiente', 'retail', 'Dependiente/a', '🛍️', 'dependiente dependienta', 10, true),
  ('cajero', 'retail', 'Cajero/a', '💳', 'cajero cajera', 20, true),
  ('atencion_cliente', 'retail', 'Atención al cliente', '🎧', '', 30, true),
  ('inventarios', 'retail', 'Inventarios', '📋', '', 40, true),
  ('mozo_almacen', 'logistica', 'Mozo de almacén', '📦', '', 10, true),
  ('carretillero', 'logistica', 'Carretillero/a', '🚜', 'carretillero carretillera', 20, true),
  ('preparador_pedidos', 'logistica', 'Preparador/a de pedidos (picking)', '📝', 'picking preparador', 30, true),
  ('repartidor', 'logistica', 'Repartidor/a', '🛵', 'repartidor repartidora', 40, true),
  ('conductor', 'logistica', 'Conductor/a', '🚚', 'conductor conductora', 50, true),
  ('limpieza', 'limpieza_mant', 'Limpieza', '🧹', 'limpieza limpiador', 10, true),
  ('mantenimiento', 'limpieza_mant', 'Mantenimiento', '🛠️', '', 20, true),
  ('recepcionista', 'recepcion_admin', 'Recepcionista', '🛎️', '', 10, true),
  ('teleoperador', 'recepcion_admin', 'Teleoperador/a', '📞', 'teleoperador teleoperadora', 20, true),
  ('administrativo', 'recepcion_admin', 'Administrativo/a', '🗂️', 'administrativo administrativa', 30, true),
  ('grabador_datos', 'recepcion_admin', 'Grabador/a de datos', '⌨️', 'grabador grabadora de datos', 40, true),
  ('auxiliar_servicios', 'seguridad', 'Auxiliar de servicios', '🧰', '', 10, true),
  ('conserje', 'seguridad', 'Conserje', '🔑', '', 20, true),
  ('vigilante_seguridad', 'seguridad', 'Vigilante de seguridad (requiere TIP)', '🛡️', 'vigilante tip', 30, true),
  ('operario_produccion', 'industria', 'Operario/a de producción', '🏭', 'operario operaria de produccion', 10, true),
  ('envasado_etiquetado', 'industria', 'Envasado y etiquetado', '🏷️', '', 20, true),
  ('control_calidad', 'industria', 'Control de calidad', '✅', '', 30, true)
on conflict (id) do update set
  categoria_id = excluded.categoria_id,
  nombre = excluded.nombre,
  icono = excluded.icono,
  alias = excluded.alias,
  orden = excluded.orden,
  activa = true;

insert into public.subcategorias (id, categoria_id, puesto_id, nombre, alias, orden, activa) values
  ('camarero_sala', 'hosteleria', 'camarero', 'de sala', 'camarero de sala', 10, true),
  ('camarero_barra', 'hosteleria', 'camarero', 'de barra', 'camarero de barra', 20, true),
  ('camarero_banquetes', 'hosteleria', 'camarero', 'de banquetes', 'camarero de banquetes', 30, true),
  ('camarero_eventos', 'hosteleria', 'camarero', 'de eventos', 'camarero de eventos', 40, true),
  ('barman_cocteleria', 'hosteleria', 'barman', 'de coctelería', 'barman cocteleria', 50, true),
  ('barman_discoteca', 'hosteleria', 'barman', 'de discoteca', 'barman de discoteca', 60, true),
  ('barman_eventos', 'hosteleria', 'barman', 'de eventos', 'barman de eventos', 70, true),
  ('cocinero_mediterranea', 'hosteleria', 'cocinero', 'cocina mediterránea', 'cocinero mediterraneo', 80, true),
  ('cocinero_italiano', 'hosteleria', 'cocinero', 'italiana', 'cocinero italiano', 90, true),
  ('cocinero_asiatica', 'hosteleria', 'cocinero', 'asiática', 'cocinero asiatico', 100, true),
  ('cocinero_colectividades', 'hosteleria', 'cocinero', 'de colectividades', 'cocinero de colectividades', 110, true),
  ('ayudante_de_cocina', 'hosteleria', 'ayudante_de_cocina', 'Ayudante de cocina', '', 120, true),
  ('jefe_sala', 'hosteleria', 'jefe_sala', 'Jefe de sala', 'maitre jefe de sala', 130, true),
  ('sumiller', 'hosteleria', 'sumiller', 'Sumiller', '', 140, true),
  ('promotor_electronica', 'promocion', 'promotor', 'electrónica', '', 10, true),
  ('promotor_telefonia', 'promocion', 'promotor', 'telefonía', '', 20, true),
  ('promotor_alimentacion', 'promocion', 'promotor', 'alimentación', '', 30, true),
  ('promotor_bebidas', 'promocion', 'promotor', 'bebidas', '', 40, true),
  ('promotor_cosmetica', 'promocion', 'promotor', 'cosmética', '', 50, true),
  ('promotor_automocion', 'promocion', 'promotor', 'automoción', '', 60, true),
  ('demostrador_degustaciones', 'promocion', 'demostrador', 'degustaciones', '', 70, true),
  ('demostrador_tecnologico', 'promocion', 'demostrador', 'producto tecnológico', '', 80, true),
  ('demostrador_electrodomesticos', 'promocion', 'demostrador', 'electrodomésticos', '', 90, true),
  ('merchandiser', 'promocion', 'merchandiser', 'Merchandiser', '', 100, true),
  ('reponedor', 'promocion', 'reponedor', 'Reponedor/a', 'reponedor reponedora', 110, true),
  ('gestor_punto_venta', 'promocion', 'gestor_punto_venta', 'GPV - gestor de punto de venta', 'gpv gestor punto de venta', 120, true),
  ('azafata_congresos', 'eventos', 'azafata', 'congresos', '', 10, true),
  ('azafata_ferias', 'eventos', 'azafata', 'ferias', '', 20, true),
  ('azafata_protocolo', 'eventos', 'azafata', 'protocolo', '', 30, true),
  ('azafata_deportivos', 'eventos', 'azafata', 'eventos deportivos', '', 40, true),
  ('auxiliar_eventos', 'eventos', 'auxiliar_eventos', 'Auxiliar de eventos', '', 50, true),
  ('control_accesos', 'eventos', 'control_accesos', 'Control de accesos', '', 60, true),
  ('guardarropa', 'eventos', 'guardarropa', 'Guardarropa', '', 70, true),
  ('montaje_desmontaje', 'eventos', 'montaje_desmontaje', 'Montaje y desmontaje', '', 80, true),
  ('dependiente_moda', 'retail', 'dependiente', 'moda', '', 10, true),
  ('dependiente_gran_superficie', 'retail', 'dependiente', 'gran superficie', '', 20, true),
  ('dependiente_electronica', 'retail', 'dependiente', 'electrónica', '', 30, true),
  ('cajero', 'retail', 'cajero', 'Cajero/a', 'cajero cajera', 40, true),
  ('atencion_cliente', 'retail', 'atencion_cliente', 'Atención al cliente', '', 50, true),
  ('inventarios', 'retail', 'inventarios', 'Inventarios', '', 60, true),
  ('mozo_almacen', 'logistica', 'mozo_almacen', 'Mozo de almacén', '', 10, true),
  ('carretillero', 'logistica', 'carretillero', 'Carretillero/a', 'carretillero carretillera', 20, true),
  ('preparador_pedidos', 'logistica', 'preparador_pedidos', 'Preparador/a de pedidos (picking)', 'picking preparador', 30, true),
  ('repartidor', 'logistica', 'repartidor', 'Repartidor/a', 'repartidor repartidora', 40, true),
  ('conductor_furgoneta', 'logistica', 'conductor', 'furgoneta', 'conductor de furgoneta', 50, true),
  ('conductor_c', 'logistica', 'conductor', 'camión con carné C', 'carne c camion', 60, true),
  ('limpieza_oficinas', 'limpieza_mant', 'limpieza', 'oficinas', 'limpieza de oficinas', 10, true),
  ('limpieza_hoteles', 'limpieza_mant', 'limpieza', 'hoteles', 'limpieza de hoteles', 20, true),
  ('limpieza_fin_obra', 'limpieza_mant', 'limpieza', 'fin de obra', 'limpieza de fin de obra', 30, true),
  ('limpieza_eventos', 'limpieza_mant', 'limpieza', 'eventos', 'limpieza de eventos', 40, true),
  ('mantenimiento_general', 'limpieza_mant', 'mantenimiento', 'general', 'mantenimiento general', 50, true),
  ('electricista', 'limpieza_mant', 'mantenimiento', 'electricista', '', 60, true),
  ('fontanero', 'limpieza_mant', 'mantenimiento', 'fontanero', '', 70, true),
  ('jardinero', 'limpieza_mant', 'mantenimiento', 'jardinero', '', 80, true),
  ('recepcionista_hotel', 'recepcion_admin', 'recepcionista', 'hotel', 'recepcionista de hotel', 10, true),
  ('recepcionista_oficina', 'recepcion_admin', 'recepcionista', 'oficina', 'recepcionista de oficina', 20, true),
  ('recepcionista_eventos', 'recepcion_admin', 'recepcionista', 'eventos', 'recepcionista de eventos', 30, true),
  ('teleoperador', 'recepcion_admin', 'teleoperador', 'Teleoperador/a', 'teleoperador teleoperadora', 40, true),
  ('administrativo', 'recepcion_admin', 'administrativo', 'Administrativo/a', 'administrativo administrativa', 50, true),
  ('grabador_datos', 'recepcion_admin', 'grabador_datos', 'Grabador/a de datos', 'grabador grabadora de datos', 60, true),
  ('auxiliar_servicios', 'seguridad', 'auxiliar_servicios', 'Auxiliar de servicios', '', 10, true),
  ('conserje', 'seguridad', 'conserje', 'Conserje', '', 20, true),
  ('vigilante_seguridad', 'seguridad', 'vigilante_seguridad', 'Vigilante de seguridad (requiere TIP)', 'vigilante tip', 30, true),
  ('operario_produccion', 'industria', 'operario_produccion', 'Operario/a de producción', 'operario operaria de produccion', 10, true),
  ('envasado_etiquetado', 'industria', 'envasado_etiquetado', 'Envasado y etiquetado', '', 20, true),
  ('control_calidad', 'industria', 'control_calidad', 'Control de calidad', '', 30, true)
on conflict (id) do update set
  categoria_id = excluded.categoria_id,
  puesto_id = excluded.puesto_id,
  nombre = excluded.nombre,
  alias = excluded.alias,
  orden = excluded.orden,
  activa = true;

-- Reasigna cada ficha del oficio retirado al oficio de destino, sin perder
-- experiencia, tarifa ni requisitos. Si ya tenía el destino, se queda esa fila.
do $$
declare
  pares text[][] := array[
    array['friegaplatos', 'ayudante_de_cocina'],
    array['camarera_pisos', 'limpieza_hoteles']
  ];
  i int;
  origen text;
  destino text;
begin
  for i in 1 .. array_length(pares, 1) loop
    origen := pares[i][1];
    destino := pares[i][2];

    insert into public.candidato_subcategorias (user_id, subcategoria_id, experiencia, tarifa_hora)
    select cs.user_id, destino, cs.experiencia, cs.tarifa_hora
    from public.candidato_subcategorias cs
    where cs.subcategoria_id = origen
    on conflict (user_id, subcategoria_id) do update set
      experiencia = coalesce(public.candidato_subcategorias.experiencia, excluded.experiencia),
      tarifa_hora = coalesce(public.candidato_subcategorias.tarifa_hora, excluded.tarifa_hora);

    insert into public.candidato_requisitos (user_id, subcategoria_id, requisito_id)
    select cr.user_id, destino, cr.requisito_id
    from public.candidato_requisitos cr
    where cr.subcategoria_id = origen
      and exists (
        select 1 from public.subcategoria_requisitos sr
        where sr.subcategoria_id = destino and sr.requisito_id = cr.requisito_id
      )
    on conflict do nothing;

    insert into public.candidato_categorias (user_id, categoria_id)
    select cs.user_id, s.categoria_id
    from public.candidato_subcategorias cs
    join public.subcategorias s on s.id = destino
    where cs.subcategoria_id = destino
    on conflict do nothing;

    delete from public.candidato_requisitos where subcategoria_id = origen;
    delete from public.candidato_subcategorias where subcategoria_id = origen;

    update public.busquedas_log
      set subcategoria = destino
    where subcategoria = origen;

    update public.busquedas_guardadas bg
      set filtros = jsonb_set(
        bg.filtros,
        '{subcategorias}',
        coalesce((
          select jsonb_agg(to_jsonb(mapped.valor) order by mapped.ord)
          from (
            select distinct on (valor) valor, ord
            from (
              select
                case when elem = origen then destino else elem end as valor,
                ord
              from jsonb_array_elements_text(coalesce(bg.filtros->'subcategorias', '[]'::jsonb))
                with ordinality as t(elem, ord)
            ) bruto
            order by valor, ord
          ) mapped
        ), '[]'::jsonb)
      )
    where bg.filtros ? 'subcategorias'
      and bg.filtros->'subcategorias' @> to_jsonb(origen);
  end loop;
end $$;

update public.subcategorias
  set activa = false
where id in ('friegaplatos', 'camarera_pisos');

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
  ('jefe_sala', 'manipulador_alimentos'),
  ('sumiller', 'manipulador_alimentos'),
  ('promotor_bebidas', 'manipulador_alimentos'),
  ('demostrador_degustaciones', 'manipulador_alimentos'),
  ('carretillero', 'carne_carretillero'),
  ('conductor_c', 'carne_c'),
  ('vigilante_seguridad', 'tip')
on conflict do nothing;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'subcategorias_puesto_id_fkey'
      and conrelid = 'public.subcategorias'::regclass
  ) then
    alter table public.subcategorias
      add constraint subcategorias_puesto_id_fkey
      foreign key (puesto_id) references public.puestos (id) on delete restrict;
  end if;
end $$;

create index if not exists subcategorias_puesto_idx
  on public.subcategorias (puesto_id, orden);

alter table public.puestos enable row level security;

revoke all on public.puestos from public, anon, authenticated;
grant select on public.puestos to anon, authenticated;
grant insert, update, delete on public.puestos to authenticated;

drop policy if exists "catalogo de puestos visible" on public.puestos;
create policy "catalogo de puestos visible"
  on public.puestos for select to anon
  using (activa);
drop policy if exists "catalogo de puestos con sesion" on public.puestos;
create policy "catalogo de puestos con sesion"
  on public.puestos for select to authenticated
  using (activa or public.es_admin());
drop policy if exists "admin crea puestos" on public.puestos;
create policy "admin crea puestos"
  on public.puestos for insert to authenticated
  with check (public.es_admin());
drop policy if exists "admin actualiza puestos" on public.puestos;
create policy "admin actualiza puestos"
  on public.puestos for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());
drop policy if exists "admin borra puestos" on public.puestos;
create policy "admin borra puestos"
  on public.puestos for delete to authenticated
  using (public.es_admin());

notify pgrst, 'reload schema';
