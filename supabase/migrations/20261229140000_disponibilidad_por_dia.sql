-- Disponibilidad por día de la semana: franjas, todo el día y horario exacto opcional.
-- Ejecutar después de 20261228140000_rol_admin_puro.sql.
-- No borra filas. Convierte el formato antiguo (entre_semana / fin_semana y el calendario semanal).
-- Los 60 perfiles DEMO reciben datos coherentes con el formato nuevo.

create or replace function public.franjas_desde_horario(p_inicio text, p_fin text)
returns text[]
language plpgsql
immutable
as $$
declare
  ini int;
  fin int;
  cruza boolean;
  v_out text[] := '{}'::text[];
begin
  if p_inicio is null or p_fin is null or p_inicio !~ '^\d{2}:\d{2}' or p_fin !~ '^\d{2}:\d{2}' then
    return array['todo_el_dia']::text[];
  end if;
  ini := split_part(p_inicio, ':', 1)::int;
  fin := split_part(p_fin, ':', 1)::int;
  cruza := fin <= ini;
  if (not cruza and ini < 14 and fin > 6 and ini < 15) then
    v_out := array_append(v_out, 'manana'::text);
  end if;
  if (not cruza and fin > 14 and ini < 22) or (cruza and ini < 22) then
    v_out := array_append(v_out, 'tarde'::text);
  end if;
  if cruza or ini >= 22 or fin <= 6 or fin >= 23 then
    v_out := array_append(v_out, 'noche'::text);
  end if;
  if not cruza and ini <= 8 and fin >= 20 then
    return array['todo_el_dia']::text[];
  end if;
  if coalesce(array_length(v_out, 1), 0) = 0 then
    v_out := array['manana']::text[];
  end if;
  return v_out;
end;
$$;

revoke all on function public.franjas_desde_horario(text, text) from public, anon, authenticated;

create or replace function public.clave_dia_semana(p_nombre text)
returns text
language sql
immutable
as $$
  select case lower(btrim(p_nombre))
    when 'lunes' then 'lunes'
    when 'martes' then 'martes'
    when 'miércoles' then 'miercoles'
    when 'miercoles' then 'miercoles'
    when 'jueves' then 'jueves'
    when 'viernes' then 'viernes'
    when 'sábado' then 'sabado'
    when 'sabado' then 'sabado'
    when 'domingo' then 'domingo'
    else null
  end;
$$;

revoke all on function public.clave_dia_semana(text) from public, anon, authenticated;

create or replace function public.migrar_disponibilidad_estructurada(p_estructurada jsonb, p_calendario jsonb)
returns jsonb
language plpgsql
immutable
as $$
declare
  v_out jsonb := jsonb_build_object('version', 2, 'incorporacion_inmediata', false, 'dias', '{}'::jsonb);
  v_dias jsonb := '{}'::jsonb;
  v_clave text;
  v_item jsonb;
  v_franjas text[];
  v_todo boolean;
  v_inmediata boolean := false;
  v_old_dias text[];
  v_old_franjas text[];
  v_dia text;
  v_aplica boolean;
  v_nombres text[] := array['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo']::text[];
  v_cal_nombre text;
  v_cal jsonb;
