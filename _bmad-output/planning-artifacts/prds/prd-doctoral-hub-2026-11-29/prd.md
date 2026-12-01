---
title: "PRD : DOCTORAL HUB"
status: final
created: 2026-11-29
updated: 2026-11-29
---

# PRD : DOCTORAL HUB

## 0. Document Purpose

Ce PRD sert de référence pour les workflows aval : conception UX (`bmad-ux`), architecture (`bmad-architecture`), epics et stories (`bmad-create-epics-and-stories`), puis implémentation (`bmad-build`). Il est structuré en glossaire, features avec exigences fonctionnelles numérotées globalement (FR-N), rôles/permissions RLS, NFRs transverses et métriques de succès. Il s'appuie sur le Product Brief approuvé (`_bmad-output/planning-artifacts/briefs/brief-doctoral-hub-2026-11-29/brief.md` et `addendum.md`) — il le traduit en exigences, il ne le remplace pas.

## 1. Vision

DOCTORAL HUB est une plateforme SaaS multi-utilisateurs qui accompagne chaque doctorant sur l'ensemble de son parcours doctoral. Elle transforme la lecture de la littérature scientifique — l'activité la plus critique et la plus négligée du doctorat — en un rituel quotidien structuré, mesurable et directement relié à la production du premier article scientifique.

La boucle centrale : chaque jour, la plateforme recommande un article pertinent pour la thèse de l'utilisateur, offre un espace de lecture PDF couplé à une fiche d'analyse structurée, capitalise les idées dans un notebook de recherche, puis alimente progressivement l'assistant FIRST PAPER qui guide la rédaction de la première publication en 15 étapes.

Chaque utilisateur dispose d'un espace de recherche strictement indépendant : profil de thèse, taxonomie de mots-clés, historiques de lecture et de recommandations, gaps et intérêts scientifiques — sans aucun mélange de données entre comptes. Le fondateur est le premier pilote ; la plateforme est dimensionnée dès la V1 pour de multiples doctorants indépendants, toutes disciplines.

## 2. Target User

### 2.1 Jobs To Be Done

- **Fonctionnel** : « Quand j'ouvre l'application le matin, je veux savoir quel article lire aujourd'hui et reprendre là où je me suis arrêté, sans réfléchir à l'organisation. »
- **Fonctionnel** : « Quand je lis un article, je veux produire une fiche d'analyse réutilisable pour ma revue de littérature, pas des notes perdues. »
- **Émotionnel** : « Je veux voir ma discipline de lecture progresser et sentir que mon doctorat avance chaque jour. »
- **Fonctionnel** : « Quand vient le moment d'écrire mon premier papier, je veux être guidé étape par étape en capitalisant ce que j'ai déjà lu et noté. »
- **Contextuel** : « Sur mobile dans les transports, je veux la même expérience que sur desktop, avec mes données synchronisées. »

### 2.2 Non-Users (v1)

- Directeurs de thèse et encadrants (aucun rôle de supervision).
- Chercheurs post-doctorat et professionnels hors doctorat.
- Équipes ou laboratoires cherchant un espace collaboratif partagé.
- Utilisateurs d'un gestionnaire de références cherchant un remplacement de Zotero/Mendeley.

### 2.3 Key User Journeys

- **UJ-1. Rida active son espace doctoral.**
  - **Persona + contexte :** rida, doctorant année 1, thèse Digital Twin + IA générative, premier utilisateur pilote.
  - **État d'entrée :** non authentifié, landing page publique.
  - **Parcours :** inscription (prénom, nom, email, mot de passe, année doctorale, titre de thèse, mots-clés — téléphone non demandé) → vérification d'email → première connexion → onboarding profil doctoral pré-rempli avec son titre de thèse et ses 10 mots-clés → dashboard vide affichant l'objectif du jour.
  - **Climax :** le dashboard affiche sa première recommandation d'article, justifiée par ses mots-clés.
  - **Résolution :** profil actif, objectif quotidien (1 article/jour, 7/semaine) initialisé.
  - **Edge case :** email non vérifié → accès bloqué avec option de renvoi du lien de vérification.

- **UJ-2. Rida boucle sa journée de lecture.**
  - **Persona + contexte :** rida, pilote, jour J+15 de streak.
  - **État d'entrée :** authentifié, dashboard, 08:35 — la notification push du jour l'a ramené.
  - **Parcours :** ouvre la recommandation du jour (priorité + justification affichées) → démarre la lecture → lit le PDF dans le workspace, surligne, annote → complète la Fiche d'analyse → marque l'article terminé.
  - **Climax :** l'article est comptabilisé « analysé » : streak incrémenté, objectif du jour atteint, résumé enregistré.
  - **Résolution :** la plateforme suggère l'article suivant et met à jour le moteur de recommandation ; aucun rappel supplémentaire ce jour-là.
  - **Edge case :** Fiche d'analyse incomplète → l'article reste « en cours », jamais comptabilisé comme analysé.

