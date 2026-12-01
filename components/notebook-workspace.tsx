"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { NoteEditor } from "@/components/note-editor";
import { NoteExtras } from "@/components/note-extras";
import type { NoteRow } from "@/server/notes/notes";
import type { NotebookCopy } from "@/shared/types";

const CATEGORY_COLORS: Record<string, string> = {
  problem: "#ef4444",
  discovery: "#22c55e",
  concept: "#eab308",
  definition: "#3b82f6",
  idea: "#a855f7",
};
const CATEGORIES = ["problem", "discovery", "concept", "definition", "idea"];

const AUTOSAVE_MS = 3000; // ≤ 5 s exigé (FR-23)

type SaveState = "idle" | "saving" | "saved" | "error";

export function NotebookWorkspace({ copy }: { copy: NotebookCopy }) {
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [favOnly, setFavOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Record<string, unknown>>({});

  const load = useCallback((q = "") => {
    fetch(`/api/notes${q ? `?q=${encodeURIComponent(q)}` : ""}`)
      .then((r) => (r.ok ? r.json() : { notes: [] }))
      .then((data) => setNotes(data.notes ?? []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
    setLoaded(true);
  }, [load]);

  // Recherche plein texte (FR-27) — debounce léger
  useEffect(() => {
    const t = setTimeout(() => load(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query, load]);

  const selected = notes.find((n) => n.id === selectedId) ?? null;
  const visible = notes.filter((n) => (!favOnly || n.isFavorite) && (!tagFilter || n.tags.includes(tagFilter)));

  function patchSelected(patch: Record<string, unknown>, immediate = false) {
    if (!selectedId) {
      return;
    }

    pending.current = { ...pending.current, ...patch };
    setNotes((prev) => prev.map((n) => (n.id === selectedId ? { ...n, ...patch } : n)));

    if (timer.current) {
      clearTimeout(timer.current);
    }

    const flush = () => {
      const body = pending.current;
      pending.current = {};
      setSaveState("saving");

      void fetch(`/api/notes/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
        .then((r) => setSaveState(r.ok ? "saved" : "error"))
        .catch(() => setSaveState("error"));
    };

    if (immediate) {
      flush();
    } else {
      timer.current = setTimeout(flush, AUTOSAVE_MS);
    }
  }

  async function createNote() {
    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "", content: { type: "doc", content: [] } }),
    }).catch(() => null);

    if (response?.ok) {
      const data = await response.json();
      setNotes((prev) => [data.note, ...prev]);
      setSelectedId(data.note.id);
    }
  }

  async function deleteNote() {
    if (!selectedId) {
      return;
    }

    await fetch(`/api/notes/${selectedId}`, { method: "DELETE" }).catch(() => null);
    setNotes((prev) => prev.filter((n) => n.id !== selectedId));
    setSelectedId(null);
  }

  function addTag(raw: string) {
    const tag = raw.trim().toLowerCase();

    if (!tag || !selected || selected.tags.includes(tag)) {
      return;
    }

    patchSelected({ tags: [...selected.tags, tag] }, true);
  }

  const allTags = [...new Set(notes.flatMap((n) => n.tags))].sort();

  return (
    <div className="grid min-h-[60vh] gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,3fr)]">
      {/* Liste */}
      <aside className="space-y-2">
        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button type="button" onClick={() => void createNote()} className="shrink-0 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-bold text-[var(--accent-contrast)] transition hover:opacity-90">
            {copy.newLabel}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button type="button" onClick={() => setFavOnly((v) => !v)} className={`rounded-full border px-2.5 py-1 font-semibold transition ${favOnly ? "border-amber-400/60 bg-amber-500/10 text-amber-200" : "border-[var(--line)] text-[var(--muted)]"}`}>
            ★ {copy.favoritesLabel}
          </button>
          {allTags.slice(0, 8).map((t) => (
            <button key={t} type="button" onClick={() => setTagFilter(tagFilter === t ? "" : t)} className={`rounded-full border px-2.5 py-1 transition ${tagFilter === t ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]" : "border-[var(--line)] text-[var(--muted)]"}`}>
              #{t}
            </button>
          ))}
        </div>

        <ul className="space-y-1.5">
          {visible.map((note) => (
            <li key={note.id}>
              <button
                type="button"
                onClick={() => setSelectedId(note.id)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${selectedId === note.id ? "border-[var(--accent)] bg-[var(--accent)]/5" : "border-[var(--line)] hover:border-[var(--accent)]/50"}`}
              >
                <div className="flex items-center gap-2">
                  {note.category ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[note.category] }} /> : null}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{note.title || copy.untitledLabel}</span>
                  {note.isFavorite ? <span className="text-amber-400">★</span> : null}
                </div>
                <p className="mt-1 truncate text-xs text-[var(--muted)]">{note.contentText || "—"}</p>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--muted)]">
                  {note.folder ? <span className="rounded bg-[var(--surface-soft)] px-1.5 py-0.5">📁 {note.folder}</span> : null}
                  {note.tags.slice(0, 3).map((t) => (
                    <span key={t}>#{t}</span>
                  ))}
                  <span className="ml-auto">{new Date(note.updatedAt).toLocaleDateString()}</span>
                </div>
              </button>
            </li>
          ))}
          {loaded && visible.length === 0 ? <li className="py-8 text-center text-xs text-[var(--muted)]">{copy.emptyLabel}</li> : null}
        </ul>
      </aside>

      {/* Éditeur */}
      <section>
        {!selected ? (
          <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[var(--line)] p-8">
            <p className="text-sm text-[var(--muted)]">{copy.selectLabel}</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <input
                value={selected.title}
                onChange={(e) => patchSelected({ title: e.target.value })}
                placeholder={copy.untitledLabel}
                className="min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 py-1.5 text-xl font-bold outline-none transition focus:border-[var(--line)] focus:bg-[var(--surface)]"
              />
              <span className="shrink-0 text-xs text-[var(--muted)]">
                {saveState === "saving" ? copy.savingLabel : saveState === "saved" ? copy.savedLabel : saveState === "error" ? copy.saveErrorLabel : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button type="button" onClick={() => patchSelected({ isFavorite: !selected.isFavorite }, true)} className={`rounded-full border px-3 py-1.5 font-semibold transition ${selected.isFavorite ? "border-amber-400/60 bg-amber-500/10 text-amber-200" : "border-[var(--line)] text-[var(--muted)]"}`}>
                ★ {copy.favoriteLabel}
              </button>
              <button type="button" onClick={() => patchSelected({ isIdea: !selected.isIdea }, true)} className={`rounded-full border px-3 py-1.5 font-semibold transition ${selected.isIdea ? "border-violet-400/60 bg-violet-500/10 text-violet-200" : "border-[var(--line)] text-[var(--muted)]"}`}>
                💡 {copy.ideaLabel}
              </button>
              <button type="button" onClick={() => patchSelected({ isQuestion: !selected.isQuestion }, true)} className={`rounded-full border px-3 py-1.5 font-semibold transition ${selected.isQuestion ? "border-sky-400/60 bg-sky-500/10 text-sky-200" : "border-[var(--line)] text-[var(--muted)]"}`}>
                ? {copy.questionLabel}
              </button>
              <input
                defaultValue={selected.folder ?? ""}
                key={`folder-${selected.id}`}
                onBlur={(e) => patchSelected({ folder: e.target.value }, true)}
                placeholder={copy.folderPlaceholder}
                className="w-36 rounded-full border border-[var(--line)] bg-transparent px-3 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-[var(--muted)]">{copy.categoryLabel}</span>
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => patchSelected({ category: selected.category === c ? null : c }, true)}
                  className={`h-5 w-5 rounded-full border-2 transition ${selected.category === c ? "scale-110 border-white" : "border-transparent opacity-70 hover:opacity-100"}`}
                  style={{ backgroundColor: CATEGORY_COLORS[c] }}
                  title={copy.categories[c]}
                  aria-label={copy.categories[c]}
                />
              ))}
            </div>

            <NoteEditor key={selected.id} content={selected.content} onChange={(doc) => patchSelected({ content: doc })} />

            <div className="flex flex-wrap items-center gap-1.5">
              {selected.tags.map((t) => (
                <span key={t} className="flex items-center gap-1 rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-xs">
                  #{t}
                  <button type="button" onClick={() => patchSelected({ tags: selected.tags.filter((x) => x !== t) }, true)} className="text-[var(--muted)] hover:text-rose-300" aria-label={`remove ${t}`}>
                    ×
                  </button>
                </span>
              ))}
              <input
                key={`tag-${selected.id}`}
                placeholder={copy.tagsPlaceholder}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag((e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
                className="w-32 rounded-full border border-[var(--line)] bg-transparent px-3 py-1 text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>

            <NoteExtras noteId={selected.id} copy={copy.extras} />

            <div className="border-t border-[var(--line)] pt-3">
              <button type="button" onClick={() => void deleteNote()} className="rounded-full border border-rose-500/40 px-4 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10">
                {copy.deleteLabel}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
