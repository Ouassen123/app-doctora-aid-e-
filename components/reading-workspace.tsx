"use client";

import { useState } from "react";

import { PdfViewer } from "@/components/pdf-viewer";
import type { ReadingCopy } from "@/shared/types";

type ReadingWorkspaceProps = {
  articleTitle: string;
  fileUrl: string | null;
  fileError: boolean;
  copy: ReadingCopy;
  panel: React.ReactNode;
};

export function ReadingWorkspace({ articleTitle, fileUrl, fileError, copy, panel }: ReadingWorkspaceProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-3">
        <h1 className="line-clamp-1 text-lg font-bold">{articleTitle}</h1>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="shrink-0 rounded-full border border-[var(--accent)]/50 px-4 py-1.5 text-xs font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/10 lg:hidden"
        >
          {copy.panelTitle}
        </button>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-0 lg:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
        <section className="min-h-0 overflow-hidden">
          {fileError ? (
            <div className="flex h-full items-center justify-center p-6">
              <p className="rounded-full border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200">{copy.fileErrorLabel}</p>
            </div>
          ) : fileUrl ? (
            <PdfViewer fileUrl={fileUrl} copy={copy.viewer} />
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
