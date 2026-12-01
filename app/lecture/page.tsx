import { AppShell } from "@/components/app-shell";
import { AutosaveIndicator } from "@/components/autosave-indicator";
import { BadgeIA } from "@/components/badge-ia";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";

export const dynamic = "force-dynamic";

export default async function LecturePage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.lecture;

  return (
    <AppShell copy={shell} activeRouteKey="lecture">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <AutosaveIndicator label="Lecture synchronisée" />
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="panel flex min-h-[640px] flex-col gap-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">PDF</p>
                <h2 className="mt-1 text-xl font-semibold">Lecteur documentaire</h2>
              </div>
              <BadgeIA>Document en cours</BadgeIA>
            </div>
            <div className="flex flex-1 items-center justify-center rounded-[1.75rem] border border-dashed border-[var(--line)] bg-[var(--surface-soft)] p-8 text-center">
              <div className="max-w-sm space-y-3">
                <p className="text-lg font-semibold text-[var(--text)]">Zone PDF / page / zoom / navigation</p>
                <p className="text-sm leading-6 text-[var(--muted)]">Le vrai lecteur PDF, la sauvegarde de page et la reprise de lecture seront branchés ici dans la phase dédiée.</p>
              </div>
            </div>
          </section>

          <section className="panel flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Analyse</p>
                <h2 className="mt-1 text-xl font-semibold">10 questions structurées</h2>
              </div>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">Fiche prête</span>
            </div>
            <ol className="space-y-3 overflow-auto pr-1">
              {page.analysisQuestions.map((question, index) => (
                <li key={question} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">Question {index + 1}</p>
                  <p className="mt-2 text-sm leading-6 text-[var(--text)]">{question}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </section>
    </AppShell>
  );
}
