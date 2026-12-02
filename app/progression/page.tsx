import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ProgressionCharts } from "@/components/progression-charts";
import { StatCard } from "@/components/stat-card";
import { createAnalyticsRepository, loadAnalytics } from "@/server/analytics/service";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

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
  const labels = page.labels;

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
          <StatCard label={labels.statAnalyzed} value={String(data.totals.analyzed)} detail={`${data.totals.articles} ${labels.statAnalyzedDetail}`} />
          <StatCard label={labels.statPaper} value={`${data.totals.paperSteps}/15`} detail={labels.statPaperDetail} />
          <StatCard label={labels.statGaps} value={String(data.gaps.length)} detail={labels.statGapsDetail} />
          <StatCard label={labels.statQuestions} value={String(data.questions.length)} detail={labels.statQuestionsDetail} />
        </div>

        <ProgressionCharts weekly={data.weekly} monthly={data.monthly} statuses={data.statuses} themes={data.themes} copy={labels} />

        <div className="grid gap-4 xl:grid-cols-3">
          <section className="panel p-5">
            <h3 className="text-sm font-medium">{labels.milestonesTitle}</h3>
            {data.milestones.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">{labels.milestonesEmpty}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.milestones.map((m) => (
                  <li key={`${m.kind}-${m.value}`} className="flex items-center justify-between rounded-lg border border-[var(--line)] px-3 py-2 text-sm">
                    <span>
                      {m.value} {labels.milestoneLabels[m.kind as keyof typeof labels.milestoneLabels] ?? m.kind}
                    </span>
                    <span className="text-xs text-[var(--muted)]">{new Date(m.reachedAt).toLocaleDateString("fr-FR")}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-5">
            <h3 className="text-sm font-medium">{labels.gapsTitle}</h3>
            {data.gaps.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">{labels.gapsEmpty}</p>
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
            <h3 className="text-sm font-medium">{labels.questionsTitle}</h3>
            {data.questions.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">{labels.questionsEmpty}</p>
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
