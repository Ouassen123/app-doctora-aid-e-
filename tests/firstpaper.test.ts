import { describe, expect, it } from "vitest";

import { AIProviderError, hashPrompt, NullAIProvider } from "@/server/ai/provider";
import { buildBibliography, formatCitation } from "@/server/firstpaper/export";
import {
  effectiveStatus,
  progressOf,
  saveSection,
  StepError,
  validateStep,
  type FirstPaperRepository,
  type PaperSectionRow,
} from "@/server/firstpaper/service";

function makeRepo(): FirstPaperRepository & { sections: Map<number, PaperSectionRow> } {
  const sections = new Map<number, PaperSectionRow>();

  return {
    sections,
    async getOrCreatePaper(userId) {
      return { id: "paper-1", userId, title: "", createdAt: "" };
    },
    async listSections() {
      return [...sections.values()].sort((a, b) => a.stepIndex - b.stepIndex);
    },
    async upsertSection(_paperId, _userId, section) {
      const copy = { ...section };
      sections.set(section.stepIndex, copy);
      return copy;
    },
    async listReferences() {
      return [];
    },
    async addReference() {},
    async removeReference() {},
  };
}

const base = { paperId: "paper-1", userId: "u1" };

describe("effectiveStatus — déverrouillage séquentiel", () => {
  it("étape 1 déverrouillée sans ligne ; autres verrouillées", () => {
    expect(effectiveStatus([], 1)).toBe("unlocked");
    expect(effectiveStatus([], 2)).toBe("locked");
    expect(effectiveStatus([], 15)).toBe("locked");
  });

  it("étape N déverrouillée quand N-1 complétée", () => {
    const sections: PaperSectionRow[] = [
      { stepIndex: 1, status: "completed", deliverable: "x", inputs: [], aiSuggestion: false, aiProvider: null, promptHash: null, updatedAt: "" },
    ];

    expect(effectiveStatus(sections, 2)).toBe("unlocked");
    expect(effectiveStatus(sections, 3)).toBe("locked");
  });

  it("progressOf compte les complétées", () => {
    const mk = (stepIndex: number, status: PaperSectionRow["status"]): PaperSectionRow => ({
      stepIndex, status, deliverable: "", inputs: [], aiSuggestion: false, aiProvider: null, promptHash: null, updatedAt: "",
    });

    expect(progressOf([mk(1, "completed"), mk(2, "completed"), mk(3, "unlocked")])).toEqual({ completed: 2, total: 15 });
  });
});

describe("saveSection", () => {
  it("sauvegarde le livrable sur une étape déverrouillée", async () => {
    const repo = makeRepo();
    const s = await saveSection({ repo, ...base, stepIndex: 1, deliverable: "Mon sujet" });

    expect(s.deliverable).toBe("Mon sujet");
    expect(s.status).toBe("unlocked");
  });

  it("refuse une étape verrouillée", async () => {
    const repo = makeRepo();

    await expect(saveSection({ repo, ...base, stepIndex: 5, deliverable: "x" })).rejects.toMatchObject({ code: "locked" });
  });

  it("refuse un index hors bornes", async () => {
    const repo = makeRepo();

    await expect(saveSection({ repo, ...base, stepIndex: 16, deliverable: "x" })).rejects.toMatchObject({ code: "invalid_step" });
  });

  it("marque ai_suggestion + provider + prompt_hash quand suggestion appliquée", async () => {
    const repo = makeRepo();
    const s = await saveSection({ repo, ...base, stepIndex: 1, deliverable: "draft", ai: { provider: "test-ai", promptHash: "abc123" } });

    expect(s.aiSuggestion).toBe(true);
    expect(s.aiProvider).toBe("test-ai");
    expect(s.promptHash).toBe("abc123");
  });
});

describe("validateStep — validation manuelle uniquement", () => {
  it("refuse un livrable vide (FR-35)", async () => {
    const repo = makeRepo();
    await saveSection({ repo, ...base, stepIndex: 1, deliverable: "   " });

    await expect(validateStep({ repo, ...base, stepIndex: 1 })).rejects.toMatchObject({ code: "empty_deliverable" });
  });

  it("complète une étape avec livrable rempli, puis débloque la suivante", async () => {
    const repo = makeRepo();
    await saveSection({ repo, ...base, stepIndex: 1, deliverable: "Sujet : LLM pour la revue systématique" });
    const done = await validateStep({ repo, ...base, stepIndex: 1 });

    expect(done.status).toBe("completed");
    expect(effectiveStatus([...repo.sections.values()], 2)).toBe("unlocked");

    const s2 = await saveSection({ repo, ...base, stepIndex: 2, deliverable: "Revue…" });
    expect(s2.stepIndex).toBe(2);
  });

  it("idempotent sur étape déjà complétée", async () => {
    const repo = makeRepo();
    await saveSection({ repo, ...base, stepIndex: 1, deliverable: "x" });
    await validateStep({ repo, ...base, stepIndex: 1 });
    const again = await validateStep({ repo, ...base, stepIndex: 1 });

    expect(again.status).toBe("completed");
  });

  it("refuse une étape verrouillée", async () => {
    const repo = makeRepo();

    await expect(validateStep({ repo, ...base, stepIndex: 3 })).rejects.toMatchObject({ code: "locked" });
  });
});

describe("bibliographie — références réelles uniquement", () => {
  const article = { id: "a1", doi: "10.1000/xyz", title: "Attention is all you need", year: 2017 } as Parameters<typeof formatCitation>[0]["article"];

  it("formats apa / mla / chicago / ieee avec DOI réel", () => {
    const src = { article, authors: ["Vaswani A.", "Shazeer N."] };

    expect(formatCitation(src, "apa")).toContain("(2017)");
    expect(formatCitation(src, "apa")).toContain("doi.org/10.1000/xyz");
    expect(formatCitation(src, "mla")).toContain('"Attention is all you need."');
    expect(formatCitation(src, "chicago")).toContain('2017 "Attention is all you need."');
    expect(formatCitation(src, "ieee", 2)).toMatch(/^\[3\]/);
  });

  it("article sans auteur → Anonyme ; année absente → n. d.", () => {
    const src = { article: { ...article, doi: null, year: null }, authors: [] as string[] };

    expect(formatCitation(src, "apa")).toContain("Anonyme");
    expect(formatCitation(src, "apa")).toContain("(n. d.)");
    expect(formatCitation(src, "apa")).not.toContain("doi.org");
  });

  it("buildBibliography indexe ieee séquentiellement", () => {
    const sources = [0, 1].map((i) => ({ article: { ...article, id: `a${i}` }, authors: ["A."] }));
    const out = buildBibliography(sources, "ieee");

    expect(out[0]).toMatch(/^\[1\]/);
    expect(out[1]).toMatch(/^\[2\]/);
  });
});

describe("NullAIProvider — module manuel sans LLM (AD-11)", () => {
  it("configured=false et suggest → not_configured", async () => {
    const p = new NullAIProvider();

    expect(p.configured).toBe(false);
    await expect(p.suggest({ kind: "structure", context: "", prompt: "x" })).rejects.toBeInstanceOf(AIProviderError);
    await expect(p.suggest({ kind: "structure", context: "", prompt: "x" })).rejects.toMatchObject({ code: "not_configured" });
  });

  it("hashPrompt déterministe et tronqué", () => {
    expect(hashPrompt("abc")).toBe(hashPrompt("abc"));
    expect(hashPrompt("abc")).toHaveLength(16);
    expect(hashPrompt("abc")).not.toBe(hashPrompt("abd"));
  });
});
