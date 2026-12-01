import { NextResponse, type NextRequest } from "next/server";

import { createNote, createNoteRepository, NoteError } from "@/server/notes/notes";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authedRepo() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  return { repo: createNoteRepository(supabase), user };
}

// GET — liste des notes (ou recherche plein texte avec ?q=, scopée user_id).
export async function GET(request: NextRequest) {
  const ctx = await authedRepo();

  if ("error" in ctx) {
    return ctx.error;
  }

  const q = request.nextUrl.searchParams.get("q")?.trim();
  const notes = q ? await ctx.repo.search(ctx.user.id, q) : await ctx.repo.list(ctx.user.id);

  return NextResponse.json({ notes });
}

// POST {title?, content?} — crée une note vide ou avec un premier contenu.
export async function POST(request: NextRequest) {
  const ctx = await authedRepo();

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
    const note = await createNote({
      repo: ctx.repo,
      userId: ctx.user.id,
      title: (body as { title?: unknown })?.title,
      content: (body as { content?: unknown })?.content,
    });

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    if (error instanceof NoteError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
