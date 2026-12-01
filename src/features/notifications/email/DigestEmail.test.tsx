import { describe, expect, it } from "vitest";
import { buildDigest } from "../lib/digest";
import { digestSubject, renderDigestHtml } from "./DigestEmail";

const evil = "<img src=x onerror=alert(1)>";
const id = "11111111-1111-4111-8111-111111111111";

const digest = buildDigest({
  member: { id, name: "Ana Souza", email: "ana@lumen.test" },
  insights: [{ type: "warn", title: evil, body: evil }],
  insightsSource: "rules",
  now: new Date(2026, 2, 10, 9),
  tasks: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      title: evil,
      details: null,
      project: { id: "p", name: evil },
      status: { id: "s", name: "Doing", category: "in_progress" },
      assignees: [{ id, name: "Ana" }],
      priority: 1,
      flagColor: null,
      deadline: "2026-03-09",
      link: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  ],
});

describe("DigestEmail", () => {
  it("escapes user text", () => {
    const html = renderDigestHtml(digest);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(html.startsWith("<!doctype html>")).toBe(true);
  });

  it("builds a subject with the overdue count", () => {
    expect(digestSubject(digest)).toBe("Task Control: 1 open tasks, 1 overdue");
  });
});
