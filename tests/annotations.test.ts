import { describe, expect, it } from "vitest";

import { sniffImageFormat } from "@/server/files/image";
import {
  AnnotationError,
  createAnnotation,
  deleteAnnotation,
  sanitizeGeometry,
  type AnnotationRepository,
  type AnnotationRow,
} from "@/server/reading/annotations";

function makeRepo(): AnnotationRepository & { rows: AnnotationRow[] } {
  const rows: AnnotationRow[] = [];
  let seq = 0;

  return {
    rows,
    async list(userId, articleId) {
      return rows.filter((r) => r.userId === userId && r.articleId === articleId);
    },
    async insert(row) {
      const full: AnnotationRow = { ...row, id: `ann-${++seq}`, createdAt: "2026-02-10T00:00:00Z", updatedAt: "2026-02-10T00:00:00Z" };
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

const RECT = { x: 0.1, y: 0.2, w: 0.3, h: 0.05 };

describe("annotations", () => {
  it("crée un surlignage overlay {page, géométrie, catégorie}", async () => {
    const repo = makeRepo();
    const ann = await createAnnotation({
      repo,
      userId: "u1",
      articleId: "a1",
      input: { page: 3, category: "problem", kind: "highlight", geometry: { rects: [RECT] }, selectedText: "le passage" },
    });

    expect(ann.page).toBe(3);
    expect(ann.category).toBe("problem");
    expect(ann.geometry?.rects).toHaveLength(1);
    expect(ann.selectedText).toBe("le passage");
  });

  it("rejette catégorie/kind/page invalides", async () => {
    const repo = makeRepo();
    const base = { repo, userId: "u1", articleId: "a1" };

    await expect(createAnnotation({ ...base, input: { page: 0, category: "idea", kind: "note", note: "x" } })).rejects.toMatchObject({ code: "invalid_page" });
    await expect(createAnnotation({ ...base, input: { page: 1, category: "mauve", kind: "note", note: "x" } })).rejects.toMatchObject({ code: "invalid_category" });
    await expect(createAnnotation({ ...base, input: { page: 1, category: "idea", kind: "scribble", note: "x" } })).rejects.toMatchObject({ code: "invalid_kind" });
  });

  it("highlight exige des rects ; note exige du texte ; capture exige un fichier", async () => {
    const repo = makeRepo();
    const base = { repo, userId: "u1", articleId: "a1" };

    await expect(createAnnotation({ ...base, input: { page: 1, category: "idea", kind: "highlight" } })).rejects.toMatchObject({ code: "invalid_geometry" });
    await expect(createAnnotation({ ...base, input: { page: 1, category: "idea", kind: "note", note: "   " } })).rejects.toMatchObject({ code: "missing_content" });
    await expect(createAnnotation({ ...base, input: { page: 1, category: "idea", kind: "capture" } })).rejects.toMatchObject({ code: "missing_content" });
  });

  it("capture refuse un file_path hors préfixe utilisateur", async () => {
    const repo = makeRepo();
    await expect(
      createAnnotation({
        repo,
        userId: "u1",
        articleId: "a1",
        input: { page: 1, category: "idea", kind: "capture", filePath: "user_other/captures/x.png" },
      }),
    ).rejects.toMatchObject({ code: "missing_content" });
  });

  it("sanitizeGeometry valide des rects normalisés [0,1]", () => {
    expect(sanitizeGeometry({ rects: [RECT] })).toEqual({ rects: [RECT] });
    expect(sanitizeGeometry({ point: { x: 0.5, y: 0.5 } })).toEqual({ point: { x: 0.5, y: 0.5 } });
    expect(sanitizeGeometry(null)).toBeNull();
    expect(() => sanitizeGeometry({ rects: [{ x: -0.1, y: 0, w: 1, h: 1 }] })).toThrowError(AnnotationError);
    expect(() => sanitizeGeometry({ rects: [] })).toThrowError(AnnotationError);
    expect(() => sanitizeGeometry({ point: { x: 1.5, y: 0 } })).toThrowError(AnnotationError);
    expect(() => sanitizeGeometry({ rects: [{ x: 0.9, y: 0.9, w: 0.5, h: 0.5 }] })).toThrowError(AnnotationError);
  });

  it("deleteAnnotation reste scopée au propriétaire", async () => {
    const repo = makeRepo();
    const ann = await createAnnotation({ repo, userId: "u1", articleId: "a1", input: { page: 1, category: "definition", kind: "note", note: "ma note" } });

    await expect(deleteAnnotation({ repo, userId: "u2", id: ann.id })).rejects.toMatchObject({ code: "not_found" });
    const deleted = await deleteAnnotation({ repo, userId: "u1", id: ann.id });
    expect(deleted.id).toBe(ann.id);
    expect(await repo.list("u1", "a1")).toHaveLength(0);
  });
});

describe("sniffImageFormat", () => {
  it("détecte PNG/JPEG/GIF/WEBP par magic bytes", () => {
    expect(sniffImageFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe("png");
    expect(sniffImageFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("jpeg");
    expect(sniffImageFormat(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]))).toBe("gif");
    expect(sniffImageFormat(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe("webp");
  });

  it("rejette non-images et buffers trop courts", () => {
    expect(sniffImageFormat(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(sniffImageFormat(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
