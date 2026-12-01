# Limites connues — DOCTORAL HUB

## Story 2.3 — Sauvegarde en liste de lecture

### Concurrence titre + année
Deux sauvegardes **simultanées** dont la correspondance est incertaine (même
titre normalisé + même année, sans DOI ni `source_id` commun) peuvent créer
deux lignes **non flaggées** : la dédup titre+année n'a pas de contrainte
unique — volontaire, l'incertain n'est jamais bloqué ni fusionné (FR-14).
Mitigation possible si le cas devient fréquent : passe de re-flag post-insert
ou verrou consultatif Postgres. Les dédup certaines (DOI, `source+source_id`)
sont protégées par contraintes uniques + re-check sur `23505` — testées.

### Vérification RLS live non exécutée
Les 8 policies (dont le trigger `scientific_articles_duplicate_same_user`)
sont vérifiées **statiquement** et couvertes par `supabase/tests/rls_0003_library.sql`.
Aucune instance Supabase n'existe encore : l'isolation inter-comptes live,
les `23505` réels et le trigger doivent être validés sur la base avant toute
mise en production (`supabase db push` puis le script RLS à deux comptes).

### Validation côté données
Un DOI qui se normalise en chaîne vide (ex. `https://doi.org/` seul) est
traité comme « absent » plutôt qu'invalide.

## Dette de purge compte
`POST /api/account/delete` purge `thesis_keywords`, `doctoral_profiles`,
`scientific_articles` (+ `article_authors` par cascade) et le storage
`user_{uid}/`. **Chaque nouvelle table utilisateur devra y être ajoutée**
ou couverte par cascade `auth.users`.
