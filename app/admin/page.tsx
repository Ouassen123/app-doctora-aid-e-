import { redirect } from "next/navigation";

import { AdminConsole } from "@/components/admin-console";
import { getCurrentUser } from "@/server/auth";
import { loadMessages } from "@/server/i18n";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type AdminUser = { id: string; email: string; created_at: string; last_sign_in_at: string | null; banned_until: string | null };

export default async function AdminPage() {
  const messages = loadMessages();
  const page = messages.pages.admin;
  const user = await getCurrentUser();

  if (user?.app_metadata?.role !== "admin") {
    redirect("/dashboard");
  }

  const supabase = await createSupabaseServerClient();
  const [{ data: metrics }, { data: users }] = await Promise.all([
    supabase.rpc("admin_platform_metrics"),
    supabase.rpc("admin_list_users"),
  ]);

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="panel space-y-4 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{page.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{page.title}</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--muted)]">{page.description}</p>
        </div>
        <p className="text-xs text-[var(--muted)]">Agrégats uniquement — aucun contenu de recherche n'est exposé à l'admin (ISO-3).</p>
      </header>

      <AdminConsole metrics={(metrics ?? {}) as Record<string, number>} users={(users ?? []) as AdminUser[]} />
    </main>
  );
}
