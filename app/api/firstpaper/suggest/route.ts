import { NextResponse, type NextRequest } from "next/server";

import { AIProviderError, getAIProvider, hashPrompt, type SuggestionKind } from "@/server/ai/provider";
import { authedFirstPaper } from "@/server/firstpaper/context";
import { saveSection, StepError } from "@/server/firstpaper/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_KINDS: SuggestionKind[] = ["structure", "summary", "comparison", "style"];

// POST {stepIndex, kind, context, prompt} — suggestion bornée à la structure/
// style (FR-38 : jamais de références, DOI ou résultats générés). Sans provider
// configuré : 501 not_configured — le module fonctionne en manuel (FR-37).
export async function POST(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = (await request.json().catch(() => null)) as {
    stepIndex?: unknown;
    kind?: unknown;
    context?: unknown;
    prompt?: unknown;
  } | null;

  if (
    !body ||
    typeof body.stepIndex !== "number" ||
    typeof body.prompt !== "string" ||
    !body.prompt.trim() ||
    typeof body.kind !== "string" ||
    !ALLOWED_KINDS.includes(body.kind as SuggestionKind)
  ) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const provider = getAIProvider();

  try {
    const suggestion = await provider.suggest({
      kind: body.kind as SuggestionKind,
      context: typeof body.context === "string" ? body.context.slice(0, 20_000) : "",
      prompt: body.prompt.slice(0, 8_000),
    });

    const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);
    const existing = (await ctx.repo.listSections(paper.id, ctx.user.id)).find((s) => s.stepIndex === body.stepIndex);

    const section = await saveSection({
      repo: ctx.repo,
      paperId: paper.id,
      userId: ctx.user.id,
      stepIndex: body.stepIndex,
      deliverable: suggestion.text,
      inputs: existing?.inputs,
      ai: { provider: suggestion.provider, promptHash: hashPrompt(body.prompt) },
    });

    return NextResponse.json({ suggestion, section });
  } catch (error) {
    if (error instanceof AIProviderError) {
      return NextResponse.json({ error: error.code }, { status: 501 });
    }

    if (error instanceof StepError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "locked" ? 423 : 400 });
    }

    throw error;
  }
}
