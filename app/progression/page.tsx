import { AppShell } from "@/components/app-shell";
import { EmptyState } from "@/components/empty-state";
import { StatCard } from "@/components/stat-card";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function ProgressionPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.progression;

  return (
    <AppShell copy={shell} activeRouteKey="progression">
      <section className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {page.metrics.map((metric) => (
            <StatCard key={metric.label} label={metric.label} value={metric.value} detail={metric.detail} />
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
          <EmptyState title="Tableaux de bord à venir" description={page.hint} actionLabel="Ouvrir les paramètres" actionHref="/parametres" />
          <section className="panel p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Graphique</p>
            <div className="mt-4 grid gap-3">
              {[42, 64, 35, 78, 52, 88].map((height, index) => (
                <div key={index} className="flex items-center gap-3">
                  <span className="w-10 text-xs text-[var(--muted)]">S{index + 1}</span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-[var(--surface-soft)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${height}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </AppShell>
  );
}
