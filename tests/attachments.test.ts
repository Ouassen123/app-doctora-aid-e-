import { describe, expect, it } from "vitest";

import type { FileStore } from "@/server/files/upload";
import { attachFile, AttachmentError, createAttachmentRepository, detachFile, sniffAttachmentMime, type AttachmentRepository, type AttachmentRow } from "@/server/notes/attachments";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 1, 2, 3, 4, 5, 6, 7]);
const TXT = new Uint8Array([0x68, 0x65, 0x6c, 0x6c, 0x6f, 0, 0, 0, 0, 0, 0, 0]);

function makeStore(quota = 1000): FileStore & { files: Map<string, number> } {
  const files = new Map<string, number>();

  return {
    files,
    async usedBytes() {
      return [...files.values()].reduce((a, b) => a + b, 0);
    },
    async quotaBytes() {
      return quota;
    },
    async upload(path, bytes) {
      files.set(path, bytes.length);
    },
    async remove(path) {
      files.delete(path);
    },
    async signedUrl(path) {
      return `signed://${path}`;
    },
    async listPaths() {
      return [...files.keys()];
    },
  };
}

function makeRepo(failInsert = false): AttachmentRepository & { rows: AttachmentRow[] } {
  const rows: AttachmentRow[] = [];
  let seq = 0;

  return {
    rows,
    async list(noteId, userId) {
      return rows.filter((r) => r.noteId === noteId && r.userId === userId);
    },
    async insert(row) {
      if (failInsert) throw new Error("db_down");
      const full: AttachmentRow = { ...row, id: `att-${++seq}`, createdAt: "2026-02-12T00:00:00Z" };
      rows.push(full);
      return full;
    },
    async findById(id, userId) {
      return rows.find((r) => r.id === id && r.userId === userId) ?? null;
    },
    async remove(id, userId) {
      const i = rows.findIndex((r) => r.id === id && r.userId === userId);
      if (i >= 0) rows.splice(i, 1);
      return i >= 0;
    },
  };
}

describe("note attachments", () => {
  it("sniffAttachmentMime détecte PDF/images, rejette le reste", () => {
    expect(sniffAttachmentMime(PDF)).toBe("application/pdf");
    expect(sniffAttachmentMime(PNG)).toBe("image/png");
    expect(sniffAttachmentMime(TXT)).toBeNull();
  });

  it("attache une image sous user_{uid}/attachments/ (quota ok)", async () => {
    const store = makeStore();
    const repo = makeRepo();
    const att = await attachFile({ repo, store, userId: "u1", noteId: "n1", bytes: PNG, fileName: "img.png" });

    expect(att.filePath).toMatch(/^user_u1\/attachments\/.+\.png$/);
    expect(att.mime).toBe("image/png");
    expect(att.fileSize).toBe(PNG.length);
    expect(store.files.size).toBe(1);
  });

  it("rejette non-fichier, surcharge et quota", async () => {
    const store = makeStore(10);
    const repo = makeRepo();

    await expect(attachFile({ repo, store, userId: "u1", noteId: "n1", bytes: TXT })).rejects.toMatchObject({ code: "invalid_file" });
    await expect(attachFile({ repo, store, userId: "u1", noteId: "n1", bytes: PNG })).rejects.toMatchObject({ code: "quota_exceeded" });
    expect(store.files.size).toBe(0);
  });

  it("compense l'objet si l'insert échoue (pas d'orphelin)", async () => {
    const store = makeStore();
    const repo = makeRepo(true);

    await expect(attachFile({ repo, store, userId: "u1", noteId: "n1", bytes: PDF })).rejects.toThrow();
    expect(store.files.size).toBe(0);
  });

  it("detachFile retire la ligne + l'objet, scopé propriétaire", async () => {
    const store = makeStore();
    const repo = makeRepo();
    const att = await attachFile({ repo, store, userId: "u1", noteId: "n1", bytes: PNG });

    await expect(detachFile({ repo, store, userId: "u2", id: att.id })).rejects.toMatchObject({ code: "not_found" });

    await detachFile({ repo, store, userId: "u1", id: att.id });
    expect(store.files.size).toBe(0);
    expect(repo.rows).toHaveLength(0);
  });
});
