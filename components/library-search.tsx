"use client";

import { useState, type FormEvent } from "react";

import { SaveArticleButton } from "@/components/save-article-button";
import type { LibrarySearchCopy, SearchResponse, SourceName } from "@/shared/types";

type LibrarySearchProps = {
  copy: LibrarySearchCopy;
};

const sourceLabels: Record<SourceName, string> = {
  openalex: "OpenAlex",
  crossref: "Crossref",
  semanticscholar: "Semantic Scholar",
};

export function LibrarySearch({ copy }: LibrarySearchProps) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [theme, setTheme] = useState("");
  const [busy, setBusy] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<SearchResponse | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      return;
    }

    setBusy(true);
    setError("");
    setSearched(true);

    const params = new URLSearchParams({ q: trimmed });

    if (source !== "all") {
      params.set("source", source);
    }

    if (yearFrom.trim()) {
      params.set("yearFrom", yearFrom.trim());
    }

    if (yearTo.trim()) {
      params.set("yearTo", yearTo.trim());
    }

    if (theme.trim()) {
      params.set("theme", theme.trim());
    }

    try {
      const response = await fetch(`/api/search?${params.toString()}`);
      const payload = (await response.json().catch(() => null)) as (SearchResponse & { error?: string }) | null;

      if (!response.ok) {
        throw new Error(payload?.error ?? `HTTP ${response.status}`);
      }

      setData(payload);
    } catch (caughtError) {
      setData(null);
      setError(caughtError instanceof Error ? caughtError.message : copy.errorLabel);
    } finally {
      setBusy(false);
    }
  }

  const results = data?.results ?? [];

  return (
    <section className="panel space-y-5 p-6">
      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit}>
        <label className="flex-1 space-y-2">
          <span className="text-sm font-medium text-[var(--text)]">{copy.label}</span>
          <input
            className="gold-ring w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.placeholder}
            type="search"
          />
        </label>
        <button
          type="submit"
          disabled={busy || query.trim().length < 2}
          className="gold-ring inline-flex items-center justify-center self-end rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[#08111d] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? copy.loadingLabel : copy.submitLabel}
        </button>

        <fieldset className="grid gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 sm:grid-cols-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{copy.filtersLabel}</legend>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">{copy.sourceLabel}</span>
            <select
              className="gold-ring w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] outline-none transition focus:border-[var(--accent)]"
              value={source}
              onChange={(event) => setSource(event.target.value)}
            >
              <option value="all">{copy.allSourcesLabel}</option>
              {Object.entries(sourceLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">{copy.yearFromLabel}</span>
            <input
              className="gold-ring w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
              value={yearFrom}
              onChange={(event) => setYearFrom(event.target.value)}
              inputMode="numeric"
              placeholder="2019"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">{copy.yearToLabel}</span>
            <input
              className="gold-ring w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
              value={yearTo}
              onChange={(event) => setYearTo(event.target.value)}
              inputMode="numeric"
              placeholder="2026"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--muted)]">{copy.themeLabel}</span>
            <input
              className="gold-ring w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]"
              value={theme}
              onChange={(event) => setTheme(event.target.value)}
              placeholder={copy.themePlaceholder}
            />
          </label>
        </fieldset>
      </form>

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-100">{copy.errorLabel}</div>
      ) : null}

      {data?.errors.length ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-5 text-amber-100">
          {data.errors.map((sourceError) => `${sourceLabels[sourceError.source]} : ${sourceError.message}`).join(" · ")}
        </div>
      ) : null}

      {busy ? <p className="text-sm text-[var(--muted)]">{copy.loadingLabel}</p> : null}

      {!busy && searched && !error && results.length === 0 ? (
        <p className="text-sm leading-6 text-[var(--muted)]">{copy.emptyLabel}</p>
      ) : null}

      {results.length ? (
        <ul className="space-y-3">
          {results.map((item) => (
            <li key={item.key} className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-base font-semibold leading-6 text-[var(--text)]">{item.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {item.authors.slice(0, 4).join(", ")}
                    {item.authors.length > 4 ? "…" : ""}
                    {item.year ? ` · ${item.year}` : ""}
                  </p>
                  {item.abstract ? <p className="line-clamp-3 text-sm leading-6 text-[var(--muted)]">{item.abstract}</p> : null}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {item.sources.map((sourceRef) => (
                      <span
                        key={`${item.key}-${sourceRef.source}`}
                        className="rounded-full border border-[rgba(212,175,55,0.22)] bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--text)]"
                      >
                        {sourceLabels[sourceRef.source]}
                      </span>
                    ))}
                  </div>
                  {item.doi ? (
                    <p className="text-xs text-[var(--muted)]" style={{ fontFamily: "var(--font-jetbrains)" }}>
                      {copy.doiLabel}: {item.doi}
                    </p>
                  ) : null}
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
                    >
                      {item.url}
                    </a>
                  ) : null}
                  <SaveArticleButton item={item} copy={copy} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
