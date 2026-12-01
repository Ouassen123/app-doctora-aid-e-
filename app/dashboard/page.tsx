import Link from "next/link";

import { AppShell } from "@/components/app-shell";
import { AutosaveIndicator } from "@/components/autosave-indicator";
import { BadgeIA } from "@/components/badge-ia";
import { DailyPlan } from "@/components/daily-plan";
import { loadMessages } from "@/server/i18n";
import { createNoteRepository } from "@/server/notes/notes";
import { createCandidatesProvider } from "@/server/planner/candidates";
import { createDailyRecoRepository, ensureDailyRecommendation } from "@/server/planner/recommendations";
import { computeStats, createStatsRepository } from "@/server/planner/stats";
import { getDoctoralProfile, loadShellCopy } from "@/server/profile";
import { createArticleRepository } from "@/server/library/repo";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.dashboard;
  const quickLinks = shell.nav.filter((item) => item.key !== "dashboard").slice(0, 4);
  const keywords = shell.profile.keywords.slice(0, 6);

  // Données réelles du plan du jour (FR-8/9/11/30) — échoue doucement si non
  // authentifié (le shell redirige de toute façon, mais on garde les fallbacks).
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let stats = { analyzedToday: 0, analyzedThisWeek: 0, inProgress: 0, dailyGoal: 1, weeklyGoal: 5, streak: 0 };
  let reco: { articleId: string; title: string; justification: import("@/server/recommender/v1").RecommendationJustification[] } | null = null;
  let recentNotes: { id: string; title: string; updatedAt: string }[] = [];
  let inProgressReadings: { articleId: string; title: string; lastPage: number; pageCount: number | null }[] = [];

  if (user) {
    const profile = await getDoctoralProfile();
    const statsRepo = createStatsRepository(supabase);
    const [analyzedDates, inProgressCount, goals, notes, progressRows] = await Promise.all([
      statsRepo.analyzedDates(user.id),
      statsRepo.inProgressCount(user.id),
      statsRepo.goals(user.id),
      createNoteRepository(supabase).list(user.id).catch(() => []),
      supabase.from("article_reading_progress").select("article_id, last_page, page_count").eq("user_id", user.id).eq("status", "in_progress").order("last_activity_at", { ascending: false }).limit(5),
    ]);

    stats = computeStats({ analyzedDates, inProgress: inProgressCount, dailyGoal: goals.dailyGoal, weeklyGoal: goals.weeklyGoal, today: new Date().toISOString() });

    const recommendation = await ensureDailyRecommendation({
      repo: createDailyRecoRepository(supabase),
      candidates: createCandidatesProvider(supabase),
      userId: user.id,
      day: new Date().toISOString().slice(0, 10),
      thesisTitle: profile?.thesisTitle,
      keywords: profile?.keywords,
    }).catch(() => null);

    const articles = createArticleRepository(supabase);
    const recoArticle = recommendation ? await articles.findById(recommendation.articleId, user.id) : null;

    reco = recommendation && recoArticle ? { articleId: recommendation.articleId, title: recoArticle.title, justification: recommendation.justification } : null;
    recentNotes = notes.slice(0, 5).map((n) => ({ id: n.id, title: n.title, updatedAt: n.updatedAt }));

    const progressData = (progressRows.data ?? []) as { article_id: string; last_page: number; page_count: number | null }[];
    inProgressReadings = (
      await Promise.all(
        progressData.map(async (p) => {
          const article = await articles.findById(p.article_id, user.id);
          return article ? { articleId: p.article_id, title: article.title, lastPage: p.last_page, pageCount: p.page_count } : null;
        }),
      )
    ).filter(Boolean) as { articleId: string; title: string; lastPage: number; pageCount: number | null }[];
  }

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

        <DailyPlan initialReco={reco} stats={stats} copy={page.planner} />

        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="panel space-y-5 p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Activité récente</p>
                <h2 className="mt-1 text-xl font-semibold">{page.planner.recentNotesTitle}</h2>
              </div>
              <BadgeIA>{shell.profile.verification}</BadgeIA>
            </div>
            <ul className="space-y-2">
              {recentNotes.length === 0 ? (
                <li className="text-sm text-[var(--muted)]">{page.planner.emptyLabel}</li>
              ) : (
                recentNotes.map((note) => (
                  <li key={note.id}>
                    <Link href="/notebook" className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2.5 text-sm transition hover:border-[var(--accent)]">
                      <span className="min-w-0 flex-1 truncate font-semibold">{note.title || "—"}</span>
                      <span className="shrink-0 text-xs text-[var(--muted)]">{new Date(note.updatedAt).toLocaleDateString()}</span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="panel flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--muted)]">Reprise</p>
                <h2 className="mt-1 text-xl font-semibold">{page.planner.inProgressTitle}</h2>
              </div>
              <AutosaveIndicator label="Flux synchronisé" />
            </div>
            <ul className="space-y-2">
              {inProgressReadings.length === 0 ? (
                <li className="text-sm text-[var(--muted)]">{page.planner.emptyLabel}</li>
              ) : (
                inProgressReadings.map((r) => (
                  <li key={r.articleId}>
                    <Link href={`/lecture/${r.articleId}`} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2.5 text-sm transition hover:border-[var(--accent)]">
                      <span className="min-w-0 flex-1 truncate font-semibold">{r.title}</span>
                      <span className="shrink-0 text-xs text-[var(--muted)]">
                        {page.planner.resumeReadingLabel} · {page.planner.pageLabel} {r.lastPage}
                        {r.pageCount ? `/${r.pageCount}` : ""}
                      </span>
                    </Link>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </section>
    </AppShell>
  );
}
