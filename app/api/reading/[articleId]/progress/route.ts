import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createProgressRepository, ProgressError, savePage } from "@/server/reading/progress";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string }> };

function isValidPage(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1;
}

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

  const row = await createProgressRepository(ctx.supabase).find(ctx.user.id, ctx.articleId);

  return NextResponse.json({ progress: row });
}

// PUT { lastPage, pageCount? } — last-write-wins (FR-19). La ligne doit
// exister : la lecture démarre via POST /status explicite (FR-20).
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

  const { lastPage, pageCount } = (body ?? {}) as { lastPage?: unknown; pageCount?: unknown };

  if (!isValidPage(lastPage) || (pageCount != null && !isValidPage(pageCount))) {
    return NextResponse.json({ error: "invalid_page" }, { status: 400 });
  }

  try {
    const progress = await savePage({
      repo: createProgressRepository(ctx.supabase),
      userId: ctx.user.id,
      articleId: ctx.articleId,
      lastPage,
      pageCount: pageCount ?? null,
    });

    return NextResponse.json({ progress });
  } catch (error) {
    if (error instanceof ProgressError) {
      const status = error.code === "not_started" || error.code === "already_finished" ? 409 : 400;

      return NextResponse.json({ error: error.code }, { status });
    }

    throw error;
  }
}
