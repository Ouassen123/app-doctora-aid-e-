import { NextResponse, type NextRequest } from "next/server";

import { createCleanupLogger, createSupabaseFileStore, getQuotaState, uploadPdfArticle, UploadError } from "@/server/files/upload";
import { createArticleRepository } from "@/server/library/repo";
import { ValidationError } from "@/server/library/validation";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATUS_BY_CODE: Record<string, number> = {
  not_pdf: 415,
  file_too_large: 413,
  quota_exceeded: 413,
  upload_failed: 502,
  invalid_path: 400,
};

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  }

  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file_required" }, { status: 400 });
  }

  const metaRaw = form.get("meta");
  let meta: unknown = {};

  if (typeof metaRaw === "string" && metaRaw.trim()) {
    try {
      meta = JSON.parse(metaRaw);
    } catch {
      return NextResponse.json({ error: "invalid_meta" }, { status: 400 });
    }
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    const repo = createArticleRepository(supabase);
    const store = createSupabaseFileStore(supabase);
    const result = await uploadPdfArticle({
      store,
      repo,
      userId: user.id,
      bytes,
      meta: meta as never,
      log: createCleanupLogger(supabase),
    });

    return NextResponse.json(result, {
      status: result.save.status === "created" || result.save.status === "possible_duplicate" ? 201 : 200,
    });
  } catch (error) {
    if (error instanceof UploadError) {
      const quota = error.code === "quota_exceeded" ? await getQuotaState(createSupabaseFileStore(supabase), user.id).catch(() => null) : null;
      return NextResponse.json({ error: error.code, message: error.message, quota }, { status: STATUS_BY_CODE[error.code] ?? 500 });
    }

    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message, field: error.field }, { status: 400 });
    }

    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
