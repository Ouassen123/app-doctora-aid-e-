"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { AnalysisAnswer, AnalysisAnswers, AnalysisQuestionKey } from "@/server/reading/analysis";
import { ANALYSIS_QUESTIONS } from "@/server/reading/analysis";
import type { AnalysisCopy } from "@/shared/types";

type AnalysisSheetProps = {
  articleId: string;
  copy: AnalysisCopy;
};

type SaveState = "idle" | "saving" | "saved" | "error";

const AUTOSAVE_MS = 3000; // ≤ 5 s exigé par FR-21

export function AnalysisSheet({ articleId, copy }: AnalysisSheetProps) {
  const [answers, setAnswers] = useState<AnalysisAnswers>({});
  const [analyzedAt, setAnalyzedAt] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [loaded, setLoaded] = useState(false);
  const [confirmError, setConfirmError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef<AnalysisAnswers>({});

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reading/${articleId}/analysis`)
      .then((r) => (r.ok ? r.json() : { analysis: null }))
      .then((data) => {
        if (cancelled) {
          return;
        }

        const initial = data.analysis?.answers ?? {};
        setAnswers(initial);
        latest.current = initial;
        setAnalyzedAt(data.analysis?.analyzedAt ?? null);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded(true);
        }
      });

    return () => {
      cancelled = true;
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, [articleId]);

  const persist = useCallback(
    (snapshot: AnalysisAnswers) => {
      setSaveState("saving");

      void fetch(`/api/reading/${articleId}/analysis`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: snapshot }),
      })
        .then((r) => setSaveState(r.ok ? "saved" : "error"))
        .catch(() => setSaveState("error"));
    },
    [articleId],
  );

  const update = useCallback(
    (key: AnalysisQuestionKey, patch: Partial<AnalysisAnswer>) => {
      setAnswers((prev) => {
        const current = prev[key] ?? { text: "", na: false };
        const next: AnalysisAnswers = { ...prev, [key]: { ...current, ...patch } };

        if (patch.na === true) {
          next[key] = { text: "", na: true };
        }

        latest.current = next;

        if (timer.current) {
          clearTimeout(timer.current);
        }

        timer.current = setTimeout(() => persist(latest.current), AUTOSAVE_MS);

        return next;
      });
    },
    [persist],
  );

  const answered = ANALYSIS_QUESTIONS.filter((key) => {
    const a = answers[key];
    return a != null && (a.na || a.text.trim().length > 0);
  }).length;
  const complete = answered === ANALYSIS_QUESTIONS.length;

  async function confirm() {
    setConfirmError(false);

    // Vide d'abord tout brouillon en attente avant de valider
    if (timer.current) {
      clearTimeout(timer.current);
    }

    const put = await fetch(`/api/reading/${articleId}/analysis`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: latest.current }),
    }).catch(() => null);

    if (!put?.ok) {
      setConfirmError(true);
      return;
    }

    const response = await fetch(`/api/reading/${articleId}/analysis/confirm`, { method: "POST" }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      setAnalyzedAt(data.analysis?.analyzedAt ?? null);
      setSaveState("saved");
    } else {
      setConfirmError(true);
    }
  }

  if (!loaded) {
    return <p className="p-4 text-xs text-[var(--muted)]">{copy.loadingLabel}</p>;
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">{copy.title}</h2>
        <span className="text-xs text-[var(--muted)]">
          {answered}/{ANALYSIS_QUESTIONS.length}
          {saveState === "saving" ? ` · ${copy.savingLabel}` : saveState === "saved" ? ` · ${copy.savedLabel}` : saveState === "error" ? ` · ${copy.saveErrorLabel}` : ""}
        </span>
      </div>

      {analyzedAt ? (
        <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200">
          {copy.confirmedAtLabel} {new Date(analyzedAt).toLocaleDateString()}
        </p>
      ) : null}

      <ol className="space-y-4">
        {ANALYSIS_QUESTIONS.map((key, index) => {
          const answer = answers[key] ?? { text: "", na: false };

          return (
            <li key={key} className="space-y-1.5">
              <label className="block text-xs font-semibold leading-snug">
                <span className="mr-1.5 text-[var(--muted)]">{index + 1}.</span>
                {copy.questions[key]}
              </label>
              <textarea
                value={answer.text}
                disabled={answer.na}
                onChange={(event) => update(key, { text: event.target.value, na: false })}
                rows={3}
                className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 text-sm leading-relaxed outline-none transition focus:border-[var(--accent)] disabled:opacity-40"
              />
              <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <input type="checkbox" checked={answer.na} onChange={(event) => update(key, { na: event.target.checked })} className="accent-[var(--accent)]" />
                {copy.naLabel}
              </label>
            </li>
          );
        })}
      </ol>

      {!analyzedAt ? (
        <div className="space-y-1.5 border-t border-[var(--line)] pt-4">
          <button
            type="button"
            onClick={() => void confirm()}
            disabled={!complete}
            className="w-full rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--accent-contrast)] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copy.confirmLabel}
          </button>
          {!complete ? <p className="text-center text-xs text-[var(--muted)]">{copy.incompleteLabel}</p> : null}
          {confirmError ? <p className="text-center text-xs font-semibold text-rose-300">{copy.saveErrorLabel}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
