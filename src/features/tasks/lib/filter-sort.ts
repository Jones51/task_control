import type { Task } from "@/types/domain";

export type SortColumn = "title" | "project" | "deadline" | "status" | "priority" | "flag";
export type SortDirection = "asc" | "desc";

export interface TaskFilters {
  search: string;
  statusId: string | null;
  assigneeId: string | null;
  projectId: string | null;
  /** "none" = tasks without a flag, a hex color = that flag, null = any. */
  flag: string | null;
  deadlineFrom: string | null;
  deadlineTo: string | null;
}

export interface TaskSort {
  column: SortColumn;
  direction: SortDirection;
}

export const EMPTY_FILTERS: TaskFilters = {
  search: "",
  statusId: null,
  assigneeId: null,
  projectId: null,
  flag: null,
  deadlineFrom: null,
  deadlineTo: null,
};

export const DEFAULT_SORT: TaskSort = { column: "deadline", direction: "asc" };

export function hasActiveFilters(f: TaskFilters): boolean {
  return (Object.keys(EMPTY_FILTERS) as (keyof TaskFilters)[]).some((k) => f[k] !== EMPTY_FILTERS[k]);
}

export function matchesFilters(task: Task, f: TaskFilters): boolean {
  const q = f.search.trim().toLowerCase();
  if (q) {
    const haystack = [task.title, task.project?.name ?? "", ...task.assignees.map((a) => a.name)];
    if (!haystack.some((s) => s.toLowerCase().includes(q))) return false;
  }
  if (f.statusId && task.status?.id !== f.statusId) return false;
  if (f.projectId && task.project?.id !== f.projectId) return false;
  if (f.assigneeId && !task.assignees.some((a) => a.id === f.assigneeId)) return false;
  if (f.flag) {
    if (f.flag === "none") {
      if (task.flagColor) return false;
    } else if (task.flagColor?.toLowerCase() !== f.flag.toLowerCase()) {
      return false;
    }
  }
  if (f.deadlineFrom || f.deadlineTo) {
    // A deadline range excludes tasks without a deadline. ISO dates compare lexicographically.
    if (!task.deadline) return false;
    if (f.deadlineFrom && task.deadline < f.deadlineFrom) return false;
    if (f.deadlineTo && task.deadline > f.deadlineTo) return false;
  }
  return true;
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** Missing values always sort last, in both directions. */
function compareBy(a: Task, b: Task, column: SortColumn, dir: number): number {
  const text = (x: string | null | undefined, y: string | null | undefined) => {
    if (x == null && y == null) return 0;
    if (x == null) return 1;
    if (y == null) return -1;
    return collator.compare(x, y) * dir;
  };
  switch (column) {
    case "title":
      return text(a.title, b.title);
    case "project":
      return text(a.project?.name, b.project?.name);
    case "status":
      return text(a.status?.name, b.status?.name);
    case "flag":
      return text(a.flagColor, b.flagColor);
    case "priority": {
      if (a.priority == null && b.priority == null) return 0;
      if (a.priority == null) return 1;
      if (b.priority == null) return -1;
      return (a.priority - b.priority) * dir;
    }
    case "deadline": {
      // YYYY-MM-DD strings sort chronologically.
      if (a.deadline == null && b.deadline == null) return 0;
      if (a.deadline == null) return 1;
      if (b.deadline == null) return -1;
      return (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0) * dir;
    }
  }
}

/** Pure: returns a new filtered and sorted array. Ties fall back to title for a stable order. */
export function filterAndSortTasks(tasks: Task[], filters: TaskFilters, sort: TaskSort): Task[] {
  const dir = sort.direction === "asc" ? 1 : -1;
  return tasks
    .filter((t) => matchesFilters(t, filters))
    .sort((a, b) => compareBy(a, b, sort.column, dir) || collator.compare(a.title, b.title));
}
