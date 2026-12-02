// Les 15 étapes FIRST PAPER (FR-34) — contenu pédagogique canonique.
// Chaque étape expose : explication, tâches, entrées requises, livrable.
// Bilingue FR/EN ; la locale active du catalogue est fr.

export type StepDef = {
  index: number;
  key: string;
  title: string;
  explanation: string;
  tasks: string[];
  inputs: string[];
  deliverableLabel: string;
};

const FR: StepDef[] = [
  {
    index: 1,
    key: "sujet",
    title: "Définition du sujet",
    explanation: "Cadrez le sujet de votre article : domaine, angle, portée.",
    tasks: ["Formuler le sujet en une phrase", "Délimiter la portée (population, contexte, période)", "Vérifier l'alignement avec votre thèse"],
    inputs: ["Titre de votre thèse", "Mots-clés du profil"],
    deliverableLabel: "Énoncé du sujet en une phrase",
  },
  {
    index: 2,
    key: "revue",
    title: "Revue de littérature",
    explanation: "Passez en revue les travaux existants de votre corpus analysé.",
    tasks: ["Sélectionner les articles analysés les plus pertinents", "Regrouper par thème ou approche", "Noter ce qui est déjà établi"],
    inputs: ["Articles analysés de la bibliothèque", "Fiches d'analyse complétées"],
    deliverableLabel: "Synthèse de la littérature mobilisée",
  },
  {
    index: 3,
    key: "matrice",
    title: "Matrice de comparaison bibliographique",
    explanation: "Comparez les travaux clés selon des critères communs.",
    tasks: ["Choisir 3 à 6 critères de comparaison", "Remplir la matrice pour chaque article", "Repérer convergences et divergences"],
    inputs: ["Articles sélectionnés", "Critères de comparaison"],
    deliverableLabel: "Matrice de comparaison remplie",
  },
  {
    index: 4,
    key: "gap",
    title: "Identification du gap",
    explanation: "Formulez ce que la littérature ne résout pas encore.",
    tasks: ["Identifier les limites récurrentes", "Formuler le gap en une phrase", "Vérifier qu'aucun article du corpus ne le comble"],
    inputs: ["Matrice de comparaison", "Limites relevées dans les fiches"],
    deliverableLabel: "Énoncé du gap scientifique",
  },
  {
    index: 5,
    key: "problematique",
    title: "Problématique",
    explanation: "Construisez la problématique à partir du gap identifié.",
    tasks: ["Formuler le problème scientifique", "Justifier sa pertinence", "Relier au gap de l'étape 4"],
    inputs: ["Énoncé du gap", "Contexte de la thèse"],
    deliverableLabel: "Problématique rédigée",
  },
  {
    index: 6,
    key: "questions",
    title: "Questions de recherche",
    explanation: "Dérivez vos questions de recherche de la problématique.",
    tasks: ["Formuler 2 à 4 questions", "Vérifier qu'elles sont répondables", "Classer par ordre de priorité"],
    inputs: ["Problématique", "Questions de recherche du notebook"],
    deliverableLabel: "Liste ordonnée des questions de recherche",
  },
  {
    index: 7,
    key: "contributions",
    title: "Contributions scientifiques",
    explanation: "Listez les contributions attendues de votre article.",
    tasks: ["Énumérer les apports visés", "Distinguer contribution et résultat", "Vérifier l'originalité face au corpus"],
    inputs: ["Questions de recherche", "Idées originales du notebook"],
    deliverableLabel: "Liste des contributions visées",
  },
  {
    index: 8,
    key: "methodologie",
    title: "Méthodologie proposée",
    explanation: "Décrivez la méthodologie de recherche envisagée.",
    tasks: ["Choisir l'approche (expérimentale, théorique, empirique…)", "Décrire les étapes de la méthode", "Justifier les choix"],
    inputs: ["Méthodologies relevées dans le corpus", "Questions de recherche"],
    deliverableLabel: "Description de la méthodologie",
  },
  {
    index: 9,
    key: "architecture",
    title: "Architecture proposée",
    explanation: "Structurez la solution ou le système proposé.",
    tasks: ["Décrire les composants", "Préciser leurs interactions", "Illustrer par un schéma si possible"],
    inputs: ["Méthodologie", "Architecture des travaux proches"],
    deliverableLabel: "Description de l'architecture",
  },
  {
    index: 10,
    key: "design",
    title: "Design expérimental",
    explanation: "Planifiez l'évaluation de votre proposition.",
    tasks: ["Définir les métriques", "Décrire le protocole", "Prévoir les comparaisons et baselines"],
    inputs: ["Méthodologie", "Designs expérimentaux du corpus"],
    deliverableLabel: "Protocole expérimental",
  },
  {
    index: 11,
    key: "resultats",
    title: "Résultats et discussion",
    explanation: "Présentez vos résultats et discutez-les — uniquement des résultats réels, jamais inventés.",
    tasks: ["Organiser les résultats par question", "Interpréter honnêtement", "Comparer aux travaux existants"],
    inputs: ["Résultats obtenus", "Matrice de comparaison"],
    deliverableLabel: "Section résultats et discussion",
  },
  {
    index: 12,
    key: "conclusion",
    title: "Conclusion",
    explanation: "Résumez les apports et ouvrez des perspectives.",
    tasks: ["Résumer les contributions", "Reconnaître les limites", "Proposer des travaux futurs"],
    inputs: ["Résultats", "Limites identifiées"],
    deliverableLabel: "Conclusion rédigée",
  },
  {
    index: 13,
    key: "references",
    title: "Références et citations",
    explanation: "Assemblez votre bibliographie — uniquement des sources réelles du corpus.",
    tasks: ["Sélectionner les références utilisées", "Vérifier les métadonnées", "Choisir le style de citation"],
    inputs: ["Articles du corpus cités", "Liste des références"],
    deliverableLabel: "Bibliographie complète",
  },
  {
    index: 14,
    key: "journal",
    title: "Choix du journal ou de la conférence",
    explanation: "Ciblez une venue adaptée à votre sujet et votre niveau.",
    tasks: ["Lister les venues plausibles", "Vérifier scope et prérequis", "Choisir la cible principale"],
    inputs: ["Sujet et contributions", "Venues présentes dans le corpus"],
    deliverableLabel: "Venue cible choisie",
  },
  {
    index: 15,
    key: "soumission",
    title: "Préparation de la soumission",
    explanation: "Finalisez le manuscrit pour la soumission.",
    tasks: ["Vérifier le format requis", "Relire l'ensemble", "Préparer les éléments annexes"],
    inputs: ["Manuscrit complet", "Consignes de la venue"],
    deliverableLabel: "Manuscrit prêt à soumettre",
  },
];

const EN_TITLES = [
  "Topic definition", "Literature review", "Bibliographic comparison matrix", "Gap identification", "Problem statement",
  "Research questions", "Scientific contributions", "Proposed methodology", "Proposed architecture", "Experimental design",
  "Results and discussion", "Conclusion", "References and citations", "Target venue selection", "Submission preparation",
];

export const STEPS: StepDef[] = FR;

export function stepsForLocale(locale: "fr" | "en"): StepDef[] {
  if (locale === "fr") {
    return FR;
  }

  return FR.map((s, i) => ({ ...s, title: EN_TITLES[i] }));
}
