import type { SupabaseClient } from "@supabase/supabase-js";

import type { ArticleRepository, LibraryArticleRow, NewArticleRecord } from "@/server/library/save-article";

const ARTICLE_COLUMNS = "id, user_id, source, source_id, doi, title, normalized_title, year, abstract, url, status, possible_duplicate_of, file_path, priority, created_at";

type ArticleDbRow = {
  id: string;
  user_id: string;
  source: string;
  source_id: string;
  doi: string | null;
  title: string;
  normalized_title: string;
  year: number | null;
  abstract: string | null;
  url: string | null;
  status: string;
  possible_duplicate_of: string | null;
  file_path: string | null;
  priority: string | null;
  created_at: string;
};

function toRow(row: ArticleDbRow): LibraryArticleRow {
  return {
    id: row.id,
    userId: row.user_id,
    source: row.source,
    sourceId: row.source_id,
    doi: row.doi,
    title: row.title,
    normalizedTitle: row.normalized_title,
    year: row.year,
    abstract: row.abstract,
    url: row.url,
    status: row.status,
    possibleDuplicateOf: row.possible_duplicate_of,
    filePath: row.file_path,
    priority: row.priority,
    createdAt: row.created_at,
  };
}

export function createArticleRepository(supabase: SupabaseClient): ArticleRepository {
  return {
    async findById(articleId, userId) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .select(ARTICLE_COLUMNS)
        .eq("id", articleId)
        .eq("user_id", userId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as ArticleDbRow) : null;
    },

    async findByDoi(userId, doi) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .select(ARTICLE_COLUMNS)
        .eq("user_id", userId)
        .eq("doi", doi)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as ArticleDbRow) : null;
    },

    async findBySourceId(userId, source, sourceId) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .select(ARTICLE_COLUMNS)
        .eq("user_id", userId)
        .eq("source", source)
        .eq("source_id", sourceId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as ArticleDbRow) : null;
    },

    async findByTitleYear(userId, normalizedTitle, year) {
      let query = supabase
        .from("scientific_articles")
        .select(ARTICLE_COLUMNS)
        .eq("user_id", userId)
        .eq("normalized_title", normalizedTitle);

      query = year == null ? query.is("year", null) : query.eq("year", year);

      const { data, error } = await query.order("created_at", { ascending: true }).limit(1).maybeSingle();

      if (error) {
        throw error;
      }

      return data ? toRow(data as ArticleDbRow) : null;
    },

    async insertArticle(record) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .insert({
          user_id: record.userId,
          source: record.source,
          source_id: record.sourceId,
          doi: record.doi,
          title: record.title,
          normalized_title: record.normalizedTitle,
          year: record.year,
          abstract: record.abstract,
          url: record.url,
          possible_duplicate_of: record.possibleDuplicateOf,
          file_path: record.filePath,
        })
        .select(ARTICLE_COLUMNS)
        .single();

      if (error) {
        throw error;
      }

      return toRow(data as ArticleDbRow);
    },

    async insertAuthors(articleId, names) {
      if (!names.length) {
        return;
      }

      const { error } = await supabase.from("article_authors").insert(
        names.map((name, index) => ({ article_id: articleId, name, position: index })),
      );

      if (error) {
        throw error;
      }
    },

    async deleteArticle(articleId, userId) {
      await supabase.from("scientific_articles").delete().eq("id", articleId).eq("user_id", userId);
    },

    async clearFilePath(articleId, userId) {
      const { error } = await supabase
        .from("scientific_articles")
        .update({ file_path: null })
        .eq("id", articleId)
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
    },

    async listFilePaths(userId) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .select("file_path")
        .eq("user_id", userId)
        .not("file_path", "is", null);

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => (row as { file_path: string }).file_path);
    },

    async listByUser(userId) {
      const { data, error } = await supabase
        .from("scientific_articles")
        .select(ARTICLE_COLUMNS)
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => toRow(row as ArticleDbRow));
    },

    async updatePriority(articleId, userId, priority) {
      const { error } = await supabase
        .from("scientific_articles")
        .update({ priority })
        .eq("id", articleId)
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
    },

    async updateStatus(articleId, userId, status) {
      const { error } = await supabase
        .from("scientific_articles")
        .update({ status })
        .eq("id", articleId)
        .eq("user_id", userId);

      if (error) {
        throw error;
      }
    },

    async listAuthors(articleId) {
      const { data, error } = await supabase
        .from("article_authors")
        .select("name")
        .eq("article_id", articleId)
        .order("position", { ascending: true });

      if (error) {
        throw error;
      }

      return (data ?? []).map((row) => (row as { name: string }).name);
    },
  };
}
