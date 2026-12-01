import { describe, expect, it } from "vitest";
import type { Task } from "@/types/domain";
import { escapeCsvField, tasksToCsv } from "./csv";

const base: Task = {
  id: "00000000-0000-4000-8000-000000000001",
  title: "Plain",
  details: null,
  project: null,
  status: null,
  assignees: [],
  priority: null,
  flagColor: null,
  deadline: null,
  link: null,
  createdAt: "2026-01-01T00:00:00+00:00",
  updatedAt: "2026-01-01T00:00:00+00:00",
};

describe("escapeCsvField", () => {
  it("leaves simple values alone", () => {
    expect(escapeCsvField("hello")).toBe("hello");
  });
  it("quotes commas, quotes and newlines, doubling quotes", () => {
    expect(escapeCsvField("a,b")).toBe('"a,b"');
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
    expect(escapeCsvField("a\rb")).toBe('"a\rb"');
  });
});

describe("tasksToCsv", () => {
  it("emits only the header for an empty list", () => {
    expect(tasksToCsv([])).toBe("Title,Project,Assignees,Deadline,Status,Priority,Flag,Details,Link");
  });

  it("serialises a full row with assignees joined by '; '", () => {
    const csv = tasksToCsv([
      {
        ...base,
        title: 'Fix "login", now',
        project: { id: "p", name: "Website" },
        assignees: [
          { id: "a", name: "Ada Stone" },
          { id: "b", name: "Ben Hart" },
        ],
        deadline: "2026-03-10",
        status: { id: "s", name: "In progress", category: "in_progress" },
        priority: 1,
        flagColor: "#EF4444",
        details: "two\nlines",
        link: "https://example.com/a?b=1",
      },
    ]);
    const [header, ...rest] = csv.split("\r\n");
    expect(header).toBe("Title,Project,Assignees,Deadline,Status,Priority,Flag,Details,Link");
    expect(rest.join("\r\n")).toBe(
      '"Fix ""login"", now",Website,Ada Stone; Ben Hart,2026-03-10,In progress,High,#EF4444,"two\nlines",https://example.com/a?b=1',
    );
  });

  it("renders missing values as empty fields", () => {
    expect(tasksToCsv([base]).split("\r\n")[1]).toBe("Plain,,,,,,,,");
  });
});
