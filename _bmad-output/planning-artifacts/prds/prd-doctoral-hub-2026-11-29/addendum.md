# Addendum PRD — DOCTORAL HUB

Détail conservé pour les workflows aval (architecture, UX, epics). Source : brief addendum approuvé + consignes utilisateur du 2026-11-29.

## Inventaire du domaine de données (pour l'architecture)

21 entités prévues au modèle normalisé : User, DoctoralProfile, ThesisKeyword, ScientificArticle, ArticleAuthor, ArticleReadingProgress, ArticleAnalysis, ResearchNote, NoteTag, NoteAttachment, Highlight, ReadingPlan, Recommendation, Reminder, NotificationPreference, ResearchQuestion, ResearchGap, ScientificPaper, PaperSection, PaperReference, DoctoralMilestone.

Toutes les entités de recherche portent `user_id` et sont couvertes par les policies RLS (ISO-1 à ISO-5). Le rôle Admin est matérialisé par un claim JWT (`app_metadata.role`) ou table de rôles — décision d'architecture.

## Les 10 questions d'analyse (verbatim)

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

## Les 15 étapes FIRST PAPER (verbatim)

1. Définition du sujet de recherche — 2. Revue de littérature — 3. Matrice de comparaison bibliographique — 4. Identification du gap — 5. Problématique — 6. Questions de recherche — 7. Contributions scientifiques — 8. Méthodologie proposée — 9. Architecture proposée — 10. Design expérimental — 11. Résultats et discussion — 12. Conclusion — 13. Références et citations — 14. Choix du journal ou de la conférence — 15. Préparation de la soumission.

Chaque étape : explication, tâches, entrées requises, livrable attendu, indicateur de progression, validation avant de continuer.

## Surlignage sémantique (verbatim)

ROUGE : problèmes scientifiques — VERT : découvertes importantes — JAUNE : concepts à investiguer — BLEU : définitions et théories — VIOLET : idées originales et contributions possibles.

## Direction design (pour bmad-ux)

- Identité : bleu nuit / bleu minuit, surfaces blanches et gris clair, accents or élégants.
- Typographie professionnelle, layout minimaliste, navigation claire.
- Beaux graphiques (analytics), interface de lecture confortable.
- Doit ressembler à un espace de travail de recherche professionnel, pas à un back-office générique.
- Dashboard aéré : éviter la surcharge.
- Badge « Suggestion IA » distinctif pour tout contenu généré.

## Profil pilote pré-rempli (verbatim)

**Titre** : « Conception d'un Digital Twin auto-évolutif piloté par Intelligence Artificielle Générative pour la simulation contrefactuelle et l'optimisation des systèmes complexes »

**Mots-clés** : Digital Twins, Generative AI, Large Language Models, Counterfactual Simulation, Self-Evolving Systems, Adaptive Modeling, Autonomous Optimization, Complex Systems, Explainable AI, Simulation and Decision Support.

## Horaires de rappels par défaut

08:30 recommandation du jour — 14:00 rappel d'objectif — 20:00 reprise de lecture inachevée — 21:00 compléter les notes. Fuseau configurable dans le profil ; valeur initiale du pilote : **Africa/Casablanca** ; rappels programmés selon le fuseau de chaque utilisateur.

## Décisions consolidées le 2026-11-29 (validation conditionnelle)

- **Quota** : 2 Go/utilisateur en V1, stocké par utilisateur et **configurable** — architecture permettant de modifier les quotas ultérieurement sans migration.
- **Déduplication** : DOI → identifiant source → titre normalisé + année ; jamais de fusion automatique de références incertaines (signalées doublons possibles).
- **Article analysé** : 10 questions renseignées ou marquées non applicables + confirmation manuelle ; PDF ouvert/téléchargé ≠ analysé.
- **Inscription** : libre + vérification email obligatoire + protection anti-abus (rate limiting + anti-bot).
- **Fuseau horaire** : configurable dans le profil ; pilote = Africa/Casablanca ; rappels par fuseau utilisateur.
- **Région Supabase** : Union européenne.
- **Brouillons** : conservés jusqu'à suppression par l'utilisateur ou suppression du compte.
- **Export analytics** : CSV en V1 initiale, PDF en phase V1 ultérieure.
- **Domaine public** : reporté après le développement initial.
- **Provider LLM** : interface abstraite conservée, branchement différé.

## Périmètre des phases de développement (rappel)

Phase 2 = auth + profil + dashboard — Phase 3 = découverte/bibliothèque — Phase 4 = workspace lecture — Phase 5 = notebook — Phase 6 = planificateur/reco — Phase 7 = FIRST PAPER — Phase 8 = notifications (push+email, puis WhatsApp en phase V1 ultérieure) — Phase 9 = analytics, tests, sécurité, déploiement. Le découpage fin en epics/stories relève de `bmad-create-epics-and-stories`.
