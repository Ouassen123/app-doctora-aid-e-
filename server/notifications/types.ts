// Notifications intelligentes (FR-40→46, AD-7/8).
// Canaux : webpush + email en V1 ; whatsapp compilé, désactivé par défaut.

export type ChannelName = "webpush" | "email" | "whatsapp";
export type ReminderType = "recommendation" | "goal" | "resume" | "notes";

export const CHANNELS: ChannelName[] = ["webpush", "email", "whatsapp"];
export const REMINDER_TYPES: ReminderType[] = ["recommendation", "goal", "resume", "notes"];

/** Canal exigeant un numéro de téléphone à l'activation (FR-46). */
export const CHANNEL_REQUIRES_PHONE: Record<ChannelName, boolean> = {
  webpush: false,
  email: false,
  whatsapp: true,
};

/** 4 horaires par défaut (FR-42) — fuseau du profil (défaut Africa/Casablanca). */
export const DEFAULT_SCHEDULE: Record<ReminderType, string> = {
  recommendation: "08:30",
  goal: "14:00",
  resume: "20:00",
  notes: "21:00",
};

export type ChannelRow = {
  channel: ChannelName;
  enabled: boolean;
  consentAt: string | null;
  revokedAt: string | null;
};

export type ReminderRow = {
  reminderType: ReminderType;
  timeOfDay: string;
  enabled: boolean;
  nextRunAt: string | null;
};

export type PreferencesRow = {
  userId: string;
  timezone: string;
  phone: string | null;
};

/** Calcule la prochaine occurrence locale→UTC de HH:MM dans le fuseau donné. */
export function nextOccurrence(timeOfDay: string, timezone: string, from = new Date()): Date {
  const [h, m] = timeOfDay.split(":").map(Number);
  // Cherche le prochain instant où l'heure locale dans `timezone` vaut HH:MM.
  // Précision ±1 min : on teste les 48 prochaines heures par pas de 15 min.
  for (let offset = 0; offset <= 48 * 60; offset += 15) {
    const t = new Date(from.getTime() + offset * 60_000);
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(t);

    const hh = Number(parts.find((p) => p.type === "hour")?.value ?? "-1");
    const mm = Number(parts.find((p) => p.type === "minute")?.value ?? "-1");

    if (hh === h && mm >= m && mm < m + 15 && t.getTime() > from.getTime()) {
      return t;
    }
  }

  return new Date(from.getTime() + 24 * 60 * 60_000);
}
