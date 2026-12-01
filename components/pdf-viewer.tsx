"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import * as pdfjs from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";

import type { AnnotationCategory, AnnotationRow, Rect } from "@/server/reading/annotations";
import type { AnnotationUiCopy, PdfViewerCopy } from "@/shared/types";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export type AnnotateInput = {
  page: number;
  category: AnnotationCategory;
  kind: "highlight" | "note";
  geometry: { rects?: Rect[]; point?: { x: number; y: number } };
  selectedText?: string;
  note?: string;
};

type PdfViewerProps = {
  fileUrl: string;
  initialPage?: number;
  onPageChange?: (page: number) => void;
  onDocumentReady?: (numPages: number) => void;
  copy: PdfViewerCopy;
  annotations?: AnnotationRow[];
  onAnnotate?: (input: AnnotateInput) => Promise<AnnotationRow | null>;
  onDeleteAnnotation?: (id: string) => void;
  onCapture?: (file: Blob, rect: Rect, category: AnnotationCategory) => void;
  annotationCopy?: AnnotationUiCopy;
};

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.2;

export const CATEGORY_COLORS: Record<AnnotationCategory, string> = {
  problem: "#ef4444",
  discovery: "#22c55e",
  concept: "#eab308",
  definition: "#3b82f6",
  idea: "#a855f7",
};

const CATEGORIES: AnnotationCategory[] = ["problem", "discovery", "concept", "definition", "idea"];

function clampPage(page: number, numPages: number): number {
  return Math.min(Math.max(1, Math.round(page)), Math.max(1, numPages));
}

