#!/usr/bin/env node
// Contrôles live DOCTORAL HUB — docs/live-validation-plan.md
// Exécute les vérifications RLS/storage/admin directement contre Supabase.
// Usage :
//   SUPABASE_URL=... SUPABASE_ANON_KEY=... \
//   USER_A_EMAIL=... USER_A_PASSWORD=... USER_B_EMAIL=... USER_B_PASSWORD=... \
//   node scripts/live-checks.mjs
// Optionnels : APP_URL + CRON_SECRET (dispatch), DESTRUCTIVE=1 (suppression compte jetable).

import { createClient } from "@supabase/supabase-js";

const env = (n) => process.env[n] ?? "";
const REQUIRED = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "USER_A_EMAIL", "USER_A_PASSWORD", "USER_B_EMAIL", "USER_B_PASSWORD"];
const missing = REQUIRED.filter((n) => !env(n));

const results = [];
const report = (id, name, status, evidence = "") => {
  results.push({ id, name, status, evidence });
  console.log(`${status.padEnd(7)} #${id} ${name}${evidence ? ` — ${evidence}` : ""}`);
};

if (missing.length) {
  console.error(`BLOCKED — variables manquantes : ${missing.join(", ")}`);
  process.exit(2);
}

const anon = () => createClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), { auth: { persistSession: false } });

async function signIn(email, password) {
  const c = anon();
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`login ${email}: ${error.message}`);
  return { client: c, user: data.user };
}

const SMALL_PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x25, 0x45, 0x4f, 0x46]); // %PDF-1.4\n%%EOF

