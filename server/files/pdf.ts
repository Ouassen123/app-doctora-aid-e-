export const DEFAULT_QUOTA_BYTES = 2_147_483_648; // 2 Go
export const MAX_FILE_BYTES = 104_857_600; // 100 Mo par fichier
export const USER_FILES_BUCKET = "user-files";

const PDF_MAGIC = "%PDF-";

export function isPdfBuffer(bytes: Uint8Array): boolean {
  if (bytes.length < 5) {
    return false;
  }

  const header = new TextDecoder().decode(bytes.slice(0, 5));
  return header === PDF_MAGIC;
}

export function userStoragePrefix(userId: string): string {
  return `user_${userId}`;
}

export function buildStoragePath(userId: string): string {
  return `${userStoragePrefix(userId)}/${crypto.randomUUID()}.pdf`;
}

const UUID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Chemin strictement attendu : user_{uid}/{uuid}.pdf — rien d'autre ne doit
// être lu, signé ou supprimé.
export function isUserFilePath(userId: string, path: string | null | undefined): path is string {
  if (!path) {
    return false;
  }

  const parts = path.split("/");

  return parts.length === 2 && parts[0] === userStoragePrefix(userId) && UUID_SEGMENT.test(parts[1].replace(/\.pdf$/i, "")) && parts[1].toLowerCase().endsWith(".pdf");
}

// Variante large pour tout objet possédé (captures incluses) :
// préfixe user_{uid}/ strict, pas de traversal — utilisé avant remove().
export function isOwnedStoragePath(userId: string, path: string | null | undefined): path is string {
  return typeof path === "string" && path.startsWith(`${userStoragePrefix(userId)}/`) && !path.includes("..") && !path.includes("//");
}

export type QuotaCheck = {
  allowed: boolean;
  quotaBytes: number;
  usedBytes: number;
  remainingBytes: number;
};

export function evaluateQuota(usedBytes: number, incomingBytes: number, quotaBytes: number = DEFAULT_QUOTA_BYTES): QuotaCheck {
  const remainingBytes = Math.max(0, quotaBytes - usedBytes);

  return {
    allowed: incomingBytes <= remainingBytes,
    quotaBytes,
    usedBytes,
    remainingBytes,
  };
}
