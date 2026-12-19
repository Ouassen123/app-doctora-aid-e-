import type { NotificationPayload } from "./payloads";
import type { EmailTransport, PushTransport, WhatsAppTransport } from "./channels";

// Transports réels activés par variables d'environnement (dispatch cron).
// Sans la variable correspondante, le transport est null → not_configured.

function formatBody(payload: NotificationPayload): string {
  return `${payload.title}\n\n${payload.body}`;
}

// — Email : Resend (gratuit, https://resend.com — clé API + expéditeur vérifié)
//   RESEND_API_KEY=re_... · RESEND_FROM=onboarding@resend.dev (test) ou domaine validé
export function createEmailTransport(): EmailTransport | null {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "onboarding@resend.dev";

  if (!apiKey) {
    return null;
  }

  return async (to, payload) => {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to, subject: payload.title, text: formatBody(payload) }),
    });

    if (!res.ok) {
      throw new Error(`resend_${res.status}`);
    }
  };
}

// — Web Push : VAPID (web-push npm) — clés générées via `npx web-push generate-vapid-keys`
//   VAPID_PUBLIC_KEY · VAPID_PRIVATE_KEY · VAPID_SUBJECT=mailto:...
export async function createPushTransport(): Promise<PushTransport | null> {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!publicKey || !privateKey) {
    return null;
  }

  const mod = await import("web-push");
  const webpush: typeof mod.default = mod.default ?? (mod as unknown as typeof mod.default);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contact@doctoral-hub.app", publicKey, privateKey);

  return async (subscription, payload) => {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify({ title: payload.title, body: payload.body, url: payload.url ?? "/" }),
    );
  };
}

// — WhatsApp Cloud API (Meta) — compte dev + numéro de test
//   WHATSAPP_ACCESS_TOKEN · WHATSAPP_PHONE_NUMBER_ID
export function createWhatsAppTransport(): WhatsAppTransport | null {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return null;
  }

  return async (to, payload) => {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: formatBody(payload) },
      }),
    });

    if (!res.ok) {
      throw new Error(`whatsapp_${res.status}`);
    }
  };
}
