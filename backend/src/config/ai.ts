import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { LanguageModel } from "ai";
import { env } from "@config/env.js";

export const aiConfig = {
  model: env.openrouterModel,
  maxContextMessages: env.aiMaxContextMessages
};

let openrouter: ReturnType<typeof createOpenRouter> | undefined;

/**
 * Lazily creates the OpenRouter provider client. Lazy so that the rest of
 * the API keeps working (e.g. in tests) without an OPENROUTER_API_KEY set —
 * the error only surfaces once an AI route is actually hit.
 */
export function getOpenRouterProvider() {
  if (!env.openrouterApiKey) {
    throw new Error("OPENROUTER_API_KEY environment variable is required to use AI features");
  }

  if (!openrouter) {
    openrouter = createOpenRouter({ apiKey: env.openrouterApiKey });
  }

  return openrouter;
}

/** Returns the language model instance used for all AI SDK calls. */
export function getAiModel(): LanguageModel {
  return getOpenRouterProvider()(aiConfig.model);
}
