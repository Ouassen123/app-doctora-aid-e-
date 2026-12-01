"use client";

import { useState } from "react";

import type { LibrarySearchCopy, SearchResultItem } from "@/shared/types";

type SaveArticleButtonProps = {
  item: SearchResultItem;
  copy: LibrarySearchCopy;
};

type SaveState = "idle" | "saving" | "saved" | "already_saved" | "possible_duplicate" | "error";

const stateStyles: Record<Exclude<SaveState, "idle" | "saving">, string> = {
  saved: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  already_saved: "border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)]",
  possible_duplicate: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  error: "border-rose-500/40 bg-rose-500/10 text-rose-200",
};

export function SaveArticleButton({ item, copy }: SaveArticleButtonProps) {
  const [state, setState] = useState<SaveState>("idle");

  async function handleSave() {
    setState("saving");
    const primary = item.sources[0];

    try {
      const response = await fetch("/api/library/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: primary.source,
          sourceId: primary.sourceId,
          doi: item.doi,
          title: item.title,
          authors: item.authors,
          year: item.year,
          abstract: item.abstract,
          url: item.url,
        }),
      });

      if (!response.ok) {
        setState("error");
        return;
      }

      const payload = (await response.json()) as { status?: string };
      setState(payload.status === "already_saved" ? "already_saved" : payload.status === "possible_duplicate" ? "possible_duplicate" : "saved");
    } catch {
      setState("error");
    }
  }

  if (state === "idle" || state === "saving") {
    return (
      <button
        type="button"
        onClick={handleSave}
        disabled={state === "saving"}
        className="gold-ring rounded-full border border-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {state === "saving" ? copy.savingLabel : copy.saveLabel}
      </button>
    );
  }

  const labels: Record<Exclude<SaveState, "idle" | "saving">, string> = {
    saved: copy.savedLabel,
    already_saved: copy.alreadySavedLabel,
    possible_duplicate: copy.possibleDuplicateLabel,
    error: copy.saveErrorLabel,
  };

  if (state === "error") {
    return (
      <button
        type="button"
        onClick={handleSave}
        className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition hover:opacity-80 ${stateStyles.error}`}
      >
        {labels.error} · {copy.retryLabel}
      </button>
    );
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${stateStyles[state]}`}>
      {labels[state]}
    </span>
  );
}
