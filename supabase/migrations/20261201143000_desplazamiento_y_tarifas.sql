-- Desplazamiento del candidato y tarifa por oficio.
-- Ejecutar DESPUÉS de 20261201120000_es_demo.sql.
-- No reescribe las filas existentes: si un oficio no tiene precio propio,
-- la vista sigue usando perfiles_candidato.tarifa_hora para ese oficio
-- y para la tarifa que ya ve el buscador.
-- No incluye nombre, teléfono ni correo.

alter table public.perfiles
  add column if not exists es_demo boolean not null default false;

alter table public.perfiles_candidato
  add column if not exists radio_desplazamiento text[] not null default '{}';

alter table public.perfiles_candidato
  drop constraint if exists perfiles_candidato_radio_chk;

alter table public.perfiles_candidato
  add constraint perfiles_candidato_radio_chk
  check (
    radio_desplazamiento <@ array['misma_ciudad', 'fuera_ciudad', 'fuera_provincia']::text[]
  );

alter table public.perfiles_candidato
  add column if not exists carnet_conducir boolean;

alter table public.perfiles_candidato
  add column if not exists coche_propio boolean;

comment on column public.perfiles_candidato.radio_desplazamiento is
  'misma_ciudad, fuera_ciudad y/o fuera_provincia. Vacío si el perfil es anterior a esta columna.';
comment on column public.perfiles_candidato.carnet_conducir is
  'Null si el candidato todavía no lo ha dicho. La web nueva guarda true o false.';
comment on column public.perfiles_candidato.coche_propio is
  'Null si el candidato todavía no lo ha dicho. La web nueva guarda true o false.';

alter table public.candidato_subcategorias
  add column if not exists tarifa_hora numeric(8, 2);

alter table public.candidato_subcategorias
  drop constraint if exists candidato_subcategorias_tarifa_chk;

alter table public.candidato_subcategorias
  add constraint candidato_subcategorias_tarifa_chk
  check (tarifa_hora is null or (tarifa_hora >= 0 and tarifa_hora <= 500));

comment on column public.candidato_subcategorias.tarifa_hora is
  'Precio por hora de este oficio. Si es null, el buscador usa la tarifa general del perfil.';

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
  v_tarifa numeric;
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
      v_tarifa := null;
      if elem ? 'tarifa' and nullif(btrim(elem->>'tarifa'), '') is not null then
        begin
          v_tarifa := (elem->>'tarifa')::numeric;
        exception when others then
          v_tarifa := null;
        end;
      end if;
      if v_tarifa is not null and (v_tarifa < 0 or v_tarifa > 500) then
        v_tarifa := null;
      end if;
      insert into public.candidato_subcategorias (user_id, subcategoria_id, experiencia, tarifa_hora)
      select auth.uid(), s.id, v_exp, v_tarifa
      from public.subcategorias s
      join public.candidato_categorias cc
        on cc.categoria_id = s.categoria_id and cc.user_id = auth.uid()
      where s.activa and s.id = v_id
      on conflict (user_id, subcategoria_id) do update
        set experiencia = excluded.experiencia,
            tarifa_hora = excluded.tarifa_hora;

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

-- Copia radio, carnet, coche y la tarifa de cada oficio cuando el alta
-- llega por el correo de confirmación y todavía no hay sesión.
create or replace function public.completar_desplazamiento_alta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  elem jsonb;
  v_tarifa numeric;
  v_radio text[];
begin
  if coalesce(meta->>'rol', 'candidato') = 'empresa' then
    return new;
  end if;
  if to_regclass('public.perfiles_candidato') is null then
    return new;
  end if;

  select coalesce(array_agg(distinct x), '{}'::text[])
    into v_radio
  from jsonb_array_elements_text(coalesce(meta->'radio_desplazamiento', '[]'::jsonb)) as t(x)
  where x in ('misma_ciudad', 'fuera_ciudad', 'fuera_provincia');

  update public.perfiles_candidato
    set radio_desplazamiento = coalesce(v_radio, '{}'::text[]),
        carnet_conducir = case
          when meta ? 'carnet_conducir' then public.meta_bool(meta, 'carnet_conducir')
          else carnet_conducir
        end,
        coche_propio = case
          when meta ? 'coche_propio' then public.meta_bool(meta, 'coche_propio')
          else coche_propio
        end
  where user_id = new.id;

  if jsonb_typeof(meta->'oficios') = 'array' then
    for elem in select value from jsonb_array_elements(meta->'oficios') loop
      v_tarifa := null;
      if elem ? 'tarifa' and nullif(btrim(elem->>'tarifa'), '') is not null then
        begin
          v_tarifa := (elem->>'tarifa')::numeric;
        exception when others then
          v_tarifa := null;
        end;
      end if;
      if v_tarifa is not null and (v_tarifa < 0 or v_tarifa > 500) then
        v_tarifa := null;
      end if;
      update public.candidato_subcategorias
        set tarifa_hora = v_tarifa
      where user_id = new.id
        and subcategoria_id = elem->>'id'
        and v_tarifa is not null;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_desplazamiento on auth.users;
create trigger on_auth_user_desplazamiento
  after insert on auth.users
  for each row execute function public.completar_desplazamiento_alta();

revoke all on function public.completar_desplazamiento_alta() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_desplazamiento_alta() to supabase_auth_admin;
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
  coalesce(tarifas.mapa, '{}'::jsonb) as tarifas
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
where pc.visible_en_busqueda
  and pc.provincia is not null
  and pc.municipio is not null
  and pc.tarifa_hora is not null
  and pc.latitud is not null
  and pc.longitud is not null
offset 0;

comment on view public.v_candidatos_publicos is
  'Búsqueda pública: oficios, zona, tarifa general y por oficio, desplazamiento y si es demo. Sin nombre, teléfono ni correo. La foto sigue siendo opcional.';

grant select on public.v_candidatos_publicos to anon, authenticated;

notify pgrst, 'reload schema';
