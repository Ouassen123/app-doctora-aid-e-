import { AppShell } from "@/components/app-shell";
import { BadgeIA } from "@/components/badge-ia";
import { EmptyState } from "@/components/empty-state";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

const colorClasses = [
  "border-red-400/30 bg-red-500/10 text-red-100",
  "border-emerald-400/30 bg-emerald-500/10 text-emerald-100",
  "border-amber-400/30 bg-amber-500/10 text-amber-100",
  "border-sky-400/30 bg-sky-500/10 text-sky-100",
  "border-violet-400/30 bg-violet-500/10 text-violet-100",
];

export const dynamic = "force-dynamic";

export default async function NotebookPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.notebook;

  return (
    <AppShell copy={shell} activeRouteKey="notebook">
      <section className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-5">
          {page.palette.map((item, index) => (
            <article key={item.title} className={`panel flex flex-col gap-3 p-5 ${colorClasses[index] ?? ""}`}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold">{item.title}</p>
                {index === 4 ? <BadgeIA>Idée originale</BadgeIA> : null}
              </div>
              <p className="text-sm leading-6 text-inherit opacity-90">{item.description}</p>
            </article>
          ))}
        </div>

        <EmptyState title="Notebook prêt pour la rédaction" description={page.hint} actionLabel="Créer une note" actionHref="/notebook" />
      </section>
    </AppShell>
  );
}
