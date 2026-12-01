---
status: final
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-doctoral-hub-2026-11-29/prd.md
  - _bmad-output/planning-artifacts/prds/prd-doctoral-hub-2026-11-29/addendum.md
  - _bmad-output/planning-artifacts/architecture/architecture-doctoral-hub-2026-11-29/ARCHITECTURE-SPINE.md
  - _bmad-output/planning-artifacts/ux-designs/ux-doctoral-hub-2026-11-29/DESIGN.md
  - _bmad-output/planning-artifacts/ux-designs/ux-doctoral-hub-2026-11-29/EXPERIENCE.md
---

# DOCTORAL HUB - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for DOCTORAL HUB, decomposing the requirements from the PRD, UX Design if it exists, and Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

- FR-1 : Inscription (email+mot de passe, vérif email, anti-abus rate-limit + anti-bot ; téléphone optionnel)
- FR-2 : Vérification d'email et cycle de vie de session
- FR-3 : Profil doctoral initial et pré-remplissage pilote (thèse + 10 mots-clés, fuseau Africa/Casablanca, année doctorale)
- FR-4 : Édition du profil et des mots-clés
- FR-5 : Suppression de compte (données + fichiers purgés)
- FR-6 : Rôle Admin fondateur (agrégats uniquement)
- FR-7 : Langue de l'interface (FR défaut, EN-ready)
- FR-8 : Objectifs de lecture configurables (quotidien 1 article, hebdo configurable)
- FR-9 : Indicateurs de progression (lus, en cours, restants, streak — « analysé » = fiche complète + confirmation)
- FR-10 : Recommandation du jour (article + justification)
- FR-11 : Activité récente (dernières notes, lectures, rappels à venir)
- FR-12 : Recherche dans les sources scientifiques (OpenAlex, Crossref, S2 ; titre/auteur/DOI/mots-clés)
- FR-13 : Filtres de recherche (année, thème, source)
- FR-14 : Sauvegarde en Liste de lecture (dédup DOI→source→titre+année, jamais de fusion auto incertaine)
- FR-15 : Ajout manuel et import PDF (quota 2 Go configurable)
- FR-16 : Intégrité des métadonnées (provenance {source,id,fetched_at} ; jamais fabriquées)
- FR-17 : Priorisation (Essentiel / Très pertinent / Complémentaire / Recherche avancée)
- FR-18 : Viewer PDF et navigation (page, zoom, % progression)
- FR-19 : Reprise de lecture (dernière page, multi-appareil)
- FR-20 : Progression et statut de lecture (non commencé/en cours/terminé ; dates début/fin ; jamais auto)
- FR-21 : Fiche d'analyse — les 10 questions (autosave, marquage N/A par question, « Terminer » exige complet)
- FR-22 : Annotations, surlignage et pièces jointes (captures, fichiers ; overlay — jamais dans le PDF)
- FR-23 : Éditeur de notes riche (TipTap, autosave)
- FR-24 : Organisation (dossiers, catégories, tags, favoris)
- FR-25 : Surlignage sémantique 5 couleurs (rouge/vert/jaune/bleu/violet)
- FR-26 : Pièces jointes (images, PDF ; comptées dans le quota)
- FR-27 : Recherche plein texte
- FR-28 : Liens Note ↔ Article (multi-liens)
- FR-29 : Idées importantes et questions de recherche
- FR-30 : Recommandation quotidienne (justification explicable avec signaux réels)
- FR-31 : Démarrer ou reporter
- FR-32 : Complétion manuelle et boucle (stats + prochaine suggestion ; jamais auto)
- FR-33 : Moteur de recommandation (mots-clés, métadonnées, historique, gaps ; déterministe)
- FR-34 : Parcours en 15 étapes (explication, tâches, entrées, livrable, indicateur)
- FR-35 : Validation séquentielle (explicite avant déverrouillage)
- FR-36 : Capitalisation du corpus (articles analysés + notes alimentent les étapes)
- FR-37 : Assistance IA bornée (badge « Suggestion IA », renvoi au texte utilisateur, jamais de modification silencieuse)
- FR-38 : Interdictions de fabrication (références/DOI/résultats jamais générés ; distinction user/IA persistée)
- FR-39 : Citations et bibliographie (styles académiques, export)
- FR-40 : Web Push (payloads localisés)
- FR-41 : Email
- FR-42 : Horaires par défaut et configuration (08:30/14:00/20:00/21:00, fuseau profil)
- FR-43 : Canaux et types désactivables
- FR-44 : Non-redondance (aucun rappel si objectif atteint)
- FR-45 : Consentement par canal (horodaté, révocable)
- FR-46 : WhatsApp — phase V1 ultérieure
- FR-47 : Statistiques de lecture (semaine/mois, constance)
- FR-48 : Thèmes et concepts (les plus étudiés)
- FR-49 : Gaps et questions (agrégation)
- FR-50 : Jalons doctoraux
- FR-51 : Graphiques interactifs et export (CSV V1 ; PDF ultérieur)
- FR-52 : Métriques plateforme (comptes, actifs, analyses — agrégats)
- FR-53 : Gestion des comptes (réinitialisation, suspension)

