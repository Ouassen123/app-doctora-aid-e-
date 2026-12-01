# Addendum — DOCTORAL HUB

Détails fournis par l'utilisateur, conservés pour le PRD, l'architecture et l'UX. Source : spec initiale complète (2026-11-29).

## Profil doctoral pré-rempli

**Titre de thèse** : « Conception d'un Digital Twin auto-évolutif piloté par Intelligence Artificielle Générative pour la simulation contrefactuelle et l'optimisation des systèmes complexes »

**Mots-clés initiaux** : Digital Twins, Generative AI, Large Language Models, Counterfactual Simulation, Self-Evolving Systems, Adaptive Modeling, Autonomous Optimization, Complex Systems, Explainable AI, Simulation and Decision Support.

**Champs d'inscription** : prénom, nom, email, mot de passe, année doctorale (1–4), université (optionnel), laboratoire (optionnel), titre de thèse, mots-clés scientifiques. **Téléphone : optionnel** — collecté (avec indicatif pays) lorsque l'utilisateur active les notifications WhatsApp. Profil et mots-clés éditables après inscription.

## Les 10 questions d'analyse d'article

1. Quel problème ce papier traite-t-il ?
2. Quel est son objectif de recherche ?
3. Quelle méthodologie est utilisée ?
4. Quels modèles et algorithmes sont proposés ?
5. Quels sont les principaux résultats ?
6. Quelles sont les limites ?
7. Qu'ai-je appris ?
8. Qu'est-ce qui est utile pour ma thèse ?
9. Quelles idées puis-je réutiliser ?
10. Quelles questions restent sans réponse ?

Réponses sauvegardées et associées à l'article (autosave).

## Catégories de surlignage du notebook

- **ROUGE** : problèmes scientifiques
- **VERT** : découvertes importantes
- **JAUNE** : concepts à investiguer
- **BLEU** : définitions et théories
- **VIOLET** : idées originales et contributions possibles

Une note peut être liée à plusieurs articles.

## Priorités du moteur de recommandation

1. Essentiel
2. Hautement pertinent
3. Complémentaire
4. Recherche avancée

Signaux : mots-clés de thèse, pertinence scientifique, métadonnées, articles déjà lus, historique, gaps identifiés dans les notes. Jamais de référence fabriquée ; jamais de complétion automatique d'un article.

## Les 15 étapes de FIRST PAPER

1. Définition du sujet de recherche
2. Revue de littérature
3. Matrice de comparaison bibliographique
4. Identification du gap de recherche
5. Problématique
6. Questions de recherche
7. Contributions scientifiques
8. Méthodologie proposée
9. Architecture proposée
10. Design expérimental
11. Résultats et discussion
12. Conclusion
13. Références et citations
14. Choix du journal ou de la conférence
15. Préparation de la soumission

Chaque étape : explication, tâches, entrées requises, livrable attendu, indicateur de progression, validation avant de continuer. L'IA aide à structurer, résumer les papiers vérifiés, comparer les méthodologies, améliorer l'écriture, détecter les incohérences, suggérer des références — sans jamais inventer. Styles de citation académiques + export bibliographique.

## Rappels — horaires par défaut

- 08:30 — recommandation d'article du jour
- 14:00 — rappel d'objectif de lecture
- 20:00 — reprendre la lecture inachevée
- 21:00 — compléter les notes de recherche

**Feuille de route des canaux** : V1 initiale — **Web Push + Email**. Phase V1 ultérieure — **WhatsApp Business Cloud API**, après configuration, consentement et validation Meta (templates, règles de messagerie). Tous les rappels sont configurables, désactivables par canal et par type. Aucun rappel redondant si l'objectif quotidien est atteint.

## Entités du modèle de données (normalisé)

