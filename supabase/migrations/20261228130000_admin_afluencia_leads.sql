-- Panel privado de administración: afluencia, zonas frías, leads B2B y registro
-- anónimo de búsquedas. Ejecutar después de 20261221170000_valoraciones.sql.
-- Idempotente: se puede volver a pegar entero en el editor SQL.
--
-- Lectura y edición de analítica y leads: solo es_admin = true (auth.uid()).
-- El buscador puede registrar una búsqueda anónima. El formulario B2B puede
-- insertar un lead. Nadie más lee esas tablas.

-- ---------------------------------------------------------------------------
-- Cuenta administradora del dueño. Si el perfil aún no existe, no crea nada:
-- hay que registrarse antes en la web y volver a ejecutar este bloque.
-- ---------------------------------------------------------------------------

update public.perfiles
set es_admin = true
where lower(coalesce(email, '')) = lower('herranzrodriguez@gmail.com')
  and es_admin is distinct from true;

-- ---------------------------------------------------------------------------
-- Registro ligero y anónimo de búsquedas del buscador principal.
-- No guarda usuario, correo, teléfono ni IP.
-- ---------------------------------------------------------------------------

create table if not exists public.busquedas_log (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  categoria text,
  subcategoria text,
  provincia text,
  ciudad text,
  total_resultados int not null default 0,
  total_reales int not null default 0,
  es_empresa boolean not null default false
);

alter table public.busquedas_log add column if not exists categoria text;
alter table public.busquedas_log add column if not exists subcategoria text;
alter table public.busquedas_log add column if not exists provincia text;
alter table public.busquedas_log add column if not exists ciudad text;
alter table public.busquedas_log add column if not exists total_resultados int not null default 0;
alter table public.busquedas_log add column if not exists total_reales int not null default 0;
alter table public.busquedas_log add column if not exists es_empresa boolean not null default false;

alter table public.busquedas_log drop constraint if exists busquedas_log_totales_chk;
alter table public.busquedas_log
  add constraint busquedas_log_totales_chk
  check (total_resultados >= 0 and total_reales >= 0 and total_reales <= total_resultados + 10000);

create index if not exists busquedas_log_created_idx
  on public.busquedas_log (created_at desc);
create index if not exists busquedas_log_zona_idx
  on public.busquedas_log (provincia, ciudad, created_at desc);

comment on table public.busquedas_log is
  'Búsquedas anónimas del buscador. Sin usuario ni contacto. Solo el administrador las lee.';

alter table public.busquedas_log enable row level security;

revoke all on public.busquedas_log from public, anon, authenticated;
grant select on public.busquedas_log to authenticated;

drop policy if exists "admin lee busquedas log" on public.busquedas_log;
create policy "admin lee busquedas log"
  on public.busquedas_log for select to authenticated
  using (public.es_admin());

drop policy if exists "nadie inserta busquedas log directo" on public.busquedas_log;
create policy "nadie inserta busquedas log directo"
  on public.busquedas_log for insert to anon, authenticated
  with check (false);

drop policy if exists "nadie actualiza busquedas log" on public.busquedas_log;
create policy "nadie actualiza busquedas log"
  on public.busquedas_log for update to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "nadie borra busquedas log" on public.busquedas_log;
create policy "nadie borra busquedas log"
  on public.busquedas_log for delete to anon, authenticated
  using (false);

-- ---------------------------------------------------------------------------
-- Leads B2B (empresas, outsourcing, volumen).
-- ---------------------------------------------------------------------------

create table if not exists public.leads_b2b (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  empresa text not null,
  contacto text not null,
  email text not null,
  telefono text,
  sector text,
  oficios_interes text,
  volumen_estimado text,
  modalidad_interes text not null default 'otro',
  mensaje text,
  estado text not null default 'nuevo',
  notas_admin text,
  origen text not null default 'empresas.html',
  updated_at timestamptz not null default now()
);

alter table public.leads_b2b add column if not exists empresa text;
alter table public.leads_b2b add column if not exists contacto text;
alter table public.leads_b2b add column if not exists email text;
alter table public.leads_b2b add column if not exists telefono text;
alter table public.leads_b2b add column if not exists sector text;
alter table public.leads_b2b add column if not exists oficios_interes text;
alter table public.leads_b2b add column if not exists volumen_estimado text;
alter table public.leads_b2b add column if not exists modalidad_interes text;
alter table public.leads_b2b add column if not exists mensaje text;
alter table public.leads_b2b add column if not exists estado text;
alter table public.leads_b2b add column if not exists notas_admin text;
alter table public.leads_b2b add column if not exists origen text;
alter table public.leads_b2b add column if not exists updated_at timestamptz not null default now();

