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
