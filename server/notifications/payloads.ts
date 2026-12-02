import type { ReminderType } from "./types";

// Payloads FR localisés (FR-40/41) — titre + corps par type de rappel.

export type NotificationPayload = {
  type: ReminderType;
  title: string;
  body: string;
  url: string;
};

const FR_PAYLOADS: Record<ReminderType, (ctx: { articleTitle?: string }) => Omit<NotificationPayload, "type">> = {
  recommendation: (ctx) => ({
    title: "Recommandation du jour",
    body: ctx.articleTitle ? `Article suggéré : ${ctx.articleTitle}` : "Un article pertinent vous attend.",
    url: "/dashboard",
  }),
  goal: () => ({
    title: "Objectif quotidien",
    body: "Votre objectif de lecture du jour n'est pas encore atteint.",
    url: "/dashboard",
  }),
  resume: (ctx) => ({
    title: "Reprise de lecture",
    body: ctx.articleTitle ? `Reprenez « ${ctx.articleTitle} » là où vous vous êtes arrêté.` : "Une lecture vous attend.",
    url: "/bibliotheque",
  }),
  notes: () => ({
    title: "Carnet de recherche",
    body: "Prenez quelques minutes pour compléter vos notes du jour.",
    url: "/notebook",
  }),
};

export function buildPayload(type: ReminderType, ctx: { articleTitle?: string } = {}): NotificationPayload {
  return { type, ...FR_PAYLOADS[type](ctx) };
}
