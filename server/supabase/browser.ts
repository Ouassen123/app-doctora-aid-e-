import { createBrowserClient } from "@supabase/ssr";

import { appEnv } from "@/server/env";

export function createSupabaseBrowserClient() {
  return createBrowserClient(appEnv.supabaseUrl(), appEnv.supabaseAnonKey());
}
