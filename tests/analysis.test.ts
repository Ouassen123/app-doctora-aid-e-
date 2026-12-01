import { describe, expect, it } from "vitest";

import {
  ANALYSIS_QUESTIONS,
  AnalysisError,
  answeredCount,
  confirmAnalysis,
  isAnalysisComplete,
  sanitizeAnswers,
  saveAnswers,
  type AnalysisRepository,
  type AnalysisRow,
  type ArticleStatusWriter,
} from "@/server/reading/analysis";

function makeRepo(): AnalysisRepository & { rows: Map<string, AnalysisRow> } {
  const rows = new Map<string, AnalysisRow>();

  return {
    rows,
    async find(userId, articleId) {
      return rows.get(`${userId}|${articleId}`) ?? null;
    },
    async upsert(row) {
      const copy = { ...row, answers: { ...row.answers } };
      rows.set(`${row.userId}|${row.articleId}`, copy);
      return copy;
    },
  };
}

function makeArticles(): ArticleStatusWriter & { calls: Array<{ id: string; status: string }> } {
  const calls: Array<{ id: string; status: string }> = [];

  return {
    calls,
    async updateStatus(articleId, _userId, status) {
      calls.push({ id: articleId, status });
    },
  };
}

function fullAnswers(): Record<string, { text: string; na: boolean }> {
  return Object.fromEntries(ANALYSIS_QUESTIONS.map((k) => [k, { text: `réponse ${k}`, na: false }]));
}

const NOW = new Date("2026-02-05T10:00:00Z");

describe("analysis sheet", () => {
  it("sanitizeAnswers conserve les réponses valides, ignore vides et clés inconnues", () => {
    const out = sanitizeAnswers({
      problem: { text: "  le problème  ", na: false },
      objective: { text: "   ", na: false },
      methodology: { text: "", na: true },
      bogus_key: { text: "hack", na: false },
    });

    expect(out.problem).toEqual({ text: "  le problème  ", na: false });
    expect(out.objective).toBeUndefined();
    expect(out.methodology).toEqual({ text: "", na: true });
    expect("bogus_key" in out).toBe(false);
  });

  it("sanitizeAnswers rejette les formes invalides", () => {
    expect(() => sanitizeAnswers(null)).toThrowError(AnalysisError);
    expect(() => sanitizeAnswers("texte")).toThrowError(AnalysisError);
    expect(() => sanitizeAnswers({ problem: { text: 42, na: false } })).toThrowError(AnalysisError);
    expect(() => sanitizeAnswers({ problem: { text: "ok", na: "oui" } })).toThrowError(AnalysisError);
  });

  it("isAnalysisComplete exige 10 réponses ou N/A", () => {
    const partial = { problem: { text: "x", na: false } };
    expect(isAnalysisComplete(partial)).toBe(false);
    expect(answeredCount(partial)).toBe(1);

    const full = fullAnswers();
    full.open_questions = { text: "", na: true };
    expect(isAnalysisComplete(full)).toBe(true);
    expect(answeredCount(full)).toBe(10);
  });

  it("saveAnswers persiste sans jamais toucher analyzed_at (AD-12)", async () => {
    const repo = makeRepo();
    const first = await saveAnswers({ repo, userId: "u1", articleId: "a1", answers: { problem: { text: "x", na: false } }, now: NOW });
    expect(first.analyzedAt).toBeNull();

    // simule une analyse déjà validée : analyzed_at doit survivre à l'autosave
    repo.rows.set("u1|a1", { ...first, analyzedAt: "2026-01-01T00:00:00Z" });
    const second = await saveAnswers({ repo, userId: "u1", articleId: "a1", answers: {} });
    expect(second.analyzedAt).toBe("2026-01-01T00:00:00Z");
  });

  it("confirmAnalysis refuse si incomplet", async () => {
    const repo = makeRepo();
    const articles = makeArticles();
    await saveAnswers({ repo, userId: "u1", articleId: "a1", answers: { problem: { text: "x", na: false } } });

    await expect(confirmAnalysis({ repo, articles, userId: "u1", articleId: "a1" })).rejects.toMatchObject({ code: "incomplete" });
    expect(articles.calls).toHaveLength(0);
  });

  it("confirmAnalysis pose analyzed_at + status 'analyzed', idempotent", async () => {
    const repo = makeRepo();
    const articles = makeArticles();
    await saveAnswers({ repo, userId: "u1", articleId: "a1", answers: sanitizeAnswers(fullAnswers()) });

    const done = await confirmAnalysis({ repo, articles, userId: "u1", articleId: "a1", now: NOW });
    expect(done.analyzedAt).toBe(NOW.toISOString());
    expect(articles.calls).toEqual([{ id: "a1", status: "analyzed" }]);

    const again = await confirmAnalysis({ repo, articles, userId: "u1", articleId: "a1", now: new Date("2026-03-01T00:00:00Z") });
    expect(again.analyzedAt).toBe(NOW.toISOString()); // pas d'écrasement
    expect(articles.calls).toHaveLength(1);
  });

  it("isolation entre utilisateurs", async () => {
    const repo = makeRepo();
    await saveAnswers({ repo, userId: "u1", articleId: "a1", answers: { problem: { text: "x", na: false } } });

    expect(await repo.find("u2", "a1")).toBeNull();
    await expect(confirmAnalysis({ repo, articles: makeArticles(), userId: "u2", articleId: "a1" })).rejects.toMatchObject({ code: "incomplete" });
  });
});
