import { describe, expect, it } from "vitest";

import { computeRelevance, isPriorityLevel, PRIORITY_LEVELS } from "@/server/library/relevance";

const THESIS_TITLE = "Modèles de jumeaux numériques pour la simulation contrefactuelle";
const KEYWORDS = ["jumeaux numériques", "simulation contrefactuelle", "apprentissage profond"];

describe("computeRelevance — justification vérifiable", () => {
  it("mot-clé de thèse dans le titre de l'article → niveau élevé + signal cité", () => {
    const result = computeRelevance({
      articleTitle: "Digital twins and counterfactual simulation jumeaux numériques",
      thesisTitle: THESIS_TITLE,
      thesisKeywords: KEYWORDS,
    });

    expect(result.signals.length).toBeGreaterThan(0);
    const keywordSignals = result.signals.filter((s) => s.kind === "keyword" && s.where === "title");
    expect(keywordSignals.length).toBeGreaterThan(0);
    expect(result.level).not.toBeNull();
    expect(PRIORITY_LEVELS).toContain(result.level);
  });

  it("match uniquement dans le résumé → score moindre que dans le titre", () => {
    const inTitle = computeRelevance({
      articleTitle: "Jumeaux numériques appliqués",
      thesisTitle: "",
      thesisKeywords: ["jumeaux"],
    });
    const inAbstract = computeRelevance({
      articleTitle: "Systèmes multi-agents distribués",
      articleAbstract: "Cet article utilise des jumeaux pour modéliser.",
      thesisTitle: "",
      thesisKeywords: ["jumeaux"],
    });

    expect(inTitle.score).toBeGreaterThan(inAbstract.score);
    expect(inAbstract.signals[0].where).toBe("abstract");
  });

  it("termes du titre de thèse (pas mot-clé) → signal thesis_term", () => {
    const result = computeRelevance({
      articleTitle: "Contrefactuelle et causalité en économétrie",
      thesisTitle: THESIS_TITLE,
      thesisKeywords: [],
    });

    expect(result.signals.some((s) => s.kind === "thesis_term" && s.term === "contrefactuelle")).toBe(true);
  });

  it("aucun signal vérifiable → level null, jamais de pertinence inventée", () => {
    const result = computeRelevance({
      articleTitle: "Quantum chromodynamics lattice results",
      articleAbstract: "Non-perturbative gauge field computations.",
      thesisTitle: THESIS_TITLE,
      thesisKeywords: KEYWORDS,
    });

    expect(result.level).toBeNull();
    expect(result.score).toBe(0);
    expect(result.signals).toHaveLength(0);
  });

  it("stop-words exclus : 'de', 'the', 'study' ne produisent pas de signal", () => {
    const result = computeRelevance({
      articleTitle: "The study of de Bruijn sequences",
      thesisTitle: "The study of something",
      thesisKeywords: ["study"],
    });

    expect(result.signals).toHaveLength(0);
    expect(result.level).toBeNull();
  });

  it("mots-clés vides ou profil absent → pas de signal", () => {
    const result = computeRelevance({ articleTitle: "Anything", thesisTitle: null, thesisKeywords: [] });
    expect(result.level).toBeNull();
  });

  it("score cumulatif → les 4 niveaux sont atteignables", () => {
    // 2 mots-clés dans le titre = 2×(2×2) = 8 → essential
    const essential = computeRelevance({
      articleTitle: "Jumeaux numériques et simulation contrefactuelle",
      thesisTitle: "",
      thesisKeywords: ["jumeaux", "numériques", "simulation", "contrefactuelle"],
    });
    expect(essential.level).toBe("essential");

    // 1 mot-clé titre + 1 abstract = 4+2 = 6 → very_relevant
    const very = computeRelevance({
      articleTitle: "Jumeaux appliqués",
      articleAbstract: "avec numériques modèles",
      thesisTitle: "",
      thesisKeywords: ["jumeaux", "numériques"],
    });
    expect(very.level).toBe("very_relevant");
  });
});

describe("isPriorityLevel", () => {
  it("valide les 4 niveaux et null-safe", () => {
    for (const level of PRIORITY_LEVELS) {
      expect(isPriorityLevel(level)).toBe(true);
    }
    expect(isPriorityLevel("urgent")).toBe(false);
    expect(isPriorityLevel(null)).toBe(false);
    expect(isPriorityLevel(3)).toBe(false);
  });
});
