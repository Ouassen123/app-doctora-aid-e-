import type { SourceHit, SourceName } from "@/shared/types";
import { createSupabaseAdminClient } from "@/server/supabase/admin";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

async function queryHash(source: SourceName, query: string): Promise<string> {
  const data = new TextEncoder().encode(`${source}:${query.trim().toLowerCase()}`);
  const digest = await crypto.subtle.digest("SHA-256", data);

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function getCachedHits(source: SourceName, query: string): Promise<SourceHit[] | null> {
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("source_cache")
      .select("response, fetched_at")
      .eq("source", source)
      .eq("query_hash", await queryHash(source, query))
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    if (Date.now() - new Date(data.fetched_at).getTime() > CACHE_TTL_MS) {
      return null;
    }

    return data.response as SourceHit[];
  } catch {
    return null;
  }
}

export async function setCachedHits(source: SourceName, query: string, hits: SourceHit[]): Promise<void> {
  try {
    const admin = createSupabaseAdminClient();

    await admin.from("source_cache").upsert(
      {
        source,
        query_hash: await queryHash(source, query),
        response: hits,
        fetched_at: new Date().toISOString(),
      },
      { onConflict: "source,query_hash" },
    );
  } catch {
    // Le cache est un bonus : jamais bloquant.
  }
}
