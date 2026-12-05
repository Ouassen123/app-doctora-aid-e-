import frMessages from "@/messages/fr.json";
import enMessages from "@/messages/en.json";
import type { AuthCopy, LandingCopy, Locale, OnboardingCopy, ShellCopy, ShellProfileOverride } from "@/shared/types";

export type MessageCatalog = typeof frMessages;

const catalogs = {
  fr: frMessages,
  en: enMessages,
} as const satisfies Record<Locale, MessageCatalog>;

export const defaultLocale: Locale = "fr";

export function loadMessages(locale: Locale = defaultLocale): MessageCatalog {
  return catalogs[locale] ?? catalogs.fr;
}

export function buildLandingCopy(messages: MessageCatalog): LandingCopy {
  return {
    eyebrow: messages.landing.eyebrow,
    title: messages.landing.title,
    lead: messages.landing.lead,
    primaryCta: messages.landing.primaryCta,
    secondaryCta: messages.landing.secondaryCta,
    highlights: messages.landing.highlights,
    stats: messages.landing.stats,
  };
}

export function buildShellCopy(messages: MessageCatalog, profileOverride?: ShellProfileOverride): ShellCopy {
  return {
    eyebrow: messages.shell.eyebrow,
    title: messages.shell.title,
    description: messages.shell.description,
    status: messages.shell.status,
    profile: {
      ...messages.shell.profile,
      ...Object.fromEntries(Object.entries(profileOverride ?? {}).filter(([, value]) => value !== undefined)),
    },
    themeLabel: messages.shell.themeLabel,
    lightLabel: messages.shell.lightLabel,
    darkLabel: messages.shell.darkLabel,
    signOutLabel: messages.shell.signOutLabel,
    nav: [
      {
        key: "dashboard",
        href: "/dashboard",
        label: messages.nav.dashboard.label,
        description: messages.nav.dashboard.description,
      },
      {
        key: "bibliotheque",
        href: "/bibliotheque",
        label: messages.nav.bibliotheque.label,
        description: messages.nav.bibliotheque.description,
      },
      {
        key: "lecture",
        href: "/lecture",
        label: messages.nav.lecture.label,
        description: messages.nav.lecture.description,
      },
      {
        key: "notebook",
        href: "/notebook",
        label: messages.nav.notebook.label,
        description: messages.nav.notebook.description,
      },
      {
        key: "firstPaper",
        href: "/first-paper",
        label: messages.nav.firstPaper.label,
        description: messages.nav.firstPaper.description,
      },
      {
        key: "progression",
        href: "/progression",
        label: messages.nav.progression.label,
        description: messages.nav.progression.description,
      },
      {
        key: "parametres",
        href: "/parametres",
        label: messages.nav.parametres.label,
        description: messages.nav.parametres.description,
      },
    ],
  };
}

export function buildAuthCopy(messages: MessageCatalog): AuthCopy {
  return messages.auth;
}

export function buildOnboardingCopy(messages: MessageCatalog): OnboardingCopy {
  return messages.onboarding;
}
