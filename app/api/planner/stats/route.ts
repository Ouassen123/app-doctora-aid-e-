import { NextResponse } from "next/server";

import { computeStats, createStatsRepository } from "@/server/planner/stats";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET — indicateurs réels : uniquement les articles analysés (FR-8/9),
// jamais les simples ouvertures de PDF.
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const repo = createStatsRepository(supabase);
  const [analyzedDates, inProgress, goals] = await Promise.all([repo.analyzedDates(user.id), repo.inProgressCount(user.id), repo.goals(user.id)]);

  const stats = computeStats({ analyzedDates, inProgress, dailyGoal: goals.dailyGoal, weeklyGoal: goals.weeklyGoal, today: new Date().toISOString() });

  return NextResponse.json({ stats });
}

// PATCH {dailyGoal, weeklyGoal} — objectifs configurables (FR-8).
export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const { dailyGoal, weeklyGoal } = (body ?? {}) as { dailyGoal?: unknown; weeklyGoal?: unknown };

  if (!Number.isInteger(dailyGoal) || !Number.isInteger(weeklyGoal) || (dailyGoal as number) < 1 || (dailyGoal as number) > 20 || (weeklyGoal as number) < 1 || (weeklyGoal as number) > 100) {
    return NextResponse.json({ error: "invalid_goals" }, { status: 400 });
  }

  await createStatsRepository(supabase).setGoals(user.id, { dailyGoal: dailyGoal as number, weeklyGoal: weeklyGoal as number });

  return NextResponse.json({ updated: true });
}
