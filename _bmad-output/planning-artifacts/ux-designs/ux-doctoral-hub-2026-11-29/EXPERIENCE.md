---
title: "EXPERIENCE — DOCTORAL HUB"
status: final
created: 2026-11-29
updated: 2026-11-29
---

# EXPERIENCE — DOCTORAL HUB

Comment DOCTORAL HUB fonctionne : surfaces, comportements, états, parcours. Sources : PRD final (`planning-artifacts/prds/prd-doctoral-hub-2026-11-29/`) — FR et UJ cités par ID. Identité visuelle : `DESIGN.md` (tokens référencés en `{chemin.token}`).

**Maquettes** : `mockups/index.html` — toutes les surfaces de l'IA ci-dessous sont représentées (incl. lecture mobile en tiroir). Spines > maquettes en cas de conflit.

## Foundation

- **Form-factor** : PWA responsive unique — desktop (sidebar), mobile (bottom nav + tiroir), icône d'accueil installée. Mêmes données, même session, un seul compte.
- **UI system** : shadcn/ui + Tailwind (PRD §11) — les tokens `DESIGN.md` étendent le thème shadcn ; ce document ne précise que le **delta comportemental** au-dessus des primitives shadcn (dialog, drawer, toast, command, tabs…).
- **Thème** : clair par défaut, bascule sombre persistée par utilisateur (`{colors.dark.*}`), respect de `prefers-color-scheme` à la première visite seulement.
- **Langue** : français V1, catalogue i18n — tout microcopy ci-dessous est la source FR de référence.

## Information Architecture

Shell applicatif (authentifié) :

```
Sidebar (desktop) / Bottom-nav (mobile)
├── Accueil            → Dashboard (FR-9..11)
├── Bibliothèque       → Liste + Recherche/Découverte (FR-12..17)
├── Lecture            → Dernier article en cours → Workspace (FR-18..22)
├── Notebook           → Notes + dossiers/tags/favoris (FR-23..29)
├── First Paper        → Parcours 15 étapes (FR-34..39)
├── Progression        → Analytics + jalons (FR-47..51)
└── Paramètres         → Profil · Objectifs · Notifications · Apparence · Compte
```

Surfaces hors shell : Landing publique · Inscription/Connexion · Vérification email · Onboarding profil (premier login) · Console Admin (rôle `admin` uniquement, route isolée `/admin`).

Fermeture IA : chaque besoin PRD a une surface — découverte→Bibliothèque, lecture→Lecture, notes→Notebook, écriture→First Paper, métriques→Progression, consentements→Paramètres. La fiche Article est une vue de Bibliothèque (pas un niveau de nav).

## Voice and Tone

Voix : **un assistant de recherche posé et précis** — vouvoiement, phrases courtes, vocabulaire scientifique exact. Jamais enthousiaste artificiel, jamais culpabilisant.

| Contexte | Microcopy FR de référence |
|---|---|
| Objectif atteint | « Objectif du jour atteint. Belle constance. » |
| Streak | « 15 jours de lecture d'affilée » (constat, pas fanfare) |
| Empty state bibliothèque | « Votre bibliothèque est vide. Lancez une recherche ou importez un PDF. » |
| Justification reco | « Recommandé car : mots-clés « Digital Twins » + gap « simulation contrefactuelle » noté le 18/11. » |
| Report | « Article reporté — il restera dans vos recommandations. » |
| Complétion | « Analyse enregistrée. Voici le prochain article pertinent. » |
| Quota dépassé | « Quota de stockage atteint (2 Go). Supprimez des fichiers pour continuer. » |
| Suppression compte | « Cette action est définitive. Toutes vos données de recherche seront effacées. » |
| Badge IA | « Suggestion IA — à vérifier et réécrire à votre main. » |
| Erreur générique | « Une erreur est survenue. Votre saisie est conservée, réessayez. » |

## Component Patterns (comportemental)

- **Recommandation du jour** (dashboard) : carte unique, CTA `accent` « Démarrer la lecture » ; repli « Reporter » secondaire. Si absente → empty state orienté action (FR-10).
- **Fiche d'analyse** : 10 champs autosauvegardés ; chaque question offre un état « non applicable » explicite (toggle N/A) ; barre de complétude (x/10 renseignées) ; bouton « Terminer l'analyse » désactivé tant que x<10 — la confirmation ouvre un récapitulatif avant validation (FR-21, FR-32).
- **Autosave visible** : indicateur « Enregistrement… / Enregistré à HH:MM » présent dans fiche, note et éditeur — jamais silencieux (NFR-4).
- **Workspace lecture** : header article (titre, auteurs, badge priorité, statut), viewer paginé, panneau fiche repliable ; position de page restaurée à l'ouverture (« Reprendre p. 7 »).
- **Surlignage** : sélection texte/calque → menu contextuel des 5 catégories `{hl-*}` ; en mobile, appui long puis choix de couleur.
- **Badge IA** : tout contenu proposé par l'IA arrive avec la pilule `{badge.ai}` et un bouton « Adopter » / « Ignorer » ; adopté = badge conservé en méta de l'élément (FR-37).
- **Étape FIRST PAPER** : accordéon explication → checklist tâches → zone livrable → bouton « Valider l'étape » bloqué jusqu'à complétude ; erreur de validation liste les éléments manquants (FR-35).
- **Consentement canal** : bascule par canal avec état horodaté (« Activé le 29/11 ») ; activation WhatsApp = étape téléphone + consentement dédié (FR-45, FR-46).
- **Compteurs analytics** : toujours accompagnés de leur définition au survol (« analysé = fiche complète + confirmation ») — la North Star ne doit jamais être ambiguë.

