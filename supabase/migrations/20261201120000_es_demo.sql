-- Candidatos de prueba: public.perfiles.es_demo.
-- El buscador lee la vista v_candidatos_publicos. Esta migración añade la
-- columna (si otra migración no la ha creado ya) y la expone en esa vista.
-- No incluye nombre, teléfono ni correo.
--
-- Pegar el archivo entero en el editor SQL de Supabase, después de
-- 20261130171000_foto_publica.sql. No forma parte del despliegue de la web.

alter table public.perfiles
  add column if not exists es_demo boolean not null default false;

comment on column public.perfiles.es_demo is
  'Perfil de prueba. El buscador muestra la etiqueta DEMO. No se puede cambiar desde la web.';

create or replace function public.proteger_privilegios_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- En el editor SQL no hay JWT: se puede marcar es_admin y es_demo.
  -- Desde la web (anon / authenticated) nadie cambia rol, es_admin ni es_demo.
  if auth.role() in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then
      new.id := old.id;
      new.rol := old.rol;
      new.es_admin := old.es_admin;
      new.es_demo := old.es_demo;
    elsif tg_op = 'INSERT' then
      new.es_admin := false;
      new.es_demo := false;
      if new.rol is null or new.rol not in ('candidato', 'empresa') then
        new.rol := 'candidato';
      end if;
    end if;
  end if;
  return new;
end;
$$;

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
  pc.foto_publica_ruta,
  coalesce(p.es_demo, false) as es_demo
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

comment on view public.v_candidatos_publicos is
  'Mapa y búsqueda: categoría, zona, tarifa, disponibilidad y si el perfil es de prueba. Sin nombre, teléfono ni correo.';

grant select on public.v_candidatos_publicos to anon, authenticated;

notify pgrst, 'reload schema';
