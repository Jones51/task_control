import { describe, expect, it } from "vitest";
import type { Task } from "@/types/domain";
import { filterGroups, groupMyTasks } from "./group-tasks";

const NOW = new Date(2026, 5, 15, 14, 30); // 2026-06-15
const ME = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

let n = 0;
function task(p: Partial<Task> & { done?: boolean } = {}): Task {
  n += 1;
  const { done, ...rest } = p;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    title: `Task ${n}`,
    details: null,
    project: null,
    status: { id: "s", name: done ? "Done" : "Doing", category: done ? "done" : "in_progress" },
    assignees: [{ id: ME, name: "Me" }],
    priority: null,
    flagColor: null,
    deadline: null,
    link: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...rest,
  } as Task;
}

const titles = (g: { tasks: Task[] }) => g.tasks.map((t) => t.title);

describe("groupMyTasks", () => {
  it("assigns boundaries correctly", () => {
    const tasks = [
      task({ title: "yesterday", deadline: "2026-06-14" }),
      task({ title: "today", deadline: "2026-06-15" }),
      task({ title: "day7", deadline: "2026-06-22" }),
      task({ title: "day8", deadline: "2026-06-23" }),
      task({ title: "none" }),
      task({ title: "finished", done: true, deadline: "2026-06-01" }),
    ];
    const [overdue, next7, other, completed] = groupMyTasks(tasks, ME, NOW);
    expect(titles(overdue)).toEqual(["yesterday"]);
    expect(titles(next7)).toEqual(["today", "day7"]);
    expect(titles(other)).toEqual(["day8", "none"]);
    expect(titles(completed)).toEqual(["finished"]);
  });

  it("only includes tasks assigned to the member", () => {
    const tasks = [task({ title: "mine" }), task({ title: "theirs", assignees: [{ id: OTHER, name: "O" }] })];
    const all = groupMyTasks(tasks, ME, NOW).flatMap((g) => g.tasks);
    expect(all.map((t) => t.title)).toEqual(["mine"]);
  });

  it("treats a task without status as open", () => {
    const [, , other] = groupMyTasks([task({ title: "x", status: null })], ME, NOW);
    expect(titles(other)).toEqual(["x"]);
  });

  it("sorts by deadline (nulls last) then priority", () => {
    const tasks = [
      task({ title: "c", deadline: "2026-07-01", priority: 3 }),
      task({ title: "nodate", deadline: null, priority: 1 }),
      task({ title: "b", deadline: "2026-07-01", priority: 1 }),
      task({ title: "a", deadline: "2026-06-30", priority: null }),
      task({ title: "b2", deadline: "2026-07-01", priority: null }),
    ];
    expect(titles(groupMyTasks(tasks, ME, NOW)[2])).toEqual(["a", "b", "c", "b2", "nodate"]);
  });

  it("always returns four groups, even with no tasks", () => {
    expect(groupMyTasks([], ME, NOW).map((g) => g.key)).toEqual(["overdue", "next7", "other", "completed"]);
  });
});

describe("filterGroups", () => {
  const groups = groupMyTasks([], ME, NOW);
  it("filters by segment", () => {
    expect(filterGroups(groups, "all")).toHaveLength(4);
    expect(filterGroups(groups, "due").map((g) => g.key)).toEqual(["overdue", "next7"]);
    expect(filterGroups(groups, "completed").map((g) => g.key)).toEqual(["completed"]);
  });
});
