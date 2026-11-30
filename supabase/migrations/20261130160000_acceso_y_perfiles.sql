-- Empresa Talento — acceso seguro, perfiles y catálogo de categorías
-- Aplicar ESTE archivo primero, entero, en el editor SQL de Supabase.
-- No guarda contraseñas. La contraseña vive solo en Supabase Auth (auth.users).
--
-- Catálogo provisional: las filas de categorias / subcategorias son un
-- marcador de posición. Javier las sustituirá por la lista definitiva
-- (id estable en minúsculas; el nombre visible se puede cambiar).

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.meta_texto(meta jsonb, clave text, maximo int default 500)
returns text
language sql
immutable
as $$
  select nullif(left(btrim(coalesce(meta->>clave, '')), greatest(maximo, 1)), '');
$$;

create or replace function public.meta_numero(meta jsonb, clave text)
returns numeric
language plpgsql
immutable
as $$
begin
  if meta is null or meta->>clave is null or btrim(meta->>clave) = '' then
    return null;
  end if;
  return btrim(meta->>clave)::numeric;
exception when others then
  return null;
end;
$$;

create or replace function public.meta_fecha(meta jsonb, clave text)
returns date
language plpgsql
immutable
as $$
begin
  if meta is null or meta->>clave is null or btrim(meta->>clave) = '' then
    return null;
  end if;
  return btrim(meta->>clave)::date;
exception when others then
  return null;
end;
$$;

create or replace function public.meta_bool(meta jsonb, clave text)
returns boolean
language sql
immutable
as $$
  select case
    when meta is null or jsonb_typeof(meta->clave) = 'null' then false
    when jsonb_typeof(meta->clave) = 'boolean' then (meta->>clave)::boolean
    when lower(meta->>clave) in ('true', 't', '1', 'si', 'sí', 'yes') then true
    else false
  end;
$$;

-- ---------------------------------------------------------------------------
-- Identidad (una fila por usuario de Auth). es_admin no se puede autoasignar.
-- ---------------------------------------------------------------------------

create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol text not null check (rol in ('candidato', 'empresa')),
  es_admin boolean not null default false,
  nombre text not null default '',
  telefono text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.perfiles is
  'Perfil de acceso. rol es candidato o empresa. es_admin solo se cambia desde el editor SQL.';
comment on column public.perfiles.es_admin is
  'Acceso al panel interno. El propio usuario no puede activarlo.';

create or replace function public.proteger_privilegios_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- En el editor SQL no hay JWT: Javier puede marcar es_admin.
  -- Desde la web (anon / authenticated) nadie cambia rol ni es_admin.
  if auth.role() in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then
      new.id := old.id;
      new.rol := old.rol;
      new.es_admin := old.es_admin;
    elsif tg_op = 'INSERT' then
      new.es_admin := false;
      if new.rol is null or new.rol not in ('candidato', 'empresa') then
        new.rol := 'candidato';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists perfiles_proteger_privilegios on public.perfiles;
create trigger perfiles_proteger_privilegios
  before insert or update on public.perfiles
  for each row execute function public.proteger_privilegios_perfil();

drop trigger if exists perfiles_touch on public.perfiles;
create trigger perfiles_touch
  before update on public.perfiles
  for each row execute function public.touch_updated_at();

create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.es_admin from public.perfiles p where p.id = auth.uid()),
    false
  );
$$;

comment on function public.es_admin() is
  'True solo si el usuario de la sesión tiene es_admin. No filtra datos de otras personas por sí sola.';

-- ---------------------------------------------------------------------------
-- Ficha de candidato (datos privados: teléfono, foto, CV)
-- ---------------------------------------------------------------------------

