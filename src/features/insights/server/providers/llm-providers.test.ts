// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MEMBER, overloadedMemberTasks, TODAY } from "../test-fixtures";
import { InvalidOutputError, SYSTEM_PROMPT } from "./prompt";

/** The SDKs are mocked: these tests never reach the network. */

const anthropicCtor = vi.fn();
const anthropicParse = vi.fn();
vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { parse: anthropicParse };
    constructor(options: unknown) {
      anthropicCtor(options);
    }
  },
}));

const geminiCtor = vi.fn();
const geminiGenerate = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: geminiGenerate };
    constructor(options: unknown) {
      geminiCtor(options);
    }
  },
}));

const { createAnthropicProvider } = await import("./anthropic");
const { createGeminiProvider } = await import("./gemini");

const ctx = { member: MEMBER, tasks: overloadedMemberTasks(), today: TODAY };
const output = { insights: [{ type: "danger", title: "4 overdue tasks", body: "Act now." }] };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("anthropic provider", () => {
  const provider = () => createAnthropicProvider({ apiKey: "test-key", model: "claude-haiku-5-5", timeoutMs: 20_000 });

  it("calls messages.parse with structured output, low effort and no sampling or prefill", async () => {
    anthropicParse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: output });
    await expect(provider().generate(ctx)).resolves.toEqual(output.insights);

    expect(anthropicCtor).toHaveBeenCalledWith({ apiKey: "test-key", timeout: 20_000, maxRetries: 0 });
    const params = anthropicParse.mock.calls[0][0];
    expect(params.model).toBe("claude-haiku-5-5");
    expect(params.system).toBe(SYSTEM_PROMPT);
    expect(params.output_config.effort).toBe("low");
    expect(params.output_config.format.type).toBe("json_schema");
    expect(params).not.toHaveProperty("temperature");
    expect(params.messages).toHaveLength(1);
    expect(params.messages[0].role).toBe("user");
    expect(params.messages[0].content).toContain("<task_data>");
  });

  it("rejects refusals, truncation and invalid parsed output", async () => {
    anthropicParse.mockResolvedValueOnce({ stop_reason: "refusal", parsed_output: null });
    await expect(provider().generate(ctx)).rejects.toBeInstanceOf(InvalidOutputError);
    anthropicParse.mockResolvedValueOnce({ stop_reason: "max_tokens", parsed_output: null });
    await expect(provider().generate(ctx)).rejects.toBeInstanceOf(InvalidOutputError);
    anthropicParse.mockResolvedValueOnce({ stop_reason: "end_turn", parsed_output: { insights: [] } });
    await expect(provider().generate(ctx)).rejects.toBeInstanceOf(InvalidOutputError);
  });
});

describe("gemini provider", () => {
  const provider = () => createGeminiProvider({ apiKey: "test-key", model: "gemini-2.5-flash", timeoutMs: 20_000 });

  it("requests JSON with a response schema and validates the text", async () => {
    geminiGenerate.mockResolvedValue({ text: JSON.stringify(output) });
    await expect(provider().generate(ctx)).resolves.toEqual(output.insights);

    expect(geminiCtor).toHaveBeenCalledWith({
      apiKey: "test-key",
      httpOptions: { timeout: 20_000, retryOptions: { attempts: 1 } },
    });
    const params = geminiGenerate.mock.calls[0][0];
    expect(params.model).toBe("gemini-2.5-flash");
    expect(params.config.systemInstruction).toBe(SYSTEM_PROMPT);
    expect(params.config.responseMimeType).toBe("application/json");
    expect(params.config.responseJsonSchema.required).toEqual(["insights"]);
    expect(params.contents).toContain("<task_data>");
  });

  it("rejects empty or malformed text", async () => {
    geminiGenerate.mockResolvedValueOnce({ text: undefined });
    await expect(provider().generate(ctx)).rejects.toBeInstanceOf(InvalidOutputError);
    geminiGenerate.mockResolvedValueOnce({ text: "Here you go: {" });
    await expect(provider().generate(ctx)).rejects.toBeInstanceOf(InvalidOutputError);
  });
});
