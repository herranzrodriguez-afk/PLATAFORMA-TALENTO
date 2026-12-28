-- Administrador puro: la cuenta con es_admin = true no actúa como empresa compradora.
-- Ejecutar después de 20261228130000_admin_afluencia_leads.sql.
-- Idempotente: se puede volver a pegar entero en el editor SQL.
--
-- El dueño sigue leyendo el panel (afluencia, leads, directorio, documentos).
-- No desbloquea contactos, no registra búsquedas de empresa y no valora contrataciones.

-- ---------------------------------------------------------------------------
-- Empresa compradora: rol empresa y sin marca de administrador.
-- ---------------------------------------------------------------------------

create or replace function public.es_empresa_compradora()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.perfiles p
    where p.id = auth.uid()
      and p.rol = 'empresa'
      and coalesce(p.es_admin, false) = false
  );
$$;

revoke all on function public.es_empresa_compradora() from public, anon;
grant execute on function public.es_empresa_compradora() to authenticated;

comment on function public.es_empresa_compradora() is
  'True solo si la sesión es de una empresa normal. El administrador no compra ni busca como empresa.';

-- ---------------------------------------------------------------------------
-- Valoraciones privadas: solo empresas compradoras.
-- ---------------------------------------------------------------------------

create or replace function public.puede_ver_valoraciones()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.es_empresa_compradora();
$$;

revoke all on function public.puede_ver_valoraciones() from public, anon;
grant execute on function public.puede_ver_valoraciones() to authenticated;

-- ---------------------------------------------------------------------------
-- Desbloqueo de contacto: el administrador no gasta créditos ni ve teléfonos
-- por el flujo comercial.
-- ---------------------------------------------------------------------------

