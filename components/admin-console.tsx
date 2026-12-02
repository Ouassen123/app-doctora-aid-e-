"use client";

import { useState } from "react";

import type { MessageCatalog } from "@/server/i18n";

type AdminUser = { id: string; email: string; created_at: string; last_sign_in_at: string | null; banned_until: string | null };

type AdminCopy = MessageCatalog["pages"]["admin"]["console"];

type Props = {
  metrics: Record<string, number>;
  users: AdminUser[];
  copy: AdminCopy;
};

export function AdminConsole({ metrics, users, copy }: Props) {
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
      setError(copy.actionFailed);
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
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">{copy.metricLabels[key as keyof typeof copy.metricLabels] ?? key}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
          </article>
        ))}
      </section>

      <section className="panel p-5">
        <h2 className="text-sm font-medium">{copy.accountsTitle} ({rows.length})</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-xs text-[var(--muted)]">
                <th className="py-2 pr-4">{copy.colEmail}</th>
                <th className="py-2 pr-4">{copy.colCreated}</th>
                <th className="py-2 pr-4">{copy.colLastSignIn}</th>
                <th className="py-2 pr-4">{copy.colStatus}</th>
                <th className="py-2">{copy.colActions}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-[var(--line)]/50">
                  <td className="py-2 pr-4">{u.email}</td>
                  <td className="py-2 pr-4 text-[var(--muted)]">{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                  <td className="py-2 pr-4 text-[var(--muted)]">{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString("fr-FR") : "—"}</td>
                  <td className="py-2 pr-4">{isSuspended(u) ? copy.statusSuspended : copy.statusActive}</td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      {isSuspended(u) ? (
                        <button type="button" disabled={busy !== null} onClick={() => act(u.id, "unsuspend")} className="rounded border border-[var(--line)] px-2 py-1 text-xs hover:bg-[var(--border)]/30 disabled:opacity-40">
                          {copy.unsuspend}
                        </button>
                      ) : (
                        <button type="button" disabled={busy !== null} onClick={() => act(u.id, "suspend")} className="rounded border border-rose-500/50 px-2 py-1 text-xs text-rose-400 hover:bg-rose-500/10 disabled:opacity-40">
                          {copy.suspend}
                        </button>
                      )}
                      <button type="button" disabled={busy !== null} onClick={() => act(u.id, "reset")} className="rounded border border-[var(--line)] px-2 py-1 text-xs hover:bg-[var(--border)]/30 disabled:opacity-40">
                        {copy.reset}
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
