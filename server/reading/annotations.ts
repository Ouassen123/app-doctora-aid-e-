import type { SupabaseClient } from "@supabase/supabase-js";

export const ANNOTATION_CATEGORIES = ["problem", "discovery", "concept", "definition", "idea"] as const;
export type AnnotationCategory = (typeof ANNOTATION_CATEGORIES)[number];

export const ANNOTATION_KINDS = ["highlight", "note", "capture"] as const;
export type AnnotationKind = (typeof ANNOTATION_KINDS)[number];

export type Rect = { x: number; y: number; w: number; h: number };

export type AnnotationGeometry = { rects?: Rect[]; point?: { x: number; y: number } };

export type AnnotationRow = {
  id: string;
  userId: string;
  articleId: string;
  page: number;
  category: AnnotationCategory;
  kind: AnnotationKind;
  geometry: AnnotationGeometry | null;
  selectedText: string | null;
  note: string | null;
  filePath: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AnnotationRepository = {
  list(userId: string, articleId: string): Promise<AnnotationRow[]>;
  insert(row: Omit<AnnotationRow, "id" | "createdAt" | "updatedAt">): Promise<AnnotationRow>;
  findById(id: string, userId: string): Promise<AnnotationRow | null>;
  remove(id: string, userId: string): Promise<boolean>;
};

export type AnnotationErrorCode = "invalid_page" | "invalid_category" | "invalid_kind" | "invalid_geometry" | "missing_content" | "not_found";

export class AnnotationError extends Error {
  constructor(public readonly code: AnnotationErrorCode) {
    super(code);
    this.name = "AnnotationError";
  }
}

const MAX_TEXT = 20000;
const MAX_RECTS = 200;

export function isAnnotationCategory(value: unknown): value is AnnotationCategory {
  return typeof value === "string" && (ANNOTATION_CATEGORIES as readonly string[]).includes(value);
}

export function isAnnotationKind(value: unknown): value is AnnotationKind {
  return typeof value === "string" && (ANNOTATION_KINDS as readonly string[]).includes(value);
}

function isUnitRect(value: unknown): value is Rect {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const r = value as Rect;

  return [r.x, r.y, r.w, r.h].every((n) => typeof n === "number" && Number.isFinite(n)) && r.x >= 0 && r.y >= 0 && r.w > 0 && r.h > 0 && r.x <= 1 && r.y <= 1 && r.x + r.w <= 1.0001 && r.y + r.h <= 1.0001;
}

export function sanitizeGeometry(input: unknown): AnnotationGeometry | null {
  if (input == null) {
    return null;
  }

  if (typeof input !== "object" || Array.isArray(input)) {
    throw new AnnotationError("invalid_geometry");
  }

  const { rects, point } = input as { rects?: unknown; point?: unknown };
  const out: AnnotationGeometry = {};

  if (rects != null) {
    if (!Array.isArray(rects) || rects.length === 0 || rects.length > MAX_RECTS || !rects.every(isUnitRect)) {
      throw new AnnotationError("invalid_geometry");
    }

    out.rects = rects;
  }

  if (point != null) {
    const p = point as { x?: unknown; y?: unknown };

    if (typeof p?.x !== "number" || typeof p?.y !== "number" || p.x < 0 || p.y < 0 || p.x > 1 || p.y > 1) {
      throw new AnnotationError("invalid_geometry");
    }

    out.point = { x: p.x, y: p.y };
  }

  if (!out.rects && !out.point) {
    throw new AnnotationError("invalid_geometry");
  }

  return out;
}

export type CreateAnnotationInput = {
  page: unknown;
  category: unknown;
  kind: unknown;
  geometry?: unknown;
  selectedText?: unknown;
  note?: unknown;
  filePath?: unknown;
};

/** Crée une annotation overlay — le PDF n'est jamais modifié (AD-10). */
export async function createAnnotation({
  repo,
  userId,
  articleId,
  input,
}: {
  repo: AnnotationRepository;
  userId: string;
  articleId: string;
  input: CreateAnnotationInput;
}): Promise<AnnotationRow> {
  const { page, category, kind } = input;

  if (!Number.isInteger(page) || (page as number) < 1) {
    throw new AnnotationError("invalid_page");
  }

  if (!isAnnotationCategory(category)) {
    throw new AnnotationError("invalid_category");
  }

  if (!isAnnotationKind(kind)) {
    throw new AnnotationError("invalid_kind");
  }

  const geometry = sanitizeGeometry(input.geometry);
  const selectedText = typeof input.selectedText === "string" ? input.selectedText.slice(0, MAX_TEXT) : null;
  const note = typeof input.note === "string" ? input.note.slice(0, MAX_TEXT) : null;
  const filePath = typeof input.filePath === "string" ? input.filePath : null;

  if (filePath != null && !filePath.startsWith(`user_${userId}/`)) {
    throw new AnnotationError("missing_content");
  }

  // Garde-fous par type : highlight → géométrie requise ; note → texte requis ;
  // capture → fichier requis.
  if (kind === "highlight" && !geometry?.rects?.length) {
    throw new AnnotationError("invalid_geometry");
  }

  if (kind === "note" && (!note || note.trim().length === 0)) {
    throw new AnnotationError("missing_content");
  }

  if (kind === "capture" && !filePath) {
    throw new AnnotationError("missing_content");
  }

  return repo.insert({
    userId,
    articleId,
    page: page as number,
    category,
    kind,
    geometry,
    selectedText,
    note,
    filePath,
  });
}

export async function deleteAnnotation({ repo, userId, id }: { repo: AnnotationRepository; userId: string; id: string }): Promise<AnnotationRow> {
  const row = await repo.findById(id, userId);

  if (!row) {
    throw new AnnotationError("not_found");
  }

  await repo.remove(id, userId);

  return row;
}

type DbRow = {
  id: string;
  user_id: string;
  article_id: string;
  page: number;
  category: string;
  kind: string;
  geometry: unknown;
  selected_text: string | null;
  note: string | null;
  file_path: string | null;
  created_at: string;
  updated_at: string;
};

function toRow(db: DbRow): AnnotationRow {
  return {
    id: db.id,
    userId: db.user_id,
    articleId: db.article_id,
    page: db.page,
    category: db.category as AnnotationCategory,
    kind: db.kind as AnnotationKind,
    geometry: (db.geometry ?? null) as AnnotationGeometry | null,
    selectedText: db.selected_text,
    note: db.note,
    filePath: db.file_path,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
  };
}

export function createAnnotationRepository(supabase: SupabaseClient): AnnotationRepository {
  const table = () => supabase.from("article_annotations");

  return {
    async list(userId, articleId) {
      const { data, error } = await table()
        .select("*")
        .eq("user_id", userId)
        .eq("article_id", articleId)
        .order("page", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) {
        throw error;
      }

      return (data as DbRow[]).map(toRow);
    },
    async insert(row) {
      const { data, error } = await table()
        .insert({
          user_id: row.userId,
          article_id: row.articleId,
          page: row.page,
          category: row.category,
          kind: row.kind,
          geometry: row.geometry,
          selected_text: row.selectedText,
          note: row.note,
          file_path: row.filePath,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
    async findById(id, userId) {
      const { data, error } = await table().select("*").eq("id", id).eq("user_id", userId).maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as DbRow) : null;
    },
    async remove(id, userId) {
      const { error } = await table().delete().eq("id", id).eq("user_id", userId);

      if (error) {
        throw error;
      }

      return true;
    },
  };
}
