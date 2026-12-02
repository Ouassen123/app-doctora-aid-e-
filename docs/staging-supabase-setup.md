# Guide — Créer l'instance Supabase de staging (10 min)

## 1. Créer le projet

1. https://supabase.com → **Sign in** → **New project**.
2. Organization : la vôtre (ou créer "doctoral-hub").
3. Name : `doctoral-hub-staging` · Database password : **générer et noter**
   (non commitée) · Region : **Europe (Frankfurt) eu-central-1** ou
   **West EU (Ireland) eu-west-1** — le pilote vise l'UE.
4. **Create new project** — attendre ~2 min.

## 2. Récupérer les clés

`Project Settings` → `API` :
- `SUPABASE_URL` = **Project URL** (`https://xxxx.supabase.co`)
- `SUPABASE_ANON_KEY` = **anon public** key
- `SUPABASE_SERVICE_ROLE_KEY` = **service_role** (secret — serveur uniquement,
  jamais dans le code client ni dans Git)

## 3. Appliquer les migrations

Option A (recommandée) — CLI :

```bash
npx supabase link --project-ref <ref-du-projet>
npx supabase db push          # applique 0001→0018 dans l'ordre
```

Option B — SQL Editor : coller chaque fichier `supabase/migrations/000*.sql`
dans l'ordre numérique et **Run**.

Vérifier : `Table Editor` → 26 tables présentes ; `Authentication → Policies`
→ policies visibles sur chaque table.

## 4. Vérifier le bucket privé

`Storage` → bucket `user-files` → **Private** doit être affiché
(la migration 0006 le force ; contrôle visuel obligatoire).

## 5. Créer les utilisateurs de test

`Authentication → Users → Add user` ×2 :
- `pilote.a@test.dev` / mot de passe de test
- `pilote.b@test.dev` / mot de passe de test
Cocher **Auto Confirm User** (évite l'email de confirmation).

## 6. Provisionner l'admin

Après inscription du compte fondateur via l'app, dans `SQL Editor` :

```sql
update auth.users
set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}'::jsonb
where email = '<email-fondateur>';
```

Vérifier : `select public.is_admin()` exécuté en étant connecté → `true`.

## 7. Variables d'environnement locales (.env.local — non commité)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # serveur uniquement
CRON_SECRET=<longue-chaîne-aléatoire>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Vérifier : `node scripts/check-env.mjs` → aucun MISSING.

## 8. Activer pg_cron (notifications)

`Database → Extensions` → activer `pg_cron` + `pg_net`, puis dans SQL Editor :

```sql
select cron.schedule('dispatch-notifications', '*/15 * * * *',
  $$select net.http_post(
    url := 'https://<app-staging>/api/notifications/dispatch',
    headers := jsonb_build_object('authorization', 'Bearer <CRON_SECRET>'))$$);
```

## 9. Lancer les tests live

```bash
SUPABASE_URL=... SUPABASE_ANON_KEY=... \
USER_A_EMAIL=pilote.a@test.dev USER_A_PASSWORD=... \
USER_B_EMAIL=pilote.b@test.dev USER_B_PASSWORD=... \
APP_URL=https://<staging>.vercel.app CRON_SECRET=... \
node scripts/live-checks.mjs
```

Sortie `0` = tous les contrôles automatisés PASS.
