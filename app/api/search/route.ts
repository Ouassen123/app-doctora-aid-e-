import { NextResponse, type NextRequest } from "next/server";

import { searchScientificSources } from "@/server/sources";
import { createSupabaseServerClient } from "@/server/supabase/server";
import type { SearchFilters, SourceName } from "@/shared/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sourceNames: SourceName[] = ["openalex", "crossref", "semanticscholar"];

function readYearParam(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }

  const year = Number(value);
  return Number.isInteger(year) && year >= 1500 && year <= 2200 ? year : undefined;
}

function readFilters(request: NextRequest): SearchFilters {
  const params = request.nextUrl.searchParams;
  const sourceParam = params.get("source");
  const theme = params.get("theme")?.trim();

  return {
    yearFrom: readYearParam(params.get("yearFrom")),
    yearTo: readYearParam(params.get("yearTo")),
    source: sourceNames.includes(sourceParam as SourceName) ? (sourceParam as SourceName) : undefined,
    theme: theme ? theme : undefined,
  };
}

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ error: "query_too_short" }, { status: 400 });
  }

  const data = await searchScientificSources(query, readFilters(request));
  return NextResponse.json(data);
}
