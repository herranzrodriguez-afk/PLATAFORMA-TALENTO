-- Lista corta de idiomas. Ejecutar después de 20261229141000_idiomas_candidato.sql.
-- No modifica migraciones ya aplicadas.
-- Quita valenciano, aranés, portugués, chino, árabe, rumano y ruso.
-- Si un perfil tenía uno de esos idiomas, lo pasa a «otro» y lo escribe en idioma_otro.

alter table public.perfiles_candidato
  drop constraint if exists perfiles_candidato_idiomas_chk;

update public.perfiles_candidato
set
  idioma_otro = nullif(left(btrim(concat_ws(', ',
    nullif(btrim(coalesce(idioma_otro, '')), ''),
    case when 'valenciano' = any (idiomas) then 'Valenciano' end,
    case when 'aranes' = any (idiomas) then 'Aranés' end,
    case when 'portugues' = any (idiomas) then 'Portugués' end,
    case when 'chino' = any (idiomas) then 'Chino' end,
    case when 'arabe' = any (idiomas) then 'Árabe' end,
    case when 'rumano' = any (idiomas) then 'Rumano' end,
    case when 'ruso' = any (idiomas) then 'Ruso' end
  )), 80), ''),
  idiomas = (
    select coalesce(array_agg(x order by x), '{}'::text[])
    from (
      select distinct i as x
      from unnest(idiomas) as i
      where i in ('castellano', 'ingles', 'aleman', 'frances', 'italiano', 'catalan', 'gallego', 'euskera', 'otro')
      union
      select 'otro'::text
      where idiomas && array['valenciano', 'aranes', 'portugues', 'chino', 'arabe', 'rumano', 'ruso']::text[]
    ) s
  )
where idiomas && array['valenciano', 'aranes', 'portugues', 'chino', 'arabe', 'rumano', 'ruso']::text[]
   or not (idiomas <@ array['castellano', 'ingles', 'aleman', 'frances', 'italiano', 'catalan', 'gallego', 'euskera', 'otro']::text[]);

-- Los DEMO de Valencia quedan con castellano: el valenciano ya no está en la lista.
update public.perfiles_candidato c
set idiomas = array['castellano']::text[],
    idioma_otro = null
from public.perfiles p
where p.id = c.user_id
  and p.es_demo
  and c.provincia in ('Valencia', 'Alicante', 'Castellón', 'Castello', 'Castelló')
  and c.idiomas = array['castellano', 'otro']::text[]
  and c.idioma_otro = 'Valenciano';

alter table public.perfiles_candidato
  add constraint perfiles_candidato_idiomas_chk
  check (
    idiomas <@ array[
      'castellano', 'ingles', 'aleman', 'frances', 'italiano',
      'catalan', 'gallego', 'euskera', 'otro'
    ]::text[]
  );

comment on column public.perfiles_candidato.idiomas is
  'Castellano, inglés, alemán, francés, italiano, catalán, gallego, euskera y otro.';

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
    'castellano', 'ingles', 'aleman', 'frances', 'italiano',
    'catalan', 'gallego', 'euskera', 'otro'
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

revoke all on function public.completar_idiomas_alta() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_idiomas_alta() to supabase_auth_admin;
  end if;
end $$;

notify pgrst, 'reload schema';
