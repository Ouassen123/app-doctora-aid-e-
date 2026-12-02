# Plan de validation live — DOCTORAL HUB V1

À exécuter sur l'instance Supabase + déploiement staging. Chaque contrôle
porte un statut : ☐ à faire · ✅ réussi · ❌ échec · ⊘ non applicable.

## 0. Prérequis

- [ ] Sauvegarde : snapshot Supabase (Database → Backups) + export `pg_dump`
      schéma `public` avant toute migration — **obligatoire avant le moindre
      ordre SQL manuel**.
- [ ] Deux comptes de test : `pilote.a@test.dev` / `pilote.b@test.dev`,
      confirmés (email ou `email_confirmed_at` via admin).
- [ ] Secrets dispo : `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement),
      `CRON_SECRET`, anon key.

## 1. Migrations (Phase 2)

- [ ] Appliquer `0001`→`0018` dans l'ordre ; chaque migration est
      `if not exists`/`create or replace` → rejouable sans casse.
- [ ] Vérifier : `select tablename from pg_policies group by 1` → 26 tables,
      policies listées ci-dessous.
- [ ] `select public.is_admin()` → `false` pour un compte normal.
- [ ] Bucket : `select id, public from storage.buckets where id='user-files'`
      → `public = false` (0006 force ; si bucket préexistant en public, la
      migration l'a corrigé — vérifier visuellement).

## 2. Isolation A/B — à exécuter avec 2 sessions navigateur

| # | Contrôle | Procédure | Attendu |
|---|----------|-----------|---------|
| 1 | Bibliothèque | A ajoute un article ; B ouvre `/bibliotheque` | Invisible pour B |
| 2 | Fiche article | B appelle `/api/library/articles/<id_A>` | 404/not_found |
| 3 | PDF | B appelle `/api/library/articles/<id_A>/file` | 404 — jamais d'URL |
| 4 | Signed URL | A obtient une URL signée, attend 11 min, recharge | Lien expiré |
| 5 | Notes | B appelle `/api/notes/<id_A>` | 404 |
| 6 | Analyse | B appelle `/api/reading/<id_A>/analysis` | 404/vide |
| 7 | Annotations | B tente POST sur annotations de A | 401/404 |
| 8 | FIRST PAPER | B appelle `/api/firstpaper` → ses propres sections | Sections de B seulement |
| 9 | Notifs prefs | B voit uniquement ses `notification_*` | Isolé |
| 10 | Analytics | `/api/analytics` pour B ≠ A | Scopé |

## 3. Quota & fichiers

| # | Contrôle | Attendu |
|---|----------|---------|
| 11 | Upload PDF valide | Objet sous `user_{uid}/`, quota incrémenté |
| 12 | Upload non-PDF renommé `.pdf` | 415 `not_pdf` (magic bytes) |
| 13 | Upload > 100 Mo | 413 `file_too_large` |
| 14 | Remplir le quota puis upload | 413 `quota_exceeded`, aucun objet écrit |
| 15 | Deux uploads concurrents près du quota | Un seul accepté (verrou consultatif trigger) |
| 16 | DELETE fichier | Objet retiré + `file_path` vidé + quota libéré |
| 17 | Ré-upload du même PDF | `already_saved`, aucun second objet |
| 18 | `storage_cleanup_log` après échec simulé | Ligne présente (audit orphelins) |

## 4. Flux fonctionnels bout-en-bout

| # | Contrôle | Attendu |
|---|----------|---------|
| 19 | Inscription → onboarding → dashboard | Profil + mots-clés persistés |
| 20 | Lecture : ouvrir PDF, page 5, fermer, rouvrir | Reprise page 5, statut `reading` |
| 21 | Analyse : 10 questions + N/A + confirmer | `analyzed_at` posé, statut `analyzed` ; jamais auto |
| 22 | Surlignage 5 couleurs + note + capture | Overlay persistant, capture sous `user_{uid}/` |
| 23 | Notebook : note + tag + pièce jointe + lien article | CRUD + FTS `/api/notes?q=` |
| 24 | Plan du jour : reco affichée + started/completed | Événement `reading_plans`, jamais d'auto-complétion |
| 25 | FIRST PAPER : valider étape 1 sans livrable | 400 `empty_deliverable` ; étape 2 locked |
| 26 | Export bibliographie APA | Références réelles du corpus seulement |
| 27 | Progression : charts + jalons + CSV | Données de l'utilisateur uniquement |

## 5. Notifications (avec pg_cron + secrets)

| # | Contrôle | Attendu |
|---|----------|---------|
| 28 | `curl -X POST -H "authorization: Bearer $CRON_SECRET" /api/notifications/dispatch` | `dispatched ≥ 0`, `notification_log` rempli |
| 29 | Mauvais secret / absent | 401 |
| 30 | Objectif atteint + rappel `goal` | `skipped_reason=goal_reached`, aucun envoi |
| 31 | Canal consenti + transport configuré | `sent` ; sinon `not_configured` tracé |
| 32 | Révoquer le consentement email | Prochain dispatch : canal ignoré |
| 33 | Activer whatsapp | `channel_not_activatable` (FR-46) |

## 6. Admin

| # | Contrôle | Attendu |
|---|----------|---------|
| 34 | Compte normal → `/admin` + `/api/admin/metrics` | Redirect + 403 |
| 35 | Admin → métriques | Agrégats uniquement (compteurs) |
| 36 | Suspendre pilote.b | `banned_until` posé ; login B refusé |
| 37 | Réactiver + réinit MDP | Accès restauré ; lien recovery généré |

## 7. Suppression de compte (RGPD)

| # | Contrôle | Attendu |
|---|----------|---------|
| 38 | Compte jetable → `/parametres` → suppression | Objets `user_{uid}/` retirés, `auth.users` supprimé, cascades complètes (vérifier `pg` : 0 ligne résiduelle par `user_id`) |

## 8. Plateforme

- [ ] Staging Vercel déployé avant prod ; `NEXT_PUBLIC_SITE_URL` correct.
- [ ] Playwright smoke (landing, auth, redirect /dashboard) sur staging.
- [ ] PWA : manifest + SW actif, `/offline` servi hors-ligne.
- [ ] Mobile : tiroir fiche lecture <lg, layouts responsives.
- [ ] Audit logs : aucun secret dans les logs Vercel/Supabase (NFR-8).

## Exécution automatisée

`scripts/live-checks.mjs` couvre les contrôles #0-2, #4-6, #8-9, #11, #28-29, #34
directement contre Supabase (PostgREST + Storage + rpc) — pas besoin du
déploiement Next pour la couche RLS :

```bash
SUPABASE_URL=... SUPABASE_ANON_KEY=... \
USER_A_EMAIL=... USER_A_PASSWORD=... USER_B_EMAIL=... USER_B_PASSWORD=... \
node scripts/live-checks.mjs          # sortie 1 si un FAIL
```

`APP_URL` + `CRON_SECRET` activent en plus #28-29 ; `DESTRUCTIVE=1` +
`THROWAWAY_*` préparent #38 (session navigateur requise pour le delete cookie-auth).

## Légende statuts

☐ = préparé, non exécuté — en attente de l'instance.
Aucun test de ce plan n'est encore exécuté : tout nécessite l'infrastructure réelle.
