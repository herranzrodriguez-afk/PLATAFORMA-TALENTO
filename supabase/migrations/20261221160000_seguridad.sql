-- Avisos de seguridad del proyecto. No cambia el buscador ni los datos.
-- La vista pública sigue siendo security definer a propósito: si pasara a
-- security invoker, haría falta abrir perfiles_candidato a cualquiera y
-- ahí están el teléfono, el correo y las rutas del currículum.

alter function public.touch_updated_at() set search_path = public;
alter function public.meta_texto(jsonb, text, integer) set search_path = public;
alter function public.meta_numero(jsonb, text) set search_path = public;
alter function public.meta_fecha(jsonb, text) set search_path = public;
alter function public.meta_bool(jsonb, text) set search_path = public;

-- El catálogo anónimo ya no llama a es_admin(). Quien no ha entrado solo ve lo activo.
drop policy if exists "catalogo de categorias visible" on public.categorias;
create policy "catalogo de categorias visible"
  on public.categorias for select to anon
  using (activa);
drop policy if exists "catalogo de categorias con sesion" on public.categorias;
create policy "catalogo de categorias con sesion"
  on public.categorias for select to authenticated
  using (activa or public.es_admin());

drop policy if exists "catalogo de subcategorias visible" on public.subcategorias;
create policy "catalogo de subcategorias visible"
  on public.subcategorias for select to anon
  using (activa);
drop policy if exists "catalogo de subcategorias con sesion" on public.subcategorias;
create policy "catalogo de subcategorias con sesion"
  on public.subcategorias for select to authenticated
  using (activa or public.es_admin());

revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;

revoke all on function public.guardar_categorias_candidato(text[], text[]) from public, anon;
grant execute on function public.guardar_categorias_candidato(text[], text[]) to authenticated;

-- Tabla antigua cerrada. La política deja constancia de que nadie la lee.
drop policy if exists "tabla antigua sin acceso" on public.candidatos;
create policy "tabla antigua sin acceso"
  on public.candidatos for all to anon, authenticated
  using (false)
  with check (false);

notify pgrst, 'reload schema';
