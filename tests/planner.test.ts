import { describe, expect, it } from "vitest";

import { computeStats } from "@/server/planner/stats";
import { recordDecision, type PlanRepository, type PlanRow } from "@/server/planner/plans";
import { recommendV1, type RecommendationCandidate } from "@/server/recommender/v1";
import type { ProgressRepository, ReadingProgressRow } from "@/server/reading/progress";

function makePlans(): PlanRepository & { rows: PlanRow[] } {
  const rows: PlanRow[] = [];
  let seq = 0;

  return {
    rows,
    async insert(row) {
      const full: PlanRow = { ...row, id: `p-${++seq}` };
      rows.push(full);
      return full;
    },
    async latestFor(userId, articleId, day) {
      return rows.filter((r) => r.userId === userId && r.articleId === articleId && r.day === day).at(-1) ?? null;
    },
  };
}

function makeProgress(): ProgressRepository & { rows: Map<string, ReadingProgressRow> } {
  const rows = new Map<string, ReadingProgressRow>();

  return {
    rows,
    async find(userId, articleId) {
      return rows.get(`${userId}|${articleId}`) ?? null;
    },
    async upsert(row) {
      const copy = { ...row };
      rows.set(`${row.userId}|${row.articleId}`, copy);
      return copy;
    },
  };
}

describe("computeStats — métriques = articles analysés uniquement (FR-8/9)", () => {
  const today = "2026-02-16T12:00:00Z"; // un lundi

  it("compte aujourd'hui/semaine/streak correctement", () => {
    const stats = computeStats({
      analyzedDates: ["2026-02-16T08:00:00Z", "2026-02-15T08:00:00Z", "2026-02-14T08:00:00Z", "2026-02-10T08:00:00Z"],
      inProgress: 3,
      dailyGoal: 2,
      weeklyGoal: 7,
      today,
    });

    expect(stats.analyzedToday).toBe(1);
    expect(stats.analyzedThisWeek).toBe(1); // lundi seul, dimanche/lundi précédents exclus
    expect(stats.streak).toBe(3); // 14-15-16 consécutifs
    expect(stats.inProgress).toBe(3);
    expect(stats.analyzedTotal).toBe(4);
  });

  it("streak part d'hier si aujourd'hui est vide", () => {
    const stats = computeStats({ analyzedDates: ["2026-02-15T08:00:00Z", "2026-02-14T08:00:00Z"], inProgress: 0, today });
    expect(stats.analyzedToday).toBe(0);
    expect(stats.streak).toBe(2);
  });

  it("streak = 0 sans activité", () => {
    expect(computeStats({ analyzedDates: [], inProgress: 0, today }).streak).toBe(0);
  });
});

describe("recommendV1 — moteur pur déterministe (AD-7)", () => {
  const candidates: RecommendationCandidate[] = [
    { id: "b", title: "Réseaux de neurones", abstract: null, status: "saved", priority: null, inProgress: false },
    { id: "a", title: "Deep learning survey", abstract: "neural networks review", status: "saved", priority: "essential", inProgress: false },
    { id: "c", title: "Autre article", abstract: null, status: "analyzed", priority: "essential", inProgress: false },
  ];

  it("exclut les articles analysés et choisit le meilleur score", () => {
    const rec = recommendV1({ candidates, thesisTitle: "Deep learning", keywords: ["neural networks"] });
    expect(rec?.articleId).toBe("a");
    expect(rec?.priority).toBe("essential");
  });

  it("est déterministe : mêmes entrées → même sortie", () => {
    const r1 = recommendV1({ candidates, keywords: ["x"] });
    const r2 = recommendV1({ candidates: [...candidates].reverse(), keywords: ["x"] });
    expect(r1).toEqual(r2);
  });

  it("justification cite des signaux vérifiables", () => {
    const rec = recommendV1({ candidates, keywords: ["neural networks"] });
    expect(rec?.justification.some((j) => j.kind === "priority" && j.level === "essential")).toBe(true);
    expect(rec?.justification.some((j) => j.kind === "keyword" && j.term === "neural")).toBe(true);
  });

  it("bonus reprise de lecture", () => {
    const pool: RecommendationCandidate[] = [
      { id: "x", title: "Alpha beta", abstract: null, status: "saved", priority: null, inProgress: true },
      { id: "y", title: "Gamma delta", abstract: null, status: "saved", priority: null, inProgress: false },
    ];
    expect(recommendV1({ candidates: pool })?.articleId).toBe("x");
  });

  it("retourne null si tout est analysé", () => {
    expect(recommendV1({ candidates: [{ id: "z", title: "t", abstract: null, status: "analyzed", priority: null, inProgress: false }] })).toBeNull();
  });
});

describe("recordDecision — décisions explicites (FR-31/32)", () => {
  it("rejette une décision invalide", async () => {
    await expect(
      recordDecision({ plans: makePlans(), progress: makeProgress(), userId: "u", articleId: "a", day: "2026-02-16", decision: "skip" as never }),
    ).rejects.toMatchObject({ code: "invalid_decision" });
  });

  it("started → statut lecture in_progress", async () => {
    const progress = makeProgress();
    const plan = await recordDecision({ plans: makePlans(), progress, userId: "u", articleId: "a", day: "2026-02-16", decision: "started" });

    expect(plan.decision).toBe("started");
    expect(progress.rows.get("u|a")?.status).toBe("in_progress");
    expect(progress.rows.get("u|a")?.startedAt).not.toBeNull();
  });

  it("completed → lecture terminée même sans démarrage préalable", async () => {
    const progress = makeProgress();
    await recordDecision({ plans: makePlans(), progress, userId: "u", articleId: "a", day: "2026-02-16", decision: "completed" });

    expect(progress.rows.get("u|a")?.status).toBe("finished");
    expect(progress.rows.get("u|a")?.finishedAt).not.toBeNull();
  });

  it("postponed ne touche pas la progression", async () => {
    const progress = makeProgress();
    await recordDecision({ plans: makePlans(), progress, userId: "u", articleId: "a", day: "2026-02-16", decision: "postponed" });
    expect(progress.rows.size).toBe(0);
  });
});
