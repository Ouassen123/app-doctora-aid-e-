import { getCachedHits, setCachedHits } from "@/server/sources/cache";
import { searchCrossref } from "@/server/sources/crossref";
import { searchOpenAlex } from "@/server/sources/openalex";
import { searchSemanticScholar } from "@/server/sources/semantic-scholar";
import type { SearchFilters, SearchResponse, SearchResultItem, SourceError, SourceHit, SourceName } from "@/shared/types";

const adapters: Record<SourceName, (query: string) => Promise<SourceHit[]>> = {
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  semanticscholar: searchSemanticScholar,
};

async function hitsForSource(source: SourceName, query: string): Promise<SourceHit[]> {
  const cached = await getCachedHits(source, query);

  if (cached) {
    return cached;
  }

  const hits = await adapters[source](query);
  void setCachedHits(source, query, hits);
  return hits;
}

function dedupeKey(hit: SourceHit): string {
  if (hit.doi) {
    return `doi:${hit.doi}`;
  }

  const title = hit.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  return `ty:${title}:${hit.year ?? "nd"}`;
}

function mergeInto(item: SearchResultItem, hit: SourceHit) {
  item.sources.push({ source: hit.source, sourceId: hit.sourceId, fetchedAt: hit.fetchedAt });
  item.abstract ??= hit.abstract;
  item.url ??= hit.url;
  item.year ??= hit.year;

  if (!item.authors.length && hit.authors.length) {
    item.authors = hit.authors;
  }
}

function matchesFilters(item: SearchResultItem, filters: SearchFilters): boolean {
  if (filters.yearFrom != null && (item.year == null || item.year < filters.yearFrom)) {
    return false;
  }

  if (filters.yearTo != null && (item.year == null || item.year > filters.yearTo)) {
    return false;
  }

  if (filters.source && !item.sources.some((sourceRef) => sourceRef.source === filters.source)) {
    return false;
  }

  if (filters.theme) {
    const needle = filters.theme.toLowerCase();
    const haystack = `${item.title} ${item.abstract ?? ""}`.toLowerCase();

    if (!haystack.includes(needle)) {
      return false;
    }
  }

  return true;
}

export async function searchScientificSources(query: string, filters: SearchFilters = {}): Promise<SearchResponse> {
  const sources = Object.keys(adapters) as SourceName[];
  const settled = await Promise.allSettled(sources.map((source) => hitsForSource(source, query)));
  const errors: SourceError[] = [];
  const items = new Map<string, SearchResultItem>();

  settled.forEach((result, index) => {
    const source = sources[index];

    if (result.status === "rejected") {
      errors.push({
        source,
        message: result.reason instanceof Error ? result.reason.message : "source_unavailable",
      });
      return;
    }

    for (const hit of result.value) {
      const key = dedupeKey(hit);
      const existing = items.get(key);

      if (existing) {
        mergeInto(existing, hit);
        continue;
      }

      items.set(key, {
        key,
        doi: hit.doi,
        title: hit.title,
        authors: hit.authors,
        year: hit.year,
        abstract: hit.abstract,
        url: hit.url,
        sources: [{ source: hit.source, sourceId: hit.sourceId, fetchedAt: hit.fetchedAt }],
      });
    }
  });

  const filtered = Array.from(items.values()).filter((item) => matchesFilters(item, filters));

  return { results: filtered, errors };
}
