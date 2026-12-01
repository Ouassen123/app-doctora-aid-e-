import type { SupabaseClient } from "@supabase/supabase-js";

import type { AnnotationCategory } from "@/server/reading/annotations";

export type NoteRow = {
  id: string;
  userId: string;
  title: string;
  content: unknown;
  contentText: string;
  folder: string | null;
  category: AnnotationCategory | null;
  isFavorite: boolean;
  isIdea: boolean;
  isQuestion: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type NoteRepository = {
  list(userId: string): Promise<NoteRow[]>;
  findById(id: string, userId: string): Promise<NoteRow | null>;
  insert(row: { userId: string; title: string; content: unknown; contentText: string }): Promise<NoteRow>;
  update(id: string, userId: string, patch: Partial<Pick<NoteRow, "title" | "content" | "contentText" | "folder" | "category" | "isFavorite" | "isIdea" | "isQuestion">>): Promise<NoteRow | null>;
  remove(id: string, userId: string): Promise<boolean>;
  listTags(userId: string): Promise<string[]>;
  setTags(noteId: string, userId: string, tags: string[]): Promise<void>;
  search(userId: string, query: string): Promise<NoteRow[]>;
};

export type NoteErrorCode = "invalid_title" | "invalid_content" | "invalid_category" | "invalid_tag" | "not_found";

export class NoteError extends Error {
  constructor(public readonly code: NoteErrorCode) {
    super(code);
    this.name = "NoteError";
  }
}

const MAX_TITLE = 200;
const MAX_CONTENT_TEXT = 200_000;
const MAX_TAGS = 20;
const CATEGORIES = ["problem", "discovery", "concept", "definition", "idea"];

/** Extrait le texte brut d'un document TipTap/ProseMirror (parcours récursif). */
export function extractText(node: unknown, depth = 0): string {
  if (depth > 40 || node == null || typeof node !== "object") {
    return "";
  }

  if (Array.isArray(node)) {
    return node.map((n) => extractText(n, depth + 1)).join(" ");
  }

  const obj = node as { type?: string; text?: string; content?: unknown };
  const parts: string[] = [];

  if (obj.type === "text" && typeof obj.text === "string") {
    parts.push(obj.text);
  }

  if (Array.isArray(obj.content)) {
    parts.push(extractText(obj.content, depth + 1));
  }

  return parts.join(" ");
}

export function sanitizeTitle(title: unknown): string {
  return typeof title === "string" ? title.slice(0, MAX_TITLE).trim() : "";
}

/** Valide et normalise le contenu : doc jsonb + texte plat dérivé côté serveur. */
export function sanitizeContent(content: unknown): { doc: object; text: string } {
  if (typeof content !== "object" || content === null || Array.isArray(content)) {
    throw new NoteError("invalid_content");
  }

  const text = extractText(content).replace(/\s+/g, " ").trim().slice(0, MAX_CONTENT_TEXT);

  return { doc: content as object, text };
}

export function sanitizeTag(tag: unknown): string {
  const t = typeof tag === "string" ? tag.trim().toLowerCase() : "";

  if (t.length < 1 || t.length > 60) {
    throw new NoteError("invalid_tag");
  }

  return t;
}

export function sanitizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags) || tags.length > MAX_TAGS) {
    throw new NoteError("invalid_tag");
  }

  return [...new Set(tags.map(sanitizeTag))];
}

export function sanitizeCategory(category: unknown): AnnotationCategory | null {
  if (category == null) {
    return null;
  }

  if (!CATEGORIES.includes(category as string)) {
    throw new NoteError("invalid_category");
  }

  return category as AnnotationCategory;
}

export function sanitizeFolder(folder: unknown): string | null {
  const f = typeof folder === "string" ? folder.trim().slice(0, 120) : "";
  return f.length > 0 ? f : null;
}

export async function createNote({ repo, userId, title, content }: { repo: NoteRepository; userId: string; title?: unknown; content?: unknown }): Promise<NoteRow> {
  const { doc, text } = sanitizeContent(content ?? { type: "doc", content: [] });

  return repo.insert({ userId, title: sanitizeTitle(title), content: doc, contentText: text });
}

export type UpdateNotePatch = {
  title?: unknown;
  content?: unknown;
  folder?: unknown;
  category?: unknown;
  isFavorite?: unknown;
  isIdea?: unknown;
  isQuestion?: unknown;
  tags?: unknown;
};

export async function updateNote({ repo, id, userId, patch }: { repo: NoteRepository; id: string; userId: string; patch: UpdateNotePatch }): Promise<NoteRow> {
  const update: Parameters<NoteRepository["update"]>[2] = {};

  if (patch.title !== undefined) {
    update.title = sanitizeTitle(patch.title);
  }

  if (patch.content !== undefined) {
    const { doc, text } = sanitizeContent(patch.content);
    update.content = doc;
    update.contentText = text;
  }

  if (patch.folder !== undefined) {
    update.folder = sanitizeFolder(patch.folder);
  }

  if (patch.category !== undefined) {
    update.category = sanitizeCategory(patch.category);
  }

  if (patch.isFavorite !== undefined) {
    update.isFavorite = patch.isFavorite === true;
  }

  if (patch.isIdea !== undefined) {
    update.isIdea = patch.isIdea === true;
  }

  if (patch.isQuestion !== undefined) {
    update.isQuestion = patch.isQuestion === true;
  }

  const row = await repo.update(id, userId, update);

  if (!row) {
    throw new NoteError("not_found");
  }

  if (patch.tags !== undefined) {
    await repo.setTags(id, userId, sanitizeTags(patch.tags));
    row.tags = sanitizeTags(patch.tags);
  }

  return row;
}

