import { NextResponse, type NextRequest } from "next/server";

import { createNotificationRepository } from "@/server/notifications/preferences";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authedRepo() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  return { repo: createNotificationRepository(supabase), user };
}

function validSub(body: unknown): body is { endpoint: string; p256dh: string; auth: string } {
  const b = body as { endpoint?: unknown; p256dh?: unknown; auth?: unknown } | null;
  return !!b && typeof b.endpoint === "string" && b.endpoint.startsWith("https://") && typeof b.p256dh === "string" && typeof b.auth === "string";
}

// POST {endpoint, p256dh, auth} — enregistre l'abonnement push (FR-40).
export async function POST(request: NextRequest) {
  const ctx = await authedRepo();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = await request.json().catch(() => null);

  if (!validSub(body)) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  await ctx.repo.savePushSubscription(ctx.user.id, body);
  return NextResponse.json({ saved: true });
}

// DELETE ?endpoint= — retire l'abonnement.
export async function DELETE(request: NextRequest) {
  const ctx = await authedRepo();

  if ("error" in ctx) {
    return ctx.error;
  }

  const endpoint = request.nextUrl.searchParams.get("endpoint");

  if (!endpoint) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  await ctx.repo.deletePushSubscription(ctx.user.id, endpoint);
  return NextResponse.json({ removed: true });
}
