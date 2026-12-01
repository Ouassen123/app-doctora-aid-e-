import type { SupabaseClient } from "@supabase/supabase-js";

export const ANALYSIS_QUESTIONS = [
  "problem",
  "objective",
  "methodology",
  "models",
  "results",
  "limitations",
  "learnings",
  "thesis_use",
  "reusable_ideas",
  "open_questions",
] as const;

export type AnalysisQuestionKey = (typeof ANALYSIS_QUESTIONS)[number];

export type AnalysisAnswer = { text: string; na: boolean };

export type AnalysisAnswers = Partial<Record<AnalysisQuestionKey, AnalysisAnswer>>;

export type AnalysisRow = {
  userId: string;
  articleId: string;
  answers: AnalysisAnswers;
  analyzedAt: string | null;
  updatedAt: string;
};

export type AnalysisRepository = {
  find(userId: string, articleId: string): Promise<AnalysisRow | null>;
  upsert(row: AnalysisRow): Promise<AnalysisRow>;
};

export type ArticleStatusWriter = {
  updateStatus(articleId: string, userId: string, status: string): Promise<void>;
};

export type AnalysisErrorCode = "incomplete" | "invalid_answers";

export class AnalysisError extends Error {
  constructor(public readonly code: AnalysisErrorCode) {
    super(code);
    this.name = "AnalysisError";
  }
}

const MAX_ANSWER_LENGTH = 10000;

function isQuestionKey(key: string): key is AnalysisQuestionKey {
  return (ANALYSIS_QUESTIONS as readonly string[]).includes(key);
}

/** Normalise et valide les réponses entrantes — clés inconnues rejetées. */
export function sanitizeAnswers(input: unknown): AnalysisAnswers {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new AnalysisError("invalid_answers");
  }

  const out: AnalysisAnswers = {};

  for (const [key, value] of Object.entries(input)) {
    if (!isQuestionKey(key)) {
      continue;
    }

    if (typeof value !== "object" || value === null) {
      throw new AnalysisError("invalid_answers");
    }

    const { text, na } = value as { text?: unknown; na?: unknown };

    if (typeof na !== "boolean" || (text != null && typeof text !== "string")) {
      throw new AnalysisError("invalid_answers");
    }

    const trimmed = typeof text === "string" ? text.slice(0, MAX_ANSWER_LENGTH) : "";

    if (!na && trimmed.trim().length === 0) {
      continue; // réponse vide non marquée N/A = pas de réponse
    }

    out[key] = { text: na ? "" : trimmed, na };
  }

  return out;
}

/** Complétion : chaque question a une réponse textuelle OU est marquée N/A. */
export function isAnalysisComplete(answers: AnalysisAnswers): boolean {
  return ANALYSIS_QUESTIONS.every((key) => {
    const answer = answers[key];
    return answer != null && (answer.na || answer.text.trim().length > 0);
  });
}

export function answeredCount(answers: AnalysisAnswers): number {
  return ANALYSIS_QUESTIONS.filter((key) => {
    const answer = answers[key];
    return answer != null && (answer.na || answer.text.trim().length > 0);
  }).length;
}

/** Autosave — analyzedAt n'est JAMAIS modifié ici (AD-12). */
export async function saveAnswers({
  repo,
  userId,
  articleId,
  answers,
  now = new Date(),
}: {
  repo: AnalysisRepository;
  userId: string;
  articleId: string;
  answers: AnalysisAnswers;
  now?: Date;
}): Promise<AnalysisRow> {
  const existing = await repo.find(userId, articleId);
  const iso = now.toISOString();

  return repo.upsert({
    userId,
    articleId,
    answers,
    analyzedAt: existing?.analyzedAt ?? null,
    updatedAt: iso,
  });
}

/** Validation manuelle — seule voie pour poser analyzed_at (FR-21). */
export async function confirmAnalysis({
  repo,
  articles,
  userId,
  articleId,
  now = new Date(),
}: {
  repo: AnalysisRepository;
  articles: ArticleStatusWriter;
  userId: string;
  articleId: string;
  now?: Date;
}): Promise<AnalysisRow> {
  const row = await repo.find(userId, articleId);

  if (!row || !isAnalysisComplete(row.answers)) {
    throw new AnalysisError("incomplete");
  }

  if (row.analyzedAt) {
    return row; // déjà validé : idempotent
  }

  const iso = now.toISOString();
  const next = { ...row, analyzedAt: iso, updatedAt: iso };
  const saved = await repo.upsert(next);
  await articles.updateStatus(articleId, userId, "analyzed");

  return saved;
}

type DbRow = {
  user_id: string;
  article_id: string;
  answers: unknown;
  analyzed_at: string | null;
  updated_at: string;
};

function toRow(db: DbRow): AnalysisRow {
  let answers: AnalysisAnswers = {};

  try {
    answers = sanitizeAnswers(db.answers);
  } catch {
    answers = {};
  }

  return { userId: db.user_id, articleId: db.article_id, answers, analyzedAt: db.analyzed_at, updatedAt: db.updated_at };
}

function toDb(row: AnalysisRow) {
  return { user_id: row.userId, article_id: row.articleId, answers: row.answers, analyzed_at: row.analyzedAt, updated_at: row.updatedAt };
}

export function createAnalysisRepository(supabase: SupabaseClient): AnalysisRepository {
  const table = () => supabase.from("article_analyses");

  return {
    async find(userId, articleId) {
      const { data, error } = await table().select("*").eq("user_id", userId).eq("article_id", articleId).maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as DbRow) : null;
    },
    async upsert(row) {
      const { data, error } = await table().upsert(toDb(row), { onConflict: "user_id,article_id" }).select().single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
  };
}
