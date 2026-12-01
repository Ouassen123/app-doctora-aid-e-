import { describe, expect, it } from "vitest";

import { DEFAULT_QUOTA_BYTES, isPdfBuffer, isUserFilePath, userStoragePrefix } from "@/server/files/pdf";
import { deleteArticleFile, purgeOrphanFiles, uploadPdfArticle, UploadError, type CleanupLogger, type FileStore } from "@/server/files/upload";
import { saveArticleForUser, type ArticleRepository, type LibraryArticleRow, type NewArticleRecord } from "@/server/library/save-article";

const USER_A = "11111111-1111-1111-1111-111111111111";
const USER_B = "22222222-2222-2222-2222-222222222222";

const PDF_BYTES = new TextEncoder().encode("%PDF-1.7 corps de test");
const NOT_PDF = new TextEncoder().encode("Ceci est un fichier texte déguisé.");

class InMemoryFileStore implements FileStore {
  files = new Map<string, Uint8Array>();
  removed: string[] = [];
  quota = DEFAULT_QUOTA_BYTES;
  failNextUpload = false;

  private prefixOf(path: string) {
    return path.split("/")[0];
  }

  async usedBytes(userId: string) {
    const prefix = userStoragePrefix(userId);
    let total = 0;

    for (const [path, bytes] of this.files) {
      if (this.prefixOf(path) === prefix) {
        total += bytes.length;
      }
    }

    return total;
  }

  async listPaths(userId: string) {
    const prefix = userStoragePrefix(userId);
    return [...this.files.keys()].filter((path) => this.prefixOf(path) === prefix);
  }

  async quotaBytes() {
    return this.quota;
  }

  async upload(path: string, bytes: Uint8Array) {
    if (this.failNextUpload) {
      this.failNextUpload = false;
      throw new Error("storage down");
    }

    // Reproduit le trigger quota : la somme réelle + l'entrant ne doit jamais
    // dépasser le quota, même si deux uploads arrivent en même temps.
    const prefix = this.prefixOf(path);
    let used = 0;

    for (const [existing, data] of this.files) {
      if (this.prefixOf(existing) === prefix) {
        used += data.length;
      }
    }

    if (used + bytes.length > this.quota) {
      throw new Error("storage_quota_exceeded");
    }

    this.files.set(path, bytes);
  }

  failNextRemove = false;

  async remove(path: string) {
    if (this.failNextRemove) {
      this.failNextRemove = false;
      throw new Error("remove failed");
    }

    this.files.delete(path);
    this.removed.push(path);
  }

  async signedUrl(path: string) {
    return `https://signed.example/${path}`;
  }
}

class InMemoryRepo implements ArticleRepository {
  rows: LibraryArticleRow[] = [];
  authors: Record<string, string[]> = {};
  failNextInsert: { code?: string } | null = null;
  private seq = 0;

  private toRow(record: NewArticleRecord): LibraryArticleRow {
    return {
      id: `art-${++this.seq}`,
      userId: record.userId,
      source: record.source,
      sourceId: record.sourceId,
      doi: record.doi,
      title: record.title,
      normalizedTitle: record.normalizedTitle,
      year: record.year,
      abstract: record.abstract,
      url: record.url,
      status: "saved",
      possibleDuplicateOf: record.possibleDuplicateOf,
      filePath: record.filePath,
      priority: null,
      createdAt: new Date().toISOString(),
    };
  }

  async findById(articleId: string, userId: string) {
    return this.rows.find((row) => row.id === articleId && row.userId === userId) ?? null;
  }

  async findByDoi(userId: string, doi: string) {
    return this.rows.find((row) => row.userId === userId && row.doi === doi) ?? null;
  }

  async findBySourceId(userId: string, source: string, sourceId: string) {
    return this.rows.find((row) => row.userId === userId && row.source === source && row.sourceId === sourceId) ?? null;
  }

  async findByTitleYear(userId: string, normalizedTitle: string, year: number | null) {
    return this.rows.find((row) => row.userId === userId && row.normalizedTitle === normalizedTitle && row.year === year) ?? null;
  }

