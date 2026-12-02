import type { SupabaseClient } from "@supabase/supabase-js";

// Analytics doctorales (FR-47→51) — fonctions pures + repo Supabase.
// Toutes les données sont scopées user_id (ISO-5).

export type WeekBucket = { week: string; count: number };
export type MonthBucket = { month: string; count: number };
export type StatusCount = { status: string; count: number };
export type ThemeCount = { theme: string; count: number };

export type MilestoneKind = "analyzed" | "paper_step";
export type Milestone = { kind: MilestoneKind; value: number; reachedAt: string };

export const ANALYZED_THRESHOLDS = [50, 100, 150] as const;

function isoWeekKey(iso: string): string {
  const d = new Date(iso);
  const day = (d.getUTCDay() + 6) % 7; // lundi = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/** Articles analysés par semaine — `weeks` dernières semaines, zéros inclus. */
export function weeklySeries(analyzedDates: string[], weeks = 12, now = new Date()): WeekBucket[] {
  const counts = new Map<string, number>();

  for (const iso of analyzedDates) {
    const key = isoWeekKey(iso);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const out: WeekBucket[] = [];
  const cursor = new Date(now);
  cursor.setUTCDate(cursor.getUTCDate() - ((cursor.getUTCDay() + 6) % 7) - (weeks - 1) * 7);

  for (let i = 0; i < weeks; i++) {
    const key = cursor.toISOString().slice(0, 10);
    out.push({ week: key, count: counts.get(key) ?? 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }

  return out;
}

/** Articles analysés par mois — `months` derniers mois. */
export function monthlySeries(analyzedDates: string[], months = 6, now = new Date()): MonthBucket[] {
  const counts = new Map<string, number>();

  for (const iso of analyzedDates) {
    const key = monthKey(iso);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const out: MonthBucket[] = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    out.push({ month: key, count: counts.get(key) ?? 0 });
  }

  return out;
}

export function statusDistribution(statuses: string[]): StatusCount[] {
  const counts = new Map<string, number>();

  for (const s of statuses) {
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }

  return [...counts.entries()].map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count);
}

/** Thèmes dominants (FR-48) : mots-clés de thèse trouvés dans titres/résumés
 *  des articles + tags de notes les plus fréquents. */
export function extractThemes(input: {
  thesisKeywords: string[];
  articleTexts: string[];
  noteTags: string[];
  limit?: number;
}): ThemeCount[] {
  const counts = new Map<string, number>();
  const corpus = input.articleTexts.join("\n").toLowerCase();

  for (const kw of input.thesisKeywords) {
    const needle = kw.trim().toLowerCase();

    if (!needle) {
      continue;
    }

    let count = 0;
    let idx = 0;

    while ((idx = corpus.indexOf(needle, idx)) !== -1) {
      count += 1;
      idx += needle.length;
    }

    if (count > 0) {
      counts.set(kw.trim(), (counts.get(kw.trim()) ?? 0) + count);
    }
  }

  for (const tag of input.noteTags) {
    const t = tag.trim();

    if (t) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([theme, count]) => ({ theme, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, input.limit ?? 10);
}

/** Jalons doctoraux (FR-50) : seuils 50/100/150 analysés + étapes FIRST PAPER. */
export function computeMilestones(input: { analyzedCount: number; paperStepsCompleted: number }): { kind: MilestoneKind; value: number }[] {
  const out: { kind: MilestoneKind; value: number }[] = [];

  for (const t of ANALYZED_THRESHOLDS) {
    if (input.analyzedCount >= t) {
      out.push({ kind: "analyzed", value: t });
    }
  }

  for (const t of [5, 10, 15] as const) {
    if (input.paperStepsCompleted >= t) {
      out.push({ kind: "paper_step", value: t });
    }
  }

  return out;
}

/** CSV des seules données de l'utilisateur (FR-51 — PDF différé V1 ult.). */
export function toCsv(rows: string[][], headers: string[]): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
  return [headers, ...rows].map((r) => r.map(esc).join(",")).join("\r\n");
}

/** Charge tous les agrégats d'un utilisateur + synchronise les jalons. */
export async function loadAnalytics(repo: AnalyticsRepository, userId: string) {
  const [dates, articles, keywords, tags, paperSteps, gaps, questions] = await Promise.all([
    repo.analyzedDates(userId),
    repo.articleStatuses(userId),
    repo.thesisKeywords(userId),
    repo.noteTags(userId),
    repo.paperStepsCompleted(userId),
    repo.listGaps(userId),
    repo.listQuestions(userId),
  ]);

  await repo.recordMilestones(userId, computeMilestones({ analyzedCount: dates.length, paperStepsCompleted: paperSteps }));

  return {
    weekly: weeklySeries(dates),
    monthly: monthlySeries(dates),
    statuses: statusDistribution(articles.map((a) => a.status)),
    themes: extractThemes({
      thesisKeywords: keywords,
      articleTexts: articles.map((a) => `${a.title} ${a.abstract ?? ""}`),
      noteTags: tags,
    }),
    totals: { analyzed: dates.length, articles: articles.length, paperSteps },
    gaps,
    questions,
    milestones: await repo.listMilestones(userId),
    analyzedDates: dates,
  };
}

// --- Repo Supabase -----------------------------------------------------------

export type AnalyticsRepository = {
  analyzedDates(userId: string): Promise<string[]>;
  articleStatuses(userId: string): Promise<{ status: string; title: string; abstract: string | null }[]>;
  thesisKeywords(userId: string): Promise<string[]>;
  noteTags(userId: string): Promise<string[]>;
  paperStepsCompleted(userId: string): Promise<number>;
  listGaps(userId: string): Promise<{ id: string; title: string; detail: string; status: string; articleTitle: string | null }[]>;
  listQuestions(userId: string): Promise<{ id: string; question: string; status: string; articleTitle: string | null }[]>;
  addGap(userId: string, title: string, detail: string): Promise<void>;
  addQuestion(userId: string, question: string): Promise<void>;
  listMilestones(userId: string): Promise<Milestone[]>;
  recordMilestones(userId: string, milestones: { kind: MilestoneKind; value: number }[]): Promise<void>;
};

export function createAnalyticsRepository(supabase: SupabaseClient): AnalyticsRepository {
  return {
    async analyzedDates(userId) {
      const { data, error } = await supabase.from("article_analyses").select("analyzed_at").eq("user_id", userId).not("analyzed_at", "is", null);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { analyzed_at: string }[]).map((r) => r.analyzed_at);
    },
    async articleStatuses(userId) {
      const { data, error } = await supabase.from("scientific_articles").select("status, title, abstract").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return (data ?? []) as { status: string; title: string; abstract: string | null }[];
    },
    async thesisKeywords(userId) {
      const { data, error } = await supabase.from("thesis_keywords").select("keyword").eq("user_id", userId);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { keyword: string }[]).map((r) => r.keyword);
    },
    async noteTags(userId) {
      const { data, error } = await supabase.from("note_tags").select("tag").eq("user_id", userId);

      if (error) {
        return [];
      }

      return ((data ?? []) as { tag: string }[]).map((r) => r.tag);
    },
    async paperStepsCompleted(userId) {
      const { count, error } = await supabase.from("paper_sections").select("step_index", { count: "exact", head: true }).eq("user_id", userId).eq("status", "completed");

      if (error) {
        return 0;
      }

      return count ?? 0;
    },
    async listGaps(userId) {
      const { data, error } = await supabase
        .from("research_gaps")
        .select("id, title, detail, status, scientific_articles(title)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as { id: string; title: string; detail: string; status: string; scientific_articles: { title: string }[] }[]).map((g) => ({
        id: g.id,
        title: g.title,
        detail: g.detail,
        status: g.status,
        articleTitle: g.scientific_articles?.[0]?.title ?? null,
      }));
    },
    async listQuestions(userId) {
      const { data, error } = await supabase
        .from("research_questions")
        .select("id, question, status, scientific_articles(title)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as { id: string; question: string; status: string; scientific_articles: { title: string }[] }[]).map((q) => ({
        id: q.id,
        question: q.question,
        status: q.status,
        articleTitle: q.scientific_articles?.[0]?.title ?? null,
      }));
    },
    async addGap(userId, title, detail) {
      const { error } = await supabase.from("research_gaps").insert({ user_id: userId, title, detail });

      if (error) {
        throw error;
      }
    },
    async addQuestion(userId, question) {
      const { error } = await supabase.from("research_questions").insert({ user_id: userId, question });

      if (error) {
        throw error;
      }
    },
    async listMilestones(userId) {
      const { data, error } = await supabase.from("doctoral_milestones").select("kind, value, reached_at").eq("user_id", userId).order("reached_at", { ascending: false });

      if (error) {
        throw error;
      }

      return ((data ?? []) as { kind: string; value: number; reached_at: string }[]).map((m) => ({
        kind: m.kind as MilestoneKind,
        value: m.value,
        reachedAt: m.reached_at,
      }));
    },
    async recordMilestones(userId, milestones) {
      if (milestones.length === 0) {
        return;
      }

      const { error } = await supabase.from("doctoral_milestones").upsert(
        milestones.map((m) => ({ user_id: userId, kind: m.kind, value: m.value })),
        { onConflict: "user_id,kind,value", ignoreDuplicates: true },
      );

      if (error) {
        throw error;
      }
    },
  };
}
