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
