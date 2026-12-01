import { describe, expect, it } from "vitest";

import {
  createNote,
  extractText,
  NoteError,
  sanitizeCategory,
  sanitizeContent,
  sanitizeTags,
  sanitizeTitle,
  updateNote,
  type NoteRepository,
  type NoteRow,
} from "@/server/notes/notes";

function makeRepo(): NoteRepository & { rows: NoteRow[]; tagsByNote: Map<string, string[]> } {
  const rows: NoteRow[] = [];
  const tagsByNote = new Map<string, string[]>();
  let seq = 0;

  const toPublic = (r: NoteRow): NoteRow => ({ ...r, tags: tagsByNote.get(r.id) ?? [] });

  return {
    rows,
    tagsByNote,
    async list(userId) {
      return rows.filter((r) => r.userId === userId).map(toPublic);
    },
    async findById(id, userId) {
      const r = rows.find((x) => x.id === id && x.userId === userId);
      return r ? toPublic(r) : null;
    },
    async insert(row) {
      const full: NoteRow = {
        id: `n-${++seq}`,
        userId: row.userId,
        title: row.title,
        content: row.content,
        contentText: row.contentText,
        folder: null,
        category: null,
        isFavorite: false,
        isIdea: false,
        isQuestion: false,
        tags: [],
        createdAt: "2026-02-12T00:00:00Z",
        updatedAt: "2026-02-12T00:00:00Z",
      };
      rows.push(full);
      return toPublic(full);
    },
    async update(id, userId, patch) {
      const r = rows.find((x) => x.id === id && x.userId === userId);
      if (!r) return null;
      Object.assign(r, patch);
      return toPublic(r);
    },
    async remove(id, userId) {
      const i = rows.findIndex((x) => x.id === id && x.userId === userId);
      if (i >= 0) rows.splice(i, 1);
      return i >= 0;
    },
    async listTags(userId) {
      return [...new Set(rows.filter((r) => r.userId === userId).flatMap((r) => tagsByNote.get(r.id) ?? []))].sort();
    },
    async setTags(noteId, userId, tags) {
      const r = rows.find((x) => x.id === noteId && x.userId === userId);
      if (r) tagsByNote.set(noteId, tags);
    },
    async search(userId, query) {
      const q = query.toLowerCase();
      return rows.filter((r) => r.userId === userId && (r.title.toLowerCase().includes(q) || r.contentText.toLowerCase().includes(q))).map(toPublic);
    },
  };
}

const DOC = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Gap méthodologique" }] },
    { type: "paragraph", content: [{ type: "text", text: "Peu de travaux sur la " }, { type: "text", marks: [{ type: "bold" }], text: "validation externe" }] },
  ],
};

describe("notes", () => {
  it("extractText aplatit un document TipTap (gras inclus, récursif)", () => {
    const text = extractText(DOC);
    expect(text).toContain("Gap méthodologique");
    expect(text).toContain("validation externe");
    expect(extractText(null)).toBe("");
    expect(extractText("string")).toBe("");
  });

  it("sanitizeContent rejette non-objets et dérive le texte", () => {
    expect(() => sanitizeContent("html")).toThrowError(NoteError);
    expect(() => sanitizeContent([1, 2])).toThrowError(NoteError);
    const { text } = sanitizeContent(DOC);
    expect(text).toContain("Gap");
  });

  it("sanitize* bornent titre/tags/catégorie", () => {
    expect(sanitizeTitle("x".repeat(300)).length).toBe(200);
    expect(sanitizeTags([" ML ", "ml", "NLP"])).toEqual(["ml", "nlp"]);
    expect(() => sanitizeTags(["ok", 42])).toThrowError(NoteError);
    expect(sanitizeCategory("idea")).toBe("idea");
    expect(sanitizeCategory(null)).toBeNull();
    expect(() => sanitizeCategory("orange")).toThrowError(NoteError);
  });

  it("createNote persiste titre + doc + texte dérivé", async () => {
    const repo = makeRepo();
    const note = await createNote({ repo, userId: "u1", title: "  Ma note ", content: DOC });
    expect(note.title).toBe("Ma note");
    expect(note.contentText).toContain("validation externe");
  });

  it("updateNote met à jour content+texte, favori, dossier, tags ; scopée user", async () => {
    const repo = makeRepo();
    const note = await createNote({ repo, userId: "u1", title: "n", content: DOC });

    const updated = await updateNote({
      repo,
      id: note.id,
      userId: "u1",
      patch: { isFavorite: true, folder: "  Thèse ", tags: ["important"], content: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "nouveau texte" }] }] } },
    });

    expect(updated.isFavorite).toBe(true);
    expect(updated.folder).toBe("Thèse");
    expect(updated.tags).toEqual(["important"]);
    expect(updated.contentText).toContain("nouveau texte");

    await expect(updateNote({ repo, id: note.id, userId: "u2", patch: { title: "hack" } })).rejects.toMatchObject({ code: "not_found" });
  });

  it("recherche scopée user_id (FR-27, ISO-1)", async () => {
    const repo = makeRepo();
    await createNote({ repo, userId: "u1", title: "gap", content: DOC });
    await createNote({ repo, userId: "u2", title: "gap autre", content: DOC });

    const mine = await repo.search("u1", "gap");
    expect(mine).toHaveLength(1);
    expect(mine[0].userId).toBe("u1");
  });
});