  async insertArticle(record: NewArticleRecord) {
    if (this.failNextInsert) {
      const failure = this.failNextInsert;
      this.failNextInsert = null;
      throw failure;
    }

    if (this.rows.some((row) => row.userId === record.userId && row.source === record.source && row.sourceId === record.sourceId)) {
      throw { code: "23505" };
    }

    if (record.doi && this.rows.some((row) => row.userId === record.userId && row.doi === record.doi)) {
      throw { code: "23505" };
    }

    const row = this.toRow(record);
    this.rows.push(row);
    return row;
  }

  async insertAuthors(articleId: string, names: string[]) {
    this.authors[articleId] = names;
  }

  async deleteArticle(articleId: string, userId: string) {
    this.rows = this.rows.filter((row) => !(row.id === articleId && row.userId === userId));
  }

  async clearFilePath(articleId: string, userId: string) {
    const row = this.rows.find((item) => item.id === articleId && item.userId === userId);

    if (row) {
      row.filePath = null;
    }
  }

  async listFilePaths(userId: string) {
    return this.rows.filter((row) => row.userId === userId && row.filePath).map((row) => row.filePath as string);
  }

  async listByUser(userId: string) {
    return this.rows.filter((row) => row.userId === userId);
  }

  async updatePriority(articleId: string, userId: string, priority: string | null) {
    const row = this.rows.find((item) => item.id === articleId && item.userId === userId);

    if (row) {
      row.priority = priority;
    }
  }
  async updateStatus(articleId: string, userId: string, status: string) {
    for (const r of this.rows) {
      if (r.id === articleId && r.userId === userId) {
        r.status = status;
      }
    }
  }

  async listAuthors(articleId: string) {
    return this.authors[articleId] ?? [];
  }
}

const meta = { title: "Analyse des réseaux de neurones", authors: ["A. Diallo"], year: 2023 };

describe("story 2.4 — ajout manuel", () => {
  it("ajoute un article manuellement sans PDF, provenance manual", async () => {
    const repo = new InMemoryRepo();
    const result = await saveArticleForUser(repo, USER_A, {
      source: "manual",
      sourceId: "manual_abc123",
      title: "Saisie manuelle sans fichier",
      authors: ["J. Dupont"],
      year: 2020,
    });

    expect(result.status).toBe("created");
    expect(result.article.source).toBe("manual");
    expect(result.article.filePath).toBeNull();
    expect(repo.rows).toHaveLength(1);
  });
});

