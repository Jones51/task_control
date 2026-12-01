import { describe, expect, it } from "vitest";
import type { Task } from "@/types/domain";
import { buildDigest, MAX_DIGEST_TASKS } from "./digest";

const member = { id: "11111111-1111-4111-8111-111111111111", name: "Ana Souza", email: "ana@lumen.test" };
const NOW = new Date(2026, 2, 10, 9, 0, 0);

function task(n: number, over: Partial<Task> = {}): Task {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    title: `Task ${n}`,
    details: null,
    project: null,
    status: { id: "s", name: "Doing", category: "in_progress" },
    assignees: [{ id: member.id, name: member.name }],
    priority: null,
    flagColor: null,
    deadline: null,
    link: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...over,
  };
}
const build = (tasks: Task[]) =>
  buildDigest({ member, tasks, insights: [{ type: "info", title: "t", body: "b" }], insightsSource: "rules", now: NOW });

describe("buildDigest", () => {
  it("greets by first name based on time of day", () => {
    expect(build([]).greeting).toBe("Good morning, Ana");
  });

  it("excludes done and other members tasks, sorts by deadline with undated last", () => {
    const d = build([
      task(1, { deadline: null }),
      task(2, { deadline: "2026-03-15" }),
      task(3, { deadline: "2026-03-08" }),
      task(4, { status: { id: "d", name: "Done", category: "done" }, deadline: "2026-03-01" }),
      task(5, { assignees: [{ id: "22222222-2222-4222-8222-222222222222", name: "Bo" }] }),
    ]);
    expect(d.tasks.map((t) => t.title)).toEqual(["Task 3", "Task 2", "Task 1"]);
    expect(d.tasks[0].badge).toEqual({ kind: "overdue", label: "2d overdue" });
  });

  it("caps at 15 tasks and reports the remainder", () => {
    const d = build(Array.from({ length: 20 }, (_, i) => task(i + 1)));
    expect(d.tasks).toHaveLength(MAX_DIGEST_TASKS);
    expect(d.hiddenTaskCount).toBe(5);
  });
});
