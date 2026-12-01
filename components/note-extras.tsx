"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";

import type { AttachmentRow } from "@/server/notes/attachments";
import type { NoteExtrasCopy } from "@/shared/types";

type LinkedArticle = { id: string; title: string };
type LibraryArticle = { id: string; title: string };

function fmtSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} Mo`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${bytes} o`;
}

export function NoteExtras({ noteId, copy }: { noteId: string; copy: NoteExtrasCopy }) {
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [linked, setLinked] = useState<LinkedArticle[]>([]);
  const [library, setLibrary] = useState<LibraryArticle[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    fetch(`/api/notes/${noteId}/attachments`)
      .then((r) => (r.ok ? r.json() : { attachments: [] }))
      .then((d) => setAttachments(d.attachments ?? []))
      .catch(() => undefined);

    fetch(`/api/notes/${noteId}/links`)
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((d) => setLinked(d.articles ?? []))
      .catch(() => undefined);
  }, [noteId]);

  useEffect(() => {
    refresh();
    fetch("/api/library/articles")
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((d) => setLibrary(d.articles ?? []))
      .catch(() => undefined);
  }, [refresh]);

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file, file.name);

    const response = await fetch(`/api/notes/${noteId}/attachments`, { method: "POST", body: form }).catch(() => null);
    const data = await response?.json().catch(() => null);
    setUploading(false);

    if (response?.ok && data?.attachment) {
      setAttachments((prev) => [data.attachment, ...prev]);
    } else {
      setError(data?.error ?? "upload_failed");
    }
  }

  async function removeAttachment(id: string) {
    await fetch(`/api/notes/${noteId}/attachments/${id}`, { method: "DELETE" }).catch(() => null);
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  async function linkArticle(articleId: string) {
    const response = await fetch(`/api/notes/${noteId}/links`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
    }).catch(() => null);

    if (response?.ok) {
      const article = library.find((a) => a.id === articleId);
      if (article) setLinked((prev) => (prev.some((l) => l.id === articleId) ? prev : [...prev, article]));
    }
  }

  async function unlinkArticle(articleId: string) {
    await fetch(`/api/notes/${noteId}/links`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
    }).catch(() => null);
    setLinked((prev) => prev.filter((a) => a.id !== articleId));
  }

  const errorLabels: Record<string, string> = {
    invalid_file: copy.invalidFileLabel,
    file_too_large: copy.tooLargeLabel,
    quota_exceeded: copy.quotaLabel,
    upload_failed: copy.errorLabel,
  };

  return (
    <div className="space-y-4 border-t border-[var(--line)] pt-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{copy.attachmentsTitle}</h3>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="rounded-full border border-[var(--line)] px-3 py-1 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-40">
            {uploading ? copy.uploadingLabel : copy.attachLabel}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
              e.target.value = "";
            }}
          />
        </div>
        {error ? <p className="text-xs font-semibold text-rose-300">{errorLabels[error] ?? copy.errorLabel}</p> : null}
        <ul className="space-y-1">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-2 text-xs">
              <a href={`/api/library/files/signed?path=${encodeURIComponent(a.filePath)}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-semibold text-[var(--accent)] hover:underline">
                {a.fileName || a.filePath.split("/").pop()}
              </a>
              <span className="shrink-0 text-[var(--muted)]">{fmtSize(a.fileSize)}</span>
              <button type="button" onClick={() => void removeAttachment(a.id)} className="shrink-0 text-[var(--muted)] hover:text-rose-300" aria-label={copy.removeLabel}>
                ×
              </button>
            </li>
          ))}
          {attachments.length === 0 ? <li className="text-xs text-[var(--muted)]">{copy.noAttachmentsLabel}</li> : null}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{copy.linksTitle}</h3>
        <ul className="space-y-1">
          {linked.map((a) => (
            <li key={a.id} className="flex items-center gap-2 text-xs">
              <Link href={`/bibliotheque/${a.id}`} className="min-w-0 flex-1 truncate font-semibold text-[var(--accent)] hover:underline">
                {a.title}
              </Link>
              <button type="button" onClick={() => void unlinkArticle(a.id)} className="shrink-0 text-[var(--muted)] hover:text-rose-300" aria-label={copy.unlinkLabel}>
                ×
              </button>
            </li>
          ))}
          {linked.length === 0 ? <li className="text-xs text-[var(--muted)]">{copy.noLinksLabel}</li> : null}
        </ul>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) void linkArticle(e.target.value);
            e.target.value = "";
          }}
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        >
          <option value="">{copy.linkPlaceholder}</option>
          {library
            .filter((a) => !linked.some((l) => l.id === a.id))
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}
