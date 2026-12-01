import { NextResponse, type NextRequest } from "next/server";

import { isPriorityLevel } from "@/server/library/relevance";
import { createArticleRepository } from "@/server/library/repo";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

// PATCH { priority: PriorityLevel | null } — priorité de lecture posée
// manuellement par le propriétaire (FR-17), scopée user_id.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const priority = (body as { priority?: unknown })?.priority ?? null;

  if (priority !== null && !isPriorityLevel(priority)) {
    return NextResponse.json({ error: "invalid_priority" }, { status: 400 });
  }

  try {
    const repo = createArticleRepository(supabase);
    const article = await repo.findById(id, user.id);

    if (!article) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    await repo.updatePriority(id, user.id, priority);
    return NextResponse.json({ priority });
  } catch {
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }
}
