import type { SupabaseClient } from "@supabase/supabase-js";

import {
  CHANNEL_REQUIRES_PHONE,
  CHANNELS,
  DEFAULT_SCHEDULE,
  REMINDER_TYPES,
  nextOccurrence,
  type ChannelName,
  type ChannelRow,
  type PreferencesRow,
  type ReminderRow,
  type ReminderType,
} from "./types";

export type NotificationRepository = {
  getPreferences(userId: string): Promise<PreferencesRow | null>;
  upsertPreferences(userId: string, prefs: { timezone?: string; phone?: string | null }): Promise<PreferencesRow>;
  listChannels(userId: string): Promise<ChannelRow[]>;
  upsertChannel(userId: string, channel: ChannelRow): Promise<void>;
  listReminders(userId: string): Promise<ReminderRow[]>;
  upsertReminder(userId: string, reminder: ReminderRow): Promise<void>;
  listDueReminders(nowIso: string): Promise<{ userId: string; reminderType: string }[]>;
  listPushSubscriptions(userId: string): Promise<{ endpoint: string; p256dh: string; auth: string }[]>;
  savePushSubscription(userId: string, sub: { endpoint: string; p256dh: string; auth: string }): Promise<void>;
  deletePushSubscription(userId: string, endpoint: string): Promise<void>;
  logNotification(userId: string, entry: { reminderType: string; channel: string; status: string; skippedReason?: string }): Promise<void>;
};

