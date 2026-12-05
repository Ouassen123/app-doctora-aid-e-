# DOCTORAL HUB — Mise en route (10 minutes, sans Docker)

Trois étapes : une base Supabase gratuite en ligne, `.env.local`, `pnpm dev`.
Le détail complet est dans `docs/staging-supabase-setup.md`.

## 1. Créer la base (gratuit, ~3 min)

1. https://supabase.com → **Sign in** → **New project**
2. Name : `doctoral-hub` · mot de passe base : générer et noter
   · Region : **West EU** ou **Frankfurt**
3. **Create new project** → attendre ~2 min

## 2. Créer les tables (une fois)

Dans le projet : **SQL Editor** → **New query**

Copier-coller le contenu de chaque fichier `supabase/migrations/0001*.sql`
jusqu'à `0018*.sql`, **dans l'ordre**, et cliquer **Run** à chaque fois.

Vérifier : **Table Editor** affiche les 26 tables.

## 3. Lancer l'app

**Project Settings → API**, copier les 3 valeurs dans `.env.local`
(à la racine du projet, jamais commité) :

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co   # Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...                 # anon public
SUPABASE_SERVICE_ROLE_KEY=eyJ...                     # service_role (secret)
```

Puis :

```bash
pnpm dev          # http://localhost:3000
```

### Sur le téléphone (même Wi-Fi)

1. `pnpm dev --hostname 0.0.0.0`
2. Sur le téléphone : `http://<IP-du-PC>:3000`
   (l'IP s'obtient avec `ipconfig` → IPv4)
3. Chrome/Safari → « Ajouter à l'écran d'accueil » = version PWA installable.

## Compte de démo

`Authentication → Users → Add user` dans Supabase, cocher
**Auto Confirm User**, puis se connecter sur `/connexion`.

## Déploiement public (Render, quand prêt)

1. https://render.com → **New → Web Service** → connecter le repo GitHub
   (le fichier `render.yaml` configure tout automatiquement).
2. Dans le dashboard Render → **Environment** : remplir les 4 variables
   marquées `sync: false` (URL + anon key + service key + site URL Render).
3. Deploy → URL publique `https://doctoral-hub.onrender.com`.
4. Le plan gratuit endort le service après ~15 min d'inactivité
   (premier chargement ~30 s) — normal en staging.

> Les secrets ne se mettent jamais dans le chat ni dans Git :
> `.env.local` en local, le dashboard Render en ligne.
