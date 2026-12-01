---
title: "DESIGN — DOCTORAL HUB"
status: final
created: 2026-11-29
updated: 2026-11-29
colors:
  light:
    navy-950: "#060D1F"
    navy-900: "#0A1A33"
    navy-800: "#0E2143"
    navy-700: "#12264A"
    navy-600: "#1A3560"
    navy-100: "#E8EDF6"
    navy-50: "#F3F6FB"
    gold-600: "#A8861C"
    gold-500: "#C9A227"
    gold-400: "#D9B545"
    gold-100: "#F7EED3"
    surface-bg: "#F6F7F9"
    surface-card: "#FFFFFF"
    surface-muted: "#EDF0F4"
    ink-900: "#101828"
    ink-600: "#475467"
    ink-400: "#98A2B3"
    border: "#E4E7EC"
    hl-rouge-bg: "#FDE8E8"
    hl-rouge-fg: "#B42318"
    hl-vert-bg: "#E6F4EC"
    hl-vert-fg: "#1E7F4F"
    hl-jaune-bg: "#FBF3DB"
    hl-jaune-fg: "#92670A"
    hl-bleu-bg: "#E3EBFB"
    hl-bleu-fg: "#1D4ED8"
    hl-violet-bg: "#F1E7FA"
    hl-violet-fg: "#6B21A8"
    success: "#1E7F4F"
    warning: "#B7791F"
    danger: "#C0392B"
    info: "#2563EB"
  dark:
    navy-950: "#050A18"
    navy-900: "#0A1428"
    navy-800: "#0E1C38"
    navy-700: "#15264A"
    navy-600: "#1E3563"
    navy-100: "#2A3F6B"
    navy-50: "#1C2D52"
    gold-600: "#A8861C"
    gold-500: "#D9B545"
    gold-400: "#E3C464"
    gold-100: "#4A3D14"
    surface-bg: "#0A1428"
    surface-card: "#101F3D"
    surface-muted: "#16294E"
    ink-900: "#E7ECF5"
    ink-600: "#A9B7D0"
    ink-400: "#66779B"
    border: "#22355C"
    hl-rouge-bg: "#3A1518"
    hl-rouge-fg: "#F09595"
    hl-vert-bg: "#12291D"
    hl-vert-fg: "#6FD6A4"
    hl-jaune-bg: "#3A2F0E"
    hl-jaune-fg: "#EACF7B"
    hl-bleu-bg: "#10234E"
    hl-bleu-fg: "#93B4F8"
    hl-violet-bg: "#2A1745"
    hl-violet-fg: "#C9A7F0"
    success: "#6FD6A4"
    warning: "#EACF7B"
    danger: "#F09595"
    info: "#93B4F8"
typography:
  display:
    family: "Spectral"
    fallback: "Georgia, serif"
    usage: "titres, marque, chiffres héros, citations"
  body:
    family: "Inter"
    fallback: "system-ui, sans-serif"
    usage: "corps de texte, UI, formulaires"
  mono:
    family: "JetBrains Mono"
    fallback: "ui-monospace, monospace"
    usage: "DOI, métadonnées, code"
  scale:
    display: "34px/1.2 -0.01em 600"
    h1: "28px/1.25 600"
    h2: "22px/1.3 600"
    h3: "18px/1.35 600"
    body: "15px/1.6 400"
    small: "13px/1.5 400"
    caption: "12px/1.4 500"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  pill: "999px"
spacing:
  base: "4px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "48px"
  4xl: "64px"
components:
  button:
    primary: "navy-700 fond / blanc texte / md radius / hover navy-600"
    accent: "gold-500 fond / navy-950 texte / usage réservé CTA principal écran"
    secondary: "border + ink-600 / hover surface-muted"
    ghost: "transparent / hover surface-muted"
    danger: "danger fond / blanc"
  card:
    default: "surface-card / border / lg radius / ombre 1"
    elevated: "surface-card / xl radius / ombre 2"
  input:
    default: "surface-card / border / md radius / focus ring gold-400 2px"
  badge:
    ai: "gold-100 fond / gold-600 texte / pilule — « Suggestion IA »"
    essentiel: "navy-900 fond / gold-400 texte"
    hautement-pertinent: "navy-600 fond / blanc"
    complementaire: "navy-100 fond / navy-700"
    recherche-avancee: "surface-muted fond / ink-600"
  stat-tile: "surface-card / border / lg radius / chiffre display serif navy-700"
---

# DESIGN — DOCTORAL HUB

Identité visuelle d'une plateforme de recherche doctorale premium. Sources : Product Brief + PRD (`planning-artifacts/prds/prd-doctoral-hub-2026-11-29/`). Ce document gouverne *comment ça se voit* ; `EXPERIENCE.md` gouverne *comment ça marche* — les deux font foi sur tout mock.

**Maquettes** : `mockups/index.html` (toutes les surfaces V1, thème clair défaut + `data-theme="dark"`). Spines > maquettes en cas de conflit.

## Brand & Style

DOCTORAL HUB est un **cabinet de travail académique** : sérieux, calme, précis. Pas un dashboard SaaS bruyant, pas un réseau social.

- **Personnalité visuelle** : bibliothèque universitaire modernisée — bleu nuit institutionnel, or discret (reliure), beaucoup d'espace blanc, typographie éditoriale.
- **Principes** : (1) la lecture est sacrée — rien ne dispute l'attention avec le contenu ; (2) chaque écran respire — la densité est un échec de design ; (3) l'or est rare — accent de valeur, jamais décoratif de fond.
- **Références d'esprit** : Notion (calme éditorial), ZoteroBib/JSTOR (sérieux bibliographique), Linear (netteté des surfaces).
- **Anti-références** : dashboards marketing saturés de widgets, gamification criarde, gradients violets « startup IA », emoji dans l'UI.

