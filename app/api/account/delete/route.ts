import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseAdminClient } from "@/server/supabase/admin";
import { createSupabaseServerClient } from "@/server/supabase/server";

const USER_FILES_BUCKET = "user-files";
const USER_TABLES = ["thesis_keywords", "doctoral_profiles", "scientific_articles", "storage_cleanup_log"] as const;

async function listStoragePaths(admin: SupabaseClient, prefix: string): Promise<string[]> {
  const { data: entries, error } = await admin.storage.from(USER_FILES_BUCKET).list(prefix, { limit: 1000 });

  if (error || !entries) {
    return [];
  }

  const paths: string[] = [];

  for (const entry of entries) {
    const path = `${prefix}/${entry.name}`;

    if (entry.id === null) {
      paths.push(...(await listStoragePaths(admin, path)));
    } else {
      paths.push(path);
    }
  }

  return paths;
}

async function purgeStorageObjects(admin: SupabaseClient, userId: string) {
  const paths = await listStoragePaths(admin, `user_${userId}`);

  if (paths.length) {
    await admin.storage.from(USER_FILES_BUCKET).remove(paths);
  }
}

export async function POST() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();

  await purgeStorageObjects(admin, user.id);

  for (const table of USER_TABLES) {
    const { error } = await admin.from(table).delete().eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
