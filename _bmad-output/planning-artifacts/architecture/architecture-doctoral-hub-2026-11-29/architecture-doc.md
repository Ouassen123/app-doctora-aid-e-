# Architecture de DOCTORAL HUB — Document lisible

*Version 1 — 2026-11-29 · document compagnon du spine technique (`ARCHITECTURE-SPINE.md`)*

## Pourquoi cette architecture

DOCTORAL HUB est une PWA SaaS : un seul déploiement web, plusieurs doctorants, des données de recherche strictement privées, et des rappels qui doivent fonctionner même quand personne n'ouvre l'application. Deux forces tirent en sens opposé : l'**interactivité** (autosave permanent, lecture fluide) et le **planifié** (rappels à heure fixe par fuseau). L'architecture tranche net :

- **Next.js (Vercel)** détient tout ce qui répond à une action utilisateur.
- **Supabase Cloud (UE)** détient les données, l'authentification, les fichiers privés et tout ce qui tourne sur une horloge.

C'est le *paradigme* du projet : **monolithe produit adossé à un BaaS**, deux runtimes, une frontière stricte. On ne mélange jamais les deux.

## Vue d'ensemble

```mermaid
flowchart LR
    subgraph PWA["PWA — téléphone & ordinateur"]
        CLIENT["React + RSC<br/>supabase-js (JWT)"]
    end
    subgraph VERCEL["Next.js sur Vercel"]
        PAGES["Pages / Server Actions"]
        ROUTES["Route handlers<br/>service-role"]
    end
    subgraph SUPA["Supabase Cloud — région UE"]
        DB[("Postgres + RLS")]
        FILES[("Storage privé")]
        EDGE["Edge Functions"]
        CRON["pg_cron"]
        AUTH["Supabase Auth"]
    end
    EXT["OpenAlex · Crossref · Semantic Scholar · IA · e-mail"]

    CLIENT -->|"lectures + autosave (RLS)"| DB
    CLIENT -->|"fichiers (policies)"| FILES
    ROUTES -->|"ops privilégiées"| DB
    ROUTES --> EXT
    CRON -->|"rappels dus"| EDGE --> DB
```

## Les grandes décisions (D1–D7)

| # | Décision | Ce que ça change au quotidien |
|---|---|---|
| D1 | Logique **hybride** : Next.js pour l'interactif, Edge Functions + pg_cron pour le planifié | Les rappels de 08:30 partent même si l'app n'est jamais ouverte. |
| D2 | **Lignes d'articles par utilisateur** — dédup sur `(user_id, doi)` | Chaque doctorant a sa bibliothèque ; aucun partage de données entre comptes. |
| D3 | Recommandation **à la demande + épinglée** | La reco du matin et celle du dashboard sont le même article, justifié de la même façon, sans job de génération. |
| D4 | Rappels via **pg_cron + Edge Functions** | Le réveil vit dans la base, indépendant de Vercel et du téléphone. |
| D5 | Écriture **mixte** : autosave direct sous RLS, opérations sensibles côté serveur | La fiche s'enregistre sans friction ; la complétion, le quota et la validation d'étape restent inviolables. |
| D6 | Front hébergé sur **Vercel** | HTTPS + PWA immédiats, sous-domaine provisoire en attendant le domaine final. |
| D7 | Fichiers privés via **RLS sur storage.objects** + trigger quota | Uploads simples côté client ; les 2 Go sont appliqués *en base*, incontournables. |

## Les deux canaux d'écriture

C'est la règle la plus importante du code à venir (AD-3) :

```text
Navigateur ──supabase-js (RLS)──▶ Postgres     ← fiches, notes, position, surlignages
Navigateur ──route handler──▶ Postgres          ← insertion article, complétion, upload
                                                 validation d'étape, suppression, admin
```

- **Canal libre** : tout ce que l'utilisateur tape est écrit directement, sécurisé par `auth.uid() = user_id`.
- **Canal privilégié** : tout ce qui a une conséquence atomique ou comptable passe par une route serveur en clé service-role — jamais exposée au client.

L'insertion d'un article est dans le canal privilégié : c'est là que vit la déduplication DOI → ID source → titre+année.

## Cycle de vie clés

### La recommandation quotidienne

```text
Ouverture dashboard ──┐
                      ├─▶ daily_recommendation existe aujourd'hui ?
Push 08:30 ──▶ ensure ┘        ├─ oui → servir la ligne
                               └─ non → moteur v1 (pur, déterministe)
                                        → matérialiser → servir
```

Un seul moteur de scoring (`server/recommender/v1.ts`) — fonction pure testable sans base. La notification consomme la même ligne que l'écran.

### Les rappels

```text
pg_cron (15 min) ─▶ reminders dus (fuseau du profil)
                 ─▶ objectif du jour atteint ? ── oui ─▶ skipped_reason, rien envoyé
                                   │ non
                                   ▼
                        adaptateurs NotificationChannel
                        webpush · email · (whatsapp — V1 ultérieure)
```

Consentement horodaté obligatoire par canal ; le téléphone n'est demandé qu'à l'activation WhatsApp.

### « Analysé » — la transition qui ne triche jamais

Le North Star (articles *réellement analysés*) est protégé côté serveur : `analyzed_at` ne peut être écrit que par la route de complétion, qui exige les 10 questions renseignées **ou** marquées N/A **et** une confirmation explicite. Ouvrir un PDF, atteindre 100 % de lecture — rien de tout cela ne peut déclencher la transition.

## Structure du code

```text
app/            pages RSC + route handlers minces
server/         sources/, recommender/, ai/, files/  ← toute la logique privilégiée
shared/types.ts contrats communs app ↔ edge functions
supabase/
  migrations/   schéma + policies RLS + trigger quota (même migration)
  functions/    dispatch-reminders, _shared/
tests/          vitest + playwright + tests RLS
```

## Sécurité en une phrase

L'identité sort du JWT, l'autorisation vit dans les policies RLS, la clé service-role ne quitte jamais le serveur, l'admin ne voit que des agrégats (vues `security definer`), et les fichiers ne sont accessibles que sous `user_{uid}/` avec quota en trigger.

## Ce qui est différé consciemment

Realtime multi-appareils, analytics matérialisés, WhatsApp, provider LLM concret, domaine public, montée en charge au-delà du plan gratuit — chacun a une porte prévue dans les ADs pour être ajouté sans refondre.

## Invariants à ne jamais casser

1. `auth.uid()` est la seule source d'identité ; un `user_id` client n'autorise rien.
2. Deux runtimes, une frontière : planifié chez Supabase, interactif chez Next.
3. Une seule clé service-role, côté serveur uniquement.
4. Toute métadonnée scientifique porte sa provenance — rien n'est synthétisé.
5. « Analysé » est une action humaine, jamais un effet de bord.
6. Les PDF ne sont jamais modifiés — surlignages et annotations sont des données.