describe("story 2.4 — import PDF", () => {
  it("importe un PDF valide : fichier stocké sous user_{uid}/, article créé, provenance manual", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const result = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });

    expect(result.save.status).toBe("created");
    expect(result.save.article.source).toBe("manual");
    expect(result.save.article.sourceId).toMatch(/^upload_[0-9a-f]{64}$/);
    expect(result.filePath).toMatch(new RegExp(`^${userStoragePrefix(USER_A)}/[0-9a-f-]+\\.pdf$`));
    expect(store.files.get(result.filePath as string)).toEqual(PDF_BYTES);
    expect(result.save.article.filePath).toBe(result.filePath);
    expect(store.removed).toHaveLength(0);
  });

  it("rejette un fichier non PDF (magic bytes) : aucun objet stocké, aucune ligne", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: NOT_PDF, meta })).rejects.toMatchObject({
      name: "UploadError",
      code: "not_pdf",
    });

    expect(isPdfBuffer(NOT_PDF)).toBe(false);
    expect(store.files.size).toBe(0);
    expect(repo.rows).toHaveLength(0);
  });

  it("quota dépassé : refus avant écriture, rien de stocké", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    store.quota = PDF_BYTES.length - 1; // le fichier seul dépasse déjà le quota

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta })).rejects.toMatchObject({
      name: "UploadError",
      code: "quota_exceeded",
    });

    expect(store.files.size).toBe(0);
    expect(repo.rows).toHaveLength(0);
  });

  it("deux uploads concurrents du même fichier : un seul article, un seul objet conservé", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();

    const [first, second] = await Promise.all([
      uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta }),
      uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta }),
    ]);

    const statuses = [first.save.status, second.save.status].sort();
    expect(statuses).toEqual(["already_saved", "created"]);
    expect(repo.rows).toHaveLength(1);

    // Un seul objet reste en storage, que le doublon ait été détecté avant
    // l'upload (pré-contrôle) ou compensé après (course 23505).
    expect(store.files.size).toBe(1);
    expect(store.removed.length).toBeLessThanOrEqual(1);
  });

  it("deux uploads concurrents dépassant le quota ensemble : le second est refusé", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    // Deux fichiers distincts (contenu différent → sourceId différent, pas de
    // dédup) mais tous deux avec l'en-tête PDF valide.
    const big1 = new Uint8Array(1000).fill(0x41);
    big1.set(new TextEncoder().encode("%PDF-"), 0);
    const big2 = new Uint8Array(1000).fill(0x42);
    big2.set(new TextEncoder().encode("%PDF-"), 0);
    store.quota = 1500; // un seul fichier de 1000 passe, pas deux

    const results = await Promise.allSettled([
      uploadPdfArticle({ store, repo, userId: USER_A, bytes: big1, meta: { title: "Premier gros fichier" } }),
      uploadPdfArticle({ store, repo, userId: USER_A, bytes: big2, meta: { title: "Second gros fichier" } }),
    ]);

    const failures = results.filter((r) => r.status === "rejected");
    const successes = results.filter((r) => r.status === "fulfilled");

    expect(failures).toHaveLength(1);
    expect((failures[0] as PromiseRejectedResult).reason).toMatchObject({ name: "UploadError", code: "quota_exceeded" });
    expect(successes).toHaveLength(1);
    expect(await store.usedBytes(USER_A)).toBeLessThanOrEqual(store.quota);
  });

  it("isolation : les fichiers et le quota de B sont invisibles de A et inversement", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();

    const a = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });
    await uploadPdfArticle({ store, repo, userId: USER_B, bytes: PDF_BYTES, meta });

    expect(a.filePath).toContain(userStoragePrefix(USER_A));
    expect(await store.usedBytes(USER_A)).toBe(PDF_BYTES.length);
    expect(await store.usedBytes(USER_B)).toBe(PDF_BYTES.length);
    expect(repo.rows).toHaveLength(2);

    // findById scopé : B ne voit pas l'article de A
    expect(await repo.findById(a.save.article.id, USER_B)).toBeNull();
  });

  it("suppression du fichier : objet retiré, file_path vidé, quota libéré", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const result = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });

    expect(await store.usedBytes(USER_A)).toBe(PDF_BYTES.length);

    const removed = await deleteArticleFile({ store, repo, userId: USER_A, articleId: result.save.article.id });

    expect(removed).toBe(result.filePath);
    expect(store.files.size).toBe(0);
    expect(await store.usedBytes(USER_A)).toBe(0);
    expect((await repo.findById(result.save.article.id, USER_A))?.filePath).toBeNull();

    // Seul le propriétaire peut supprimer : tentative de B → article introuvable
    const other = await deleteArticleFile({ store, repo, userId: USER_B, articleId: "nimporte" });
    expect(other).toBeNull();
  });

  it("échec d'insertion après upload : le fichier orphelin est compensé", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    repo.failNextInsert = { code: "XX000" }; // erreur interne, pas un conflit

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta })).rejects.toMatchObject({ code: "XX000" });

    expect(store.files.size).toBe(0);
    expect(store.removed).toHaveLength(1);
    expect(repo.rows).toHaveLength(0);
  });

  it("ré-upload du même fichier : already_saved, aucun octet écrit, métadonnées préservées", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const first = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });

    const second = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta: { ...meta, title: "Titre différent" } });

    expect(second.save.status).toBe("already_saved");
    expect(second.save.article.id).toBe(first.save.article.id);
    expect(second.save.article.title).toBe(meta.title); // jamais écrasé
    expect(store.files.size).toBe(1);
    expect(repo.rows).toHaveLength(1);
  });

  it("distingue les erreurs : upload storage en échec → upload_failed", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    store.failNextUpload = true;

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta })).rejects.toMatchObject({
      name: "UploadError",
      code: "upload_failed",
    });
  });

  it("UploadError expose un code exploitable par la route", () => {
    const error = new UploadError("quota_exceeded", "x");
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe("quota_exceeded");
  });
});

