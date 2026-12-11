-- =====================================================================
-- Ruvi · Kairu - Migración 002: usuario corto en el perfil
-- El colegio entrega a cada familia y monitora un usuario corto (juan.perez).
-- Supabase Auth guarda el correo interno juan.perez@usuarios.ruvi.app;
-- aquí se guarda el usuario para mostrarlo en el panel del colegio.
-- Lo llenan las funciones del servidor `cuentas` (supabase/functions/cuentas).
-- =====================================================================

alter table public.profiles
  add column if not exists username text unique
  check (username is null or username ~ '^[a-z0-9._-]{3,40}$');

-- El coordinador no puede cambiar el rol ni el usuario de nadie desde el cliente:
-- las cuentas se crean y modifican solo por la función `cuentas` (service_role).
drop policy if exists profile_coord_school on public.profiles;
create policy profile_coord_read on public.profiles for select
  using (public.is_coordinator_of(school_id));
