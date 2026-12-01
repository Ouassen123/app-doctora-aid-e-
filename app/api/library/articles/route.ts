import { NextResponse, type NextRequest } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { saveArticleForUser } from "@/server/library/save-article";
import { ValidationError } from "@/server/library/validation";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const repo = createArticleRepository(supabase);
    const articles = await repo.listByUser(user.id);

    return NextResponse.json({ articles });
  } catch {
    return NextResponse.json({ error: "list_failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  try {
    const repo = createArticleRepository(supabase);
    const result = await saveArticleForUser(repo, user.id, body as never);

    return NextResponse.json(result, { status: result.status === "created" || result.status === "possible_duplicate" ? 201 : 200 });
  } catch (error) {
    if (error instanceof ValidationError) {
      return NextResponse.json({ error: error.message, field: error.field }, { status: 400 });
    }

    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
