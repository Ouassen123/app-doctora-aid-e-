import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("server/env.ts", () => {
  it("lit les variables NEXT_PUBLIC_* par accès littéral (inlining client Next.js)", () => {
    const src = readFileSync("server/env.ts", "utf8");

    expect(src).not.toMatch(/process\.env\[/);
    expect(src).toContain("process.env.NEXT_PUBLIC_SUPABASE_URL");
    expect(src).toContain("process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY");
  });
});