### NonFunctional Requirements

- NFR-1 : Sécurité (Supabase Auth, HTTPS, validation Zod, endpoints protégés)
- NFR-2 : Isolation multi-tenant (ISO-1→5 + tests d'accès croisé refusé)
- NFR-3 : Performance (dashboard < 2 s ; cache + rate-limit des APIs sources)
- NFR-4 : Fiabilité (autosave, perte < 5 s ; position PDF sync hors-ligne)
- NFR-5 : PWA (installable, lecture hors-ligne d'un PDF chargé, responsive)
- NFR-6 : Confidentialité/RGPD (minimisation, consentement, suppression complète, région UE)
- NFR-7 : Accessibilité (WCAG 2.1 AA)
- NFR-8 : Observabilité (logs structurés sans secrets)
- NFR-9 : Sauvegarde (managée Supabase + procédure de restauration)
- NFR-10 : Qualité (Vitest + Playwright + tests RLS)
- NFR-11 : i18n (aucun texte en dur, FR défaut, EN-ready)

Exigences d'isolation (rattachées à NFR-2) :
- ISO-1 : `user_id` + RLS lecture/écriture sur chaque table de recherche
- ISO-2 : Storage privé partitionné par utilisateur, URLs signées courtes
- ISO-3 : Admin via vues `security definer`, agrégats uniquement
- ISO-4 : clés service-role côté serveur uniquement
- ISO-5 : filtrage serveur par `auth.uid()` — jamais de `user_id` client

### Additional Requirements

- AD-1 : frontière synchrone (Next.js) / planifié (Edge Functions + pg_cron) — aucune duplication de logique
- AD-3 : deux canaux d'écriture — supabase-js/RLS vs route handlers service-role (insertion article, complétion, upload, suppression, admin)
- AD-4 : vues `security definer` pour l'admin
- AD-5 : dédup atomique côté serveur ; `possible_duplicate_of` pour les incertains
- AD-6 : adaptateurs sources serveur + `source_cache` partagé + limitation de débit
- AD-7 : `daily_recommendation` épinglée ; moteur `server/recommender/v{n}.ts` pur/versionné ; route `/api/recommendations/ensure` pour le dispatch 08:30
- AD-8 : `reminders.next_run_at` par fuseau ; pg_cron 15 min ; adaptateurs `NotificationChannel` ; `skipped_reason` ; consentement horodaté
- AD-9 : Storage `user_{uid}/` privé ; quota via trigger BEFORE INSERT ; `storage_quota_bytes` sur profil
- AD-10 : annotations/surlignages = lignes overlay, PDF jamais modifié
- AD-11 : `AIProvider` + `NullAIProvider` ; `ai_suggestion=true` + provider + prompt_hash persistés
- AD-12 : `analyzed_at` via route privilégiée seule ; 10 questions (ou N/A) + confirmation
- Conventions : `shared/types.ts` ; migrations Supabase CLI avec policies RLS dans la même migration ; outbox + last-write-wins hors-ligne ; envelope d'erreur `{error:{code,message}}` ; `timestamptz` + timezone IANA profil ; logs pino ; i18n `messages/fr.json`
- Pas de starter template imposé : initialisation `create-next-app` (Epic 1, Story 1)

### UX Design Requirements

- UX-DR1 : tokens des 2 thèmes (clair/dark navy) + accent or dans le thème Tailwind ; Spectral/Inter/JetBrains Mono
- UX-DR2 : paires de surlignage sémantique AA (5 couleurs × 2 thèmes)
- UX-DR3 : composants réutilisables : EmptyState, StatusMessage/indicateur autosave, BadgeIA, ConfirmActions, FocusIndicator
- UX-DR4 : coquille de navigation 7 destinations (Accueil, Bibliothèque, Lecture, Notebook, First Paper, Progression, Paramètres) desktop + mobile
- UX-DR5 : vue lecture split desktop + tiroir mobile de la fiche
- UX-DR6 : catalogue de microcopy française (`messages/fr.json`) + badge « Suggestion IA »
- UX-DR7 : sol accessibilité AA (focus visible, contrastes, ARIA viewer/notebook)
- UX-DR8 : états uniformes vide/erreur/hors-ligne/quota dépassé sur tous les écrans

### FR Coverage Map

| FR | Epic |
| --- | --- |
| FR-1 → FR-7 | Epic 1 — compte, session, profil, suppression, admin, langue |
| FR-8 → FR-11 | Epic 5 — objectifs, indicateurs, reco du jour, activité |
| FR-12 → FR-17 | Epic 2 — recherche, filtres, dédup, import, provenance, priorités |
| FR-18 → FR-22 | Epic 3 — viewer, reprise, statuts, 10 questions, annotations |
| FR-23 → FR-29 | Epic 4 — éditeur, organisation, couleurs, PJ, FTS, liens, idées |
| FR-25 | Epic 3 (surlignage dans le contexte de lecture) |
| FR-30 → FR-33 | Epic 5 — reco quotidienne, planificateur, complétion, moteur |
| FR-34 → FR-39 | Epic 6 — 15 étapes, validation, corpus, IA, bibliographie |
| FR-40 → FR-46 | Epic 7 — push, email, horaires, canaux, non-redondance, consentement, WhatsApp ultérieur |
| FR-47 → FR-51 | Epic 8 — stats, thèmes, gaps, jalons, graphiques/export |
| FR-52 → FR-53 | Epic 8 — métriques plateforme, gestion des comptes |
| NFR-1 → NFR-11, ISO-1→5 | Transversales — ancrées Epic 1 (RLS/socle), vérifiées Epic 8 |
| UX-DR1→8 | Epic 1 (tokens, composants, coquille, microcopy, AA, états) ; UX-DR5 → Epic 3 |
| AD-1→12 | Répartis dans les epics où ils vivent (voir carte) |

## Epic List

### Epic 1: Compte & profil doctoral

Un doctorant peut créer un compte, vérifier son email, se connecter, renseigner et éditer son profil doctoral (thèse, mots-clés, fuseau, objectifs de langue), et supprimer son compte. Livre aussi le socle : projet Next.js initialisé, Supabase UE, auth SSR, schéma + RLS de base, i18n FR, tokens des 2 thèmes, coquille de navigation, composants réutilisables, PWA installable.
**FRs covered:** FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7 — plus UX-DR1/3/4/6/7/8, ISO-1/4/5, socle AD-2/3.

### Epic 2: Bibliothèque scientifique

Un doctorant peut chercher dans OpenAlex/Crossref/S2 par titre, auteur, DOI ou mots-clés, filtrer par année/thème/source, sauvegarder en liste de lecture avec déduplication, ajouter manuellement ou importer un PDF (quota 2 Go), et voir chaque article avec provenance et priorité.
**FRs covered:** FR-12, FR-13, FR-14, FR-15, FR-16, FR-17 — plus AD-5, AD-6, AD-9.

### Epic 3: Lecture & fiche d'analyse

Un doctorant peut ouvrir un article en vue split, naviguer le PDF, reprendre sa position, suivre sa progression, répondre aux 10 questions (marquage N/A, autosave, complétion manuelle), surligner en 5 couleurs sémantiques et joindre captures/fichiers — sur desktop comme mobile (tiroir).
**FRs covered:** FR-18, FR-19, FR-20, FR-21, FR-22, FR-25 — plus AD-10, AD-12, UX-DR5.

### Epic 4: Notebook de recherche

Un doctorant peut créer des notes riches (TipTap), les organiser en dossiers/catégories/tags/favoris, surligner sémantiquement, joindre des fichiers, chercher en plein texte, lier des notes à plusieurs articles et marquer idées/questions.
**FRs covered:** FR-23, FR-24, FR-26, FR-27, FR-28, FR-29.

### Epic 5: Boucle quotidienne & dashboard

Un doctorant configure ses objectifs, voit ses indicateurs (lus/en cours/streak), reçoit chaque jour une recommandation justifiée et épinglée, démarre ou reporte, complète manuellement et obtient la suggestion suivante ; l'activité récente alimente le dashboard.
**FRs covered:** FR-8, FR-9, FR-10, FR-11, FR-30, FR-31, FR-32, FR-33 — plus AD-7.

### Epic 6: FIRST PAPER

Un doctorant suit les 15 étapes séquencées avec explication/tâches/livrable et validation explicite, capitalise son corpus analysé, obtient de l'aide IA bornée et badgée, et gère citations et bibliographie exportable.
**FRs covered:** FR-34, FR-35, FR-36, FR-37, FR-38, FR-39 — plus AD-11.

### Epic 7: Notifications intelligentes

Un doctorant reçoit des rappels Web Push et email à horaires configurables dans son fuseau, active/désactive canaux et types, donne un consentement horodaté révocable, et n'est jamais re-sollicité quand l'objectif du jour est atteint. L'adaptateur WhatsApp est câblé, l'implémentation différée.
**FRs covered:** FR-40, FR-41, FR-42, FR-43, FR-44, FR-45, FR-46 (adaptateur) — plus AD-1, AD-8.

### Epic 8: Progression, admin & socle qualité

Un doctorant consulte stats/graphiques/jalons/gaps et exporte en CSV ; le fondateur administre via agrégats et gère les comptes. Livre le durcissement final : tests E2E/RLS, accessibilité, observabilité, procédure de sauvegarde, déploiement Vercel+Supabase.
**FRs covered:** FR-47, FR-48, FR-49, FR-50, FR-51, FR-52, FR-53 — plus NFR-1→11, AD-4.

## Epic 1: Compte & profil doctoral

Un doctorant peut créer un compte, vérifier son email, se connecter, renseigner et éditer son profil doctoral, et supprimer son compte — sur un socle PWA i18n FR prêt pour tout le reste.

### Story 1.1: Initialisation du projet & socle applicatif

As a développeur,
I want un projet Next.js + Supabase UE configuré, déployé sur Vercel, avec i18n, thème et coquille,
So that chaque story suivante a un socle fonctionnel.

**Acceptance Criteria:**

**Given** un dépôt vide
**When** le projet est initialisé (Next.js 16 + TS, Tailwind, next-intl fr, Serwist manifest+SW, tokens UX-DR1/2, coquille 7 destinations UX-DR4, composants EmptyState/BadgeIA/autosave UX-DR3, `shared/types.ts`, Supabase projet UE + variables d'env, déploiement Vercel)
**Then** la landing page s'affiche en français, installable en PWA, en thème clair ET sombre
**And** aucun texte en dur (NFR-11), aucun secret dans le bundle (ISO-4)

### Story 1.2: Inscription et vérification d'email

As a doctorant,
I want créer un compte (nom, email, mot de passe, année doctorale ; téléphone optionnel absent),
So that mon espace de recherche est privé.

**Acceptance Criteria:**

**Given** le formulaire d'inscription
**When** je soumets des données valides
**Then** un compte Supabase Auth est créé, un email de vérification part, et l'accès complet exige la vérification (FR-1, FR-2)
**And** les entrées sont validées par Zod (NFR-1) et l'endpoint est protégé contre le spam (rate-limit + anti-bot)

### Story 1.3: Connexion, session et réinitialisation du mot de passe

As a doctorant,
I want me connecter, rester connecté et réinitialiser mon mot de passe,
So that j'accède à mon espace sur tous mes appareils.

**Acceptance Criteria:**

**Given** un compte vérifié
**When** je me connecte
**Then** une session SSR est ouverte (middleware d'auth), rafraîchie automatiquement, fermée sur déconnexion (FR-2)
**And** le flux « mot de passe oublié » envoie un lien sécurisé fonctionnel

### Story 1.4: Profil doctoral et onboarding

As a doctorant,
I want renseigner thèse, mots-clés, année, université, laboratoire et fuseau (pré-détecté),
So that l'expérience est personnalisée dès le premier jour.

**Acceptance Criteria:**

**Given** une première connexion
**When** je complète l'onboarding
**Then** `doctoral_profiles` + `thesis_keywords` sont créés sous RLS `auth.uid()=user_id` (ISO-1), le pilote est pré-rempli (thèse + 10 mots-clés, Africa/Casablanca) et tout est éditable ensuite (FR-3, FR-4)
**And** les 7 destinations de la coquille sont accessibles avec états vides corrects (UX-DR8)

### Story 1.5: Suppression de compte et rôle admin

As a doctorant,
I want supprimer mon compte et toutes mes données,
So that ma vie privée est respectée (RGPD).

**Acceptance Criteria:**

**Given** un compte actif
**When** je confirme la suppression via la route privilégiée (AD-3)
**Then** lignes + objets Storage de l'utilisateur sont purgés et le compte désactivé (FR-5, NFR-6)
**And** le rôle admin existe via claim JWT + garde de route, sans accès aux données de recherche (FR-6, ISO-3)

## Epic 2: Bibliothèque scientifique

Un doctorant peut découvrir et organiser des publications réelles avec provenance garantie.

### Story 2.1: Recherche unifiée dans les sources scientifiques

As a doctorant,
I want chercher par titre, auteur, DOI ou mots-clés dans OpenAlex/Crossref/S2,
So that je trouve des publications pertinentes réelles.

**Acceptance Criteria:**

**Given** la page bibliothèque
**When** je lance une recherche
**Then** les adaptateurs `server/sources/` agrègent les résultats réels avec `{source, source_id, fetched_at}` (FR-12, FR-16, AD-6), cache `source_cache` et rate-limit respectés
**And** aucune référence n'est jamais synthétisée ; clés API jamais côté client

### Story 2.2: Filtres et résultats

As a doctorant,
I want filtrer par année, thème et source,
So that j'affine mes résultats.

**Acceptance Criteria:**

**Given** des résultats de recherche
**When** j'applique des filtres
**Then** la liste se met à jour côté serveur (FR-13) avec états vide/chargement corrects (UX-DR8)

### Story 2.3: Sauvegarde en liste de lecture avec déduplication

As a doctorant,
I want sauvegarder un article sans jamais créer de doublon,
So that ma bibliothèque reste propre.

**Acceptance Criteria:**

**Given** un résultat de recherche
**When** je le sauvegarde via le route handler (AD-3, AD-5)
**Then** `scientific_articles` + `article_authors` + entrée en liste sont créés sous RLS ; dédup `(user_id,doi)`→`(source,source_id)`→titre+année ; correspondance incertaine = `possible_duplicate_of`, jamais fusionnée (FR-14)

### Story 2.4: Ajout manuel et import PDF avec quota

As a doctorant,
I want ajouter un article manuellement ou importer son PDF,
So that mon corpus est complet.

**Acceptance Criteria:**

**Given** un fichier PDF ≤ quota restant
**When** je l'importe
**Then** l'objet est stocké sous `user_{uid}/` (ISO-2), le trigger BEFORE INSERT applique `storage_quota_bytes` (AD-9), les métadonnées saisies portent provenance `manual` (FR-15)
**And** un dépassement de quota affiche l'état quota (UX-DR8), jamais d'erreur muette

### Story 2.5: Fiche article et priorisation

As a doctorant,
I want voir la fiche d'un article et lui assigner une priorité,
So that je sais quoi lire en premier.

**Acceptance Criteria:**

**Given** un article de ma bibliothèque
**When** j'ouvre sa fiche
**Then** métadonnées + provenance + DOI/lien source s'affichent, et je peux poser une priorité parmi les 4 niveaux persistée par utilisateur (FR-17)

## Epic 3: Lecture & fiche d'analyse

Un doctorant lit un PDF, reprend sa position et produit une analyse structurée qui compte vraiment.

### Story 3.1: Viewer PDF en vue split

As a doctorant,
I want lire le PDF à gauche et ma fiche à droite, avec navigation page/zoom,
So that je lis et j'analyse simultanément.

**Acceptance Criteria:**

**Given** un article avec PDF
**When** j'ouvre `/lecture/[id]`
**Then** le viewer pdf.js affiche page courante/total + % (FR-18) et la fiche est visible en split (UX-DR5)

### Story 3.2: Position sauvegardée, reprise et statut

As a doctorant,
I want reprendre là où j'étais, sur n'importe quel appareil, et piloter le statut manuellement,
So that rien ne se perd.

**Acceptance Criteria:**

**Given** une lecture en cours
**When** je change de page puis rouvre (même hors-ligne puis en ligne)
**Then** `article_reading_progress` synchronise la dernière page (last-write-wins), le statut non-commencé/en-cours/terminé est une action explicite avec dates (FR-19, FR-20)

### Story 3.3: Fiche d'analyse — les 10 questions et la complétion manuelle

As a doctorant,
I want répondre aux 10 questions avec autosave et marquage N/A,
So that mon analyse est structurée et compte dans la North Star.

**Acceptance Criteria:**

**Given** la fiche d'un article
**When** je saisis des réponses
**Then** autosave ≤ 5 s (NFR-4) avec indicateur visible ; « Terminer l'analyse » reste désactivé tant qu'une question est vide non-N/A ; la confirmation appelle la route privilégiée qui pose `analyzed_at` (FR-21, AD-12)
**And** aucune transition vers « terminé » ne peut être déclenchée par le système ou le % de lecture

### Story 3.4: Surlignage sémantique, annotations et captures

As a doctorant,
I want surligner en 5 couleurs sémantiques, annoter et joindre des captures,
So that je capture ce qui compte.

**Acceptance Criteria:**

**Given** un passage du PDF
**When** je surligne ou annote
**Then** des lignes overlay `{page, géométrie, catégorie}` sont créées — le PDF n'est jamais modifié (FR-22, FR-25, AD-10) ; les couleurs respectent les paires AA des 2 thèmes (UX-DR2)
**And** les captures/fichiers joints respectent le quota (AD-9)

### Story 3.5: Lecture mobile — tiroir de fiche

As a doctorant mobile,
I want accéder à ma fiche via un tiroir sans quitter le PDF,
So that je lis confortablement sur téléphone.

**Acceptance Criteria:**

**Given** un viewport mobile
**When** j'ouvre le tiroir
**Then** la fiche est éditable par-dessus le viewer avec autosave identique (UX-DR5)

## Epic 4: Notebook de recherche

Un doctorant tient un notebook riche, organisé, cherchable et relié à sa bibliothèque.

### Story 4.1: Éditeur de notes riche avec autosave

As a doctorant,
I want écrire des notes riches (TipTap) sauvegardées automatiquement,
So that mes idées ne se perdent jamais.

**Acceptance Criteria:**

**Given** le notebook
**When** je crée une note
**Then** `research_notes` est persistée sous RLS avec autosave ≤ 5 s et indicateur (FR-23, NFR-4)

### Story 4.2: Organisation — dossiers, catégories, tags, favoris

As a doctorant,
I want organiser mes notes en dossiers/catégories/tags et marquer des favoris,
So that je m'y retrouve à long terme.

**Acceptance Criteria:**

**Given** plusieurs notes
**When** je les organise
**Then** dossiers, `note_tags`, catégories et favoris filtrent la liste (FR-24)

### Story 4.3: Pièces jointes dans les notes

As a doctorant,
I want joindre images et PDF à une note,
So that mes preuves visuelles restent liées.

**Acceptance Criteria:**

**Given** une note
**When** je joins un fichier
**Then** `note_attachments` + objet `user_{uid}/` créés, quota appliqué (FR-26, AD-9)

### Story 4.4: Recherche plein texte

As a doctorant,
I want chercher en plein texte dans toutes mes notes,
So that je retrouve n'importe quelle idée.

**Acceptance Criteria:**

**Given** un corpus de notes
**When** je recherche un terme
**Then** les résultats sont scopés à mon `user_id` uniquement (FR-27, ISO-1)

### Story 4.5: Liens note↔article, idées et questions

As a doctorant,
I want lier une note à plusieurs articles et marquer idées/questions de recherche,
So that ma pensée reste connectée au corpus.

**Acceptance Criteria:**

**Given** une note et des articles
**When** je crée des liens
**Then** `note_article_links` N:N fonctionne dans les deux sens ; idées importantes et `research_questions` sont marquables et listables (FR-28, FR-29)

## Epic 5: Boucle quotidienne & dashboard

Un doctorant vit la boucle quotidienne : reco justifiée → lecture → analyse → prochaine suggestion.

### Story 5.1: Objectifs configurables et indicateurs

As a doctorant,
I want configurer mes objectifs quotidien/hebdo et voir mes indicateurs (lus, en cours, streak),
So that je pilote mon rythme.

**Acceptance Criteria:**

**Given** mes paramètres de lecture
**When** j'ouvre le dashboard
**Then** objectifs et indicateurs reflètent uniquement les articles *réellement analysés* (FR-8, FR-9) — jamais les simples ouvertures PDF

### Story 5.2: Moteur de recommandation v1 et épinglage quotidien

As a doctorant,
I want une reco du jour justifiée par des signaux réels (mots-clés, historique, gaps),
So that je fais confiance à la suggestion.

**Acceptance Criteria:**

**Given** mes mots-clés et mon historique
**When** la première reco du jour est demandée
**Then** le moteur pur versionné `server/recommender/v1.ts` produit score+priorité+justification matérialisés dans `daily_recommendation` (FR-30, FR-33, AD-7) ; déterministe à entrées égales
**And** la route `/api/recommendations/ensure` expose la même logique pour le dispatch 08:30

### Story 5.3: Plan du jour — démarrer, reporter, compléter

As a doctorant,
I want démarrer ou reporter l'article du jour, puis compléter pour déclencher la suite,
So that ma journée de lecture est guidée.

**Acceptance Criteria:**

**Given** la reco du jour
**When** je démarre/reporte/complète
**Then** `reading_plans` enregistre la décision, la complétion met à jour les stats et suggère le prochain article (FR-31, FR-32) — jamais de complétion automatique

### Story 5.4: Activité récente et dashboard assemblé

As a doctorant,
I want voir dernières notes, lectures en cours et objectif du jour sur un dashboard sobre,
So that je reprends le fil en un coup d'œil.

**Acceptance Criteria:**

**Given** mon activité
**When** j'ouvre l'accueil
**Then** les tuiles dashboard (UX : or = accent unique) affichent activité récente + reco + progression < 2 s (FR-11, NFR-3) avec états vide/hors-ligne corrects
**And** la tuile « prochains rappels » ne s'affiche que si des rappels sont configurés — elle n'exige pas l'Epic 7

## Epic 6: FIRST PAPER

Un doctorant est guidé de l'idée au manuscrit soumissible en 15 étapes validées.

### Story 6.1: Parcours des 15 étapes avec validation séquentielle

As a doctorant,
I want avancer étape par étape avec explication, tâches, entrées et livrable,
So that mon premier papier se construit méthodiquement.

**Acceptance Criteria:**

**Given** le module FIRST PAPER
**When** je complète une étape et la valide explicitement
**Then** l'étape suivante se déverrouille ; `scientific_papers` + `paper_sections` portent statut, livrable et progression par étape (FR-34, FR-35)
**And** aucune étape ne peut être sautéee ni auto-validée

### Story 6.2: Capitalisation du corpus analysé

As a doctorant,
I want mobiliser mes articles analysés et mes notes dans les étapes concernées,
So that mon papier s'appuie sur un vrai corpus.

**Acceptance Criteria:**

**Given** des articles analysés et notes liées
**When** je travaille une étape (revue, matrice, gaps)
**Then** les entrées du corpus sont sélectionnables et citées dans la section (FR-36)

### Story 6.3: Assistance IA bornée via provider abstrait

As a doctorant,
I want une aide IA (structuration, résumé, comparaison, style) clairement badgée,
So that je garde la propriété scientifique de mon texte.

**Acceptance Criteria:**

**Given** `AIProvider` + `NullAIProvider` (AD-11)
**When** je demande une suggestion
**Then** tout artefact IA porte `ai_suggestion=true` + provider + prompt_hash, badge « Suggestion IA » visible (UX-DR6) ; sans provider configuré, le module fonctionne en manuel (FR-37, FR-38)
**And** aucune référence/DOI/résultat n'est généré par l'IA — les suggestions de références passent par les adaptateurs sources (AD-6)

### Story 6.4: Citations et bibliographie exportable

As a doctorant,
I want gérer `paper_references` et exporter la bibliographie en styles académiques,
So that mon manuscrit est citable et prêt à soumettre.

**Acceptance Criteria:**

**Given** des références réelles du corpus
**When** j'exporte
**Then** la bibliographie est produite dans un style académique choisi avec uniquement des références sourcées (FR-39)

## Epic 7: Notifications intelligentes

Un doctorant reçoit les bons rappels au bon moment — jamais en trop.

### Story 7.1: Préférences, canaux et consentement par fuseau

As a doctorant,
I want configurer horaires, canaux et types de rappels dans mon fuseau,
So that je contrôle quand et comment on me relance.

**Acceptance Criteria:**

**Given** mes paramètres de notifications
**When** je configure
**Then** `notification_preferences` + `reminders.next_run_at` (fuseau profil) + consentement horodaté par canal sont persistés ; les 4 horaires par défaut proposés (FR-42, FR-43, FR-45)
**And** le téléphone n'est demandé qu'à l'activation d'un canal qui l'exige (FR-46)

### Story 7.2: Adaptateurs NotificationChannel — Web Push et Email

As a doctorant,
I want recevoir des push web et emails localisés,
So that le rappel me rejoint où que je sois.

**Acceptance Criteria:**

**Given** un abonnement push et un consentement email
**When** un rappel doit partir
**Then** les adaptateurs `webpush`/`email` délivrent des payloads FR localisés (FR-40, FR-41) ; l'interface `NotificationChannel` reste identique pour le futur `whatsapp`

### Story 7.3: Dispatch pg_cron avec non-redondance

As a doctorant,
I want n'être jamais re-sollicité quand mon objectif du jour est atteint,
So that les rappels restent utiles.

**Acceptance Criteria:**

**Given** `pg_cron` balayant `reminders.next_run_at` toutes les 15 min
**When** l'Edge Function de dispatch s'exécute
**Then** chaque envoi vérifie l'objectif du jour ; si atteint → `notification_log.skipped_reason` sans envoi (FR-44, AD-8) ; si reco absente → appel `/api/recommendations/ensure` (AD-7)

### Story 7.4: Adaptateur WhatsApp (câblé, différé)

As a fondateur,
I want un adaptateur WhatsApp Cloud API prêt derrière l'interface commune,
So that la phase V1 ultérieure se branche sans refactor.

**Acceptance Criteria:**

**Given** l'interface `NotificationChannel`
**When** l'adaptateur `whatsapp` est compilé
**Then** il respecte le même contrat, reste désactivé par défaut, et documente les prérequis Meta/consentement/templates (FR-46)

## Epic 8: Progression, admin & socle qualité

Un doctorant mesure sa trajectoire ; le fondateur administre en agrégats ; le produit est durci pour la mise en service.

### Story 8.1: Analytics de lecture et thèmes

As a doctorant,
I want des graphiques interactifs de lecture par semaine/mois et de thèmes dominants,
So that je vois ma constance et mes sujets.

**Acceptance Criteria:**

**Given** mon historique
**When** j'ouvre Progression
**Then** Recharts affiche rythme, constance, thèmes (FR-47, FR-48) ; requêtes filtrées par `auth.uid()` (ISO-5)

### Story 8.2: Gaps, questions et jalons doctoraux

As a doctorant,
I want suivre gaps de recherche, questions ouvertes et jalons,
So that je vois où en est ma thèse.

**Acceptance Criteria:**

**Given** mes `research_gaps`, `research_questions`, `doctoral_milestones`
**When** je consulte ou mets à jour
**Then** l'agrégation et le suivi des jalons fonctionnent (FR-49, FR-50)

### Story 8.3: Export CSV des analytics

As a doctorant,
I want exporter mes données de progression en CSV,
So that je les réutilise ailleurs.

**Acceptance Criteria:**

**Given** mes analytics
**When** j'exporte
**Then** un CSV de mes seules données est généré (FR-51) ; export PDF marqué V1 ultérieure

### Story 8.4: Console admin — agrégats et gestion des comptes

As a fondateur admin,
I want voir les métriques plateforme et gérer les comptes,
So that je pilote le SaaS sans lire les données de recherche.

**Acceptance Criteria:**

**Given** le rôle admin
**When** j'ouvre `/admin`
**Then** comptes/actifs/analyses s'affichent via vues `security definer` en agrégats uniquement (FR-52, AD-4, ISO-3) ; réinitialisation/suspension de compte disponibles (FR-53)

### Story 8.5: Durcissement qualité et déploiement de production

As a fondateur,
I want tests RLS croisés, audit AA, observabilité, runbook sauvegarde et déploiement validé,
So that le pilote démarre sur des bases solides.

**Acceptance Criteria:**

**Given** l'application complète
**When** la suite qualité s'exécute
**Then** tests E2E Playwright + RLS croisés refusés (NFR-2/10), audit AA (NFR-7), logs sans secrets (NFR-8), procédure de restauration documentée (NFR-9) et déploiement Vercel+Supabase UE vérifié en production
