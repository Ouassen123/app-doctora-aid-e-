-- Epic 8 — Analytics & progression doctorale (FR-47→51)
-- research_gaps / research_questions : agrégés depuis les fiches d'analyse
-- (limitations, open_questions, problem) ou saisis manuellement.
-- doctoral_milestones : jalons atteints (50/100/150 analysés, étapes paper).

create table if not exists public.research_gaps (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid references public.scientific_articles (id) on delete set null,
  title text not null,
  detail text not null default '',
  status text not null default 'open' check (status in ('open', 'exploring', 'addressed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.research_gaps enable row level security;

create policy research_gaps_select on public.research_gaps for select using (auth.uid() = user_id);
create policy research_gaps_insert on public.research_gaps for insert with check (auth.uid() = user_id);
create policy research_gaps_update on public.research_gaps for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy research_gaps_delete on public.research_gaps for delete using (auth.uid() = user_id);

create index if not exists research_gaps_user_idx on public.research_gaps (user_id, created_at desc);

create table if not exists public.research_questions (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid references public.scientific_articles (id) on delete set null,
  question text not null,
  status text not null default 'open' check (status in ('open', 'investigating', 'answered')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.research_questions enable row level security;

create policy research_questions_select on public.research_questions for select using (auth.uid() = user_id);
create policy research_questions_insert on public.research_questions for insert with check (auth.uid() = user_id);
create policy research_questions_update on public.research_questions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy research_questions_delete on public.research_questions for delete using (auth.uid() = user_id);

create index if not exists research_questions_user_idx on public.research_questions (user_id, created_at desc);

create table if not exists public.doctoral_milestones (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  value integer not null default 0,
  reached_at timestamptz not null default now(),
  unique (user_id, kind, value)
);

alter table public.doctoral_milestones enable row level security;

create policy milestones_select on public.doctoral_milestones for select using (auth.uid() = user_id);
create policy milestones_insert on public.doctoral_milestones for insert with check (auth.uid() = user_id);
