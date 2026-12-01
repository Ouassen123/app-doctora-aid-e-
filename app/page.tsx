import Link from "next/link";

import { BadgeIA } from "@/components/badge-ia";
import { StatCard } from "@/components/stat-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { buildLandingCopy, loadMessages } from "@/server/i18n";

export default function LandingPage() {
  const messages = loadMessages();
  const landing = buildLandingCopy(messages);

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-5 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[1.75rem] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow)] backdrop-blur">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">DOCTORAL HUB</p>
          <p className="mt-1 text-sm text-[var(--muted)]">{messages.shell.status}</p>
        </div>
        <ThemeToggle
          label={messages.shell.themeLabel}
          lightLabel={messages.shell.lightLabel}
          darkLabel={messages.shell.darkLabel}
        />
      </header>

      <section className="grid flex-1 gap-8 py-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        <div className="space-y-8">
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{landing.eyebrow}</p>
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl" style={{ fontFamily: "var(--font-spectral)" }}>
              {landing.title}
            </h1>
            <p className="max-w-2xl text-base leading-8 text-[var(--muted)] sm:text-lg">{landing.lead}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/connexion" className="gold-ring inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#08111d] transition hover:opacity-90">
              {landing.primaryCta}
            </Link>
            <Link href="/inscription" className="gold-ring inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-5 py-3 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]">
              {landing.secondaryCta}
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {landing.stats.map((stat) => (
              <StatCard key={stat.label} label={stat.label} value={stat.value} detail={stat.detail} />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="panel space-y-6 p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Aperçu</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">{messages.shell.title}</h2>
              </div>
              <BadgeIA>Suggestion IA prête</BadgeIA>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {landing.highlights.map((item) => (
                <article key={item.title} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                  <p className="text-sm font-semibold text-[var(--text)]">{item.title}</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="panel p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Architecture</p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-[var(--muted)]">
              <li>• Next.js App Router + TypeScript</li>
              <li>• Supabase Cloud en région UE</li>
              <li>• PWA installable avec Serwist</li>
              <li>• Interface prête pour l'anglais</li>
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
