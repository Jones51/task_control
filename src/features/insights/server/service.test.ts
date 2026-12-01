// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { insightsResultSchema, type Insight } from "@/types/domain";
import { readInsightsConfig, type InsightsConfig } from "./config";
import { buildRuleInsights } from "./providers/rules";
import type { InsightProvider } from "./providers/types";
import { createLlmProvider, FALLBACK_SOURCE, generateInsights, RateLimitedError } from "./service";
import { MEMBER, overloadedMemberTasks, TODAY } from "./test-fixtures";

const ctx = { member: MEMBER, tasks: overloadedMemberTasks(), today: TODAY };
const ruleInsights = buildRuleInsights(ctx);
const llmInsights: Insight[] = [
  { type: "danger", title: "Four tasks overdue", body: '"Add offline mode to task list" is 12 days late.' },
  { type: "success", title: "Biometric login shipped", body: "Nice work." },
];

function config(overrides: Partial<InsightsConfig> = {}): InsightsConfig {
  return { ...readInsightsConfig({}), provider: "anthropic", ...overrides };
}

function fakeProvider(name: string, impl: InsightProvider["generate"]): InsightProvider {
  return { name, generate: vi.fn(impl) };
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("generateInsights", () => {
  it("uses rules by default without consuming quota", async () => {
    const consumeQuota = vi.fn(async () => true);
    const result = await generateInsights(ctx, { config: readInsightsConfig({}), consumeQuota });
    expect(result).toEqual({ insights: ruleInsights, source: "rules" });
    expect(insightsResultSchema.safeParse(result).success).toBe(true);
    expect(consumeQuota).not.toHaveBeenCalled();
  });

  it("viewers (canUseLlm=false) always get rules and never consume quota", async () => {
    const consumeQuota = vi.fn(async () => true);
    const llm = fakeProvider("anthropic", async () => llmInsights);
    const result = await generateInsights(ctx, { config: config({}), consumeQuota, llmProvider: llm, canUseLlm: false });
    expect(result).toEqual({ insights: ruleInsights, source: "rules" });
    expect(consumeQuota).not.toHaveBeenCalled();
    expect(llm.generate).not.toHaveBeenCalled();
  });

  it("returns the LLM result and consumes one unit of quota", async () => {
    const consumeQuota = vi.fn(async () => true);
    const llm = fakeProvider("anthropic", async () => llmInsights);
    const result = await generateInsights(ctx, { config: config({ dailyLimit: 7 }), consumeQuota, llmProvider: llm });
    expect(result).toEqual({ insights: llmInsights, source: "anthropic" });
    expect(consumeQuota).toHaveBeenCalledWith(7);
    expect(llm.generate).toHaveBeenCalledWith(ctx);
  });

  it("falls back to rules, free, when the API key is missing", async () => {
    const consumeQuota = vi.fn(async () => true);
    const result = await generateInsights(ctx, { config: config(), consumeQuota, llmProvider: null });
    expect(result).toEqual({ insights: ruleInsights, source: FALLBACK_SOURCE });
    expect(consumeQuota).not.toHaveBeenCalled();
  });

  it("throws RateLimitedError when over quota and never calls the LLM", async () => {
    const llm = fakeProvider("gemini", async () => llmInsights);
    await expect(
      generateInsights(ctx, { config: config({ provider: "gemini" }), consumeQuota: async () => false, llmProvider: llm }),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(llm.generate).not.toHaveBeenCalled();
  });

  it("propagates quota check failures (database errors)", async () => {
    const llm = fakeProvider("gemini", async () => llmInsights);
    const boom = { code: "XX000", message: "db down" };
    await expect(
      generateInsights(ctx, {
        config: config({ provider: "gemini" }),
        consumeQuota: async () => Promise.reject(boom),
        llmProvider: llm,
      }),
    ).rejects.toBe(boom);
  });

  it.each([
    ["an API error", () => Promise.reject(new Error("500 Internal"))],
    ["a 429 from the provider", () => Promise.reject(Object.assign(new Error("rate limited"), { status: 429 }))],
    ["invalid output", async () => [{ type: "critical", title: "", body: "" }] as unknown as Insight[]],
    ["an empty list", async () => []],
    ["too many insights", async () => Array.from({ length: 7 }, () => llmInsights[0])],
  ])("falls back to rules on %s", async (_label, impl) => {
    const llm = fakeProvider("anthropic", impl);
    const result = await generateInsights(ctx, { config: config(), consumeQuota: async () => true, llmProvider: llm });
    expect(result).toEqual({ insights: ruleInsights, source: FALLBACK_SOURCE });
    expect(console.warn).toHaveBeenCalled();
  });

  it("falls back to rules when the provider times out", async () => {
    vi.useFakeTimers();
    const llm = fakeProvider("gemini", () => new Promise<Insight[]>(() => {}));
    const pending = generateInsights(ctx, {
      config: config({ provider: "gemini", timeoutMs: 1000 }),
      consumeQuota: async () => true,
      llmProvider: llm,
    });
    await vi.advanceTimersByTimeAsync(1000);
    await expect(pending).resolves.toEqual({ insights: ruleInsights, source: FALLBACK_SOURCE });
  });

  it("re-validates and orders LLM output", async () => {
    const llm = fakeProvider("gemini", async () => [...llmInsights].reverse());
    const result = await generateInsights(ctx, {
      config: config({ provider: "gemini" }),
      consumeQuota: async () => true,
      llmProvider: llm,
    });
    expect(result.insights.map((i) => i.type)).toEqual(["danger", "success"]);
  });
});

describe("readInsightsConfig", () => {
  it("defaults to rules, 20 per day and the documented models", () => {
    const c = readInsightsConfig({});
    expect(c).toMatchObject({
      provider: "rules",
      dailyLimit: 20,
      timeoutMs: 20_000,
      gemini: { apiKey: null, model: "gemini-2.5-flash" },
      anthropic: { apiKey: null, model: "claude-haiku-5-5" },
    });
  });

  it("reads provider, limit, keys and models", () => {
    const c = readInsightsConfig({
      INSIGHTS_PROVIDER: " Gemini ",
      INSIGHTS_DAILY_LIMIT: "5",
      GEMINI_API_KEY: "g-key",
      GEMINI_MODEL: "gemini-x",
      ANTHROPIC_API_KEY: "a-key",
    });
    expect(c).toMatchObject({ provider: "gemini", dailyLimit: 5, gemini: { apiKey: "g-key", model: "gemini-x" } });
    expect(c.anthropic.apiKey).toBe("a-key");
  });

  it("ignores unknown providers, invalid limits and blank keys", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const c = readInsightsConfig({ INSIGHTS_PROVIDER: "openai", INSIGHTS_DAILY_LIMIT: "-3", GEMINI_API_KEY: "  " });
    expect(c.provider).toBe("rules");
    expect(c.dailyLimit).toBe(20);
    expect(c.gemini.apiKey).toBeNull();
  });
});

describe("createLlmProvider", () => {
  it("returns null without a key and for rules", () => {
    expect(createLlmProvider(config({ provider: "gemini" }))).toBeNull();
    expect(createLlmProvider(config({ provider: "anthropic" }))).toBeNull();
    expect(createLlmProvider(config({ provider: "rules" }))).toBeNull();
  });

  it("builds the named provider when its key is set (no network call)", () => {
    const base = config();
    expect(createLlmProvider({ ...base, provider: "gemini", gemini: { ...base.gemini, apiKey: "k" } })?.name).toBe("gemini");
    expect(createLlmProvider({ ...base, provider: "anthropic", anthropic: { ...base.anthropic, apiKey: "k" } })?.name).toBe(
      "anthropic",
    );
  });
});
