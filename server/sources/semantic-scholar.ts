import { appEnv } from "@/server/env";
import { throttled } from "@/server/sources/throttle";
import type { SourceHit } from "@/shared/types";

type SemanticScholarPaper = {
  paperId?: string;
  title?: string;
  authors?: { name?: string }[];
  year?: number | null;
  externalIds?: { DOI?: string };
  abstract?: string | null;
  url?: string | null;
};

export async function searchSemanticScholar(query: string): Promise<SourceHit[]> {
  return throttled("semanticscholar", 3200, async () => {
    const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
    url.searchParams.set("query", query);
    url.searchParams.set("limit", "10");
    url.searchParams.set("fields", "title,authors,year,externalIds,abstract,url");

    const headers: Record<string, string> = { Accept: "application/json" };
    const apiKey = appEnv.semanticScholarApiKey();

    if (apiKey) {
      headers["x-api-key"] = apiKey;
    }

    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers,
    });

    if (!response.ok) {
      throw new Error(`Semantic Scholar ${response.status}`);
    }

    const payload = (await response.json()) as { data?: SemanticScholarPaper[] };
    const fetchedAt = new Date().toISOString();

    return (payload.data ?? [])
      .filter((paper) => paper.paperId && paper.title)
      .map((paper) => ({
        source: "semanticscholar" as const,
        sourceId: paper.paperId as string,
        doi: paper.externalIds?.DOI?.toLowerCase() ?? null,
        title: paper.title as string,
        authors: (paper.authors ?? []).map((author) => author.name).filter((name): name is string => Boolean(name)),
        year: paper.year ?? null,
        abstract: paper.abstract ?? null,
        url: paper.url ?? null,
        fetchedAt,
      }));
  });
}
