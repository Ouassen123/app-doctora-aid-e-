import type { SupabaseClient } from "@supabase/supabase-js";

export type SectionStatus = "locked" | "unlocked" | "completed";

export type PaperSectionRow = {
  stepIndex: number;
  status: SectionStatus;
  deliverable: string;
  inputs: string[];
  aiSuggestion: boolean;
  aiProvider: string | null;
  promptHash: string | null;
  updatedAt: string;
};

export type PaperRow = { id: string; userId: string; title: string; createdAt: string };

export type FirstPaperRepository = {
  getOrCreatePaper(userId: string): Promise<PaperRow>;
  listSections(paperId: string, userId: string): Promise<PaperSectionRow[]>;
  upsertSection(paperId: string, userId: string, section: PaperSectionRow): Promise<PaperSectionRow>;
  listReferences(paperId: string, userId: string): Promise<string[]>;
  addReference(paperId: string, userId: string, articleId: string): Promise<void>;
  removeReference(paperId: string, userId: string, articleId: string): Promise<void>;
};

export type StepErrorCode = "locked" | "invalid_step" | "empty_deliverable" | "not_found";

export class StepError extends Error {
  constructor(public readonly code: StepErrorCode) {
    super(code);
    this.name = "StepError";
  }
}

export const TOTAL_STEPS = 15;

/** Statut effectif : une section sans ligne vaut "unlocked" si étape 1 ou
 *  l'étape précédente est complétée, sinon "locked". Jamais d'auto-validation. */
export function effectiveStatus(sections: PaperSectionRow[], stepIndex: number): SectionStatus {
  const row = sections.find((s) => s.stepIndex === stepIndex);

  if (row) {
    return row.status;
  }

  if (stepIndex === 1) {
    return "unlocked";
  }

  const prev = sections.find((s) => s.stepIndex === stepIndex - 1);
  return prev?.status === "completed" ? "unlocked" : "locked";
}

export function progressOf(sections: PaperSectionRow[]): { completed: number; total: number } {
  return { completed: sections.filter((s) => s.status === "completed").length, total: TOTAL_STEPS };
}

/** Sauvegarde le livrable + entrées — l'étape doit être déverrouillée. */
export async function saveSection({
  repo,
  paperId,
  userId,
  stepIndex,
  deliverable,
  inputs,
  ai,
}: {
  repo: FirstPaperRepository;
  paperId: string;
  userId: string;
  stepIndex: number;
  deliverable: string;
  inputs?: string[];
  ai?: { provider: string; promptHash: string } | null;
}): Promise<PaperSectionRow> {
  if (!Number.isInteger(stepIndex) || stepIndex < 1 || stepIndex > TOTAL_STEPS) {
    throw new StepError("invalid_step");
  }

  const sections = await repo.listSections(paperId, userId);
  const status = effectiveStatus(sections, stepIndex);

  if (status === "locked") {
    throw new StepError("locked");
  }

  const existing = sections.find((s) => s.stepIndex === stepIndex);

  return repo.upsertSection(paperId, userId, {
    stepIndex,
    status: existing?.status ?? "unlocked",
    deliverable: deliverable.slice(0, 100_000),
    inputs: (inputs ?? existing?.inputs ?? []).slice(0, 50),
    aiSuggestion: ai ? true : (existing?.aiSuggestion ?? false),
    aiProvider: ai?.provider ?? existing?.aiProvider ?? null,
    promptHash: ai?.promptHash ?? existing?.promptHash ?? null,
    updatedAt: new Date().toISOString(),
  });
}

