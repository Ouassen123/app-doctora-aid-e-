#!/usr/bin/env node
// Vérifie la présence des variables d'environnement — jamais leurs valeurs.
// Usage : node scripts/check-env.mjs [fichier.env]

import { readFileSync, existsSync } from "fs";

const file = process.argv[2] ?? ".env.local";
const REQUIRED = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
const RECOMMENDED = ["CRON_SECRET", "NEXT_PUBLIC_SITE_URL"];
const OPTIONAL = ["SEMANTIC_SCHOLAR_API_KEY", "CONTACT_EMAIL"];

const fromFile = new Set();
if (existsSync(file)) {
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=/);
    if (m) fromFile.add(m[1]);
  }
} else {
  console.log(`(fichier ${file} absent — vérification de l'environnement process)`);
}

const present = (n) => fromFile.has(n) || !!process.env[n];
let fail = 0;

for (const n of REQUIRED) {
  const ok = present(n);
  if (!ok) fail++;
  console.log(`${ok ? "OK     " : "MISSING"} ${n}`);
}
for (const n of RECOMMENDED) console.log(`${present(n) ? "OK     " : "WARN   "} ${n}`);
for (const n of OPTIONAL) console.log(`${present(n) ? "OK     " : "SKIP   "} ${n} (optionnel)`);

console.log(fail ? `\n${fail} variable(s) requise(s) manquante(s)` : "\nConfiguration minimale complète");
process.exit(fail ? 1 : 0);
