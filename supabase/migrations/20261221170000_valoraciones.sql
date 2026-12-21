-- Valoraciones privadas de empresas a candidatos.
-- Ni anon ni un candidato pueden leer la tabla ni las funciones.
-- Solo una cuenta con rol empresa o es_admin ve medias y comentarios.
-- El nombre de la empresa no se devuelve: el comentario sale como «Empresa verificada».

create or replace function public.puede_ver_valoraciones()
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
      and (p.rol = 'empresa' or p.es_admin)
  );
$$;

revoke all on function public.puede_ver_valoraciones() from public, anon;
grant execute on function public.puede_ver_valoraciones() to authenticated;

create table if not exists public.contrataciones (
  empresa_id uuid not null references public.perfiles_empresa (user_id) on delete cascade,
  candidato_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (empresa_id, candidato_id)
);

create table if not exists public.valoraciones (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid references public.perfiles_empresa (user_id) on delete cascade,
  candidato_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  nota smallint not null check (nota between 1 and 5),
  puntualidad smallint not null check (puntualidad between 1 and 5),
  profesionalidad smallint not null check (profesionalidad between 1 and 5),
  calidad smallint not null check (calidad between 1 and 5),
  volveria boolean not null,
  comentario text,
  es_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint valoraciones_comentario_chk check (comentario is null or char_length(comentario) <= 300),
  constraint valoraciones_empresa_chk check (empresa_id is not null or es_demo)
);

create unique index if not exists valoraciones_empresa_candidato_uidx
  on public.valoraciones (empresa_id, candidato_id)
  where empresa_id is not null;

comment on table public.valoraciones is
  'Valoraciones privadas. No hay lectura directa desde la web. Las de ejemplo llevan es_demo y se borran con el candidato.';

alter table public.contrataciones enable row level security;
alter table public.valoraciones enable row level security;

revoke all on public.contrataciones from public, anon, authenticated;
revoke all on public.valoraciones from public, anon, authenticated;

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
  if not exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.rol = 'empresa'
  ) then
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
  if not exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.rol = 'empresa'
  ) then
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
    and exists (
      select 1 from public.perfiles p
      where p.id = auth.uid() and p.rol = 'empresa'
    );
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
    and exists (
      select 1 from public.perfiles p
      where p.id = auth.uid() and p.rol = 'empresa'
    );
$$;

create or replace function public.resumen_valoraciones()
returns table (
  candidato_id uuid,
  media numeric,
  total integer,
  pct_volveria integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.puede_ver_valoraciones() then
    raise exception 'No autorizado';
  end if;
  return query
  select v.candidato_id,
         round(avg(v.nota)::numeric, 1),
         count(*)::int,
         round(100.0 * count(*) filter (where v.volveria) / count(*))::int
  from public.valoraciones v
  group by v.candidato_id;
end;
$$;

create or replace function public.detalle_valoraciones(p_candidato uuid)
returns table (
  media numeric,
  total integer,
  pct_volveria integer,
  media_puntualidad numeric,
  media_profesionalidad numeric,
  media_calidad numeric,
  comentarios jsonb
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.puede_ver_valoraciones() then
    raise exception 'No autorizado';
  end if;
  return query
  select round(avg(v.nota)::numeric, 1),
         count(*)::int,
         round(100.0 * count(*) filter (where v.volveria) / count(*))::int,
         round(avg(v.puntualidad)::numeric, 1),
         round(avg(v.profesionalidad)::numeric, 1),
         round(avg(v.calidad)::numeric, 1),
         coalesce(
           jsonb_agg(
             jsonb_build_object(
               'fecha', v.created_at,
               'comentario', v.comentario,
               'autor', 'Empresa verificada'
             )
             order by v.created_at desc
           ) filter (where v.comentario is not null),
           '[]'::jsonb
         )
  from public.valoraciones v
  where v.candidato_id = p_candidato;
end;
$$;

revoke all on function public.marcar_contratado(uuid) from public, anon;
revoke all on function public.guardar_valoracion(uuid, smallint, smallint, smallint, smallint, boolean, text) from public, anon;
revoke all on function public.estado_contactos() from public, anon;
revoke all on function public.mi_valoracion(uuid) from public, anon;
revoke all on function public.resumen_valoraciones() from public, anon;
revoke all on function public.detalle_valoraciones(uuid) from public, anon;

grant execute on function public.marcar_contratado(uuid) to authenticated;
grant execute on function public.guardar_valoracion(uuid, smallint, smallint, smallint, smallint, boolean, text) to authenticated;
grant execute on function public.estado_contactos() to authenticated;
grant execute on function public.mi_valoracion(uuid) to authenticated;
grant execute on function public.resumen_valoraciones() to authenticated;
grant execute on function public.detalle_valoraciones(uuid) to authenticated;

-- Ejemplos sobre candidatos DEMO que ya salen en el buscador.
-- empresa_id queda vacío: no se atribuyen a la cuenta real de Javier.
insert into public.valoraciones (
  empresa_id, candidato_id, nota, puntualidad, profesionalidad, calidad, volveria, comentario, es_demo
)
select null, v.id, s.nota, s.puntualidad, s.profesionalidad, s.calidad, s.volveria, s.comentario, true
from public.v_candidatos_publicos v
join (
  values
    ('001aab59-c6f9-46db-9425-50a02256e641'::uuid, 5, 5, 5, 4, true, 'Llegó a su hora y el servicio salió bien.'),
    ('001aab59-c6f9-46db-9425-50a02256e641'::uuid, 4, 4, 5, 4, true, 'Trato correcto con el equipo. Lo volveríamos a pedir.'),
    ('035781ca-2519-424e-b0cf-c4b36d54ad77'::uuid, 4, 3, 4, 5, true, 'Buen trabajo en sala. Un poco justo de tiempo al cierre.'),
    ('042d58e3-d260-401c-a5ee-b9946131af1c'::uuid, 3, 3, 3, 3, false, 'Cumplió el turno, pero no encajó con el ritmo del local.'),
    ('0b23e59f-cde9-44c7-807a-7c2e4f9c0dd6'::uuid, 5, 5, 4, 5, true, 'Muy profesional. El cliente quedó contento.'),
    ('0d10faba-3feb-4aae-89ad-ad08e08ca131'::uuid, 4, 4, 4, 4, true, null)
) as s(id, nota, puntualidad, profesionalidad, calidad, volveria, comentario)
  on s.id = v.id
where v.es_demo
  and not exists (
    select 1 from public.valoraciones x
    where x.candidato_id = s.id and x.es_demo and x.comentario is not distinct from s.comentario
  );

notify pgrst, 'reload schema';
