import type { SupabaseClient } from "@supabase/supabase-js";

import { IMAGE_EXTENSIONS, IMAGE_MIME, sniffImageFormat } from "@/server/files/image";
import { evaluateQuota, isOwnedStoragePath, isPdfBuffer, MAX_FILE_BYTES, userStoragePrefix, type QuotaCheck } from "@/server/files/pdf";
import type { FileStore } from "@/server/files/upload";

export type AttachmentRow = {
  id: string;
  noteId: string;
  userId: string;
  filePath: string;
  fileName: string;
  fileSize: number;
  mime: string;
  createdAt: string;
};

export type AttachmentRepository = {
  list(noteId: string, userId: string): Promise<AttachmentRow[]>;
  insert(row: Omit<AttachmentRow, "id" | "createdAt">): Promise<AttachmentRow>;
  findById(id: string, userId: string): Promise<AttachmentRow | null>;
  remove(id: string, userId: string): Promise<boolean>;
};

export type AttachmentErrorCode = "not_found" | "invalid_file" | "file_too_large" | "quota_exceeded" | "upload_failed";

export class AttachmentError extends Error {
  constructor(public readonly code: AttachmentErrorCode, public readonly quota?: QuotaCheck) {
    super(code);
    this.name = "AttachmentError";
  }
}

/** MIME réel déduit des magic bytes — jamais le type client. */
export function sniffAttachmentMime(bytes: Uint8Array): string | null {
  if (isPdfBuffer(bytes)) {
    return "application/pdf";
  }

  const img = sniffImageFormat(bytes);
  return img ? IMAGE_MIME[img] : null;
}

function extensionFor(mime: string, bytes: Uint8Array): string {
  if (mime === "application/pdf") {
    return "pdf";
  }

  const img = sniffImageFormat(bytes);
  return img ? IMAGE_EXTENSIONS[img] : "bin";
}

export type AttachFileInput = {
  repo: AttachmentRepository;
  store: FileStore;
  userId: string;
  noteId: string;
  bytes: Uint8Array;
  fileName?: string;
};

/** Attache un fichier à une note : sniff → taille → quota → upload → ligne. */
export async function attachFile({ repo, store, userId, noteId, bytes, fileName }: AttachFileInput): Promise<AttachmentRow> {
  const mime = sniffAttachmentMime(bytes);

  if (!mime) {
    throw new AttachmentError("invalid_file");
  }

  if (bytes.length > MAX_FILE_BYTES) {
    throw new AttachmentError("file_too_large");
  }

  const [usedBytes, quotaBytes] = await Promise.all([store.usedBytes(userId), store.quotaBytes(userId)]);
  const quota = evaluateQuota(usedBytes, bytes.length, quotaBytes);

  if (!quota.allowed) {
    throw new AttachmentError("quota_exceeded", quota);
  }

  const filePath = `${userStoragePrefix(userId)}/attachments/${crypto.randomUUID()}.${extensionFor(mime, bytes)}`;

  try {
    await store.upload(filePath, bytes, mime);
  } catch {
    throw new AttachmentError("upload_failed");
  }

  try {
    return await repo.insert({
      noteId,
      userId,
      filePath,
      fileName: (fileName ?? "").slice(0, 200),
      fileSize: bytes.length,
      mime,
    });
  } catch (error) {
    // Compensation : l'objet ne doit pas devenir orphelin
    await store.remove(filePath).catch(() => undefined);
    throw error;
  }
}

/** Détache un fichier : ligne supprimée + objet storage retiré (quota libéré). */
export async function detachFile({ repo, store, userId, id }: { repo: AttachmentRepository; store: FileStore; userId: string; id: string }): Promise<AttachmentRow> {
  const row = await repo.findById(id, userId);

  if (!row) {
    throw new AttachmentError("not_found");
  }

  if (isOwnedStoragePath(userId, row.filePath)) {
    await store.remove(row.filePath).catch(() => undefined);
  }

  await repo.remove(id, userId);

  return row;
}

type DbRow = {
  id: string;
  note_id: string;
  user_id: string;
  file_path: string;
  file_name: string;
  file_size: number;
  mime: string;
  created_at: string;
};

function toRow(db: DbRow): AttachmentRow {
  return { id: db.id, noteId: db.note_id, userId: db.user_id, filePath: db.file_path, fileName: db.file_name, fileSize: db.file_size, mime: db.mime, createdAt: db.created_at };
}

export function createAttachmentRepository(supabase: SupabaseClient): AttachmentRepository {
  const table = () => supabase.from("note_attachments");

  return {
    async list(noteId, userId) {
      const { data, error } = await table().select("*").eq("note_id", noteId).eq("user_id", userId).order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as DbRow[]).map(toRow);
    },
    async insert(row) {
      const { data, error } = await table()
        .insert({ note_id: row.noteId, user_id: row.userId, file_path: row.filePath, file_name: row.fileName, file_size: row.fileSize, mime: row.mime })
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
