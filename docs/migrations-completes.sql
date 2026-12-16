
-- ============ 0001_doctoral_profiles.sql ============
-- Story 1.4 — profil doctoral + mots-clés de thèse
-- RLS : chaque utilisateur ne lit/écrit que ses propres lignes (ISO-1).

create table if not exists public.doctoral_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  thesis_title text not null,
  doctoral_year smallint not null check (doctoral_year between 1 and 6),
  university text,
  laboratory text,
  timezone text not null default 'Africa/Casablanca',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.thesis_keywords (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  keyword text not null,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, keyword)
);

create index if not exists thesis_keywords_user_idx on public.thesis_keywords (user_id, position);

alter table public.doctoral_profiles enable row level security;
alter table public.thesis_keywords enable row level security;

create policy "doctoral_profiles_select_own"
  on public.doctoral_profiles for select
  using (auth.uid() = user_id);

create policy "doctoral_profiles_insert_own"
  on public.doctoral_profiles for insert
  with check (auth.uid() = user_id);

create policy "doctoral_profiles_update_own"
  on public.doctoral_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "doctoral_profiles_delete_own"
  on public.doctoral_profiles for delete
  using (auth.uid() = user_id);

create policy "thesis_keywords_select_own"
  on public.thesis_keywords for select
  using (auth.uid() = user_id);

create policy "thesis_keywords_insert_own"
  on public.thesis_keywords for insert
  with check (auth.uid() = user_id);

create policy "thesis_keywords_update_own"
  on public.thesis_keywords for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "thesis_keywords_delete_own"
  on public.thesis_keywords for delete
  using (auth.uid() = user_id);

-- ============ 0002_source_cache.sql ============
-- Story 2.1 — cache partagé des réponses des sources scientifiques (AD-6)
-- Métadonnées publiques uniquement : aucune policy utilisateur,
-- accès exclusivement via service_role côté serveur.

create table if not exists public.source_cache (
  id bigint generated always as identity primary key,
  source text not null,
  query_hash text not null,
  response jsonb not null,
  fetched_at timestamptz not null default now(),
  unique (source, query_hash)
);

alter table public.source_cache enable row level security;

-- ============ 0003_library.sql ============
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

-- ============ 0004_duplicate_flag_same_user.sql ============
-- Durcissement Story 2.3 — garantie SQL : possible_duplicate_of ne peut pointer
-- que vers un article du MÊME utilisateur.
-- Une FK composite (possible_duplicate_of, user_id) → (id, user_id) forcerait
-- ON DELETE SET NULL sur les DEUX colonnes (dont user_id NOT NULL) : impossible.
-- On garde donc la FK simple ON DELETE SET NULL + trigger de cohérence.

create or replace function public.check_duplicate_same_user()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.possible_duplicate_of is not null
     and not exists (
       select 1
       from public.scientific_articles a
       where a.id = new.possible_duplicate_of
         and a.user_id = new.user_id
     ) then
    raise exception 'possible_duplicate_of doit référencer un article du même utilisateur';
  end if;

  return new;
end;
$$;

create trigger scientific_articles_duplicate_same_user
  before insert or update on public.scientific_articles
  for each row
  execute function public.check_duplicate_same_user();

-- ============ 0005_storage_quota.sql ============
-- Story 2.4 — stockage PDF privé + quota 2 Go configurable (AD-9)
-- Bucket user-files strictement privé ; chemins user_{uid}/... isolés par RLS
-- storage.objects ; quota appliqué par trigger BEFORE INSERT avec verrou
-- consultatif par utilisateur (sérialise les uploads concurrents).

-- Quota par utilisateur (2 Go par défaut, configurable)
alter table public.doctoral_profiles
  add column if not exists storage_quota_bytes bigint not null default 2147483648;

-- Référence du PDF importé sur l'article
alter table public.scientific_articles
  add column if not exists file_path text;

-- Bucket privé (idempotent)
insert into storage.buckets (id, name, public)
values ('user-files', 'user-files', false)
on conflict (id) do nothing;

