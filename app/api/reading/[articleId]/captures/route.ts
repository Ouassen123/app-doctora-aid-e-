import { randomUUID } from "crypto";

import { NextResponse, type NextRequest } from "next/server";

import { IMAGE_EXTENSIONS, IMAGE_MIME, MAX_CAPTURE_BYTES, sniffImageFormat } from "@/server/files/image";
import { evaluateQuota, userStoragePrefix } from "@/server/files/pdf";
import { createSupabaseFileStore, getQuotaState } from "@/server/files/upload";
import { createArticleRepository } from "@/server/library/repo";
import { AnnotationError, createAnnotation, createAnnotationRepository } from "@/server/reading/annotations";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string }> };

// POST multipart {file, page, category, geometry?, note?} — capture image
// stockée sous user_{uid}/captures/ (quota AD-9), annotation overlay créée.
export async function POST(request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { articleId } = await context.params;
  const article = await createArticleRepository(supabase).findById(articleId, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const form = await request.formData().catch(() => null);

  if (!form) {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "missing_file" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffImageFormat(bytes);

  if (!format) {
    return NextResponse.json({ error: "not_image" }, { status: 415 });
  }

  if (bytes.length > MAX_CAPTURE_BYTES) {
    return NextResponse.json({ error: "file_too_large" }, { status: 413 });
  }

  const page = Number(form.get("page"));
  const category = form.get("category");
  const geometryRaw = form.get("geometry");
  const note = form.get("note");

  let geometry: unknown;

  if (typeof geometryRaw === "string" && geometryRaw.length > 0) {
    try {
      geometry = JSON.parse(geometryRaw);
    } catch {
      return NextResponse.json({ error: "invalid_geometry" }, { status: 400 });
    }
  }

  // Quota réel (somme storage) — jamais la taille annoncée par le client
  const store = createSupabaseFileStore(supabase);
  const state = await getQuotaState(store, user.id);
  const quota = evaluateQuota(state.usedBytes, bytes.length, state.quotaBytes);

  if (!quota.allowed) {
    return NextResponse.json({ error: "quota_exceeded", quota }, { status: 413 });
  }

  const filePath = `${userStoragePrefix(user.id)}/captures/${randomUUID()}.${IMAGE_EXTENSIONS[format]}`;
  const uploaded = await store
    .upload(filePath, bytes, IMAGE_MIME[format])
    .then(() => true)
    .catch(() => false);

  if (!uploaded) {
    return NextResponse.json({ error: "upload_failed" }, { status: 502 });
  }

  try {
    const annotation = await createAnnotation({
      repo: createAnnotationRepository(supabase),
      userId: user.id,
      articleId,
      input: {
        page: Number.isInteger(page) ? page : NaN,
        category,
        kind: "capture",
        geometry,
        note: typeof note === "string" ? note : undefined,
        filePath,
      },
    });

    return NextResponse.json({ annotation }, { status: 201 });
  } catch (error) {
    // Compensation : l'objet uploadé ne doit pas devenir orphelin
    await store.remove(filePath).catch(() => undefined);

    if (error instanceof AnnotationError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
