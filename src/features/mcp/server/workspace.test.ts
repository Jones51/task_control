// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { RpcClient } from "./db";
import { InvalidTokenError, loadWorkspace } from "./workspace";

const TOKEN = `tc_pat_${"A".repeat(43)}`;
const db = (result: { data: unknown; error: { code?: string } | null }) =>
  ({ rpc: vi.fn(async () => result) }) as unknown as RpcClient & { rpc: ReturnType<typeof vi.fn> };

const row = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Write docs",
  details: null,
  priority: 2,
  flag_color: null,
  deadline: "2026-12-24",
  link: null,
  created_at: "2026-12-01T10:00:00.123456+00:00",
  updated_at: "2026-12-01T11:00:00+00:00",
  project: { id: "22222222-2222-4222-8222-222222222222", name: "Docs" },
  status: { id: "33333333-3333-4333-8333-333333333333", name: "Doing", category: "in_progress" },
  assignees: [{ member: { id: "44444444-4444-4444-8444-444444444444", name: "Zed" } }],
};

describe("loadWorkspace", () => {
  it("calls mcp_workspace with the token and maps rows with rowToTask", async () => {
    const client = db({
      data: { member: { id: "m1", name: "Zed", email: "leak@example.com" }, members: [{ id: "m1", name: "Zed" }], tasks: [row], truncated: false },
      error: null,
    });
    const ws = await loadWorkspace(client, TOKEN);
    expect(client.rpc).toHaveBeenCalledWith("mcp_workspace", { p_token: TOKEN });
    expect(ws.member).toEqual({ id: "m1", name: "Zed" });
    expect(ws.tasks[0]).toMatchObject({ title: "Write docs", status: { category: "in_progress" }, assignees: [{ name: "Zed" }] });
    expect(ws.truncated).toBe(false);
  });

  it("throws InvalidTokenError when the function returns null", async () => {
    await expect(loadWorkspace(db({ data: null, error: null }), TOKEN)).rejects.toBeInstanceOf(InvalidTokenError);
  });

  it("rethrows database errors", async () => {
    await expect(loadWorkspace(db({ data: null, error: { code: "57014" } }), TOKEN)).rejects.toMatchObject({ code: "57014" });
  });
});