type DbRow = {
  id: string;
  user_id: string;
  title: string;
  content: unknown;
  content_text: string;
  folder: string | null;
  category: string | null;
  is_favorite: boolean;
  is_idea: boolean;
  is_question: boolean;
  created_at: string;
  updated_at: string;
};

function toRow(db: DbRow, tags: string[] = []): NoteRow {
  return {
    id: db.id,
    userId: db.user_id,
    title: db.title,
    content: db.content,
    contentText: db.content_text,
    folder: db.folder,
    category: db.category as AnnotationCategory | null,
    isFavorite: db.is_favorite,
    isIdea: db.is_idea,
    isQuestion: db.is_question,
    tags,
    createdAt: db.created_at,
    updatedAt: db.updated_at,
  };
}

async function fetchTagsMap(supabase: SupabaseClient, userId: string, noteIds: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();

  if (noteIds.length === 0) {
    return map;
  }

  const { data } = await supabase.from("note_tags").select("note_id, tag").eq("user_id", userId).in("note_id", noteIds);

  for (const row of (data ?? []) as { note_id: string; tag: string }[]) {
    const list = map.get(row.note_id) ?? [];
    list.push(row.tag);
    map.set(row.note_id, list);
  }

  return map;
}

const NOTE_COLUMNS = "id, user_id, title, content, content_text, folder, category, is_favorite, is_idea, is_question, created_at, updated_at";

export function createNoteRepository(supabase: SupabaseClient): NoteRepository {
  const table = () => supabase.from("research_notes");

  return {
    async list(userId) {
      const { data, error } = await table().select(NOTE_COLUMNS).eq("user_id", userId).order("updated_at", { ascending: false });

      if (error) {
        throw error;
      }

      const rows = (data ?? []) as DbRow[];
      const tagsMap = await fetchTagsMap(supabase, userId, rows.map((r) => r.id));
      return rows.map((r) => toRow(r, tagsMap.get(r.id) ?? []));
    },
    async findById(id, userId) {
      const { data, error } = await table().select(NOTE_COLUMNS).eq("id", id).eq("user_id", userId).maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        return null;
      }

      const tagsMap = await fetchTagsMap(supabase, userId, [id]);
      return toRow(data as DbRow, tagsMap.get(id) ?? []);
    },
    async insert(row) {
      const { data, error } = await table()
        .insert({ user_id: row.userId, title: row.title, content: row.content, content_text: row.contentText })
        .select(NOTE_COLUMNS)
        .single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
    async update(id, userId, patch) {
      const update: Record<string, unknown> = { updated_at: new Date().toISOString() };

      if (patch.title !== undefined) update.title = patch.title;
      if (patch.content !== undefined) update.content = patch.content;
      if (patch.contentText !== undefined) update.content_text = patch.contentText;
      if (patch.folder !== undefined) update.folder = patch.folder;
      if (patch.category !== undefined) update.category = patch.category;
      if (patch.isFavorite !== undefined) update.is_favorite = patch.isFavorite;
      if (patch.isIdea !== undefined) update.is_idea = patch.isIdea;
      if (patch.isQuestion !== undefined) update.is_question = patch.isQuestion;

      const { data, error } = await table().update(update).eq("id", id).eq("user_id", userId).select(NOTE_COLUMNS).maybeSingle();

      if (error) {
        throw error;
      }

      if (!data) {
        return null;
      }

      const tagsMap = await fetchTagsMap(supabase, userId, [id]);
      return toRow(data as DbRow, tagsMap.get(id) ?? []);
    },
    async remove(id, userId) {
      const { error } = await table().delete().eq("id", id).eq("user_id", userId);

      if (error) {
        throw error;
      }

      return true;
    },
    async listTags(userId) {
      const { data, error } = await supabase.from("note_tags").select("tag").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return [...new Set(((data ?? []) as { tag: string }[]).map((r) => r.tag))].sort();
    },
    async setTags(noteId, userId, tags) {
      const { error: delError } = await supabase.from("note_tags").delete().eq("note_id", noteId).eq("user_id", userId);

      if (delError) {
        throw delError;
      }

      if (tags.length > 0) {
        const { error } = await supabase.from("note_tags").insert(tags.map((tag) => ({ note_id: noteId, user_id: userId, tag })));

        if (error) {
          throw error;
        }
      }
    },
    async search(userId, query) {
      const { data, error } = await table()
        .select(NOTE_COLUMNS)
        .eq("user_id", userId)
        .textSearch("tsv", query, { type: "websearch", config: "french" });

      if (error) {
        throw error;
      }

      const rows = (data ?? []) as DbRow[];
      const tagsMap = await fetchTagsMap(supabase, userId, rows.map((r) => r.id));
      return rows.map((r) => toRow(r, tagsMap.get(r.id) ?? []));
    },
  };
}
