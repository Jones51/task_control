import { daysUntil } from "@/lib/dates";
import type { Task } from "@/types/domain";

export type TaskGroupKey = "overdue" | "next7" | "other" | "completed";
export type MyTasksFilter = "all" | "due" | "completed";

export interface TaskGroup {
  key: TaskGroupKey;
  label: string;
  tasks: Task[];
}

export const GROUP_LABELS: Record<TaskGroupKey, string> = {
  overdue: "Overdue",
  next7: "Due in the next 7 days",
  other: "Other open",
  completed: "Completed",
};

const GROUP_ORDER: TaskGroupKey[] = ["overdue", "next7", "other", "completed"];

export function isDone(task: Task): boolean {
  return task.status?.category === "done";
}

/** Which group a task belongs to. Today counts as "next 7 days"; 7 days ahead is included. */
export function groupKeyFor(task: Task, now: Date): TaskGroupKey {
  if (isDone(task)) return "completed";
  const days = daysUntil(task.deadline, now);
  if (days === null) return "other";
  if (days < 0) return "overdue";
  if (days <= 7) return "next7";
  return "other";
}

/** Deadline ascending (nulls last), then priority (1 = high first, nulls last), then title. */
export function compareMyTasks(a: Task, b: Task): number {
  if (a.deadline !== b.deadline) {
    if (a.deadline === null) return 1;
    if (b.deadline === null) return -1;
    return a.deadline < b.deadline ? -1 : 1;
  }
  if (a.priority !== b.priority) {
    if (a.priority === null) return 1;
    if (b.priority === null) return -1;
    return a.priority - b.priority;
  }
  return a.title.localeCompare(b.title, "en", { sensitivity: "base", numeric: true });
}

/** Tasks assigned to the member. */
export function tasksForMember(tasks: Task[], memberId: string): Task[] {
  return tasks.filter((t) => t.assignees.some((a) => a.id === memberId));
}

/** Pure: all four groups in display order, with the member's tasks sorted inside each. */
export function groupMyTasks(tasks: Task[], memberId: string, now: Date = new Date()): TaskGroup[] {
  const buckets: Record<TaskGroupKey, Task[]> = { overdue: [], next7: [], other: [], completed: [] };
  for (const task of tasksForMember(tasks, memberId)) buckets[groupKeyFor(task, now)].push(task);
  return GROUP_ORDER.map((key) => ({ key, label: GROUP_LABELS[key], tasks: buckets[key].sort(compareMyTasks) }));
}

/** Which groups the segmented filter shows. */
export function filterGroups(groups: TaskGroup[], filter: MyTasksFilter): TaskGroup[] {
  const keys: TaskGroupKey[] = filter === "all" ? GROUP_ORDER : filter === "due" ? ["overdue", "next7"] : ["completed"];
  return groups.filter((g) => keys.includes(g.key));
}
