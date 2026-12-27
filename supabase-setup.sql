-- =====================================================================
-- Configuración de Supabase para P90X · Seguimiento
-- Ejecutar en: Supabase Dashboard → SQL Editor → New query → Run
-- =====================================================================

-- 1) Tabla de días completados (un registro por persona y día)
create table if not exists public.completed_days (
  id uuid primary key default gen_random_uuid(),
  who text not null,
  day integer not null,
  created_at timestamptz not null default now(),
  unique (who, day)
);

-- 2) Tabla de repeticiones/peso por ejercicio
create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  who text not null,
  day integer not null,
  exercise_id text not null,
  reps text,
  weight text,
  created_at timestamptz not null default now(),
  unique (who, day, exercise_id)
);

-- 3) Permisos explícitos.
--    Las tablas de datos SOLO para el rol `authenticated`: la publishable
--    key (rol anon) ya no da acceso a los datos; sin iniciar sesión no se
--    puede leer ni escribir nada.
grant select, insert, update, delete on table public.completed_days to authenticated;
grant select, insert, update, delete on table public.exercise_logs to authenticated;

-- 4) Restricciones de integridad: nadie puede escribir basura aunque tenga
--    la publishable key. La lista de nombres debe coincidir con
--    PARTICIPANTS en index.html; el rango de días es 0..96 (7 de preparación
--    + 90 de P90X).
--    (Si el ALTER falla por filas existentes, límpialas y repite, p. ej.:
--     delete from public.completed_days
--     where who not in ('Aquilino','Fernando','Javier','Marina','Pauline')
--        or day not between 0 and 96;)
alter table public.completed_days drop constraint if exists completed_days_sane;
alter table public.completed_days add constraint completed_days_sane
  check (
    day between 0 and 96 and
    who in ('Aquilino','Fernando','Javier','Marina','Pauline')
  );

alter table public.exercise_logs drop constraint if exists exercise_logs_sane;
alter table public.exercise_logs add constraint exercise_logs_sane
  check (
    day between 0 and 96 and
    who in ('Aquilino','Fernando','Javier','Marina','Pauline') and
    length(exercise_id) <= 40 and
    (reps is null or length(reps) <= 20) and
    (weight is null or length(weight) <= 20)
  );

-- 5) Row Level Security: solo usuarios autenticados tocan los datos.
alter table public.completed_days enable row level security;
alter table public.exercise_logs enable row level security;

-- Eliminamos las políticas abiertas anteriores (rol anon)
drop policy if exists "anon select completed_days" on public.completed_days;
drop policy if exists "anon insert completed_days" on public.completed_days;
drop policy if exists "anon update completed_days" on public.completed_days;
drop policy if exists "anon delete completed_days" on public.completed_days;
drop policy if exists "anon select exercise_logs" on public.exercise_logs;
drop policy if exists "anon insert exercise_logs" on public.exercise_logs;
drop policy if exists "anon update exercise_logs" on public.exercise_logs;
drop policy if exists "anon delete exercise_logs" on public.exercise_logs;

-- Si en algún proyecto anterior existía la tabla de respaldo app_config
-- (y sus políticas), ya no se usa: se elimina.
do $$
begin
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'app_config'
  ) then
    drop table public.app_config;
  end if;
end $$;

drop policy if exists "auth select completed_days" on public.completed_days;
create policy "auth select completed_days" on public.completed_days
  for select to authenticated using (true);
drop policy if exists "auth insert completed_days" on public.completed_days;
create policy "auth insert completed_days" on public.completed_days
  for insert to authenticated with check (true);
drop policy if exists "auth update completed_days" on public.completed_days;
create policy "auth update completed_days" on public.completed_days
  for update to authenticated using (true) with check (true);
drop policy if exists "auth delete completed_days" on public.completed_days;
create policy "auth delete completed_days" on public.completed_days
  for delete to authenticated using (true);

drop policy if exists "auth select exercise_logs" on public.exercise_logs;
create policy "auth select exercise_logs" on public.exercise_logs
  for select to authenticated using (true);
drop policy if exists "auth insert exercise_logs" on public.exercise_logs;
create policy "auth insert exercise_logs" on public.exercise_logs
  for insert to authenticated with check (true);
drop policy if exists "auth update exercise_logs" on public.exercise_logs;
create policy "auth update exercise_logs" on public.exercise_logs
  for update to authenticated using (true) with check (true);
drop policy if exists "auth delete exercise_logs" on public.exercise_logs;
create policy "auth delete exercise_logs" on public.exercise_logs
  for delete to authenticated using (true);

-- 6) Usuario de Supabase Auth para la contraseña compartida.
--    ⚠️ Sustituye PON_TU_CONTRASEÑA por la contraseña real ANTES de ejecutar
--    este bloque, para que la contraseña real no quede en el repositorio.
--
--    BORRA Y RECREA el usuario en cada ejecución (así cualquier fila previa
--    mal formada queda sustituida por una limpia). Ojo: esto restablece la
--    contraseña al valor de este script en cada ejecución; para cambiarla
--    después, usa el UPDATE del final o el dashboard.
--    Alternativa manual: Authentication → Users → Add user (con "Auto
--    Confirm User" activado).
create extension if not exists pgcrypto;

-- Limpieza previa: identidades y usuario (y cualquier sesión/token pendiente).
-- Nota: el tipo de user_id varía según la versión del esquema de auth (uuid
-- o character varying), así que comparamos siempre como texto.
delete from auth.identities
where user_id::text in (select id::text from auth.users where email = 'p90x-seguimiento@p90x.local');

delete from auth.sessions
where user_id::text in (select id::text from auth.users where email = 'p90x-seguimiento@p90x.local');

delete from auth.refresh_tokens
where user_id::text in (select id::text from auth.users where email = 'p90x-seguimiento@p90x.local');

delete from auth.users
where email = 'p90x-seguimiento@p90x.local';

-- Recreación completa: incluye las columnas de tokens vacías, como hace el
-- propio dashboard al crear un usuario.
insert into auth.users
  (instance_id, id, aud, role, email, email_confirmed_at, encrypted_password,
   raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
   confirmation_token, recovery_token, email_change, email_change_token_new,
   email_change_token_current, reauthentication_token)
values
  ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
   'p90x-seguimiento@p90x.local', now(), crypt('PON_TU_CONTRASEÑA', gen_salt('bf')),
   '{"provider":"email","providers":["email"]}', '{}', now(), now(),
   '', '', '', '', '', '');

-- La identidad se inserta adaptándose al tipo real de auth.identities.user_id
-- (uuid en esquemas recientes, character varying en otros).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'auth' and table_name = 'identities'
      and column_name = 'user_id' and data_type = 'uuid'
  ) then
    execute $d$
      insert into auth.identities
        (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      select gen_random_uuid(), u.id,
             jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true,
                                'phone_verified', false, 'sub_verified', false),
             'email', now(), now(), now()
      from auth.users u
      where u.email = 'p90x-seguimiento@p90x.local'
    $d$;
  else
    execute $d$
      insert into auth.identities
        (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      select gen_random_uuid(), u.id::text,
             jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true,
                                'phone_verified', false, 'sub_verified', false),
             'email', now(), now(), now()
      from auth.users u
      where u.email = 'p90x-seguimiento@p90x.local'
    $d$;
  end if;
end $$;

-- =====================================================================
-- Para CAMBIAR la contraseña:
--   update auth.users
--   set encrypted_password = crypt('NUEVA-CONTRASEÑA', gen_salt('bf'))
--   where email = 'p90x-seguimiento@p90x.local';
--   (o Authentication → Users → Reset password desde el dashboard)
-- =====================================================================