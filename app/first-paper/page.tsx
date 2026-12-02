import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { FirstPaperWorkspace } from "@/components/firstpaper-workspace";
import { stepsForLocale } from "@/server/firstpaper/steps";
import { createFirstPaperRepository, effectiveStatus, TOTAL_STEPS } from "@/server/firstpaper/service";
import { loadMessages } from "@/server/i18n";
import { createArticleRepository } from "@/server/library/repo";
import { loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

export default async function FirstPaperPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.firstPaper;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const paperRepo = createFirstPaperRepository(supabase);
  const paper = await paperRepo.getOrCreatePaper(user.id);
  const rows = await paperRepo.listSections(paper.id, user.id);
  const referenceIds = await paperRepo.listReferences(paper.id, user.id);

  const sections = Array.from({ length: TOTAL_STEPS }, (_, i) => {
    const stepIndex = i + 1;
    const row = rows.find((s) => s.stepIndex === stepIndex);

    return (
      row ?? {
        stepIndex,
        status: effectiveStatus(rows, stepIndex),
        deliverable: "",
        inputs: [],
        aiSuggestion: false,
        aiProvider: null,
        promptHash: null,
        updatedAt: "",
      }
    );
  });

  // Corpus capitalisable : articles analysés + en cours (FR-36).
  const articleRepo = createArticleRepository(supabase);
  const articles = await articleRepo.listByUser(user.id).catch(() => []);
  const corpus = articles
    .filter((a) => a.status === "analyzed" || a.status === "reading" || a.status === "finished")
    .map((a) => ({ id: a.id, title: a.title, status: a.status }));

  const completed = rows.filter((s) => s.status === "completed").length;

  return (
    <AppShell copy={shell} activeRouteKey="firstPaper">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium text-[var(--muted)]">
            {completed}/15
          </span>
        </div>

        <FirstPaperWorkspace
          steps={stepsForLocale("fr")}
          initialSections={sections}
          corpus={corpus}
          initialReferenceIds={referenceIds}
          locale="fr"
        />
      </section>
    </AppShell>
  );
}
