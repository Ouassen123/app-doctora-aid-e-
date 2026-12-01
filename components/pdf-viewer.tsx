"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import * as pdfjs from "pdfjs-dist";
import "pdfjs-dist/web/pdf_viewer.css";

import type { PdfViewerCopy } from "@/shared/types";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type PdfViewerProps = {
  fileUrl: string;
  initialPage?: number;
  onPageChange?: (page: number) => void;
  onDocumentReady?: (numPages: number) => void;
  copy: PdfViewerCopy;
};

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;
const ZOOM_STEP = 0.2;

function clampPage(page: number, numPages: number): number {
  return Math.min(Math.max(1, Math.round(page)), Math.max(1, numPages));
}

export function PdfViewer({ fileUrl, initialPage = 1, onPageChange, onDocumentReady, copy }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const renderTask = useRef<pdfjs.RenderTask | null>(null);
  const [doc, setDoc] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(clampPage(initialPage, 1));
  const [scale, setScale] = useState(1.15);
  const [pageInput, setPageInput] = useState(String(initialPage));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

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
    // initialPage n'est lu qu'à l'ouverture du document
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileUrl]);

  // Rendu de la page courante
  useEffect(() => {
    if (!doc || !canvasRef.current) {
      return;
    }

    let cancelled = false;
    setLoading(true);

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

      // Calque texte — nécessaire à la sélection/surlignage (story 3.4)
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

  const percent = numPages > 0 ? Math.round((page / numPages) * 100) : 0;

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
          <button type="button" onClick={() => setScale((s) => Math.max(MIN_SCALE, +(s - ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]" aria-label={copy.zoomOutLabel}>
            −
          </button>
          <span className="w-12 text-center text-xs text-[var(--muted)]">{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => setScale((s) => Math.min(MAX_SCALE, +(s + ZOOM_STEP).toFixed(2)))} className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-xs font-semibold transition hover:border-[var(--accent)]" aria-label={copy.zoomInLabel}>
            +
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto bg-[var(--surface-soft)] p-4">
        {error ? (
          <div className="flex h-full items-center justify-center">
            <p className="rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">{copy.errorLabel}</p>
          </div>
        ) : (
          <div className="mx-auto w-fit">
            {loading ? <p className="py-8 text-center text-xs text-[var(--muted)]">{copy.loadingLabel}</p> : null}
            <div className="relative shadow-lg" style={{ width: canvasSize.w || undefined, height: canvasSize.h || undefined }}>
              <canvas ref={canvasRef} className="block" />
              <div ref={textLayerRef} className="textLayer" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
