import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseFileStore, UploadError } from "@/server/files/upload";
import { isOwnedStoragePath } from "@/server/files/pdf";
import { createArticleRepository } from "@/server/library/repo";
import { AnnotationError, createAnnotationRepository, deleteAnnotation } from "@/server/reading/annotations";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ articleId: string; annotationId: string }> };

// DELETE — supprime l'annotation ; le fichier de capture joint est retiré
// du storage en même temps (libère le quota), préfixe utilisateur revérifié.
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { articleId, annotationId } = await context.params;
  const article = await createArticleRepository(supabase).findById(articleId, user.id);

  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const deleted = await deleteAnnotation({
      repo: createAnnotationRepository(supabase),
      userId: user.id,
      id: annotationId,
    });

    if (deleted.filePath && isOwnedStoragePath(user.id, deleted.filePath)) {
      await createSupabaseFileStore(supabase)
        .remove(deleted.filePath)
        .catch(() => undefined);
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AnnotationError) {
      return NextResponse.json({ error: error.code }, { status: error.code === "not_found" ? 404 : 400 });
    }

    if (error instanceof UploadError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