alter table public.leads_b2b drop constraint if exists leads_b2b_modalidad_chk;
alter table public.leads_b2b
  add constraint leads_b2b_modalidad_chk
  check (modalidad_interes in ('autoservicio', 'seleccion_exito', 'outsourcing', 'otro'));

alter table public.leads_b2b drop constraint if exists leads_b2b_estado_chk;
alter table public.leads_b2b
  add constraint leads_b2b_estado_chk
  check (estado in ('nuevo', 'contactado', 'en_negociacion', 'cerrado', 'descartado'));

alter table public.leads_b2b drop constraint if exists leads_b2b_empresa_chk;
alter table public.leads_b2b
  add constraint leads_b2b_empresa_chk
  check (char_length(btrim(empresa)) between 2 and 160);

alter table public.leads_b2b drop constraint if exists leads_b2b_contacto_chk;
alter table public.leads_b2b
  add constraint leads_b2b_contacto_chk
  check (char_length(btrim(contacto)) between 2 and 120);

alter table public.leads_b2b drop constraint if exists leads_b2b_email_chk;
alter table public.leads_b2b
  add constraint leads_b2b_email_chk
  check (char_length(btrim(email)) between 5 and 160 and email like '%@%');

alter table public.leads_b2b drop constraint if exists leads_b2b_mensaje_chk;
alter table public.leads_b2b
  add constraint leads_b2b_mensaje_chk
  check (mensaje is null or char_length(mensaje) <= 2000);

alter table public.leads_b2b drop constraint if exists leads_b2b_notas_chk;
alter table public.leads_b2b
  add constraint leads_b2b_notas_chk
  check (notas_admin is null or char_length(notas_admin) <= 2000);

create index if not exists leads_b2b_estado_idx
  on public.leads_b2b (estado, created_at desc);
create index if not exists leads_b2b_email_idx
  on public.leads_b2b (lower(email), created_at desc);

comment on table public.leads_b2b is
  'Solicitudes B2B. Cualquiera puede enviar el formulario. Solo el administrador lee y actualiza.';

alter table public.leads_b2b enable row level security;

revoke all on public.leads_b2b from public, anon, authenticated;
grant select, update, delete on public.leads_b2b to authenticated;

drop policy if exists "admin lee leads b2b" on public.leads_b2b;
create policy "admin lee leads b2b"
  on public.leads_b2b for select to authenticated
  using (public.es_admin());

drop policy if exists "nadie inserta leads directo" on public.leads_b2b;
create policy "nadie inserta leads directo"
  on public.leads_b2b for insert to anon, authenticated
  with check (false);

drop policy if exists "admin actualiza leads b2b" on public.leads_b2b;
create policy "admin actualiza leads b2b"
  on public.leads_b2b for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "admin borra leads b2b" on public.leads_b2b;
create policy "admin borra leads b2b"
  on public.leads_b2b for delete to authenticated
  using (public.es_admin());

drop trigger if exists leads_b2b_touch on public.leads_b2b;
create trigger leads_b2b_touch
  before update on public.leads_b2b
  for each row execute function public.touch_updated_at();

-- El admin necesita leer compras, desbloqueos, contrataciones y valoraciones
-- de todas las empresas para el panel. Las políticas de cada empresa se mantienen.
drop policy if exists "admin lee creditos" on public.creditos_empresa;
create policy "admin lee creditos"
  on public.creditos_empresa for select to authenticated
  using (public.es_admin());

drop policy if exists "admin lee compras" on public.compras;
create policy "admin lee compras"
  on public.compras for select to authenticated
  using (public.es_admin());

drop policy if exists "admin lee desbloqueos" on public.desbloqueos;
create policy "admin lee desbloqueos"
  on public.desbloqueos for select to authenticated
  using (public.es_admin());

grant select on public.contrataciones to authenticated;
drop policy if exists "admin lee contrataciones" on public.contrataciones;
create policy "admin lee contrataciones"
  on public.contrataciones for select to authenticated
  using (public.es_admin());

grant select on public.valoraciones to authenticated;
drop policy if exists "admin lee valoraciones" on public.valoraciones;
create policy "admin lee valoraciones"
  on public.valoraciones for select to authenticated
  using (public.es_admin());

