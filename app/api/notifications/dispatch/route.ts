import { NextResponse, type NextRequest } from "next/server";

import { createChannelRegistry } from "@/server/notifications/channels";
import { createEmailTransport, createPushTransport, createWhatsAppTransport } from "@/server/notifications/transports";
import { dispatchReminder } from "@/server/notifications/dispatch";
import { createNotificationRepository } from "@/server/notifications/preferences";
import type { ReminderType } from "@/server/notifications/types";
import { createCandidatesProvider } from "@/server/planner/candidates";
import { createDailyRecoRepository, ensureDailyRecommendation } from "@/server/planner/recommendations";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST — dispatch des rappels échus (pg_cron 15 min, AD-7/8, FR-44).
// Protégé par Authorization: Bearer <CRON_SECRET> — jamais appelé par un client.
export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;

  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  const repo = createNotificationRepository(supabase);
  const now = new Date();
  const due = await repo.listDueReminders(now.toISOString());
  const outcomes = [];

  for (const item of due) {
    const outcome = await dispatchReminder(
      {
        repo,
        channels: createChannelRegistry({
          push: await createPushTransport(),
          email: createEmailTransport(),
          whatsapp: createWhatsAppTransport(),
          whatsappEnabled: process.env.WHATSAPP_ENABLED === "1",
        }),
        now,
        isDailyGoalReached: async (userId) => {
          const today = now.toISOString().slice(0, 10);
          const [{ count }, { data: profile }] = await Promise.all([
            supabase
              .from("article_analyses")
              .select("id", { count: "exact", head: true })
              .eq("user_id", userId)
              .gte("analyzed_at", `${today}T00:00:00Z`),
            supabase.from("doctoral_profiles").select("daily_goal").eq("user_id", userId).maybeSingle(),
          ]);

          const goal = (profile as { daily_goal?: number } | null)?.daily_goal ?? 1;
          return (count ?? 0) >= goal;
        },
        ensureRecommendation: async (userId) => {
          const [{ data: profile }, { data: kwRows }] = await Promise.all([
            supabase.from("doctoral_profiles").select("thesis_title").eq("user_id", userId).maybeSingle(),
            supabase.from("thesis_keywords").select("keyword").eq("user_id", userId).order("position", { ascending: true }),
          ]);

          const p = profile as { thesis_title?: string } | null;
          const reco = await ensureDailyRecommendation({
            repo: createDailyRecoRepository(supabase),
            candidates: createCandidatesProvider(supabase),
            userId,
            day: now.toISOString().slice(0, 10),
            thesisTitle: p?.thesis_title,
            keywords: ((kwRows ?? []) as { keyword: string }[]).map((r) => r.keyword),
          });

          if (!reco) {
            return null;
          }

          const { data: article } = await supabase.from("scientific_articles").select("title").eq("id", reco.articleId).eq("user_id", userId).maybeSingle();
          return { title: (article as { title?: string } | null)?.title };
        },
        getEmail: async (userId) => {
          const { data } = await supabase.auth.admin.getUserById(userId);
          return data.user?.email ?? null;
        },
      },
      item.userId,
      item.reminderType as ReminderType,
    );

    outcomes.push(outcome);
  }

  return NextResponse.json({ dispatched: outcomes.length, outcomes });
}
