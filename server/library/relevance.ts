import { normalizeTitle } from "@/server/library/validation";

// Pertinence déterministe et justifiable — chaque signal retourné cite le
// terme exact qui a matché (mot-clé de thèse ou terme du titre de thèse) et
// où (titre/résumé de l'article). Aucune pertinence n'est inventée : sans
// signal vérifiable, level = null.

export type PriorityLevel = "essential" | "very_relevant" | "complementary" | "advanced_research";

export const PRIORITY_LEVELS: PriorityLevel[] = ["essential", "very_relevant", "complementary", "advanced_research"];

export type RelevanceSignal = {
  kind: "keyword" | "thesis_term";
  term: string;
  where: "title" | "abstract";
};

export type RelevanceResult = {
  level: PriorityLevel | null;
  score: number;
  signals: RelevanceSignal[];
};

// Mots vides FR/EN courants — exclus des termes de titre de thèse pour
// éviter des « correspondances » non pertinentes (le, des, in, of...).
const STOP_WORDS = new Set([
  "le", "la", "les", "un", "une", "des", "de", "du", "et", "en", "au", "aux", "sur", "dans", "par", "pour", "avec", "ce", "ces", "son", "sa", "ses",
  "the", "a", "an", "of", "in", "on", "for", "and", "to", "with", "by", "from", "at", "as", "is", "are", "its", "their",
  "etude", "analyse", "approche", "study", "analysis", "based", "using",
]);

const MIN_TERM_LENGTH = 3;

function tokens(text: string): Set<string> {
  return new Set(
    normalizeTitle(text)
      .split(" ")
      .filter((token) => token.length >= MIN_TERM_LENGTH && !STOP_WORDS.has(token)),
  );
}

function significantTerms(text: string): string[] {
  return [...tokens(text)];
}

export function computeRelevance(params: {
  articleTitle: string;
  articleAbstract?: string | null;
  thesisTitle?: string | null;
  thesisKeywords?: string[];
}): RelevanceResult {
  const { articleTitle, articleAbstract, thesisTitle, thesisKeywords = [] } = params;
  const titleTokens = tokens(articleTitle);
  const abstractTokens = tokens(articleAbstract ?? "");
  const signals: RelevanceSignal[] = [];
  const seen = new Set<string>();

  // Mots-clés de thèse : match dans le titre (poids 2) puis le résumé (poids 1).
  for (const keyword of thesisKeywords) {
    for (const term of significantTerms(keyword)) {
      const key = `keyword:${term}`;
      if (seen.has(key)) {
        continue;
      }

      if (titleTokens.has(term)) {
        signals.push({ kind: "keyword", term, where: "title" });
        seen.add(key);
      } else if (abstractTokens.has(term)) {
        signals.push({ kind: "keyword", term, where: "abstract" });
        seen.add(key);
      }
    }
  }

  // Termes significatifs du titre de thèse : idem, poids moindre.
  for (const term of significantTerms(thesisTitle ?? "")) {
    const key = `thesis:${term}`;
    if (seen.has(key)) {
      continue;
    }

    if (titleTokens.has(term)) {
      signals.push({ kind: "thesis_term", term, where: "title" });
      seen.add(key);
    } else if (abstractTokens.has(term)) {
      signals.push({ kind: "thesis_term", term, where: "abstract" });
      seen.add(key);
    }
  }

  // keyword title=4 · keyword abstract=2 · thesis_term title=2 · thesis_term abstract=1
  const score = signals.reduce((total, signal) => total + (signal.kind === "keyword" ? 2 : 1) * (signal.where === "title" ? 2 : 1), 0);

  const level =
    score >= 8 ? "essential" : score >= 4 ? "very_relevant" : score >= 2 ? "complementary" : score >= 1 ? "advanced_research" : null;

  return { level, score, signals };
}

export function isPriorityLevel(value: unknown): value is PriorityLevel {
  return typeof value === "string" && (PRIORITY_LEVELS as string[]).includes(value);
}
