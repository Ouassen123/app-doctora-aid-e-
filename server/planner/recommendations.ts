import type { SupabaseClient } from "@supabase/supabase-js";

import type { PriorityLevel } from "@/server/library/relevance";
import { ENGINE_VERSION, recommendV1, type Recommendation, type RecommendationCandidate, type RecommendationJustification } from "@/server/recommender/v1";

export type DailyRecommendationRow = {
  userId: string;
  day: string;
  articleId: string;
  score: number;
  priority: PriorityLevel | null;
  justification: RecommendationJustification[];
  engine: string;
};

export type DailyRecoRepository = {
  findDay(userId: string, day: string): Promise<DailyRecommendationRow | null>;
  insert(row: DailyRecommendationRow): Promise<DailyRecommendationRow>;
};

export type CandidatesProvider = (userId: string) => Promise<RecommendationCandidate[]>;

/** Reco du jour : matérialisée une fois par jour, déterministe (AD-7). */
export async function ensureDailyRecommendation({
  repo,
  candidates,
  userId,
  day,
  thesisTitle,
  keywords,
}: {
  repo: DailyRecoRepository;
  candidates: CandidatesProvider;
  userId: string;
  day: string;
  thesisTitle?: string | null;
  keywords?: string[];
}): Promise<DailyRecommendationRow | null> {
  const existing = await repo.findDay(userId, day);

  if (existing) {
    return existing;
  }

  const pool = await candidates(userId);
  const rec: Recommendation | null = recommendV1({ candidates: pool, thesisTitle, keywords });

  if (!rec) {
    return null;
  }

  const row: DailyRecommendationRow = {
    userId,
    day,
    articleId: rec.articleId,
    score: rec.score,
    priority: rec.priority,
    justification: rec.justification,
    engine: ENGINE_VERSION,
  };

  try {
    return await repo.insert(row);
  } catch {
    // Course : une autre requête a matérialisé la reco — on relit.
    return repo.findDay(userId, day);
  }
}

type DbRow = {
  user_id: string;
  day: string;
  article_id: string;
  score: number;
  priority: string | null;
  justification: unknown;
  engine: string;
};

function toRow(db: DbRow): DailyRecommendationRow {
  return {
    userId: db.user_id,
    day: db.day,
    articleId: db.article_id,
    score: db.score,
    priority: db.priority as PriorityLevel | null,
    justification: (Array.isArray(db.justification) ? db.justification : []) as RecommendationJustification[],
    engine: db.engine,
  };
}

export function createDailyRecoRepository(supabase: SupabaseClient): DailyRecoRepository {
  const table = () => supabase.from("daily_recommendations");

  return {
    async findDay(userId, day) {
      const { data, error } = await table().select("*").eq("user_id", userId).eq("day", day).maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as DbRow) : null;
    },
    async insert(row) {
      const { data, error } = await table()
        .insert({ user_id: row.userId, day: row.day, article_id: row.articleId, score: row.score, priority: row.priority, justification: row.justification, engine: row.engine })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
  };
}
