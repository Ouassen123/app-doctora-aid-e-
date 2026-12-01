import { NextResponse, type NextRequest } from "next/server";

import { AttachmentError, createAttachmentRepository, detachFile } from "@/server/notes/attachments";
import { createNoteRepository } from "@/server/notes/notes";
import { createSupabaseFileStore } from "@/server/files/upload";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string; attachmentId: string }> };

// DELETE — retire la ligne + l'objet storage (quota libéré), préfixe revérifié.
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id, attachmentId } = await context.params;
  const note = await createNoteRepository(supabase).findById(id, user.id);

  if (!note) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    await detachFile({
      repo: createAttachmentRepository(supabase),
      store: createSupabaseFileStore(supabase),
      userId: user.id,
      id: attachmentId,
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AttachmentError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "not_found" ? 404 : 400 });
    }

    throw error;
  }
}
