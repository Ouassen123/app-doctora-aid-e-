import { NextResponse } from "next/server";

import { createSupabaseFileStore, getQuotaState } from "@/server/files/upload";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const quota = await getQuotaState(createSupabaseFileStore(supabase), user.id);
    return NextResponse.json(quota);
  } catch {
    return NextResponse.json({ error: "quota_failed" }, { status: 500 });
  }
}
