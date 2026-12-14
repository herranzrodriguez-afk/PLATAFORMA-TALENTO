-- Precios, créditos, compras y desbloqueos de contacto.
-- El contacto de un candidato solo sale por las funciones de abajo, si hay desbloqueo.
-- Los perfiles demo se pueden abrir sin gastar créditos, para pruebas.

create table if not exists public.precios (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  nombre text not null,
  creditos int not null check (creditos > 0),
  importe_centimos int not null check (importe_centimos > 0),
  activo boolean not null default true
);

insert into public.precios (id, nombre, creditos, importe_centimos) values
  ('contacto', 'Desbloquear un contacto', 1, 499),
  ('paquete_10', 'Paquete de 10 contactos', 10, 3990)
on conflict (id) do nothing;

create table if not exists public.creditos_empresa (
  empresa_id uuid primary key references public.perfiles_empresa (user_id) on delete cascade,
  saldo int not null default 0 check (saldo >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.compras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.perfiles_empresa (user_id) on delete cascade,
  precio_id text not null references public.precios (id),
  creditos int not null,
  importe_centimos int not null,
  stripe_session_id text unique,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'pagada', 'fallida')),
  created_at timestamptz not null default now()
);

create table if not exists public.desbloqueos (
  empresa_id uuid not null references public.perfiles_empresa (user_id) on delete cascade,
  candidato_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  es_demo boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (empresa_id, candidato_id)
);

alter table public.precios enable row level security;
alter table public.creditos_empresa enable row level security;
alter table public.compras enable row level security;
alter table public.desbloqueos enable row level security;

revoke all on public.precios from public, anon, authenticated;
revoke all on public.creditos_empresa from public, anon, authenticated;
revoke all on public.compras from public, anon, authenticated;
revoke all on public.desbloqueos from public, anon, authenticated;

grant select on public.precios to anon, authenticated;
grant select on public.creditos_empresa to authenticated;
grant select on public.compras to authenticated;
grant select on public.desbloqueos to authenticated;

drop policy if exists "precios activos" on public.precios;
create policy "precios activos" on public.precios
  for select to anon, authenticated using (activo);

drop policy if exists "empresa lee sus creditos" on public.creditos_empresa;
create policy "empresa lee sus creditos" on public.creditos_empresa
  for select to authenticated using (empresa_id = auth.uid());

drop policy if exists "empresa lee sus compras" on public.compras;
create policy "empresa lee sus compras" on public.compras
  for select to authenticated using (empresa_id = auth.uid());

drop policy if exists "empresa lee sus desbloqueos" on public.desbloqueos;
create policy "empresa lee sus desbloqueos" on public.desbloqueos
  for select to authenticated using (empresa_id = auth.uid());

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
  if not exists (
    select 1 from public.perfiles p
    where p.id = auth.uid() and p.rol = 'empresa'
  ) then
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
  where d.empresa_id = auth.uid();
$$;

revoke all on function public.desbloquear_contacto(uuid) from public, anon;
revoke all on function public.listar_desbloqueos() from public, anon;
grant execute on function public.desbloquear_contacto(uuid) to authenticated;
grant execute on function public.listar_desbloqueos() to authenticated;
