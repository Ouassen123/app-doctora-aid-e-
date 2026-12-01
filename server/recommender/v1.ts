import { computeRelevance, type PriorityLevel } from "@/server/library/relevance";

// Moteur de recommandation v1 — fonction PURE et déterministe (AD-7) :
// mêmes entrées → même sortie, zéro hasard, zéro horloge. Chaque recommandation
// est justifiée par des signaux réels (mots-clés, priorité, reprise) — FR-30/33.

export const ENGINE_VERSION = "v1";

export type RecommendationCandidate = {
  id: string;
  title: string;
  abstract: string | null;
  status: string;
  priority: PriorityLevel | null;
  inProgress: boolean;
};

export type Recommendation = {
  articleId: string;
  score: number;
  priority: PriorityLevel | null;
  justification: RecommendationJustification[];
};

export type RecommendationJustification =
  | { kind: "keyword" | "thesis_term"; term: string; where: "title" | "abstract" }
  | { kind: "priority"; level: PriorityLevel }
  | { kind: "resume_reading" };

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  essential: 40,
  very_relevant: 25,
  complementary: 10,
  advanced_research: 5,
};

const IN_PROGRESS_BONUS = 15;
const PRIORITY_ORDER: Record<PriorityLevel, number> = { essential: 0, very_relevant: 1, complementary: 2, advanced_research: 3 };

export function recommendV1({
  candidates,
  thesisTitle,
  keywords,
}: {
  candidates: RecommendationCandidate[];
  thesisTitle?: string | null;
  keywords?: string[];
}): Recommendation | null {
  // Jamais un article déjà analysé : la métrique reste l'analyse réelle.
  const pool = candidates.filter((c) => c.status !== "analyzed");

  if (pool.length === 0) {
    return null;
  }

  const scored = pool.map((c) => {
    const relevance = computeRelevance({
      articleTitle: c.title,
      articleAbstract: c.abstract,
      thesisTitle,
      thesisKeywords: keywords,
    });

    const justification: RecommendationJustification[] = [...relevance.signals];

    if (c.priority) {
      justification.push({ kind: "priority", level: c.priority });
    }

    if (c.inProgress) {
      justification.push({ kind: "resume_reading" });
    }

    return {
      articleId: c.id,
      title: c.title,
      score: relevance.score + (c.priority ? PRIORITY_WEIGHT[c.priority] : 0) + (c.inProgress ? IN_PROGRESS_BONUS : 0),
      priority: c.priority,
      priorityRank: c.priority ? PRIORITY_ORDER[c.priority] : PRIORITY_LEVEL_LAST,
      justification,
    };
  });

  // Déterministe : score desc → priorité → titre asc → id asc.
  scored.sort((a, b) => b.score - a.score || a.priorityRank - b.priorityRank || a.title.localeCompare(b.title) || a.articleId.localeCompare(b.articleId));

  const best = scored[0];

  return { articleId: best.articleId, score: best.score, priority: best.priority, justification: best.justification };
}

const PRIORITY_LEVEL_LAST = 99;