create table if not exists public.perfiles_candidato (
  user_id uuid primary key references public.perfiles (id) on delete cascade,
  nombre text not null default '',
  telefono text,
  provincia text,
  municipio text,
  latitud numeric(9, 6),
  longitud numeric(9, 6),
  tarifa_hora numeric(8, 2),
  disponibilidad jsonb not null default '{}'::jsonb,
  fechas_concretas jsonb not null default '{}'::jsonb,
  fecha_inicio date,
  fecha_fin date,
  experiencia jsonb not null default '[]'::jsonb,
  foto_ruta text,
  galeria_rutas text[] not null default '{}',
  cv_ruta text,
  cv_nombre text,
  visible_en_busqueda boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint perfiles_candidato_tarifa_rango check (tarifa_hora is null or (tarifa_hora >= 0 and tarifa_hora <= 500)),
  constraint perfiles_candidato_lat check (latitud is null or (latitud between -90 and 90)),
  constraint perfiles_candidato_lng check (longitud is null or (longitud between -180 and 180)),
  constraint perfiles_candidato_fechas check (fecha_inicio is null or fecha_fin is null or fecha_fin >= fecha_inicio),
  constraint perfiles_candidato_disponibilidad_obj check (jsonb_typeof(disponibilidad) = 'object'),
  constraint perfiles_candidato_fechas_obj check (jsonb_typeof(fechas_concretas) = 'object'),
  constraint perfiles_candidato_experiencia_arr check (jsonb_typeof(experiencia) = 'array')
);

comment on table public.perfiles_candidato is
  'Datos privados del candidato. Teléfono, foto y CV no se exponen a las empresas.';

drop trigger if exists perfiles_candidato_touch on public.perfiles_candidato;
create trigger perfiles_candidato_touch
  before update on public.perfiles_candidato
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Ficha de empresa (los 4 pasos del alta). Sin datos de tarjeta.
-- ---------------------------------------------------------------------------

