import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { AutosaveIndicator } from "@/components/autosave-indicator";
import { BadgeIA } from "@/components/badge-ia";
import { StatCard } from "@/components/stat-card";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.dashboard;
  const quickLinks = shell.nav.filter((item) => item.key !== "dashboard").slice(0, 4);
  const keywords = shell.profile.keywords.slice(0, 6);

  return (
    <AppShell copy={shell} activeRouteKey="dashboard">
      <section className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <AutosaveIndicator label="Accueil synchronisé" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <section className="panel flex flex-col gap-5 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">{shell.profile.eyebrow}</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text)]">{shell.profile.name}</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{shell.profile.role}</p>
              </div>
              <BadgeIA>{shell.profile.verification}</BadgeIA>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Année doctorale</p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">{shell.profile.year}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Fuseau horaire</p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">{shell.profile.timezone}</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Statut du compte</p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">Prêt pour la V1</p>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-[var(--line)] bg-[color-mix(in_srgb,var(--accent)_8%,var(--surface))] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Sujet de thèse</p>
              <p className="mt-2 text-base leading-7 text-[var(--text)]">{shell.profile.thesis}</p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">Mots-clés scientifiques</p>
              <div className="flex flex-wrap gap-2">
                {keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="rounded-full border border-[rgba(212,175,55,0.22)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text)]"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Compte et préférences</p>
                <p className="mt-1 text-sm text-[var(--muted)]">L’espace est isolé par utilisateur et prêt pour les réglages du profil.</p>
              </div>
              <Link href="/parametres" className="gold-ring rounded-full border border-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]">
                Ouvrir les paramètres
              </Link>
            </div>
          </section>

          <section className="panel flex flex-col gap-5 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Navigation connectée</p>
                <h2 className="mt-1 text-xl font-semibold">Accès rapide aux modules</h2>
              </div>
              <BadgeIA>Vue active</BadgeIA>
            </div>

            <div className="space-y-3">
              {quickLinks.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className="gold-ring block rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 transition hover:border-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent)_8%,var(--surface-soft))]"
                >
                  <p className="text-base font-semibold text-[var(--text)]">{item.label}</p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
                </Link>
              ))}
            </div>

            <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">Statut de la session</p>
              <div className="mt-3 grid gap-3 text-sm text-[var(--muted)] sm:grid-cols-2">
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                  <p className="font-medium text-[var(--text)]">Profil isolé</p>
                  <p className="mt-1 leading-6">Les données de recherche restent séparées par utilisateur via RLS.</p>
                </div>
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3">
                  <p className="font-medium text-[var(--text)]">Canaux prêts</p>
                  <p className="mt-1 leading-6">Web Push et email seront branchés avant WhatsApp.</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          {page.kpis.map((kpi) => (
            <StatCard key={kpi.label} label={kpi.label} value={kpi.value} detail={kpi.detail} />
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="panel space-y-5 p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Aujourd'hui</p>
                <h2 className="mt-1 text-xl font-semibold">Objectif de lecture</h2>
              </div>
              <BadgeIA>Suggestion IA du jour</BadgeIA>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-sm font-medium text-[var(--muted)]">Article recommandé</p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">À calculer</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">La première recommandation du jour sera épinglée pour garantir la cohérence avec les rappels.</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-sm font-medium text-[var(--muted)]">First Paper</p>
                <p className="mt-2 text-lg font-semibold text-[var(--text)]">0 / 15 étapes</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Le parcours de publication démarre après la validation du socle.</p>
              </div>
            </div>
            <div className="grid gap-3 rounded-[1.5rem] border border-[var(--line)] bg-[var(--surface-soft)] p-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Priorité</p>
                <p className="mt-2 text-sm font-medium text-[var(--text)]">Lecture quotidienne</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Validation</p>
                <p className="mt-2 text-sm font-medium text-[var(--text)]">Analyse manuelle requise</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">Rappels</p>
                <p className="mt-2 text-sm font-medium text-[var(--text)]">Alignés sur le fuseau</p>
              </div>
            </div>
          </section>

          <section className="panel flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">État rapide</p>
                <h2 className="mt-1 text-xl font-semibold">Flux utilisateur</h2>
              </div>
              <AutosaveIndicator label="Flux synchronisé" />
            </div>
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-sm font-medium text-[var(--muted)]">Lecture du jour</p>
                <p className="mt-2 text-base font-semibold text-[var(--text)]">Un article à lire</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">L'objectif reste configurable au niveau du profil.</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-sm font-medium text-[var(--muted)]">Analyse structurée</p>
                <p className="mt-2 text-base font-semibold text-[var(--text)]">10 questions à compléter</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Chaque réponse doit être renseignée ou marquée N/A.</p>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-sm font-medium text-[var(--muted)]">Navigation</p>
                <p className="mt-2 text-base font-semibold text-[var(--text)]">Accès direct aux modules</p>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Le shell et les liens rapides restent synchronisés avec la structure de l'application.</p>
              </div>
            </div>
          </section>
        </div>
      </section>
    </AppShell>
  );
}
