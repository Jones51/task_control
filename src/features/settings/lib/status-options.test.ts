import { describe, expect, it } from "vitest";
import { nextStatusPosition, statusCategoryLabel } from "./status-options";

describe("statusCategoryLabel", () => {
  it("maps every category to a readable label", () => {
    expect(statusCategoryLabel("todo")).toBe("To do");
    expect(statusCategoryLabel("in_progress")).toBe("In progress");
    expect(statusCategoryLabel("blocked")).toBe("Blocked");
    expect(statusCategoryLabel("done")).toBe("Done");
  });
});

describe("nextStatusPosition", () => {
  it("starts at 0 when there are no statuses", () => {
    expect(nextStatusPosition(undefined)).toBe(0);
    expect(nextStatusPosition([])).toBe(0);
  });

  it("returns one past the highest position, regardless of order", () => {
    expect(nextStatusPosition([{ position: 2 }, { position: 0 }, { position: 5 }])).toBe(6);
  });
});