## State Patterns

- **Loading** : skeleton `{surface-muted}` à la forme du contenu ; jamais de spinner plein écran après la première navigation.
- **Empty** : trois familles — jamais-vu (onboarding de la feature + CTA), filtré-vide (« Aucun résultat pour ces filtres » + reset), erreur-vide (message + action de secours).
- **Erreur** : message `danger` discret, action de retry, saisie conservée ; erreurs API scientifiques → dégradation indiquée (« Semantic Scholar indisponible — résultats OpenAlex/Crossref ») (FR-12).
- **Hors-ligne** : bandeau fin « Hors ligne — modifications synchronisées au retour » ; PDF déjà chargés lisibles, autosave en file d'attente (NFR-4/5).
- **Quota** : jauge de stockage dans Paramètres ; à 90 % → avertissement `warning` ; à 100 % → blocage upload avec message (FR-15).
- **Non-redondance** : quand l'objectif du jour est atteint, les cartes de rappel prévues affichent « Aucun rappel prévu aujourd'hui — objectif atteint » (FR-44 rendu visible).

## Interaction Primitives

- Recherche globale `⌘K`/`Ctrl+K` : articles, notes, étapes — desktop prioritaire.
- Sauvegarde : autosave partout ; Ctrl+S force un flush (feedback identique).
- Swipe mobile : tiroir d'analyse = geste bord-droit → gauche ou bouton flottant ; fermeture bas.
- Sélection→surlignage : menu radial/contextuel 5 couleurs ≤ 300 ms.
- Undo : actions destructrices non finales (retirer article, supprimer note) → toast avec « Annuler » 8 s ; seules suppression de compte et validation d'étape passent par modale de confirmation.
- Zoom PDF : molette+Ctrl, pincement mobile, double-tap ajuste largeur.

## Accessibility Floor

- Contrastes : paires `hl-*` et badges vérifiées AA sur les deux thèmes ; priorité jamais portée par la couleur seule.
- Clavier : tout le workspace lecture navigable au clavier (pager ←/→, focus fiche `Tab`, raccourcis documentés `?`).
- Focus visible : ring `{gold-400}` 2px sur tout interactif.
- Screen readers : viewer PDF annonce « page X sur Y » ; fiche = groupe fieldset par question ; badge IA = `aria-label` explicite ; charts analytics = tableau de données alternative.
- Motion : animations ≤ 200 ms, respect `prefers-reduced-motion` (pulse skeleton et tiroir réduits).
- Cibles tactiles ≥ 44px, dont le bouton flottant du tiroir mobile.

## Key Flows

### KF-1 — Activation du compte pilote (UJ-1, FR-1..4)
Landing → Inscription (téléphone absent) → email de vérification → première connexion → onboarding profil pré-rempli (titre + 10 mots-clés, fuseau Africa/Casablanca proposé) → **climax : dashboard avec recommandation du jour justifiée** → objectifs 1j/7sem initialisés.

### KF-2 — Boucle quotidienne (UJ-2, FR-30..32)
Push 08:30 → dashboard, carte reco (priorité + justification) → « Démarrer » → workspace (lecture, surlignages) → fiche 10 questions (N/A possibles) → « Terminer l'analyse » + récapitulatif → **climax : streak +1, objectif atteint, résumé archivé** → suggestion article suivant → aucun rappel supplémentaire ce jour.

### KF-3 — Reprise mobile (UJ-3, FR-19..22)
Bottom nav « Lecture » → « Reprendre p. 7 » → PDF plein écran → bouton flottant or → tiroir analyse → capture attachée + surlignage vert → fermeture tiroir, autosave p. 11 → **climax : desktop reprend p. 11 sans action**.

### KF-4 — Progression FIRST PAPER (UJ-4, FR-34..36)
First Paper → étape courante explicite → livrable construit depuis fiches existantes → comparaison IA marquée `{badge.ai}` adoptée/ignorée → « Valider l'étape » → **climax : étape suivante débloquée, progression dashboard mise à jour** ; incomplète → liste des manques, rien n'est validé.

### KF-5 — Canaux de notification (UJ-5, FR-42..46)
Paramètres → Notifications → bascules par type/canal, horaires modifiables → (phase ultérieure) activer WhatsApp → saisie téléphone + consentement dédié → **climax : préférences visibles, « aucun rappel si objectif atteint » affiché**.

## Responsive & Platform

- **≥1024px** : sidebar + layouts 2 colonnes ; workspace split 55/45 ; modalités pleine page.
- **768–1023px** : sidebar compacte icônes ; split lecture 50/50 conservé ; density réduite.
- **<768px** : bottom nav ; fiche = tiroir sur PDF ; tables → cartes empilées ; wizard étapes en liste verticale.
- Breakpoints cohérents Tailwind (`md`/`lg`) ; le tiroir mobile est `xl` radius supérieur `{rounded.xl}`.
- PWA : install prompt discret après 2e session active ; jamais au premier chargement.

## Notification UX (section spécifique)

- Premier contact push : permission demandée **en contexte** (après activation de la première recommandation), jamais en popup d'entrée.
- Centre de préférences : matrice type×canal, horaires par type, fuseau affiché (« Rappels sur Africa/Casablanca »).
- Historique local des rappels du jour visible dans Paramètres — transparence sur la non-redondance.

## Suggestion IA (règle transversale)

Tout contenu généré par le provider IA : pilule `{badge.ai}` obligatoire, provenance affichée (« d'après vos fiches sur X, Y »), adoptable/ignorable individuellement, jamais présenté comme fait — aligne UX sur FR-37/FR-38.
