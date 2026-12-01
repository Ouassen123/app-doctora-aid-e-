-- Epic 5 — boucle quotidienne (FR-8/9/30/31/32/33, AD-7)
-- Objectifs configurables ; reco du jour matérialisée (moteur versionné) ;
-- reading_plans enregistre les décisions explicites — jamais d'auto-complétion.

alter table public.doctoral_profiles
  add column if not exists daily_goal integer not null default 1 check (daily_goal between 1 and 20),
  add column if not exists weekly_goal integer not null default 5 check (weekly_goal between 1 and 100);

create table if not exists public.daily_recommendations (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  score real not null default 0,
  priority text,
  justification jsonb not null default '[]'::jsonb,
  engine text not null default 'v1',
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.daily_recommendations enable row level security;

create policy daily_recommendations_select on public.daily_recommendations for select using (auth.uid() = user_id);
create policy daily_recommendations_insert on public.daily_recommendations for insert with check (auth.uid() = user_id);

create table if not exists public.reading_plans (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  day date not null,
  decision text not null check (decision in ('started', 'postponed', 'completed')),
  decided_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists reading_plans_user_day_idx on public.reading_plans (user_id, day);

alter table public.reading_plans enable row level security;

create policy reading_plans_select on public.reading_plans for select using (auth.uid() = user_id);
create policy reading_plans_insert on public.reading_plans for insert with check (auth.uid() = user_id);
