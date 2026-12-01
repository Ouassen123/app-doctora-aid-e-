---
name: 'DOCTORAL HUB'
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: 'BaaS-backed product monolith — Next.js owns request/response, Supabase owns data + scheduled/async'
scope: 'DOCTORAL HUB v1 — plateforme SaaS multi-utilisateurs de recherche doctorale (53 FR, NFR-1..11, ISO-1..5)'
status: final
created: '2026-11-29'
updated: '2026-11-29'
binds: [FR-1..FR-53, NFR-1..NFR-11, ISO-1..ISO-5]
sources: ['_bmad-output/planning-artifacts/prds/prd-doctoral-hub-2026-11-29/prd.md', '_bmad-output/planning-artifacts/ux-designs/ux-doctoral-hub-2026-11-29/']
companions: []
---

# Architecture Spine — DOCTORAL HUB

## Design Paradigm

**Monolithe produit adossé à un BaaS** — deux runtimes, une frontière stricte :

```mermaid
flowchart LR
    subgraph Client["Client (PWA — navigateur)"]
        UI["RSC + composants<br/>supabase-js (JWT user)"]
    end
    subgraph Next["Next.js sur Vercel — synchrone"]
        RSC["Server Components /<br/>Server Actions"]
        RH["Route handlers<br/>(service-role, privilégié)"]
    end
    subgraph Supa["Supabase Cloud (UE) — données + planifié"]
        PG[("Postgres + RLS")]
        ST[("Storage privé<br/>RLS storage.objects")]
        AUTH["Auth"]
        EF["Edge Functions<br/>(Deno)"]
        CRON["pg_cron"]
    end
    UI -->|"reads + écritures simples (RLS)"| PG
    UI -->|"uploads / lecture fichiers (policies)"| ST
    UI -->|"session"| AUTH
    RH -->|"service-role (serveur seul)"| PG
    RH -->|"mint/ops privilégiées"| ST
    CRON -->|"balaie reminders.next_run_at"| EF
    EF -->|"service-role"| PG
    RH -->|"OpenAlex / Crossref / S2 / LLM / Resend"| EXT["APIs externes"]
```

Règle de frontière : **requête/réponse → Next.js ; planifié/asynchrone → Edge Functions**. Aucune logique métier dans un trigger de client, aucune requête externe depuis le navigateur.

## Invariants & Rules

### AD-1 — Frontière synchrone / planifiée

- **Binds:** all
- **Prevents:** des rappels déclenchés par l'activité client, ou du travail planifié smargué dans des routes interactives
- **Rule:** toute logique exécutée sur un horaire ou en tâche de fond vit dans `supabase/functions/` déclenchée par `pg_cron` ; toute logique de requête utilisateur vit dans `app/` ou `server/` (route handlers). Un même besoin (ex. reco) ne duplique pas son implémentation entre les deux.

### AD-2 — Isolation par utilisateur (RLS = autorisation)

- **Binds:** FR-1..53, ISO-1, ISO-5
- **Prevents:** fuite de données de recherche entre comptes ; autorisation faite côté client
- **Rule:** chaque table de recherche porte `user_id` + policy RLS `auth.uid() = user_id` en lecture ET écriture. Le client ne transmet jamais de `user_id` pour s'autoriser — l'identité vient du JWT. Les tests couvrent l'accès croisé refusé entre deux comptes (NFR-2).

### AD-3 — Deux canaux d'écriture, un seul privilégié

- **Binds:** FR-14..17, FR-21, FR-23..32, FR-35, FR-52..53
- **Prevents:** clé service-role dans le bundle ; contournement client du quota, de la complétion ou de la validation d'étape
- **Rule:** lectures et écritures simples (fiche, notes, annotations, position) via supabase-js sous RLS ; opérations privilégiées ou atomiques (upload+fichier, complétion d'article, validation d'étape, suppression de compte, actions admin) via route handlers `server/` en service-role. La clé service-role n'existe que côté serveur (ISO-4).

### AD-4 — Admin = agrégats uniquement

- **Binds:** FR-52, FR-53, ISO-3
- **Prevents:** un admin lisant des fiches/notes d'un utilisateur ; élargissement silencieux des policies
- **Rule:** les capacités admin passent exclusivement par des vues/fonctions `security definer` retournant des agrégats ou des actions de gestion de compte ; le rôle admin n'élargit jamais les policies RLS des tables de recherche.