create or replace function public.desbloquear_contacto(p_candidato uuid)
returns table (nombre text, email text, telefono text, es_demo boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_demo boolean;
  v_saldo int;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if public.es_admin() then
    raise exception 'La cuenta de administrador no desbloquea contactos';
  end if;
  if not public.es_empresa_compradora() then
    raise exception 'Solo una empresa puede desbloquear';
  end if;
  if not exists (
    select 1 from public.perfiles_candidato c where c.user_id = p_candidato
  ) then
    raise exception 'No hay candidato';
  end if;

  select coalesce(p.es_demo, false) into v_demo
  from public.perfiles p where p.id = p_candidato;

  if not exists (
    select 1 from public.desbloqueos d
    where d.empresa_id = auth.uid() and d.candidato_id = p_candidato
  ) then
    if v_demo then
      insert into public.desbloqueos (empresa_id, candidato_id, es_demo)
      values (auth.uid(), p_candidato, true);
    else
      insert into public.creditos_empresa (empresa_id, saldo)
      values (auth.uid(), 0)
      on conflict (empresa_id) do nothing;
      select saldo into v_saldo from public.creditos_empresa where empresa_id = auth.uid() for update;
      if coalesce(v_saldo, 0) < 1 then
        raise exception 'sin_creditos';
      end if;
      update public.creditos_empresa
        set saldo = saldo - 1, updated_at = now()
      where empresa_id = auth.uid();
      insert into public.desbloqueos (empresa_id, candidato_id, es_demo)
      values (auth.uid(), p_candidato, false);
    end if;
  end if;

  return query
  select p.nombre, p.email, coalesce(c.telefono, p.telefono), coalesce(p.es_demo, false)
  from public.perfiles p
  join public.perfiles_candidato c on c.user_id = p.id
  where p.id = p_candidato
    and exists (
      select 1 from public.desbloqueos d
      where d.empresa_id = auth.uid() and d.candidato_id = p.id
    );
end;
$$;

create or replace function public.listar_desbloqueos()
returns table (
  candidato_id uuid,
  nombre text,
  email text,
  telefono text,
  es_demo boolean,
  ciudad text,
  provincia text,
  desbloqueado_en timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select d.candidato_id, p.nombre, p.email, coalesce(c.telefono, p.telefono),
         d.es_demo, c.municipio, c.provincia, d.created_at
  from public.desbloqueos d
  join public.perfiles p on p.id = d.candidato_id
  join public.perfiles_candidato c on c.user_id = d.candidato_id
  where d.empresa_id = auth.uid()
    and public.es_empresa_compradora();
$$;

revoke all on function public.desbloquear_contacto(uuid) from public, anon;
revoke all on function public.listar_desbloqueos() from public, anon;
grant execute on function public.desbloquear_contacto(uuid) to authenticated;
grant execute on function public.listar_desbloqueos() to authenticated;

-- ---------------------------------------------------------------------------
-- Registro de búsquedas: si entra el administrador, no se guarda nada.
-- Las visitas anónimas y las empresas normales siguen registrándose.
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
  if auth.uid() is not null and public.es_admin() then
    return;
  end if;

  if v_total > 10000 then v_total := 10000; end if;
  if v_reales > v_total then v_reales := v_total; end if;

  if auth.uid() is not null then
    select public.es_empresa_compradora() into v_empresa;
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

-- ---------------------------------------------------------------------------
-- Contrataciones y valoraciones: solo empresa compradora.
-- ---------------------------------------------------------------------------

create or replace function public.marcar_contratado(p_candidato uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if public.es_admin() then
    raise exception 'La cuenta de administrador no marca contrataciones';
  end if;
  if not public.es_empresa_compradora() then
    raise exception 'Solo una empresa puede marcar una contratación';
  end if;
  if not exists (
    select 1 from public.desbloqueos d
    where d.empresa_id = auth.uid() and d.candidato_id = p_candidato
  ) then
    raise exception 'Primero hay que desbloquear el contacto';
  end if;
  insert into public.contrataciones (empresa_id, candidato_id)
  values (auth.uid(), p_candidato)
  on conflict do nothing;
end;
$$;

create or replace function public.guardar_valoracion(
  p_candidato uuid,
  p_nota smallint,
  p_puntualidad smallint,
  p_profesionalidad smallint,
  p_calidad smallint,
  p_volveria boolean,
  p_comentario text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comentario text := nullif(btrim(coalesce(p_comentario, '')), '');
  v_demo boolean := false;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if public.es_admin() then
    raise exception 'La cuenta de administrador no valora contrataciones';
  end if;
  if not public.es_empresa_compradora() then
    raise exception 'Solo una empresa puede valorar';
  end if;
  if not exists (
    select 1 from public.desbloqueos d
    where d.empresa_id = auth.uid() and d.candidato_id = p_candidato
  ) then
    raise exception 'Solo se valora a un candidato desbloqueado';
  end if;
  if not exists (
    select 1 from public.contrataciones c
    where c.empresa_id = auth.uid() and c.candidato_id = p_candidato
  ) then
    raise exception 'Marca primero la contratación';
  end if;
  if p_nota not between 1 and 5
     or p_puntualidad not between 1 and 5
     or p_profesionalidad not between 1 and 5
     or p_calidad not between 1 and 5
     or p_volveria is null then
    raise exception 'Las notas van de 1 a 5';
  end if;
  if v_comentario is not null and char_length(v_comentario) > 300 then
    raise exception 'El comentario admite como máximo 300 caracteres';
  end if;
  select coalesce(p.es_demo, false) into v_demo
  from public.perfiles p where p.id = p_candidato;

  insert into public.valoraciones (
    empresa_id, candidato_id, nota, puntualidad, profesionalidad, calidad, volveria, comentario, es_demo
  ) values (
    auth.uid(), p_candidato, p_nota, p_puntualidad, p_profesionalidad, p_calidad, p_volveria, v_comentario, v_demo
  )
  on conflict (empresa_id, candidato_id) where empresa_id is not null
  do update set
    nota = excluded.nota,
    puntualidad = excluded.puntualidad,
    profesionalidad = excluded.profesionalidad,
    calidad = excluded.calidad,
    volveria = excluded.volveria,
    comentario = excluded.comentario,
    updated_at = now();
end;
$$;

create or replace function public.estado_contactos()
returns table (
  candidato_id uuid,
  contratado boolean,
  valorada boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select d.candidato_id,
         exists (
           select 1 from public.contrataciones c
           where c.empresa_id = auth.uid() and c.candidato_id = d.candidato_id
         ),
         exists (
           select 1 from public.valoraciones v
           where v.empresa_id = auth.uid() and v.candidato_id = d.candidato_id
         )
  from public.desbloqueos d
  where d.empresa_id = auth.uid()
    and public.es_empresa_compradora();
$$;

create or replace function public.mi_valoracion(p_candidato uuid)
returns table (
  nota smallint,
  puntualidad smallint,
  profesionalidad smallint,
  calidad smallint,
  volveria boolean,
  comentario text
)
language sql
stable
security definer
set search_path = public
as $$
  select v.nota, v.puntualidad, v.profesionalidad, v.calidad, v.volveria, v.comentario
  from public.valoraciones v
  where v.empresa_id = auth.uid()
    and v.candidato_id = p_candidato
    and public.es_empresa_compradora();
$$;

revoke all on function public.marcar_contratado(uuid) from public, anon;
revoke all on function public.guardar_valoracion(uuid, smallint, smallint, smallint, smallint, boolean, text) from public, anon;
revoke all on function public.estado_contactos() from public, anon;
revoke all on function public.mi_valoracion(uuid) from public, anon;
grant execute on function public.marcar_contratado(uuid) to authenticated;
grant execute on function public.guardar_valoracion(uuid, smallint, smallint, smallint, smallint, boolean, text) to authenticated;
grant execute on function public.estado_contactos() to authenticated;
grant execute on function public.mi_valoracion(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Búsquedas guardadas: el administrador no crea búsquedas de empresa.
-- Sigue pudiendo leerlas desde el panel (política de administración).
-- ---------------------------------------------------------------------------

drop policy if exists "empresa crea sus busquedas" on public.busquedas_guardadas;
create policy "empresa crea sus busquedas" on public.busquedas_guardadas
  for insert to authenticated with check (
    empresa_id = auth.uid()
    and public.es_empresa_compradora()
  );

notify pgrst, 'reload schema';
