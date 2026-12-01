import { NextResponse, type NextRequest } from "next/server";

import { createNoteRepository, NoteError, updateNote } from "@/server/notes/notes";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

async function authedRepo(context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  const { id } = await context.params;

  return { repo: createNoteRepository(supabase), user, id };
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const ctx = await authedRepo(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const note = await ctx.repo.findById(ctx.id, ctx.user.id);

  if (!note) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({ note });
}

// PATCH {title?, content?, folder?, category?, isFavorite?, isIdea?, isQuestion?, tags?}
// — autosave client ≤ 5 s (FR-23) ; content_text dérivé côté serveur.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const ctx = await authedRepo(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  try {
    const note = await updateNote({ repo: ctx.repo, id: ctx.id, userId: ctx.user.id, patch: body as Parameters<typeof updateNote>[0]["patch"] });

    return NextResponse.json({ note });
  } catch (error) {
    if (error instanceof NoteError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "not_found" ? 404 : 400 });
    }

    throw error;
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const ctx = await authedRepo(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const note = await ctx.repo.findById(ctx.id, ctx.user.id);

  if (!note) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  await ctx.repo.remove(ctx.id, ctx.user.id);

  return NextResponse.json({ deleted: true });
}
