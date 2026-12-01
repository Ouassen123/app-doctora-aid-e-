# Epic 1 Context: Compte & profil doctoral

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Poser le socle fonctionnel et technique de DOCTORAL HUB : un projet Next.js App Router en TypeScript, branché à Supabase Cloud en région UE, prêt pour une expérience PWA installable, localisée en français, et structuré pour accueillir les stories d’authentification et de profil doctoral qui suivent. Cette épique doit livrer la coquille applicative, les fondations i18n, les bases de thème clair/sombre, les composants transverses et les conventions de structure nécessaires pour que le reste du produit puisse être implémenté sans réarchitecture.

## Stories

- Story 1.1: Initialisation du projet & socle applicatif
- Story 1.2: Inscription et vérification d'email
- Story 1.3: Connexion, session et réinitialisation du mot de passe
- Story 1.4: Profil doctoral et onboarding
- Story 1.5: Suppression de compte et rôle admin

## Requirements & Constraints

- Le socle doit être multi-utilisateur dès la V1, avec une séparation stricte des données par utilisateur via Supabase RLS.
- L’application est d’abord en français, mais la structure doit rester prête pour l’anglais sans refonte.
- Le téléphone ne doit pas être requis à l’inscription ; il sera collecté plus tard seulement si un canal de notification le demande.
- L’expérience doit être installable en PWA sur desktop et mobile, tout en restant utilisable comme application web standard.
- Le profil doctoral du pilote doit pouvoir être pré-rempli et édité ensuite, avec fuseau horaire configurable.
- Aucun texte métier ne doit être figé en dur dans les composants ; les chaînes de base doivent passer par i18n.
- Aucun secret ou clé sensible ne doit finir dans le bundle client.
- Le socle doit inclure les primitives UI transverses attendues par les autres stories : état vide, badge IA, autosave visible, navigation de base, shell responsive.

## Technical Decisions

- Monolithe produit adossé à Supabase : Next.js gère le rendu interactif, Supabase gère auth, données, stockage et tâches asynchrones.
- App Router + TypeScript comme base de l’application.
- Front hébergé sur Vercel.
- Supabase Cloud en région UE pour les données et l’authentification.
- i18n avec `next-intl`, français par défaut.
- PWA avec Serwist, manifest et service worker intégrés au projet.
- Structure attendue : `app/` pour les pages et routes, `server/` pour les adaptateurs et fonctions métier côté serveur, `shared/types.ts` comme contrat partagé, `supabase/` pour migrations et fonctions, `messages/` pour les catalogues de langue.
- Conventions de design déjà verrouillées : thème clair par défaut, thème sombre supporté, accent or rare, navigation calmée, shell responsive avec sidebar desktop et navigation mobile.
- Les futures écritures privilégiées doivent déjà pouvoir s’appuyer sur RLS et sur des helpers serveur séparés du client.

## UX & Interaction Patterns

- Landing publique en français, simple et premium, sans surcharge visuelle.
- Shell authentifié responsive avec destinations stables pour les futurs modules du produit.
- Bascule claire/sombre visible dès le socle.
- Composants partagés à prévoir dès maintenant : EmptyState, BadgeIA, indicateur d’autosave, navigation de base, états de chargement et d’erreur cohérents.
- La PWA doit être installable sans gêner la navigation normale.
- Les microcopy et labels initiaux doivent refléter une posture scientifique calme, sobre et précise.

## Cross-Story Dependencies

- La story 1.2 dépend du socle de cette story pour l’auth, l’i18n, la configuration Supabase et la coquille visuelle.
- La story 1.4 dépend des composants de shell, de profil et des conventions de thème établis ici.
- Les stories d’épics suivantes réutiliseront la structure `app/`, `server/`, `shared/` et les conventions RLS, PWA et i18n définies par ce socle.
