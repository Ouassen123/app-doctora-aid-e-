import type { SupabaseClient } from "@supabase/supabase-js";

import { createArticleRepository } from "@/server/library/repo";
import type { LibraryArticleRow } from "@/server/library/save-article";

// Bibliographie exportable — uniquement des références réelles du corpus,
// jamais inventées (FR-39, AD-6). Styles académiques usuels.

export type CitationStyle = "apa" | "mla" | "chicago" | "ieee";

export const CITATION_STYLES: CitationStyle[] = ["apa", "mla", "chicago", "ieee"];

export function isCitationStyle(value: unknown): value is CitationStyle {
  return typeof value === "string" && CITATION_STYLES.includes(value as CitationStyle);
}

export type ReferenceSource = {
  article: LibraryArticleRow;
  authors: string[];
};

export function formatCitation({ article, authors }: ReferenceSource, style: CitationStyle, index?: number): string {
  const authorStr = authors.length > 0 ? authors.join(", ") : "Anonyme";
  const year = article.year ? ` (${article.year})` : " (n. d.)";
  const doi = article.doi ? ` https://doi.org/${article.doi}` : "";

  switch (style) {
    case "apa":
      return `${authorStr}${year}. ${article.title}.${doi}`;
    case "mla":
      return `${authorStr}. "${article.title}."${article.year ? ` ${article.year}.` : ""}${article.doi ? ` doi:${article.doi}.` : ""}`;
    case "chicago":
      return `${authorStr}. ${article.year ?? "n. d."} "${article.title}."${doi}`;
    case "ieee":
      return `[${(index ?? 0) + 1}] ${authorStr}, "${article.title}," ${article.year ?? "n. d."}.${article.doi ? ` doi: ${article.doi}` : ""}`;
  }
}

export function buildBibliography(sources: ReferenceSource[], style: CitationStyle): string[] {
  return sources.map((s, i) => formatCitation(s, style, i));
}

export async function loadReferenceSources(supabase: SupabaseClient, userId: string, articleIds: string[]): Promise<ReferenceSource[]> {
  const repo = createArticleRepository(supabase);
  const out: ReferenceSource[] = [];

  for (const id of articleIds) {
    const article = await repo.findById(id, userId);

    if (article) {
      const authors = await repo.listAuthors(article.id).catch(() => []);
      out.push({ article, authors });
    }
  }

  return out;
}
