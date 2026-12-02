import type { ChannelRegistry, Recipient } from "./channels";
import { buildPayload } from "./payloads";
import type { NotificationRepository } from "./preferences";
import { DEFAULT_SCHEDULE, nextOccurrence, type ReminderType } from "./types";

// Dispatch des rappels échus (FR-43/44, AD-7/8) :
// - objectif du jour atteint → log skipped_reason='goal_reached', aucun envoi
// - reco absente le matin → ensure via callback injecté (AD-7)
// - consentement révoqué → canal ignoré
// - chaque rappel est replanifié à sa prochaine occurrence (fuseau profil)

export type DispatchDeps = {
  repo: NotificationRepository;
  channels: ChannelRegistry;
  /** Articles analysés aujourd'hui vs objectif — injecté pour testabilité. */
  isDailyGoalReached(userId: string): Promise<boolean>;
  /** Garantit la reco du jour (AD-7) ; retourne le titre si présent. */
  ensureRecommendation(userId: string): Promise<{ title?: string } | null>;
  /** Email de l'utilisateur si canal email activé. */
  getEmail?(userId: string): Promise<string | null>;
  now?: Date;
};

export type DispatchOutcome = {
  userId: string;
  reminderType: ReminderType;
  results: { channel: string; status: "sent" | "skipped" | "failed"; reason?: string }[];
};

export async function dispatchReminder(deps: DispatchDeps, userId: string, reminderType: ReminderType): Promise<DispatchOutcome> {
  const { repo, channels } = deps;
  const now = deps.now ?? new Date();
  const prefs = await repo.getPreferences(userId);
  const timezone = prefs?.timezone ?? "Africa/Casablanca";
  const enabledChannels = (await repo.listChannels(userId)).filter((c) => c.enabled && c.consentAt && !c.revokedAt);
  const results: DispatchOutcome["results"] = [];

  // FR-44 : non-redondance — rappels liés à l'objectif sautés si déjà atteint.
  const goalLinked = reminderType === "goal" || reminderType === "recommendation" || reminderType === "resume";

  if (goalLinked && (await deps.isDailyGoalReached(userId))) {
    results.push({ channel: "*", status: "skipped", reason: "goal_reached" });
    await repo.logNotification(userId, { reminderType, channel: "*", status: "skipped", skippedReason: "goal_reached" });
    await reschedule(repo, userId, reminderType, timezone);
    return { userId, reminderType, results };
  }

  // AD-7 : rappel reco → garantit la recommandation du jour.
  let articleTitle: string | undefined;

  if (reminderType === "recommendation") {
    const reco = await deps.ensureRecommendation(userId);
    articleTitle = reco?.title;
  }

  const payload = buildPayload(reminderType, { articleTitle });
  const subs = await repo.listPushSubscriptions(userId);
  const email = deps.getEmail ? await deps.getEmail(userId) : null;
  const recipient: Recipient = { userId, email, phone: prefs?.phone ?? null, pushSubscriptions: subs };

  if (enabledChannels.length === 0) {
    results.push({ channel: "*", status: "skipped", reason: "no_channel" });
    await repo.logNotification(userId, { reminderType, channel: "*", status: "skipped", skippedReason: "no_channel" });
  }

  for (const ch of enabledChannels) {
    const channel = channels[ch.channel];

    try {
      const res = await channel.send(recipient, payload);
      const status = res.ok ? "sent" : "skipped";
      results.push({ channel: ch.channel, status, reason: res.reason });
      await repo.logNotification(userId, { reminderType, channel: ch.channel, status, skippedReason: res.ok ? undefined : res.reason });
    } catch {
      results.push({ channel: ch.channel, status: "failed", reason: "send_error" });
      await repo.logNotification(userId, { reminderType, channel: ch.channel, status: "failed", skippedReason: "send_error" });
    }
  }

  await reschedule(repo, userId, reminderType, timezone, now);
  return { userId, reminderType, results };
}

async function reschedule(repo: NotificationRepository, userId: string, type: ReminderType, timezone: string, from = new Date()) {
  const current = (await repo.listReminders(userId)).find((r) => r.reminderType === type);
  const timeOfDay = current?.timeOfDay ?? DEFAULT_SCHEDULE[type];

  await repo.upsertReminder(userId, {
    reminderType: type,
    timeOfDay,
    enabled: current?.enabled ?? true,
    nextRunAt: nextOccurrence(timeOfDay, timezone, from).toISOString(),
  });
}
