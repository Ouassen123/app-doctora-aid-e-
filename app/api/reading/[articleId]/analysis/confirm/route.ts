import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { AnalysisError, confirmAnalysis, createAnalysisRepository } from "@/server/reading/analysis";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string }> };

// POST — validation manuelle de l'analyse (FR-21, AD-12). Refus 409 si
// les 10 questions ne sont pas toutes répondues ou marquées N/A.
// Pose analyzed_at et marque l'article status='analyzed'.
export async function POST(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { articleId } = await context.params;
  const articles = createArticleRepository(supabase);
  const article = await articles.findById(articleId, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const analysis = await confirmAnalysis({
      repo: createAnalysisRepository(supabase),
      articles,
      userId: user.id,
      articleId,
    });

    return NextResponse.json({ analysis });
  } catch (error) {
    if (error instanceof AnalysisError) {
      return NextResponse.json({ error: error.code }, { status: 409 });
    }

    throw error;
  }
}