begin
  if p_estructurada is not null and jsonb_typeof(p_estructurada) = 'object' then
    if coalesce((p_estructurada->>'version')::int, 0) >= 2
       and jsonb_typeof(p_estructurada->'dias') = 'object' then
      return p_estructurada;
    end if;
    v_inmediata := coalesce((p_estructurada->>'incorporacion_inmediata')::boolean, false);
    if jsonb_typeof(p_estructurada->'dias') = 'array' then
      select coalesce(array_agg(x), '{}'::text[]) into v_old_dias
      from jsonb_array_elements_text(p_estructurada->'dias') as t(x);
    end if;
    if jsonb_typeof(p_estructurada->'franjas') = 'array' then
      select coalesce(array_agg(x), '{}'::text[]) into v_old_franjas
      from jsonb_array_elements_text(p_estructurada->'franjas') as t(x)
      where x in ('manana', 'tarde', 'noche', 'todo_el_dia');
    end if;
  end if;

  if p_calendario is not null and jsonb_typeof(p_calendario) = 'object' then
    for v_cal_nombre, v_cal in select key, value from jsonb_each(p_calendario)
    loop
      v_clave := public.clave_dia_semana(v_cal_nombre);
      if v_clave is null or jsonb_typeof(v_cal) <> 'object' then
        continue;
      end if;
      v_franjas := public.franjas_desde_horario(v_cal->>'inicio', v_cal->>'fin');
      v_todo := 'todo_el_dia' = any (v_franjas);
      v_item := jsonb_build_object(
        'franjas', to_jsonb(v_franjas),
        'todo_el_dia', v_todo,
        'horario_exacto', true,
        'inicio', coalesce(nullif(v_cal->>'inicio', ''), '09:00'),
        'fin', coalesce(nullif(v_cal->>'fin', ''), '17:00'),
        'jornada_partida', coalesce((v_cal->>'partida')::boolean, false),
        'inicio2', coalesce(v_cal->>'inicio2', ''),
        'fin2', coalesce(v_cal->>'fin2', '')
      );
      v_dias := v_dias || jsonb_build_object(v_clave, v_item);
    end loop;
  end if;

  if v_dias = '{}'::jsonb and (coalesce(array_length(v_old_dias, 1), 0) > 0 or coalesce(array_length(v_old_franjas, 1), 0) > 0) then
    if coalesce(array_length(v_old_franjas, 1), 0) = 0 then
      v_old_franjas := array['manana', 'tarde']::text[];
    end if;
    foreach v_dia in array v_nombres loop
      v_aplica := false;
      if coalesce(array_length(v_old_dias, 1), 0) = 0 then
        v_aplica := true;
      elsif v_dia in ('sabado', 'domingo') and 'fin_semana' = any (v_old_dias) then
        v_aplica := true;
      elsif v_dia not in ('sabado', 'domingo') and 'entre_semana' = any (v_old_dias) then
        v_aplica := true;
      end if;
      if v_aplica then
        v_todo := 'todo_el_dia' = any (v_old_franjas);
        v_dias := v_dias || jsonb_build_object(v_dia, jsonb_build_object(
          'franjas', to_jsonb(v_old_franjas),
          'todo_el_dia', v_todo,
          'horario_exacto', false,
          'inicio', '',
          'fin', '',
          'jornada_partida', false,
          'inicio2', '',
          'fin2', ''
        ));
      end if;
    end loop;
  end if;

  v_out := jsonb_build_object(
    'version', 2,
    'incorporacion_inmediata', v_inmediata,
    'dias', v_dias
  );
  return v_out;
end;
$$;

revoke all on function public.migrar_disponibilidad_estructurada(jsonb, jsonb) from public, anon, authenticated;

update public.perfiles_candidato
set disponibilidad_estructurada = public.migrar_disponibilidad_estructurada(disponibilidad_estructurada, disponibilidad)
where coalesce((disponibilidad_estructurada->>'version')::int, 0) < 2;

-- Perfiles DEMO: disponibilidad por día a partir de su calendario, e incorporación inmediata en uno de cada cuatro.
update public.perfiles_candidato c
set disponibilidad_estructurada = jsonb_set(
  public.migrar_disponibilidad_estructurada(c.disponibilidad_estructurada, c.disponibilidad),
  '{incorporacion_inmediata}',
  to_jsonb(((hashtext(c.user_id::text) & 2147483647) % 4) = 0)
)
from public.perfiles p
where p.id = c.user_id
  and p.es_demo;

comment on column public.perfiles_candidato.disponibilidad_estructurada is
  'Versión 2: un objeto por día (lunes…domingo) con franjas manana/tarde/noche/todo_el_dia, horario exacto opcional e incorporación inmediata.';

create or replace function public.completar_disponibilidad_estructurada()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(meta->>'rol', 'candidato') = 'empresa' then
    return new;
  end if;
  if jsonb_typeof(meta->'disponibilidad_estructurada') = 'object'
     and octet_length((meta->'disponibilidad_estructurada')::text) < 20000 then
    update public.perfiles_candidato
      set disponibilidad_estructurada = public.migrar_disponibilidad_estructurada(
        meta->'disponibilidad_estructurada',
        coalesce(meta->'disponibilidad', '{}'::jsonb)
      )
    where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function public.completar_disponibilidad_estructurada() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_disponibilidad_estructurada() to supabase_auth_admin;
  end if;
end $$;

notify pgrst, 'reload schema';