drop policy if exists "admin lee busquedas guardadas" on public.busquedas_guardadas;
create policy "admin lee busquedas guardadas"
  on public.busquedas_guardadas for select to authenticated
  using (public.es_admin());

-- ---------------------------------------------------------------------------
-- Utilidades internas
-- ---------------------------------------------------------------------------

create or replace function public.admin_texto(p_valor text, p_max int)
returns text
language sql
immutable
as $$
  select nullif(left(btrim(coalesce(p_valor, '')), greatest(p_max, 1)), '');
$$;

revoke all on function public.admin_texto(text, int) from public, anon, authenticated;

create or replace function public.exigir_admin()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.es_admin() then
    raise exception 'No autorizado';
  end if;
end;
$$;

revoke all on function public.exigir_admin() from public, anon, authenticated;

create or replace function public.candidato_completo(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.perfiles_candidato pc
    where pc.user_id = p_user
      and pc.provincia is not null
      and pc.municipio is not null
      and pc.tarifa_hora is not null
      and pc.latitud is not null
      and pc.longitud is not null
      and exists (
        select 1 from public.candidato_subcategorias cs where cs.user_id = pc.user_id
      )
  );
$$;

revoke all on function public.candidato_completo(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Alta pública validada
-- ---------------------------------------------------------------------------

create or replace function public.registrar_busqueda_log(
  p_categoria text default null,
  p_subcategoria text default null,
  p_provincia text default null,
  p_ciudad text default null,
  p_total_resultados int default 0,
  p_total_reales int default 0
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int := greatest(coalesce(p_total_resultados, 0), 0);
  v_reales int := greatest(coalesce(p_total_reales, 0), 0);
  v_empresa boolean := false;
begin
  if v_total > 10000 then v_total := 10000; end if;
  if v_reales > v_total then v_reales := v_total; end if;

  if auth.uid() is not null then
    select exists (
      select 1 from public.perfiles p
      where p.id = auth.uid() and p.rol = 'empresa'
    ) into v_empresa;
  end if;

  insert into public.busquedas_log (
    categoria, subcategoria, provincia, ciudad,
    total_resultados, total_reales, es_empresa
  ) values (
    public.admin_texto(p_categoria, 80),
    public.admin_texto(p_subcategoria, 80),
    public.admin_texto(p_provincia, 80),
    public.admin_texto(p_ciudad, 80),
    v_total,
    v_reales,
    v_empresa
  );
end;
$$;

revoke all on function public.registrar_busqueda_log(text, text, text, text, int, int) from public;
grant execute on function public.registrar_busqueda_log(text, text, text, text, int, int) to anon, authenticated;

create or replace function public.crear_lead_b2b(
  p_empresa text,
  p_contacto text,
  p_email text,
  p_telefono text default null,
  p_sector text default null,
  p_oficios_interes text default null,
  p_volumen_estimado text default null,
  p_modalidad_interes text default 'otro',
  p_mensaje text default null,
  p_origen text default 'empresas.html',
  p_web text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_empresa text := public.admin_texto(p_empresa, 160);
  v_contacto text := public.admin_texto(p_contacto, 120);
  v_email text := lower(public.admin_texto(p_email, 160));
  v_modalidad text := coalesce(public.admin_texto(p_modalidad_interes, 40), 'otro');
  v_origen text := coalesce(public.admin_texto(p_origen, 80), 'empresas.html');
begin
  -- Campo trampa: si viene relleno, fingimos éxito y no guardamos.
  if public.admin_texto(p_web, 200) is not null then
    return gen_random_uuid();
  end if;

  if v_empresa is null or char_length(v_empresa) < 2 then
    raise exception 'Indica el nombre de la empresa';
  end if;
  if v_contacto is null or char_length(v_contacto) < 2 then
    raise exception 'Indica una persona de contacto';
  end if;
  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Indica un correo válido';
  end if;
  if v_modalidad not in ('autoservicio', 'seleccion_exito', 'outsourcing', 'otro') then
    v_modalidad := 'otro';
  end if;

  if exists (
    select 1 from public.leads_b2b l
    where lower(l.email) = v_email
      and l.created_at > now() - interval '10 minutes'
  ) then
    raise exception 'Ya hemos recibido una solicitud reciente con este correo';
  end if;

  insert into public.leads_b2b (
    empresa, contacto, email, telefono, sector, oficios_interes,
    volumen_estimado, modalidad_interes, mensaje, estado, origen
  ) values (
    v_empresa,
    v_contacto,
    v_email,
    public.admin_texto(p_telefono, 40),
    public.admin_texto(p_sector, 80),
    public.admin_texto(p_oficios_interes, 240),
    public.admin_texto(p_volumen_estimado, 80),
    v_modalidad,
    public.admin_texto(p_mensaje, 2000),
    'nuevo',
    v_origen
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.crear_lead_b2b(text, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.crear_lead_b2b(text, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Panel de administración. Todas comprueban es_admin en servidor.
-- ---------------------------------------------------------------------------

create or replace function public.admin_resumen(p_ocultar_demo boolean default true)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ocultar boolean := coalesce(p_ocultar_demo, true);
  v_out jsonb;
begin
  perform public.exigir_admin();

  select jsonb_build_object(
    'ocultar_demo', v_ocultar,
    'candidatos_reales', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato' and coalesce(p.es_demo, false) = false
    ),
    'candidatos_demo', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato' and coalesce(p.es_demo, false) = true
    ),
    'candidatos', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'perfiles_completos', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
        and public.candidato_completo(p.id)
    ),
    'perfiles_completos_reales', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato' and coalesce(p.es_demo, false) = false
        and public.candidato_completo(p.id)
    ),
    'documentos_verificados', (
      select count(*) from public.documentos_candidato d
      join public.perfiles p on p.id = d.user_id
      where d.estado = 'verificado'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'documentos_pendientes', (
      select count(*) from public.documentos_candidato d
      join public.perfiles p on p.id = d.user_id
      where d.estado = 'pendiente'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'empresas_reales', (
      select count(*) from public.perfiles p
      where p.rol = 'empresa' and coalesce(p.es_demo, false) = false
    ),
    'empresas_demo', (
      select count(*) from public.perfiles p
      where p.rol = 'empresa' and coalesce(p.es_demo, false) = true
    ),
    'empresas', (
      select count(*) from public.perfiles p
      where p.rol = 'empresa'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'empresas_activas', (
      select count(distinct e.user_id)
      from public.perfiles_empresa e
      join public.perfiles p on p.id = e.user_id
      where (not v_ocultar or coalesce(p.es_demo, false) = false)
        and (
          exists (select 1 from public.busquedas_guardadas b where b.empresa_id = e.user_id)
          or exists (select 1 from public.desbloqueos d where d.empresa_id = e.user_id)
        )
    ),
    'busquedas_guardadas', (
      select count(*) from public.busquedas_guardadas b
      join public.perfiles p on p.id = b.empresa_id
      where (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'busquedas_log', (select count(*) from public.busquedas_log),
    'busquedas_sin_cobertura', (
      select count(*) from public.busquedas_log
      where total_reales = 0
    ),
    'desbloqueos', (
      select count(*) from public.desbloqueos d
      join public.perfiles pc on pc.id = d.candidato_id
      join public.perfiles pe on pe.id = d.empresa_id
      where (not v_ocultar or (coalesce(d.es_demo, false) = false and coalesce(pc.es_demo, false) = false and coalesce(pe.es_demo, false) = false))
    ),
    'contrataciones', (
      select count(*) from public.contrataciones c
      join public.perfiles pc on pc.id = c.candidato_id
      join public.perfiles pe on pe.id = c.empresa_id
      where (not v_ocultar or (coalesce(pc.es_demo, false) = false and coalesce(pe.es_demo, false) = false))
    ),
    'valoraciones', (
      select count(*) from public.valoraciones v
      where (not v_ocultar or coalesce(v.es_demo, false) = false)
    ),
    'compras_pagadas', (
      select count(*) from public.compras c
      join public.perfiles p on p.id = c.empresa_id
      where c.estado = 'pagada'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'ingresos_centimos', (
      select coalesce(sum(c.importe_centimos), 0) from public.compras c
      join public.perfiles p on p.id = c.empresa_id
      where c.estado = 'pagada'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'leads_nuevos', (
      select count(*) from public.leads_b2b where estado = 'nuevo'
    ),
    'leads_total', (select count(*) from public.leads_b2b)
  ) into v_out;

  return v_out;
end;
$$;

revoke all on function public.admin_resumen(boolean) from public, anon;
grant execute on function public.admin_resumen(boolean) to authenticated;

create or replace function public.admin_afluencia(
  p_dias int default 30,
  p_ocultar_demo boolean default true
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_dias int := greatest(1, least(coalesce(p_dias, 30), 90));
  v_ocultar boolean := coalesce(p_ocultar_demo, true);
  v_desde date := (timezone('Europe/Madrid', now()))::date - (v_dias - 1);
  v_serie jsonb;
  v_embudo jsonb;
begin
  perform public.exigir_admin();

  select coalesce(jsonb_agg(fila order by fila->>'dia'), '[]'::jsonb)
  into v_serie
  from (
    select jsonb_build_object(
      'dia', to_char(d.dia, 'YYYY-MM-DD'),
      'candidatos', (
        select count(*) from public.perfiles p
        where p.rol = 'candidato'
          and (timezone('Europe/Madrid', p.created_at))::date = d.dia
          and (not v_ocultar or coalesce(p.es_demo, false) = false)
      ),
      'empresas', (
        select count(*) from public.perfiles p
        where p.rol = 'empresa'
          and (timezone('Europe/Madrid', p.created_at))::date = d.dia
          and (not v_ocultar or coalesce(p.es_demo, false) = false)
      ),
      'busquedas', (
        select count(*) from public.busquedas_log b
        where (timezone('Europe/Madrid', b.created_at))::date = d.dia
      ),
      'desbloqueos', (
        select count(*) from public.desbloqueos x
        join public.perfiles pc on pc.id = x.candidato_id
        where (timezone('Europe/Madrid', x.created_at))::date = d.dia
          and (not v_ocultar or coalesce(x.es_demo, false) = false)
          and (not v_ocultar or coalesce(pc.es_demo, false) = false)
      )
    ) as fila
    from generate_series(v_desde::timestamp, ((timezone('Europe/Madrid', now()))::date)::timestamp, interval '1 day') as g(dia)
    cross join lateral (select g.dia::date as dia) d
  ) s;

  select jsonb_build_object(
    'registrados', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato' and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'completos', (
      select count(*) from public.perfiles p
      where p.rol = 'candidato'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
        and public.candidato_completo(p.id)
    ),
    'verificados', (
      select count(distinct d.user_id)
      from public.documentos_candidato d
      join public.perfiles p on p.id = d.user_id
      where d.estado = 'verificado' and d.tipo <> 'cv'
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'desbloqueados', (
      select count(distinct x.candidato_id)
      from public.desbloqueos x
      join public.perfiles p on p.id = x.candidato_id
      where (not v_ocultar or coalesce(x.es_demo, false) = false)
        and (not v_ocultar or coalesce(p.es_demo, false) = false)
    ),
    'contratados', (
      select count(distinct c.candidato_id)
      from public.contrataciones c
      join public.perfiles p on p.id = c.candidato_id
      where (not v_ocultar or coalesce(p.es_demo, false) = false)
    )
  ) into v_embudo;

  return jsonb_build_object(
    'dias', v_dias,
    'ocultar_demo', v_ocultar,
    'serie', v_serie,
    'embudo', v_embudo
  );
end;
$$;

revoke all on function public.admin_afluencia(int, boolean) from public, anon;
grant execute on function public.admin_afluencia(int, boolean) to authenticated;

create or replace function public.admin_cobertura(p_ocultar_demo boolean default true)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_ocultar boolean := coalesce(p_ocultar_demo, true);
  v_provincias jsonb;
  v_ciudades jsonb;
  v_categorias jsonb;
  v_oficios jsonb;
  v_huecos jsonb;
  v_prioridades jsonb;
begin
  perform public.exigir_admin();

  select coalesce(jsonb_agg(jsonb_build_object(
    'provincia', provincia,
    'candidatos', n
  ) order by n, provincia), '[]'::jsonb)
  into v_provincias
  from (
    select coalesce(nullif(btrim(pc.provincia), ''), 'Sin provincia') as provincia,
           count(*)::int as n
    from public.perfiles_candidato pc
    join public.perfiles p on p.id = pc.user_id
    where (not v_ocultar or coalesce(p.es_demo, false) = false)
    group by 1
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
    'provincia', provincia,
    'ciudad', ciudad,
    'candidatos', n
  ) order by n, provincia, ciudad), '[]'::jsonb)
  into v_ciudades
  from (
    select coalesce(nullif(btrim(pc.provincia), ''), 'Sin provincia') as provincia,
           coalesce(nullif(btrim(pc.municipio), ''), 'Sin ciudad') as ciudad,
           count(*)::int as n
    from public.perfiles_candidato pc
    join public.perfiles p on p.id = pc.user_id
    where (not v_ocultar or coalesce(p.es_demo, false) = false)
    group by 1, 2
    order by n, provincia, ciudad
    limit 40
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'nombre', c.nombre,
    'candidatos', coalesce(x.n, 0)
  ) order by coalesce(x.n, 0), c.orden), '[]'::jsonb)
  into v_categorias
  from public.categorias c
  left join (
    select cc.categoria_id, count(distinct cc.user_id)::int as n
    from public.candidato_categorias cc
    join public.perfiles p on p.id = cc.user_id
    where (not v_ocultar or coalesce(p.es_demo, false) = false)
    group by cc.categoria_id
  ) x on x.categoria_id = c.id
  where c.activa;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id,
    'nombre', s.nombre,
    'categoria_id', s.categoria_id,
    'candidatos', coalesce(x.n, 0)
  ) order by coalesce(x.n, 0), s.orden), '[]'::jsonb)
  into v_oficios
  from public.subcategorias s
  left join (
    select cs.subcategoria_id, count(distinct cs.user_id)::int as n
    from public.candidato_subcategorias cs
    join public.perfiles p on p.id = cs.user_id
    where (not v_ocultar or coalesce(p.es_demo, false) = false)
    group by cs.subcategoria_id
  ) x on x.subcategoria_id = s.id
  where s.activa;

  select coalesce(jsonb_agg(jsonb_build_object(
    'provincia', provincia,
    'ciudad', ciudad,
    'categoria', categoria,
    'subcategoria', subcategoria,
    'busquedas', n,
    'sin_resultados', ceros,
    'media_resultados', media
  ) order by ceros desc, n desc), '[]'::jsonb)
  into v_huecos
  from (
    select
      coalesce(provincia, '') as provincia,
      coalesce(ciudad, '') as ciudad,
      coalesce(categoria, '') as categoria,
      coalesce(subcategoria, '') as subcategoria,
      count(*)::int as n,
      count(*) filter (where total_reales = 0)::int as ceros,
      round(avg(total_reales)::numeric, 1) as media
    from public.busquedas_log
    where created_at > now() - interval '90 days'
    group by 1, 2, 3, 4
    having count(*) filter (where total_reales <= 2) > 0
    order by ceros desc, n desc
    limit 30
  ) h;

  with oferta_prov as (
    select coalesce(nullif(btrim(pc.provincia), ''), 'Sin provincia') as provincia,
           count(*)::int as n
    from public.perfiles_candidato pc
    join public.perfiles p on p.id = pc.user_id
    where (not v_ocultar or coalesce(p.es_demo, false) = false)
    group by 1
  ),
  demanda_prov as (
    select coalesce(nullif(btrim(provincia), ''), 'Sin provincia') as provincia,
           count(*)::int as busquedas,
           count(*) filter (where total_reales = 0)::int as ceros
    from public.busquedas_log
    where created_at > now() - interval '90 days'
      and coalesce(provincia, '') <> ''
    group by 1
  ),
  oferta_oficio as (
    select s.id, s.nombre, coalesce(x.n, 0) as n
    from public.subcategorias s
    left join (
      select cs.subcategoria_id, count(distinct cs.user_id)::int as n
      from public.candidato_subcategorias cs
      join public.perfiles p on p.id = cs.user_id
      where (not v_ocultar or coalesce(p.es_demo, false) = false)
      group by cs.subcategoria_id
    ) x on x.subcategoria_id = s.id
    where s.activa
  ),
  demanda_oficio as (
    select coalesce(nullif(btrim(subcategoria), ''), nullif(btrim(categoria), ''), 'Sin oficio') as oficio,
           count(*)::int as busquedas,
           count(*) filter (where total_reales = 0)::int as ceros
    from public.busquedas_log
    where created_at > now() - interval '90 days'
      and (coalesce(subcategoria, '') <> '' or coalesce(categoria, '') <> '')
    group by 1
  ),
  zonas as (
    select
      'zona'::text as tipo,
      coalesce(d.provincia, o.provincia) as titulo,
      coalesce(o.n, 0) as candidatos,
      coalesce(d.busquedas, 0) as busquedas,
      coalesce(d.ceros, 0) as ceros,
      case
        when coalesce(o.n, 0) = 0 and coalesce(d.ceros, 0) > 0 then
          '0 candidatos reales y ' || d.ceros || ' búsquedas sin cobertura'
        when coalesce(o.n, 0) = 0 then
          'Ningún candidato real apuntado en esta provincia'
        when coalesce(d.ceros, 0) > 0 then
          'Solo ' || o.n || ' candidatos y ' || d.ceros || ' búsquedas a 0 resultados'
        else
          'Pocos candidatos apuntados (' || o.n || ')'
      end as motivo,
      (coalesce(d.ceros, 0) * 4 + coalesce(d.busquedas, 0) * 2 + greatest(0, 6 - coalesce(o.n, 0))) as puntos
    from demanda_prov d
    full join oferta_prov o on lower(o.provincia) = lower(d.provincia)
    where coalesce(o.n, 0) <= 3 or coalesce(d.ceros, 0) > 0
    union all
    select
      'zona',
      o.provincia,
      o.n,
      0,
      0,
      case when o.n = 0 then 'Ningún candidato real apuntado en esta provincia'
           else 'Pocos candidatos apuntados (' || o.n || ')' end,
      greatest(0, 6 - o.n)
    from oferta_prov o
    where o.n <= 2
      and not exists (
        select 1 from demanda_prov d where lower(d.provincia) = lower(o.provincia)
      )
  ),
  oficios as (
    select
      'oficio'::text as tipo,
      o.nombre as titulo,
      o.n as candidatos,
      coalesce(d.busquedas, 0) as busquedas,
      coalesce(d.ceros, 0) as ceros,
      case
        when o.n = 0 and coalesce(d.ceros, 0) > 0 then
          '0 candidatos reales y ' || d.ceros || ' búsquedas sin cobertura'
        when o.n = 0 then
          'Ningún candidato real en este oficio'
        when coalesce(d.ceros, 0) > 0 then
          'Solo ' || o.n || ' candidatos y ' || d.ceros || ' búsquedas a 0 resultados'
        else
          'Pocos candidatos apuntados (' || o.n || ')'
      end as motivo,
      (coalesce(d.ceros, 0) * 4 + coalesce(d.busquedas, 0) * 2 + greatest(0, 5 - o.n)) as puntos
    from oferta_oficio o
    left join demanda_oficio d
      on lower(d.oficio) = lower(o.id) or lower(d.oficio) = lower(o.nombre)
    where o.n <= 2 or coalesce(d.ceros, 0) > 0
  ),
  union_prio as (
    select * from zonas
    union all
    select * from oficios
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'tipo', tipo,
    'titulo', titulo,
    'candidatos', candidatos,
    'busquedas', busquedas,
    'sin_cobertura', ceros,
    'motivo', motivo
  ) order by puntos desc, candidatos, titulo), '[]'::jsonb)
  into v_prioridades
  from (
    select * from union_prio
    order by puntos desc, candidatos, titulo
    limit 12
  ) p;

  -- Si aún no hay candidatos reales, prioriza oficios vacíos y provincias
  -- donde sí hay demanda DEMO o el catálogo está a cero.
  if v_prioridades = '[]'::jsonb then
    select coalesce(jsonb_agg(jsonb_build_object(
      'tipo', 'oficio',
      'titulo', s.nombre,
      'candidatos', 0,
      'busquedas', 0,
      'sin_cobertura', 0,
      'motivo', 'Ningún candidato real en este oficio'
    ) order by s.orden), '[]'::jsonb)
    into v_prioridades
    from public.subcategorias s
    where s.activa
    limit 8;
  end if;

  return jsonb_build_object(
    'ocultar_demo', v_ocultar,
    'provincias', v_provincias,
    'ciudades', v_ciudades,
    'categorias', v_categorias,
    'oficios', v_oficios,
    'huecos', v_huecos,
    'prioridades', v_prioridades
  );
end;
$$;

revoke all on function public.admin_cobertura(boolean) from public, anon;
grant execute on function public.admin_cobertura(boolean) to authenticated;

create or replace function public.admin_listar_leads(p_estado text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_estado text := public.admin_texto(p_estado, 40);
  v_out jsonb;
begin
  perform public.exigir_admin();
  if v_estado is not null and v_estado not in ('nuevo', 'contactado', 'en_negociacion', 'cerrado', 'descartado') then
    v_estado := null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id,
    'created_at', l.created_at,
    'empresa', l.empresa,
    'contacto', l.contacto,
    'email', l.email,
    'telefono', l.telefono,
    'sector', l.sector,
    'oficios_interes', l.oficios_interes,
    'volumen_estimado', l.volumen_estimado,
    'modalidad_interes', l.modalidad_interes,
    'mensaje', l.mensaje,
    'estado', l.estado,
    'notas_admin', l.notas_admin,
    'origen', l.origen
  ) order by l.created_at desc), '[]'::jsonb)
  into v_out
  from public.leads_b2b l
  where v_estado is null or l.estado = v_estado;

  return v_out;
