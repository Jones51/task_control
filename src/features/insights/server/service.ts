import type { InsightsResult } from "@/types/domain";
import type { InsightsConfig } from "./config";
import { createAnthropicProvider } from "./providers/anthropic";
import { createGeminiProvider } from "./providers/gemini";
import { validateInsights } from "./providers/prompt";
import { rulesProvider } from "./providers/rules";
import type { InsightContext, InsightProvider } from "./providers/types";

/** Thrown when the user has used up today's LLM generations. */
export class RateLimitedError extends Error {
  constructor() {
    super("Daily insight limit reached. Try again tomorrow.");
    this.name = "RateLimitedError";
  }
}

export class ProviderTimeoutError extends Error {
  constructor(ms: number) {
    super(`Insight provider timed out after ${ms} ms.`);
    this.name = "ProviderTimeoutError";
  }
}

export const FALLBACK_SOURCE = "rules (fallback)";

/** Builds the configured LLM provider, or null when its key is missing. */
export function createLlmProvider(config: InsightsConfig): InsightProvider | null {
  const { timeoutMs } = config;
  switch (config.provider) {
    case "gemini":
      return config.gemini.apiKey
        ? createGeminiProvider({ apiKey: config.gemini.apiKey, model: config.gemini.model, timeoutMs })
        : null;
    case "anthropic":
      return config.anthropic.apiKey
        ? createAnthropicProvider({ apiKey: config.anthropic.apiKey, model: config.anthropic.model, timeoutMs })
        : null;
    default:
      return null;
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ProviderTimeoutError(ms)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export interface GenerateDeps {
  config: InsightsConfig;
  /** Atomically consumes one LLM generation; resolves false when over the daily limit. */
  consumeQuota: (limit: number) => Promise<boolean>;
  /** Only editors may use LLM providers; everyone else always gets rules. Default true. */
  canUseLlm?: boolean;
  /** Override for tests. `null` = key missing. Defaults to `createLlmProvider(config)`. */
  llmProvider?: InsightProvider | null;
  /** Rules provider override for tests. */
  rules?: InsightProvider;
}

async function runRules(rules: InsightProvider, ctx: InsightContext, source: string): Promise<InsightsResult> {
  return { insights: await rules.generate(ctx), source };
}

/**
 * Generates insights with the configured provider.
 *
 * - `rules` (default): deterministic, free, no quota.
 * - LLM provider: consumes one unit of the daily quota (throws
 *   `RateLimitedError` when exhausted). A missing key, an API error (429
 *   included), a timeout or invalid output falls back to rules, and `source`
 *   says so.
 */
export async function generateInsights(ctx: InsightContext, deps: GenerateDeps): Promise<InsightsResult> {
  const { config, consumeQuota } = deps;
  const rules = deps.rules ?? rulesProvider;

  if (config.provider === "rules" || deps.canUseLlm === false) return runRules(rules, ctx, rules.name);

  const llm = deps.llmProvider === undefined ? createLlmProvider(config) : deps.llmProvider;
  if (!llm) {
    console.warn(`[insights] ${config.provider} selected but its API key is missing; using rules`);
    return runRules(rules, ctx, FALLBACK_SOURCE);
  }

  if (!(await consumeQuota(config.dailyLimit))) throw new RateLimitedError();

  try {
    const insights = validateInsights({ insights: await withTimeout(llm.generate(ctx), config.timeoutMs) });
    return { insights, source: llm.name };
  } catch (error) {
    const status = (error as { status?: unknown } | null)?.status;
    console.warn(
      `[insights] ${llm.name} failed, falling back to rules:`,
      error instanceof Error ? `${error.name}: ${error.message}` : error,
      typeof status === "number" ? `(status ${status})` : "",
    );
    return runRules(rules, ctx, FALLBACK_SOURCE);
  }
}
