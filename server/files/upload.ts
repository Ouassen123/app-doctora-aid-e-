import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildStoragePath,
  DEFAULT_QUOTA_BYTES,
  evaluateQuota,
  isPdfBuffer,
  isUserFilePath,
  MAX_FILE_BYTES,
  USER_FILES_BUCKET,
  userStoragePrefix,
  type QuotaCheck,
} from "@/server/files/pdf";
import type { ArticleRepository, SaveArticleResult } from "@/server/library/save-article";
import { saveArticleForUser } from "@/server/library/save-article";
import { validateArticleInput, type SaveArticleInput } from "@/server/library/validation";

export type UploadErrorCode = "not_pdf" | "file_too_large" | "quota_exceeded" | "upload_failed" | "invalid_path";

export class UploadError extends Error {
  readonly code: UploadErrorCode;

  constructor(code: UploadErrorCode, message: string) {
    super(message);
    this.name = "UploadError";
    this.code = code;
  }
}

export type FileStore = {
  usedBytes(userId: string): Promise<number>;
  quotaBytes(userId: string): Promise<number>;
  listPaths(userId: string): Promise<string[]>;
  upload(path: string, bytes: Uint8Array, contentType?: string): Promise<void>;
  remove(path: string): Promise<void>;
  signedUrl(path: string, expiresInSeconds: number): Promise<string>;
};

export type CleanupAction = "compensation_failed" | "orphan_purged" | "delete_failed";

export type CleanupLogger = (entry: { userId: string; path: string; action: CleanupAction; detail?: string }) => Promise<void>;

const noopLog: CleanupLogger = async () => undefined;

export type UploadPdfParams = {
  store: FileStore;
  repo: ArticleRepository;
  userId: string;
  bytes: Uint8Array;
  meta: Omit<SaveArticleInput, "source" | "sourceId" | "filePath">;
  log?: CleanupLogger;
};

export type UploadPdfResult = {
  save: SaveArticleResult;
  filePath: string | null;
  sizeBytes: number;
  quota: QuotaCheck;
};

export async function getQuotaState(store: FileStore, userId: string): Promise<QuotaCheck> {
  const [usedBytes, quotaBytes] = await Promise.all([store.usedBytes(userId), store.quotaBytes(userId)]);
  return evaluateQuota(usedBytes, 0, quotaBytes);
}

function isQuotaError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return message.includes("storage_quota_exceeded");
}

function isInvalidPathError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return message.includes("storage_invalid_path");
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }

  return String(error);
}

async function compensateRemove(store: FileStore, log: CleanupLogger, userId: string, path: string, cause: unknown): Promise<void> {
  try {
    await store.remove(path);
  } catch (error) {
    // La compensation échoue : l'objet devient orphelin et consomme du quota.
    // On journalise path + cause pour un nettoyage ultérieur — jamais silencieux.
    const detail = `cause=${describeError(cause)}; remove_error=${describeError(error)}`;
    await log({ userId, path, action: "compensation_failed", detail }).catch(() => undefined);
  }
}

