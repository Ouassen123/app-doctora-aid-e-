import { createClient } from "@supabase/supabase-js";

import { appEnv } from "@/server/env";

export function createSupabaseAdminClient() {
  return createClient(appEnv.supabaseUrl(), appEnv.supabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
