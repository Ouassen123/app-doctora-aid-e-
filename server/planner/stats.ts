import type { SupabaseClient } from "@supabase/supabase-js";

export type ReadingStats = {
  analyzedTotal: number;
  analyzedToday: number;
  analyzedThisWeek: number;
  inProgress: number;
  dailyGoal: number;
  weeklyGoal: number;
  streak: number;
};

export const DEFAULT_DAILY_GOAL = 1;
export const DEFAULT_WEEKLY_GOAL = 5;

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lundi
  return addDays(day, -dow);
}

/** Indicateurs purs — uniquement les articles réellement analysés (FR-8/9) :
 *  jamais les ouvertures de PDF. analyzedDates = liste d'ISO analyzed_at. */
export function computeStats({
  analyzedDates,
  inProgress,
  dailyGoal = DEFAULT_DAILY_GOAL,
  weeklyGoal = DEFAULT_WEEKLY_GOAL,
  today,
}: {
  analyzedDates: string[];
  inProgress: number;
  dailyGoal?: number;
  weeklyGoal?: number;
  today: string;
}): ReadingStats {
  const days = new Set(analyzedDates.map(dayKey));
  const todayKey = dayKey(today);
  const monday = mondayOf(todayKey);

  let analyzedThisWeek = 0;
  for (const d of days) {
    if (d >= monday && d <= todayKey) {
      analyzedThisWeek += 1;
    }
  }

  // Streak : jours consécutifs avec ≥1 analyse validée, en partant d'aujourd'hui
  // (ou d'hier si aujourd'hui n'a encore rien).
  let streak = 0;
  let cursor = days.has(todayKey) ? todayKey : addDays(todayKey, -1);
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return {
    analyzedTotal: analyzedDates.length,
    analyzedToday: days.has(todayKey) ? 1 : 0,
    analyzedThisWeek,
    inProgress,
    dailyGoal,
    weeklyGoal,
    streak,
  };
}

export type StatsRepository = {
  analyzedDates(userId: string): Promise<string[]>;
  inProgressCount(userId: string): Promise<number>;
  goals(userId: string): Promise<{ dailyGoal: number; weeklyGoal: number }>;
  setGoals(userId: string, goals: { dailyGoal: number; weeklyGoal: number }): Promise<void>;
};

export function createStatsRepository(supabase: SupabaseClient): StatsRepository {
  return {
    async analyzedDates(userId) {
      const { data, error } = await supabase.from("article_analyses").select("analyzed_at").eq("user_id", userId).not("analyzed_at", "is", null);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { analyzed_at: string }[]).map((r) => r.analyzed_at);
    },
    async inProgressCount(userId) {
      const { count, error } = await supabase.from("article_reading_progress").select("article_id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "in_progress");

      if (error) {
        throw error;
      }

      return count ?? 0;
    },
    async goals(userId) {
      const { data } = await supabase.from("doctoral_profiles").select("daily_goal, weekly_goal").eq("user_id", userId).maybeSingle();
      const row = data as { daily_goal?: number; weekly_goal?: number } | null;

      return {
        dailyGoal: row?.daily_goal ?? DEFAULT_DAILY_GOAL,
        weeklyGoal: row?.weekly_goal ?? DEFAULT_WEEKLY_GOAL,
      };
    },
    async setGoals(userId, goals) {
      const { error } = await supabase.from("doctoral_profiles").update({ daily_goal: goals.dailyGoal, weekly_goal: goals.weeklyGoal }).eq("user_id", userId);

      if (error) {
        throw error;
      }
    },
  };
}
