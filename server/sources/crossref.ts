import { appEnv } from "@/server/env";
import { throttled } from "@/server/sources/throttle";
import type { SourceHit } from "@/shared/types";

type CrossrefItem = {
  DOI?: string;
  title?: string[];
  author?: { given?: string; family?: string }[];
  issued?: { "date-parts"?: number[][] };
  URL?: string;
  abstract?: string;
};

function stripMarkup(value?: string): string | null {
  if (!value) {
    return null;
  }

  const text = value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text || null;
}

export async function searchCrossref(query: string): Promise<SourceHit[]> {
  return throttled("crossref", 200, async () => {
    const url = new URL("https://api.crossref.org/works");
    url.searchParams.set("query", query);
    url.searchParams.set("rows", "10");
    url.searchParams.set("mailto", appEnv.contactEmail());

    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: {
        Accept: "application/json",
        "User-Agent": `DOCTORAL-HUB/0.1 (mailto:${appEnv.contactEmail()})`,
      },
    });

    if (!response.ok) {
      throw new Error(`Crossref ${response.status}`);
    }

    const payload = (await response.json()) as { message?: { items?: CrossrefItem[] } };
    const fetchedAt = new Date().toISOString();

    return (payload.message?.items ?? [])
      .filter((item) => item.DOI && item.title?.[0])
      .map((item) => ({
        source: "crossref" as const,
        sourceId: item.DOI as string,
        doi: (item.DOI as string).toLowerCase(),
        title: item.title?.[0] as string,
        authors: (item.author ?? [])
          .map((author) => [author.given, author.family].filter(Boolean).join(" "))
          .filter(Boolean),
        year: item.issued?.["date-parts"]?.[0]?.[0] ?? null,
        abstract: stripMarkup(item.abstract),
        url: item.URL ?? null,
        fetchedAt,
      }));
  });
}