- **UJ-3. Yasmine reprend sa lecture dans le métro.**
  - **Persona + contexte :** Yasmine, doctorante année 2 en biologie computationnelle — valide que la plateforme n'est pas taillée pour une seule discipline.
  - **État d'entrée :** authentifiée sur mobile (PWA installée), article commencé à la page 7 sur desktop le matin.
  - **Parcours :** ouvre sa bibliothèque → l'article « en cours » propose « Reprendre p. 7 » → lecture mobile → ajoute une capture d'écran et une note surlignée en vert (découverte importante).
  - **Climax :** la position de lecture (p. 11) est sauvegardée automatiquement ; la note est liée à l'article.
  - **Résolution :** le soir sur desktop, elle reprend à la page 11 sans intervention.
  - **Edge case :** perte de réseau → lecture PDF déjà chargée possible, sauvegarde différée à la reconnexion.

- **UJ-4. Rida fait avancer son premier papier.**
  - **Persona + contexte :** rida, 80 articles analysés, mois 4.
  - **État d'entrée :** authentifié, module FIRST PAPER, étape 2 « Revue de littérature » en cours.
  - **Parcours :** consulte les tâches de l'étape → génère la matrice bibliographique à partir de ses fiches d'analyse → demande à l'IA de comparer les méthodologies de deux articles analysés (suggestion marquée comme telle) → complète le livrable attendu → valide l'étape.
  - **Climax :** l'étape 3 « Matrice de comparaison » se débloque ; la progression FIRST PAPER s'affiche au dashboard.
  - **Résolution :** livrable de l'étape 2 archivé et horodaté.
  - **Edge case :** tentative de valider sans livrable complet → blocage avec explication des éléments manquants.

- **UJ-5. Rida configure ses rappels puis active WhatsApp plus tard.**
  - **Persona + contexte :** rida, veut un rappel le soir seulement.
  - **État d'entrée :** authentifié, paramètres de notification.
  - **Parcours :** désactive le rappel de 14h, garde 20h → (phase V1 ultérieure) active WhatsApp → la plateforme demande alors son numéro avec indicatif pays + consentement explicite → premier rappel WhatsApp reçu via un template validé.
  - **Climax :** le numéro n'a été collecté qu'au moment où le canal l'exigeait.
  - **Résolution :** préférences persistées ; jours où l'objectif est atteint, aucun rappel envoyé.

## 3. Glossary

- **Article** — publication scientifique référencée dans la bibliothèque d'un utilisateur, avec métadonnées réelles (DOI, auteurs, année, source) issues d'OpenAlex, Crossref ou Semantic Scholar. Peut provenir d'une recherche, d'un ajout manuel ou d'un import PDF.
- **Fiche d'analyse** — ensemble structuré des 10 réponses aux questions d'analyse associées à un Article. Une Fiche complète transforme l'Article en « analysé ».
- **Objectif quotidien** — nombre d'Articles à analyser par jour (défaut : 1, configurable).
- **Objectif hebdomadaire** — nombre d'Articles à analyser par semaine (défaut : 7, configurable).
- **Streak** — nombre de jours consécutifs où l'Objectif quotidien a été atteint.
- **Liste de lecture** — collection personnelle d'Articles sauvegardés par l'utilisateur.
- **Priorité** — niveau de pertinence d'un Article recommandé : Essentiel, Hautement pertinent, Complémentaire ou Recherche avancée.
- **Gap de recherche** — manque identifié dans la littérature, consigné dans les notes ou la fiche d'analyse.
- **Note** — document du Smart Notebook (texte riche, pièces jointes, tags), lié à zéro, un ou plusieurs Articles.
- **Surlignage** — marquage coloré sémantique : rouge = problème scientifique, vert = découverte importante, jaune = concept à investiguer, bleu = définition/théorie, violet = idée originale/contribution.
- **Étape FIRST PAPER** — une des 15 phases guidées de rédaction du premier article, avec explication, tâches, entrées requises, livrable et validation.
- **Canal de notification** — Web Push, Email ou WhatsApp (phase V1 ultérieure), activable indépendamment avec consentement explicite.
- **Article analysé** — Article dont les 10 questions de la Fiche d'analyse sont renseignées ou explicitement marquées non applicables, et dont la fin d'analyse a été confirmée manuellement. L'ouverture ou le téléchargement du PDF ne compte jamais comme analyse. Unité de mesure de la North Star.
- **Utilisateur pilote** — le fondateur (rida), premier compte actif, dont la trajectoire valide le produit.
- **Admin** — rôle privilégié du fondateur : métriques plateforme et gestion des comptes, sans accès aux données de recherche privées.

## 4. Features

### 4.1 Compte, authentification et profil doctoral

**Description :** inscription libre et gratuite, vérification d'email obligatoire, profil doctoral créé à l'onboarding et éditable ensuite. Toutes les disciplines sont supportées ; le profil pilote est pré-rempli avec la thèse du fondateur. Réalise UJ-1.

**Functional Requirements :**

#### FR-1 : Inscription

