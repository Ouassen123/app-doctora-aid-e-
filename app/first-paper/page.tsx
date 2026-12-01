import { AppShell } from "@/components/app-shell";
import { BadgeIA } from "@/components/badge-ia";
import { StatCard } from "@/components/stat-card";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function FirstPaperPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.firstPaper;

  return (
    <AppShell copy={shell} activeRouteKey="firstPaper">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <BadgeIA>Parcours guidé</BadgeIA>
        </div>

        <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
          <StatCard label="Étapes" value="15" detail="Chaque étape attend une validation avant de passer à la suivante." />
          <StatCard label="Progression" value="0%" detail="Le parcours débute après les modules de lecture et de notebook." />
          <StatCard label="Validation" value="Manuelle" detail="Les étapes ne se complètent jamais automatiquement." />
          <StatCard label="Assistant" value="Prêt" detail="Les futures suggestions IA seront marquées explicitement." />
        </div>

        <div className="panel p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Plan</p>
              <h2 className="mt-1 text-xl font-semibold">Les 15 étapes FIRST PAPER</h2>
            </div>
            <span className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">Étape 1 non commencée</span>
          </div>
          <div className="mt-6 grid gap-3 lg:grid-cols-2">
            {page.steps.map((step, index) => (
              <article key={step} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">{String(index + 1).padStart(2, "0")}</p>
                <p className="mt-2 text-sm leading-6 text-[var(--text)]">{step}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-5 text-sm leading-6 text-[var(--muted)]">
          {page.hint}
        </div>
      </section>
    </AppShell>
  );
}
