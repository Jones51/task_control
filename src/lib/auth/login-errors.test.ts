import { describe, expect, it } from "vitest";
import { LOGIN_ERROR_MESSAGES, loginErrorMessage } from "./login-errors";

describe("loginErrorMessage", () => {
  it("returns null without a code", () => {
    expect(loginErrorMessage(null)).toBeNull();
    expect(loginErrorMessage("")).toBeNull();
  });

  it("maps known codes", () => {
    expect(loginErrorMessage("exchange_failed")).toBe(LOGIN_ERROR_MESSAGES.exchange_failed);
  });

  it("never echoes unknown input", () => {
    expect(loginErrorMessage("<script>alert(1)</script>")).not.toContain("script");
    expect(loginErrorMessage("toString")).not.toContain("function");
  });
});
