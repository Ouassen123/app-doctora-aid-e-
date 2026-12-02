import { NextResponse } from "next/server";

import { createAnalyticsRepository, loadAnalytics } from "@/server/analytics/service";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — agrégats complets pour /progression (scopés user, ISO-5).
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const data = await loadAnalytics(createAnalyticsRepository(supabase), user.id);
  const { analyzedDates: _dates, ...rest } = data;

  return NextResponse.json(rest);
}
