import { describe, expect, it } from "vitest";

import { saveArticleForUser, type ArticleRepository, type LibraryArticleRow, type NewArticleRecord } from "@/server/library/save-article";
import { normalizeDoi, normalizeTitle, validateArticleInput, ValidationError, type SaveArticleInput } from "@/server/library/validation";

class InMemoryRepo implements ArticleRepository {
  rows: LibraryArticleRow[] = [];
  authors: Record<string, string[]> = {};
  failNextInsert: { code: string } | null = null;
  missLookups = 0;
  private seq = 0;

  private miss() {
    return this.missLookups-- > 0;
  }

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
    if (this.miss()) {
      return null;
    }

    return this.rows.find((row) => row.userId === userId && row.doi === doi) ?? null;
  }

  async findBySourceId(userId: string, source: string, sourceId: string) {
    if (this.miss()) {
      return null;
    }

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

    if (record.doi && this.rows.some((row) => row.userId === record.userId && row.doi === record.doi)) {
      throw { code: "23505" };
    }

    if (this.rows.some((row) => row.userId === record.userId && row.source === record.source && row.sourceId === record.sourceId)) {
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

const baseInput: SaveArticleInput = {
  source: "openalex",
  sourceId: "https://openalex.org/W123",
  doi: "10.1234/example.doi",
  title: "Digital Twins for Counterfactual Simulation",
  authors: ["Alice Martin", "Bob Chen"],
  year: 2024,
  abstract: "An abstract.",
  url: "https://example.org/paper",
};

const USER_A = "user-a";
const USER_B = "user-b";

describe("saveArticleForUser", () => {
  it("ajoute un nouvel article avec ses auteurs", async () => {
    const repo = new InMemoryRepo();
    const result = await saveArticleForUser(repo, USER_A, baseInput);

    expect(result.status).toBe("created");
    expect(repo.rows).toHaveLength(1);
    expect(repo.rows[0].userId).toBe(USER_A);
    expect(repo.rows[0].doi).toBe("10.1234/example.doi");
    expect(repo.authors[result.article.id]).toEqual(["Alice Martin", "Bob Chen"]);
  });

  it("réenregistrement du même DOI → already_saved, aucun nouvel insert", async () => {
    const repo = new InMemoryRepo();
    const first = await saveArticleForUser(repo, USER_A, baseInput);
    const second = await saveArticleForUser(repo, USER_A, { ...baseInput, sourceId: "autre-id-source" });

    expect(second.status).toBe("already_saved");
    expect(second.article.id).toBe(first.article.id);
    expect(repo.rows).toHaveLength(1);
  });

  it("correspondance par (source, source_id) → already_saved", async () => {
    const repo = new InMemoryRepo();
    const first = await saveArticleForUser(repo, USER_A, { ...baseInput, doi: null });
    const second = await saveArticleForUser(repo, USER_A, { ...baseInput, doi: "10.9999/autre.doi" });

    expect(second.status).toBe("already_saved");
    expect(second.article.id).toBe(first.article.id);
    expect(repo.rows).toHaveLength(1);
  });

  it("correspondance titre normalisé + année → doublon potentiel, inséré sans fusion", async () => {
    const repo = new InMemoryRepo();
    const first = await saveArticleForUser(repo, USER_A, { ...baseInput, sourceId: "src-1", doi: null });
    const second = await saveArticleForUser(repo, USER_A, {
      ...baseInput,
      sourceId: "src-2",
      doi: null,
      title: "Digital Twins for Counterfactual Simulation!",
    });

    expect(second.status).toBe("possible_duplicate");
    expect(second.article.id).not.toBe(first.article.id);
    expect(second.article.possibleDuplicateOf).toBe(first.article.id);
    expect(second.duplicateOf?.id).toBe(first.article.id);
    expect(repo.rows).toHaveLength(2);
  });

  it("deux utilisateurs enregistrent le même article → deux lignes indépendantes", async () => {
    const repo = new InMemoryRepo();
    const a = await saveArticleForUser(repo, USER_A, baseInput);
    const b = await saveArticleForUser(repo, USER_B, baseInput);

    expect(a.status).toBe("created");
    expect(b.status).toBe("created");
    expect(repo.rows).toHaveLength(2);
    expect(repo.rows.map((row) => row.userId)).toEqual([USER_A, USER_B]);
  });

  it("deleteArticle ne supprime que les lignes du propriétaire", async () => {
    const repo = new InMemoryRepo();
    const saved = await saveArticleForUser(repo, USER_A, baseInput);

    await repo.deleteArticle(saved.article.id, USER_B);
    expect(repo.rows).toHaveLength(1);

    await repo.deleteArticle(saved.article.id, USER_A);
    expect(repo.rows).toHaveLength(0);
  });

  it("les lookups sont scopés par utilisateur (aucune lecture croisée)", async () => {
    const repo = new InMemoryRepo();
    await saveArticleForUser(repo, USER_A, baseInput);

    expect(await repo.findByDoi(USER_B, "10.1234/example.doi")).toBeNull();
    expect(await repo.findBySourceId(USER_B, "openalex", baseInput.sourceId)).toBeNull();
  });

  it("deux sauvegardes concurrentes du même DOI → already_saved via 23505", async () => {
    const repo = new InMemoryRepo();
    await saveArticleForUser(repo, USER_A, baseInput);

    // Course : les lookups DOI + source ratent la ligne existante, la contrainte
    // unique rattrape l'insert, le re-check retrouve le doublon.
    repo.missLookups = 2;
    const result = await saveArticleForUser(repo, USER_A, { ...baseInput, sourceId: "src-concurrent" });

    expect(result.status).toBe("already_saved");
    expect(repo.rows).toHaveLength(1);
  });

  it("rejette un DOI mal formé, un titre absent, une source inconnue, une année hors plage", () => {
    expect(() => validateArticleInput({ ...baseInput, doi: "pas-un-doi" })).toThrow(ValidationError);
    expect(() => validateArticleInput({ ...baseInput, title: " " })).toThrow(ValidationError);
    expect(() => validateArticleInput({ ...baseInput, source: "wikipedia" })).toThrow(ValidationError);
    expect(() => validateArticleInput({ ...baseInput, year: 3000 })).toThrow(ValidationError);
  });

  it("updatePriority persiste par utilisateur et reste scopée au propriétaire", async () => {
    const repo = new InMemoryRepo();
    const saved = await saveArticleForUser(repo, USER_A, baseInput);

    await repo.updatePriority(saved.article.id, USER_B, "essential");
    expect(repo.rows[0].priority).toBeNull(); // B ne peut pas toucher l'article de A

    await repo.updatePriority(saved.article.id, USER_A, "essential");
    expect(repo.rows[0].priority).toBe("essential");

    await repo.updatePriority(saved.article.id, USER_A, null);
    expect(repo.rows[0].priority).toBeNull();
  });

  it("normalise les DOI (préfixe, casse) et les titres (accents, ponctuation)", () => {
    expect(normalizeDoi("https://doi.org/10.1234/ABC.Def")).toBe("10.1234/abc.def");
    expect(normalizeDoi("doi:10.1234/XYZ")).toBe("10.1234/xyz");
    expect(normalizeTitle("  Étude des Systèmes: Complexes! ")).toBe("etude des systemes complexes");
  });
});
