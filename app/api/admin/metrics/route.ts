import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — métriques agrégées + comptes (FR-52). Le refus non-admin est
// appliqué dans la fonction security definer elle-même (ISO-3).
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.app_metadata?.role !== "admin") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const [{ data: metrics, error: mErr }, { data: users, error: uErr }] = await Promise.all([
    supabase.rpc("admin_platform_metrics"),
    supabase.rpc("admin_list_users"),
  ]);

  if (mErr || uErr) {
    return NextResponse.json({ error: "metrics_failed" }, { status: 500 });
  }

  return NextResponse.json({ metrics, users });
}
