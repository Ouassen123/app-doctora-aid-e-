"use client";

import Link from "next/link";
import { useState } from "react";

import type { RelevanceResult, RelevanceSignal } from "@/server/library/relevance";
import type { LibraryArticleRow } from "@/server/library/save-article";
import type { LibraryDetailCopy, PriorityLevelKey } from "@/shared/types";

type ArticleDetailProps = {
  article: LibraryArticleRow;
  authors: string[];
  relevance: RelevanceResult;
  linkedNotes?: { id: string; title: string }[];
  copy: LibraryDetailCopy;
};

const LEVELS: PriorityLevelKey[] = ["essential", "very_relevant", "complementary", "advanced_research"];

const levelTone: Record<PriorityLevelKey, string> = {
  essential: "border-rose-500/50 bg-rose-500/15 text-rose-200",
  very_relevant: "border-amber-500/50 bg-amber-500/15 text-amber-200",
  complementary: "border-sky-500/50 bg-sky-500/15 text-sky-200",
  advanced_research: "border-violet-500/50 bg-violet-500/15 text-violet-200",
};

const provenanceLabels: Record<string, string> = {
  openalex: "OpenAlex",
  crossref: "Crossref",
  semanticscholar: "Semantic Scholar",
  manual: "Manual",
  pdf: "PDF",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <div className="text-sm leading-6">{children}</div>
    </div>
  );
}

function SignalItem({ signal, copy }: { signal: RelevanceSignal; copy: LibraryDetailCopy }) {
  const template = signal.kind === "keyword" ? copy.keywordMatchLabel : copy.thesisMatchLabel;
  const where = signal.where === "title" ? copy.inTitleLabel : copy.inAbstractLabel;

  return (
    <li className="text-xs leading-5 text-[var(--muted)]">
      {template.replace("{term}", signal.term)} <span className="opacity-75">({where})</span>
    </li>
  );
}

export function ArticleDetail({ article, authors, relevance, linkedNotes = [], copy }: ArticleDetailProps) {
  const [priority, setPriority] = useState<string | null>(article.priority);
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);
  const [error, setError] = useState(false);

  async function setLevel(level: string | null) {
    if (saving) {
      return;
    }

    setSaving(true);
    setError(false);
    setSavedTick(false);

    try {
      const response = await fetch(`/api/library/articles/${article.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority: level }),
      });

      if (!response.ok) {
        setError(true);
        return;
      }

      setPriority(level);
      setSavedTick(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href="/bibliotheque" className="inline-block text-xs font-semibold text-[var(--accent)] transition hover:opacity-80">
          {copy.backLabel}
        </Link>
        <Link href={`/lecture/${article.id}`} className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-bold text-[var(--accent-contrast)] transition hover:opacity-90">
          {copy.readLabel}
        </Link>
      </div>

      <div className="panel space-y-5 p-5 sm:p-6">
        <h1 className="text-2xl font-semibold leading-tight tracking-tight">{article.title}</h1>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={copy.authorsLabel}>{authors.length ? authors.join(", ") : <span className="text-[var(--muted)]">{copy.noAuthorsLabel}</span>}</Field>
          <Field label={copy.yearLabel}>{article.year ?? "—"}</Field>
          <Field label={copy.doiLabel}>
            {article.doi ? (
              <a href={`https://doi.org/${article.doi}`} target="_blank" rel="noreferrer" className="font-mono text-[var(--accent)] hover:underline">
                {article.doi}
              </a>
            ) : (
              "—"
            )}
          </Field>
          <Field label={copy.sourceLabel}>
            {article.url ? (
              <a href={article.url} target="_blank" rel="noreferrer" className="text-[var(--accent)] hover:underline">
                {article.source}
              </a>
            ) : (
              article.source
            )}
          </Field>
          <Field label={copy.provenanceLabel}>{provenanceLabels[article.source] ?? article.source}</Field>
          <Field label={copy.addedAtLabel}>{new Date(article.createdAt).toLocaleDateString()}</Field>
          <Field label={copy.statusLabel}>{copy.statusLabels[article.status] ?? article.status}</Field>
          <Field label={copy.fileLabel}>
            {article.filePath ? (
              <a href={`/api/library/articles/${article.id}/file?redirect=1`} target="_blank" rel="noreferrer" className="text-[var(--accent)] hover:underline">
                {copy.openPdfLabel}
              </a>
            ) : (
              "—"
            )}
          </Field>
        </div>

        <Field label={copy.abstractLabel}>
          {article.abstract ? <p className="leading-6">{article.abstract}</p> : <span className="text-[var(--muted)]">{copy.noAbstractLabel}</span>}
        </Field>

        {linkedNotes.length > 0 ? (
          <Field label={copy.linkedNotesLabel}>
            <ul className="space-y-1">
              {linkedNotes.map((n) => (
                <li key={n.id} className="text-sm">
                  <Link href="/notebook" className="text-[var(--accent)] hover:underline">
                    {n.title || "—"}
                  </Link>
                </li>
              ))}
            </ul>
          </Field>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-4 p-5">
          <div>
            <h2 className="text-lg font-semibold">{copy.priorityTitle}</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">{copy.priorityHint}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                disabled={saving}
                onClick={() => setLevel(level)}
                className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  priority === level ? levelTone[level] : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                }`}
              >
                {copy.priorityLabels[level]}
              </button>
            ))}
            {priority ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => setLevel(null)}
                className="rounded-full border border-[var(--line)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] transition hover:opacity-80 disabled:opacity-50"
              >
                ×
              </button>
            ) : null}
          </div>

          {savedTick ? <p className="text-xs font-semibold text-emerald-300">{copy.prioritySavedLabel}</p> : null}
          {error ? (
            <button
              type="button"
              onClick={() => setLevel(priority)}
              className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:opacity-80"
            >
              {copy.priorityErrorLabel} · {copy.retryLabel}
            </button>
          ) : null}
        </div>

        <div className="panel space-y-3 p-5">
          <h2 className="text-lg font-semibold">{copy.relevanceTitle}</h2>
          {relevance.level ? (
            <>
              <p className="text-sm">
                {copy.relevanceSuggestedLabel}{" "}
                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${levelTone[relevance.level as PriorityLevelKey]}`}>
                  {copy.priorityLabels[relevance.level as PriorityLevelKey]}
                </span>
              </p>
              <ul className="space-y-1">
                {relevance.signals.slice(0, 8).map((signal, index) => (
                  <SignalItem key={`${signal.kind}-${signal.term}-${index}`} signal={signal} copy={copy} />
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-[var(--muted)]">{copy.noSignalLabel}</p>
          )}
        </div>
      </div>
    </section>
  );
}
