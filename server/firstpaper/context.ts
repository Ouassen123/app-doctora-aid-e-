import { NextResponse } from "next/server";

import { createFirstPaperRepository, type FirstPaperRepository } from "@/server/firstpaper/service";
import { createSupabaseServerClient } from "@/server/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

export type FirstPaperContext = {
  repo: FirstPaperRepository;
  supabase: SupabaseClient;
  user: User;
};

export async function authedFirstPaper(): Promise<{ error: NextResponse } | FirstPaperContext> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "unauthorized" }, { status: 401 }) };
  }

  return { repo: createFirstPaperRepository(supabase), supabase, user };
}
