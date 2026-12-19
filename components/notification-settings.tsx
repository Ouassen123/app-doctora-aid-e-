"use client";

import { useState } from "react";

import type { MessageCatalog } from "@/server/i18n";
import type { ChannelRow, PreferencesRow, ReminderRow, ReminderType } from "@/server/notifications/types";

type NotifCopy = MessageCatalog["pages"]["notifications"];

type Props = {
  initial: { preferences: PreferencesRow; channels: ChannelRow[]; reminders: ReminderRow[] };
  copy: NotifCopy;
};

export function NotificationSettings({ initial, copy }: Props) {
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
      setError(data.error === "phone_required" ? copy.phoneRequired : copy.saveError);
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

  // Abonnement web push réel : permission navigateur + enregistrement de
  // l'endpoint côté serveur. Refus permission → consentement non activé.
  async function subscribePush(): Promise<boolean> {
    const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (!vapidKey || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      return false;
    }

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      return false;
    }

    const padding = "=".repeat((4 - (vapidKey.length % 4)) % 4);
    const b64 = (vapidKey + padding).replace(/-/g, "+").replace(/_/g, "/");
    const appKey = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: appKey,
    });
    const key = subscription.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

    if (!key.endpoint || !key.keys?.p256dh || !key.keys?.auth) {
      return false;
    }

    const response = await fetch("/api/notifications/push-subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: key.endpoint, p256dh: key.keys.p256dh, auth: key.keys.auth }),
    });

    return response.ok;
  }

  async function unsubscribePush() {
    const registration = await navigator.serviceWorker.ready.catch(() => null);
    const subscription = await registration?.pushManager.getSubscription().catch(() => null);

    if (subscription) {
      await fetch(`/api/notifications/push-subscription?endpoint=${encodeURIComponent(subscription.endpoint)}`, { method: "DELETE" }).catch(() => null);
      await subscription.unsubscribe().catch(() => null);
    }
  }

  return (
    <div className="panel space-y-5 p-6">
      <div>
        <h2 className="text-lg font-semibold">Notifications</h2>
        <p className="text-sm leading-6 text-[var(--muted)]">{copy.description} {copy.timezoneLabel} : {prefs.timezone}.</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{copy.channelsTitle}</h3>
        {(["webpush", "email", "whatsapp"] as const).map((name) => {
          const ch = channelRow(name);
          const activatable = name !== "whatsapp";

          return (
            <label key={name} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
              <span>
                {copy.channelLabels[name as keyof typeof copy.channelLabels]}
                {ch?.enabled && ch.consentAt && (
                  <span className="ml-2 text-xs text-[var(--muted)]">{copy.consentedOn} {new Date(ch.consentAt).toLocaleDateString("fr-FR")}</span>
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

                  if (name === "webpush") {
                    if (e.target.checked) {
                      const ok = await subscribePush().catch(() => false);

                      if (!ok) {
                        setError(copy.saveError);
                        return;
                      }
                    } else {
                      await unsubscribePush();
                    }
                  }

                  await put({ channel: { channel: name, enabled: e.target.checked } });
                }}
                className="h-4 w-4 accent-[var(--accent)]"
              />
            </label>
          );
        })}

        <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
          <span className="shrink-0">{copy.phoneLabel}</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => put({ phone: phone.trim() || null })}
            placeholder={copy.phonePlaceholder}
            className="w-full bg-transparent outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium">{copy.scheduleTitle}</h3>
        {(["recommendation", "goal", "resume", "notes"] as const).map((type) => {
          const r = reminderRow(type);

          return (
            <div key={type} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{copy.typeLabels[type]}</span>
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
        {copy.footnote}
      </p>
    </div>
  );
}
