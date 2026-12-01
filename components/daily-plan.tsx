"use client";

import { useState } from "react";
import Link from "next/link";

import type { RecommendationJustification } from "@/server/recommender/v1";
import type { DailyPlanCopy } from "@/shared/types";

type Reco = {
  articleId: string;
  title: string;
  justification: RecommendationJustification[];
} | null;

type Props = {
  initialReco: Reco;
  stats: { analyzedToday: number; analyzedThisWeek: number; inProgress: number; dailyGoal: number; weeklyGoal: number; streak: number };
  copy: DailyPlanCopy;
};

function justify(j: RecommendationJustification, copy: DailyPlanCopy): string {
  if (j.kind === "priority") return copy.priorityLabels[j.level] ?? j.level;
  if (j.kind === "resume_reading") return copy.resumeLabel;
  return `« ${j.term} » ${j.where === "title" ? copy.inTitleLabel : copy.inAbstractLabel}`;
}

export function DailyPlan({ initialReco, stats, copy }: Props) {
  const [reco, setReco] = useState<Reco>(initialReco);
  const [todayCount, setTodayCount] = useState(stats.analyzedToday);
  const [weekCount, setWeekCount] = useState(stats.analyzedThisWeek);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [goals, setGoals] = useState({ daily: stats.dailyGoal, weekly: stats.weeklyGoal });
  const [editingGoals, setEditingGoals] = useState(false);

  async function decide(decision: "started" | "postponed" | "completed") {
    if (!reco || busy) {
      return;
    }

    setBusy(true);
    const response = await fetch("/api/planner/decision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId: reco.articleId, decision }),
    }).catch(() => null);
    setBusy(false);

    if (!response?.ok) {
      return;
    }

    const data = await response.json();

    if (decision === "completed") {
      setDone(true);
      setReco(data.next ? { articleId: data.next.articleId, title: data.next.title, justification: [] } : null);
      setWeekCount((w) => w); // les indicateurs analysés ne bougent pas ici
    } else if (decision === "started") {
      window.location.href = `/lecture/${reco.articleId}`;
    }
  }

  async function saveGoals() {
    const response = await fetch("/api/planner/stats", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailyGoal: goals.daily, weeklyGoal: goals.weekly }),
    }).catch(() => null);

    if (response?.ok) {
      setEditingGoals(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Reco du jour */}
      <section className="panel flex flex-col gap-3 p-5">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{copy.recoTitle}</h2>
        {reco ? (
          <>
            <Link href={`/bibliotheque/${reco.articleId}`} className="line-clamp-2 text-base font-semibold leading-snug text-[var(--accent)] hover:underline">
              {reco.title}
            </Link>
            {reco.justification.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {reco.justification.slice(0, 6).map((j, i) => (
                  <li key={i} className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--muted)]">
                    {justify(j, copy)}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-auto flex flex-wrap gap-2 pt-2">
              <button type="button" onClick={() => void decide("started")} disabled={busy} className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-contrast)] transition hover:opacity-90 disabled:opacity-40">
                {copy.startLabel}
              </button>
              <button type="button" onClick={() => void decide("postponed")} disabled={busy} className="rounded-full border border-[var(--line)] px-4 py-2 text-xs font-semibold transition hover:border-[var(--accent)] disabled:opacity-40">
                {copy.postponeLabel}
              </button>
              <button type="button" onClick={() => void decide("completed")} disabled={busy} className="rounded-full border border-emerald-500/50 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/10 disabled:opacity-40">
                {copy.completeLabel}
              </button>
            </div>
            {done ? <p className="text-xs font-semibold text-emerald-300">{copy.doneLabel}</p> : null}
          </>
        ) : (
          <p className="text-sm text-[var(--muted)]">{done ? copy.allDoneLabel : copy.noRecoLabel}</p>
        )}
      </section>

      {/* Indicateurs — articles réellement analysés uniquement */}
      <section className="panel flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--muted)]">{copy.statsTitle}</h2>
          <button type="button" onClick={() => setEditingGoals((v) => !v)} className="text-xs font-semibold text-[var(--accent)] hover:underline">
            {copy.editGoalsLabel}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
            <p className="text-[10px] font-semibold uppercase text-[var(--muted)]">{copy.todayLabel}</p>
            <p className="mt-1 text-xl font-bold">
              {todayCount}
              <span className="text-sm font-normal text-[var(--muted)]">/{goals.daily}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
            <p className="text-[10px] font-semibold uppercase text-[var(--muted)]">{copy.weekLabel}</p>
            <p className="mt-1 text-xl font-bold">
              {weekCount}
              <span className="text-sm font-normal text-[var(--muted)]">/{goals.weekly}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
            <p className="text-[10px] font-semibold uppercase text-[var(--muted)]">{copy.streakLabel}</p>
            <p className="mt-1 text-xl font-bold">{stats.streak}</p>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
            <p className="text-[10px] font-semibold uppercase text-[var(--muted)]">{copy.inProgressLabel}</p>
            <p className="mt-1 text-xl font-bold">{stats.inProgress}</p>
          </div>
        </div>

        {editingGoals ? (
          <div className="flex flex-wrap items-end gap-3 border-t border-[var(--line)] pt-3">
            <label className="text-xs">
              <span className="block text-[var(--muted)]">{copy.dailyGoalLabel}</span>
              <input type="number" min={1} max={20} value={goals.daily} onChange={(e) => setGoals({ ...goals, daily: Number(e.target.value) })} className="mt-1 w-20 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-2 py-1.5 outline-none focus:border-[var(--accent)]" />
            </label>
            <label className="text-xs">
              <span className="block text-[var(--muted)]">{copy.weeklyGoalLabel}</span>
              <input type="number" min={1} max={100} value={goals.weekly} onChange={(e) => setGoals({ ...goals, weekly: Number(e.target.value) })} className="mt-1 w-20 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-2 py-1.5 outline-none focus:border-[var(--accent)]" />
            </label>
            <button type="button" onClick={() => void saveGoals()} className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[var(--accent-contrast)]">
              {copy.saveLabel}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
