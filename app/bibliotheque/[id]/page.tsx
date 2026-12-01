import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { ArticleDetail } from "@/components/article-detail";
import { loadMessages } from "@/server/i18n";
import { computeRelevance } from "@/server/library/relevance";
import { createArticleRepository } from "@/server/library/repo";
import { createLinkRepository } from "@/server/notes/links";
import { createNoteRepository } from "@/server/notes/notes";
import { getDoctoralProfile, loadShellCopy } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export default async function ArticleDetailPage({ params }: PageProps) {
  const messages = loadMessages();
  const [shell, profile, supabase, { id }] = await Promise.all([
    loadShellCopy(messages),
    getDoctoralProfile(),
    createSupabaseServerClient(),
    params,
  ]);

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

  const authors = await repo.listAuthors(article.id);
  const noteIds = await createLinkRepository(supabase).listNoteIds(article.id, user.id);
  const notesRepo = createNoteRepository(supabase);
  const linkedNotes = (await Promise.all(noteIds.map((nid) => notesRepo.findById(nid, user.id))))
    .filter(Boolean)
    .map((n) => ({ id: n!.id, title: n!.title }));
  const relevance = computeRelevance({
    articleTitle: article.title,
    articleAbstract: article.abstract,
    thesisTitle: profile?.thesisTitle,
    thesisKeywords: profile?.keywords ?? [],
  });

  return (
    <AppShell copy={shell} activeRouteKey="bibliotheque">
      <ArticleDetail article={article} authors={authors} relevance={relevance} linkedNotes={linkedNotes} copy={messages.pages.bibliotheque.detail} />
    </AppShell>
  );
}
