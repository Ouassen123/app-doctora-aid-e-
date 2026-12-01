import { NextResponse } from "next/server";

import { createCleanupLogger, createSupabaseFileStore, purgeOrphanFiles } from "@/server/files/upload";
import { createArticleRepository } from "@/server/library/repo";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Purge les objets orphelins du seul préfixe user_{uid}/ de l'appelant :
// fichiers présents en storage mais référencés par aucun article.
export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const removed = await purgeOrphanFiles({
      store: createSupabaseFileStore(supabase),
      repo: createArticleRepository(supabase),
      userId: user.id,
      log: createCleanupLogger(supabase),
    });

    return NextResponse.json({ removed: removed.length, paths: removed });
  } catch {
    return NextResponse.json({ error: "cleanup_failed" }, { status: 500 });
  }
}
