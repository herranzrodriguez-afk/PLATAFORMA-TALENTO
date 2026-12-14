-- Fecha de aceptación de condiciones y privacidad.
-- El alta por correo copia los datos desde los metadatos de Auth.

alter table public.perfiles_candidato
  add column if not exists acepta_terminos boolean not null default false;
alter table public.perfiles_candidato
  add column if not exists acepta_privacidad boolean not null default false;
alter table public.perfiles_candidato
  add column if not exists acepta_terminos_en timestamptz;
alter table public.perfiles_candidato
  add column if not exists acepta_privacidad_en timestamptz;

alter table public.perfiles_empresa
  add column if not exists acepta_terminos_en timestamptz;
alter table public.perfiles_empresa
  add column if not exists acepta_privacidad_en timestamptz;
alter table public.perfiles_empresa
  add column if not exists acepta_sin_desistimiento boolean not null default false;
alter table public.perfiles_empresa
  add column if not exists acepta_sin_desistimiento_en timestamptz;

comment on column public.perfiles_candidato.acepta_terminos_en is
  'Momento en que el candidato aceptó las condiciones y la privacidad.';
comment on column public.perfiles_empresa.acepta_sin_desistimiento_en is
  'Momento en que la empresa aceptó que no hay desistimiento tras ver un contacto.';

create or replace function public.completar_aceptacion_legal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if coalesce(meta->>'rol', 'candidato') = 'empresa' then
    update public.perfiles_empresa
      set acepta_terminos = public.meta_bool(meta, 'acepta_terminos'),
          acepta_privacidad = public.meta_bool(meta, 'acepta_privacidad'),
          acepta_terminos_en = case when public.meta_bool(meta, 'acepta_terminos') then now() else null end,
          acepta_privacidad_en = case when public.meta_bool(meta, 'acepta_privacidad') then now() else null end,
          acepta_sin_desistimiento = public.meta_bool(meta, 'acepta_sin_desistimiento'),
          acepta_sin_desistimiento_en = case when public.meta_bool(meta, 'acepta_sin_desistimiento') then now() else null end
    where user_id = new.id;
  else
    update public.perfiles_candidato
      set acepta_terminos = public.meta_bool(meta, 'acepta_terminos'),
          acepta_privacidad = public.meta_bool(meta, 'acepta_privacidad'),
          acepta_terminos_en = case when public.meta_bool(meta, 'acepta_terminos') then now() else null end,
          acepta_privacidad_en = case when public.meta_bool(meta, 'acepta_privacidad') then now() else null end
    where user_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_aceptacion on auth.users;
create trigger on_auth_user_aceptacion
  after insert on auth.users
  for each row execute function public.completar_aceptacion_legal();

revoke all on function public.completar_aceptacion_legal() from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    grant execute on function public.completar_aceptacion_legal() to supabase_auth_admin;
  end if;
end $$;
