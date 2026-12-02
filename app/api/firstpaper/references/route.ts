import { NextResponse, type NextRequest } from "next/server";

import { authedFirstPaper } from "@/server/firstpaper/context";
import { createArticleRepository } from "@/server/library/repo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {articleId} — ajoute une référence réelle du corpus (FR-39).
export async function POST(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = (await request.json().catch(() => null)) as { articleId?: unknown } | null;

  if (!body || typeof body.articleId !== "string") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  // La référence doit exister dans le corpus de l'utilisateur — jamais inventée.
  const articleRepo = createArticleRepository(ctx.supabase);
  const article = await articleRepo.findById(body.articleId, ctx.user.id);

  if (!article) {
    return NextResponse.json({ error: "article_not_found" }, { status: 404 });
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);
  await ctx.repo.addReference(paper.id, ctx.user.id, body.articleId);

  return NextResponse.json({ articleId: body.articleId });
}

// DELETE ?articleId= — retire une référence.
export async function DELETE(request: NextRequest) {
  const ctx = await authedFirstPaper();

  if ("error" in ctx) {
    return ctx.error;
  }

  const articleId = request.nextUrl.searchParams.get("articleId");

  if (!articleId) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const paper = await ctx.repo.getOrCreatePaper(ctx.user.id);
  await ctx.repo.removeReference(paper.id, ctx.user.id, articleId);

  return NextResponse.json({ removed: articleId });
}
