"use client";

import { useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/server/supabase/browser";
import { timezoneOptions, type DoctoralProfileValues, type OnboardingCopy } from "@/shared/types";

type OnboardingFormProps = {
  copy: OnboardingCopy;
  initial: DoctoralProfileValues;
  mode: "create" | "edit";
  nextPath?: string;
};

function detectedTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Casablanca";
  } catch {
    return "Africa/Casablanca";
  }
}

export function OnboardingForm({ copy, initial, mode, nextPath = "/dashboard" }: OnboardingFormProps) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [thesisTitle, setThesisTitle] = useState(initial.thesisTitle);
  const [doctoralYear, setDoctoralYear] = useState(initial.doctoralYear || copy.yearOptions[0] || "1");
  const [university, setUniversity] = useState(initial.university);
  const [laboratory, setLaboratory] = useState(initial.laboratory);
  const [timezone, setTimezone] = useState(initial.timezone || detectedTimezone());
  const [keywords, setKeywords] = useState<string[]>(initial.keywords);
  const [keywordInput, setKeywordInput] = useState("");

  const zones = useMemo(() => {
    const detected = detectedTimezone();
    return Array.from(new Set([detected, ...timezoneOptions]));
  }, []);

  function addKeyword(raw: string) {
    const keyword = raw.trim();

    if (!keyword || keywords.some((item) => item.toLowerCase() === keyword.toLowerCase())) {
      setKeywordInput("");
      return;
    }

    setKeywords([...keywords, keyword]);
    setKeywordInput("");
  }

  function onKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addKeyword(keywordInput);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Session expirée — reconnectez-vous.");
      }

      const { error: profileError } = await supabase.from("doctoral_profiles").upsert(
        {
          user_id: user.id,
          thesis_title: thesisTitle.trim(),
          doctoral_year: Number(doctoralYear),
          university: university.trim() || null,
          laboratory: laboratory.trim() || null,
          timezone,
        },
        { onConflict: "user_id" },
      );

      if (profileError) {
        throw profileError;
      }

      const { error: deleteError } = await supabase.from("thesis_keywords").delete().eq("user_id", user.id);

      if (deleteError) {
        throw deleteError;
      }

      if (keywords.length) {
        const { error: keywordsError } = await supabase.from("thesis_keywords").insert(
          keywords.map((keyword, index) => ({ user_id: user.id, keyword, position: index })),
        );

        if (keywordsError) {
          throw keywordsError;
        }
      }

      if (mode === "edit") {
        setSuccess(copy.savedLabel);
        router.refresh();
        return;
      }

      router.replace(nextPath);
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Une erreur inattendue est survenue.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "gold-ring w-full rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--accent)]";

  return (
    <section className="panel space-y-6 p-6 sm:p-8">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">{copy.eyebrow}</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)]" style={{ fontFamily: "var(--font-spectral)" }}>
          {mode === "edit" ? copy.editTitle : copy.title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">{copy.lead}</p>
        <p className="text-xs leading-5 text-[var(--muted)]">{copy.prefillNote}</p>
      </div>

      {success ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm leading-6 text-emerald-100">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-6 text-rose-100">
          {error}
        </div>
      ) : null}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block space-y-2">
          <span className="text-sm font-medium text-[var(--text)]">{copy.thesisLabel}</span>
          <textarea
            className={`${inputClass} min-h-24 resize-y`}
            value={thesisTitle}
            onChange={(event) => setThesisTitle(event.target.value)}
            placeholder={copy.thesisPlaceholder}
            required
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--text)]">{copy.yearLabel}</span>
            <select className={inputClass} value={doctoralYear} onChange={(event) => setDoctoralYear(event.target.value)} required>
              {copy.yearOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--text)]">{copy.timezoneLabel}</span>
            <select className={inputClass} value={timezone} onChange={(event) => setTimezone(event.target.value)} required>
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            <span className="block text-xs leading-5 text-[var(--muted)]">{copy.timezoneHint}</span>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--text)]">{copy.universityLabel}</span>
            <input className={inputClass} value={university} onChange={(event) => setUniversity(event.target.value)} />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-[var(--text)]">{copy.laboratoryLabel}</span>
            <input className={inputClass} value={laboratory} onChange={(event) => setLaboratory(event.target.value)} />
          </label>
        </div>

        <div className="space-y-2">
          <span className="text-sm font-medium text-[var(--text)]">{copy.keywordsLabel}</span>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-3">
            {keywords.map((keyword) => (
              <button
                key={keyword}
                type="button"
                onClick={() => setKeywords(keywords.filter((item) => item !== keyword))}
                className="rounded-full border border-[rgba(212,175,55,0.22)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-rose-400/50"
                title="Supprimer"
              >
                {keyword} ×
              </button>
            ))}
            <input
              className="min-w-40 flex-1 bg-transparent px-1 py-1.5 text-sm text-[var(--text)] outline-none placeholder:text-[var(--muted)]"
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              onKeyDown={onKeywordKeyDown}
              placeholder={copy.keywordsPlaceholder}
            />
            <button
              type="button"
              onClick={() => addKeyword(keywordInput)}
              className="rounded-full border border-[var(--line)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {copy.keywordsAddLabel}
            </button>
          </div>
          <p className="text-xs leading-5 text-[var(--muted)]">{copy.keywordsHint}</p>
        </div>

        <button
          type="submit"
          disabled={busy || keywords.length === 0 || !thesisTitle.trim()}
          className="gold-ring inline-flex w-full items-center justify-center rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#08111d] transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? copy.savingLabel : mode === "edit" ? copy.editSubmitLabel : copy.createSubmitLabel}
        </button>
      </form>
    </section>
  );
}
