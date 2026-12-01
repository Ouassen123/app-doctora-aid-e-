import type { SupabaseClient } from "@supabase/supabase-js";

export type ReadingStatus = "not_started" | "in_progress" | "finished";

export type ReadingProgressRow = {
  userId: string;
  articleId: string;
  lastPage: number;
  pageCount: number | null;
  status: ReadingStatus;
  startedAt: string | null;
  lastActivityAt: string | null;
  finishedAt: string | null;
  updatedAt: string;
};

export type ProgressRepository = {
  find(userId: string, articleId: string): Promise<ReadingProgressRow | null>;
  upsert(row: ReadingProgressRow): Promise<ReadingProgressRow>;
};

export type ProgressErrorCode = "not_started" | "invalid_page" | "already_finished" | "invalid_status";

export class ProgressError extends Error {
  constructor(public readonly code: ProgressErrorCode) {
    super(code);
    this.name = "ProgressError";
  }
}

export type SavePageInput = {
  repo: ProgressRepository;
  userId: string;
  articleId: string;
  lastPage: number;
  pageCount?: number | null;
  now?: Date;
};

/** Last-write-wins : le dernier appel écrase la position, sans version. */
export async function savePage({ repo, userId, articleId, lastPage, pageCount, now = new Date() }: SavePageInput): Promise<ReadingProgressRow> {
  if (!Number.isInteger(lastPage) || lastPage < 1) {
    throw new ProgressError("invalid_page");
  }

  if (pageCount != null && (!Number.isInteger(pageCount) || pageCount < 1 || lastPage > pageCount)) {
    throw new ProgressError("invalid_page");
  }

  const row = await repo.find(userId, articleId);

  if (!row) {
    throw new ProgressError("not_started");
  }

  if (row.status === "finished") {
    throw new ProgressError("already_finished");
  }

  const next: ReadingProgressRow = {
    ...row,
    lastPage,
    pageCount: pageCount ?? row.pageCount,
    lastActivityAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  return repo.upsert(next);
}

export type SetStatusInput = {
  repo: ProgressRepository;
  userId: string;
  articleId: string;
  status: Extract<ReadingStatus, "in_progress" | "finished">;
  now?: Date;
};

/** Changement de statut explicite : démarrer/reprendre, ou marquer terminé (dates). */
export async function setStatus({ repo, userId, articleId, status, now = new Date() }: SetStatusInput): Promise<ReadingProgressRow> {
  const iso = now.toISOString();
  const row = await repo.find(userId, articleId);

  if (status === "in_progress") {
    const next: ReadingProgressRow = row
      ? { ...row, status: "in_progress", startedAt: row.startedAt ?? iso, finishedAt: null, lastActivityAt: iso, updatedAt: iso }
      : { userId, articleId, lastPage: 1, pageCount: null, status: "in_progress", startedAt: iso, lastActivityAt: iso, finishedAt: null, updatedAt: iso };

    return repo.upsert(next);
  }

  if (status === "finished") {
    if (!row) {
      throw new ProgressError("not_started");
    }

    return repo.upsert({ ...row, status: "finished", finishedAt: iso, lastActivityAt: iso, updatedAt: iso });
  }

  throw new ProgressError("invalid_status");
}

type DbRow = {
  user_id: string;
  article_id: string;
  last_page: number;
  page_count: number | null;
  status: string;
  started_at: string | null;
  last_activity_at: string | null;
  finished_at: string | null;
  updated_at: string;
};

function toRow(db: DbRow): ReadingProgressRow {
  return {
    userId: db.user_id,
    articleId: db.article_id,
    lastPage: db.last_page,
    pageCount: db.page_count,
    status: db.status as ReadingStatus,
    startedAt: db.started_at,
    lastActivityAt: db.last_activity_at,
    finishedAt: db.finished_at,
    updatedAt: db.updated_at,
  };
}

function toDb(row: ReadingProgressRow): DbRow {
  return {
    user_id: row.userId,
    article_id: row.articleId,
    last_page: row.lastPage,
    page_count: row.pageCount,
    status: row.status,
    started_at: row.startedAt,
    last_activity_at: row.lastActivityAt,
    finished_at: row.finishedAt,
    updated_at: row.updatedAt,
  };
}

export function createProgressRepository(supabase: SupabaseClient): ProgressRepository {
  const table = () => supabase.from("article_reading_progress");

  return {
    async find(userId, articleId) {
      const { data, error } = await table().select("*").eq("user_id", userId).eq("article_id", articleId).maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as DbRow) : null;
    },
    async upsert(row) {
      const { data, error } = await table().upsert(toDb(row), { onConflict: "user_id,article_id" }).select().single();

      if (error) {
        throw error;
      }

      return toRow(data as DbRow);
    },
  };
}
