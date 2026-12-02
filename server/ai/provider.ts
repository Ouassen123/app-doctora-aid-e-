import { createHash } from "crypto";

// Abstraction fournisseur IA (AD-11, FR-37/38). Aucun LLM n'est branché en V1 :
// NullAIProvider est l'implémentation par défaut — le module fonctionne en
// manuel sans provider configuré. Jamais de génération de références/DOI/
// résultats : les suggestions restent bornées à la structure/style (FR-38).

export type SuggestionKind = "structure" | "summary" | "comparison" | "style";

export type AISuggestion = {
  kind: SuggestionKind;
  text: string;
  provider: string;
  promptHash: string;
};

export interface AIProvider {
  readonly name: string;
  readonly configured: boolean;
  suggest(input: { kind: SuggestionKind; context: string; prompt: string }): Promise<AISuggestion>;
}

export class AIProviderError extends Error {
  constructor(public readonly code: "not_configured") {
    super(code);
    this.name = "AIProviderError";
  }
}

export function hashPrompt(prompt: string): string {
  return createHash("sha256").update(prompt).digest("hex").slice(0, 16);
}

export class NullAIProvider implements AIProvider {
  readonly name = "null";
  readonly configured = false;

  async suggest(_input: { kind: SuggestionKind; context: string; prompt: string }): Promise<AISuggestion> {
    throw new AIProviderError("not_configured");
  }
}

export function getAIProvider(): AIProvider {
  return new NullAIProvider();
}
