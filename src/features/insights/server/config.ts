/** Server-only configuration for insights, read from environment variables. */

export type ProviderName = "rules" | "gemini" | "anthropic";

export interface InsightsConfig {
  provider: ProviderName;
  dailyLimit: number;
  timeoutMs: number;
  gemini: { apiKey: string | null; model: string };
  anthropic: { apiKey: string | null; model: string };
}

export const DEFAULT_DAILY_LIMIT = 20;
export const DEFAULT_TIMEOUT_MS = 20_000;
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export const DEFAULT_ANTHROPIC_MODEL = "claude-haiku-5-5";

const PROVIDERS: readonly ProviderName[] = ["rules", "gemini", "anthropic"];

const blankToNull = (value: string | undefined) => (value && value.trim() ? value.trim() : null);

export function readInsightsConfig(env: Record<string, string | undefined> = process.env): InsightsConfig {
  const requested = (env.INSIGHTS_PROVIDER ?? "rules").trim().toLowerCase();
  let provider: ProviderName = "rules";
  if ((PROVIDERS as readonly string[]).includes(requested)) {
    provider = requested as ProviderName;
  } else if (requested) {
    console.warn(`[insights] unknown INSIGHTS_PROVIDER "${requested}", using rules`);
  }

  const limit = Number.parseInt(env.INSIGHTS_DAILY_LIMIT ?? "", 10);

  return {
    provider,
    dailyLimit: Number.isFinite(limit) && limit >= 1 ? limit : DEFAULT_DAILY_LIMIT,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    gemini: {
      apiKey: blankToNull(env.GEMINI_API_KEY),
      model: blankToNull(env.GEMINI_MODEL) ?? DEFAULT_GEMINI_MODEL,
    },
    anthropic: {
      apiKey: blankToNull(env.ANTHROPIC_API_KEY),
      model: blankToNull(env.ANTHROPIC_MODEL) ?? DEFAULT_ANTHROPIC_MODEL,
    },
  };
}
