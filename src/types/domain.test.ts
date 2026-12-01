import { describe, expect, it } from "vitest";
import { linkSchema, taskInputSchema } from "./domain";

describe("linkSchema", () => {
  it("accepts http and https links", () => {
    expect(linkSchema.safeParse("https://example.com/doc").success).toBe(true);
    expect(linkSchema.safeParse("http://example.com").success).toBe(true);
  });

  it("rejects other schemes", () => {
    expect(linkSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(linkSchema.safeParse("ftp://example.com/file").success).toBe(false);
  });
});

describe("taskInputSchema", () => {
  it("fills defaults for optional fields", () => {
    const parsed = taskInputSchema.parse({ title: "  Write release notes  " });
    expect(parsed).toMatchObject({ title: "Write release notes", assigneeIds: [], deadline: null, link: null });
  });
});
