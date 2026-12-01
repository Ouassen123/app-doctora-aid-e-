import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createLinkRepository } from "@/server/notes/links";
import { createNoteRepository } from "@/server/notes/notes";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

async function loadContext(context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const { id } = await context.params;
  const note = await createNoteRepository(supabase).findById(id, user.id);

  if (!note) {
    return { error: NextResponse.json({ error: "not_found" }, { status: 404 }) };
  }

  return { supabase, user, id };
}

// GET — articles liés à la note (titres inclus).
export async function GET(_request: NextRequest, context: RouteContext) {
  const ctx = await loadContext(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const links = createLinkRepository(ctx.supabase);
  const articleIds = await links.listArticleIds(ctx.id, ctx.user.id);
  const articles = createArticleRepository(ctx.supabase);
  const linked = await Promise.all(articleIds.map((aid) => articles.findById(aid, ctx.user.id)));

  return NextResponse.json({ articles: linked.filter(Boolean) });
}

// POST {articleId} — lie un article possédé à la note (N:N, idempotent).
export async function POST(request: NextRequest, context: RouteContext) {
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

  const articleId = (body as { articleId?: unknown })?.articleId;

  if (typeof articleId !== "string") {
    return NextResponse.json({ error: "invalid_article" }, { status: 400 });
  }

  const article = await createArticleRepository(ctx.supabase).findById(articleId, ctx.user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await createLinkRepository(ctx.supabase).link(ctx.id, articleId, ctx.user.id);

  return NextResponse.json({ linked: true }, { status: 201 });
}

// DELETE {articleId} — retire le lien.
export async function DELETE(request: NextRequest, context: RouteContext) {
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

  const articleId = (body as { articleId?: unknown })?.articleId;

  if (typeof articleId !== "string") {
    return NextResponse.json({ error: "invalid_article" }, { status: 400 });
  }

  await createLinkRepository(ctx.supabase).unlink(ctx.id, articleId, ctx.user.id);

  return NextResponse.json({ unlinked: true });
}
