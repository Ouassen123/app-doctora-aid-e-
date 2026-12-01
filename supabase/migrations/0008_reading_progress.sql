-- Story 3.2 — suivi de lecture par article (FR-19/FR-20)
-- Statuts explicites : not_started | in_progress | finished, avec dates.

create table if not exists public.article_reading_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  last_page integer not null default 1 check (last_page >= 1),
  page_count integer check (page_count is null or page_count >= 1),
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'finished')),
  started_at timestamptz,
  last_activity_at timestamptz,
  finished_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

alter table public.article_reading_progress enable row level security;

create policy article_reading_progress_select
  on public.article_reading_progress for select
  using (auth.uid() = user_id);

create policy article_reading_progress_insert
  on public.article_reading_progress for insert
  with check (auth.uid() = user_id);

create policy article_reading_progress_update
  on public.article_reading_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy article_reading_progress_delete
  on public.article_reading_progress for delete
  using (auth.uid() = user_id);