async function fileHash(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function uploadPdfArticle(params: UploadPdfParams): Promise<UploadPdfResult> {
  const { store, repo, userId, bytes, meta, log = noopLog } = params;

  if (!isPdfBuffer(bytes)) {
    throw new UploadError("not_pdf", "Le fichier n'est pas un PDF valide.");
  }

  const sizeBytes = bytes.length;

  if (sizeBytes > MAX_FILE_BYTES) {
    throw new UploadError("file_too_large", "Fichier trop volumineux (100 Mo maximum).");
  }

  const quota = await getQuotaState(store, userId);

  if (sizeBytes > quota.remainingBytes) {
    throw new UploadError("quota_exceeded", "Quota de stockage dépassé.");
  }

  // sourceId déterministe : ré-upload du même fichier → already_saved, jamais de
  // nouvelle ligne ni d'écrasement des métadonnées existantes.
  const sourceId = `upload_${await fileHash(bytes)}`;

  // Pré-contrôle : si l'article est déjà en bibliothèque, on n'écrit même pas le
  // fichier (économise le quota). L'identité exacte du fichier est couverte par
  // sourceId ; DOI et titre+année couvrent les doublons connus.
  const prevalidated = validateArticleInput({ ...meta, source: "manual", sourceId });

  const existing =
    (prevalidated.doi ? await repo.findByDoi(userId, prevalidated.doi) : null) ??
    (await repo.findBySourceId(userId, "manual", sourceId)) ??
    (await repo.findByTitleYear(userId, prevalidated.normalizedTitle, prevalidated.year));

  if (existing && existing.source === "manual" && existing.sourceId === sourceId) {
    return {
      save: { status: "already_saved", article: existing },
      filePath: existing.filePath,
      sizeBytes: 0,
      quota,
    };
  }

  const path = buildStoragePath(userId);

  try {
    await store.upload(path, bytes);
  } catch (error) {
    if (isQuotaError(error)) {
      throw new UploadError("quota_exceeded", "Quota de stockage dépassé.");
    }

    if (isInvalidPathError(error)) {
      throw new UploadError("invalid_path", "Chemin de stockage invalide.");
    }

    throw new UploadError("upload_failed", "Échec de l'envoi du fichier.");
  }

  let save: SaveArticleResult;

  try {
    save = await saveArticleForUser(repo, userId, {
      ...meta,
      source: "manual",
      sourceId,
      filePath: path,
    });
  } catch (error) {
    await compensateRemove(store, log, userId, path, error);
    throw error;
  }

  if (save.status === "already_saved") {
    // La ligne existante garde ses métadonnées (et son éventuel fichier) : le
    // fichier qui vient d'être envoyé est inutile → compensation immédiate.
    await compensateRemove(store, log, userId, path, "already_saved");

    return {
      save,
      filePath: save.article.filePath,
      sizeBytes,
      quota: evaluateQuota(quota.usedBytes, 0, quota.quotaBytes),
    };
  }

  return {
    save,
    filePath: path,
    sizeBytes,
    quota: evaluateQuota(quota.usedBytes + sizeBytes, 0, quota.quotaBytes),
  };
}

export async function deleteArticleFile(params: {
  store: FileStore;
  repo: ArticleRepository;
  userId: string;
  articleId: string;
  log?: CleanupLogger;
}): Promise<string | null> {
  const { store, repo, userId, articleId, log = noopLog } = params;
  const article = await repo.findById(articleId, userId);
  const path = article?.filePath;

  if (!path || !isUserFilePath(userId, path)) {
    return null;
  }

  try {
    await store.remove(path);
  } catch (error) {
    await log({ userId, path, action: "delete_failed", detail: describeError(error) }).catch(() => undefined);
    throw error;
  }

  await repo.clearFilePath(articleId, userId);

  return path;
}

// Purge des objets orphelins : fichiers présents sous user_{uid}/ en storage
// mais référencés par aucun article. Jamais hors du préfixe du propriétaire.
export async function purgeOrphanFiles(params: {
  store: FileStore;
  repo: ArticleRepository;
  userId: string;
  log?: CleanupLogger;
}): Promise<string[]> {
  const { store, repo, userId, log = noopLog } = params;
  const [paths, referenced] = await Promise.all([store.listPaths(userId), repo.listFilePaths(userId)]);
  const referencedSet = new Set(referenced);
  const removed: string[] = [];

  for (const path of paths) {
    // Double garde : ne jamais toucher un objet hors du préfixe du propriétaire
    // ou un objet dont le format n'est pas celui d'un fichier applicatif.
    if (!isUserFilePath(userId, path) || referencedSet.has(path)) {
      continue;
    }

    try {
      await store.remove(path);
      removed.push(path);
      await log({ userId, path, action: "orphan_purged" }).catch(() => undefined);
    } catch (error) {
      await log({ userId, path, action: "delete_failed", detail: describeError(error) }).catch(() => undefined);
    }
  }

  return removed;
}

const PAGE = 1000;

export function createSupabaseFileStore(supabase: SupabaseClient): FileStore {
  const bucket = supabase.storage.from(USER_FILES_BUCKET);

  async function listEntries(userId: string) {
    const prefix = userStoragePrefix(userId);
    const entries: { name: string; size: number }[] = [];
    let offset = 0;

    for (;;) {
      const { data, error } = await bucket.list(prefix, { limit: PAGE, offset });

      if (error) {
        throw error;
      }

      for (const entry of data ?? []) {
        const size = (entry.metadata as { size?: number } | null)?.size;
        entries.push({ name: `${prefix}/${entry.name}`, size: typeof size === "number" ? size : 0 });
      }

      if (!data || data.length < PAGE) {
        break;
      }

      offset += PAGE;
    }

    return entries;
  }

  return {
    async usedBytes(userId) {
      let total = 0;

      for (const entry of await listEntries(userId)) {
        total += entry.size;
      }

      return total;
    },

    async listPaths(userId) {
      return (await listEntries(userId)).map((entry) => entry.name);
    },

    async quotaBytes(userId) {
      const { data } = await supabase
        .from("doctoral_profiles")
        .select("storage_quota_bytes")
        .eq("user_id", userId)
        .maybeSingle();

      const quota = (data as { storage_quota_bytes?: number } | null)?.storage_quota_bytes;
      return typeof quota === "number" && quota > 0 ? quota : DEFAULT_QUOTA_BYTES;
    },

    async upload(path, bytes, contentType = "application/pdf") {
      const { error } = await bucket.upload(path, bytes, { contentType, upsert: false });

      if (error) {
        throw error;
      }
    },

    async remove(path) {
      const { error } = await bucket.remove([path]);

      if (error) {
        throw error;
      }
    },

    async signedUrl(path, expiresInSeconds) {
      const { data, error } = await bucket.createSignedUrl(path, expiresInSeconds);

      if (error || !data?.signedUrl) {
        throw error ?? new Error("signed_url_failed");
      }

      return data.signedUrl;
    },
  };
}

// Journal durable des opérations de nettoyage storage (compensation échouée,
// orphelin purgé, suppression échouée) — table storage_cleanup_log, lecture
// réservée au service-role. Best-effort : un échec d'insert n'interrompt pas.
export function createCleanupLogger(supabase: SupabaseClient): CleanupLogger {
  return async (entry) => {
    await supabase
      .from("storage_cleanup_log")
      .insert({ user_id: entry.userId, path: entry.path, action: entry.action, detail: entry.detail ?? null })
      .then(({ error }) => {
        if (error) {
          console.error("[storage_cleanup_log]", error.message, entry.path, entry.action);
        }
      });
  };
}
