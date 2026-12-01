import { redirect } from "next/navigation";

import { BadgeIA } from "@/components/badge-ia";
import { StatCard } from "@/components/stat-card";
import { getCurrentUser } from "@/server/auth";
import { loadMessages } from "@/server/i18n";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const messages = loadMessages();
  const page = messages.pages.admin;
  const user = await getCurrentUser();

  if (user?.app_metadata?.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
          </div>
          <BadgeIA>Route isolée</BadgeIA>
        </div>
        <p className="text-sm leading-6 text-[var(--muted)]">{page.hint}</p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {page.tiles.map((tile) => (
          <StatCard key={tile.title} label={tile.title} value={tile.value} detail="Vue agrégée uniquement. Les données de recherche privées restent protégées par RLS." />
        ))}
      </section>
    </main>
  );
}
