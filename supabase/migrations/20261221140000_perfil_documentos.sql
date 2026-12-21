-- Perfil completo: disponibilidad por días y franjas, pausa en el buscador,
-- currículum y carnés profesionales con revisión.
-- Ejecutar después de 20261214150000_cobro_desbloqueos.sql.
-- La vista pública no saca nombre, teléfono, correo, rutas de archivos ni el CV.

alter table public.perfiles_candidato
  add column if not exists disponibilidad_estructurada jsonb not null default '{}'::jsonb;

alter table public.perfiles_candidato
  drop constraint if exists perfiles_candidato_disp_est_obj;

alter table public.perfiles_candidato
  add constraint perfiles_candidato_disp_est_obj
  check (jsonb_typeof(disponibilidad_estructurada) = 'object');

comment on column public.perfiles_candidato.disponibilidad_estructurada is
  'Días (entre_semana, fin_semana), franjas (manana, tarde, noche) e incorporación inmediata. El calendario semanal sigue en disponibilidad.';

create table if not exists public.documentos_candidato (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  tipo text not null check (tipo in ('cv', 'manipulador_alimentos', 'tip', 'carne_c', 'carne_carretillero')),
  ruta text not null,
  nombre text,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'verificado', 'rechazado')),
  motivo text,
  revisado_por uuid references public.perfiles (id),
  revisado_en timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tipo)
);

comment on table public.documentos_candidato is
  'CV y carnés. El candidato ve los suyos. El admin revisa. La empresa no lee esta tabla: el CV solo se abre si hay desbloqueo, por el almacén.';

alter table public.documentos_candidato enable row level security;

revoke all on public.documentos_candidato from public, anon, authenticated;
grant select, insert, update, delete on public.documentos_candidato to authenticated;

drop policy if exists "candidato o admin lee documentos" on public.documentos_candidato;
create policy "candidato o admin lee documentos"
  on public.documentos_candidato for select to authenticated
  using (user_id = (select auth.uid()) or public.es_admin());

drop policy if exists "candidato sube sus documentos" on public.documentos_candidato;
create policy "candidato sube sus documentos"
  on public.documentos_candidato for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.perfiles p
      where p.id = (select auth.uid()) and p.rol = 'candidato'
    )
  );

drop policy if exists "candidato o admin actualiza documentos" on public.documentos_candidato;
create policy "candidato o admin actualiza documentos"
  on public.documentos_candidato for update to authenticated
  using (user_id = (select auth.uid()) or public.es_admin())
  with check (user_id = (select auth.uid()) or public.es_admin());

drop policy if exists "candidato borra sus documentos" on public.documentos_candidato;
create policy "candidato borra sus documentos"
  on public.documentos_candidato for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.proteger_documento_candidato()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() in ('authenticated', 'anon') and not public.es_admin() then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.estado := 'pendiente';
      new.motivo := null;
      new.revisado_por := null;
      new.revisado_en := null;
    else
      new.user_id := old.user_id;
      new.tipo := old.tipo;
      if new.ruta is distinct from old.ruta then
        new.estado := 'pendiente';
        new.motivo := null;
        new.revisado_por := null;
        new.revisado_en := null;
      else
        new.estado := old.estado;
        new.motivo := old.motivo;
        new.revisado_por := old.revisado_por;
        new.revisado_en := old.revisado_en;
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists documentos_proteger on public.documentos_candidato;
create trigger documentos_proteger
  before insert or update on public.documentos_candidato
  for each row execute function public.proteger_documento_candidato();

revoke all on function public.proteger_documento_candidato() from public, anon, authenticated;

create or replace function public.revisar_documento(p_id uuid, p_estado text, p_motivo text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.es_admin() then
    raise exception 'Solo un administrador puede revisar documentos';
  end if;
  if p_estado not in ('verificado', 'rechazado', 'pendiente') then
    raise exception 'Estado no válido';
  end if;
  update public.documentos_candidato
    set estado = p_estado,
        motivo = nullif(btrim(coalesce(p_motivo, '')), ''),
        revisado_por = auth.uid(),
        revisado_en = now(),
        updated_at = now()
  where id = p_id;
  if not found then
    raise exception 'No hay documento';
  end if;
end;
$$;

revoke all on function public.revisar_documento(uuid, text, text) from public, anon;
grant execute on function public.revisar_documento(uuid, text, text) to authenticated;

create or replace function public.cv_desbloqueado(p_candidato uuid)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ruta text;
begin
  if auth.uid() is null then
    return null;
  end if;
  if not exists (
    select 1 from public.desbloqueos d
    where d.empresa_id = auth.uid() and d.candidato_id = p_candidato
  ) and not public.es_admin() then
    return null;
  end if;
  select c.cv_ruta into v_ruta
  from public.perfiles_candidato c
  where c.user_id = p_candidato;
  return v_ruta;
end;
$$;

revoke all on function public.cv_desbloqueado(uuid) from public, anon;
grant execute on function public.cv_desbloqueado(uuid) to authenticated;

-- Copia la disponibilidad estructurada cuando el alta espera la confirmación del correo.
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
     and octet_length((meta->'disponibilidad_estructurada')::text) < 4000 then
    update public.perfiles_candidato
      set disponibilidad_estructurada = meta->'disponibilidad_estructurada'
    where user_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_disp_estructurada on auth.users;
create trigger on_auth_user_disp_estructurada
  after insert on auth.users
  for each row execute function public.completar_disponibilidad_estructurada();

revoke all on function public.completar_disponibilidad_estructurada() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_disponibilidad_estructurada() to supabase_auth_admin;
  end if;
end $$;

-- Almacén: el admin revisa. La empresa solo abre el CV si ya desbloqueó el contacto.
drop policy if exists "admin lee archivos de candidatos" on storage.objects;
create policy "admin lee archivos de candidatos"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'candidatos-archivos'
    and public.es_admin()
  );

drop policy if exists "empresa lee cv desbloqueado" on storage.objects;
create policy "empresa lee cv desbloqueado"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'candidatos-archivos'
    and (storage.foldername(name))[2] = 'cv'
    and exists (
      select 1
      from public.desbloqueos d
      where d.empresa_id = (select auth.uid())
        and d.candidato_id::text = (storage.foldername(name))[1]
    )
  );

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
  coalesce(verif.n, 0) > 0 as verificado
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
  'Búsqueda pública: oficios, zona, tarifa, disponibilidad, carnés verificados y si es demo. Sin nombre, teléfono, correo ni archivos.';

revoke all on public.v_candidatos_publicos from public;
grant select on public.v_candidatos_publicos to anon, authenticated;

notify pgrst, 'reload schema';