Tout visiteur peut créer un compte avec : prénom, nom, email, mot de passe, année doctorale (1–4), titre de thèse, mots-clés scientifiques, et optionnellement université et laboratoire. Le numéro de téléphone n'est **pas** collecté à l'inscription.

**Consequences (testable) :**
- Un compte créé reçoit un email de vérification ; la connexion est refusée tant que l'email n'est pas vérifié.
- Le mot de passe est stocké hashé (Supabase Auth) — jamais en clair ni dans les logs.
- Un email déjà enregistré retourne une erreur explicite sans révéler l'existence du compte (réponse générique).
- L'inscription est protégée contre les abus : limitation de débit sur l'endpoint et mécanisme anti-bot (CAPTCHA ou équivalent) activé en cas de pic d'inscriptions frauduleuses.

#### FR-2 : Vérification d'email et cycle de vie de session

L'utilisateur vérifie son email via un lien à usage unique, se connecte, reste connecté (PWA) et peut se déconnecter de tous ses appareils.

**Consequences (testable) :**
- Le lien de vérification expiré permet la demande d'un nouveau lien.
- « Se déconnecter partout » invalide toutes les sessions actives.

#### FR-3 : Profil doctoral initial et pré-remplissage pilote

À la première connexion, un onboarding collecte/confirme le profil doctoral. Pour le compte pilote, le titre de thèse (« Conception d'un Digital Twin auto-évolutif piloté par IA générative pour la simulation contrefactuelle et l'optimisation des systèmes complexes ») et les 10 mots-clés initiaux sont pré-remplis.