/** Validation manuelle — livrable non vide exigé, jamais auto (FR-35). */
export async function validateStep({
  repo,
  paperId,
  userId,
  stepIndex,
}: {
  repo: FirstPaperRepository;
  paperId: string;
  userId: string;
  stepIndex: number;
}): Promise<PaperSectionRow> {
  const sections = await repo.listSections(paperId, userId);
  const row = sections.find((s) => s.stepIndex === stepIndex);

  if (!Number.isInteger(stepIndex) || stepIndex < 1 || stepIndex > TOTAL_STEPS) {
    throw new StepError("invalid_step");
  }

  if (effectiveStatus(sections, stepIndex) === "locked") {
    throw new StepError("locked");
  }

  if (!row || row.deliverable.trim().length === 0) {
    throw new StepError("empty_deliverable");
  }

  if (row.status === "completed") {
    return row; // idempotent
  }

  return repo.upsertSection(paperId, userId, { ...row, status: "completed", updatedAt: new Date().toISOString() });
}

type DbPaper = { id: string; user_id: string; title: string; created_at: string };
type DbSection = {
  step_index: number;
  status: string;
  deliverable: string;
  inputs: unknown;
  ai_suggestion: boolean;
  ai_provider: string | null;
  prompt_hash: string | null;
  updated_at: string;
};

function toSection(db: DbSection): PaperSectionRow {
  return {
    stepIndex: db.step_index,
    status: db.status as SectionStatus,
    deliverable: db.deliverable,
    inputs: Array.isArray(db.inputs) ? (db.inputs as string[]) : [],
    aiSuggestion: db.ai_suggestion,
    aiProvider: db.ai_provider,
    promptHash: db.prompt_hash,
    updatedAt: db.updated_at,
  };
}

export function createFirstPaperRepository(supabase: SupabaseClient): FirstPaperRepository {
  return {
    async getOrCreatePaper(userId) {
      const { data: existing, error: findError } = await supabase.from("scientific_papers").select("*").eq("user_id", userId).order("created_at", { ascending: true }).limit(1).maybeSingle();

      if (findError) {
        throw findError;
      }

      if (existing) {
        const p = existing as DbPaper;
        return { id: p.id, userId: p.user_id, title: p.title, createdAt: p.created_at };
      }

      const { data, error } = await supabase.from("scientific_papers").insert({ user_id: userId, title: "" }).select().single();

      if (error) {
        throw error;
      }

      const p = data as DbPaper;
      return { id: p.id, userId: p.user_id, title: p.title, createdAt: p.created_at };
    },
    async listSections(paperId, userId) {
      const { data, error } = await supabase.from("paper_sections").select("*").eq("paper_id", paperId).eq("user_id", userId).order("step_index", { ascending: true });

      if (error) {
        throw error;
      }

      return ((data ?? []) as DbSection[]).map(toSection);
    },
    async upsertSection(paperId, userId, section) {
      const { data, error } = await supabase
        .from("paper_sections")
        .upsert(
          {
            paper_id: paperId,
            user_id: userId,
            step_index: section.stepIndex,
            status: section.status,
            deliverable: section.deliverable,
            inputs: section.inputs,
            ai_suggestion: section.aiSuggestion,
            ai_provider: section.aiProvider,
            prompt_hash: section.promptHash,
            updated_at: section.updatedAt,
          },
          { onConflict: "paper_id,step_index" },
        )
        .select()
        .single();

      if (error) {
        throw error;
      }

      return toSection(data as DbSection);
    },
    async listReferences(paperId, userId) {
      const { data, error } = await supabase.from("paper_references").select("article_id").eq("paper_id", paperId).eq("user_id", userId).order("created_at", { ascending: true });

      if (error) {
        throw error;
      }

      return ((data ?? []) as { article_id: string }[]).map((r) => r.article_id);
    },
    async addReference(paperId, userId, articleId) {
      const { error } = await supabase.from("paper_references").upsert({ paper_id: paperId, user_id: userId, article_id: articleId }, { onConflict: "paper_id,article_id" });

      if (error) {
        throw error;
      }
    },
    async removeReference(paperId, userId, articleId) {
      const { error } = await supabase.from("paper_references").delete().eq("paper_id", paperId).eq("user_id", userId).eq("article_id", articleId);

      if (error) {
        throw error;
      }
    },
  };
}
