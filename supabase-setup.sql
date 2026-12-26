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

-- 3) Permisos explícitos para el rol `anon`.
--    IMPORTANTE: desde el 30/10/2026 Supabase ya NO concede permisos
--    automáticos a las tablas nuevas del schema public, así que este GRANT
--    es obligatorio (sin él devuelve "permission denied for table").
--    La publishable key mapea al rol `anon`.
grant select, insert, update, delete on table public.completed_days to anon;
grant select, insert, update, delete on table public.exercise_logs to anon;

-- 4) Row Level Security habilitado + políticas abiertas para `anon`
--    (la app usa la publishable key, que mapea al rol `anon`; la contraseña
--    de la interfaz actúa como control de acceso adicional).
alter table public.completed_days enable row level security;
alter table public.exercise_logs enable row level security;

drop policy if exists "anon select completed_days" on public.completed_days;
create policy "anon select completed_days" on public.completed_days
  for select to anon using (true);

drop policy if exists "anon insert completed_days" on public.completed_days;
create policy "anon insert completed_days" on public.completed_days
  for insert to anon with check (true);

drop policy if exists "anon update completed_days" on public.completed_days;
create policy "anon update completed_days" on public.completed_days
  for update to anon using (true) with check (true);

drop policy if exists "anon delete completed_days" on public.completed_days;
create policy "anon delete completed_days" on public.completed_days
  for delete to anon using (true);

drop policy if exists "anon select exercise_logs" on public.exercise_logs;
create policy "anon select exercise_logs" on public.exercise_logs
  for select to anon using (true);

drop policy if exists "anon insert exercise_logs" on public.exercise_logs;
create policy "anon insert exercise_logs" on public.exercise_logs
  for insert to anon with check (true);

drop policy if exists "anon update exercise_logs" on public.exercise_logs;
create policy "anon update exercise_logs" on public.exercise_logs
  for update to anon using (true) with check (true);

drop policy if exists "anon delete exercise_logs" on public.exercise_logs;
create policy "anon delete exercise_logs" on public.exercise_logs
  for delete to anon using (true);

-- 5) Tabla de configuración de la app (p. ej. la contraseña de acceso).
--    Se guarda como sha256(salt || contraseña) en hexadecimal, NUNCA en claro.
create table if not exists public.app_config (
  key text primary key,
  value text not null
);

grant select on table public.app_config to anon;

alter table public.app_config enable row level security;

drop policy if exists "anon select app_config" on public.app_config;
create policy "anon select app_config" on public.app_config
  for select to anon using (true);

-- Contraseña actual (hash sha256 con salt "p90x-8f14e45f";
-- el valor en claro NO se almacena ni se publica en este fichero)
insert into public.app_config (key, value)
values ('auth_password', '368d65a793ae17a360bdf29df7328de8af8988cf2a0515e67e441a3baecd0a67')
on conflict (key) do nothing;

-- Para CAMBIAR la contraseña en el futuro, genera el hash con esta snippet
-- en la consola del navegador (reemplaza NUEVA-CONTRASEÑA):
--
--   (async () => {
--     const salt = 'p90x-8f14e45f';
--     const buf = await crypto.subtle.digest('SHA-256',
--       new TextEncoder().encode(salt + 'NUEVA-CONTRASEÑA'));
--     const hex = [...new Uint8Array(buf)]
--       .map(b => b.toString(16).padStart(2, '0')).join('');
--     console.log(hex); // -> usa este valor en el UPDATE de abajo
--   })();
--
-- Luego ejecuta:
--   update public.app_config set value = '<hash-nuevo>' where key = 'auth_password';
