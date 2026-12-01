import { describe, expect, it } from "vitest";
import { apiErrorSchema } from "@/types/domain";
import { apiError, apiErrorBody } from "./api-error";

describe("apiError", () => {
  it("returns the ApiError shape with the default status for the code", async () => {
    const response = apiError("unauthorized", "You must be signed in.");
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body).toEqual({ error: { code: "unauthorized", message: "You must be signed in." } });
    expect(apiErrorSchema.safeParse(body).success).toBe(true);
  });

  it.each([
    ["forbidden", 403],
    ["not_found", 404],
    ["invalid_input", 400],
    ["rate_limited", 429],
    ["internal", 500],
  ] as const)("maps %s to %i", (code, status) => {
    expect(apiError(code, "x").status).toBe(status);
  });

  it("accepts an explicit status and details", async () => {
    const response = apiError("invalid_input", "Bad title", 422, { field: "title" });
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({
      error: { code: "invalid_input", message: "Bad title", details: { field: "title" } },
    });
  });

  it("omits details when not given", () => {
    expect(apiErrorBody("internal", "Oops")).toEqual({ error: { code: "internal", message: "Oops" } });
  });
});
