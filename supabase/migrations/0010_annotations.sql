-- Story 3.4 — surlignage sémantique, annotations et captures (FR-22/25, AD-9/10)
-- Données overlay : le PDF n'est jamais modifié. Catégories = 5 couleurs
-- scientifiques : problem(rouge), discovery(vert), concept(jaune),
-- definition(bleu), idea(violet). Captures = fichiers dans user_{uid}/ sous quota.

create table if not exists public.article_annotations (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  page integer not null check (page >= 1),
  category text not null check (category in ('problem', 'discovery', 'concept', 'definition', 'idea')),
  kind text not null check (kind in ('highlight', 'note', 'capture')),
  geometry jsonb,
  selected_text text,
  note text,
  file_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists article_annotations_article_idx
  on public.article_annotations (article_id, user_id, page);

alter table public.article_annotations enable row level security;

create policy article_annotations_select
  on public.article_annotations for select
  using (auth.uid() = user_id);

create policy article_annotations_insert
  on public.article_annotations for insert
  with check (auth.uid() = user_id);

create policy article_annotations_update
  on public.article_annotations for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy article_annotations_delete
  on public.article_annotations for delete
  using (auth.uid() = user_id);
