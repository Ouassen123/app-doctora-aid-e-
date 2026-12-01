"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type { LibraryArticleRow } from "@/server/library/save-article";
import type { LibraryListCopy, PriorityLevelKey } from "@/shared/types";

type LibraryListProps = {
  copy: LibraryListCopy;
  priorityLabels: Record<PriorityLevelKey, string>;
};

const priorityTone: Record<PriorityLevelKey, string> = {
  essential: "border-rose-500/40 bg-rose-500/10 text-rose-200",
  very_relevant: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  complementary: "border-sky-500/40 bg-sky-500/10 text-sky-200",
  advanced_research: "border-violet-500/40 bg-violet-500/10 text-violet-200",
};

export function LibraryList({ copy, priorityLabels }: LibraryListProps) {
  const [articles, setArticles] = useState<LibraryArticleRow[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);

    try {
      const response = await fetch("/api/library/articles");

      if (!response.ok) {
        setError(true);
        return;
      }

      const payload = (await response.json()) as { articles?: LibraryArticleRow[] };
      setArticles(payload.articles ?? []);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="panel space-y-4 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{copy.title}</h2>

      {error ? (
        <button
          type="button"
          onClick={load}
          className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:opacity-80"
        >
          {copy.errorLabel} · {copy.retryLabel}
        </button>
      ) : articles === null ? (
        <p className="text-sm text-[var(--muted)]">{copy.loadingLabel}</p>
      ) : articles.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">{copy.emptyLabel}</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {articles.map((article) => (
            <li key={article.id}>
              <Link href={`/bibliotheque/${article.id}`} className="group flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3 transition">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium transition group-hover:text-[var(--accent)]">{article.title}</span>
                  <span className="mt-0.5 block text-xs text-[var(--muted)]">
                    {[article.year, article.source, article.doi].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {article.filePath ? (
                  <span className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--muted)]">
                    {copy.pdfLabel}
                  </span>
                ) : null}
                {article.possibleDuplicateOf ? (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                    {copy.duplicateHint}
                  </span>
                ) : null}
                {article.priority ? (
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${priorityTone[article.priority as PriorityLevelKey] ?? "border-[var(--line)] text-[var(--muted)]"}`}
                  >
                    {priorityLabels[article.priority as PriorityLevelKey] ?? article.priority}
                  </span>
                ) : null}
                <span className="text-xs font-semibold text-[var(--accent)] opacity-0 transition group-hover:opacity-100">{copy.openLabel} →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
