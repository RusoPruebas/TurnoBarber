-- Datos del administrador de cada barbería (teléfono, notas, pagado hasta)
-- y permisos para eliminar una cuenta del todo.
-- Ejecutar una vez en Supabase > SQL Editor, después de admin.sql.

-- 1. Tabla con los datos que solo ve el administrador.
--    Una fila por cuenta; si se borra la cuenta, se borra su fila.
create table if not exists public.admin_datos (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  telefono text,
  notas text,
  pagado_hasta date,
  actualizado timestamptz not null default now()
);

-- Con RLS activado y sin ninguna política, nadie puede leerla ni escribirla desde la app,
-- ni siquiera con sesión. Solo la función del servidor (clave secreta) puede.
alter table public.admin_datos enable row level security;
revoke all on public.admin_datos from anon, authenticated;
grant select, insert, update, delete on public.admin_datos to service_role;

-- 2. Para "Eliminar definitivamente": la función del servidor borra las citas,
--    los clientes y la barbería de la cuenta antes de borrar la cuenta.
grant select, delete on public.citas to service_role;
grant select, delete on public.clientes to service_role;
grant select, delete on public.negocios to service_role;
