"use client";

import { useState } from "react";

import type { ChannelRow, PreferencesRow, ReminderRow, ReminderType } from "@/server/notifications/types";

type Props = {
  initial: { preferences: PreferencesRow; channels: ChannelRow[]; reminders: ReminderRow[] };
};

const CHANNEL_LABELS: Record<string, string> = {
  webpush: "Web Push",
  email: "Email",
  whatsapp: "WhatsApp (bientôt)",
};

const TYPE_LABELS: Record<ReminderType, string> = {
  recommendation: "Recommandation du jour",
  goal: "Rappel d'objectif",
  resume: "Reprise de lecture",
  notes: "Compléter les notes",
};

export function NotificationSettings({ initial }: Props) {
  const [prefs, setPrefs] = useState(initial.preferences);
  const [channels, setChannels] = useState(initial.channels);
  const [reminders, setReminders] = useState(initial.reminders);
  const [phone, setPhone] = useState(initial.preferences.phone ?? "");
  const [error, setError] = useState("");

  async function put(body: Record<string, unknown>) {
    const response = await fetch("/api/notifications/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);

    if (!response?.ok) {
      const data = response ? ((await response.json().catch(() => ({}))) as { error?: string }) : {};
      setError(data.error === "phone_required" ? "Le numéro est requis pour activer ce canal." : "Erreur de sauvegarde");
      return null;
    }

    setError("");
    const data = (await response.json()) as Props["initial"];
    setPrefs(data.preferences);
    setChannels(data.channels);
    setReminders(data.reminders);
    return data;
  }

  const channelRow = (name: string) => channels.find((c) => c.channel === name);
  const reminderRow = (type: ReminderType) => reminders.find((r) => r.reminderType === type);

  return (
    <div className="panel space-y-5 p-6">
      <div>
        <h2 className="text-lg font-semibold">Notifications</h2>
        <p className="text-sm leading-6 text-[var(--muted)]">Canaux, horaires et types de rappels — chaque réglage est indépendant. Fuseau : {prefs.timezone}.</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">Canaux</h3>
        {(["webpush", "email", "whatsapp"] as const).map((name) => {
          const ch = channelRow(name);
          const activatable = name !== "whatsapp";

          return (
            <label key={name} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
              <span>
                {CHANNEL_LABELS[name]}
                {ch?.enabled && ch.consentAt && (
                  <span className="ml-2 text-xs text-[var(--muted)]">consenti le {new Date(ch.consentAt).toLocaleDateString("fr-FR")}</span>
                )}
              </span>
              <input
                type="checkbox"
                checked={ch?.enabled ?? false}
                disabled={!activatable}
                onChange={async (e) => {
                  if (name === "whatsapp" && e.target.checked && !phone.trim()) {
                    await put({ phone: phone.trim() || undefined });
                  }
                  await put({ channel: { channel: name, enabled: e.target.checked } });
                }}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          );
        })}

        <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
          <span className="shrink-0">Téléphone</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => put({ phone: phone.trim() || null })}
            placeholder="+212600000000"
            className="w-full bg-transparent outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">Horaires des rappels</h3>
        {(["recommendation", "goal", "resume", "notes"] as const).map((type) => {
          const r = reminderRow(type);

          return (
            <div key={type} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{TYPE_LABELS[type]}</span>
              <input
                type="time"
                value={r?.timeOfDay ?? "08:30"}
                onChange={(e) => put({ reminder: { type, timeOfDay: e.target.value } })}
                className="rounded border border-[var(--line)] bg-transparent px-2 py-1"
              />
              <input
                type="checkbox"
                checked={r?.enabled ?? true}
                onChange={(e) => put({ reminder: { type, enabled: e.target.checked } })}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </div>
          );
        })}
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}
      <p className="text-xs leading-5 text-[var(--muted)]">
        Aucun rappel lié à l'objectif n'est envoyé un jour où l'objectif est déjà atteint. Chaque canal exige un consentement explicite et révocable.
      </p>
    </div>
  );
}
