import type { SupabaseClient, User } from "@supabase/supabase-js";

import { buildShellCopy, type MessageCatalog } from "@/server/i18n";
import { createSupabaseServerClient } from "@/server/supabase/server";
import type { DoctoralProfileValues, ShellCopy, ShellProfileOverride } from "@/shared/types";

export type DoctoralProfileRecord = {
  userId: string;
  thesisTitle: string;
  doctoralYear: number;
  university: string;
  laboratory: string;
  timezone: string;
  keywords: string[];
};

async function fetchProfileForUser(supabase: SupabaseClient, userId: string): Promise<DoctoralProfileRecord | null> {
  const [{ data: profile, error: profileError }, { data: keywords, error: keywordsError }] = await Promise.all([
    supabase.from("doctoral_profiles").select("user_id, thesis_title, doctoral_year, university, laboratory, timezone").eq("user_id", userId).maybeSingle(),
    supabase.from("thesis_keywords").select("keyword, position").eq("user_id", userId).order("position", { ascending: true }),
  ]);

  if (profileError || keywordsError || !profile) {
    return null;
  }

  return {
    userId: profile.user_id,
    thesisTitle: profile.thesis_title,
    doctoralYear: profile.doctoral_year,
    university: profile.university ?? "",
    laboratory: profile.laboratory ?? "",
    timezone: profile.timezone,
    keywords: (keywords ?? []).map((row) => row.keyword),
  };
}

function displayName(user: User): string | undefined {
  const metadata = user.user_metadata ?? {};
  const name = [metadata.first_name, metadata.last_name].filter(Boolean).join(" ").trim();

  if (name) {
    return name;
  }

  return user.email?.split("@")[0];
}

export async function getDoctoralProfile(): Promise<DoctoralProfileRecord | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return null;
    }

    return await fetchProfileForUser(supabase, user.id);
  } catch {
    return null;
  }
}

export function profileToFormValues(profile: DoctoralProfileRecord | null, messages: MessageCatalog): DoctoralProfileValues {
  const fallback = messages.shell.profile;

  return {
    thesisTitle: profile?.thesisTitle ?? fallback.thesis,
    doctoralYear: String(profile?.doctoralYear ?? 1),
    university: profile?.university ?? "",
    laboratory: profile?.laboratory ?? "",
    timezone: profile?.timezone ?? fallback.timezone,
    keywords: profile?.keywords.length ? profile.keywords : fallback.keywords,
  };
}

export async function loadShellCopy(messages: MessageCatalog): Promise<ShellCopy> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return buildShellCopy(messages);
    }

    const profile = await fetchProfileForUser(supabase, user.id);
    const override: ShellProfileOverride = { name: displayName(user) };

    if (profile) {
      override.year = messages.shell.yearTag.replace("{year}", String(profile.doctoralYear));
      override.timezone = profile.timezone;
      override.thesis = profile.thesisTitle;
      override.keywords = profile.keywords.length ? profile.keywords : undefined;
    }

    return buildShellCopy(messages, override);
  } catch {
    return buildShellCopy(messages);
  }
}
