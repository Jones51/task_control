import { describe, expect, it } from "vitest";
import type { Task } from "@/types/domain";
import { DEFAULT_SORT, EMPTY_FILTERS, filterAndSortTasks, hasActiveFilters } from "./filter-sort";

let n = 0;
function task(over: Partial<Task>): Task {
  n += 1;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    title: `Task ${n}`,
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
    ...over,
  };
}

const ids = (ts: Task[]) => ts.map((t) => t.title);

describe("filterAndSortTasks", () => {
  const tasks = [
    task({ title: "Alpha", project: { id: "p1", name: "Website" }, assignees: [{ id: "m1", name: "Ada Stone" }], deadline: "2026-03-10", priority: 2, flagColor: "#EF4444" }),
    task({ title: "Bravo", project: { id: "p2", name: "Mobile" }, assignees: [{ id: "m2", name: "Ben Hart" }], deadline: null, priority: 1 }),
    task({ title: "Charlie", project: { id: "p1", name: "Website" }, deadline: "2026-02-01", priority: 3, status: { id: "s1", name: "Done", category: "done" } }),
    task({ title: "Delta", deadline: "2026-12-31", priority: 10 as never }),
  ];

  it("searches title, project and assignee names case-insensitively", () => {
    const f = (search: string) => ids(filterAndSortTasks(tasks, { ...EMPTY_FILTERS, search }, DEFAULT_SORT));
    expect(f("alp")).toEqual(["Alpha"]);
    expect(f("MOBILE")).toEqual(["Bravo"]);
    expect(f("ben")).toEqual(["Bravo"]);
  });

  it("filters by status, assignee, project and flag", () => {
    const run = (p: Partial<typeof EMPTY_FILTERS>) => ids(filterAndSortTasks(tasks, { ...EMPTY_FILTERS, ...p }, DEFAULT_SORT));
    expect(run({ statusId: "s1" })).toEqual(["Charlie"]);
    expect(run({ assigneeId: "m2" })).toEqual(["Bravo"]);
    expect(run({ projectId: "p1" })).toEqual(["Charlie", "Alpha"]);
    expect(run({ flag: "#ef4444" })).toEqual(["Alpha"]);
    expect(run({ flag: "none" })).toEqual(["Charlie", "Delta", "Bravo"]);
  });

  it("filters by an inclusive deadline range and drops tasks without a deadline", () => {
    const run = (deadlineFrom: string | null, deadlineTo: string | null) =>
      ids(filterAndSortTasks(tasks, { ...EMPTY_FILTERS, deadlineFrom, deadlineTo }, DEFAULT_SORT));
    expect(run("2026-02-01", "2026-03-10")).toEqual(["Charlie", "Alpha"]);
    expect(run("2026-03-11", null)).toEqual(["Delta"]);
  });

  it("sorts deadlines chronologically with nulls last in both directions", () => {
    expect(ids(filterAndSortTasks(tasks, EMPTY_FILTERS, { column: "deadline", direction: "asc" }))).toEqual(["Charlie", "Alpha", "Delta", "Bravo"]);
    expect(ids(filterAndSortTasks(tasks, EMPTY_FILTERS, { column: "deadline", direction: "desc" }))).toEqual(["Delta", "Alpha", "Charlie", "Bravo"]);
  });

  it("sorts priority numerically, not as strings", () => {
    const out = filterAndSortTasks(tasks, EMPTY_FILTERS, { column: "priority", direction: "desc" });
    expect(ids(out)).toEqual(["Delta", "Charlie", "Alpha", "Bravo"]);
  });

  it("sorts titles and does not mutate the input", () => {
    const copy = [...tasks];
    const out = filterAndSortTasks(tasks, EMPTY_FILTERS, { column: "title", direction: "desc" });
    expect(ids(out)).toEqual(["Delta", "Charlie", "Bravo", "Alpha"]);
    expect(tasks).toEqual(copy);
  });

  it("detects active filters", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, flag: "none" })).toBe(true);
  });
});
