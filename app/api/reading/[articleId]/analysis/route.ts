import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { AnalysisError, createAnalysisRepository, sanitizeAnswers, saveAnswers } from "@/server/reading/analysis";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string }> };

async function loadContext(context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const { articleId } = await context.params;
  const article = await createArticleRepository(supabase).findById(articleId, user.id);

  if (!article) {
    return { error: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }

  return { supabase, user, articleId };
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const ctx = await loadContext(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const analysis = await createAnalysisRepository(ctx.supabase).find(ctx.user.id, ctx.articleId);

  return NextResponse.json({ analysis });
}

// PUT { answers } — autosave des réponses (FR-21). analyzed_at n'est
// jamais touché ici : la validation passe par POST .../confirm (AD-12).
export async function PUT(request: NextRequest, context: RouteContext) {
  const ctx = await loadContext(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  let answers;

  try {
    answers = sanitizeAnswers((body as { answers?: unknown })?.answers);
  } catch (error) {
    if (error instanceof AnalysisError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }

  const analysis = await saveAnswers({
    repo: createAnalysisRepository(ctx.supabase),
    userId: ctx.user.id,
    articleId: ctx.articleId,
    answers,
  });

  return NextResponse.json({ analysis });
}
