import { describe, expect, it } from "vitest";

import { createChannelRegistry, EmailChannel, WebPushChannel, WhatsAppChannel } from "@/server/notifications/channels";
import { dispatchReminder } from "@/server/notifications/dispatch";
import { buildPayload } from "@/server/notifications/payloads";
import {
  ensureDefaults,
  setChannelConsent,
  updateReminder,
  type NotificationRepository,
} from "@/server/notifications/preferences";
import { DEFAULT_SCHEDULE, nextOccurrence, type ChannelRow, type PreferencesRow, type ReminderRow } from "@/server/notifications/types";

function makeRepo(): NotificationRepository & {
  prefs: Map<string, PreferencesRow>;
  channels: Map<string, ChannelRow>;
  reminders: Map<string, ReminderRow>;
  log: { reminderType: string; channel: string; status: string; skippedReason?: string }[];
} {
  const prefs = new Map<string, PreferencesRow>();
  const channels = new Map<string, ChannelRow>();
  const reminders = new Map<string, ReminderRow>();
  const log: { reminderType: string; channel: string; status: string; skippedReason?: string }[] = [];

  return {
    prefs,
    channels,
    reminders,
    log,
    async getPreferences(userId) {
      return prefs.get(userId) ?? null;
    },
    async upsertPreferences(userId, p) {
      const row: PreferencesRow = { userId, timezone: p.timezone ?? "Africa/Casablanca", phone: p.phone ?? null };
      prefs.set(userId, row);
      return row;
    },
    async listChannels(userId) {
      return [...channels.values()].filter((c) => (c as ChannelRow & { userId?: string }).userId === userId || true);
    },
    async upsertChannel(userId, channel) {
      channels.set(`${userId}:${channel.channel}`, { ...channel });
    },
    async listReminders(userId) {
      return [...reminders.keys()].filter((k) => k.startsWith(`${userId}:`)).map((k) => reminders.get(k)!);
    },
    async upsertReminder(userId, reminder) {
      reminders.set(`${userId}:${reminder.reminderType}`, { ...reminder });
    },
    async listDueReminders() {
      return [];
    },
    async listPushSubscriptions() {
      return [{ endpoint: "https://push.example/x", p256dh: "k", auth: "a" }];
    },
    async savePushSubscription() {},
    async deletePushSubscription() {},
    async logNotification(_userId, entry) {
      log.push(entry);
    },
  };
}

describe("ensureDefaults — 4 horaires par défaut (FR-42)", () => {
  it("crée prefs Africa/Casablanca + 3 canaux + 4 rappels avec next_run_at", async () => {
    const repo = makeRepo();
    const state = await ensureDefaults(repo, "u1");

    expect(state.preferences.timezone).toBe("Africa/Casablanca");
    expect(state.channels.map((c) => c.channel).sort()).toEqual(["email", "webpush", "whatsapp"]);
    expect(state.reminders).toHaveLength(4);
    expect(state.reminders.find((r) => r.reminderType === "recommendation")?.timeOfDay).toBe(DEFAULT_SCHEDULE.recommendation);
    expect(state.reminders.every((r) => r.nextRunAt)).toBe(true);
  });
});

describe("updateReminder", () => {
  it("rejette un format d'heure invalide", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");

    await expect(updateReminder(repo, "u1", "goal", { timeOfDay: "25:99" })).rejects.toMatchObject({ code: "invalid_time" });
  });

  it("modifie l'horaire et replanifie next_run_at", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");
    const r = await updateReminder(repo, "u1", "goal", { timeOfDay: "15:45" });

    expect(r.timeOfDay).toBe("15:45");
    expect(new Date(r.nextRunAt!).getTime()).toBeGreaterThan(Date.now());
  });

  it("rejette un type inconnu", async () => {
    const repo = makeRepo();

    await expect(updateReminder(repo, "u1", "nope" as never, {})).rejects.toMatchObject({ code: "invalid_type" });
  });
});

describe("setChannelConsent — consentement horodaté révocable (FR-45/46)", () => {
  it("activation horodatée, révocation horodatée", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");

    const on = await setChannelConsent(repo, "u1", "email", true);
    expect(on.enabled).toBe(true);
    expect(on.consentAt).toBeTruthy();
    expect(on.revokedAt).toBeNull();

    const off = await setChannelConsent(repo, "u1", "email", false);
    expect(off.enabled).toBe(false);
    expect(off.revokedAt).toBeTruthy();
  });

  it("whatsapp non activable en V1 (FR-46)", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");

    await expect(setChannelConsent(repo, "u1", "whatsapp", true)).rejects.toMatchObject({ code: "channel_not_activatable" });
  });
});

