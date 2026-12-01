"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";

import type { LibraryAddCopy, QuotaState } from "@/shared/types";

type LibraryAddProps = {
  copy: LibraryAddCopy;
};

type SaveStatus = "created" | "already_saved" | "possible_duplicate";

function formatBytes(bytes: number): string {
  if (bytes >= 1_073_741_824) {
    return `${(bytes / 1_073_741_824).toFixed(1)} Go`;
  }

  if (bytes >= 1_048_576) {
    return `${(bytes / 1_048_576).toFixed(1)} Mo`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} ko`;
}

function fill(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce((acc, [key, value]) => acc.replaceAll(`{${key}}`, value), template);
}

function QuotaBar({ copy, quota }: { copy: LibraryAddCopy; quota: QuotaState | null }) {
  const percent = quota && quota.quotaBytes > 0 ? Math.min(100, Math.round((quota.usedBytes / quota.quotaBytes) * 100)) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-xs">
        <p className="font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{copy.quotaTitle}</p>
        <p className="text-[var(--muted)]">
          {quota
            ? fill(copy.quotaUsedLabel, { used: formatBytes(quota.usedBytes), total: formatBytes(quota.quotaBytes) })
            : copy.quotaLoadingLabel}
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-soft)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div
          className={`h-full rounded-full transition-all ${percent > 90 ? "bg-rose-400" : "bg-[var(--accent)]"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {quota ? <p className="text-xs text-[var(--muted)]">{fill(copy.quotaRemainingLabel, { remaining: formatBytes(quota.remainingBytes) })}</p> : null}
    </div>
  );
}

const statusTone: Record<SaveStatus, string> = {
  created: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  already_saved: "border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)]",
  possible_duplicate: "border-amber-500/40 bg-amber-500/10 text-amber-200",
};

const inputClass =
  "w-full rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent)]";

