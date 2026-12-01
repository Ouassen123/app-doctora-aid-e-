import { appEnv } from "@/server/env";
import { throttled } from "@/server/sources/throttle";
import type { SourceHit } from "@/shared/types";

type OpenAlexWork = {
  id?: string;
  doi?: string | null;
  title?: string | null;
  publication_year?: number | null;
  authorships?: { author?: { display_name?: string | null } | null }[];
  primary_location?: { landing_page_url?: string | null } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
};

function reconstructAbstract(index?: Record<string, number[]> | null): string | null {
  if (!index) {
    return null;
  }

  const positioned: [number, string][] = [];

  for (const [word, positions] of Object.entries(index)) {
    for (const position of positions) {
      positioned.push([position, word]);
    }
  }

  positioned.sort((a, b) => a[0] - b[0]);
  return positioned.map(([, word]) => word).join(" ") || null;
}

function normalizeDoi(doi?: string | null): string | null {
  if (!doi) {
    return null;
  }

  return doi.replace(/^https?:\/\/doi\.org\//i, "").toLowerCase();
}

export async function searchOpenAlex(query: string): Promise<SourceHit[]> {
  return throttled("openalex", 120, async () => {
    const url = new URL("https://api.openalex.org/works");
    url.searchParams.set("search", query);
    url.searchParams.set("per-page", "10");
    url.searchParams.set("mailto", appEnv.contactEmail());

    const response = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(`OpenAlex ${response.status}`);
    }

    const payload = (await response.json()) as { results?: OpenAlexWork[] };
    const fetchedAt = new Date().toISOString();

    return (payload.results ?? [])
      .filter((work) => work.id && work.title)
      .map((work) => ({
        source: "openalex" as const,
        sourceId: work.id as string,
        doi: normalizeDoi(work.doi),
        title: work.title as string,
        authors: (work.authorships ?? [])
          .map((authorship) => authorship.author?.display_name)
          .filter((name): name is string => Boolean(name)),
        year: work.publication_year ?? null,
        abstract: reconstructAbstract(work.abstract_inverted_index),
        url: work.primary_location?.landing_page_url ?? (work.id as string),
        fetchedAt,
      }));
  });
}
