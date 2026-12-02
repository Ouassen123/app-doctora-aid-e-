"use client";

import { useState } from "react";

type AdminUser = { id: string; email: string; created_at: string; last_sign_in_at: string | null; banned_until: string | null };

type Props = {
  metrics: Record<string, number>;
  users: AdminUser[];
};

const METRIC_LABELS: Record<string, string> = {
  users_total: "Comptes",
  users_active_7d: "Actifs 7 j",
  articles_total: "Articles",
  analyses_total: "Analyses",
  notes_total: "Notes",
  papers_started: "Papiers démarrés",
  notifications_sent_7d: "Notifs 7 j",
};

export function AdminConsole({ metrics, users }: Props) {
  const [rows, setRows] = useState(users);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function act(id: string, action: "suspend" | "unsuspend" | "reset") {
    setBusy(`${id}:${action}`);
    const response = await fetch(`/api/admin/users/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).catch(() => null);
    setBusy(null);

    if (!response?.ok) {
      setError("Action échouée");
      return;
    }

    setError("");

    if (action !== "reset") {
      setRows((prev) =>
        prev.map((u) => (u.id === id ? { ...u, banned_until: action === "suspend" ? "2999-01-01" : null } : u)),
      );
    }
  }

  const isSuspended = (u: AdminUser) => u.banned_until !== null && new Date(u.banned_until).getTime() > Date.now();

  return (
    <>
      <section className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
        {Object.entries(metrics).map(([key, value]) => (
          <article key={key} className="panel p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{METRIC_LABELS[key] ?? key}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </section>

      <section className="panel p-5">
        <h2 className="text-sm font-medium">Comptes ({rows.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-xs text-[var(--muted)]">
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Créé</th>
                <th className="py-2 pr-4">Dernière connexion</th>
                <th className="py-2 pr-4">Statut</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-[var(--line)]/50">
                  <td className="py-2 pr-4">{u.email}</td>
                  <td className="py-2 pr-4 text-[var(--muted)]">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="py-2 pr-4 text-[var(--muted)]">{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString("fr-FR") : "—"}</td>
                  <td className="py-2 pr-4">{isSuspended(u) ? "Suspendu" : "Actif"}</td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      {isSuspended(u) ? (
                        <button type="button" disabled={busy !== null} onClick={() => act(u.id, "unsuspend")} className="rounded border border-[var(--line)] px-2 py-1 text-xs hover:bg-[var(--border)]/30 disabled:opacity-40">
                          Réactiver
                        </button>
                      ) : (
                        <button type="button" disabled={busy !== null} onClick={() => act(u.id, "suspend")} className="rounded border border-rose-500/50 px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10 disabled:opacity-40">
                          Suspendre
                        </button>
                      )}
                      <button type="button" disabled={busy !== null} onClick={() => act(u.id, "reset")} className="rounded border border-[var(--line)] px-2 py-1 text-xs hover:bg-[var(--border)]/30 disabled:opacity-40">
                        Réinit. MDP
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </section>
    </>
  );
}
