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

## Story 2.4 — Ajout manuel et import PDF

### Quota : double niveau, cohérence à vérifier en live
Le quota est appliqué **deux fois** : contrôle applicatif avant écriture
(somme des `metadata.size` listés via Storage API) puis trigger
`BEFORE INSERT` sur `storage.objects` avec verrou consultatif par
utilisateur (`pg_advisory_xact_lock`). Le niveau base est le seul à
sérialiser réellement les uploads concurrents — son exécution live
(compétition réelle, message `storage_quota_exceeded`) reste à valider
sur instance, comme les policies `storage.objects` du bucket `user-files`.

### `metadata.size` supposé fiable
Le trigger et `usedBytes` lisent `storage.objects.metadata->>'size'`,
renseigné par Supabase Storage à l'upload. Si un chemin d'écriture
contournait le pipeline Storage standard (insert SQL direct), la taille
pourrait être nulle — uploads systématiquement via `storage.from().upload()`.

### PDF joint à un article déjà enregistré
Si le PDF importé correspond à un article existant (même DOI, ou même
fichier déjà importé), le service répond `already_saved` et **supprime le
fichier envoyé** plutôt que de l'attacher à l'article existant. Attacher
un PDF à une entrée existante serait une évolution séparée (mise à jour
de `file_path`), hors périmètre 2.4.

### Suppression d'article : orphelin possible
`DELETE /api/library/articles/[id]/file` supprime l'objet puis vide
`file_path`. Si `clearFilePath` échoue après `remove`, la ligne garde un
`file_path` pointant un objet inexistant (lecture signée → 404). Pas de
suppression d'article entier dans cette story : supprimer une ligne dont
`file_path` est renseigné laisserait un objet orphelin — un futur endpoint
de suppression d'article devra supprimer l'objet d'abord (purge compte
couvre déjà `user_{uid}/` récursivement).

### Stratégie orphelins (migration 0006)
Les échecs de compensation/suppression sont journalisés dans
`storage_cleanup_log` (INSERT propriétaire, lecture service-role). La
route `POST /api/library/files/cleanup` purge les objets du seul préfixe
`user_{uid}/` de l'appelant non référencés par `file_path` — un objet au
format non applicatif ou d'un autre utilisateur n'est jamais touché.
Le déclenchement reste manuel/utilisateur ; une purge planifiée
(pg_cron) serait l'évolution naturelle.

### RLS storage à vérifier en live
Les 4 policies `storage.objects` (préfixe `user_{uid}/`) et le trigger
quota sont relus statiquement ; aucun projet Supabase n'existe encore.
Vérifier avec deux comptes : lecture/suppression croisées refusées,
dépassement de quota réel, URL signée expirant bien.

## Dette de purge compte
`POST /api/account/delete` purge `thesis_keywords`, `doctoral_profiles`,
`scientific_articles` (+ `article_authors` par cascade) et le storage
`user_{uid}/`. **Chaque nouvelle table utilisateur devra y être ajoutée**
ou couverte par cascade `auth.users`.

## Epic 6-8 — réserves live requises
- Migrations 0015-0018 (papers/sections/references, notifications, analytics, admin rpc) : RLS + security definer à vérifier sur instance Supabase réelle (tests croisés A/B obligatoires).
- pg_cron : job `dispatch-notifications` à activer manuellement (voir 0016) + CRON_SECRET en env Vercel.
- Transports réels : web-push (lib + clés VAPID) et email (SMTP/Resend) non branchés — adaptateurs prêts derrière l'interface, renvoient not_configured.
- WhatsApp : activatable=false tant que Meta non validé (FR-46).
- Export PDF analytics : différé V1 ultérieure (FR-51 — CSV livré).
- E2E Playwright + audit AA + déploiement prod Vercel/Supabase UE (8.5) : à exécuter sur l'instance réelle — hors portée des tests unitaires vitest.
