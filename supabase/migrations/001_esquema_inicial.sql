-- =====================================================================
-- RutaCrea (Frixmoon) - Migración 001: esquema inicial, versión 1
-- Base: PostgreSQL en Supabase. Sin R2 (se agrega en la versión 2).
-- Referencia: especificación técnica en cascada, sección "Modelo de datos".
-- =====================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type public.user_role      as enum ('admin', 'coordinator', 'monitor', 'parent');
create type public.shift_type     as enum ('morning', 'afternoon');
create type public.trip_status    as enum ('active', 'finished', 'cancelled');
create type public.boarding_event as enum ('boarded', 'alighted', 'no_show', 'arrived_school');
create type public.capture_method as enum ('qr', 'manual');
create type public.device_platform as enum ('android', 'web');
create type public.incident_type  as enum ('traffic', 'mechanical', 'accident', 'other');

-- ---------------------------------------------------------------------
-- Organización y usuarios
-- ---------------------------------------------------------------------
create table public.schools (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  nit         text unique,
  city        text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  school_id   uuid references public.schools (id),
  role        public.user_role not null,
  full_name   text not null,
  phone       text,
  created_at  timestamptz not null default now(),
  constraint profiles_school_required check (role = 'admin' or school_id is not null)
);

create table public.device_tokens (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  token         text not null unique,
  platform      public.device_platform not null,
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Estudiantes
-- ---------------------------------------------------------------------
create table public.students (
  id          uuid primary key default gen_random_uuid(),
  school_id   uuid not null references public.schools (id),
  full_name   text not null,
  grade       text,
  photo_path  text,               -- ruta en Supabase Storage (bucket "student-photos")
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.guardians (
  parent_id     uuid not null references public.profiles (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  relationship  text,             -- madre, padre, acudiente...
  created_at    timestamptz not null default now(),
  primary key (parent_id, student_id)
);

create table public.consents (
  id              uuid primary key default gen_random_uuid(),
  parent_id       uuid not null references public.profiles (id) on delete cascade,
  student_id      uuid not null references public.students (id) on delete cascade,
  policy_version  text not null,
  accepted_at     timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  unique (parent_id, student_id, policy_version)
);

-- El QR del carnet lleva un token firmado; aquí solo se guarda su hash (RNF-05).
create table public.qr_credentials (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  token_hash  text not null unique,
  issued_at   timestamptz not null default now(),
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);
create unique index qr_one_active_per_student
  on public.qr_credentials (student_id) where revoked_at is null;

-- ---------------------------------------------------------------------
-- Rutas
-- ---------------------------------------------------------------------
create table public.routes (
  id             uuid primary key default gen_random_uuid(),
  school_id      uuid not null references public.schools (id),
  name           text not null,
  vehicle_plate  text,
  driver_name    text,
  monitor_id     uuid references public.profiles (id),
  active         boolean not null default true,
  created_at     timestamptz not null default now()
);

create table public.stops (
  id           uuid primary key default gen_random_uuid(),
  route_id     uuid not null references public.routes (id) on delete cascade,
  name         text not null,
  lat          double precision not null,
  lng          double precision not null,
  order_index  int not null,
  created_at   timestamptz not null default now(),
  unique (route_id, order_index)
);

create table public.route_students (
  route_id    uuid not null references public.routes (id) on delete cascade,
  student_id  uuid not null references public.students (id) on delete cascade,
  stop_id     uuid not null references public.stops (id),
  shift       public.shift_type not null,
  created_at  timestamptz not null default now(),
  primary key (route_id, student_id, shift)
);

-- ---------------------------------------------------------------------
-- Operación diaria
-- ---------------------------------------------------------------------
create table public.trips (
  id              uuid primary key default gen_random_uuid(),
  route_id        uuid not null references public.routes (id),
  monitor_id      uuid not null references public.profiles (id),
  shift           public.shift_type not null,
  status          public.trip_status not null default 'active',
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  eta_school_at   timestamptz,
  eta_updated_at  timestamptz,
  created_at      timestamptz not null default now()
);
create unique index trips_one_active_per_route
  on public.trips (route_id) where status = 'active';

-- ETA por parada (la calcula la función programada cada 2 minutos).
create table public.trip_stop_etas (
  trip_id     uuid not null references public.trips (id) on delete cascade,
  stop_id     uuid not null references public.stops (id),
  eta_at      timestamptz not null,
  updated_at  timestamptz not null default now(),
  primary key (trip_id, stop_id)
);

create table public.trip_positions (
  id           bigint generated always as identity primary key,
  trip_id      uuid not null references public.trips (id) on delete cascade,
  lat          double precision not null,
  lng          double precision not null,
  speed        real,
  recorded_at  timestamptz not null,
  created_at   timestamptz not null default now()
);
create index trip_positions_trip_time on public.trip_positions (trip_id, recorded_at desc);
create index trip_positions_created on public.trip_positions (created_at);

create table public.boarding_events (
  id               uuid primary key default gen_random_uuid(),
  trip_id          uuid not null references public.trips (id),
  student_id       uuid not null references public.students (id),
  event            public.boarding_event not null,
  method           public.capture_method not null,
  lat              double precision,
  lng              double precision,
  occurred_at      timestamptz not null,
  recorded_by      uuid not null references public.profiles (id),
  client_event_id  uuid not null unique,   -- evita duplicados al sincronizar sin señal
  created_at       timestamptz not null default now()
);
create index boarding_events_student_time on public.boarding_events (student_id, occurred_at desc);
create index boarding_events_trip on public.boarding_events (trip_id);

create table public.absence_notices (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students (id) on delete cascade,
  date        date not null,
  shift       public.shift_type,           -- null = todo el día
  created_by  uuid not null references public.profiles (id),
  created_at  timestamptz not null default now(),
  unique (student_id, date, shift)
);

create table public.incidents (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  type        public.incident_type not null,
  message     text not null,
  created_by  uuid not null references public.profiles (id),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Minijuego: mascota Ruvi por estudiante (sin anuncios, sin compras)
-- ---------------------------------------------------------------------
create table public.pets (
  student_id      uuid primary key references public.students (id) on delete cascade,
  xp              int  not null default 0 check (xp >= 0),
  cookies_today   int  not null default 10 check (cookies_today between 0 and 10),
  last_fed_on     date,
  updated_at      timestamptz not null default now()
);

-- Dar una galleta: máximo 10 al día; el nivel es xp / 5 + 1 (se calcula en la app).
create or replace function public.feed_pet(p_student uuid) returns public.pets
language plpgsql security definer set search_path = public as $$
declare r public.pets;
begin
  if not public.is_guardian_of(p_student) then
    raise exception 'sin permiso' using errcode = '42501';
  end if;
  insert into public.pets (student_id) values (p_student) on conflict do nothing;
  update public.pets
     set cookies_today = case when last_fed_on is distinct from current_date then 10 else cookies_today end,
         last_fed_on   = current_date
   where student_id = p_student;
  update public.pets
     set xp = xp + 1, cookies_today = cookies_today - 1, updated_at = now()
   where student_id = p_student and cookies_today > 0
  returning * into r;
  if r.student_id is null then select * into r from public.pets where student_id = p_student; end if;
  return r;
end $$;

-- ---------------------------------------------------------------------
-- Control
-- ---------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id),
  action      text not null,
  entity      text not null,
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);

-- =====================================================================
-- Funciones auxiliares para RLS (security definer evita recursión)
-- =====================================================================
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create or replace function public.my_school() returns uuid
language sql stable security definer set search_path = public as $$
  select school_id from public.profiles where id = auth.uid()
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create or replace function public.is_coordinator_of(p_school uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'coordinator' and public.my_school() = p_school, false)
$$;

create or replace function public.is_guardian_of(p_student uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.guardians
                 where parent_id = auth.uid() and student_id = p_student)
$$;

-- El padre ve una ruta solo si uno de sus hijos va en ella.
create or replace function public.parent_sees_route(p_route uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.route_students rs
                 join public.guardians g on g.student_id = rs.student_id
                 where rs.route_id = p_route and g.parent_id = auth.uid())
$$;

create or replace function public.is_monitor_of(p_route uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.routes
                 where id = p_route and monitor_id = auth.uid())
$$;

create or replace function public.route_school(p_route uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select school_id from public.routes where id = p_route
$$;

create or replace function public.trip_route(p_trip uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select route_id from public.trips where id = p_trip
$$;

create or replace function public.trip_is_active(p_trip uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trips where id = p_trip and status = 'active')
$$;

create or replace function public.student_school(p_student uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select school_id from public.students where id = p_student
$$;

-- =====================================================================
-- Seguridad por fila (RLS)
-- =====================================================================
alter table public.schools          enable row level security;
alter table public.profiles         enable row level security;
alter table public.device_tokens    enable row level security;
alter table public.students         enable row level security;
alter table public.guardians        enable row level security;
alter table public.consents         enable row level security;
alter table public.qr_credentials   enable row level security;
alter table public.routes           enable row level security;
alter table public.stops            enable row level security;
alter table public.route_students   enable row level security;
alter table public.trips            enable row level security;
alter table public.trip_stop_etas   enable row level security;
alter table public.trip_positions   enable row level security;
alter table public.boarding_events  enable row level security;
alter table public.absence_notices  enable row level security;
alter table public.incidents        enable row level security;
alter table public.audit_log        enable row level security;
alter table public.pets             enable row level security;

-- Administrador: acceso total a todo (las Edge Functions usan service_role y saltan RLS).
do $$
declare t text;
begin
  foreach t in array array['schools','profiles','device_tokens','students','guardians','consents',
    'qr_credentials','routes','stops','route_students','trips','trip_stop_etas','trip_positions',
    'boarding_events','absence_notices','incidents','audit_log','pets']
  loop
    execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- schools
create policy school_read_own on public.schools for select
  using (id = public.my_school());

-- profiles
create policy profile_read_self on public.profiles for select
  using (id = auth.uid());
create policy profile_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());
create policy profile_coord_school on public.profiles for all
  using (public.is_coordinator_of(school_id))
  with check (public.is_coordinator_of(school_id) and role in ('monitor', 'parent'));

-- device_tokens: cada usuario maneja los suyos
create policy token_owner on public.device_tokens for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- students
create policy student_coord on public.students for all
  using (public.is_coordinator_of(school_id)) with check (public.is_coordinator_of(school_id));
create policy student_parent_read on public.students for select
  using (public.is_guardian_of(id));
create policy student_monitor_read on public.students for select
  using (exists (select 1 from public.route_students rs
                 where rs.student_id = students.id and public.is_monitor_of(rs.route_id)));

-- guardians
create policy guardian_coord on public.guardians for all
  using (public.is_coordinator_of(public.student_school(student_id)))
  with check (public.is_coordinator_of(public.student_school(student_id)));
create policy guardian_parent_read on public.guardians for select
  using (parent_id = auth.uid());

-- consents (RF-15)
create policy consent_parent on public.consents for all
  using (parent_id = auth.uid())
  with check (parent_id = auth.uid() and public.is_guardian_of(student_id));
create policy consent_coord_read on public.consents for select
  using (public.is_coordinator_of(public.student_school(student_id)));

-- qr_credentials: solo coordinación; la validación la hace la Edge Function scan-qr
create policy qr_coord on public.qr_credentials for all
  using (public.is_coordinator_of(public.student_school(student_id)))
  with check (public.is_coordinator_of(public.student_school(student_id)));

-- routes
create policy route_coord on public.routes for all
  using (public.is_coordinator_of(school_id)) with check (public.is_coordinator_of(school_id));
create policy route_monitor_read on public.routes for select
  using (monitor_id = auth.uid());
create policy route_parent_read on public.routes for select
  using (public.parent_sees_route(id));

-- stops
create policy stop_coord on public.stops for all
  using (public.is_coordinator_of(public.route_school(route_id)))
  with check (public.is_coordinator_of(public.route_school(route_id)));
create policy stop_monitor_read on public.stops for select
  using (public.is_monitor_of(route_id));
create policy stop_parent_read on public.stops for select
  using (public.parent_sees_route(route_id));

-- route_students
create policy rs_coord on public.route_students for all
  using (public.is_coordinator_of(public.route_school(route_id)))
  with check (public.is_coordinator_of(public.route_school(route_id)));
create policy rs_monitor_read on public.route_students for select
  using (public.is_monitor_of(route_id));
create policy rs_parent_read on public.route_students for select
  using (public.is_guardian_of(student_id));

-- trips (RF-03)
create policy trip_monitor_insert on public.trips for insert
  with check (monitor_id = auth.uid() and public.is_monitor_of(route_id));
create policy trip_monitor_update on public.trips for update
  using (monitor_id = auth.uid()) with check (monitor_id = auth.uid());
create policy trip_monitor_read on public.trips for select
  using (public.is_monitor_of(route_id));
create policy trip_coord_read on public.trips for select
  using (public.is_coordinator_of(public.route_school(route_id)));
create policy trip_parent_read on public.trips for select
  using (public.parent_sees_route(route_id));

-- trip_stop_etas (las escribe la función de ETA con service_role)
create policy eta_parent_read on public.trip_stop_etas for select
  using (public.parent_sees_route(public.trip_route(trip_id)));
create policy eta_staff_read on public.trip_stop_etas for select
  using (public.is_monitor_of(public.trip_route(trip_id))
         or public.is_coordinator_of(public.route_school(public.trip_route(trip_id))));

-- trip_positions (RF-04, RF-11): el padre solo ve posiciones de recorridos activos
create policy pos_monitor_insert on public.trip_positions for insert
  with check (public.trip_is_active(trip_id) and public.is_monitor_of(public.trip_route(trip_id)));
create policy pos_monitor_read on public.trip_positions for select
  using (public.is_monitor_of(public.trip_route(trip_id)));
create policy pos_parent_read on public.trip_positions for select
  using (public.trip_is_active(trip_id) and public.parent_sees_route(public.trip_route(trip_id)));
create policy pos_coord_read on public.trip_positions for select
  using (public.is_coordinator_of(public.route_school(public.trip_route(trip_id))));

-- boarding_events (RF-05, RF-06): QR entra por la Edge Function; manual lo inserta la monitora
create policy be_monitor_manual on public.boarding_events for insert
  with check (method = 'manual' and recorded_by = auth.uid()
              and public.is_monitor_of(public.trip_route(trip_id)));
create policy be_monitor_read on public.boarding_events for select
  using (public.is_monitor_of(public.trip_route(trip_id)));
create policy be_parent_read on public.boarding_events for select
  using (public.is_guardian_of(student_id));
create policy be_coord_read on public.boarding_events for select
  using (public.is_coordinator_of(public.student_school(student_id)));

-- absence_notices (RF-14)
create policy abs_parent on public.absence_notices for all
  using (public.is_guardian_of(student_id))
  with check (public.is_guardian_of(student_id) and created_by = auth.uid());
create policy abs_staff_read on public.absence_notices for select
  using (public.is_coordinator_of(public.student_school(student_id))
         or exists (select 1 from public.route_students rs
                    where rs.student_id = absence_notices.student_id
                      and public.is_monitor_of(rs.route_id)));

-- incidents (RF-08)
create policy inc_monitor_insert on public.incidents for insert
  with check (created_by = auth.uid() and public.is_monitor_of(public.trip_route(trip_id)));
create policy inc_read on public.incidents for select
  using (public.is_monitor_of(public.trip_route(trip_id))
         or public.parent_sees_route(public.trip_route(trip_id))
         or public.is_coordinator_of(public.route_school(public.trip_route(trip_id))));

-- pets: el estudiante/familia solo ve su propia mascota; se alimenta con feed_pet()
create policy pet_owner_read on public.pets for select
  using (public.is_guardian_of(student_id));

-- audit_log: solo administrador (política admin_all de arriba)

-- =====================================================================
-- Tiempo real: tablas que escuchan las apps
-- =====================================================================
alter publication supabase_realtime add table
  public.trip_positions, public.trips, public.trip_stop_etas,
  public.boarding_events, public.incidents;

-- =====================================================================
-- Limpieza automática (RNF-06): posiciones de más de 90 días
-- =====================================================================
select cron.schedule(
  'limpiar-posiciones-90-dias',
  '0 3 * * *',
  $$delete from public.trip_positions where created_at < now() - interval '90 days'$$
);

-- =====================================================================
-- Storage: bucket privado para fotos de estudiantes (sin R2 en v1)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('student-photos', 'student-photos', false)
on conflict (id) do nothing;
