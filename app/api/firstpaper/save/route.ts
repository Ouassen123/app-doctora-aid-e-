import { NextResponse, type NextRequest } from "next/server";

import { saveSection, StepError } from "@/server/firstpaper/service";
import { authedFirstPaper } from "@/server/firstpaper/context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {stepIndex, deliverable, inputs?} — sauvegarde de brouillon (autosave).
export async function POST(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = (await request.json().catch(() => null)) as {
    stepIndex?: unknown;
    deliverable?: unknown;
    inputs?: unknown;
  } | null;

  if (!body || typeof body.stepIndex !== "number" || typeof body.deliverable !== "string") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);

  try {
    const section = await saveSection({
      repo: ctx.repo,
      paperId: paper.id,
      userId: ctx.user.id,
      stepIndex: body.stepIndex,
      deliverable: body.deliverable,
      inputs: Array.isArray(body.inputs) ? body.inputs.filter((x): x is string => typeof x === "string") : undefined,
    });

    return NextResponse.json({ section });
  } catch (error) {
    if (error instanceof StepError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "locked" ? 423 : 400 });
    }

    throw error;
  }
}