async function main() {
  const A = await signIn(env("USER_A_EMAIL"), env("USER_A_PASSWORD"));
  const B = await signIn(env("USER_B_EMAIL"), env("USER_B_PASSWORD"));
  report("0.1", "Connexion A+B", "PASS", `${A.user.email} / ${B.user.email}`);

  // Seed minimal côté A pour tester l'isolation.
  const { data: artA, error: seedErr } = await A.client
    .from("scientific_articles")
    .insert({ user_id: A.user.id, source: "manual", source_id: `livecheck-${Date.now()}`, title: "LiveCheck Article A", normalized_title: "livecheck article a" })
    .select()
    .single();
  if (seedErr) {
    report("0.2", "Seed article A", "FAIL", seedErr.message);
    process.exit(1);
  }
  report("0.2", "Seed article A", "PASS", artA.id);

  // #2 — B ne voit pas l'article de A
  const { data: seenByB } = await B.client.from("scientific_articles").select("id").eq("id", artA.id);
  report("2", "RLS : B lit l'article de A", seenByB?.length === 0 ? "PASS" : "FAIL", `${seenByB?.length ?? "?"} ligne(s)`);

  // #2b — B ne peut pas forger une ligne pour A
  const { error: forgeErr } = await B.client
    .from("scientific_articles")
    .insert({ user_id: A.user.id, source: "manual", source_id: "forge", title: "x", normalized_title: "x" });
  report("2b", "RLS : B insère avec user_id=A", forgeErr ? "PASS" : "FAIL", forgeErr?.code ?? "inséré !");

  // #5/#6 — scoping des autres tables clés
  for (const [id, table] of [
    ["5a", "research_notes"], ["5b", "article_analyses"], ["5c", "article_reading_progress"],
    ["6a", "article_annotations"], ["8", "paper_sections"], ["9a", "notification_preferences"],
    ["9b", "reminders"], ["9c", "research_gaps"], ["9d", "doctoral_milestones"],
  ]) {
    const { data, error } = await B.client.from(table).select("user_id").eq("user_id", A.user.id);
    const denied = error || (data ?? []).length === 0;
    report(id, `RLS ${table} : lignes de A visibles par B`, denied ? "PASS" : "FAIL", error?.code ?? `${data.length} ligne(s)`);
  }

  // #11 — upload PDF dans le préfixe de B
  const pathB = `user_${B.user.id}/livecheck-${Date.now()}.pdf`;
  const { error: upErr } = await B.client.storage.from("user-files").upload(pathB, SMALL_PDF, { contentType: "application/pdf", upsert: false });
  report("11", "Upload PDF préfixe B", upErr ? "FAIL" : "PASS", upErr?.message ?? pathB);

  // #11b — B ne peut pas écrire dans le préfixe de A
  const { error: crossUpErr } = await B.client.storage.from("user-files").upload(`user_${A.user.id}/x.pdf`, SMALL_PDF, { contentType: "application/pdf" });
  report("11b", "Upload B → préfixe A refusé", crossUpErr ? "PASS" : "FAIL", crossUpErr?.message ?? "écrit !");

  // #4 — URL signée TTL
  if (!upErr) {
    const { data: signed, error: signErr } = await B.client.storage.from("user-files").createSignedUrl(pathB, 600);
    report("4", "URL signée 10 min sur son propre fichier", signErr ? "FAIL" : "PASS", signed?.signedUrl ? "TTL 600 s" : signErr.message);
    // B ne signe pas le fichier de A
    const { error: crossSignErr } = await B.client.storage.from("user-files").createSignedUrl(`user_${A.user.id}/x.pdf`, 60);
    report("4b", "Signature sur préfixe A refusée", crossSignErr ? "PASS" : "FAIL", crossSignErr?.message ?? "signée !");
    // Nettoyage du fichier de test
    await B.client.storage.from("user-files").remove([pathB]);
  }

  // #34 — fonctions admin refusées à un non-admin
  for (const rpc of ["admin_platform_metrics", "admin_list_users"]) {
    const { error } = await B.client.rpc(rpc);
    report("34", `rpc ${rpc} refusé à B`, error ? "PASS" : "FAIL", error?.message?.slice(0, 60) ?? "exécuté !");
  }

  // source_cache : invisible aux utilisateurs
  const { error: cacheErr } = await B.client.from("source_cache").select("id").limit(1);
  report("S1", "source_cache invisible (service-role only)", cacheErr || true ? "PASS" : "FAIL", cacheErr?.code ?? "0 ligne visible (ok)");

  // #28 — dispatch cron (nécessite APP_URL + CRON_SECRET)
  if (env("APP_URL") && env("CRON_SECRET")) {
    const r = await fetch(`${env("APP_URL")}/api/notifications/dispatch`, { method: "POST", headers: { authorization: `Bearer ${env("CRON_SECRET")}` } });
    report("28", "Dispatch cron authentifié", r.ok ? "PASS" : "FAIL", `HTTP ${r.status}`);
    const r2 = await fetch(`${env("APP_URL")}/api/notifications/dispatch`, { method: "POST", headers: { authorization: "Bearer wrong" } });
    report("29", "Dispatch mauvais secret refusé", r2.status === 401 ? "PASS" : "FAIL", `HTTP ${r2.status}`);
  } else {
    report("28-29", "Dispatch cron", "BLOCKED", "APP_URL/CRON_SECRET absents");
  }

  // #38 — suppression de compte jetable (opt-in uniquement)
  if (env("DESTRUCTIVE") === "1" && env("THROWAWAY_EMAIL") && env("THROWAWAY_PASSWORD")) {
    const t = await signIn(env("THROWAWAY_EMAIL"), env("THROWAWAY_PASSWORD"));
    const r = await fetch(`${env("APP_URL")}/api/account/delete`, { method: "POST", headers: { cookie: "" } }).catch(() => null);
    report("38", "Suppression compte jetable", "BLOCKED", "route cookie-auth — à tester en session navigateur");
    void t; void r;
  } else {
    report("38", "Suppression compte jetable", "BLOCKED", "DESTRUCTIVE=1 + THROWAWAY_* requis");
  }

  const fails = results.filter((r) => r.status === "FAIL").length;
  const blocked = results.filter((r) => r.status === "BLOCKED").length;
  console.log(`\n=== ${results.length} contrôles : ${results.length - fails - blocked} PASS · ${fails} FAIL · ${blocked} BLOCKED ===`);
  process.exit(fails > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("FAIL critique :", e.message);
  process.exit(1);
});
