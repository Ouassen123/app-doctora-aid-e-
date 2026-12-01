"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { PdfViewer, type AnnotateInput } from "@/components/pdf-viewer";
import type { AnnotationCategory, AnnotationRow, Rect } from "@/server/reading/annotations";
import type { ReadingCopy } from "@/shared/types";

type ProgressState = {
  lastPage: number;
  pageCount: number | null;
  status: "not_started" | "in_progress" | "finished";
  startedAt: string | null;
  lastActivityAt: string | null;
  finishedAt: string | null;
} | null;

type ReadingWorkspaceProps = {
  articleId: string;
  articleTitle: string;
  fileUrl: string | null;
  copy: ReadingCopy;
  panel: React.ReactNode;
};

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";
}

export function ReadingWorkspace({ articleId, articleTitle, fileUrl, copy, panel }: ReadingWorkspaceProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(null);
  const [loaded, setLoaded] = useState(false);
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [annotations, setAnnotations] = useState<AnnotationRow[]>([]);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reading/${articleId}/progress`)
      .then((r) => (r.ok ? r.json() : { progress: null }))
      .then((data) => {
        if (!cancelled) {
          setProgress(data.progress ?? null);
          setPendingPage(data.progress?.lastPage ?? 1);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoaded(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [articleId]);

  useEffect(() => {
    let cancelled = false;

    fetch(`/api/reading/${articleId}/annotations`)
      .then((r) => (r.ok ? r.json() : { annotations: [] }))
      .then((data) => {
        if (!cancelled) {
          setAnnotations(data.annotations ?? []);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [articleId]);

  const onAnnotate = useCallback(
    async (input: AnnotateInput): Promise<AnnotationRow | null> => {
      const response = await fetch(`/api/reading/${articleId}/annotations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }).catch(() => null);

      if (!response?.ok) {
        return null;
      }

      const data = await response.json();
      const row = data.annotation as AnnotationRow;
      setAnnotations((prev) => [...prev, row]);

      return row;
    },
    [articleId],
  );

  const onDeleteAnnotation = useCallback(
    (id: string) => {
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
      void fetch(`/api/reading/${articleId}/annotations/${id}`, { method: "DELETE" }).catch(() => undefined);
    },
    [articleId],
  );

  const onCapture = useCallback(
    (blob: Blob, rect: Rect, category: AnnotationCategory) => {
      const form = new FormData();
      form.append("file", blob, "capture.png");
      form.append("page", String(pendingPage ?? progress?.lastPage ?? 1));
      form.append("category", category);
      form.append("geometry", JSON.stringify({ point: { x: rect.x, y: rect.y } }));

      void fetch(`/api/reading/${articleId}/captures`, { method: "POST", body: form })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.annotation) {
            setAnnotations((prev) => [...prev, data.annotation as AnnotationRow]);
          }
        })
        .catch(() => undefined);
    },
    [articleId, pendingPage, progress?.lastPage],
  );

  const scheduleSave = useCallback(
    (lastPage: number, pageCount?: number | null) => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }

      saveTimer.current = setTimeout(() => {
        void fetch(`/api/reading/${articleId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lastPage, pageCount: pageCount ?? undefined }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.progress) {
              setProgress(data.progress);
            }
          })
          .catch(() => undefined);
      }, 800);
    },
    [articleId],
  );

  const onPageChange = useCallback(
    (page: number) => {
      setPendingPage(page);

      if (progress?.status === "in_progress") {
        scheduleSave(page, progress.pageCount);
      }
    },
    [progress, scheduleSave],
  );

  const onDocumentReady = useCallback(
    (numPages: number) => {
      if (progress?.status === "in_progress") {
        scheduleSave(pendingPage ?? progress.lastPage, numPages);
      } else {
        setProgress((p) => (p ? { ...p, pageCount: numPages } : p));
      }
    },
    [progress, pendingPage, scheduleSave],
  );

  async function changeStatus(status: "in_progress" | "finished") {
    const response = await fetch(`/api/reading/${articleId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    if (response.ok) {
      const data = await response.json();
      setProgress(data.progress);
    }
  }

  const status = progress?.status ?? "not_started";
  const percent = progress?.pageCount ? Math.min(100, Math.round(((pendingPage ?? progress.lastPage) / progress.pageCount) * 100)) : null;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <h1 className="line-clamp-1 min-w-0 flex-1 text-lg font-bold">{articleTitle}</h1>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="shrink-0 rounded-full border border-[var(--accent)]/50 px-4 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/10 lg:hidden"
        >
          {copy.panelTitle}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[var(--line)] py-2.5 text-xs">
        <span className="rounded-full bg-[var(--surface-soft)] px-3 py-1 font-semibold">{copy.status.labels[status]}</span>
        {percent !== null ? (
          <span className="text-[var(--muted)]">
            {copy.status.progressLabel} · {percent}%
          </span>
        ) : null}
        {progress?.startedAt ? (
          <span className="text-[var(--muted)]">
            {copy.status.startedAtLabel} {fmt(progress.startedAt)}
          </span>
        ) : null}
        {progress?.finishedAt ? (
          <span className="text-[var(--muted)]">
            {copy.status.finishedAtLabel} {fmt(progress.finishedAt)}
          </span>
        ) : null}
        <div className="ml-auto">
          {status === "not_started" ? (
            <button type="button" onClick={() => void changeStatus("in_progress")} className="rounded-full bg-[var(--accent)] px-4 py-1.5 font-bold text-[var(--accent-contrast)] transition hover:opacity-90">
              {copy.status.startLabel}
            </button>
          ) : status === "in_progress" ? (
            <button type="button" onClick={() => void changeStatus("finished")} className="rounded-full border border-[var(--accent)]/50 px-4 py-1.5 font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/10">
              {copy.status.finishLabel}
            </button>
          ) : (
            <button type="button" onClick={() => void changeStatus("in_progress")} className="rounded-full bg-[var(--accent)] px-4 py-1.5 font-bold text-[var(--accent-contrast)] transition hover:opacity-90">
              {copy.status.resumeLabel}
            </button>
          )}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
        <section className="min-h-0 overflow-hidden">
          {fileUrl ? (
            loaded ? (
              <PdfViewer
                fileUrl={fileUrl}
                initialPage={progress?.lastPage ?? 1}
                onPageChange={onPageChange}
                onDocumentReady={onDocumentReady}
                copy={copy.viewer}
                annotations={annotations}
                onAnnotate={onAnnotate}
                onDeleteAnnotation={onDeleteAnnotation}
                onCapture={onCapture}
                annotationCopy={copy.annotations}
              />
            ) : (
              <div className="flex h-full items-center justify-center p-6">
                <p className="text-xs text-[var(--muted)]">{copy.viewer.loadingLabel}</p>
              </div>
            )
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <p className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-4 py-2 text-xs text-[var(--muted)]">{copy.noPdfLabel}</p>
            </div>
          )}
        </section>

        <aside className="hidden min-h-0 overflow-y-auto border-l border-[var(--line)] lg:block">{panel}</aside>
      </div>

      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/60" aria-label="close" />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--line)]" />
            {panel}
          </div>
        </div>
      ) : null}
    </div>
  );
}
