"use client";

import { useCallback, useRef, useState } from "react";

import type { PaperSectionRow, SectionStatus } from "@/server/firstpaper/service";
import type { StepDef } from "@/server/firstpaper/steps";

type CorpusArticle = { id: string; title: string; status: string };

type Props = {
  steps: StepDef[];
  initialSections: PaperSectionRow[];
  corpus: CorpusArticle[];
  initialReferenceIds: string[];
  locale: "fr" | "en";
};

const STATUS_STYLE: Record<SectionStatus, string> = {
  locked: "border-[var(--border)] text-[var(--muted)] opacity-60",
  unlocked: "border-[var(--accent)] text-[var(--foreground)]",
  completed: "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

export function FirstPaperWorkspace({ steps, initialSections, corpus, initialReferenceIds, locale }: Props) {
  const [sections, setSections] = useState(initialSections);
  const [active, setActive] = useState(() => {
    const first = sections.findIndex((s) => s.status !== "completed" && s.status !== "locked");
    return first >= 0 ? first : 0;
  });
  const [referenceIds, setReferenceIds] = useState(initialReferenceIds);
  const [savedState, setSavedState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [aiError, setAiError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const completed = sections.filter((s) => s.status === "completed").length;
  const section = sections[active];
  const step = steps[active];

  const save = useCallback((stepIndex: number, deliverable: string, inputs: string[]) => {
    if (timer.current) {
      clearTimeout(timer.current);
    }

    timer.current = setTimeout(async () => {
      setSavedState("saving");
      const response = await fetch("/api/firstpaper/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepIndex, deliverable, inputs }),
      }).catch(() => null);

      setSavedState(response?.ok ? "saved" : "error");
    }, 1500);
  }, []);

  const updateSection = (updater: (s: PaperSectionRow) => PaperSectionRow) => {
    setSections((prev) => prev.map((s, i) => (i === active ? updater(s) : s)));
  };

  const onDeliverableChange = (value: string) => {
    if (!section || section.status === "locked") {
      return;
    }

    updateSection((s) => ({ ...s, deliverable: value }));
    save(section.stepIndex, value, section.inputs);
  };

  const validate = async () => {
    const response = await fetch("/api/firstpaper/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepIndex: section.stepIndex }),
    }).catch(() => null);

    if (response?.ok) {
      updateSection((s) => ({ ...s, status: "completed" }));
      // Déverrouille l'étape suivante si verrouillée.
      setSections((prev) =>
        prev.map((s, i) => (i === active + 1 && s.status === "locked" ? { ...s, status: "unlocked" } : s)),
      );
    }
  };

  const toggleInput = (articleId: string) => {
    if (!section || section.status === "locked") {
      return;
    }

    const next = section.inputs.includes(articleId) ? section.inputs.filter((i) => i !== articleId) : [...section.inputs, articleId];
    updateSection((s) => ({ ...s, inputs: next }));
    save(section.stepIndex, section.deliverable, next);
  };

  const toggleReference = async (articleId: string, add: boolean) => {
    const response = await fetch(
      add ? "/api/firstpaper/references" : `/api/firstpaper/references?articleId=${articleId}`,
      add
        ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ articleId }) }
        : { method: "DELETE" },
    ).catch(() => null);

    if (response?.ok) {
      setReferenceIds((prev) => (add ? [...prev, articleId] : prev.filter((i) => i !== articleId)));
    }
  };

  const suggest = async () => {
    const response = await fetch("/api/firstpaper/suggest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepIndex: section.stepIndex, kind: "structure", prompt: step.deliverableLabel, context: section.deliverable }),
    }).catch(() => null);

    if (response?.status === 501) {
      setAiError(true);
      return;
    }

    if (response?.ok) {
      const data = (await response.json()) as { section: PaperSectionRow };
      setSections((prev) => prev.map((s, i) => (i === active ? data.section : s)));
    }
  };

  const exportBib = (style: string) => {
    window.open(`/api/firstpaper/export?style=${style}`, "_blank");
  };

  const labels = {
    fr: {
      progress: "Progression",
      locked: "Verrouillée",
      unlocked: "Déverrouillée",
      completed: "Validée",
      explanation: "Explication",
      tasks: "Tâches",
      inputs: "Entrées requises",
      corpus: "Capitaliser le corpus",
      deliverable: "Livrable",
      placeholder: "Rédigez le livrable de cette étape…",
      save: { saving: "Sauvegarde…", saved: "Sauvegardé", error: "Erreur" },
      validate: "Valider l'étape",
      aiBadge: "Suggestion IA",
      aiBtn: "Suggérer (IA)",
      aiOff: "Aucun fournisseur IA configuré — le parcours fonctionne en manuel.",
      refs: "Références (corpus réel)",
      export: "Exporter la bibliographie",
      styles: ["apa", "mla", "chicago", "ieee"],
    },
    en: {
      progress: "Progress",
      locked: "Locked",
      unlocked: "Unlocked",
      completed: "Validated",
      explanation: "Explanation",
      tasks: "Tasks",
      inputs: "Required inputs",
      corpus: "Capitalize on corpus",
      deliverable: "Deliverable",
      placeholder: "Write this step's deliverable…",
      save: { saving: "Saving…", saved: "Saved", error: "Error" },
      validate: "Validate step",
      aiBadge: "AI suggestion",
      aiBtn: "Suggest (AI)",
      aiOff: "No AI provider configured — the journey works manually.",
      refs: "References (real corpus)",
      export: "Export bibliography",
      styles: ["apa", "mla", "chicago", "ieee"],
    },
  }[locale];

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{labels.progress}</span>
            <span className="text-[var(--muted)]">
              {completed}/15 · {Math.round((completed / 15) * 100)}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${(completed / 15) * 100}%` }} />
          </div>
        </div>

        <ol className="space-y-1">
          {steps.map((s, i) => {
            const sec = sections[i];

            return (
              <li key={s.index}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  disabled={sec.status === "locked"}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${STATUS_STYLE[sec.status]} ${i === active ? "ring-2 ring-[var(--accent)]" : ""}`}
                >
                  <span className="w-6 shrink-0 font-mono text-xs">{s.index}.</span>
                  <span className="truncate">{s.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>

      <section className="space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--muted)]">
              {locale === "fr" ? "Étape" : "Step"} {step.index}/15 — {labels[section.status]}
            </p>
            <h2 className="mt-1 text-xl font-semibold">{step.title}</h2>
          </div>
          {section.aiSuggestion && (
            <span className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent)]">{labels.aiBadge}</span>
          )}
        </header>

        <div className="space-y-3 text-sm">
          <div>
            <h3 className="font-medium">{labels.explanation}</h3>
            <p className="mt-1 text-[var(--muted)]">{step.explanation}</p>
          </div>
          <div>
            <h3 className="font-medium">{labels.tasks}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[var(--muted)]">
              {step.tasks.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-medium">{labels.inputs}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[var(--muted)]">
              {step.inputs.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium">{labels.corpus}</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {corpus.length === 0 && <p className="text-xs text-[var(--muted)]">—</p>}
            {corpus.map((a) => {
              const selected = section.inputs.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => toggleInput(a.id)}
                  disabled={section.status === "locked"}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    selected ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]" : "border-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  {a.title.slice(0, 60)}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">
              {labels.deliverable} — <span className="text-[var(--muted)]">{step.deliverableLabel}</span>
            </h3>
            {savedState !== "idle" && (
              <span className="text-xs text-[var(--muted)]">
                {savedState === "saving" ? labels.save.saving : savedState === "saved" ? labels.save.saved : labels.save.error}
              </span>
            )}
          </div>
          <textarea
            value={section.deliverable}
            onChange={(e) => onDeliverableChange(e.target.value)}
            disabled={section.status === "locked"}
            placeholder={labels.placeholder}
            rows={8}
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-transparent p-3 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={validate}
            disabled={section.status !== "unlocked" || !section.deliverable.trim()}
            className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-medium text-[var(--accent-contrast,#fff)] transition disabled:opacity-40"
          >
            {labels.validate}
          </button>
          <button
            type="button"
            onClick={suggest}
            disabled={section.status === "locked"}
            className="rounded-full border border-[var(--border)] px-4 py-2 text-sm text-[var(--muted)] transition hover:text-[var(--foreground)] disabled:opacity-40"
          >
            {labels.aiBtn}
          </button>
          {aiError && <p className="text-xs text-[var(--muted)]">{labels.aiOff}</p>}
        </div>

        {step.key === "references" && (
          <div className="rounded-xl border border-[var(--border)] p-4">
            <h3 className="text-sm font-medium">{labels.refs}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {corpus.map((a) => {
                const isRef = referenceIds.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => toggleReference(a.id, !isRef)}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      isRef ? "border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {a.title.slice(0, 60)}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-[var(--muted)]">{labels.export}</span>
              {labels.styles.map((s) => (
                <button key={s} type="button" onClick={() => exportBib(s)} className="rounded border border-[var(--border)] px-2 py-1 text-xs uppercase hover:bg-[var(--border)]/30">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