## Colors

Double thème avec bascule — **clair par défaut** (lecture longue durée), sombre optionnel. Tokens : frontmatter `colors.light` / `colors.dark`.

- **Navy** (`navy-*`) : couleur de marque. En clair : navigation latérale `navy-900`, CTA primaires `navy-700`, textes forts. En sombre : devient la matière des surfaces.
- **Or** (`gold-*`) : accent d'exception — CTA principal unique par écran, badge « Suggestion IA », éléments de streak/milestones, focus rings. Jamais en grand fond.
- **Surfaces** : `surface-bg` (page), `surface-card` (contenu), `surface-muted` (zones tertiaires).
- **Encre** : `ink-900` primaire, `ink-600` secondaire, `ink-400` désactivé/métadonnées.
- **Surlignage sémantique** (PRD FR-25) : 5 paires fond/texte `hl-{rouge,vert,jaune,bleu,violet}-bg/fg` — identiques en fonction sur les deux thèmes (teintes adaptées pour conserver le contraste AA).
- **Sémantique système** : `success`, `warning`, `danger`, `info` — réservés aux états système, jamais au surlignage de contenu.

## Typography

- **`display` = Spectral** (serif) : titres d'écran, nom de marque, chiffres héros (streak, compteurs), citations d'articles. Voix académique.
- **`body` = Inter** : toute l'UI, formulaires, contenu de notes et de fiches.
- **`mono` = JetBrains Mono** : DOI, identifiants, métadonnées techniques, extraits de code.
- Hiérarchie : `display` 34px héros → `h1` 28 → `h2` 22 → `h3` 18 → `body` 15 → `small` 13 → `caption` 12. Interlignes généreux en corps (1.6) pour le confort de lecture.
- Les titres de section dans une fiche d'analyse ou une note utilisent `display`/h3 — signal éditorial, pas chromé.

## Layout & Spacing

- Grille 4px : `xs` 4 → `4xl` 64. Marges de page `xl` (mobile) / `2xl`–`3xl` (desktop).
- Largeur de contenu max : 1280px ; colonnes de lecture (fiche, note, étape) max 720px — jamais de texte en pleine largeur.
- **Shell desktop** : sidebar navy-900 fixe 240px (marque + nav + profil) + zone de contenu ; top bar fine (recherche globale, bascule thème, notifications, avatar).
- **Shell mobile** : header compact + bottom navigation (5 destinations max : Accueil, Bibliothèque, Lecture, Notebook, Progression).
- **Workspace lecture desktop** : split 55% PDF / 45% fiche, séparateur déplaçable 40–60%.
- **Workspace lecture mobile** : PDF plein écran + tiroir d'analyse coulissant (bouton flottant or).

## Elevation & Depth

Ombres discrètes, académiques — jamais dramatiques :

- **Niveau 0** : plat (zones de contenu de fond).
- **Niveau 1** : `0 1px 2px rgb(16 24 40 / 0.06)` — cartes par défaut.
- **Niveau 2** : `0 4px 12px rgb(16 24 40 / 0.08)` — cartes élevées, tiroir mobile, menus.
- **Niveau 3** : `0 8px 24px rgb(16 24 40 / 0.12)` — modales uniquement.
- En sombre : les ombres sont remplacées par `border` navy-600 + léger éclaircissement de surface.

## Shapes

- `sm` 6px : petites puces, badges.
- `md` 10px : boutons, inputs, petites cartes.
- `lg` 14px : cartes de contenu, tuiles de stats.
- `xl` 20px : panneaux élevés, tiroir mobile (coins supérieurs).
- `pill` : badges de priorité, toggles, chips de mots-clés, indicateurs de progression circulaires.
- Géométrie calme : pas de formes diagonales, pas de blobs, rayons constants — la discipline visuelle est la marque.

## Components

Tokens détaillés dans le frontmatter `components`. Règles directrices :

- **Boutons** : un seul `accent` (or) par écran — il désigne l'action du jour (« Démarrer la lecture », « Valider l'étape »). Primaires navy pour les actions structurelles.
- **Badges de priorité** : vocabulaire PRD — `essentiel` (navy+or), `hautement-pertinent`, `complementaire`, `recherche-avancee`. Toujours texte + couleur (jamais couleur seule — AA).
- **Badge « Suggestion IA »** : pilule or clair obligatoire sur tout contenu généré — rétractable individuellement, distingué en thème sombre aussi.
- **Stat-tiles** : chiffre en `display` serif — le streak mérite la typographie héros.
- **Surlignages** : surligneur texte + chips de catégorie dans les notes ; en lecture PDF, calque au-dessus du canvas avec `hl-*-bg` translucide.
- **États** : skeletons en `surface-muted` animé (pulse doux), empty states illustrés typographiquement (serif + caption), jamais d'emoji.

## Do's and Don'ts

**Do**
- Garder une respiration d'au moins `xl` autour du contenu de lecture.
- Utiliser l'or pour un seul geste principal par écran.
- Représenter la priorité par texte + couleur.
- Afficher l'état de sauvegarde (« Enregistré à 20:41 ») — l'autosave doit être *senti*.
- Respecter la paire `hl-*-bg`/`hl-*-fg` — jamais de couleur de surlignage libre.

**Don't**
- Pas de fond or plein cadre, pas de gradient navy→violet.
- Pas d'emoji dans l'interface, les notifications système ou les composants.
- Pas plus de 4 stat-tiles par ligne ; pas de dashboard à 12 widgets.
- Pas de serif pour les formulaires ou les boutons.
- Pas de mode sombre « gris matériel » — le sombre reste dans la famille navy.
- Pas de masquage du badge IA, même pour un utilisateur avancé.