describe("story 2.4 — durcissements post-revue", () => {
  it("isUserFilePath valide strictement user_{uid}/{uuid}.pdf", () => {
    const valid = `${userStoragePrefix(USER_A)}/123e4567-e89b-12d3-a456-426614174000.pdf`;
    expect(isUserFilePath(USER_A, valid)).toBe(true);
    // Traversal, autre utilisateur, mauvaise extension, format libre → rejetés
    expect(isUserFilePath(USER_A, `${userStoragePrefix(USER_A)}/../x.pdf`)).toBe(false);
    expect(isUserFilePath(USER_A, `${userStoragePrefix(USER_B)}/123e4567-e89b-12d3-a456-426614174000.pdf`)).toBe(false);
    expect(isUserFilePath(USER_A, `${userStoragePrefix(USER_A)}/123e4567-e89b-12d3-a456-426614174000.exe`)).toBe(false);
    expect(isUserFilePath(USER_A, `${userStoragePrefix(USER_A)}/mon-fichier.pdf`)).toBe(false);
    expect(isUserFilePath(USER_A, `${userStoragePrefix(USER_A)}/sous/dossier/f.pdf`)).toBe(false);
    expect(isUserFilePath(USER_A, null)).toBe(false);
  });

  it("échec de compensation : journalisé avec path + cause, erreur propagée", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const entries: { action: string; path: string; detail?: string }[] = [];
    const log: CleanupLogger = async (entry) => {
      entries.push(entry);
    };

    repo.failNextInsert = { code: "XX000" };
    store.failNextRemove = true; // la compensation elle-même échoue → orphelin

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta, log })).rejects.toMatchObject({ code: "XX000" });

    expect(entries).toHaveLength(1);
    expect(entries[0].action).toBe("compensation_failed");
    expect(entries[0].path).toContain(userStoragePrefix(USER_A));
    expect(entries[0].detail).toContain("XX000");
    expect(store.files.size).toBe(1); // orphelin conservé, traçable via le journal
  });

  it("échec de suppression de fichier : delete_failed journalisé, erreur propagée", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const entries: { action: string }[] = [];
    const log: CleanupLogger = async (entry) => {
      entries.push(entry);
    };

    const result = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });
    store.failNextRemove = true;

    await expect(
      deleteArticleFile({ store, repo, userId: USER_A, articleId: result.save.article.id, log }),
    ).rejects.toThrow("remove failed");

    expect(entries[0].action).toBe("delete_failed");
    // file_path inchangé : la ligne référence encore l'objet présent
    expect((await repo.findById(result.save.article.id, USER_A))?.filePath).toBe(result.filePath);
  });

  it("purge d'orphelins : supprime les objets non référencés du propriétaire seulement", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    const entries: { action: string; path: string }[] = [];
    const log: CleanupLogger = async (entry) => {
      entries.push(entry);
    };

    const kept = await uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta });
    const orphanPath = `${userStoragePrefix(USER_A)}/aaaaaaaa-1111-2222-3333-444444444444.pdf`;
    const otherUserObject = `${userStoragePrefix(USER_B)}/bbbbbbbb-1111-2222-3333-444444444444.pdf`;
    const malformed = `${userStoragePrefix(USER_A)}/fichier-libre.pdf`;

    store.files.set(orphanPath, PDF_BYTES);
    store.files.set(otherUserObject, PDF_BYTES);
    store.files.set(malformed, PDF_BYTES); // n'est pas un format applicatif → ignoré

    const removed = await purgeOrphanFiles({ store, repo, userId: USER_A, log });

    expect(removed).toEqual([orphanPath]);
    expect(entries.map((e) => e.action)).toEqual(["orphan_purged"]);
    expect(store.files.has(kept.filePath as string)).toBe(true); // référencé → conservé
    expect(store.files.has(otherUserObject)).toBe(true); // autre user → jamais touché
    expect(store.files.has(malformed)).toBe(true); // format non applicatif → ignoré
    expect(store.files.has(orphanPath)).toBe(false);
  });

  it("erreur storage contrôlée : storage_invalid_path → invalid_path", async () => {
    const repo = new InMemoryRepo();
    const store = new InMemoryFileStore();
    store.upload = async () => {
      throw new Error("new row violates ... storage_invalid_path");
    };

    await expect(uploadPdfArticle({ store, repo, userId: USER_A, bytes: PDF_BYTES, meta })).rejects.toMatchObject({
      name: "UploadError",
      code: "invalid_path",
    });
  });
});
