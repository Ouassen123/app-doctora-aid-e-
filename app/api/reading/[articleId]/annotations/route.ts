import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { AnnotationError, createAnnotation, createAnnotationRepository } from "@/server/reading/annotations";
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

  const annotations = await createAnnotationRepository(ctx.supabase).list(ctx.user.id, ctx.articleId);

  return NextResponse.json({ annotations });
}

// POST {page, category, kind, geometry?, selectedText?, note?} — overlay data ;
// le PDF n'est jamais modifié (AD-10).
export async function POST(request: NextRequest, context: RouteContext) {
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

  try {
    const annotation = await createAnnotation({
      repo: createAnnotationRepository(ctx.supabase),
      userId: ctx.user.id,
      articleId: ctx.articleId,
      input: body as Parameters<typeof createAnnotation>[0]["input"],
    });

    return NextResponse.json({ annotation }, { status: 201 });
  } catch (error) {
    if (error instanceof AnnotationError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
