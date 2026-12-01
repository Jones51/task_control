import { describe, expect, it } from "vitest";
import { claudeCodeCommand, relativeTime } from "./format";

describe("claudeCodeCommand", () => {
  it("builds the claude mcp add command for the current origin", () => {
    expect(claudeCodeCommand("https://tasks.example", "tc_pat_x")).toBe(
      'claude mcp add --transport http task-control https://tasks.example/api/mcp --header "Authorization: Bearer tc_pat_x"',
    );
  });
});

describe("relativeTime", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("formats recent and old timestamps", () => {
    expect(relativeTime(null, now)).toBe("Never");
    expect(relativeTime("2026-12-01T11:59:30Z", now)).toBe("Just now");
    expect(relativeTime("2026-12-01T11:55:00Z", now)).toBe("5 min ago");
    expect(relativeTime("2026-12-01T09:00:00Z", now)).toBe("3 h ago");
    expect(relativeTime("2026-11-30T12:00:00Z", now)).toBe("1 day ago");
    expect(relativeTime("2026-11-20T12:00:00Z", now)).toBe("11 days ago");
    expect(relativeTime("2026-06-01T12:00:00Z", now)).toMatch(/2026/);
    expect(relativeTime("garbage", now)).toBe("—");
  });
});
