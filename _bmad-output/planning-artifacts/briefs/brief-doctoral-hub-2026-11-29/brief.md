---
title: "Product Brief : DOCTORAL HUB"
status: draft
created: 2026-11-29
updated: 2026-11-29
---

# Product Brief : DOCTORAL HUB

## Executive Summary

DOCTORAL HUB est une application web progressive (PWA) qui accompagne un doctorant sur l'ensemble de son parcours — de la première année jusqu'à la soutenance. Elle transforme l'activité la plus critique et la plus négligée du doctorat, la lecture quotidienne de la littérature scientifique, en un rituel structuré, mesurable et directement relié à la production du premier article scientifique.

La boucle centrale est simple : chaque jour, l'application recommande un article pertinent pour la thèse, offre un espace de lecture PDF couplé à un carnet d'analyse structuré, capitalise les idées dans un notebook de recherche, puis alimente progressivement l'assistant « FIRST PAPER » qui guide la rédaction de la première publication en 15 étapes.

DOCTORAL HUB est une **plateforme SaaS multi-utilisateurs dès la V1** : chaque doctorant dispose d'un espace de recherche indépendant avec isolation stricte des données (Supabase RLS). Le fondateur en est le **premier utilisateur pilote** — doctorant année 1, thèse sur les Digital Twins pilotés par IA générative — dont la trajectoire valide le produit sans en être l'unique destinataire.

## The Problem

Un doctorat, c'est 3 à 4 ans de littérature scientifique massive. En pratique, les doctorants échouent rarement sur l'intelligence — ils échouent sur la **continuité** et la **capitalisation** :

- La lecture est irrégulière : sans objectif quotidien visible, des semaines passent sans un article lu à fond.
- Les notes sont dispersées : annotations PDF, captures d'écran, carnets papier, fichiers Notion — rien n'est relié aux articles sources ni réutilisable au moment de rédiger.
- L'état de l'art reste flou : après des dizaines d'articles, difficile d'articuler les gaps de recherche, condition nécessaire au premier papier.
- Le premier article est une paroi : 15 étapes implicites (revue, matrice comparative, gap, méthodologie, soumission…) qu'aucun outil ne guide de bout en bout.
- Les outils existants couvrent des fragments (Zotero pour les références, Notion pour les notes, lecteurs PDF isolés) mais **aucun ne relie la lecture quotidienne à la production scientifique**.

Coût du statu quo : des mois de lecture non capitalisée, une littérature review à reconstruire de mémoire, et un premier papier retardé.

## The Solution

Une seule application, un seul compte, une base synchronisée, accessible en desktop, mobile et icône d'accueil installée. Neuf modules articulés autour de la boucle quotidienne :

1. **Dashboard doctoral** — objectifs de lecture quotidien et hebdomadaire **configurables** (défaut : 1 article/jour), streak, statistiques, progression FIRST PAPER.
2. **Bibliothèque intelligente** — découverte via OpenAlex, Crossref, Semantic Scholar ; métadonnées réelles uniquement ; recommandations pilotées par les mots-clés de thèse et l'historique.
3. **Workspace de lecture** — PDF à gauche, analyse structurée (10 questions) à droite, reprise à la dernière page.
4. **Smart Notebook** — notes type Notion, catégories colorées sémantiques, liens notes↔articles.
5. **Planificateur quotidien** — une recommandation par jour, justifiée, priorisée, jamais de complétion automatique.
6. **FIRST PAPER** — assistant en 15 étapes validées, du sujet à la soumission, avec aide IA sans jamais inventer résultats ni références.
7. **Rappels intelligents** — Web Push + email dès la V1 initiale ; WhatsApp Cloud API en phase V1 ultérieure, après configuration, consentement et validation Meta ; jamais de rappel redondant si l'objectif est atteint.
8. **Analytics doctorales** — constance de lecture, thèmes dominants, gaps identifiés, jalons doctoraux.
9. **Profil doctoral personnalisé** — par utilisateur, toutes disciplines : titre de thèse, taxonomie de mots-clés, historique de lecture, historique de recommandations, gaps et intérêts scientifiques indépendants — aucune donnée de recherche partagée entre comptes.

## What Makes This Different

- **La boucle complète** : lecture → analyse structurée → idées → gap → papier. Les concurrents couvrent des fragments ; personne ne ferme la boucle.
- **Analyse par 10 questions normalisées** : chaque article lu produit une fiche directement exploitable pour la matrice bibliographique et la literature review.
- **Recommandation contextuelle doctorale** : pas un fil d'actu — un moteur qui croise mots-clés de thèse, historique de lecture et gaps détectés dans les notes.
- **Rigueur scientifique de l'IA** : distinction stricte entre entrées utilisateur et suggestions IA ; interdiction d'inventer références, DOI ou résultats.

Honnêteté sur le moat : il ne tient pas à une technologie propriétaire mais à l'**exécution verticale** — un produit pensé par et pour un doctorant, là où les outils généralistes s'arrêtent.

## Who This Serves

**Primaire** : doctorants années 1–4, toutes disciplines lisant la littérature en anglais, interface en français. **Pilote initial** : rida — thèse « Digital Twin auto-évolutif piloté par IA générative », 10 mots-clés scientifiques, année 1 ; sa trajectoire doctorale sert de validation produit.

**Secondaire (v2+)** : directeurs de thèse (suivi de progression), masters en rédaction de mémoire.

## Success Criteria

- **Priorité produit** : lecture scientifique quotidienne et analyse structurée — mesurée sur des articles **réellement analysés** (fiche des 10 questions complétée), jamais sur de simples ouvertures ou téléchargements de PDF.
- **North Star** : constance des articles réellement analysés.
- **Pilote 6 mois** : 150 articles analysés.
- **Pilote 12 mois** : premier article scientifique **soumis** à un journal ou une conférence.
- **Suivi produit** : rétention, analyses complétées, progression d'écriture (FIRST PAPER), activation (profil doctoral complété) ; objectifs de lecture quotidiens et hebdomadaires configurables par utilisateur.

## Scope

**Dans la V1** : les 9 modules ci-dessus, incluant auth complète avec vérification d'email, consentement explicite aux notifications, suppression de compte sur demande, stockage privé des documents, PWA installable, et notifications Web Push + email. L'intégration WhatsApp Cloud API arrive dans une phase V1 ultérieure, après configuration, consentement et validation Meta.

**Explicitement hors V1** : application mobile native, OCR sur les captures, collaboration/partage inter-utilisateurs, imports depuis Zotero/Mendeley ou autres gestionnaires de références.

## Vision

À 2–3 ans : le compagnon doctoral de référence pour la communauté francophone puis anglophone — bibliothèques partagées par discipline, veille intelligente par profil de recherche, intégrations académiques (ORCID, HAL, arXiv), et un modèle freemium. La v1 prouve la boucle ; la suite la met en réseau.
