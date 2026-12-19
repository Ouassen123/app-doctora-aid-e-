import type { NotificationPayload } from "./payloads";
import type { ChannelName } from "./types";

// Interface commune NotificationChannel (AD-9) — webpush/email en V1,
// whatsapp compilé et désactivé par défaut (FR-46).
// Les transports sont injectables : la livraison réelle s'active par variables
// d'environnement ; sans configuration, send() renvoie {ok:false, not_configured}.

export type Recipient = {
  userId: string;
  email?: string | null;
  phone?: string | null;
  pushSubscriptions?: { endpoint: string; p256dh: string; auth: string }[];
};

export type SendResult = { ok: boolean; reason?: string };

export interface NotificationChannel {
  readonly name: ChannelName;
  /** Le canal exige-t-il un numéro de téléphone à l'activation (FR-46). */
  readonly requiresPhone: boolean;
  /** Le canal est-il activable en V1 (whatsapp = false tant que Meta non validé). */
  readonly activatable: boolean;
  send(recipient: Recipient, payload: NotificationPayload): Promise<SendResult>;
}

export type PushTransport = (subscription: { endpoint: string; p256dh: string; auth: string }, payload: NotificationPayload) => Promise<void>;
export type EmailTransport = (to: string, payload: NotificationPayload) => Promise<void>;
export type WhatsAppTransport = (to: string, payload: NotificationPayload) => Promise<void>;

export class WebPushChannel implements NotificationChannel {
  readonly name = "webpush" as const;
  readonly requiresPhone = false;
  readonly activatable = true;

  constructor(private readonly transport: PushTransport | null) {}

  async send(recipient: Recipient, payload: NotificationPayload): Promise<SendResult> {
    if (!this.transport) {
      return { ok: false, reason: "not_configured" };
    }

    const subs = recipient.pushSubscriptions ?? [];

    if (subs.length === 0) {
      return { ok: false, reason: "no_subscription" };
    }

    for (const sub of subs) {
      await this.transport(sub, payload);
    }

    return { ok: true };
  }
}

export class EmailChannel implements NotificationChannel {
  readonly name = "email" as const;
  readonly requiresPhone = false;
  readonly activatable = true;

  constructor(private readonly transport: EmailTransport | null) {}

  async send(recipient: Recipient, payload: NotificationPayload): Promise<SendResult> {
    if (!this.transport) {
      return { ok: false, reason: "not_configured" };
    }

    if (!recipient.email) {
      return { ok: false, reason: "no_email" };
    }

    await this.transport(recipient.email, payload);
    return { ok: true };
  }
}

/** WhatsApp Cloud API — câblé derrière l'interface commune, désactivé par
 *  défaut (FR-46). Prérequis avant activation :
 *  - Compte Meta Business + numéro WhatsApp Business validé
 *  - Templates de messages approuvés (fenêtre 24 h conforme aux règles Meta)
 *  - WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID configurés
 *  - Consentement utilisateur explicite + numéro avec indicatif pays
 *  Révoquer le consentement suspend immédiatement les envois. */
export class WhatsAppChannel implements NotificationChannel {
  readonly name = "whatsapp" as const;
  readonly requiresPhone = true;
  readonly activatable: boolean;

  constructor(private readonly transport: WhatsAppTransport | null, enabled = false) {
    this.activatable = enabled; // phase V1 ultérieure : WHATSAPP_ENABLED=1 requis
  }

  async send(recipient: Recipient, payload: NotificationPayload): Promise<SendResult> {
    if (!this.activatable) {
      return { ok: false, reason: "disabled_by_default" };
    }

    if (!this.transport) {
      return { ok: false, reason: "not_configured" };
    }

    if (!recipient.phone) {
      return { ok: false, reason: "no_phone" };
    }

    await this.transport(recipient.phone, payload);
    return { ok: true };
  }
}

export type ChannelRegistry = Record<ChannelName, NotificationChannel>;

export function createChannelRegistry(transports?: {
  push?: PushTransport | null;
  email?: EmailTransport | null;
  whatsapp?: WhatsAppTransport | null;
  whatsappEnabled?: boolean;
}): ChannelRegistry {
  return {
    webpush: new WebPushChannel(transports?.push ?? null),
    email: new EmailChannel(transports?.email ?? null),
    whatsapp: new WhatsAppChannel(transports?.whatsapp ?? null, transports?.whatsappEnabled ?? false),
  };
}
