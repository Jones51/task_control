// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { MEMBER, TODAY, task } from "@/features/insights/server/test-fixtures";
import type { RpcClient } from "./db";
import { createTaskControlMcpHandler } from "./handler";
import { InvalidTokenError } from "./workspace";

const TOKEN = `tc_pat_${"A".repeat(43)}`;
const TASK = task({ title: "Fix login crash", due: -2 });

/** Fake RPC layer: `valid` decides whether the token is accepted. */
function fakeDb(state: { valid: boolean }) {
  const rpc = vi.fn(async (fn: string, args: { p_token: string }) => {
    if (!state.valid || args.p_token !== TOKEN) return { data: null, error: null };
    if (fn === "mcp_authenticate") {
      return { data: { userId: "u1", tokenId: "t1", member: MEMBER }, error: null };
    }
    return { data: { member: MEMBER, members: [MEMBER], tasks: [], truncated: false }, error: null };
  });
  return { db: { rpc } as unknown as RpcClient, rpc };
}

function handlerFor(state: { valid: boolean }) {
  const { db, rpc } = fakeDb(state);
  const handler = createTaskControlMcpHandler(() => db, {
    today: () => TODAY,
    loadWorkspace: async (client, token) => {
      const { data } = await client.rpc("mcp_workspace", { p_token: token });
      if (!data) throw new InvalidTokenError();
      return { member: MEMBER, members: [MEMBER], tasks: [TASK], truncated: false };
    },
  });
  return { handler, rpc };
}

function post(body: unknown, token?: string) {
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "Mcp-Protocol-Version": "2025-06-18",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

/** Reads a JSON-RPC message from a JSON or single-event SSE response. */
async function message(response: Response) {
  const text = await response.text();
  const json = text.startsWith("{") ? text : text.split("\n").find((l) => l.startsWith("data: "))!.slice(6);
  return JSON.parse(json);
}

const callTool = (name: string, args: unknown) => ({
  jsonrpc: "2.0",
  id: 2,
  method: "tools/call",
  params: { name, arguments: args },
});

describe("/api/mcp handler", () => {
  it("answers 401 with a Bearer challenge when the token is missing or invalid", async () => {
    const { handler, rpc } = handlerFor({ valid: true });
    const missing = await handler(post({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(missing.status).toBe(401);
    expect(missing.headers.get("www-authenticate")).toMatch(/^Bearer /);

    const malformed = await handler(post({ jsonrpc: "2.0", id: 1, method: "tools/list" }, "not-a-token"));
    expect(malformed.status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();

    const unknown = await handler(post({ jsonrpc: "2.0", id: 1, method: "tools/list" }, `tc_pat_${"B".repeat(43)}`));
    expect(unknown.status).toBe(401);
  });

  it("lists the read-only tools for a valid token", async () => {
    const { handler } = handlerFor({ valid: true });
    const response = await handler(post({ jsonrpc: "2.0", id: 1, method: "tools/list" }, TOKEN));
    expect(response.status).toBe(200);
    const { result } = await message(response);
    const names = result.tools.map((t: { name: string }) => t.name);
    expect(names).toContain("my_overdue_tasks");
    for (const tool of result.tools) expect(tool.annotations.readOnlyHint).toBe(true);
  });

  it("runs a tool and returns compact JSON", async () => {
    const { handler } = handlerFor({ valid: true });
    const { result } = await message(await handler(post(callTool("my_overdue_tasks", {}), TOKEN)));
    expect(result.isError).toBeFalsy();
    const payload = JSON.parse(result.content[0].text);
    expect(payload).toMatchObject({ today: TODAY, member: MEMBER.name, total: 1 });
    expect(payload.tasks[0]).toMatchObject({ title: "Fix login crash", overdue: true });
  });

  it("rejects invalid tool input with an error result", async () => {
    const { handler } = handlerFor({ valid: true });
    const { result } = await message(await handler(post(callTool("list_tasks", { limit: 1000 }), TOKEN)));
    expect(result.isError).toBe(true);
  });

  it("rejects a token revoked between requests at the auth gate", async () => {
    const state = { valid: true };
    const { handler } = handlerFor(state);
    const first = await message(await handler(post(callTool("team_workload", {}), TOKEN)));
    expect(first.result.isError).toBeFalsy();
    state.valid = false;
    const second = await handler(post(callTool("team_workload", {}), TOKEN));
    expect(second.status).toBe(401);
  });

  it("re-verifies the token inside tools (revoked mid-request)", async () => {
    const { db } = fakeDb({ valid: true });
    const handler = createTaskControlMcpHandler(() => db, {
      today: () => TODAY,
      loadWorkspace: async () => {
        throw new InvalidTokenError();
      },
    });
    const { result } = await message(await handler(post(callTool("list_tasks", {}), TOKEN)));
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toMatch(/no longer valid/);
  });
});