-- Politiques storage : chacun n'agit que dans son dossier user_{uid}/
create policy "user_files_select_own"
  on storage.objects for select
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_insert_own"
  on storage.objects for insert
  with check (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_update_own"
  on storage.objects for update
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  )
  with check (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

create policy "user_files_delete_own"
  on storage.objects for delete
  using (
    bucket_id = 'user-files'
    and split_part(name, '/', 1) = 'user_' || auth.uid()::text
  );

-- Quota : somme des tailles réelles en base (jamais la taille annoncée client),
-- verrou consultatif par utilisateur pour sérialiser les uploads concurrents.
create or replace function public.check_storage_quota()
returns trigger
language plpgsql
set search_path = public, storage
as $$
declare
  v_owner uuid;
  quota bigint;
  used bigint;
  incoming bigint;
begin
  if new.bucket_id <> 'user-files' then
    return new;
  end if;

  v_owner := replace(split_part(new.name, '/', 1), 'user_', '')::uuid;

  perform pg_advisory_xact_lock(hashtext(v_owner::text));

  select coalesce(p.storage_quota_bytes, 2147483648)
    into quota
  from public.doctoral_profiles p
  where p.user_id = v_owner;

  if quota is null then
    quota := 2147483648;
  end if;

  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
    into used
  from storage.objects o
  where o.bucket_id = 'user-files'
    and split_part(o.name, '/', 1) = 'user_' || v_owner::text;

  incoming := coalesce((new.metadata ->> 'size')::bigint, 0);

  if used + incoming > quota then
    raise exception 'storage_quota_exceeded';
  end if;

  return new;
end;
$$;

create trigger storage_objects_quota
  before insert on storage.objects
  for each row
  execute function public.check_storage_quota();

-- ============ 0006_storage_hardening.sql ============
-- Story 2.4 (durcissement post-revue) — trois anomalies corrigées :
-- A. Bucket user-files : force public=false même s'il préexistait.
-- B. Chemins malformés : erreur contrôlée 'storage_invalid_path' au lieu
--    de l'erreur de cast PostgreSQL interne.
-- C. Fichiers orphelins : journal storage_cleanup_log pour les échecs de
--    compensation (nettoyage ultérieur par préfixe user_{uid}/).

-- A. Bucket strictement privé, quoi qu'il arrive ------------------------------
update storage.buckets
set public = false
where id = 'user-files' and public is distinct from false;

-- C. Journal des opérations de nettoyage storage ------------------------------
-- Enregistre les compensations échouées et les purges d'orphelins.
-- INSERT autorisé au propriétaire ; lecture/écriture réservées au service-role
-- (admin) — pas de policy SELECT/UPDATE/DELETE.
create table if not exists public.storage_cleanup_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  path text not null,
  action text not null check (action in ('compensation_failed', 'orphan_purged', 'delete_failed')),
  detail text,
  created_at timestamptz not null default now()
);

alter table public.storage_cleanup_log enable row level security;

create policy "cleanup_log_insert_own"
  on public.storage_cleanup_log for insert
  with check (auth.uid() = user_id);

create index if not exists storage_cleanup_log_user_idx
  on public.storage_cleanup_log (user_id, created_at desc);

-- B. Trigger quota : erreur contrôlée sur chemin malformé ----------------------
create or replace function public.check_storage_quota()
returns trigger
language plpgsql
set search_path = public, storage
as $$
declare
  v_owner uuid;
  quota bigint;
  used bigint;
  incoming bigint;
begin
  if new.bucket_id <> 'user-files' then
    return new;
  end if;

  -- Chemin attendu : user_{uuid}/<fichier>. Erreur nommée et contrôlée,
  -- jamais l'erreur de cast PostgreSQL brute.
  begin
    v_owner := replace(split_part(new.name, '/', 1), 'user_', '')::uuid;
  exception
    when invalid_text_representation or syntax_error then
      raise exception 'storage_invalid_path';
  end;

  if position('..' in new.name) > 0 then
    raise exception 'storage_invalid_path';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_owner::text));

  select coalesce(p.storage_quota_bytes, 2147483648)
    into quota
  from public.doctoral_profiles p
  where p.user_id = v_owner;

  if quota is null then
    quota := 2147483648;
  end if;

  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
    into used
  from storage.objects o
  where o.bucket_id = 'user-files'
    and split_part(o.name, '/', 1) = 'user_' || v_owner::text;

  incoming := coalesce((new.metadata ->> 'size')::bigint, 0);

  if used + incoming > quota then
    raise exception 'storage_quota_exceeded';
  end if;

  return new;
