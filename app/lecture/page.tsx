import Link from "next/link";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { loadMessages } from "@/server/i18n";
import { loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type ProgressJoin = {
  article_id: string;
  status: string;
  last_page: number;
  page_count: number;
  updated_at: string;
  scientific_articles: { title: string; file_path: string | null }[] | null;
};

export default async function LecturePage() {
  const messages = loadMessages();
  const shell = await loadShellCopy(messages);
  const page = messages.pages.lecture;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: rows } = await supabase
    .from("article_reading_progress")
    .select("article_id, status, last_page, page_count, updated_at, scientific_articles(title, file_path)")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const readings = ((rows ?? []) as ProgressJoin[]).map((r) => ({
    articleId: r.article_id,
    status: r.status,
    lastPage: r.last_page,
    pageCount: r.page_count,
    updatedAt: r.updated_at,
    title: r.scientific_articles?.[0]?.title ?? "Sans titre",
    hasPdf: !!r.scientific_articles?.[0]?.file_path,
    percent: r.page_count > 0 ? Math.round((r.last_page / r.page_count) * 100) : 0,
  }));

  const inProgress = readings.filter((r) => r.status === "reading" || r.status === "started");
  const finished = readings.filter((r) => r.status === "finished" || r.status === "analyzed");

  return (
    <AppShell copy={shell} activeRouteKey="lecture">
      <section className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>

        <section className="panel p-5">
          <h2 className="text-lg font-semibold">Reprendre une lecture</h2>
          {inProgress.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
              Aucune lecture en cours — ouvrez un article de votre{" "}
              <Link href="/bibliotheque" className="text-[var(--accent)] underline">
                bibliothèque
              </Link>{" "}
              et lancez la lecture depuis sa fiche.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {inProgress.map((r) => (
                <li key={r.articleId}>
                  <Link
                    href={`/lecture/${r.articleId}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm transition hover:bg-[var(--surface-soft)]"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">{r.title}</span>
                    <span className="shrink-0 text-xs text-[var(--muted)]">
                      p. {r.lastPage}/{r.pageCount || "?"} · {r.percent}%
                    </span>
                    <span className="shrink-0 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent-contrast,#fff)]">Reprendre</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {finished.length > 0 && (
          <section className="panel p-5">
            <h2 className="text-lg font-semibold">Lectures terminées</h2>
            <ul className="mt-4 space-y-2">
              {finished.map((r) => (
                <li key={r.articleId}>
                  <Link
                    href={`/lecture/${r.articleId}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm transition hover:bg-[var(--surface-soft)]"
                  >
                    <span className="min-w-0 flex-1 truncate">{r.title}</span>
                    <span className="shrink-0 text-xs text-emerald-500">{r.status}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </section>
    </AppShell>
  );
}
