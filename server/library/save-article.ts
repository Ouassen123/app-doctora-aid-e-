import { userStoragePrefix } from "@/server/files/pdf";
import { validateArticleInput, ValidationError, type SaveArticleInput, type ValidatedArticleInput } from "@/server/library/validation";

export type LibraryArticleRow = {
  id: string;
  userId: string;
  source: string;
  sourceId: string;
  doi: string | null;
  title: string;
  normalizedTitle: string;
  year: number | null;
  abstract: string | null;
  url: string | null;
  status: string;
  possibleDuplicateOf: string | null;
  filePath: string | null;
  priority: string | null;
  createdAt: string;
};

export type SaveStatus = "created" | "already_saved" | "possible_duplicate";

export type SaveArticleResult = {
  status: SaveStatus;
  article: LibraryArticleRow;
  duplicateOf?: Pick<LibraryArticleRow, "id" | "title" | "doi" | "year">;
};

export type NewArticleRecord = {
  userId: string;
  source: string;
  sourceId: string;
  doi: string | null;
  title: string;
  normalizedTitle: string;
  year: number | null;
  abstract: string | null;
  url: string | null;
  possibleDuplicateOf: string | null;
  filePath: string | null;
};

export type ArticleRepository = {
  findById(articleId: string, userId: string): Promise<LibraryArticleRow | null>;
  findByDoi(userId: string, doi: string): Promise<LibraryArticleRow | null>;
  findBySourceId(userId: string, source: string, sourceId: string): Promise<LibraryArticleRow | null>;
  findByTitleYear(userId: string, normalizedTitle: string, year: number | null): Promise<LibraryArticleRow | null>;
  insertArticle(record: NewArticleRecord): Promise<LibraryArticleRow>;
  insertAuthors(articleId: string, names: string[]): Promise<void>;
  deleteArticle(articleId: string, userId: string): Promise<void>;
  clearFilePath(articleId: string, userId: string): Promise<void>;
  listFilePaths(userId: string): Promise<string[]>;
  listByUser(userId: string): Promise<LibraryArticleRow[]>;
  updatePriority(articleId: string, userId: string, priority: string | null): Promise<void>;
  updateStatus(articleId: string, userId: string, status: string): Promise<void>;
  listAuthors(articleId: string): Promise<string[]>;
};

export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

function toRecord(userId: string, input: ValidatedArticleInput, possibleDuplicateOf: string | null): NewArticleRecord {
  return {
    userId,
    source: input.source,
    sourceId: input.sourceId,
    doi: input.doi,
    title: input.title,
    normalizedTitle: input.normalizedTitle,
    year: input.year,
    abstract: input.abstract,
    url: input.url,
    possibleDuplicateOf,
    filePath: input.filePath,
  };
}

async function recoverConflict(repo: ArticleRepository, userId: string, input: ValidatedArticleInput): Promise<SaveArticleResult> {
  const existing = input.doi
    ? (await repo.findByDoi(userId, input.doi)) ?? (await repo.findBySourceId(userId, input.source, input.sourceId))
    : await repo.findBySourceId(userId, input.source, input.sourceId);

  if (!existing) {
    throw new Error("Conflit d'unicité sans doublon retrouvé.");
  }

  return { status: "already_saved", article: existing };
}

export async function saveArticleForUser(repo: ArticleRepository, userId: string, rawInput: SaveArticleInput): Promise<SaveArticleResult> {
  const input = validateArticleInput(rawInput);

  if (input.filePath && !input.filePath.startsWith(`${userStoragePrefix(userId)}/`)) {
    throw new ValidationError("filePath", "Chemin de fichier hors du dossier utilisateur.");
  }

  if (input.doi) {
    const byDoi = await repo.findByDoi(userId, input.doi);

    if (byDoi) {
      return { status: "already_saved", article: byDoi };
    }
  }

  const bySource = await repo.findBySourceId(userId, input.source, input.sourceId);

  if (bySource) {
    return { status: "already_saved", article: bySource };
  }

  const byTitle = await repo.findByTitleYear(userId, input.normalizedTitle, input.year);
  const possibleDuplicateOf = byTitle?.id ?? null;

  let article: LibraryArticleRow;

  try {
    article = await repo.insertArticle(toRecord(userId, input, possibleDuplicateOf));
  } catch (error) {
    if (isUniqueViolation(error)) {
      return recoverConflict(repo, userId, input);
    }

    throw error;
  }

  try {
    await repo.insertAuthors(article.id, input.authors);
  } catch (error) {
    await repo.deleteArticle(article.id, userId);
    throw error;
  }

  if (byTitle) {
    return {
      status: "possible_duplicate",
      article,
      duplicateOf: { id: byTitle.id, title: byTitle.title, doi: byTitle.doi, year: byTitle.year },
    };
  }

  return { status: "created", article };
}