create table if not exists public.perfiles_empresa (
  user_id uuid primary key references public.perfiles (id) on delete cascade,
  razon_social text not null default '',
  nombre_comercial text,
  cif_nif text,
  tipo_empresa text,
  direccion_fiscal text,
  codigo_postal text,
  ciudad text,
  provincia text,
  pais text default 'España',
  email_facturacion text,
  contacto_facturacion text,
  telefono_facturacion text,
  referencia_interna text,
  misma_direccion_facturacion boolean not null default true,
  direccion_facturacion text,
  responsable_nombre text,
  responsable_apellidos text,
  responsable_cargo text,
  responsable_telefono text,
  email_acceso text,
  area_gestion text,
  metodo_pago text,
  acepta_terminos boolean not null default false,
  acepta_privacidad boolean not null default false,
  acepta_comercial boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.perfiles_empresa.metodo_pago is
  'Solo el método elegido (Tarjeta, domiciliación o por definir). Nunca el número de tarjeta.';

drop trigger if exists perfiles_empresa_touch on public.perfiles_empresa;
create trigger perfiles_empresa_touch
  before update on public.perfiles_empresa
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Catálogo de dos niveles. Lectura pública. Escritura solo admin.
-- ---------------------------------------------------------------------------

create table if not exists public.categorias (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  orden int not null default 100,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subcategorias (
  id text primary key check (id ~ '^[a-z0-9_]{2,40}$'),
  categoria_id text not null references public.categorias (id) on delete restrict,
  nombre text not null check (char_length(btrim(nombre)) between 2 and 80),
  orden int not null default 100,
  activa boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists subcategorias_categoria_idx
  on public.subcategorias (categoria_id, orden);

comment on table public.categorias is
  'Catálogo provisional de categorías principales. Editar aquí; no en el JavaScript.';
comment on table public.subcategorias is
  'Subcategorías de una categoría principal. categoria_id debe existir en categorias.';
comment on column public.categorias.id is
  'Código estable (minusculas y guion bajo). El texto visible es nombre.';

-- Marcador de posición. on conflict do nothing: si Javier ya editó la fila, no se pisa.
insert into public.categorias (id, nombre, orden) values
  ('promotor', 'Promotor / a', 10),
  ('demostrador', 'Demostrador / a', 20),
  ('camarero', 'Camarero / a', 30),
  ('cocinero', 'Cocinero / a', 40),
  ('azafata', 'Azafata / o', 50),
  ('barman', 'Barman', 60),
  ('coctelero', 'Coctelero / a', 70),
  ('ayudante_cocina', 'Ayudante de cocina', 80),
  ('recepcionista', 'Recepcionista', 90),
  ('limpieza', 'Personal de limpieza', 100)
on conflict (id) do nothing;

insert into public.subcategorias (id, categoria_id, nombre, orden) values
  ('promotor_electronica', 'promotor', 'Promotor de electrónica', 10),
  ('promotor_alimentacion', 'promotor', 'Promotor de alimentación', 20),
  ('demostrador_producto', 'demostrador', 'Demostrador de producto', 10),
  ('camarero_sala', 'camarero', 'Camarero de sala', 10),
  ('camarero_barra', 'camarero', 'Camarero de barra', 20),
  ('cocinero_italiano', 'cocinero', 'Cocinero italiano', 10),
  ('cocinero_eventos', 'cocinero', 'Cocinero de eventos', 20),
  ('azafata_imagen', 'azafata', 'Azafata de imagen', 10),
  ('azafata_congresos', 'azafata', 'Azafata de congresos', 20),
  ('barman_discoteca', 'barman', 'Barman de discoteca', 10),
  ('barman_cocteleria', 'barman', 'Barman de coctelería', 20),
  ('coctelero_sala', 'coctelero', 'Coctelero de sala', 10),
  ('ayudante_partida', 'ayudante_cocina', 'Ayudante de partida', 10),
  ('recepcionista_hotel', 'recepcionista', 'Recepcionista de hotel', 10),
  ('limpieza_habitaciones', 'limpieza', 'Limpieza de habitaciones', 10)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Qué categorías ha elegido cada candidato
-- ---------------------------------------------------------------------------

create table if not exists public.candidato_categorias (
  user_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  categoria_id text not null references public.categorias (id) on delete restrict,
  primary key (user_id, categoria_id)
);

create table if not exists public.candidato_subcategorias (
  user_id uuid not null references public.perfiles_candidato (user_id) on delete cascade,
  subcategoria_id text not null references public.subcategorias (id) on delete restrict,
  primary key (user_id, subcategoria_id)
);

create index if not exists candidato_categorias_categoria_idx
  on public.candidato_categorias (categoria_id);
create index if not exists candidato_subcategorias_sub_idx
  on public.candidato_subcategorias (subcategoria_id);

comment on table public.candidato_categorias is
  'Un candidato puede tener varias categorías principales.';
comment on table public.candidato_subcategorias is
  'Subcategorías elegidas. Solo tienen sentido si también tiene la categoría padre.';

-- ---------------------------------------------------------------------------
-- Archivo de candidatos antiguos (lo rellena la migración siguiente). Sin contraseña.
-- ---------------------------------------------------------------------------

create table if not exists public.candidatos_archivo (
  id bigint generated always as identity primary key,
  email text,
  nombre text,
  telefono text,
  provincia text,
  municipio text,
  precio numeric,
  datos_originales jsonb,
  archivado_en timestamptz not null default now()
);

create index if not exists candidatos_archivo_email_idx
  on public.candidatos_archivo (lower(email));

comment on table public.candidatos_archivo is
  'Copia de candidatos antiguos SIN contraseña. Solo la ve un administrador. No reutilizar la clave vieja.';

-- ---------------------------------------------------------------------------
-- Alta automática al crear el usuario en Auth
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_rol text := coalesce(meta->>'rol', 'candidato');
  v_nombre text;
  v_telefono text;
  v_arch_nombre text;
  v_arch_telefono text;
  v_arch_provincia text;
  v_arch_municipio text;
  v_arch_precio numeric;
begin
  if v_rol not in ('candidato', 'empresa') then
    v_rol := 'candidato';
  end if;

  v_nombre := coalesce(public.meta_texto(meta, 'nombre', 200), '');
  v_telefono := public.meta_texto(meta, 'telefono', 40);

  -- Si la persona ya estaba en el archivo (mismo correo), completar huecos.
  -- Nunca se copia una contraseña: el archivo no la tiene.
  select a.nombre, a.telefono, a.provincia, a.municipio, a.precio
    into v_arch_nombre, v_arch_telefono, v_arch_provincia, v_arch_municipio, v_arch_precio
  from public.candidatos_archivo a
  where new.email is not null
    and a.email is not null
    and lower(a.email) = lower(new.email)
  order by a.archivado_en desc
  limit 1;

  if v_rol = 'candidato' then
    if v_nombre = '' and v_arch_nombre is not null then
      v_nombre := left(v_arch_nombre, 200);
    end if;
    if v_telefono is null and v_arch_telefono is not null then
      v_telefono := left(v_arch_telefono, 40);
    end if;
  end if;

  insert into public.perfiles (id, rol, es_admin, nombre, telefono, email)
  values (new.id, v_rol, false, coalesce(v_nombre, ''), v_telefono, new.email);

  if v_rol = 'candidato' then
    insert into public.perfiles_candidato (
      user_id, nombre, telefono, provincia, municipio, latitud, longitud,
      tarifa_hora, disponibilidad, fechas_concretas, fecha_inicio, fecha_fin, experiencia
    ) values (
      new.id,
      coalesce(v_nombre, ''),
      v_telefono,
      coalesce(public.meta_texto(meta, 'provincia', 120), v_arch_provincia),
      coalesce(public.meta_texto(meta, 'municipio', 120), v_arch_municipio),
      public.meta_numero(meta, 'latitud'),
      public.meta_numero(meta, 'longitud'),
      coalesce(public.meta_numero(meta, 'tarifa_hora'), v_arch_precio),
      case
        when jsonb_typeof(meta->'disponibilidad') = 'object'
         and octet_length((meta->'disponibilidad')::text) < 20000
          then meta->'disponibilidad'
        else '{}'::jsonb
      end,
      case
        when jsonb_typeof(meta->'fechas_concretas') = 'object'
         and octet_length((meta->'fechas_concretas')::text) < 50000
          then meta->'fechas_concretas'
        else '{}'::jsonb
      end,
      public.meta_fecha(meta, 'fecha_inicio'),
      public.meta_fecha(meta, 'fecha_fin'),
      case
        when jsonb_typeof(meta->'experiencia') = 'array'
         and octet_length((meta->'experiencia')::text) < 20000
          then meta->'experiencia'
        else '[]'::jsonb
      end
    );

    if jsonb_typeof(meta->'categorias') = 'array' then
      insert into public.candidato_categorias (user_id, categoria_id)
      select new.id, c.id
      from public.categorias c
      where c.activa
        and c.id in (
          select value
          from jsonb_array_elements_text(meta->'categorias')
          limit 20
        );
    end if;

    if jsonb_typeof(meta->'subcategorias') = 'array' then
      insert into public.candidato_subcategorias (user_id, subcategoria_id)
      select new.id, s.id
      from public.subcategorias s
      join public.candidato_categorias cc
        on cc.categoria_id = s.categoria_id
       and cc.user_id = new.id
      where s.activa
        and s.id in (
          select value
          from jsonb_array_elements_text(meta->'subcategorias')
          limit 40
        );
    end if;

  elsif v_rol = 'empresa' then
    insert into public.perfiles_empresa (
      user_id, razon_social, nombre_comercial, cif_nif, tipo_empresa,
      direccion_fiscal, codigo_postal, ciudad, provincia, pais,
      email_facturacion, contacto_facturacion, telefono_facturacion, referencia_interna,
      misma_direccion_facturacion, direccion_facturacion,
      responsable_nombre, responsable_apellidos, responsable_cargo, responsable_telefono,
      email_acceso, area_gestion, metodo_pago,
      acepta_terminos, acepta_privacidad, acepta_comercial
    ) values (
      new.id,
      coalesce(public.meta_texto(meta, 'razon_social', 200), v_nombre, ''),
      public.meta_texto(meta, 'nombre_comercial', 200),
      public.meta_texto(meta, 'cif_nif', 20),
      public.meta_texto(meta, 'tipo_empresa', 80),
      public.meta_texto(meta, 'direccion_fiscal', 300),
      public.meta_texto(meta, 'codigo_postal', 12),
      public.meta_texto(meta, 'ciudad', 120),
      public.meta_texto(meta, 'provincia', 120),
      coalesce(public.meta_texto(meta, 'pais', 80), 'España'),
      public.meta_texto(meta, 'email_facturacion', 320),
      public.meta_texto(meta, 'contacto_facturacion', 200),
      public.meta_texto(meta, 'telefono_facturacion', 40),
      public.meta_texto(meta, 'referencia_interna', 120),
      public.meta_bool(meta, 'misma_direccion_facturacion'),
      public.meta_texto(meta, 'direccion_facturacion', 300),
      public.meta_texto(meta, 'responsable_nombre', 120),
      public.meta_texto(meta, 'responsable_apellidos', 160),
      public.meta_texto(meta, 'responsable_cargo', 120),
      public.meta_texto(meta, 'responsable_telefono', 40),
      new.email,
      public.meta_texto(meta, 'area_gestion', 80),
      public.meta_texto(meta, 'metodo_pago', 80),
      public.meta_bool(meta, 'acepta_terminos'),
      public.meta_bool(meta, 'acepta_privacidad'),
      public.meta_bool(meta, 'acepta_comercial')
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Sustituye las categorías del candidato en una sola operación.
create or replace function public.guardar_categorias_candidato(
  p_categorias text[],
  p_subcategorias text[]
)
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
    select 1
    from public.perfiles p
    join public.perfiles_candidato c on c.user_id = p.id
    where p.id = auth.uid()
      and p.rol = 'candidato'
  ) then
    raise exception 'No hay ficha de candidato';
  end if;

  delete from public.candidato_subcategorias where user_id = auth.uid();
  delete from public.candidato_categorias where user_id = auth.uid();

  insert into public.candidato_categorias (user_id, categoria_id)
  select auth.uid(), c.id
  from public.categorias c
  where c.activa
    and c.id = any (coalesce(p_categorias, '{}'::text[]));

  insert into public.candidato_subcategorias (user_id, subcategoria_id)
  select auth.uid(), s.id
  from public.subcategorias s
  join public.candidato_categorias cc
    on cc.categoria_id = s.categoria_id
   and cc.user_id = auth.uid()
  where s.activa
    and s.id = any (coalesce(p_subcategorias, '{}'::text[]));
end;
$$;

-- ---------------------------------------------------------------------------
-- Vista pública del buscador: sin nombre, correo, teléfono, foto ni CV.
-- security_invoker = false a propósito. La tabla base solo la lee el dueño;
-- esta vista es la única lectura pública y solo con columnas no sensibles.
-- OFFSET 0 evita que se pueda escribir a través de la vista.
-- ---------------------------------------------------------------------------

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
  pc.fecha_fin
from public.perfiles_candidato pc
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
where pc.visible_en_busqueda
  and pc.provincia is not null
  and pc.municipio is not null
  and pc.tarifa_hora is not null
  and pc.latitud is not null
  and pc.longitud is not null
offset 0;

comment on view public.v_candidatos_publicos is
  'Mapa y búsqueda: categoría, zona, tarifa y disponibilidad. Sin datos de contacto.';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.perfiles enable row level security;
alter table public.perfiles_candidato enable row level security;
alter table public.perfiles_empresa enable row level security;
alter table public.categorias enable row level security;
alter table public.subcategorias enable row level security;
alter table public.candidato_categorias enable row level security;
alter table public.candidato_subcategorias enable row level security;
alter table public.candidatos_archivo enable row level security;

revoke all on public.perfiles from public, anon, authenticated;
revoke all on public.perfiles_candidato from public, anon, authenticated;
revoke all on public.perfiles_empresa from public, anon, authenticated;
revoke all on public.categorias from public, anon, authenticated;
revoke all on public.subcategorias from public, anon, authenticated;
revoke all on public.candidato_categorias from public, anon, authenticated;
revoke all on public.candidato_subcategorias from public, anon, authenticated;
revoke all on public.candidatos_archivo from public, anon, authenticated;
revoke all on public.v_candidatos_publicos from public, anon, authenticated;

grant select, insert, update on public.perfiles to authenticated;
grant select, insert, update on public.perfiles_candidato to authenticated;
grant select, insert, update on public.perfiles_empresa to authenticated;
grant select on public.categorias to anon, authenticated;
grant insert, update, delete on public.categorias to authenticated;
grant select on public.subcategorias to anon, authenticated;
grant insert, update, delete on public.subcategorias to authenticated;
grant select, insert, delete on public.candidato_categorias to authenticated;
grant select, insert, delete on public.candidato_subcategorias to authenticated;
grant select on public.candidatos_archivo to authenticated;
grant select on public.v_candidatos_publicos to anon, authenticated;

drop policy if exists "leer su perfil" on public.perfiles;
create policy "leer su perfil"
  on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_admin());

drop policy if exists "crear su perfil" on public.perfiles;
create policy "crear su perfil"
  on public.perfiles for insert to authenticated
  with check (
    id = auth.uid()
    and es_admin = false
    and rol in ('candidato', 'empresa')
  );

drop policy if exists "actualizar su perfil" on public.perfiles;
create policy "actualizar su perfil"
  on public.perfiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "leer su ficha de candidato" on public.perfiles_candidato;
create policy "leer su ficha de candidato"
  on public.perfiles_candidato for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

drop policy if exists "crear su ficha de candidato" on public.perfiles_candidato;
create policy "crear su ficha de candidato"
  on public.perfiles_candidato for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.perfiles p
      where p.id = auth.uid() and p.rol = 'candidato'
    )
  );

