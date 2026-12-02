import { describe, expect, it } from "vitest";

import {
  computeMilestones,
  extractThemes,
  monthlySeries,
  statusDistribution,
  toCsv,
  weeklySeries,
} from "@/server/analytics/service";

const NOW = new Date("2026-12-02T12:00:00Z");

describe("weeklySeries / monthlySeries (FR-47)", () => {
  it("buckets par semaine ISO avec zéros", () => {
    const dates = ["2026-11-30T10:00:00Z", "2026-12-01T10:00:00Z", "2026-11-10T10:00:00Z"];
    const out = weeklySeries(dates, 4, NOW);

    expect(out).toHaveLength(4);
    expect(out[out.length - 1].count).toBe(2); // semaine courante
    expect(out.reduce((s, w) => s + w.count, 0)).toBe(3);
  });

  it("buckets par mois", () => {
    const dates = ["2026-12-01T10:00:00Z", "2026-11-15T10:00:00Z", "2026-11-20T10:00:00Z"];
    const out = monthlySeries(dates, 3, NOW);

    expect(out.map((m) => m.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(out[1].count).toBe(2);
    expect(out[2].count).toBe(1);
  });
});

describe("statusDistribution / extractThemes", () => {
  it("compte les statuts triés décroissant", () => {
    const out = statusDistribution(["analyzed", "saved", "analyzed", "reading", "analyzed"]);

    expect(out[0]).toEqual({ status: "analyzed", count: 3 });
    expect(out).toHaveLength(3);
  });

  it("thèmes = mots-clés de thèse trouvés dans le corpus + tags (FR-48)", () => {
    const out = extractThemes({
      thesisKeywords: ["transformer", "diffusion"],
      articleTexts: ["A survey of transformer models", "Diffusion models for images and transformer hybrids"],
      noteTags: ["lecture", "lecture", "revue"],
    });

    const tr = out.find((t) => t.theme === "transformer");
    expect(tr!.count).toBeGreaterThanOrEqual(2);
    expect(out.find((t) => t.theme === "lecture")!.count).toBe(2);
    expect(out.every((t) => t.count > 0)).toBe(true);
  });

  it("jamais de thème inventé — mot-clé absent du corpus ignoré", () => {
    const out = extractThemes({ thesisKeywords: ["inexistant"], articleTexts: ["rien"], noteTags: [] });

    expect(out.find((t) => t.theme === "inexistant")).toBeUndefined();
  });
});

describe("computeMilestones (FR-50)", () => {
  it("seuils 50/100/150 + étapes paper 5/10/15", () => {
    expect(computeMilestones({ analyzedCount: 120, paperStepsCompleted: 7 })).toEqual([
      { kind: "analyzed", value: 50 },
      { kind: "analyzed", value: 100 },
      { kind: "paper_step", value: 5 },
    ]);
    expect(computeMilestones({ analyzedCount: 10, paperStepsCompleted: 0 })).toEqual([]);
  });
});

describe("toCsv (FR-51)", () => {
  it("échappe guillemets, virgules, sauts de ligne", () => {
    const csv = toCsv(
      [
        ["a,b", 'dit "oui"', "ligne1\nligne2"],
        ["x", "y", "z"],
      ],
      ["h1", "h2", "h3"],
    );

    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("h1,h2,h3");
    expect(lines[1]).toBe('"a,b","dit ""oui""","ligne1\nligne2"');
    expect(lines[2]).toBe("x,y,z");
  });
});
