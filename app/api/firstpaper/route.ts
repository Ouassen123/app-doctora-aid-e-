import { NextResponse } from "next/server";

import { authedFirstPaper } from "@/server/firstpaper/context";
import { effectiveStatus, progressOf, TOTAL_STEPS } from "@/server/firstpaper/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — papier + sections effectives + progression + références.
export async function GET() {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);
  const sections = await ctx.repo.listSections(paper.id, ctx.user.id);
  const referenceIds = await ctx.repo.listReferences(paper.id, ctx.user.id);

  return NextResponse.json({
    paper,
    sections: Array.from({ length: TOTAL_STEPS }, (_, i) => {
      const stepIndex = i + 1;
      const row = sections.find((s) => s.stepIndex === stepIndex);

      return row ?? {
        stepIndex,
        status: effectiveStatus(sections, stepIndex),
        deliverable: "",
        inputs: [],
        aiSuggestion: false,
        aiProvider: null,
        promptHash: null,
        updatedAt: "",
      };
    }),
    progress: progressOf(sections),
    referenceIds,
  });
}