**Consequences (testable) :**
- Le compte pilote affiche les 10 mots-clés initiaux (Digital Twins, Generative AI, LLMs, Counterfactual Simulation, Self-Evolving Systems, Adaptive Modeling, Autonomous Optimization, Complex Systems, Explainable AI, Simulation and Decision Support).
- Titre de thèse et année doctorale sont obligatoires ; université et laboratoire optionnels.
- Le fuseau horaire est collecté au profil (détection automatique proposée à l'onboarding) ; la valeur initiale du compte pilote est **Africa/Casablanca**.

#### FR-4 : Édition du profil et des mots-clés

L'utilisateur peut modifier titre de thèse, mots-clés, année, université et laboratoire à tout moment.

**Consequences (testable) :**
- Ajouter/retirer un mot-clé met à jour les futures recommandations sans affecter l'historique.
- Le profil d'un autre utilisateur n'est jamais lisible (RLS).
- Le fuseau horaire est modifiable dans le profil ; tous les rappels suivent le fuseau courant de l'utilisateur (FR-42).

#### FR-5 : Suppression de compte

L'utilisateur peut demander la suppression complète de son compte, incluant toutes ses données de recherche et fichiers.

**Consequences (testable) :**
- Après confirmation explicite, toutes les lignes de l'utilisateur (profil, articles, notes, fichiers Storage) sont supprimées ou anonymisées de façon irréversible.
- L'email devient réutilisable pour une nouvelle inscription.

#### FR-6 : Rôle Admin fondateur

Un compte porteur du rôle Admin accède aux métriques plateforme et à la gestion des comptes (voir §4.10). L'Admin n'a **aucun** accès aux données de recherche privées des utilisateurs.

#### FR-7 : Langue de l'interface

L'interface est en français en V1, avec un catalogue i18n prêt pour l'anglais.

**Consequences (testable) :**
- Aucune chaîne traduisible n'est codée en dur dans les composants (extraction i18n complète).

### 4.2 Dashboard doctoral

**Description :** écran d'accueil premium affichant l'objectif du jour, la progression et les signaux clés — sans surcharge. Réalise UJ-2, UJ-4.

#### FR-8 : Objectifs de lecture configurables

L'utilisateur configure son Objectif quotidien (défaut 1) et hebdomadaire (défaut 7) d'Articles analysés.

**Consequences (testable) :**
- Modifier l'objectif s'applique aux périodes futures sans réécrire l'historique.
- Objectif ≥ 1, borné à une valeur raisonnable (≤ 20/jour).

#### FR-9 : Indicateurs de progression

Le dashboard affiche : articles lus (analysés), en cours, restants dans la Liste de lecture, Streak courant, statistiques hebdomadaires, progression FIRST PAPER et rappels à venir.

**Consequences (testable) :**
- « Articles lus » ne compte que les Articles analysés (Fiche complète + statut terminé) — jamais les PDF ouverts.
- Le Streak se réinitialise après un jour sans objectif atteint.

#### FR-10 : Recommandation du jour

Le dashboard affiche l'Article recommandé du jour avec sa Priorité et sa justification.

**Consequences (testable) :**
- Si aucune recommandation n'est disponible (bibliothèque vide, API indisponible), un état vide explicite propose les actions possibles (recherche, ajout manuel).

#### FR-11 : Activité récente

Le dashboard liste les dernières Notes créées/modifiées.

### 4.3 Bibliothèque et découverte d'articles

**Description :** bibliothèque personnelle alimentée par des sources scientifiques réelles (OpenAlex, Crossref, Semantic Scholar), recherche multi-critères, ajout manuel et import PDF. Jamais de métadonnées fabriquées.

#### FR-12 : Recherche dans les sources scientifiques

L'utilisateur recherche des publications par titre, auteur ou DOI, ou via ses mots-clés de thèse, auprès des APIs réelles.

**Consequences (testable) :**
- Chaque résultat porte la source d'origine (openalex/crossref/semanticscholar) et l'identifiant source ; une recherche DOI retourne les métadonnées réelles de l'éditeur.
- En cas d'indisponibilité d'une source, la recherche dégrade gracieusement vers les sources restantes avec indication visible.

#### FR-13 : Filtres de recherche

Filtres par année de publication, sujet/discipline et source.

#### FR-14 : Sauvegarde en Liste de lecture

Tout résultat peut être sauvegardé dans la Liste de lecture personnelle de l'utilisateur.

**Consequences (testable) :**
- Un même Article ajouté deux fois est dédupliqué par priorité : DOI, puis identifiant source, puis titre normalisé + année en dernier recours.
- Deux références dont la correspondance est incertaine ne sont **jamais** fusionnées automatiquement : elles restent des entrées distinctes signalées comme doublons possibles.
- Les Articles d'un utilisateur ne sont jamais visibles par un autre (RLS).

#### FR-15 : Ajout manuel et import PDF

L'utilisateur peut ajouter un Article manuellement (métadonnées saisies) ou importer un fichier PDF.

**Consequences (testable) :**
- Un PDF importé tente l'extraction des métadonnées (DOI) puis propose à l'utilisateur de confirmer/compléter ; rien n'est inventé en l'absence de correspondance.
- Les PDF sont stockés dans un espace privé par utilisateur ; le quota est stocké par utilisateur (défaut V1 : 2 Go, couvrant PDF + captures + pièces jointes) et modifiable par configuration sans migration de données — l'architecture doit permettre de changer les quotas ultérieurement ; un dépassement bloque l'upload avec message explicite.

#### FR-16 : Intégrité des métadonnées

Aucune référence, DOI ou métadonnée n'est générée de toutes pièces : toute métadonnée affichée provient d'une source réelle ou de la saisie utilisateur, et sa provenance est conservée.

#### FR-17 : Priorisation

Chaque Article sauvegardé ou recommandé reçoit une Priorité : Essentiel, Hautement pertinent, Complémentaire ou Recherche avancée, déterminée par le moteur de recommandation (§4.6) ou surclassée manuellement.

### 4.4 Workspace de lecture

**Description :** interface en écran partagé — viewer PDF à gauche, Fiche d'analyse à droite — avec persistance de la position et autosave. Réalise UJ-2, UJ-3.

#### FR-18 : Viewer PDF et navigation

Le PDF de l'Article s'affiche avec navigation par page (précédent/suivant, saisie directe, zoom).

**Consequences (testable) :**
- La page courante est sauvegardée automatiquement (débattue/throttlée) pendant la lecture.

#### FR-19 : Reprise de lecture

« Reprendre » ramène l'utilisateur à la dernière page sauvegardée, sur tout appareil synchronisé.

**Consequences (testable) :**
- La position sauvegardée sur desktop est reprise sur mobile et inversement (UJ-3).

#### FR-20 : Progression et statut de lecture

La progression en pourcentage (page courante / total) est affichée. Statuts : non commencé, en cours, terminé — avec dates de début et de fin de lecture.

**Consequences (testable) :**
- Le passage à « terminé » est exclusivement manuel (FR-32) ; dates d'ouverture et de complétion enregistrées.

#### FR-21 : Fiche d'analyse — les 10 questions

Chaque Article expose la Fiche d'analyse : problème traité, objectif de recherche, méthodologie, modèles et algorithmes, résultats principaux, limites, apprentissages, utilité pour la thèse, idées réutilisables, questions sans réponse.

**Consequences (testable) :**
- Chaque réponse est sauvegardée automatiquement et associée à l'Article.
- L'Article n'est « analysé » que lorsque les 10 questions sont renseignées **ou explicitement marquées non applicables**, ET que l'utilisateur confirme manuellement la fin de l'analyse (voir FR-32).
- L'ouverture ou le téléchargement du PDF ne compte jamais comme analyse.
- Les brouillons de Fiche incomplète sont conservés sans expiration jusqu'à suppression par l'utilisateur ou suppression du compte (politique de conservation).

#### FR-22 : Annotations, surlignage et pièces jointes

Annotations personnelles par Article, surlignage de passages (selon support PDF), captures d'écran et fichiers attachés.

**Consequences (testable) :**
- Les captures attachées à un Article contribuent au quota de 2 Go.
- Les annotations persistent par page/article et sont listables depuis la fiche Article.

### 4.5 Smart Notebook

**Description :** notebook de recherche type Notion — éditeur riche, organisation souple, surlignage sémantique, liens avec les Articles. Réalise UJ-3.

#### FR-23 : Éditeur de notes riche

Notes en texte riche (titres, listes, gras/italique, liens, blocs de code/citation) avec sauvegarde automatique.

**Consequences (testable) :**
- La sauvegarde automatique ne perd pas plus de 5 s de saisie en cas de fermeture brutale (aligné NFR-4).

#### FR-24 : Organisation

Dossiers, catégories, tags et favoris pour classer les Notes.

#### FR-25 : Surlignage sémantique

Cinq catégories de surlignage : rouge = problème scientifique, vert = découverte importante, jaune = concept à investiguer, bleu = définition/théorie, violet = idée originale/contribution possible.

**Consequences (testable) :**
- Les passages surlignés sont filtrables par catégorie de couleur.

#### FR-26 : Pièces jointes

Images, captures d'écran et PDF attachables aux Notes (dans le quota utilisateur).

#### FR-27 : Recherche plein texte

Recherche dans le contenu et les titres de toutes les Notes de l'utilisateur.

**Consequences (testable) :**
- La recherche ne retourne que les Notes du compte connecté ; le contenu des PDF n'entre pas dans le périmètre de la recherche (Non-Goal §5).

#### FR-28 : Liens Note ↔ Article

Une Note peut être liée à un ou plusieurs Articles ; la fiche Article liste les Notes liées.

#### FR-29 : Idées importantes et questions de recherche

Marquage des Notes comme « idée importante » ou « question de recherche » — alimentant les analytics (§4.9) et le moteur de recommandation (§4.6).

### 4.6 Planificateur quotidien et recommandations

**Description :** une recommandation d'Article par jour, justifiée et priorisée, avec démarrage ou report. La complétion est toujours manuelle. Réalise UJ-2.

#### FR-30 : Recommandation quotidienne

Chaque jour, la plateforme propose un Article avec : justification de la pertinence, Priorité et estimation du temps de lecture quand disponible.

**Consequences (testable) :**
- La justification cite les signaux réels (mots-clés correspondants, gap lié, historique) — jamais un texte générique.
- Articles déjà analysés exclus des recommandations.

#### FR-31 : Démarrer ou reporter

L'utilisateur démarre la lecture (ouvre le workspace) ou reporte l'Article (réintégré au pool de recommandation).

**Consequences (testable) :**
- Un Article reporté n'apparaît pas comme recommandation du lendemain, mais reste éligible ultérieurement.

#### FR-32 : Complétion manuelle et boucle

Le marquage « terminé » est exclusivement manuel ; il met à jour les statistiques, archive le résumé et déclenche la suggestion du prochain Article pertinent.

**Consequences (testable) :**
- Aucun mécanisme automatique ne peut passer un Article à « terminé » (ni timer, ni % de lecture).
- Après complétion, une recommandation de suivi est proposée.

#### FR-33 : Moteur de recommandation

Le moteur croise : mots-clés de thèse, métadonnées scientifiques, Articles déjà lus, historique de lecture et Gaps de recherche identifiés dans les notes.

**Consequences (testable) :**
- Modifier les mots-clés du profil change les recommandations suivantes.
- Le moteur n'utilise jamais les données d'un autre utilisateur pour recommander (isolation V1).

### 4.7 FIRST PAPER — assistant de rédaction

**Description :** parcours guidé en 15 étapes, du sujet de recherche à la soumission, avec aide IA bornée. Réalise UJ-4.

#### FR-34 : Parcours en 15 étapes

Étapes : (1) définition du sujet, (2) revue de littérature, (3) matrice de comparaison bibliographique, (4) identification du gap, (5) problématique, (6) questions de recherche, (7) contributions scientifiques, (8) méthodologie proposée, (9) architecture proposée, (10) design expérimental, (11) résultats et discussion, (12) conclusion, (13) références et citations, (14) choix du journal/conférence, (15) préparation de la soumission.

**Consequences (testable) :**
- Chaque étape expose : explication, liste de tâches, entrées requises, livrable attendu, indicateur de progression.

#### FR-35 : Validation séquentielle

Une étape ne peut être validée que lorsque son livrable est complet ; l'étape suivante se débloque à la validation.

**Consequences (testable) :**
- La validation d'une étape incomplète est refusée avec la liste des éléments manquants.
- Les étapes validées restent rouvrables en édition sans perdre le statut « validée ».

#### FR-36 : Capitalisation du corpus

FIRST PAPER exploite les Fiches d'analyse, Notes et Gaps existants de l'utilisateur (revue de littérature, matrice bibliographique).

#### FR-37 : Assistance IA bornée

Via l'interface provider abstraite, l'IA peut : structurer des idées, résumer des papiers **vérifiés** (présents dans la bibliothèque), comparer des méthodologies, améliorer l'écriture académique, détecter des incohérences et suggérer des pistes de références à vérifier.

**Consequences (testable) :**
- Toute suggestion IA est visuellement distinguée du contenu utilisateur (badge « Suggestion IA »).
- L'IA ne peut pas créer de référence : les suggestions de références passent par la recherche dans les sources réelles avant ajout (FR-16).

#### FR-38 : Interdictions de fabrication

Le système n'invente jamais : résultats expérimentaux, références, DOI ou contributions scientifiques.

**Consequences (testable) :**
- Les champs « résultats » acceptent uniquement la saisie utilisateur, jamais de génération automatique présentée comme factuelle.

#### FR-39 : Citations et bibliographie

Styles de citation académiques supportés (APA, IEEE au minimum) et export bibliographique (BibTeX, liste formatée).

### 4.8 Notifications et rappels

**Description :** moteur de rappels configurable — V1 initiale : Web Push + Email ; phase V1 ultérieure : WhatsApp Cloud API. Réalise UJ-5.

#### FR-40 : Web Push

Notifications Web Push (VAPID, service worker PWA) sur les appareils enregistrés de l'utilisateur.

#### FR-41 : Email

Notifications email transactionnelles (recommandation du jour, rappels).

#### FR-42 : Horaires par défaut et configuration

Horaires par défaut : 08:30 recommandation du jour, 14:00 rappel d'objectif, 20:00 reprise de lecture inachevée, 21:00 compléter les notes. Tous configurables ; chaque rappel est programmé selon le fuseau horaire du profil utilisateur (défaut compte pilote : Africa/Casablanca).

**Consequences (testable) :**
- Chaque type de rappel possède son propre horaire modifiable indépendamment des autres.

#### FR-43 : Canaux et types désactivables

Chaque canal et chaque type de rappel peut être activé/désactivé indépendamment.

#### FR-44 : Non-redondance

Aucun rappel lié à l'objectif n'est envoyé un jour où l'Objectif quotidien est déjà atteint.

#### FR-45 : Consentement par canal

Chaque canal exige un consentement explicite, horodaté et révocable.

#### FR-46 : WhatsApp — phase V1 ultérieure

Intégration WhatsApp Business Cloud API après configuration Meta (templates approuvés), consentement de l'utilisateur et validation. Le numéro de téléphone (avec indicatif pays) est collecté au moment de l'activation du canal uniquement.

**Consequences (testable) :**
- Envoi via templates approuvés dans la fenêtre de messagerie conforme aux règles Meta.
- Révocation du consentement suspend immédiatement les envois WhatsApp.

### 4.9 Analytics et progression doctorale

**Description :** suivi de la progression sur la durée du doctorat — constance, thèmes, gaps, jalons. Tableaux de bord et rapports exportables.

#### FR-47 : Statistiques de lecture

Articles analysés par semaine et par mois, constance de lecture (jours actifs, Streak), répartition par statut.

#### FR-48 : Thèmes et concepts

Thèmes scientifiques les plus étudiés (depuis mots-clés et métadonnées des Articles) et concepts découverts.

#### FR-49 : Gaps et questions

Gaps de recherche et questions de recherche agrégés et suivis dans le temps.

#### FR-50 : Jalons doctoraux

Jalons de progression doctorale (premiers 50/100/150 Articles analysés, étapes FIRST PAPER franchies) affichés comme milestones.

#### FR-51 : Graphiques interactifs et export

Visualisations interactives et export de rapport : **CSV en V1 initiale**, export PDF en phase V1 ultérieure.

### 4.10 Administration plateforme (rôle Admin)

**Description :** console minimale pour le fondateur — métriques agrégées et gestion des comptes, sans accès au contenu de recherche.

#### FR-52 : Métriques plateforme

L'Admin consulte des métriques agrégées : nombre de comptes, activation (profils complétés), rétention, volume d'Articles analysés agrégé.

**Consequences (testable) :**
- Les métriques exposent uniquement des compteurs agrégés — jamais le contenu des Articles, Notes ou profils de recherche d'un utilisateur identifié.

#### FR-53 : Gestion des comptes

L'Admin peut désactiver un compte (abus) et réinitialiser un mot de passe sur demande.

**Consequences (testable) :**
- La désactivation bloque la connexion sans supprimer les données ; la suppression reste une action de l'utilisateur (FR-5) ou d'un processus RGPD.

## 5. Non-Goals (Explicit)

- **Application mobile native** (iOS/Android) : la PWA installable suffit en V1.
- **OCR des captures d'écran** : stockage et affichage seulement.
- **Collaboration et partage** : aucun partage de notes, d'articles ou d'espaces entre utilisateurs, aucun rôle d'encadrant.
- **Import depuis Zotero/Mendeley** ou autres gestionnaires de références.
- **Complétion automatique d'articles** : rien ne marque une lecture comme terminée sauf l'utilisateur.
- **IA qui génère du contenu scientifique factuel** : références, DOI, résultats — interdiction absolue (FR-38).
- **Monétisation** : aucune facturation en V1 (inscription gratuite).
- **Recommandations croisées** : le moteur n'exploite jamais les données d'autres utilisateurs.
- **Recherche full-text dans le contenu des PDF** : la recherche couvre métadonnées, notes et fiches.

## 6. MVP Scope

### 6.1 V1 initiale (release)

- FR-1 à FR-7 : comptes, auth, profil, suppression, rôle Admin, i18n FR.
- FR-8 à FR-11 : dashboard complet.
- FR-12 à FR-17 : bibliothèque et découverte (OpenAlex, Crossref, Semantic Scholar).
- FR-18 à FR-22 : workspace de lecture + Fiche 10 questions.
- FR-23 à FR-29 : Smart Notebook complet.
- FR-30 à FR-33 : planificateur et recommandations.
- FR-34 à FR-39 : FIRST PAPER complet (provider IA abstrait — actif dès qu'un provider est branché, sinon étapes manuelles).
- FR-40 à FR-45 : notifications Web Push + Email.
- FR-47 à FR-51 : analytics doctorales.
- FR-52 à FR-53 : administration minimale.
- PWA installable, RLS complète, quota 2 Go, RGPD (vérification email, consentement, suppression).

### 6.2 Phase V1 ultérieure (post-release, même ligne de produit)

- FR-46 : canal WhatsApp Cloud API (conditionné à la validation Meta : compte Business, numéro, templates approuvés).
- Export analytics au format PDF (le CSV est disponible dès la V1 initiale — FR-51).
- Enrichissements du moteur de recommandation issus des apprentissages du pilote.

### 6.3 Hors V1

- App native, OCR captures, collaboration/partage, imports Zotero/Mendeley, facturation, API publique, intégrations ORCID/HAL/arXiv, recommandations multi-utilisateurs.

## 7. Success Metrics

**Primary**

- **SM-1** : Constance des Articles analysés — North Star. Un Article n'est « analysé » que si les 10 questions de sa Fiche d'analyse sont renseignées ou marquées non applicables et que la fin d'analyse a été confirmée manuellement. Cible pilote : 150 Articles analysés à 6 mois. Valide FR-21, FR-32.
- **SM-2** : Premier article scientifique soumis (pilote) à 12 mois — étape 15 FIRST PAPER complétée. Valide FR-34 à FR-39.

**Secondary**

- **SM-3** : Rétention J30 des comptes pilotes — cible ≥ 60 %. Valide FR-8 à FR-11.
- **SM-4** : Taux de complétion — Articles « analysés » / Articles ouverts. Cible ≥ 70 %. Valide FR-32.
- **SM-5** : Progression FIRST PAPER — étapes validées par mois (pilote). Valide FR-35.

**Counter-metrics (ne pas optimiser)**

- **SM-C1** : PDF ouverts/téléchargés — les optimiser contredirait la définition d'« analysé » (SM-1).
- **SM-C2** : Volume brut de notes — mesure de production, pas de valeur ; un dashboard incitant à écrire des notes vides serait un échec.
- **SM-C3** : Taux de clic des notifications — des rappels plus agressifs augmenteraient les clics en dégradant l'expérience ; la non-redondance (FR-44) prime.

## 8. Rôles, permissions et isolation des données

### 8.1 Rôles

| Rôle | Attribution | Capacités |
|---|---|---|
| **Doctorant** (`user`) | Tout inscrit vérifié | Toutes les fonctionnalités §4.1–§4.9 sur ses propres données uniquement |
| **Admin fondateur** (`admin`) | Compte(s) provisionné(s) | Métriques agrégées (FR-52), gestion des comptes (FR-53) — **aucun accès aux contenus de recherche** |

### 8.2 Matrice de permissions

| Donnée | Doctorant (soi) | Doctorant (autrui) | Admin |
|---|---|---|---|
| Profil doctoral | Lecture/écriture | Aucun | Lecture des champs non-sensibles (activation) uniquement via vues agrégées |
| Articles, Fiches, Notes, Gaps, Plans, Recommandations | Lecture/écriture | Aucun | **Aucun** |
| Fichiers (PDF, captures) | Lecture/écriture | Aucun | Aucun |
| Métriques plateforme agrégées | Aucun | Aucun | Lecture |
| Préférences de notification | Lecture/écriture | Aucun | Aucun |

### 8.3 Exigences d'isolation (RLS)

- **ISO-1** : chaque table de données de recherche porte `user_id` ; une policy RLS `auth.uid() = user_id` s'applique en lecture **et** en écriture — aucune exception applicative.
- **ISO-2** : les buckets Storage sont privés, partitionnés par utilisateur, servis via URLs signées à durée courte.
- **ISO-3** : le rôle Admin s'exerce via des vues/fonctions `security definer` dédiées retournant uniquement des agrégats ; le rôle n'élargit jamais les policies RLS sur les tables de recherche.
- **ISO-4** : les clés service-role ne vivent que côté serveur (jamais dans le bundle client).
- **ISO-5** : toute fonction serveur (recommandation, analytics) filtre par `auth.uid()` — un paramètre `user_id` fourni par le client n'est jamais utilisé pour autoriser l'accès.

## 9. Non-Functional Requirements transverses

- **NFR-1 Sécurité** : authentification Supabase Auth (hashage robuste), HTTPS obligatoire, validation Zod sur toutes les entrées, endpoints protégés par session, protection CSRF/XSS standards Next.js.
- **NFR-2 Isolation multi-tenant** : conformité ISO-1 à ISO-5 ; tests automatisés couvrant l'accès croisé refusé entre deux comptes.
- **NFR-3 Performance** : dashboard < 2 s à la première interaction sur connexion mobile courante ; recherche bibliographique avec cache et respect des limites de taux des APIs (OpenAlex/Crossref/S2).
- **NFR-4 Fiabilité** : autosave des fiches et notes (perte < 5 s de saisie en cas de coupure) ; sauvegarde de la position PDF différée tolérée hors-ligne puis synchronisée.
- **NFR-5 PWA** : installable (manifest + service worker), lecture d'un PDF déjà chargé possible hors-ligne, icône d'accueil, affichage responsive desktop/mobile.
- **NFR-6 Confidentialité/RGPD** : minimisation des données (téléphone non collecté à l'inscription), consentement explicite par canal de notification, suppression de compte complète, hébergement des données en **région Supabase Union européenne** (décidé le 2026-11-29).
- **NFR-7 Accessibilité** : WCAG 2.1 AA visé (navigation clavier, contrastes, libellés ARIA sur le viewer et le notebook).
- **NFR-8 Observabilité** : logs structurés (pino) sans données sensibles ni secrets ; erreurs tracées côté serveur.
- **NFR-9 Sauvegarde** : sauvegardes managées Supabase ; procédure de restauration documentée.
- **NFR-10 Qualité** : tests automatisés (unitaires Vitest, E2E Playwright), couverture ciblée sur auth, RLS, autosave, complétion manuelle et non-redondance des rappels.
- **NFR-11 i18n** : aucun texte en dur ; catalogue FR par défaut, EN-ready.

## 10. Constraints et garde-fous

### 10.1 Intégrité scientifique

- Aucune métadonnée, référence, DOI ou résultat fabriqué — toute donnée scientifique provient d'une source réelle traçable ou de la saisie utilisateur (FR-16, FR-37, FR-38).
- La complétion d'un Article est toujours un acte manuel (FR-32).
- Distinction visuelle permanente entre contenu utilisateur et suggestion IA.

### 10.2 Vie privée

- Données de recherche privées par conception ; l'Admin n'y accède pas (§8).
- Téléphone collecté uniquement à l'activation WhatsApp, avec consentement dédié.

### 10.3 Coûts

- Quota 2 Go/utilisateur V1 ; cache des appels aux APIs scientifiques ; pas de provider LLM facturé tant qu'aucun provider n'est branché (interface abstraite).

## 11. Plateforme et surfaces

- PWA unique responsive : desktop, mobile, icône d'accueil installée.
- Console Admin : surface distincte restreinte au rôle Admin.
- Surface publique : landing page + inscription/connexion.
- Stack verrouillée : Next.js App Router + TypeScript, Supabase Cloud **région Union européenne** (Postgres, Auth, Storage, RLS), Tailwind/shadcn, next-intl, react-pdf, TipTap, Recharts, Serwist (SW), web-push + Resend/Nodemailer, Vitest + Playwright. Interface provider IA abstraite (branchement différé).

## 12. Open Questions

**Résolues le 2026-11-29 :**

- ~~Région d'hébergement Supabase~~ → **Union européenne** (NFR-6, §11).
- ~~Provider LLM~~ → intégration différée, interface abstraite conservée (FR-37, §11).
- ~~Rétention des brouillons~~ → conservés jusqu'à suppression par l'utilisateur ou suppression du compte (FR-21).
- ~~Export analytics~~ → CSV en V1 initiale, PDF en phase V1 ultérieure (FR-51, §6.2).

**Restantes :**

1. Nom de domaine et URL publique de la PWA — reporté après le développement initial ; requis à cette échéance pour les clés VAPID et les emails transactionnels.

## 13. Assumptions Index

Toutes les assumptions initiales ont été confirmées en décisions le 2026-11-29 — aucune assumption restante :

- ~~Quota fichiers~~ → décidé : quota par utilisateur, défaut 2 Go couvrant PDF + captures + pièces jointes, **configurable** — architecture permettant de modifier les quotas ultérieurement (FR-15).
- ~~Déduplication~~ → décidé : DOI, puis identifiant source, puis titre normalisé + année ; **jamais de fusion automatique** de références incertaines (FR-14).
- ~~« Article analysé »~~ → décidé : 10 questions renseignées **ou marquées non applicables** + confirmation manuelle de fin d'analyse ; ouvrir/télécharger un PDF ne compte jamais (FR-21, Glossaire, SM-1).
- ~~Inscription~~ → décidé : libre + vérification email obligatoire + protection anti-abus (FR-1).
- ~~Fuseau horaire~~ → décidé : configurable dans le profil, rappels par fuseau utilisateur, pilote = Africa/Casablanca (FR-3, FR-4, FR-42).
