-- Story 2.3 — bibliothèque personnelle : articles scientifiques + auteurs
-- Lignes par utilisateur (AD-D2) : chaque article est l'entrée de liste de lecture.
-- Dédup : (user_id, doi) → (user_id, source, source_id) → titre normalisé + année.
-- Titre+année = correspondance incertaine : index non-unique + possible_duplicate_of,
-- jamais de fusion automatique (FR-14).

create table if not exists public.scientific_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source text not null,
  source_id text not null,
  doi text,
  title text not null,
  normalized_title text not null,
  year smallint,
  abstract text,
  url text,
  status text not null default 'saved' check (status in ('saved', 'reading', 'analyzed')),
  possible_duplicate_of uuid references public.scientific_articles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Filets de sécurité anti-doublon (dédup certaine) + index de lookup incertain
create unique index if not exists scientific_articles_user_doi_key
  on public.scientific_articles (user_id, doi)
  where doi is not null;

create unique index if not exists scientific_articles_user_source_key
  on public.scientific_articles (user_id, source, source_id);

create index if not exists scientific_articles_user_title_idx
  on public.scientific_articles (user_id, normalized_title, year);

create index if not exists scientific_articles_user_created_idx
  on public.scientific_articles (user_id, created_at desc);

create table if not exists public.article_authors (
  id bigint generated always as identity primary key,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  name text not null,
  position smallint not null default 0
);

create index if not exists article_authors_article_idx
  on public.article_authors (article_id, position);

alter table public.scientific_articles enable row level security;
alter table public.article_authors enable row level security;

create policy "scientific_articles_select_own"
  on public.scientific_articles for select
  using (auth.uid() = user_id);

create policy "scientific_articles_insert_own"
  on public.scientific_articles for insert
  with check (auth.uid() = user_id);

create policy "scientific_articles_update_own"
  on public.scientific_articles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "scientific_articles_delete_own"
  on public.scientific_articles for delete
  using (auth.uid() = user_id);

create policy "article_authors_select_own"
  on public.article_authors for select
  using (exists (
    select 1 from public.scientific_articles a
    where a.id = article_id and a.user_id = auth.uid()
  ));

create policy "article_authors_insert_own"
  on public.article_authors for insert
  with check (exists (
    select 1 from public.scientific_articles a
    where a.id = article_id and a.user_id = auth.uid()
  ));

create policy "article_authors_update_own"
  on public.article_authors for update
  using (exists (
    select 1 from public.scientific_articles a
    where a.id = article_id and a.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.scientific_articles a
    where a.id = article_id and a.user_id = auth.uid()
  ));

create policy "article_authors_delete_own"
  on public.article_authors for delete
  using (exists (
    select 1 from public.scientific_articles a
    where a.id = article_id and a.user_id = auth.uid()
  ));
