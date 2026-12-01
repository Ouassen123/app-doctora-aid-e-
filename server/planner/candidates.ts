import type { SupabaseClient } from "@supabase/supabase-js";

import { createArticleRepository } from "@/server/library/repo";
import type { RecommendationCandidate } from "@/server/recommender/v1";

/** Pool de candidats : bibliothèque + flag "lecture en cours" (reprise). */
export function createCandidatesProvider(supabase: SupabaseClient) {
  return async (userId: string): Promise<RecommendationCandidate[]> => {
    const [articles, inProgressRows] = await Promise.all([
      createArticleRepository(supabase).listByUser(userId),
      supabase.from("article_reading_progress").select("article_id").eq("user_id", userId).eq("status", "in_progress"),
    ]);

    const inProgress = new Set(((inProgressRows.data ?? []) as { article_id: string }[]).map((r) => r.article_id));

    return articles.map((a) => ({
      id: a.id,
      title: a.title,
      abstract: a.abstract,
      status: a.status,
      priority: (a.priority as RecommendationCandidate["priority"]) ?? null,
      inProgress: inProgress.has(a.id),
    }));
  };
}
