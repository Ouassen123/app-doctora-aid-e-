-- Epic 7 — Notifications intelligentes (FR-40→46, AD-7/8)
-- notification_preferences : fuseau + téléphone (canal-exigeant uniquement)
-- notification_channels    : consentement horodaté révocable par canal (FR-45)
-- reminders                : 4 types, horaire propre + next_run_at par fuseau (FR-42)
-- notification_log         : envoyé/skipped + skipped_reason (FR-44, AD-8)
-- push_subscriptions       : endpoints Web Push VAPID (FR-40)

create table if not exists public.notification_preferences (
  user_id uuid not null references auth.users (id) on delete cascade primary key,
  timezone text not null default 'Africa/Casablanca',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

create policy notif_prefs_select on public.notification_preferences for select using (auth.uid() = user_id);
create policy notif_prefs_insert on public.notification_preferences for insert with check (auth.uid() = user_id);
create policy notif_prefs_update on public.notification_preferences for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy notif_prefs_delete on public.notification_preferences for delete using (auth.uid() = user_id);

create table if not exists public.notification_channels (
  user_id uuid not null references auth.users (id) on delete cascade,
  channel text not null check (channel in ('webpush', 'email', 'whatsapp')),
  enabled boolean not null default false,
  consent_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, channel)
);

alter table public.notification_channels enable row level security;

create policy notif_channels_select on public.notification_channels for select using (auth.uid() = user_id);
create policy notif_channels_insert on public.notification_channels for insert with check (auth.uid() = user_id);
create policy notif_channels_update on public.notification_channels for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy notif_channels_delete on public.notification_channels for delete using (auth.uid() = user_id);

create table if not exists public.reminders (
  user_id uuid not null references auth.users (id) on delete cascade,
  reminder_type text not null check (reminder_type in ('recommendation', 'goal', 'resume', 'notes')),
  time_of_day time not null,
  enabled boolean not null default true,
  next_run_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, reminder_type)
);

alter table public.reminders enable row level security;

create policy reminders_select on public.reminders for select using (auth.uid() = user_id);
create policy reminders_insert on public.reminders for insert with check (auth.uid() = user_id);
create policy reminders_update on public.reminders for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy reminders_delete on public.reminders for delete using (auth.uid() = user_id);

create table if not exists public.push_subscriptions (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy push_subs_select on public.push_subscriptions for select using (auth.uid() = user_id);
create policy push_subs_insert on public.push_subscriptions for insert with check (auth.uid() = user_id);
create policy push_subs_delete on public.push_subscriptions for delete using (auth.uid() = user_id);

create table if not exists public.notification_log (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  reminder_type text not null,
  channel text not null,
  status text not null check (status in ('sent', 'skipped', 'failed')),
  skipped_reason text,
  created_at timestamptz not null default now()
);

alter table public.notification_log enable row level security;

create policy notif_log_select on public.notification_log for select using (auth.uid() = user_id);
create policy notif_log_insert on public.notification_log for insert with check (auth.uid() = user_id);

create index if not exists reminders_next_run_idx on public.reminders (next_run_at) where enabled = true;
create index if not exists notif_log_user_idx on public.notification_log (user_id, created_at desc);

-- Dispatch pg_cron (AD-7/AD-8) : nécessite l'extension pg_cron + un appel HTTP
-- vers /api/notifications/dispatch avec le secret CRON_SECRET.
-- Activation manuelle documentée dans docs/known-limitations.md :
--   select cron.schedule('dispatch-notifications', '*/15 * * * *',
--     $$select net.http_post(url := '<app>/api/notifications/dispatch',
--       headers := jsonb_build_object('authorization', 'Bearer <CRON_SECRET>'))$$);
