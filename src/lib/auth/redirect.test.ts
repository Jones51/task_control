import { describe, expect, it } from "vitest";
import { isAuthPath, isSameOriginRequest, safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it.each([
    ["/", "/"],
    ["/tasks", "/tasks"],
    ["/tasks?view=mine&sort=deadline", "/tasks?view=mine&sort=deadline"],
    ["/tasks/123#comments", "/tasks/123#comments"],
    ["/settings/../tasks", "/tasks"],
  ])("accepts same-origin path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["tasks"],
    ["https://evil.example/phish"],
    ["http:/evil.example"],
    ["//evil.example"],
    ["//evil.example/path"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["/\r\nSet-Cookie:x=1"],
    ["/\tevil"],
    ["javascript:alert(1)"],
    ["/login"],
    ["/login?next=/tasks"],
    ["/auth/callback?code=abc"],
    ["/" + "a".repeat(3000)],
  ])("rejects %j", (input) => {
    expect(safeNextPath(input)).toBe("/");
  });

  it("uses the provided fallback", () => {
    expect(safeNextPath("//evil.example", "/tasks")).toBe("/tasks");
  });

  it("keeps encoded slashes as a path instead of a new origin", () => {
    expect(safeNextPath("/%2F%2Fevil.example")).toBe("/%2F%2Fevil.example");
  });
});

describe("isAuthPath", () => {
  it("matches the sign-in flow only", () => {
    expect(isAuthPath("/login")).toBe(true);
    expect(isAuthPath("/auth/callback")).toBe(true);
    expect(isAuthPath("/auth")).toBe(true);
    expect(isAuthPath("/authors")).toBe(false);
    expect(isAuthPath("/loginhelp")).toBe(false);
    expect(isAuthPath("/")).toBe(false);
  });
});

describe("isSameOriginRequest", () => {
  it("allows a matching or missing origin", () => {
    expect(isSameOriginRequest("http://localhost:3000", "localhost:3000")).toBe(true);
    expect(isSameOriginRequest(null, "localhost:3000")).toBe(true);
  });

  it("rejects other origins", () => {
    expect(isSameOriginRequest("https://evil.example", "localhost:3000")).toBe(false);
    expect(isSameOriginRequest("null", "localhost:3000")).toBe(false);
    expect(isSameOriginRequest("http://localhost:3000", null)).toBe(false);
  });
});

describe("isPublicPath", () => {
  it("allows the privacy page without a session", async () => {
    const { isPublicPath } = await import("./redirect");
    expect(isPublicPath("/privacy")).toBe(true);
    expect(isPublicPath("/privacy-not")).toBe(false);
    expect(isPublicPath("/tasks")).toBe(false);
  });
});
