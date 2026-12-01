import { describe, expect, it } from "vitest";
import { daysUntil, deadlineBadge, formatDate, parseISODate, toISODate } from "./dates";

const NOW = new Date(2026, 11, 1, 15, 30); // Dec 1, 2026, mid-afternoon

describe("parseISODate", () => {
  it("parses a calendar date as local midnight", () => {
    const d = parseISODate("2026-03-05");
    expect(d?.getFullYear()).toBe(2026);
    expect(d?.getMonth()).toBe(2);
    expect(d?.getDate()).toBe(5);
    expect(d?.getHours()).toBe(0);
  });

  it("rejects malformed and impossible dates", () => {
    expect(parseISODate("05/03/2026")).toBeNull();
    expect(parseISODate("2026-02-31")).toBeNull();
    expect(parseISODate("")).toBeNull();
    expect(parseISODate(null)).toBeNull();
  });

  it("round-trips with toISODate", () => {
    expect(toISODate(parseISODate("2026-12-31")!)).toBe("2026-12-31");
  });
});

describe("daysUntil", () => {
  it("ignores the time of day", () => {
    expect(daysUntil("2026-12-01", NOW)).toBe(0);
    expect(daysUntil("2026-12-02", NOW)).toBe(1);
    expect(daysUntil("2026-11-28", NOW)).toBe(-3);
  });

  it("returns null without a deadline", () => {
    expect(daysUntil(null, NOW)).toBeNull();
  });
});

describe("deadlineBadge", () => {
  it.each([
    ["2026-11-20", "overdue", "11d overdue"],
    ["2026-11-30", "overdue", "Yesterday"],
    ["2026-12-01", "today", "Today"],
    ["2026-12-02", "tomorrow", "Tomorrow"],
    ["2026-12-06", "soon", "In 5d"],
  ])("labels %s as %s", (deadline, kind, label) => {
    expect(deadlineBadge(deadline, { now: NOW })).toEqual({ kind, label });
  });

  it("returns null for distant deadlines and completed tasks", () => {
    expect(deadlineBadge("2026-12-20", { now: NOW })).toBeNull();
    expect(deadlineBadge("2026-11-20", { now: NOW, done: true })).toBeNull();
  });
});

describe("formatDate", () => {
  it("formats dates and handles missing values", () => {
    expect(formatDate("2026-03-05")).toBe("Mar 5, 2026");
    expect(formatDate(null)).toBe("—");
  });
});