end;
$$;

revoke all on function public.admin_listar_leads(text) from public, anon;
grant execute on function public.admin_listar_leads(text) to authenticated;

create or replace function public.admin_actualizar_lead(
  p_id uuid,
  p_estado text default null,
  p_notas text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_estado text := public.admin_texto(p_estado, 40);
begin
  perform public.exigir_admin();
  if p_id is null then
    raise exception 'Falta el lead';
  end if;
  if v_estado is not null and v_estado not in ('nuevo', 'contactado', 'en_negociacion', 'cerrado', 'descartado') then
    raise exception 'Estado no válido';
  end if;

  update public.leads_b2b
    set estado = coalesce(v_estado, estado),
        notas_admin = case
          when p_notas is null then notas_admin
          else public.admin_texto(p_notas, 2000)
        end,
        updated_at = now()
  where id = p_id;

  if not found then
    raise exception 'No hay lead';
  end if;
end;
$$;

revoke all on function public.admin_actualizar_lead(uuid, text, text) from public, anon;
grant execute on function public.admin_actualizar_lead(uuid, text, text) to authenticated;

create or replace function public.admin_directorio(
  p_tipo text default 'candidatos',
  p_q text default null,
  p_ocultar_demo boolean default true
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_tipo text := coalesce(public.admin_texto(p_tipo, 20), 'candidatos');
  v_q text := lower(coalesce(public.admin_texto(p_q, 80), ''));
  v_ocultar boolean := coalesce(p_ocultar_demo, true);
  v_out jsonb;
begin
  perform public.exigir_admin();

  if v_tipo = 'empresas' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id,
      'nombre', coalesce(nullif(e.razon_social, ''), p.nombre, p.email),
      'email', p.email,
      'telefono', coalesce(e.responsable_telefono, p.telefono),
      'ciudad', e.ciudad,
      'provincia', e.provincia,
      'es_demo', coalesce(p.es_demo, false),
      'created_at', p.created_at,
      'desbloqueos', (select count(*) from public.desbloqueos d where d.empresa_id = p.id),
      'busquedas', (select count(*) from public.busquedas_guardadas b where b.empresa_id = p.id)
    ) order by p.created_at desc), '[]'::jsonb)
    into v_out
    from public.perfiles p
    left join public.perfiles_empresa e on e.user_id = p.id
    where p.rol = 'empresa'
      and (not v_ocultar or coalesce(p.es_demo, false) = false)
      and (
        v_q = ''
        or lower(coalesce(e.razon_social, '')) like '%' || v_q || '%'
        or lower(coalesce(p.email, '')) like '%' || v_q || '%'
        or lower(coalesce(e.ciudad, '')) like '%' || v_q || '%'
      );
  else
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id,
      'nombre', coalesce(nullif(pc.nombre, ''), p.nombre, p.email),
      'email', p.email,
      'telefono', coalesce(pc.telefono, p.telefono),
      'ciudad', pc.municipio,
      'provincia', pc.provincia,
      'es_demo', coalesce(p.es_demo, false),
      'visible', coalesce(pc.visible_en_busqueda, false),
      'completo', public.candidato_completo(p.id),
      'verificado', exists (
        select 1 from public.documentos_candidato d
        where d.user_id = p.id and d.estado = 'verificado' and d.tipo <> 'cv'
      ),
      'created_at', p.created_at
    ) order by p.created_at desc), '[]'::jsonb)
    into v_out
    from public.perfiles p
    left join public.perfiles_candidato pc on pc.user_id = p.id
    where p.rol = 'candidato'
      and (not v_ocultar or coalesce(p.es_demo, false) = false)
      and (
        v_q = ''
        or lower(coalesce(pc.nombre, p.nombre, '')) like '%' || v_q || '%'
        or lower(coalesce(p.email, '')) like '%' || v_q || '%'
        or lower(coalesce(pc.municipio, '')) like '%' || v_q || '%'
        or lower(coalesce(pc.provincia, '')) like '%' || v_q || '%'
      );
  end if;

  return v_out;
end;
$$;

revoke all on function public.admin_directorio(text, text, boolean) from public, anon;
grant execute on function public.admin_directorio(text, text, boolean) to authenticated;

notify pgrst, 'reload schema';
