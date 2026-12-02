import { NextResponse, type NextRequest } from "next/server";

import { createAnalyticsRepository } from "@/server/analytics/service";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {kind: "gap"|"question", title?|question?, detail?} — saisie manuelle.
export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    kind?: unknown;
    title?: unknown;
    question?: unknown;
    detail?: unknown;
  } | null;

  const repo = createAnalyticsRepository(supabase);

  if (body?.kind === "gap" && typeof body.title === "string" && body.title.trim()) {
    await repo.addGap(user.id, body.title.trim().slice(0, 300), typeof body.detail === "string" ? body.detail.slice(0, 5000) : "");
    return NextResponse.json({ ok: true });
  }

  if (body?.kind === "question" && typeof body.question === "string" && body.question.trim()) {
    await repo.addQuestion(user.id, body.question.trim().slice(0, 500));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "invalid_body" }, { status: 400 });
}
