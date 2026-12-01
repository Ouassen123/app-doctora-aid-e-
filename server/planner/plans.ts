import type { SupabaseClient } from "@supabase/supabase-js";

import type { ProgressRepository } from "@/server/reading/progress";
import { setStatus } from "@/server/reading/progress";

export type PlanDecision = "started" | "postponed" | "completed";

export type PlanRow = {
  id: string;
  userId: string;
  articleId: string;
  day: string;
  decision: PlanDecision;
  decidedAt: string;
};

export type PlanRepository = {
  insert(row: { userId: string; articleId: string; day: string; decision: PlanDecision; decidedAt: string }): Promise<PlanRow>;
  latestFor(userId: string, articleId: string, day: string): Promise<PlanRow | null>;
};

export type PlanErrorCode = "invalid_decision";

export class PlanError extends Error {
  constructor(public readonly code: PlanErrorCode) {
    super(code);
    this.name = "PlanError";
  }
}

const DECISIONS: PlanDecision[] = ["started", "postponed", "completed"];

/** Enregistre une décision explicite (FR-31/32) — jamais automatique.
 *  started → statut de lecture in_progress ; completed → lecture terminée. */
export async function recordDecision({
  plans,
  progress,
  userId,
  articleId,
  day,
  decision,
  now = new Date(),
}: {
  plans: PlanRepository;
  progress: ProgressRepository;
  userId: string;
  articleId: string;
  day: string;
  decision: PlanDecision;
  now?: Date;
}): Promise<PlanRow> {
  if (!DECISIONS.includes(decision)) {
    throw new PlanError("invalid_decision");
  }

  const plan = await plans.insert({ userId, articleId, day, decision, decidedAt: now.toISOString() });

  if (decision === "started") {
    await setStatus({ repo: progress, userId, articleId, status: "in_progress", now });
  }

  if (decision === "completed") {
    const existing = await progress.find(userId, articleId);

    if (!existing) {
      await setStatus({ repo: progress, userId, articleId, status: "in_progress", now });
    }

    await setStatus({ repo: progress, userId, articleId, status: "finished", now });
  }

  return plan;
}

type DbRow = {
  id: string;
  user_id: string;
  article_id: string;
  day: string;
  decision: string;
  decided_at: string;
};

function toRow(db: DbRow): PlanRow {
  return { id: db.id, userId: db.user_id, articleId: db.article_id, day: db.day, decision: db.decision as PlanDecision, decidedAt: db.decided_at };
}

export function createPlanRepository(supabase: SupabaseClient): PlanRepository {
  const table = () => supabase.from("reading_plans");

  return {
    async insert(row) {
      const { data, error } = await table()
        .insert({ user_id: row.userId, article_id: row.articleId, day: row.day, decision: row.decision, decided_at: row.decidedAt })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
    async latestFor(userId, articleId, day) {
      const { data, error } = await table()
        .select("*")
        .eq("user_id", userId)
        .eq("article_id", articleId)
        .eq("day", day)
        .order("decided_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as DbRow) : null;
    },
  };
}