drop policy if exists "actualizar su ficha de candidato" on public.perfiles_candidato;
create policy "actualizar su ficha de candidato"
  on public.perfiles_candidato for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "leer su ficha de empresa" on public.perfiles_empresa;
create policy "leer su ficha de empresa"
  on public.perfiles_empresa for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

drop policy if exists "crear su ficha de empresa" on public.perfiles_empresa;
create policy "crear su ficha de empresa"
  on public.perfiles_empresa for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.perfiles p
      where p.id = auth.uid() and p.rol = 'empresa'
    )
  );

drop policy if exists "actualizar su ficha de empresa" on public.perfiles_empresa;
create policy "actualizar su ficha de empresa"
  on public.perfiles_empresa for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "catalogo de categorias visible" on public.categorias;
create policy "catalogo de categorias visible"
  on public.categorias for select to anon, authenticated
  using (activa or public.es_admin());

drop policy if exists "admin crea categorias" on public.categorias;
create policy "admin crea categorias"
  on public.categorias for insert to authenticated
  with check (public.es_admin());

drop policy if exists "admin actualiza categorias" on public.categorias;
create policy "admin actualiza categorias"
  on public.categorias for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "admin borra categorias" on public.categorias;
create policy "admin borra categorias"
  on public.categorias for delete to authenticated
  using (public.es_admin());