export function LibraryAdd({ copy }: LibraryAddProps) {
  const [quota, setQuota] = useState<QuotaState | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refreshQuota = useCallback(async () => {
    try {
      const response = await fetch("/api/library/quota");

      if (response.ok) {
        setQuota((await response.json()) as QuotaState);
      }
    } catch {
      // Quota indisponible : la barre reste en état de chargement, l'upload
      // reste possible (le quota est revérifié côté serveur et en base).
    }
  }, []);

  useEffect(() => {
    void refreshQuota();
  }, [refreshQuota]);

  // --- Ajout manuel -------------------------------------------------------
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("");
  const [doi, setDoi] = useState("");
  const [url, setUrl] = useState("");
  const [abstract, setAbstract] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus | null>(null);
  const [saveError, setSaveError] = useState(false);

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) {
      return;
    }

    setSaving(true);
    setSaveStatus(null);
    setSaveError(false);

    try {
      const response = await fetch("/api/library/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "manual",
          sourceId: `manual_${crypto.randomUUID()}`,
          title,
          authors: authors.split(",").map((name) => name.trim()).filter(Boolean),
          year: year.trim() ? Number(year.trim()) : null,
          doi: doi.trim() || null,
          url: url.trim() || null,
          abstract: abstract.trim() || null,
        }),
      });

      if (!response.ok) {
        setSaveError(true);
        return;
      }

      const payload = (await response.json()) as { status?: SaveStatus };
      setSaveStatus(payload.status ?? "created");
      setTitle("");
      setAuthors("");
      setYear("");
      setDoi("");
      setUrl("");
      setAbstract("");
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  // --- Import PDF ---------------------------------------------------------
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [pdfStatus, setPdfStatus] = useState<SaveStatus | null>(null);
  const [pdfError, setPdfError] = useState<"not_pdf" | "file_too_large" | "quota_exceeded" | "upload_failed" | null>(null);
  const lastFile = useRef<File | null>(null);

  const uploadFile = useCallback(
    (file: File) => {
      lastFile.current = file;
      setPdfStatus(null);
      setPdfError(null);
      setProgress(0);

      const meta = { title: file.name.replace(/\.pdf$/i, "") };
      const form = new FormData();
      form.append("file", file);
      form.append("meta", JSON.stringify(meta));

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/library/upload");
      xhr.responseType = "json";

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          setProgress(Math.round((event.loaded / event.total) * 100));
        }
      };

      xhr.onload = () => {
        setProgress(null);

        if (xhr.status >= 200 && xhr.status < 300) {
          const status = (xhr.response as { save?: { status?: SaveStatus } } | null)?.save?.status ?? "created";
          setPdfStatus(status);
          void refreshQuota();
          return;
        }

        const code = (xhr.response as { error?: string } | null)?.error;
        setPdfError(code === "not_pdf" || code === "file_too_large" || code === "quota_exceeded" ? code : "upload_failed");
        void refreshQuota();
      };

      xhr.onerror = () => {
        setProgress(null);
        setPdfError("upload_failed");
      };

      xhr.send(form);
    },
    [refreshQuota],
  );

  function onPickFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (file) {
      uploadFile(file);
    }

    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];

    if (file) {
      uploadFile(file);
    }
  }

  const pdfErrorLabel =
    pdfError === "not_pdf"
      ? copy.notPdfLabel
      : pdfError === "file_too_large"
        ? copy.tooLargeLabel
        : pdfError === "quota_exceeded"
          ? copy.quotaExceededLabel
          : copy.errorLabel;

  const saveStatusLabel: Record<SaveStatus, string> = {
    created: copy.successLabel,
    already_saved: copy.alreadySavedLabel,
    possible_duplicate: copy.possibleDuplicateLabel,
  };

  const pdfStatusLabel: Record<SaveStatus, string> = {
    created: copy.uploadSuccessLabel,
    already_saved: copy.alreadyUploadedLabel,
    possible_duplicate: copy.possibleDuplicateLabel,
  };

  return (
    <section className="panel space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="text-lg font-semibold">{copy.title}</h2>
        <div className="w-full sm:max-w-xs">
          <QuotaBar copy={copy} quota={quota} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleManualSubmit} className="space-y-3">
          <p className="text-sm font-semibold text-[var(--muted)]">{copy.manualTitle}</p>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.titleLabel}</span>
            <input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder={copy.titlePlaceholder} className={inputClass} />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.authorsLabel}</span>
              <input value={authors} onChange={(event) => setAuthors(event.target.value)} placeholder={copy.authorsPlaceholder} className={inputClass} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.yearLabel}</span>
              <input value={year} onChange={(event) => setYear(event.target.value)} inputMode="numeric" className={inputClass} />
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.doiLabel}</span>
              <input value={doi} onChange={(event) => setDoi(event.target.value)} placeholder={copy.doiPlaceholder} className={inputClass} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.urlLabel}</span>
              <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder={copy.urlPlaceholder} className={inputClass} />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">{copy.abstractLabel}</span>
            <textarea value={abstract} onChange={(event) => setAbstract(event.target.value)} rows={2} className={inputClass} />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving || title.trim().length < 3}
              className="gold-ring rounded-full border border-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? copy.savingLabel : copy.submitLabel}
            </button>
            {saveStatus ? (
              <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusTone[saveStatus]}`}>{saveStatusLabel[saveStatus]}</span>
            ) : null}
            {saveError ? (
              <button
                type="submit"
                className="rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:opacity-80"
              >
                {copy.errorLabel} · {copy.retryLabel}
              </button>
            ) : null}
          </div>
        </form>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-[var(--muted)]">{copy.pdfTitle}</p>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-6 text-center transition ${
              dragging ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--line)] bg-[var(--surface-soft)]"
            }`}
          >
            <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="hidden" onChange={onPickFile} />
            {progress !== null ? (
              <>
                <p className="text-sm font-semibold">{copy.uploadingLabel}</p>
                <div className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-[var(--line)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                  <div className="h-full rounded-full bg-[var(--accent)] transition-all" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-xs text-[var(--muted)]">{progress}%</p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="gold-ring rounded-full border border-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                >
                  {copy.pdfButtonLabel}
                </button>
                <p className="text-xs text-[var(--muted)]">{copy.pdfDropLabel}</p>
              </>
            )}
            <p className="text-xs leading-5 text-[var(--muted)]">{copy.pdfHint}</p>
          </div>

          {pdfStatus ? (
            <p className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold ${statusTone[pdfStatus]}`}>{pdfStatusLabel[pdfStatus]}</p>
          ) : null}
          {pdfError ? (
            <button
              type="button"
              onClick={() => lastFile.current && uploadFile(lastFile.current)}
              className="inline-flex rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:opacity-80"
            >
              {pdfErrorLabel} · {copy.retryLabel}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
