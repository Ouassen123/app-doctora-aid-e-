import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ProgressionCharts } from "@/components/progression-charts";
import { StatCard } from "@/components/stat-card";
import { createAnalyticsRepository, loadAnalytics } from "@/server/analytics/service";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

const MILESTONE_LABELS: Record<string, string> = {
  analyzed: "articles analysés",
  paper_step: "étapes FIRST PAPER",
};

export default async function ProgressionPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.progression;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const data = await loadAnalytics(createAnalyticsRepository(supabase), user.id);

  return (
    <AppShell copy={shell} activeRouteKey="progression">
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <a
            href="/api/analytics/export"
            className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-2 text-sm font-medium transition hover:bg-[var(--border)]"
          >
            Exporter en CSV
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Articles analysés" value={String(data.totals.analyzed)} detail={`${data.totals.articles} articles dans la bibliothèque`} />
          <StatCard label="Étapes FIRST PAPER" value={`${data.totals.paperSteps}/15`} detail="Étapes validées manuellement" />
          <StatCard label="Gaps identifiés" value={String(data.gaps.length)} detail="Lacunes scientifiques suivies" />
          <StatCard label="Questions ouvertes" value={String(data.questions.length)} detail="Questions de recherche en cours" />
        </div>

        <ProgressionCharts weekly={data.weekly} monthly={data.monthly} statuses={data.statuses} themes={data.themes} />

        <div className="grid gap-4 xl:grid-cols-3">
          <section className="panel p-5">
            <h3 className="text-sm font-medium">Jalons doctoraux</h3>
            {data.milestones.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">Aucun jalon atteint — les seuils 50/100/150 articles et 5/10/15 étapes FIRST PAPER s'affichent ici.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.milestones.map((m) => (
                  <li key={`${m.kind}-${m.value}`} className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                    <span>
                      {m.value} {MILESTONE_LABELS[m.kind] ?? m.kind}
                    </span>
                    <span className="text-xs text-[var(--muted)]">{new Date(m.reachedAt).toLocaleDateString("fr-FR")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5">
            <h3 className="text-sm font-medium">Gaps de recherche</h3>
            {data.gaps.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">Aucun gap enregistré — les limites relevées dans vos analyses les alimenteront.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.gaps.slice(0, 8).map((g) => (
                  <li key={g.id} className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                    <p className="font-medium">{g.title}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {g.status} {g.articleTitle ? `· ${g.articleTitle.slice(0, 50)}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5">
            <h3 className="text-sm font-medium">Questions de recherche</h3>
            {data.questions.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">Aucune question enregistrée — les questions ouvertes de vos analyses les alimenteront.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.questions.slice(0, 8).map((q) => (
                  <li key={q.id} className="rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                    <p>{q.question}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {q.status} {q.articleTitle ? `· ${q.articleTitle.slice(0, 50)}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </section>
    </AppShell>
  );
}