drop policy if exists "catalogo de subcategorias visible" on public.subcategorias;
create policy "catalogo de subcategorias visible"
  on public.subcategorias for select to anon, authenticated
  using (activa or public.es_admin());

drop policy if exists "admin crea subcategorias" on public.subcategorias;
create policy "admin crea subcategorias"
  on public.subcategorias for insert to authenticated
  with check (public.es_admin());

drop policy if exists "admin actualiza subcategorias" on public.subcategorias;
create policy "admin actualiza subcategorias"
  on public.subcategorias for update to authenticated
  using (public.es_admin())
  with check (public.es_admin());

drop policy if exists "admin borra subcategorias" on public.subcategorias;
create policy "admin borra subcategorias"
  on public.subcategorias for delete to authenticated
  using (public.es_admin());

drop policy if exists "leer sus categorias" on public.candidato_categorias;
create policy "leer sus categorias"
  on public.candidato_categorias for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

drop policy if exists "añadir sus categorias" on public.candidato_categorias;
create policy "añadir sus categorias"
  on public.candidato_categorias for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.categorias c
      where c.id = categoria_id and c.activa
    )
  );

drop policy if exists "quitar sus categorias" on public.candidato_categorias;
create policy "quitar sus categorias"
  on public.candidato_categorias for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "leer sus subcategorias" on public.candidato_subcategorias;
