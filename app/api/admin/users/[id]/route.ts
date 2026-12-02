import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST {action: "suspend"|"unsuspend"|"reset"} — gestion des comptes (FR-53).
// Service-role côté serveur uniquement ; rôle admin vérifié avant tout appel.
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  const action = body?.action;

  if (!id || (action !== "suspend" && action !== "unsuspend" && action !== "reset")) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  if (action === "suspend") {
    const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: "876600h" });

    if (error) {
      return NextResponse.json({ error: "suspend_failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, action });
  }

  if (action === "unsuspend") {
    const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: "none" });

    if (error) {
      return NextResponse.json({ error: "unsuspend_failed" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, action });
  }

  // reset — lien de récupération envoyé à l'email du compte cible.
  const { data: target, error: getError } = await admin.auth.admin.getUserById(id);

  if (getError || !target.user?.email) {
    return NextResponse.json({ error: "user_not_found" }, { status: 404 });
  }

  const { error: linkError } = await admin.auth.admin.generateLink({ type: "recovery", email: target.user.email });

  if (linkError) {
    return NextResponse.json({ error: "reset_failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, action });
}
