import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseFileStore, deleteArticleFile } from "@/server/files/upload";
import { userStoragePrefix } from "@/server/files/pdf";
import { createArticleRepository } from "@/server/library/repo";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGNED_URL_TTL = 600; // 10 min

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const repo = createArticleRepository(supabase);
  const article = await repo.findById(id, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  if (!article.filePath || !article.filePath.startsWith(`${userStoragePrefix(user.id)}/`)) {
    return NextResponse.json({ error: "no_file" }, { status: 404 });
  }

  try {
    const url = await createSupabaseFileStore(supabase).signedUrl(article.filePath, SIGNED_URL_TTL);
    return NextResponse.json({ url, expiresIn: SIGNED_URL_TTL });
  } catch {
    return NextResponse.json({ error: "sign_failed" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const repo = createArticleRepository(supabase);
  const store = createSupabaseFileStore(supabase);

  const article = await repo.findById(id, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // Ne jamais supprimer hors du dossier du propriétaire.
  if (article.filePath && !article.filePath.startsWith(`${userStoragePrefix(user.id)}/`)) {
    return NextResponse.json({ error: "forbidden_path" }, { status: 403 });
  }

  try {
    const removed = await deleteArticleFile({ store, repo, userId: user.id, articleId: id });

    if (!removed) {
      return NextResponse.json({ error: "no_file" }, { status: 404 });
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "delete_failed" }, { status: 500 });
  }
}