User, DoctoralProfile, ThesisKeyword, ScientificArticle, ArticleAuthor, ArticleReadingProgress, ArticleAnalysis, ResearchNote, NoteTag, NoteAttachment, Highlight, ReadingPlan, Recommendation, Reminder, NotificationPreference, ResearchQuestion, ResearchGap, ScientificPaper, PaperSection, PaperReference, DoctoralMilestone.

## Dashboard — contenu requis

Objectifs de lecture quotidien et hebdomadaire **configurables par utilisateur** (défaut : 1 article/jour), articles lus / en cours / restants, streak, statistiques hebdomadaires, dernières notes, article recommandé du jour, progression FIRST PAPER, rappels à venir. Éviter la surcharge — espace de travail premium, pas un back-office.

## Personnalisation multi-disciplines et isolation

La plateforme supporte toutes les disciplines scientifiques. Chaque utilisateur dispose d'un espace de recherche strictement indépendant :

- profil de thèse,
- taxonomie de mots-clés scientifiques,
- historique de lecture,
- historique de recommandations,
- gaps de recherche identifiés,
- intérêts scientifiques.

Aucune donnée de recherche n'est jamais mélangée entre utilisateurs. Isolation renforcée par Supabase RLS — exigence multi-tenant fondatrice de la V1. La trajectoire doctorale du fondateur est le pilote initial : l'architecture et les critères d'acceptation restent dimensionnés pour de multiples doctorants indépendants.

## Métriques produit

- **Priorité** : lecture scientifique quotidienne et analyse structurée.
- **North Star** : constance des articles **réellement analysés** — une fiche des 10 questions complétée — pas de PDF ouverts ou téléchargés.
- **Cible pilote 6 mois** : 150 articles analysés.
- **Cible pilote 12 mois** : premier article scientifique soumis.
- **Suivi** : rétention, analyses complétées, progression d'écriture (étapes FIRST PAPER), activation.
- **Objectifs configurables** : objectifs de lecture quotidien et hebdomadaire modifiables par chaque utilisateur.

## Confidentialité des comptes

- Vérification d'email à l'inscription.
- Consentement explicite aux notifications, par canal.
- Suppression de compte sur demande (données de recherche incluses).
- Stockage privé des documents (PDF, captures) — jamais publics.
- Numéro de téléphone non collecté à l'inscription ; demandé uniquement à l'activation de WhatsApp.

## Direction design

Bleu nuit / bleu minuit, surfaces blanches et gris clair, accents or élégants, typographie professionnelle, layout minimaliste, navigation claire, beaux graphiques, interface de lecture confortable. Doit ressembler à un espace de travail de recherche professionnel.

## Exigences sécurité et qualité

Auth sécurisée avec vérification d'email, hashage des mots de passe (Supabase Auth), consentement aux notifications, suppression de compte, données protégées, fichiers privés (Storage + RLS), isolation stricte par utilisateur (multi-tenant SaaS dès la V1), validation des entrées (Zod), endpoints sécurisés, stratégie de backup (Supabase), responsive, accessibilité, tests automatisés, gestion d'erreurs, logging.

## APIs scientifiques

OpenAlex (principal), Crossref (DOI/métadonnées), Semantic Scholar (quand disponible). Recherche par titre, auteur, DOI ; filtres année/sujet/source ; ajout manuel ; import PDF ; conservation DOI + liens sources. Cache et rate-limiting côté serveur.

## Langue et i18n

Interface en français à la v1 ; catalogue i18n (next-intl) prêt pour l'anglais. Documents BMAD produits en français (configuration).

## Décisions techniques verrouillées

- Next.js App Router + Supabase Cloud (Postgres, Auth, Storage, RLS)
- **SaaS multi-utilisateurs dès la V1** — fondateur = premier pilote, pas utilisateur unique
- IA : interface provider abstraite, branchement différé
- Parcours BMAD complet : brief → PRD → UX → architecture → epics/stories → sprint-planning → build par story
- Git à initialiser au démarrage de la Phase 2
- Projet Supabase Cloud à créer par l'utilisateur avant la Phase 2
