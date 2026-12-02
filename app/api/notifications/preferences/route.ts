import { NextResponse, type NextRequest } from "next/server";

import {
  createNotificationRepository,
  ensureDefaults,
  NotificationError,
  setChannelConsent,
  updateReminder,
} from "@/server/notifications/preferences";
import { CHANNELS, REMINDER_TYPES, type ChannelName, type ReminderType } from "@/server/notifications/types";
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

// GET — prefs + canaux + rappels (seed des 4 horaires par défaut FR-42).
export async function GET() {
  const ctx = await authedRepo();

  if ("error" in ctx) {
    return ctx.error;
  }

  return NextResponse.json(await ensureDefaults(ctx.repo, ctx.user.id));
}

// PUT {timezone?, phone?, reminder?, channel?} — configuration granulaire.
export async function PUT(request: NextRequest) {
  const ctx = await authedRepo();

  if ("error" in ctx) {
    return ctx.error;
  }

  const body = (await request.json().catch(() => null)) as {
    timezone?: unknown;
    phone?: unknown;
    reminder?: { type?: unknown; timeOfDay?: unknown; enabled?: unknown };
    channel?: { channel?: unknown; enabled?: unknown };
  } | null;

  if (!body) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  try {
    if (body.timezone !== undefined || body.phone !== undefined) {
      await ctx.repo.upsertPreferences(ctx.user.id, {
        timezone: typeof body.timezone === "string" && body.timezone ? body.timezone : undefined,
        phone: body.phone === null ? null : typeof body.phone === "string" ? body.phone : undefined,
      });
    }

    if (body.reminder) {
      if (typeof body.reminder.type !== "string" || !REMINDER_TYPES.includes(body.reminder.type as ReminderType)) {
        return NextResponse.json({ error: "invalid_type" }, { status: 400 });
      }

      await updateReminder(ctx.repo, ctx.user.id, body.reminder.type as ReminderType, {
        timeOfDay: typeof body.reminder.timeOfDay === "string" ? body.reminder.timeOfDay : undefined,
        enabled: typeof body.reminder.enabled === "boolean" ? body.reminder.enabled : undefined,
      });
    }

    if (body.channel) {
      if (typeof body.channel.channel !== "string" || !CHANNELS.includes(body.channel.channel as ChannelName)) {
        return NextResponse.json({ error: "invalid_channel" }, { status: 400 });
      }

      await setChannelConsent(ctx.repo, ctx.user.id, body.channel.channel as ChannelName, body.channel.enabled === true);
    }

    return NextResponse.json(await ensureDefaults(ctx.repo, ctx.user.id));
  } catch (error) {
    if (error instanceof NotificationError) {
      return NextResponse.json({ error: error.code }, { status: 400 });
    }

    throw error;
  }
}