### AD-5 — Articles : lignes par utilisateur + dédup ordonnée

- **Binds:** FR-14, FR-15, FR-16
- **Prevents:** doublons dans une bibliothèque ; fusions automatiques de références incertaines
- **Rule:** chaque utilisateur détient ses lignes `scientific_articles` (user_id). Déduplication par priorité `(user_id, doi)` → `(user_id, source, source_id)` → titre normalisé + année. Correspondance incertaine = entrées distinctes signalées `possible_duplicate_of`, jamais fusionnées automatiquement. **L'insertion d'un article passe toujours par le route handler privilégié** (dédup atomique côté serveur) — jamais en insert client direct.

### AD-6 — Provenance et intégrité des métadonnées

- **Binds:** FR-12, FR-13, FR-16, FR-37, FR-38
- **Prevents:** références/DOI/résultats fabriqués ; métadonnées sans traçabilité ; clés d'API scientifiques dans le client
- **Rule:** toute métadonnée scientifique porte `{source, source_id, fetched_at}` ; sa valeur vient d'une réponse d'API réelle ou de saisie utilisateur — jamais d'une génération. Adaptateurs de sources côté serveur uniquement (`server/sources/`), avec cache partagé des réponses et limitation de débit respectueuse.

### AD-7 — Recommandation quotidienne : à la demande + épinglée

- **Binds:** FR-30, FR-31, FR-32, FR-33
- **Prevents:** reco instable d'un chargement à l'autre ; justification décorrélée de l'article affiché ; job planifié de génération
- **Rule:** le premier calcul du jour matérialise `daily_recommendation` `{article_id, score, priority, justification[], computed_at}` ; la notification 08:30 et le dashboard consomment cette ligne. Recalcul déclenché par changement de mots-clés ou ajout d'article. Le moteur est une fonction **pure, déterministe, versionnée** (`server/recommender/v{n}.ts`) : mêmes entrées → même sortie, testable sans base. Si le dispatch 08:30 trouve la ligne absente (dashboard jamais ouvert), il appelle la route interne authentifiée `POST /api/recommendations/ensure` — **le moteur n'existe qu'en un seul endroit** (`server/recommender/`), jamais réimplémenté côté Edge.

### AD-8 — Pipeline de rappels : horloge chez Supabase

- **Binds:** FR-40..46, NFR-6
- **Prevents:** rappels dépendant du front ; envois redondants après objectif atteint ; canaux couplés au scheduler
- **Rule:** `reminders.next_run_at` est calculé dans le fuseau du profil utilisateur ; `pg_cron` balaie les rappels dus toutes les 15 min ; l'Edge Function de dispatch vérifie la non-redondance (objectif atteint → pas d'envoi, trace `skipped_reason`) puis délègue à des adaptateurs `NotificationChannel` (`webpush`, `email`, `whatsapp` — ce dernier implémenté en phase V1 ultérieure). Consentement horodaté requis par canal ; révocation = arrêt immédiat.

### AD-9 — Fichiers : Storage privé + quota en trigger

- **Binds:** FR-15, FR-22, FR-26, ISO-2
- **Prevents:** fichiers publics ; quota contourné ; comptage dispersé
- **Rule:** objets sous `user_{auth.uid()}/`, policies RLS sur `storage.objects` restreintes au propriétaire, aucune URL publique. Le quota (colonne `storage_quota_bytes` sur le profil, défaut 2 Go, modifiable) est appliqué par trigger `BEFORE INSERT` sur `storage.objects` qui somme les octets de l'utilisateur et rejette au-delà. La modification ultérieure des quotas ne requiert aucune migration de données.

### AD-10 — Annotations et surlignages = données, jamais dans le PDF

- **Binds:** FR-22, FR-25
- **Prevents:** octets PDF modifiés ; surlignages illisibles hors de l'app ; corruption de fichier
- **Rule:** surlignages et annotations sont des lignes `{page, géométrie, catégorie, contenu}` rendues en calque par-dessus le canvas pdf.js ; le fichier source n'est jamais réécrit.

### AD-11 — Provider IA abstrait + provenance obligatoire