export class NotificationError extends Error {
  constructor(public readonly code: "invalid_channel" | "invalid_type" | "invalid_time" | "phone_required" | "channel_not_activatable") {
    super(code);
    this.name = "NotificationError";
  }
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ACTIVATABLE: Record<ChannelName, boolean> = { webpush: true, email: true, whatsapp: false };

/** Garantit prefs + canaux + 4 rappels par défaut (FR-42), idempotent. */
export async function ensureDefaults(repo: NotificationRepository, userId: string): Promise<{
  preferences: PreferencesRow;
  channels: ChannelRow[];
  reminders: ReminderRow[];
}> {
  let preferences = await repo.getPreferences(userId);

  if (!preferences) {
    preferences = await repo.upsertPreferences(userId, {});
  }

  const channels = await repo.listChannels(userId);
  const reminders = await repo.listReminders(userId);

  for (const channel of CHANNELS) {
    if (!channels.some((c) => c.channel === channel)) {
      await repo.upsertChannel(userId, { channel, enabled: false, consentAt: null, revokedAt: null });
    }
  }

  for (const type of REMINDER_TYPES) {
    if (!reminders.some((r) => r.reminderType === type)) {
      const timeOfDay = DEFAULT_SCHEDULE[type];
      await repo.upsertReminder(userId, {
        reminderType: type,
        timeOfDay,
        enabled: true,
        nextRunAt: nextOccurrence(timeOfDay, preferences.timezone).toISOString(),
      });
    }
  }

  return {
    preferences,
    channels: await repo.listChannels(userId),
    reminders: await repo.listReminders(userId),
  };
}

export async function updateReminder(
  repo: NotificationRepository,
  userId: string,
  type: ReminderType,
  patch: { timeOfDay?: string; enabled?: boolean },
): Promise<ReminderRow> {
  if (!REMINDER_TYPES.includes(type)) {
    throw new NotificationError("invalid_type");
  }

  if (patch.timeOfDay !== undefined && !TIME_RE.test(patch.timeOfDay)) {
    throw new NotificationError("invalid_time");
  }

  const prefs = await repo.getPreferences(userId);
  const timezone = prefs?.timezone ?? "Africa/Casablanca";
  const current = (await repo.listReminders(userId)).find((r) => r.reminderType === type);

  const next: ReminderRow = {
    reminderType: type,
    timeOfDay: patch.timeOfDay ?? current?.timeOfDay ?? DEFAULT_SCHEDULE[type],
    enabled: patch.enabled ?? current?.enabled ?? true,
    // Replanifié dans le fuseau courant à chaque changement (FR-42).
    nextRunAt: nextOccurrence(patch.timeOfDay ?? current?.timeOfDay ?? DEFAULT_SCHEDULE[type], timezone).toISOString(),
  };

  await repo.upsertReminder(userId, next);
  return next;
}

/** Consentement horodaté révocable par canal (FR-45) ; téléphone exigé
 *  uniquement pour un canal qui l'exige (FR-46). */
export async function setChannelConsent(
  repo: NotificationRepository,
  userId: string,
  channel: ChannelName,
  enabled: boolean,
): Promise<ChannelRow> {
  if (!CHANNELS.includes(channel)) {
    throw new NotificationError("invalid_channel");
  }

  const activatable = channel === "whatsapp" ? process.env.WHATSAPP_ENABLED === "1" : ACTIVATABLE[channel];

  if (enabled && !activatable) {
    throw new NotificationError("channel_not_activatable");
  }

  const prefs = await repo.getPreferences(userId);

  if (enabled && CHANNEL_REQUIRES_PHONE[channel] && !prefs?.phone) {
    throw new NotificationError("phone_required");
  }

  const now = new Date().toISOString();
  const row: ChannelRow = {
    channel,
    enabled,
    consentAt: enabled ? now : ((await repo.listChannels(userId)).find((c) => c.channel === channel)?.consentAt ?? null),
    revokedAt: enabled ? null : now,
  };

  await repo.upsertChannel(userId, row);
  return row;
}

type DbPrefs = { user_id: string; timezone: string; phone: string | null };
type DbChannel = { channel: string; enabled: boolean; consent_at: string | null; revoked_at: string | null };
type DbReminder = { reminder_type: string; time_of_day: string; enabled: boolean; next_run_at: string | null };

export function createNotificationRepository(supabase: SupabaseClient): NotificationRepository {
  return {
    async getPreferences(userId) {
      const { data, error } = await supabase.from("notification_preferences").select("*").eq("user_id", userId).maybeSingle();

      if (error) {
        throw error;
      }

      const p = data as DbPrefs | null;
      return p ? { userId: p.user_id, timezone: p.timezone, phone: p.phone } : null;
    },
    async upsertPreferences(userId, prefs) {
      const { data, error } = await supabase
        .from("notification_preferences")
        .upsert({ user_id: userId, timezone: prefs.timezone ?? "Africa/Casablanca", phone: prefs.phone ?? null, updated_at: new Date().toISOString() })
        .select()
        .single();

      if (error) {
        throw error;
      }

      const p = data as DbPrefs;
      return { userId: p.user_id, timezone: p.timezone, phone: p.phone };
    },
    async listChannels(userId) {
      const { data, error } = await supabase.from("notification_channels").select("*").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return ((data ?? []) as DbChannel[]).map((c) => ({
        channel: c.channel as ChannelName,
        enabled: c.enabled,
        consentAt: c.consent_at,
        revokedAt: c.revoked_at,
      }));
    },
    async upsertChannel(userId, channel) {
      const { error } = await supabase.from("notification_channels").upsert(
        {
          user_id: userId,
          channel: channel.channel,
          enabled: channel.enabled,
          consent_at: channel.consentAt,
          revoked_at: channel.revokedAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,channel" },
      );

      if (error) {
        throw error;
      }
    },
    async listReminders(userId) {
      const { data, error } = await supabase.from("reminders").select("*").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return ((data ?? []) as DbReminder[]).map((r) => ({
        reminderType: r.reminder_type as ReminderType,
        timeOfDay: r.time_of_day.slice(0, 5),
        enabled: r.enabled,
        nextRunAt: r.next_run_at,
      }));
    },
    async upsertReminder(userId, reminder) {
      const { error } = await supabase.from("reminders").upsert(
        {
          user_id: userId,
          reminder_type: reminder.reminderType,
          time_of_day: reminder.timeOfDay,
          enabled: reminder.enabled,
          next_run_at: reminder.nextRunAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,reminder_type" },
      );

      if (error) {
        throw error;
      }
    },
    async listDueReminders(nowIso) {
      const { data, error } = await supabase.from("reminders").select("user_id, reminder_type").eq("enabled", true).lte("next_run_at", nowIso);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { user_id: string; reminder_type: string }[]).map((r) => ({ userId: r.user_id, reminderType: r.reminder_type }));
    },
    async listPushSubscriptions(userId) {
      const { data, error } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return (data ?? []) as { endpoint: string; p256dh: string; auth: string }[];
    },
    async savePushSubscription(userId, sub) {
      const { error } = await supabase.from("push_subscriptions").upsert({ user_id: userId, ...sub }, { onConflict: "endpoint" });

      if (error) {
        throw error;
      }
    },
    async deletePushSubscription(userId, endpoint) {
      const { error } = await supabase.from("push_subscriptions").delete().eq("user_id", userId).eq("endpoint", endpoint);

      if (error) {
        throw error;
      }
    },
    async logNotification(userId, entry) {
      const { error } = await supabase.from("notification_log").insert({
        user_id: userId,
        reminder_type: entry.reminderType,
        channel: entry.channel,
        status: entry.status,
        skipped_reason: entry.skippedReason ?? null,
      });

      if (error) {
        throw error;
      }
    },
  };
}
