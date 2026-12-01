import { NextResponse, type NextRequest } from "next/server";

import { isOwnedStoragePath } from "@/server/files/pdf";
import { createSupabaseFileStore } from "@/server/files/upload";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET ?path=user_{uid}/... — URL signée 10 min pour tout objet possédé
// (captures, pièces jointes). Préfixe strictement vérifié côté serveur.
export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const path = request.nextUrl.searchParams.get("path");

  if (!isOwnedStoragePath(user.id, path)) {
    return NextResponse.json({ error: "invalid_path" }, { status: 400 });
  }

  const url = await createSupabaseFileStore(supabase)
    .signedUrl(path, 600)
    .catch(() => null);

  if (!url) {
    return NextResponse.json({ error: "sign_failed" }, { status: 502 });
  }

  return NextResponse.redirect(url);
}
