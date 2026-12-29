-- ============================================================
-- Embudo de /crear — resumika
-- Ejecutar en Supabase > SQL Editor (una vez).
-- La app ya manda eventos a /api/track; sin esta tabla se ignoran sin error.
-- ============================================================

create table if not exists public.funnel_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  event       text not null,
  props       jsonb not null default '{}'::jsonb,
  session_id  text not null,
  utm_source  text,
  path        text
);

create index if not exists funnel_events_created_idx on public.funnel_events (created_at desc);
create index if not exists funnel_events_event_idx   on public.funnel_events (event, created_at desc);

-- Solo el servidor (service_role) escribe y lee. Sin políticas = nadie más.
alter table public.funnel_events enable row level security;

-- ------------------------------------------------------------
-- Consultas útiles
-- ------------------------------------------------------------

-- Embudo de los últimos 7 días (sesiones únicas por paso):
-- select event, count(distinct session_id) as sesiones
-- from public.funnel_events
-- where created_at > now() - interval '7 days'
-- group by event order by sesiones desc;

-- CVs generados por canal (utm_source), últimos 30 días:
-- select coalesce(utm_source, '(directo)') as canal, count(distinct session_id) as cvs
-- from public.funnel_events
-- where event = 'cv_generated' and created_at > now() - interval '30 days'
-- group by 1 order by 2 desc;

-- ------------------------------------------------------------
-- Usuarios anónimos sin CV con más de 30 días (limpieza opcional).
-- Revisa el conteo antes de borrar:
-- select count(*) from auth.users u
-- where u.is_anonymous and u.created_at < now() - interval '30 days'
--   and not exists (select 1 from public.cvs c where c.user_id = u.id);
-- ------------------------------------------------------------
