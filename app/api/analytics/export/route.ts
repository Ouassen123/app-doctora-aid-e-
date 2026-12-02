import { NextResponse } from "next/server";

import { createAnalyticsRepository, monthlySeries, toCsv, weeklySeries } from "@/server/analytics/service";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — export CSV des seules données de l'utilisateur (FR-51 ; PDF = V1 ult.).
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const repo = createAnalyticsRepository(supabase);
  const dates = await repo.analyzedDates(user.id);

  const rows: string[][] = [];
  rows.push(["section", "cle", "valeur"]);
  for (const w of weeklySeries(dates)) {
    rows.push(["semaine", w.week, String(w.count)]);
  }
  for (const m of monthlySeries(dates)) {
    rows.push(["mois", m.month, String(m.count)]);
  }
  for (const g of await repo.listGaps(user.id)) {
    rows.push(["gap", g.title, g.status]);
  }
  for (const q of await repo.listQuestions(user.id)) {
    rows.push(["question", q.question, q.status]);
  }
  for (const m of await repo.listMilestones(user.id)) {
    rows.push(["jalon", `${m.kind}:${m.value}`, m.reachedAt]);
  }

  const csv = toCsv(rows.slice(1), rows[0]);

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="progression-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
