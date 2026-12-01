import { NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireUser = vi.fn();
vi.mock("./require-user", () => ({ requireUser: () => requireUser() }));

import { requireEditor } from "./require-editor";

const withRpc = (result: unknown) => ({ user: { id: "u" }, supabase: { rpc: vi.fn().mockResolvedValue(result) } });

describe("requireEditor", () => {
  beforeEach(() => requireUser.mockReset());

  it("passes through the 401 from requireUser", async () => {
    const res = NextResponse.json({}, { status: 401 });
    requireUser.mockResolvedValue(res);
    expect(await requireEditor()).toBe(res);
  });

  it("returns the auth context for editors", async () => {
    const auth = withRpc({ data: true, error: null });
    requireUser.mockResolvedValue(auth);
    expect(await requireEditor()).toBe(auth);
    expect(auth.supabase.rpc).toHaveBeenCalledWith("is_editor");
  });

  it.each([{ data: false, error: null }, { data: null, error: { code: "x" } }])("403 otherwise (%j)", async (r) => {
    requireUser.mockResolvedValue(withRpc(r));
    const res = (await requireEditor()) as NextResponse;
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("forbidden");
  });
});
