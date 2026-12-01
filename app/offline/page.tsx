import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { loadMessages } from "@/server/i18n";

export default function OfflinePage() {
  const messages = loadMessages();
  const page = messages.pages.offline;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12 sm:px-6">
      <div className="w-full space-y-6">
        <EmptyState title={page.title} description={page.description} actionLabel="Retour à l'accueil" actionHref="/" />
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-5 text-sm leading-6 text-[var(--muted)]">
          {page.hint}
        </div>
        <Link href="/" className="text-sm font-medium text-[var(--accent)] underline-offset-4 hover:underline">
          Recharger la page d'accueil
        </Link>
      </div>
    </main>
  );
}
