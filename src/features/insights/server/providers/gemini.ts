import { GoogleGenAI } from "@google/genai";
import { buildUserPrompt, InvalidOutputError, llmOutputJsonSchema, SYSTEM_PROMPT, validateInsights } from "./prompt";
import type { InsightProvider } from "./types";

export interface GeminiProviderOptions {
  apiKey: string;
  model: string;
  timeoutMs: number;
}

/**
 * Google Gemini (AI Studio free tier) with JSON output constrained by a
 * response schema. Retries are disabled: a 429 on the free tier should fall
 * back to the rules provider immediately instead of waiting.
 */
export function createGeminiProvider({ apiKey, model, timeoutMs }: GeminiProviderOptions): InsightProvider {
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs, retryOptions: { attempts: 1 } } });

  return {
    name: "gemini",
    async generate(ctx) {
      const response = await ai.models.generateContent({
        model,
        contents: buildUserPrompt(ctx),
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseJsonSchema: llmOutputJsonSchema,
          maxOutputTokens: 8000,
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });
      const text = response.text;
      if (!text) throw new InvalidOutputError("Model returned no text.");
      return validateInsights(text);
    },
  };
}