- **Binds:** FR-37, FR-38, NFR-10
- **Prevents:** dépendance à un fournisseur ; suggestions IA indiscernables du contenu utilisateur ; clé LLM côté client
- **Rule:** interface `AIProvider` côté serveur (`server/ai/`) ; `NullAIProvider` par défaut dégrade les capacités IA en mode manuel. Tout artefact IA est persisté avec `ai_suggestion = true` + provider + prompt_hash ; distinction visuelle `{badge.ai}` obligatoire. Les suggestions de références passent obligatoirement par les adaptateurs de sources avant ajout (AD-6).

### AD-12 — « Analysé » = transition manuelle uniquement

- **Binds:** FR-20, FR-21, FR-32, SM-1
- **Prevents:** auto-complétion par timer/% de lecture ; métriques North Star gonflées
- **Rule:** les transitions de statut de lecture sont des actions utilisateur explicites via route privilégiée ; `analyzed_at` n'est posé que si les 10 questions sont renseignées **ou** marquées N/A **et** que la confirmation est explicite. Aucun code système ne peut écrire `status = 'completed'`.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Identifiants | `uuid` PK ; clés externes : `{source}_{source_id}` ; `user_id` obligatoire sur tables de recherche |
| Temps | `timestamptz` UTC en base ; fuseau en profil (`timezone` IANA) ; rappels calculés dans le fuseau utilisateur ; défaut pilote `Africa/Casablanca` |
| Erreurs | Envelope `{ error: { code, message } }` ; codes stables `SCREAMING_SNAKE` ; jamais de stack côté client |
| Écriture hors-ligne | File d'attente client (outbox) + **last-write-wins** par `updated_at` serveur ; position PDF incluse |
| Nommage | tables `snake_case` plurielles ; fichiers `kebab-case` ; composants `PascalCase` ; Edge Functions `kebab-case` sous `supabase/functions/` |
| Types | `shared/types.ts` importé par `app/` ET `supabase/functions/` — une seule source de vérité pour les contrats |
| i18n | `next-intl`, locale `fr` par défaut, aucun texte en dur ; messages dans `messages/fr.json` (+ `en.json` prêt) |
| Migrations | SQL via Supabase CLI dans `supabase/migrations/` ; chaque table de recherche migre avec ses policies RLS dans la même migration |
| Logging | `pino` serveur, structuré, sans secrets ni contenu de recherche ; Edge Functions → logs structurés JSON |
| Cache sources | table `source_cache` partagée `{source, query_hash, response, fetched_at}` — métadonnées publiques uniquement |

## Stack

| Name | Version |
| --- | --- |
| Node.js | ≥22 (26.3 en local) |
| Next.js | 16.4.6 |
| React | 19.3.0 |
| TypeScript | ≥5.9 |
| Tailwind CSS | 4.3.3 + shadcn/ui |
| next-intl | 4.16.2 |
| @supabase/supabase-js + @supabase/ssr | 2.x |
| Supabase Cloud (UE) | Postgres 17 · Auth · Storage · Edge Functions (Deno) · pg_cron |
| react-pdf (pdf.js) | 11.1.0 |
| TipTap | 3.x |
| Recharts | 3.10.1 |
| @serwist/next (PWA/SW) | 9.6.0 |
| zod | 4.x |
| pino | 10.x |
| web-push | 3.x · Resend ou Nodemailer |
| Vitest | 4.x · Playwright 1.5x · supabase CLI (tests RLS locaux) |
| Hébergement front | Vercel |

## Structural Seed

```text
{project-root}/
  app/                    # App Router : pages RSC + layouts + route handlers minces
    (app)/                # shell authentifié (dashboard, bibliothèque, lecture, notebook, first-paper, progression, parametres)
    (public)/             # landing + auth
    admin/                # console admin (garde rôle)
    api/                  # route handlers privilégiés → server/
  server/
    sources/              # adaptateurs OpenAlex, Crossref, Semantic Scholar + cache
    recommender/v1.ts     # moteur de scoring pur, versionné
    ai/                   # AIProvider + NullAIProvider (+ providers futurs)
    files/                # mint/chemins/quota (serveur)
  shared/types.ts         # contrats communs app ↔ edge functions
  supabase/
    migrations/           # schéma + policies RLS + triggers (quota) dans la même migration
    functions/
      dispatch-reminders/ # pg_cron → adaptateurs NotificationChannel
    seed.sql
  messages/fr.json
  public/                 # manifest, icônes PWA
  tests/                  # vitest unit + playwright e2e + rls.spec
```

