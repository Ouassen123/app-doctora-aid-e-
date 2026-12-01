export type SaveArticleInput = {
  source: string;
  sourceId: string;
  doi?: string | null;
  title: string;
  authors?: string[];
  year?: number | null;
  abstract?: string | null;
  url?: string | null;
  filePath?: string | null;
};

export type ValidatedArticleInput = {
  source: string;
  sourceId: string;
  doi: string | null;
  title: string;
  normalizedTitle: string;
  authors: string[];
  year: number | null;
  abstract: string | null;
  url: string | null;
  filePath: string | null;
};

const DOI_PATTERN = /^10\.\d{4,9}\/\S+$/;
const ALLOWED_SOURCES = new Set(["openalex", "crossref", "semanticscholar", "manual", "pdf"]);

export function normalizeDoi(raw?: string | null): string | null {
  if (!raw) {
    return null;
  }

  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "")
    .toLowerCase();

  return cleaned || null;
}

export function isValidDoi(doi: string): boolean {
  return DOI_PATTERN.test(doi);
}

export function normalizeTitle(title: string): string {
  return title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export class ValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

export function validateArticleInput(input: unknown): ValidatedArticleInput {
  const raw = (input ?? {}) as SaveArticleInput;

  if (typeof raw.source !== "string" || !ALLOWED_SOURCES.has(raw.source)) {
    throw new ValidationError("source", "Source inconnue.");
  }

  if (typeof raw.sourceId !== "string" || !raw.sourceId.trim()) {
    throw new ValidationError("sourceId", "Identifiant source manquant.");
  }

  if (typeof raw.title !== "string" || raw.title.trim().length < 3) {
    throw new ValidationError("title", "Titre manquant ou trop court.");
  }

  const doi = normalizeDoi(raw.doi);

  if (raw.doi && doi && !isValidDoi(doi)) {
    throw new ValidationError("doi", "DOI invalide.");
  }

  let year: number | null = null;

  if (raw.year != null) {
    const parsed = Number(raw.year);

    if (!Number.isInteger(parsed) || parsed < 1500 || parsed > 2200) {
      throw new ValidationError("year", "Année invalide.");
    }

    year = parsed;
  }

  const authors = Array.isArray(raw.authors)
    ? raw.authors.filter((name): name is string => typeof name === "string" && name.trim().length > 0).slice(0, 50)
    : [];

  let filePath: string | null = null;

  if (raw.filePath != null) {
    if (typeof raw.filePath !== "string" || !raw.filePath.startsWith("user_") || raw.filePath.includes("..")) {
      throw new ValidationError("filePath", "Chemin de fichier invalide.");
    }

    filePath = raw.filePath;
  }

  return {
    source: raw.source,
    sourceId: raw.sourceId.trim(),
    doi,
    title: raw.title.trim(),
    normalizedTitle: normalizeTitle(raw.title),
    authors,
    year,
    abstract: typeof raw.abstract === "string" && raw.abstract.trim() ? raw.abstract.trim() : null,
    url: typeof raw.url === "string" && raw.url.trim() ? raw.url.trim() : null,
    filePath,
  };
}
