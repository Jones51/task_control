import { describe, expect, it } from "vitest";
import { taskInputSchema } from "@/types/domain";
import { InvalidInputError, NotFoundError, isUuid, mapError, parseBody, parseId, parseInput } from "./http";
import { memberInputSchema, projectInputSchema, statusInputSchema } from "./schemas";

describe("mapError", () => {
  it("maps Postgres codes", () => {
    expect(mapError({ code: "23505" })).toMatchObject({ code: "invalid_input", status: 400, message: expect.stringContaining("already exists") });
    expect(mapError({ code: "23503" }, "delete")).toMatchObject({ status: 400, message: expect.stringContaining("in use") });
    expect(mapError({ code: "23503" }, "write")).toMatchObject({ status: 400, message: expect.stringContaining("does not exist") });
    expect(mapError({ code: "23514" })).toMatchObject({ code: "invalid_input", status: 400 });
    expect(mapError({ code: "P0002" })).toMatchObject({ code: "not_found", status: 404 });
    expect(mapError({ code: "42501" })).toMatchObject({ code: "forbidden", status: 403 });
  });

  it("maps NotFoundError and InvalidInputError", () => {
    expect(mapError(new NotFoundError("Task"))).toMatchObject({ code: "not_found", status: 404 });
    const mapped = mapError(new InvalidInputError("bad", [1]));
    expect(mapped).toMatchObject({ status: 400, details: [1] });
  });

  it("hides unexpected errors behind a generic 500", () => {
    const mapped = mapError({ code: "XX000", message: "secret internals" });
    expect(mapped).toMatchObject({ code: "internal", status: 500, log: true });
    expect(mapped.message).not.toContain("secret");
  });
});

describe("input parsing", () => {
  it("parseId accepts uuids and 404s otherwise", () => {
    expect(isUuid("11111111-1111-4111-8111-111111111111")).toBe(true);
    expect(() => parseId("nope")).toThrow(NotFoundError);
  });

  it("parseBody rejects invalid JSON", async () => {
    const req = new Request("http://x", { method: "POST", body: "{oops" });
    await expect(parseBody(req, taskInputSchema)).rejects.toBeInstanceOf(InvalidInputError);
  });

  it("parseInput exposes Zod issues and applies defaults", () => {
    expect(parseInput(taskInputSchema, { title: "A" })).toMatchObject({ assigneeIds: [], deadline: null });
    try {
      parseInput(taskInputSchema, { title: "" });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(InvalidInputError);
      expect(Array.isArray((e as InvalidInputError).details)).toBe(true);
    }
  });

  it("lookup schemas validate and normalize", () => {
    expect(memberInputSchema.parse({ name: " Ana ", email: " Ana@Example.COM " })).toEqual({ name: "Ana", email: "ana@example.com" });
    expect(memberInputSchema.safeParse({ name: "Ana", email: "bad" }).success).toBe(false);
    expect(projectInputSchema.safeParse({ name: "" }).success).toBe(false);
    expect(statusInputSchema.parse({ name: "Done", category: "done", position: 3 })).toEqual({ name: "Done", category: "done", position: 3 });
    expect(statusInputSchema.safeParse({ name: "X", category: "nope", position: 1 }).success).toBe(false);
  });
});