create policy "leer sus subcategorias"
  on public.candidato_subcategorias for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

drop policy if exists "añadir sus subcategorias" on public.candidato_subcategorias;
create policy "añadir sus subcategorias"
  on public.candidato_subcategorias for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.subcategorias s
      join public.candidato_categorias cc
        on cc.categoria_id = s.categoria_id
       and cc.user_id = auth.uid()
      where s.id = subcategoria_id
        and s.activa
    )
  );

drop policy if exists "quitar sus subcategorias" on public.candidato_subcategorias;
create policy "quitar sus subcategorias"
  on public.candidato_subcategorias for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "admin lee el archivo" on public.candidatos_archivo;
create policy "admin lee el archivo"
  on public.candidatos_archivo for select to authenticated
  using (public.es_admin());

-- ---------------------------------------------------------------------------
-- Permisos de funciones. No son parte de la API pública.
-- ---------------------------------------------------------------------------

revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.meta_texto(jsonb, text, int) from public, anon, authenticated;
revoke all on function public.meta_numero(jsonb, text) from public, anon, authenticated;
revoke all on function public.meta_fecha(jsonb, text) from public, anon, authenticated;
revoke all on function public.meta_bool(jsonb, text) from public, anon, authenticated;
revoke all on function public.proteger_privilegios_perfil() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.es_admin() from public;
revoke all on function public.guardar_categorias_candidato(text[], text[]) from public;

grant execute on function public.es_admin() to anon, authenticated;
grant execute on function public.guardar_categorias_candidato(text[], text[]) to authenticated;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.handle_new_user() to supabase_auth_admin;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.handle_new_user() to service_role;
  end if;
end;
$$;
