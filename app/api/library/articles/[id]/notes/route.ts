import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createLinkRepository } from "@/server/notes/links";
import { createNoteRepository } from "@/server/notes/notes";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

// GET — notes liées à cet article (sens inverse du N:N, FR-28).
export async function GET(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const article = await createArticleRepository(supabase).findById(id, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const noteIds = await createLinkRepository(supabase).listNoteIds(id, user.id);
  const notes = createNoteRepository(supabase);
  const linked = await Promise.all(noteIds.map((nid) => notes.findById(nid, user.id)));

  return NextResponse.json({
    notes: linked.filter(Boolean).map((n) => ({ id: n!.id, title: n!.title, isIdea: n!.isIdea, isQuestion: n!.isQuestion, updatedAt: n!.updatedAt })),
  });
}
