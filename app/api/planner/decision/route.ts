import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createCandidatesProvider } from "@/server/planner/candidates";
import { createPlanRepository, PlanError, recordDecision, type PlanDecision } from "@/server/planner/plans";
import { recommendV1 } from "@/server/recommender/v1";
import { getDoctoralProfile } from "@/server/profile";
import { createProgressRepository } from "@/server/reading/progress";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DECISIONS: PlanDecision[] = ["started", "postponed", "completed"];

// POST {articleId, decision} — enregistre la décision du jour (FR-31/32).
// completed → stats recalculées + prochain article suggéré par le même moteur v1.
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { articleId, decision } = (body ?? {}) as { articleId?: unknown; decision?: unknown };

  if (typeof articleId !== "string" || !DECISIONS.includes(decision as PlanDecision)) {
    return NextResponse.json({ error: "invalid_decision" }, { status: 400 });
  }

  const article = await createArticleRepository(supabase).findById(articleId, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const day = new Date().toISOString().slice(0, 10);
    const plan = await recordDecision({
      plans: createPlanRepository(supabase),
      progress: createProgressRepository(supabase),
      userId: user.id,
      articleId,
      day,
      decision: decision as PlanDecision,
    });

    // Après complétion : prochain article suggéré par le même moteur (FR-32).
    let next: { articleId: string; title: string } | null = null;

    if (decision === "completed") {
      const [profile, candidates] = await Promise.all([getDoctoralProfile(), createCandidatesProvider(supabase)(user.id)]);
      const rec = recommendV1({ candidates: candidates.filter((c) => c.id !== articleId), thesisTitle: profile?.thesisTitle, keywords: profile?.keywords });

      if (rec) {
        const nextArticle = candidates.find((c) => c.id === rec.articleId);
        next = { articleId: rec.articleId, title: nextArticle?.title ?? "" };
      }
    }

    return NextResponse.json({ plan, next }, { status: 201 });
  } catch (error) {
    if (error instanceof PlanError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
