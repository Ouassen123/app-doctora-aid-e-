import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ReadingWorkspace } from "@/components/reading-workspace";
import { loadMessages } from "@/server/i18n";
import { createArticleRepository } from "@/server/library/repo";
import { getDoctoralProfile, loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function ReadingPage({ params }: PageProps) {
  const messages = loadMessages();
  const copy = messages.pages.lecture.reading;
  const [shell, , supabase, { id }] = await Promise.all([loadShellCopy(messages), getDoctoralProfile(), createSupabaseServerClient(), params]);

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const repo = createArticleRepository(supabase);
  const article = await repo.findById(id, user.id);

  if (!article) {
    notFound();
  }

  return (
    <AppShell copy={shell} activeRouteKey="lecture">
      <Link href="/bibliotheque" className="mb-3 inline-block text-xs font-semibold text-[var(--muted)] transition hover:text-[var(--text)]">
        {copy.backLabel}
      </Link>
      <ReadingWorkspace
        articleId={article.id}
        articleTitle={article.title}
        fileUrl={article.filePath ? `/api/library/articles/${article.id}/file?redirect=1` : null}
        copy={copy}
        panel={
          <div className="p-4">
            <h2 className="text-sm font-bold">{copy.panelTitle}</h2>
            <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">{copy.analysisSoonLabel}</p>
          </div>
        }
      />
    </AppShell>
  );
}
