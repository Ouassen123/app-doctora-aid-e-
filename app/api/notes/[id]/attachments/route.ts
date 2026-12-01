import { NextResponse, type NextRequest } from "next/server";

import { AttachmentError, attachFile, createAttachmentRepository } from "@/server/notes/attachments";
import { createNoteRepository } from "@/server/notes/notes";
import { createSupabaseFileStore } from "@/server/files/upload";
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

export async function GET(_request: NextRequest, context: RouteContext) {
  const ctx = await loadContext(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const attachments = await createAttachmentRepository(ctx.supabase).list(ctx.id, ctx.user.id);

  return NextResponse.json({ attachments });
}

// POST multipart {file} — image ou PDF réel (magic bytes), quota AD-9,
// stocké sous user_{uid}/attachments/ (FR-26).
export async function POST(request: NextRequest, context: RouteContext) {
  const ctx = await loadContext(context);

  if ("error" in ctx) {
    return ctx.error;
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_file" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    const attachment = await attachFile({
      repo: createAttachmentRepository(ctx.supabase),
      store: createSupabaseFileStore(ctx.supabase),
      userId: ctx.user.id,
      noteId: ctx.id,
      bytes,
      fileName: file.name,
    });

    return NextResponse.json({ attachment }, { status: 201 });
  } catch (error) {
    if (error instanceof AttachmentError) {
      const status = error.code === "invalid_file" ? 415 : error.code === "file_too_large" || error.code === "quota_exceeded" ? 413 : 400;

      return NextResponse.json({ error: error.code, quota: error.quota }, { status });
    }

    throw error;
  }
}
