-- Panel de administrador de TurnoBarber.
-- Ejecutar una vez en Supabase > SQL Editor.

-- 1. Marcarte como administrador (cambia el correo por el tuyo).
--    Se guarda en app_metadata, que solo se puede cambiar desde el servidor:
--    un usuario normal no puede ponérselo a sí mismo.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"admin": true}'::jsonb
where email = 'admin@admin.com';

-- 2. Recuentos para el panel: solo números por barbería, nunca datos de clientes.
create or replace function public.admin_recuentos()
returns table (
  owner_id uuid,
  nombre text,
  titular text,
  clientes bigint,
  citas_mes bigint,
  proximas bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    n.owner_id,
    n.nombre::text,
    n.titular::text,
    (select count(*) from public.clientes c where c.negocio_id = n.id),
    (select count(*) from public.citas ci
      where ci.negocio_id = n.id
        and ci.fecha >= date_trunc('month', current_date)::date
        and ci.fecha < (date_trunc('month', current_date) + interval '1 month')::date),
    (select count(*) from public.citas ci
      where ci.negocio_id = n.id and ci.fecha >= current_date)
  from public.negocios n
$$;

-- Solo la función del servidor (con la clave secreta) puede usarla.
-- Nadie desde la app, ni siquiera un usuario con sesión.
revoke all on function public.admin_recuentos() from public, anon, authenticated;
grant execute on function public.admin_recuentos() to service_role;

-- 3. La función del servidor crea el negocio de cada cuenta nueva.
grant select, insert on public.negocios to service_role;