Entités cœur (21 — noms et relations ; le détail appartient aux migrations) :

```mermaid
erDiagram
    USER ||--|| DOCTORAL_PROFILE : owns
    USER ||--o{ THESIS_KEYWORD : has
    USER ||--o{ SCIENTIFIC_ARTICLE : owns
    SCIENTIFIC_ARTICLE ||--o{ ARTICLE_AUTHOR : has
    SCIENTIFIC_ARTICLE ||--o| ARTICLE_READING_PROGRESS : tracks
    SCIENTIFIC_ARTICLE ||--o| ARTICLE_ANALYSIS : has
    SCIENTIFIC_ARTICLE ||--o{ HIGHLIGHT : has
    USER ||--o{ RESEARCH_NOTE : owns
    RESEARCH_NOTE ||--o{ NOTE_TAG : has
    RESEARCH_NOTE ||--o{ NOTE_ATTACHMENT : has
    RESEARCH_NOTE }o--o{ SCIENTIFIC_ARTICLE : "note_article_links"
    USER ||--o{ READING_PLAN : has
    USER ||--o{ RECOMMENDATION : receives
    USER ||--o{ REMINDER : schedules
    USER ||--o{ NOTIFICATION_PREFERENCE : configures
    USER ||--o{ RESEARCH_QUESTION : asks
    USER ||--o{ RESEARCH_GAP : records
    USER ||--o{ SCIENTIFIC_PAPER : drafts
    SCIENTIFIC_PAPER ||--o{ PAPER_SECTION : contains
    SCIENTIFIC_PAPER ||--o{ PAPER_REFERENCE : cites
    USER ||--o{ DOCTORAL_MILESTONE : reaches
```

## Capability → Architecture Map

| Capability / Area | Lives in | Governed by |
| --- | --- | --- |
| Compte/profil (FR-1..7) | `app/(public)` + `app/(app)/parametres` + Auth | AD-2, AD-3 |
| Dashboard (FR-8..11) | `app/(app)/dashboard` + `daily_recommendation` | AD-2, AD-7 |
| Bibliothèque (FR-12..17) | `app/(app)/bibliotheque` + `server/sources/` | AD-2, AD-5, AD-6 |
| Lecture + fiche (FR-18..22) | `app/(app)/lecture` + `server/` complétion | AD-2, AD-9, AD-10, AD-12 |
| Notebook (FR-23..29) | `app/(app)/notebook` | AD-2, AD-9, AD-10 |
| Planificateur/reco (FR-30..33) | `server/recommender/` + `daily_recommendation` | AD-7 |
| FIRST PAPER (FR-34..39) | `app/(app)/first-paper` + `server/ai/` | AD-11, AD-12 |
| Notifications (FR-40..46) | `supabase/functions/dispatch-reminders` + pg_cron | AD-1, AD-8 |
| Analytics (FR-47..51) | `app/(app)/progression` (requêtes directes) | AD-2 |
| Admin (FR-52..53) | `app/admin` + vues `security definer` | AD-4 |
| Fichiers | Storage `user_{uid}/` + trigger quota | AD-3, AD-9 |
| Hors-ligne/PWA | `@serwist/next` + outbox client | conventions |

## Deferred

- **Realtime multi-appareils** (Supabase Realtime) — V1 se suffit du dernier-écrit à l'ouverture ; revisiter si conflits observés.
- **Agrégats analytics matérialisés** — requêtes directes suffisent à l'échelle pilote ; matérialiser si NFR-3 souffre.
- **WhatsApp Cloud API** — adaptateur `NotificationChannel` prévu (AD-8), implémentation en phase V1 ultérieure après validation Meta.
- **Provider LLM concret** — `NullAIProvider` d'abord ; branchement via `AIProvider` sans toucher les appelants.
- **Domaine public + HTTPS** — Vercel sous-domaine provisoire ; open question reportée post-développement initial.
- **Répliques de lecture / montée en charge DB** — plan gratuit suffisant au pilote ; à réévaluer à ~100 utilisateurs actifs.
- **Export bibliographique BibTeX complet** — shape des exports figée par les stories de FR-39.
- **Realtime collaboration, API publique, intégrations ORCID/HAL/arXiv** — hors V1 par le PRD.
