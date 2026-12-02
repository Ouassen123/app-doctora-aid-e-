import { NextResponse, type NextRequest } from "next/server";

import { authedFirstPaper } from "@/server/firstpaper/context";
import { StepError, validateStep } from "@/server/firstpaper/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {stepIndex} — validation manuelle de l'étape (FR-35 : jamais auto).
export async function POST(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = (await request.json().catch(() => null)) as { stepIndex?: unknown } | null;

  if (!body || typeof body.stepIndex !== "number") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);

  try {
    const section = await validateStep({ repo: ctx.repo, paperId: paper.id, userId: ctx.user.id, stepIndex: body.stepIndex });

    return NextResponse.json({ section });
  } catch (error) {
    if (error instanceof StepError) {
      const status = error.code === "locked" ? 423 : 400;
      return NextResponse.json({ error: error.code }, { status });
    }

    throw error;
  }
}
