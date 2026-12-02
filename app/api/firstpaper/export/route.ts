import { NextResponse, type NextRequest } from "next/server";

import { authedFirstPaper } from "@/server/firstpaper/context";
import { buildBibliography, isCitationStyle, loadReferenceSources } from "@/server/firstpaper/export";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?style=apa|mla|chicago|ieee — bibliographie des références réelles.
export async function GET(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const style = request.nextUrl.searchParams.get("style") ?? "apa";

  if (!isCitationStyle(style)) {
    return NextResponse.json({ error: "invalid_style" }, { status: 400 });
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);
  const referenceIds = await ctx.repo.listReferences(paper.id, ctx.user.id);
  const sources = await loadReferenceSources(ctx.supabase, ctx.user.id, referenceIds);

  return NextResponse.json({ style, citations: buildBibliography(sources, style) });
}
