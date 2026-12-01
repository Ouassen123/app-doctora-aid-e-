import { AppShell } from "@/components/app-shell";
import { BadgeIA } from "@/components/badge-ia";
import { LibraryAdd } from "@/components/library-add";
import { LibraryList } from "@/components/library-list";
import { LibrarySearch } from "@/components/library-search";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function BibliothequePage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.bibliotheque;

  return (
    <AppShell copy={shell} activeRouteKey="bibliotheque">
      <section className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {page.sources.map((source) => (
            <article key={source.title} className="panel flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-lg font-semibold">{source.title}</p>
                {source.accent ? <BadgeIA>{source.accent}</BadgeIA> : null}
              </div>
              <p className="text-sm leading-6 text-[var(--muted)]">{source.description}</p>
            </article>
          ))}
        </div>

        <LibrarySearch copy={page.search} />

        <LibraryAdd copy={page.add} />

        <LibraryList copy={page.list} priorityLabels={page.detail.priorityLabels} />
      </section>
    </AppShell>
  );
}
