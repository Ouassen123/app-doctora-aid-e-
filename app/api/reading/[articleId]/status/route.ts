import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createProgressRepository, ProgressError, setStatus } from "@/server/reading/progress";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string }> };

// POST { status } — changement de statut explicite avec dates (FR-20) :
// in_progress (démarrer/reprendre) → started_at ; finished → finished_at.
export async function POST(request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { articleId } = await context.params;
  const article = await createArticleRepository(supabase).findById(articleId, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const status = (body as { status?: unknown })?.status;

  if (status !== "in_progress" && status !== "finished") {
    return NextResponse.json({ error: "invalid_status" }, { status: 400 });
  }

  try {
    const progress = await setStatus({
      repo: createProgressRepository(supabase),
      userId: user.id,
      articleId,
      status,
    });

    return NextResponse.json({ progress });
  } catch (error) {
    if (error instanceof ProgressError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "not_started" ? 409 : 400 });
    }

    throw error;
  }
}