describe("adaptateurs NotificationChannel", () => {
  it("webpush sans transport → not_configured ; sans abonnement → no_subscription", async () => {
    const ch = new WebPushChannel(null);
    expect((await ch.send({ userId: "u" }, buildPayload("goal"))).reason).toBe("not_configured");

    const ch2 = new WebPushChannel(async () => {});
    expect((await ch2.send({ userId: "u", pushSubscriptions: [] }, buildPayload("goal"))).reason).toBe("no_subscription");
    expect((await ch2.send({ userId: "u", pushSubscriptions: [{ endpoint: "e", p256dh: "p", auth: "a" }] }, buildPayload("goal"))).ok).toBe(true);
  });

  it("email sans transport → not_configured ; sans adresse → no_email", async () => {
    const ch = new EmailChannel(null);
    expect((await ch.send({ userId: "u", email: "a@b.c" }, buildPayload("notes"))).reason).toBe("not_configured");

    const ch2 = new EmailChannel(async () => {});
    expect((await ch2.send({ userId: "u" }, buildPayload("notes"))).reason).toBe("no_email");
  });

  it("whatsapp compilé mais désactivé par défaut (FR-46)", async () => {
    const ch = new WhatsAppChannel(async () => {});

    expect(ch.activatable).toBe(false);
    expect(ch.requiresPhone).toBe(true);
    expect((await ch.send({ userId: "u", phone: "+2126" }, buildPayload("goal"))).reason).toBe("disabled_by_default");
  });
});

describe("dispatchReminder — non-redondance (FR-44, AD-7/8)", () => {
  const makeDeps = (repo: ReturnType<typeof makeRepo>, overrides = {}) => ({
    repo,
    channels: createChannelRegistry({ email: async () => {}, push: async () => {} }),
    isDailyGoalReached: async () => false,
    ensureRecommendation: async () => ({ title: "Article X" }),
    getEmail: async () => "a@b.c",
    ...overrides,
  });

  it("objectif atteint → skipped goal_reached, aucun envoi", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");
    await setChannelConsent(repo, "u1", "email", true);

    const out = await dispatchReminder(makeDeps(repo, { isDailyGoalReached: async () => true }), "u1", "goal");

    expect(out.results).toEqual([{ channel: "*", status: "skipped", reason: "goal_reached" }]);
    expect(repo.log.some((l) => l.skippedReason === "goal_reached")).toBe(true);
  });

  it("canal consenti → envoi email loggué 'sent'", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");
    await setChannelConsent(repo, "u1", "email", true);

    const out = await dispatchReminder(makeDeps(repo), "u1", "notes");

    expect(out.results).toEqual([{ channel: "email", status: "sent", reason: undefined }]);
    expect(repo.log.some((l) => l.channel === "email" && l.status === "sent")).toBe(true);
  });

  it("aucun canal consenti → skipped no_channel", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");

    const out = await dispatchReminder(makeDeps(repo), "u1", "notes");

    expect(out.results[0].reason).toBe("no_channel");
  });

  it("rappel recommendation appelle ensureRecommendation (AD-7)", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");
    let called = false;
    const deps = makeDeps(repo, {
      ensureRecommendation: async () => {
        called = true;
        return { title: "T" };
      },
    });

    await dispatchReminder(deps, "u1", "recommendation");
    expect(called).toBe(true);
  });

  it("canal révoqué ignoré ; rappel replanifié", async () => {
    const repo = makeRepo();
    await ensureDefaults(repo, "u1");
    await setChannelConsent(repo, "u1", "email", true);
    await setChannelConsent(repo, "u1", "email", false);

    const out = await dispatchReminder(makeDeps(repo), "u1", "notes");

    expect(out.results[0].reason).toBe("no_channel");
    const r = repo.reminders.get("u1:notes");
    expect(new Date(r!.nextRunAt!).getTime()).toBeGreaterThan(Date.now());
  });
});

describe("nextOccurrence / payloads", () => {
  it("nextOccurrence retourne un instant futur valide", () => {
    const t = nextOccurrence("08:30", "Africa/Casablanca");
    expect(t.getTime()).toBeGreaterThan(Date.now());
  });

  it("payloads FR localisés par type", () => {
    expect(buildPayload("recommendation", { articleTitle: "X" }).body).toContain("X");
    expect(buildPayload("goal").title).toContain("Objectif");
    expect(buildPayload("resume").url).toBe("/bibliotheque");
    expect(buildPayload("notes").url).toBe("/notebook");
  });
});
