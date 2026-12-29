-- Idiomas del candidato e información de interés.
-- El carnet y el coche ya existían: se conservan. El radio de desplazamiento no cambia.
-- Ejecutar después de 20261229140000_disponibilidad_por_dia.sql.

alter table public.perfiles_candidato
  add column if not exists idiomas text[] not null default '{}';

alter table public.perfiles_candidato
  add column if not exists idioma_otro text;

alter table public.perfiles_candidato
  drop constraint if exists perfiles_candidato_idiomas_chk;

alter table public.perfiles_candidato
  add constraint perfiles_candidato_idiomas_chk
  check (
    idiomas <@ array[
      'castellano', 'ingles', 'frances', 'aleman', 'italiano', 'portugues',
      'chino', 'arabe', 'rumano', 'ruso',
      'catalan', 'valenciano', 'gallego', 'euskera', 'aranes', 'otro'
    ]::text[]
  );

alter table public.perfiles_candidato
  drop constraint if exists perfiles_candidato_idioma_otro_chk;

alter table public.perfiles_candidato
  add constraint perfiles_candidato_idioma_otro_chk
  check (idioma_otro is null or char_length(idioma_otro) <= 80);

comment on column public.perfiles_candidato.idiomas is
  'Idiomas que declara el candidato, incluidas las lenguas cooficiales de España y otro.';
comment on column public.perfiles_candidato.idioma_otro is
  'Texto libre si marca Otro. Vacío si no aplica.';

-- RLS: las columnas nuevas quedan cubiertas por las políticas de la fila
-- (el candidato lee y escribe la suya; el admin lee; la vista pública no expone contacto).

-- DEMO: idiomas coherentes con la provincia, y carnet/coche si aún no lo habían dicho.
update public.perfiles_candidato c
set
  idiomas = case
    when c.provincia in ('Barcelona', 'Girona', 'Lleida', 'Tarragona', 'Illes Balears', 'Baleares')
      then array['castellano', 'catalan']::text[]
    when c.provincia in ('Valencia', 'Alicante', 'Castellón', 'Castello', 'Castelló')
      then array['castellano', 'valenciano']::text[]
    when c.provincia in ('A Coruña', 'Lugo', 'Ourense', 'Pontevedra')
      then array['castellano', 'gallego']::text[]
    when c.provincia in ('Araba', 'Álava', 'Gipuzkoa', 'Guipúzcoa', 'Bizkaia', 'Vizcaya', 'Navarra')
      then array['castellano', 'euskera']::text[]
    when ((hashtext(c.user_id::text) & 2147483647) % 3) = 0
      then array['castellano', 'ingles']::text[]
    else array['castellano']::text[]
  end,
  idioma_otro = null,
  carnet_conducir = coalesce(c.carnet_conducir, ((hashtext(c.user_id::text) & 2147483647) % 2) = 0),
  coche_propio = coalesce(c.coche_propio, ((hashtext(c.user_id::text) & 2147483647) % 3) = 0)
from public.perfiles p
where p.id = c.user_id
  and p.es_demo
  and (c.idiomas is null or c.idiomas = '{}');

create or replace function public.completar_idiomas_alta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_idiomas text[];
begin
  if coalesce(meta->>'rol', 'candidato') = 'empresa' then
    return new;
  end if;
  if to_regclass('public.perfiles_candidato') is null then
    return new;
  end if;
  select coalesce(array_agg(distinct x), '{}'::text[])
    into v_idiomas
  from jsonb_array_elements_text(coalesce(meta->'idiomas', '[]'::jsonb)) as t(x)
  where x in (
    'castellano', 'ingles', 'frances', 'aleman', 'italiano', 'portugues',
    'chino', 'arabe', 'rumano', 'ruso',
    'catalan', 'valenciano', 'gallego', 'euskera', 'aranes', 'otro'
  );
  update public.perfiles_candidato
    set idiomas = coalesce(v_idiomas, '{}'::text[]),
        idioma_otro = case
          when 'otro' = any (coalesce(v_idiomas, '{}'::text[]))
            then nullif(left(btrim(coalesce(meta->>'idioma_otro', '')), 80), '')
          else null
        end
  where user_id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_idiomas on auth.users;
create trigger on_auth_user_idiomas
  after insert on auth.users
  for each row execute function public.completar_idiomas_alta();

revoke all on function public.completar_idiomas_alta() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_idiomas_alta() to supabase_auth_admin;
  end if;
end $$;

drop view if exists public.v_candidatos_publicos;

create view public.v_candidatos_publicos
with (security_barrier = true, security_invoker = false) as
select
  pc.user_id as id,
  coalesce(cat.categorias, '{}'::text[]) as categorias,
  coalesce(sub.subcategorias, '{}'::text[]) as subcategorias,
  pc.provincia,
  pc.municipio,
  pc.latitud,
  pc.longitud,
  coalesce(precio.min_oficio, pc.tarifa_hora) as tarifa_hora,
  pc.disponibilidad,
  pc.fechas_concretas,
  pc.fecha_inicio,
  pc.fecha_fin,
  coalesce(exp.experiencia, '{}'::jsonb) as experiencia,
  coalesce(req.requisitos, '{}'::text[]) as requisitos,
  pc.foto_publica_ruta,
  coalesce(p.es_demo, false) as es_demo,
  coalesce(pc.radio_desplazamiento, '{}'::text[]) as radio_desplazamiento,
  pc.carnet_conducir,
  pc.coche_propio,
  coalesce(tarifas.mapa, '{}'::jsonb) as tarifas,
  coalesce(pc.disponibilidad_estructurada, '{}'::jsonb) as disponibilidad_estructurada,
  coalesce(verif.carnes, '{}'::text[]) as carnes_verificados,
  coalesce(verif.n, 0) > 0 as verificado,
  coalesce(pc.idiomas, '{}'::text[]) as idiomas,
  pc.idioma_otro
from public.perfiles_candidato pc
join public.perfiles p on p.id = pc.user_id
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
  select min(cs.tarifa_hora) as min_oficio
  from public.candidato_subcategorias cs
  where cs.user_id = pc.user_id
    and cs.tarifa_hora is not null
) precio on true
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
left join lateral (
  select jsonb_object_agg(cs.subcategoria_id, coalesce(cs.tarifa_hora, pc.tarifa_hora)) as mapa
  from public.candidato_subcategorias cs
  where cs.user_id = pc.user_id
) tarifas on true
left join lateral (
  select array_agg(d.tipo order by d.tipo) as carnes, count(*)::int as n
  from public.documentos_candidato d
  where d.user_id = pc.user_id
    and d.estado = 'verificado'
    and d.tipo <> 'cv'
) verif on true
where pc.visible_en_busqueda
  and pc.provincia is not null
  and pc.municipio is not null
  and pc.tarifa_hora is not null
  and pc.latitud is not null
  and pc.longitud is not null
offset 0;

comment on view public.v_candidatos_publicos is
  'Búsqueda pública: oficios, zona, tarifa, disponibilidad, idiomas, carnés verificados y si es demo. Sin nombre, teléfono, correo ni archivos.';

revoke all on public.v_candidatos_publicos from public;
grant select on public.v_candidatos_publicos to anon, authenticated;

notify pgrst, 'reload schema';
