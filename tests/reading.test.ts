import { describe, expect, it } from "vitest";

import { ProgressError, savePage, setStatus, type ProgressRepository, type ReadingProgressRow } from "@/server/reading/progress";

function makeRepo(initial: ReadingProgressRow[] = []): ProgressRepository & { rows: Map<string, ReadingProgressRow> } {
  const rows = new Map(initial.map((r) => [`${r.userId}|${r.articleId}`, r]));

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

const NOW = new Date("2026-02-01T10:00:00Z");

describe("reading progress", () => {
  it("savePage refuse sans ligne existante (pas de démarrage implicite)", async () => {
    const repo = makeRepo();
    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 3 })).rejects.toThrowError(ProgressError);
    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 3 })).rejects.toMatchObject({ code: "not_started" });
  });

  it("setStatus in_progress crée la ligne avec started_at", async () => {
    const repo = makeRepo();
    const row = await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });
    expect(row.status).toBe("in_progress");
    expect(row.startedAt).toBe(NOW.toISOString());
    expect(row.finishedAt).toBeNull();
  });

  it("savePage met à jour last_page + last_activity, last-write-wins", async () => {
    const repo = makeRepo();
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });

    const first = await savePage({ repo, userId: "u1", articleId: "a1", lastPage: 5, pageCount: 40, now: new Date("2026-02-01T11:00:00Z") });
    const second = await savePage({ repo, userId: "u1", articleId: "a1", lastPage: 12, pageCount: 40, now: new Date("2026-02-01T12:00:00Z") });

    expect(first.lastPage).toBe(5);
    expect(second.lastPage).toBe(12);
    expect(second.pageCount).toBe(40);
    expect(second.lastActivityAt).toBe("2026-02-01T12:00:00.000Z");
  });

  it("savePage valide la page (entier >= 1, <= page_count)", async () => {
    const repo = makeRepo();
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });

    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 0 })).rejects.toMatchObject({ code: "invalid_page" });
    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 2.5 })).rejects.toMatchObject({ code: "invalid_page" });
    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 50, pageCount: 40 })).rejects.toMatchObject({ code: "invalid_page" });
  });

  it("setStatus finished pose finished_at ; savePage ensuite refusé", async () => {
    const repo = makeRepo();
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });
    await savePage({ repo, userId: "u1", articleId: "a1", lastPage: 40, pageCount: 40 });

    const done = await setStatus({ repo, userId: "u1", articleId: "a1", status: "finished", now: new Date("2026-02-02T10:00:00Z") });
    expect(done.status).toBe("finished");
    expect(done.finishedAt).toBe("2026-02-02T10:00:00.000Z");
    expect(done.startedAt).toBe(NOW.toISOString());

    await expect(savePage({ repo, userId: "u1", articleId: "a1", lastPage: 10 })).rejects.toMatchObject({ code: "already_finished" });
  });

  it("reprendre un article terminé réouvre sans perdre started_at", async () => {
    const repo = makeRepo();
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "finished", now: new Date("2026-02-02T10:00:00Z") });

    const reopened = await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: new Date("2026-02-03T10:00:00Z") });
    expect(reopened.status).toBe("in_progress");
    expect(reopened.finishedAt).toBeNull();
    expect(reopened.startedAt).toBe(NOW.toISOString());

    const saved = await savePage({ repo, userId: "u1", articleId: "a1", lastPage: 7 });
    expect(saved.lastPage).toBe(7);
  });

  it("setStatus finished sans ligne refuse", async () => {
    const repo = makeRepo();
    await expect(setStatus({ repo, userId: "u1", articleId: "a1", status: "finished" })).rejects.toMatchObject({ code: "not_started" });
  });

  it("isolation entre utilisateurs", async () => {
    const repo = makeRepo();
    await setStatus({ repo, userId: "u1", articleId: "a1", status: "in_progress", now: NOW });
    await savePage({ repo, userId: "u1", articleId: "a1", lastPage: 9 });

    expect(await repo.find("u2", "a1")).toBeNull();
    await expect(savePage({ repo, userId: "u2", articleId: "a1", lastPage: 3 })).rejects.toMatchObject({ code: "not_started" });
  });
});