end;
$$;

-- ============ 0007_article_priority.sql ============
-- Story 2.5 — priorité de lecture par article (FR-17)
-- Quatre niveaux : essentiel, très pertinent, complémentaire, recherche avancée.
-- NULL = non priorisé. Surclassable manuellement ; le moteur de
-- recommandation v1 (story 5.2) pourra la poser avec sa justification.
alter table public.scientific_articles
  add column if not exists priority text
  check (priority in ('essential', 'very_relevant', 'complementary', 'advanced_research'));

create index if not exists scientific_articles_user_priority_idx
  on public.scientific_articles (user_id, priority)
  where priority is not null;

-- ============ 0008_reading_progress.sql ============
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

-- ============ 0009_analysis.sql ============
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

-- ============ 0010_annotations.sql ============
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

-- ============ 0011_notes.sql ============
-- Epic 4 — Notebook de recherche (FR-23/24/27)
-- research_notes : éditeur riche (doc jsonb) + content_text extrait côté serveur
-- pour la recherche plein texte. category = couleur scientifique optionnelle.

create table if not exists public.research_notes (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  content jsonb not null default '{}'::jsonb,
  content_text text not null default '',
  folder text,
  category text check (category is null or category in ('problem', 'discovery', 'concept', 'definition', 'idea')),
  is_favorite boolean not null default false,
  is_idea boolean not null default false,
  is_question boolean not null default false,
  tsv tsvector generated always as (to_tsvector('french', coalesce(title, '') || ' ' || coalesce(content_text, ''))) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists research_notes_user_idx on public.research_notes (user_id, updated_at desc);
create index if not exists research_notes_tsv_idx on public.research_notes using gin (tsv);

alter table public.research_notes enable row level security;

create policy research_notes_select on public.research_notes for select using (auth.uid() = user_id);
create policy research_notes_insert on public.research_notes for insert with check (auth.uid() = user_id);
create policy research_notes_update on public.research_notes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy research_notes_delete on public.research_notes for delete using (auth.uid() = user_id);

create table if not exists public.note_tags (
  note_id uuid not null references public.research_notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tag text not null check (char_length(tag) between 1 and 60),
  primary key (note_id, tag)
);

create index if not exists note_tags_user_idx on public.note_tags (user_id, tag);

alter table public.note_tags enable row level security;

create policy note_tags_select on public.note_tags for select using (auth.uid() = user_id);
create policy note_tags_insert on public.note_tags for insert with check (auth.uid() = user_id);
create policy note_tags_delete on public.note_tags for delete using (auth.uid() = user_id);

-- ============ 0012_note_attachments.sql ============
-- Story 4.3 — pièces jointes des notes (FR-26, AD-9)
-- Fichiers sous user_{uid}/attachments/, quota 2 Go appliqué.

create table if not exists public.note_attachments (
  id uuid not null default gen_random_uuid() primary key,
  note_id uuid not null references public.research_notes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  file_path text not null,
  file_name text not null default '',
  file_size bigint not null default 0,
  mime text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists note_attachments_note_idx on public.note_attachments (note_id, user_id);

alter table public.note_attachments enable row level security;

create policy note_attachments_select on public.note_attachments for select using (auth.uid() = user_id);
create policy note_attachments_insert on public.note_attachments for insert with check (auth.uid() = user_id);
create policy note_attachments_delete on public.note_attachments for delete using (auth.uid() = user_id);

-- ============ 0013_note_links.sql ============
-- Story 4.5 — liens note↔article N:N (FR-28) ; idées/questions via flags notes (FR-29)

create table if not exists public.note_article_links (
  note_id uuid not null references public.research_notes (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, article_id)
);

create index if not exists note_article_links_article_idx on public.note_article_links (article_id, user_id);

alter table public.note_article_links enable row level security;

create policy note_article_links_select on public.note_article_links for select using (auth.uid() = user_id);
create policy note_article_links_insert on public.note_article_links for insert with check (auth.uid() = user_id);
create policy note_article_links_delete on public.note_article_links for delete using (auth.uid() = user_id);

-- ============ 0014_planner.sql ============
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

-- ============ 0015_first_paper.sql ============
-- Epic 6 — FIRST PAPER (FR-34/35/36/37/38/39, AD-11)
-- Parcours 15 étapes séquentielles ; paper_sections porte livrable, entrées,
-- flags IA (ai_suggestion + provider + prompt_hash) ; paper_references =
-- références réelles du corpus uniquement.

create table if not exists public.scientific_papers (
  id uuid not null default gen_random_uuid() primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  created_at timestamptz not null default now()
);

alter table public.scientific_papers enable row level security;

create policy scientific_papers_select on public.scientific_papers for select using (auth.uid() = user_id);
create policy scientific_papers_insert on public.scientific_papers for insert with check (auth.uid() = user_id);
create policy scientific_papers_update on public.scientific_papers for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy scientific_papers_delete on public.scientific_papers for delete using (auth.uid() = user_id);

create table if not exists public.paper_sections (
  paper_id uuid not null references public.scientific_papers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  step_index integer not null check (step_index between 1 and 15),
  status text not null default 'unlocked' check (status in ('locked', 'unlocked', 'completed')),
  deliverable text not null default '',
  inputs jsonb not null default '[]'::jsonb,
  ai_suggestion boolean not null default false,
  ai_provider text,
  prompt_hash text,
  updated_at timestamptz not null default now(),
  primary key (paper_id, step_index)
);

alter table public.paper_sections enable row level security;

create policy paper_sections_select on public.paper_sections for select using (auth.uid() = user_id);
create policy paper_sections_insert on public.paper_sections for insert with check (auth.uid() = user_id);
create policy paper_sections_update on public.paper_sections for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy paper_sections_delete on public.paper_sections for delete using (auth.uid() = user_id);

create table if not exists public.paper_references (
  paper_id uuid not null references public.scientific_papers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  article_id uuid not null references public.scientific_articles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (paper_id, article_id)
);

alter table public.paper_references enable row level security;

create policy paper_references_select on public.paper_references for select using (auth.uid() = user_id);
create policy paper_references_insert on public.paper_references for insert with check (auth.uid() = user_id);
create policy paper_references_delete on public.paper_references for delete using (auth.uid() = user_id);

-- ============ 0016_notifications.sql ============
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

-- ============ 0017_analytics.sql ============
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

-- ============ 0018_admin.sql ============
-- Epic 8.4 — Console admin (FR-52/53, AD-4, ISO-3)
-- Agrégats uniquement, jamais de contenu de recherche. L'accès est restreint
-- au rôle admin (app_metadata.role = 'admin') vérifié dans la fonction.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- Métriques plateforme en agrégats — refuse tout non-admin.
create or replace function public.admin_platform_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_active_7d', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'articles_total', (select count(*) from public.scientific_articles),
    'analyses_total', (select count(*) from public.article_analyses where analyzed_at is not null),
    'notes_total', (select count(*) from public.research_notes),
    'papers_started', (select count(distinct user_id) from public.paper_sections where status = 'completed'),
    'notifications_sent_7d', (select count(*) from public.notification_log where status = 'sent' and created_at > now() - interval '7 days')
  ) into result;

  return result;
end;
$$;

-- Liste des comptes (métadonnées seulement — aucun contenu).
create or replace function public.admin_list_users()
returns table (id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, banned_until timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at, u.banned_until
    from auth.users u
    order by u.created_at desc
    limit 500;
end;
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.admin_platform_metrics() from public;
revoke all on function public.admin_list_users() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_platform_metrics() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
