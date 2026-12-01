// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { callerFromAuthInfo, verifyPersonalAccessToken } from "./auth";
import type { RpcClient } from "./db";

const TOKEN = `tc_pat_${"A".repeat(43)}`;
const USER = "aaaaaaaa-0000-4000-8000-000000000001";
const TOKEN_ID = "bbbbbbbb-0000-4000-8000-000000000001";
const MEMBER = { id: "cccccccc-0000-4000-8000-000000000001", name: "Priya Raman" };

function mockDb(result: { data: unknown; error: { code?: string; message?: string } | null }) {
  const rpc = vi.fn(async () => result);
  return { db: { rpc } as unknown as RpcClient, rpc };
}

afterEach(() => vi.restoreAllMocks());

describe("verifyPersonalAccessToken", () => {
  it("rejects missing or malformed tokens without a database call", async () => {
    const { db, rpc } = mockDb({ data: null, error: null });
    for (const value of [undefined, "", "abc", `tc_pat_${"A".repeat(10)}`, `Bearer ${TOKEN}`]) {
      expect(await verifyPersonalAccessToken(db, value)).toBeUndefined();
    }
    expect(rpc).not.toHaveBeenCalled();
  });

  it("sends the raw token to mcp_authenticate (which hashes it)", async () => {
    const { db, rpc } = mockDb({ data: null, error: null });
    await verifyPersonalAccessToken(db, TOKEN);
    expect(rpc).toHaveBeenCalledWith("mcp_authenticate", { p_token: TOKEN });
  });

  it("returns undefined for unknown or revoked tokens", async () => {
    const { db } = mockDb({ data: null, error: null });
    expect(await verifyPersonalAccessToken(db, TOKEN)).toBeUndefined();
  });

  it("returns undefined on database errors and never logs the token", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { db } = mockDb({ data: null, error: { code: "57014", message: "statement timeout" } });
    expect(await verifyPersonalAccessToken(db, TOKEN)).toBeUndefined();
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.stringify(log.mock.calls)).not.toContain(TOKEN);
  });

  it("builds AuthInfo with the caller for a valid token", async () => {
    const { db } = mockDb({ data: { userId: USER, tokenId: TOKEN_ID, member: MEMBER }, error: null });
    const info = await verifyPersonalAccessToken(db, TOKEN);
    expect(info).toMatchObject({ token: TOKEN, clientId: `pat:${TOKEN_ID}`, scopes: ["tasks:read"] });
    expect(info?.expiresAt).toBeUndefined();
    expect(callerFromAuthInfo(info)).toEqual({
      token: TOKEN,
      caller: { userId: USER, tokenId: TOKEN_ID, member: MEMBER },
    });
  });

  it("keeps a null member for accounts not linked to a member", async () => {
    const { db } = mockDb({ data: { userId: USER, tokenId: TOKEN_ID, member: null }, error: null });
    expect(callerFromAuthInfo(await verifyPersonalAccessToken(db, TOKEN))?.caller.member).toBeNull();
  });
});

describe("callerFromAuthInfo", () => {
  it("returns null without auth info or caller", () => {
    expect(callerFromAuthInfo(undefined)).toBeNull();
    expect(callerFromAuthInfo({ token: TOKEN, clientId: "x", scopes: [] })).toBeNull();
  });
});
