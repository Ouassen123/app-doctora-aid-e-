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
