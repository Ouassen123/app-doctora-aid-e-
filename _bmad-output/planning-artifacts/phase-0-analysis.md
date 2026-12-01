# DOCTORAL HUB — PHASE 0 : Analyse du dépôt et proposition d'implémentation

**Date** : 2026-11-29
**Statut** : Terminé — en attente de validation des décisions techniques

---

## 1. État du dépôt

| Élément | Constat |
|---|---|
| Code source | Aucun — projet greenfield |
| Git | Non initialisé |
| Contenu | `_bmad/`, `_bmad-output/`, `.agents/skills/` uniquement |
| Documentation projet (`docs/`) | Inexistante |
| Artefacts de planification | Aucun (aucun PRD, brief, spec, architecture) |

## 2. Installation BMAD détectée

- **Version BMAD** : 6.12.4 (core + bmm)
- **Modules installés** :
  - `bmm` (BMad Method) v6.12.4 — workflow principal plan → ship
  - `bmb` (BMad Builder) v2.2.2
  - `cis` (Creative Intelligence Suite) v0.3.2
  - `tea` (Test Architecture Enterprise) v1.27.2
  - `bmad-loop` v0.13.2
- **Configuration** (`_bmad/config.toml` + `config.user.toml`) :
  - `user_name` : rida — `communication_language` : francais
  - `document_output_language` : francais
  - `planning_artifacts` : `_bmad-output/planning-artifacts`
  - `implementation_artifacts` : `_bmad-output/implementation-artifacts`
  - `test_artifacts` : `_bmad-output/test-artifacts`
  - `project_knowledge` : `docs/`
  - `user_skill_level` : intermediate

## 3. Outils disponibles sur la machine

| Outil | Version |
|---|---|
| Node.js | v26.3.0 |
| npm | 11.5.2 |
| Python | 3.13.2 |
| Docker | 29.2.1 |
| Plateforme | Windows |

## 4. Contraintes et implications techniques identifiées

1. **PWA multi-appareils + base synchronisée unique** → le backend doit être joignable depuis l'extérieur (téléphone). Une solution purement locale ne suffit pas : il faut prévoir un hébergement (VPS/Docker, serverless ou managé).
2. **APIs scientifiques réelles** (OpenAlex, Crossref, Semantic Scholar) → appels côté serveur avec cache et gestion de rate-limiting ; jamais de métadonnées inventées.
3. **Lecture PDF** → viewer `pdf.js` (react-pdf), position de lecture persistée côté serveur pour synchronisation multi-appareils.
4. **Web Push** → nécessite HTTPS + clés VAPID + service worker.
5. **WhatsApp Business Cloud API** → compte Meta Business, numéro dédié, templates approuvés, gestion du consentement. Dépendance externe longue à obtenir → planifiée en Phase 8, interface d'envoi abstraite dès le départ.
6. **i18n** : français par défaut, architecture prête pour l'anglais → catalogue de messages dès la Phase 2.
7. **Assistant IA (First Paper)** → nécessite un fournisseur LLM ; règle stricte : jamais de références, DOI ou résultats inventés ; distinguer les entrées utilisateur des suggestions IA.
8. **Fichiers privés** (PDF, captures) → stockage hors webroot, servi via endpoints authentifiés.

## 5. Stack validée par l'utilisateur

**Next.js (App Router) + Supabase Cloud** — décision du 2026-11-29.

| Couche | Choix validé | Justification |
|---|---|---|
| Framework | Next.js 15+, React, TypeScript strict | SSR + API routes, PWA, déploiement simple |
| Backend/DB | Supabase Cloud (Postgres managé, Auth, Storage, RLS) | Synchro multi-appareils immédiate, fichiers privés, isolation par RLS |
| Auth | Supabase Auth (email + mot de passe hashé) | Natif à la stack choisie |
| UI | Tailwind CSS + shadcn/ui + lucide | Design premium navy/or, composants accessibles |
| i18n | next-intl | FR par défaut, EN-ready |
| PDF | react-pdf (pdf.js) | Viewer + reprise de page |
| Éditeur | TipTap (ProseMirror) | Notebook type Notion |
| Graphiques | Recharts | Analytics doctorales |
| PWA | Serwist (service worker) | Installable, notifications push |
| Push | web-push (VAPID) | Canal mobile natif |
| Email | Resend/Nodemailer | Rappels email |
| WhatsApp | Meta Cloud API (Phase 8) | Interface `NotificationChannel` abstraite |
| IA | **Interface provider abstraite** (validé) | Anthropic/OpenAI interchangeable, aucune dépendance immédiate |
| Tests | Vitest + Playwright + Testing Library | Aligné avec le module TEA installé |
| Qualité | Zod (validation), pino (logs), ESLint | Sécurité et fiabilité |

## 6. Correspondance Phases utilisateur ↔ workflow BMAD v6

| Phase utilisateur | Skill(s) BMAD |
|---|---|
| Phase 0 — Inspection | ✅ Ce document |
| Phase 1 — PRD, stories, architecture, UX | `bmad-product-brief` → `bmad-prd` → `bmad-ux` → `bmad-architecture` → `bmad-create-epics-and-stories` → `bmad-sprint-planning` |
| Phases 2–8 — Implémentation | `bmad-build` (par story) → `bmad-code-review` → `bmad-retrospective` (fin d'epic) |
| Phase 9 — Tests, sécurité, déploiement | `bmad-qa-generate-e2e-tests`, skills `bmad-testarch-*` (TEA) |

Les phases de dev seront découpées en epics/stories issues du PRD, implémentées story par story — cohérent avec l'interdiction de tout développer d'un coup.

## 7. Décisions verrouillées (2026-11-29)

- [x] Stack : **Next.js + Supabase**
- [x] Hébergement : **Supabase Cloud** (Postgres, Auth, Storage, RLS)
- [x] IA : **interface provider abstraite** — branchement différé, aucun coût immédiat
- [x] Planification : **parcours complet** — product-brief → PRD → UX → architecture → epics/stories → sprint-planning
- [ ] Initialisation Git (recommandée au démarrage Phase 2)
- [ ] Projet Supabase Cloud à créer par l'utilisateur (compte + clés) — requis en Phase 2
