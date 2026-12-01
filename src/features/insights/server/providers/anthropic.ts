import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { buildUserPrompt, InvalidOutputError, llmOutputSchema, SYSTEM_PROMPT, validateInsights } from "./prompt";
import type { InsightProvider } from "./types";

export interface AnthropicProviderOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

/**
 * Claude via the official SDK, with structured outputs (`output_config.format`)
 * so the reply is schema-constrained JSON. Low effort keeps it fast and cheap.
 * No retries: on 429 or any error the service falls back to the rules provider.
 */
export function createAnthropicProvider({ apiKey, model, timeoutMs }: AnthropicProviderOptions): InsightProvider {
  const client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 0 });

  return {
    name: "anthropic",
    async generate(ctx) {
      const message = await client.messages.parse({
        model,
        max_tokens: 8000,
        output_config: { effort: "low", format: zodOutputFormat(llmOutputSchema) },
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: buildUserPrompt(ctx) }],
      });
      if (message.stop_reason === "refusal") throw new InvalidOutputError("Model declined the request.");
      if (message.stop_reason === "max_tokens") throw new InvalidOutputError("Model output was truncated.");
      return validateInsights(message.parsed_output);
    },
  };
}