export function PdfViewer({ fileUrl, initialPage = 1, onPageChange, onDocumentReady, copy, annotations = [], onAnnotate, onDeleteAnnotation, onCapture, annotationCopy }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const renderTask = useRef<pdfjs.RenderTask | null>(null);
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(clampPage(initialPage, 1));
  const [scale, setScale] = useState(1.15);
  const [pageInput, setPageInput] = useState(String(initialPage));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Annotations UI
  const [sel, setSel] = useState<{ rects: Rect[]; text: string; x: number; y: number } | null>(null);
  const [noteDraft, setNoteDraft] = useState<{ rects: Rect[] | null; text: string; value: string } | null>(null);
  const [captureMode, setCaptureMode] = useState(false);
  const [dragRect, setDragRect] = useState<Rect | null>(null);
  const [pendingCapture, setPendingCapture] = useState<{ blob: Blob; rect: Rect; x: number; y: number } | null>(null);
  const [activeAnn, setActiveAnn] = useState<string | null>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const annotateEnabled = Boolean(onAnnotate && annotationCopy);

  // Chargement du document
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    const task = pdfjs.getDocument({ url: fileUrl });

    task.promise
      .then((loaded) => {
        if (cancelled) {
          return;
        }

        setDoc(loaded);
        setNumPages(loaded.numPages);
        const start = clampPage(initialPage, loaded.numPages);
        setPage(start);
        setPageInput(String(start));
        onDocumentReady?.(loaded.numPages);
      })
      .catch(() => {
        if (!cancelled) {
          setError(true);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      void task.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileUrl]);

  // Rendu de la page courante
  useEffect(() => {
    if (!doc || !canvasRef.current) {
      return;
    }

    let cancelled = false;
    setLoading(true);
    setSel(null);
    setNoteDraft(null);
    setActiveAnn(null);
    setPendingCapture(null);

    (async () => {
      const pdfPage = await doc.getPage(page);
      const viewport = pdfPage.getViewport({ scale });
      const canvas = canvasRef.current!;
      const outputScale = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      setCanvasSize({ w: Math.floor(viewport.width), h: Math.floor(viewport.height) });

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("canvas_context");
      }

      renderTask.current?.cancel();
      const task = pdfPage.render({
        canvasContext: context,
        canvas,
        viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
      });
      renderTask.current = task;
      await task.promise;

      // Calque texte — sélection/surlignage (AD-10 : overlay, PDF jamais modifié)
      if (textLayerRef.current && !cancelled) {
        const layer = textLayerRef.current;
        layer.innerHTML = "";
        layer.style.setProperty("--scale-factor", String(scale));
        const textContent = await pdfPage.getTextContent();
        const textLayer = new pdfjs.TextLayer({ textContentSource: textContent, container: layer, viewport });
        await textLayer.render();
      }

      if (!cancelled) {
        setLoading(false);
      }
    })().catch((err) => {
      if (cancelled || (err as { name?: string })?.name === "RenderingCancelledException") {
        return;
      }

      setLoading(false);
    });

    return () => {
      cancelled = true;
      renderTask.current?.cancel();
    };
  }, [doc, page, scale]);

  const goTo = useCallback(
    (target: number) => {
      const next = clampPage(target, numPages);
      setPage(next);
      setPageInput(String(next));
      onPageChange?.(next);
    },
    [numPages, onPageChange],
  );

  function onSubmitPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(pageInput);

    if (Number.isFinite(parsed)) {
      goTo(parsed);
    } else {
      setPageInput(String(page));
    }
  }

  // Sélection de texte → palette de surlignage
  function onMouseUp(event: ReactMouseEvent) {
    if (!annotateEnabled || captureMode || !wrapperRef.current) {
      return;
    }

    const selection = window.getSelection();

    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setSel(null);
      return;
    }

    const wrap = wrapperRef.current.getBoundingClientRect();
    const range = selection.getRangeAt(0);
    const rects: Rect[] = [];

    for (const clientRect of Array.from(range.getClientRects())) {
      const x = (clientRect.left - wrap.left) / wrap.width;
      const y = (clientRect.top - wrap.top) / wrap.height;
      const w = clientRect.width / wrap.width;
      const h = clientRect.height / wrap.height;

      if (w > 0.001 && h > 0.001 && x >= 0 && y >= 0 && x + w <= 1.001 && y + h <= 1.001) {
        rects.push({ x, y, w, h });
      }
    }

    const text = selection.toString().trim();

    if (rects.length === 0 || text.length === 0) {
      setSel(null);
      return;
    }

    setSel({ rects, text: text.slice(0, 2000), x: event.clientX - wrap.left, y: event.clientY - wrap.top });
  }

  async function applyCategory(category: AnnotationCategory) {
    if (!sel || !onAnnotate) {
      return;
    }

    const input: AnnotateInput = { page, category, kind: "highlight", geometry: { rects: sel.rects }, selectedText: sel.text };
    setSel(null);
    window.getSelection()?.removeAllRanges();
    await onAnnotate(input);
  }

  async function saveNote() {
    if (!noteDraft || !onAnnotate || noteDraft.value.trim().length === 0) {
      setNoteDraft(null);
      return;
    }

    const geometry = noteDraft.rects?.length ? { rects: noteDraft.rects } : { point: { x: 0.5, y: 0.5 } };
    await onAnnotate({ page, category: "idea", kind: "note", geometry, selectedText: noteDraft.text || undefined, note: noteDraft.value.trim() });
    setNoteDraft(null);
    window.getSelection()?.removeAllRanges();
  }

  // Capture : drag → crop du canvas → palette catégorie → upload
  function onPointerDown(event: ReactPointerEvent) {
    if (!captureMode || !wrapperRef.current) {
      return;
    }

    const wrap = wrapperRef.current.getBoundingClientRect();
    dragStart.current = { x: event.clientX - wrap.left, y: event.clientY - wrap.top };
    setDragRect(null);
    (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  function onPointerMove(event: ReactPointerEvent) {
    if (!captureMode || !dragStart.current || !wrapperRef.current) {
      return;
    }

    const wrap = wrapperRef.current.getBoundingClientRect();
    const x2 = event.clientX - wrap.left;
    const y2 = event.clientY - wrap.top;
    const x = Math.max(0, Math.min(dragStart.current.x, x2));
    const y = Math.max(0, Math.min(dragStart.current.y, y2));
    const w = Math.min(Math.abs(x2 - dragStart.current.x), wrap.width - x);
    const h = Math.min(Math.abs(y2 - dragStart.current.y), wrap.height - y);

    if (w > 4 && h > 4) {
      setDragRect({ x: x / wrap.width, y: y / wrap.height, w: w / wrap.width, h: h / wrap.height });
    }
  }

  function onPointerUp() {
    if (!captureMode || !dragRect || !canvasRef.current || !wrapperRef.current) {
      dragStart.current = null;
      return;
    }

    const canvas = canvasRef.current;
    const wrap = wrapperRef.current.getBoundingClientRect();
    const sx = canvas.width / wrap.width;
    const sy = canvas.height / wrap.height;
    const rect = dragRect;

    const crop = document.createElement("canvas");
    crop.width = Math.max(1, Math.floor(rect.w * wrap.width * sx));
    crop.height = Math.max(1, Math.floor(rect.h * wrap.height * sy));
    const ctx = crop.getContext("2d");

    if (ctx) {
      ctx.drawImage(canvas, rect.x * wrap.width * sx, rect.y * wrap.height * sy, rect.w * wrap.width * sx, rect.h * wrap.height * sy, 0, 0, crop.width, crop.height);
      crop.toBlob((blob) => {
        if (blob) {
          setPendingCapture({ blob, rect, x: dragStart.current?.x ?? 0, y: dragStart.current?.y ?? 0 });
        }
      }, "image/png");
    }

    dragStart.current = null;
    setDragRect(null);
    setCaptureMode(false);
  }

  const percent = numPages > 0 ? Math.round((page / numPages) * 100) : 0;
  const pageAnnotations = annotations.filter((a) => a.page === page);
  const activeAnnotation = pageAnnotations.find((a) => a.id === activeAnn) ?? null;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line)] px-3 py-2">
        <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-40" aria-label={copy.prevLabel}>
          ←
        </button>
        <form onSubmit={onSubmitPage} className="flex items-center gap-1.5 text-xs">
          <input
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            className="w-14 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-2 py-1.5 text-center outline-none focus:border-[var(--accent)]"
            inputMode="numeric"
            aria-label={copy.pageLabel}
          />
          <span className="text-[var(--muted)]">
            / {numPages || "…"} · {percent}%
          </span>
        </form>
        <button type="button" onClick={() => goTo(page + 1)} disabled={page >= numPages} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-40" aria-label={copy.nextLabel}>
          →
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          {annotateEnabled && onCapture ? (
            <button
              type="button"
              onClick={() => setCaptureMode((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${captureMode ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]" : "border-[var(--line)] hover:border-[var(--accent)]"}`}
            >
              {annotationCopy!.captureLabel}
            </button>
          ) : null}
          <button type="button" onClick={() => setScale((s) => Math.max(MIN_SCALE, +(s - ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]" aria-label={copy.zoomOutLabel}>
            −
          </button>
          <span className="w-12 text-center text-xs text-[var(--muted)]">{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => setScale((s) => Math.min(MAX_SCALE, +(s + ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]" aria-label={copy.zoomInLabel}>
            +
          </button>
        </div>
      </div>

      {captureMode ? <p className="border-b border-[var(--line)] bg-[var(--accent)]/5 px-3 py-1.5 text-xs text-[var(--accent)]">{annotationCopy?.captureHintLabel}</p> : null}

      <div className="relative flex-1 overflow-auto bg-[var(--surface-soft)] p-4">
        {error ? (
          <div className="flex h-full items-center justify-center">
            <p className="rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">{copy.errorLabel}</p>
          </div>
        ) : (
          <div className="mx-auto w-fit">
            {loading ? <p className="py-8 text-center text-xs text-[var(--muted)]">{copy.loadingLabel}</p> : null}
            <div
              ref={wrapperRef}
              className={`relative shadow-lg ${captureMode ? "cursor-crosshair" : ""}`}
              style={{ width: canvasSize.w || undefined, height: canvasSize.h || undefined }}
              onMouseUp={onMouseUp}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
            >
              <canvas ref={canvasRef} className="block" />
              <div ref={textLayerRef} className="textLayer" />

              {/* Overlays d'annotations — pointer-events:none pour laisser la sélection fonctionner */}
              {pageAnnotations.map((ann) =>
                ann.kind === "capture" ? (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => setActiveAnn(ann.id)}
                    className="absolute z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 text-[10px] font-bold text-white shadow"
                    style={{ left: `${(ann.geometry?.point?.x ?? ann.geometry?.rects?.[0]?.x ?? 0.02) * 100}%`, top: `${(ann.geometry?.point?.y ?? ann.geometry?.rects?.[0]?.y ?? 0.02) * 100}%`, backgroundColor: CATEGORY_COLORS[ann.category], borderColor: CATEGORY_COLORS[ann.category] }}
                    title={annotationCopy?.captureLabel}
                  >
                    ◩
                  </button>
                ) : (
                  (ann.geometry?.rects ?? (ann.geometry?.point ? [{ x: ann.geometry.point.x, y: ann.geometry.point.y, w: 0.02, h: 0.02 }] : [])).map((r, i) => (
                    <div
                      key={`${ann.id}-${i}`}
                      className="pointer-events-none absolute"
                      style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, backgroundColor: `${CATEGORY_COLORS[ann.category]}55`, borderRadius: 2 }}
                    />
                  ))
                ),
              )}

              {/* Poignées cliquables pour suppression (petit point en haut à gauche) */}
              {pageAnnotations
                .filter((a) => a.kind !== "capture")
                .map((ann) => {
                  const r = ann.geometry?.rects?.[0] ?? (ann.geometry?.point ? { x: ann.geometry.point.x, y: ann.geometry.point.y, w: 0, h: 0 } : null);

                  if (!r) {
                    return null;
                  }

                  return (
                    <button
                      key={`del-${ann.id}`}
                      type="button"
                      onClick={() => setActiveAnn(ann.id)}
                      className="absolute z-10 h-3 w-3 rounded-full border border-white/60 shadow"
                      style={{ left: `calc(${r.x * 100}% - 6px)`, top: `calc(${r.y * 100}% - 6px)`, backgroundColor: CATEGORY_COLORS[ann.category] }}
                      aria-label={annotationCopy?.deleteLabel}
                    />
                  );
                })}

              {dragRect ? (
                <div
                  className="pointer-events-none absolute z-20 border-2 border-dashed border-[var(--accent)] bg-[var(--accent)]/10"
                  style={{ left: `${dragRect.x * 100}%`, top: `${dragRect.y * 100}%`, width: `${dragRect.w * 100}%`, height: `${dragRect.h * 100}%` }}
                />
              ) : null}

              {sel && annotationCopy ? (
                <div className="absolute z-30 -translate-x-1/2 -translate-y-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-xl" style={{ left: sel.x, top: sel.y - 8 }}>
                  <div className="flex items-center gap-1">
                    {CATEGORIES.map((c) => (
                      <button key={c} type="button" onClick={() => void applyCategory(c)} className="h-6 w-6 rounded-full border border-black/20 transition hover:scale-110" style={{ backgroundColor: CATEGORY_COLORS[c] }} title={annotationCopy.categories[c]} aria-label={annotationCopy.categories[c]} />
                    ))}
                    <button type="button" onClick={() => { setNoteDraft({ rects: sel.rects, text: sel.text, value: "" }); setSel(null); }} className="ml-1 rounded-lg border border-[var(--line)] px-2 py-1 text-[10px] font-semibold">
                      {annotationCopy.noteLabel}
                    </button>
                  </div>
                </div>
              ) : null}

              {noteDraft ? (
                <div className="absolute left-1/2 top-6 z-30 w-72 -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-xl">
                  <textarea
                    value={noteDraft.value}
                    onChange={(e) => setNoteDraft({ ...noteDraft, value: e.target.value })}
                    rows={3}
                    placeholder={annotationCopy?.notePlaceholder}
                    className="w-full resize-y rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-2 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setNoteDraft(null)} className="rounded-lg px-2.5 py-1 text-xs text-[var(--muted)]">
                      {annotationCopy?.cancelLabel}
                    </button>
                    <button type="button" onClick={() => void saveNote()} className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-bold text-[var(--accent-contrast)]">
                      {annotationCopy?.saveLabel}
                    </button>
                  </div>
                </div>
              ) : null}

              {pendingCapture ? (
                <div className="absolute left-1/2 top-6 z-30 -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-xl">
                  <p className="mb-2 text-xs font-semibold">{annotationCopy?.captureCategoryLabel}</p>
                  <div className="flex items-center gap-1.5">
                    {CATEGORIES.map((c) => (
                      <button key={c} type="button" onClick={() => { onCapture?.(pendingCapture.blob, pendingCapture.rect, c); setPendingCapture(null); }} className="h-7 w-7 rounded-full border border-black/20 transition hover:scale-110" style={{ backgroundColor: CATEGORY_COLORS[c] }} title={annotationCopy?.categories[c]} aria-label={annotationCopy?.categories[c]} />
                    ))}
                    <button type="button" onClick={() => setPendingCapture(null)} className="ml-1 rounded-lg px-2 py-1 text-xs text-[var(--muted)]">
                      {annotationCopy?.cancelLabel}
                    </button>
                  </div>
                </div>
              ) : null}

              {activeAnnotation ? (
                <div className="absolute left-1/2 top-6 z-30 w-64 -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-xl">
                  <p className="text-[10px] font-bold uppercase tracking-wide" style={{ color: CATEGORY_COLORS[activeAnnotation.category] }}>
                    {annotationCopy?.categories[activeAnnotation.category]} · {annotationCopy?.kindLabels[activeAnnotation.kind]}
                  </p>
                  {activeAnnotation.note ? <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed">{activeAnnotation.note}</p> : null}
                  {activeAnnotation.selectedText ? <p className="mt-1.5 line-clamp-3 text-xs italic text-[var(--muted)]">« {activeAnnotation.selectedText.slice(0, 200)} »</p> : null}
                  {activeAnnotation.kind === "capture" && activeAnnotation.filePath ? (
                    <a href={`/api/library/files/signed?path=${encodeURIComponent(activeAnnotation.filePath)}`} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-xs font-semibold text-[var(--accent)] hover:underline">
                      {annotationCopy?.openCaptureLabel}
                    </a>
                  ) : null}
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setActiveAnn(null)} className="rounded-lg px-2.5 py-1 text-xs text-[var(--muted)]">
                      {annotationCopy?.cancelLabel}
                    </button>
                    <button type="button" onClick={() => { onDeleteAnnotation?.(activeAnnotation.id); setActiveAnn(null); }} className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white">
                      {annotationCopy?.deleteLabel}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
