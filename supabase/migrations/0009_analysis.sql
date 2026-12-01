-- Story 3.3 — fiche d'analyse 10 questions (FR-21, AD-12)
-- analyzed_at n'est posé QUE par validation manuelle du doctorant — jamais automatiquement.

create table if not exists public.article_analyses (
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  analyzed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, article_id)
);

alter table public.article_analyses enable row level security;

create policy article_analyses_select
  on public.article_analyses for select
  using (auth.uid() = user_id);

create policy article_analyses_insert
  on public.article_analyses for insert
  with check (auth.uid() = user_id);

create policy article_analyses_update
  on public.article_analyses for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy article_analyses_delete
  on public.article_analyses for delete
  using (auth.uid() = user_id);
