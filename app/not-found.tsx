import Link from "next/link";

import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12 sm:px-6">
      <EmptyState title="Page introuvable" description="La route demandée n'existe pas encore dans le socle applicatif." actionLabel="Retour à l'accueil" actionHref="/" />
      <div className="sr-only">
        <Link href="/">Retour à l'accueil</Link>
      </div>
    </main>
  );
}
