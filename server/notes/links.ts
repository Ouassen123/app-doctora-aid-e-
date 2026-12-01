import type { SupabaseClient } from "@supabase/supabase-js";

export type LinkRepository = {
  link(noteId: string, articleId: string, userId: string): Promise<void>;
  unlink(noteId: string, articleId: string, userId: string): Promise<boolean>;
  listArticleIds(noteId: string, userId: string): Promise<string[]>;
  listNoteIds(articleId: string, userId: string): Promise<string[]>;
};

export function createLinkRepository(supabase: SupabaseClient): LinkRepository {
  const table = () => supabase.from("note_article_links");

  return {
    async link(noteId, articleId, userId) {
      const { error } = await table().upsert({ note_id: noteId, article_id: articleId, user_id: userId }, { onConflict: "note_id,article_id" });

      if (error) {
        throw error;
      }
    },
    async unlink(noteId, articleId, userId) {
      const { error } = await table().delete().eq("note_id", noteId).eq("article_id", articleId).eq("user_id", userId);

      if (error) {
        throw error;
      }

      return true;
    },
    async listArticleIds(noteId, userId) {
      const { data, error } = await table().select("article_id").eq("note_id", noteId).eq("user_id", userId);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { article_id: string }[]).map((r) => r.article_id);
    },
    async listNoteIds(articleId, userId) {
      const { data, error } = await table().select("note_id").eq("article_id", articleId).eq("user_id", userId);

      if (error) {
        throw error;
      }

      return ((data ?? []) as { note_id: string }[]).map((r) => r.note_id);
    },
  };
}
