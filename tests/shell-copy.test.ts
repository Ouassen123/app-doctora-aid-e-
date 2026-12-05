import { describe, expect, it } from "vitest";

import { buildShellCopy, loadMessages } from "@/server/i18n";

describe("buildShellCopy", () => {
  it("conserve les mots-clés par défaut quand l'override les laisse undefined (profil sans mots-clés)", () => {
    const messages = loadMessages();
    const shell = buildShellCopy(messages, { name: "Pilote", keywords: undefined });

    expect(Array.isArray(shell.profile.keywords)).toBe(true);
    expect(shell.profile.keywords.length).toBeGreaterThan(0);
    expect(shell.profile.name).toBe("Pilote");
  });

  it("applique les mots-clés fournis", () => {
    const shell = buildShellCopy(loadMessages(), { keywords: ["rag"] });

    expect(shell.profile.keywords).toEqual(["rag"]);
  });
});
