import type { StatusCategory, Task } from "@/types/domain";

/** Test-only helpers to build tasks relative to a fixed `TODAY`. */

export const TODAY = "2026-12-01";
export const MEMBER = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", name: "Priya Raman" };

const STATUS_NAMES: Record<StatusCategory, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  blocked: "Blocked",
  done: "Done",
};

const STATUS_IDS: Record<StatusCategory, string> = {
  todo: "20000000-0000-4000-8000-000000000001",
  in_progress: "20000000-0000-4000-8000-000000000002",
  blocked: "20000000-0000-4000-8000-000000000003",
  done: "20000000-0000-4000-8000-000000000004",
};

const PROJECTS: Record<string, string> = {
  "Mobile App": "10000000-0000-4000-8000-000000000001",
  Website: "10000000-0000-4000-8000-000000000002",
  Onboarding: "10000000-0000-4000-8000-000000000003",
  "Data Platform": "10000000-0000-4000-8000-000000000004",
};

/** "YYYY-MM-DD" offset from TODAY by `days`. */
export function day(days: number): string {
  const [y, m, d] = TODAY.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

let seq = 0;

export interface TaskSpec {
  title?: string;
  project?: string | null;
  status?: StatusCategory | null;
  priority?: 1 | 2 | 3 | null;
  /** Days from TODAY; null = no deadline. */
  due?: number | null;
  /** Days from TODAY for updatedAt. */
  updated?: number;
  details?: string | null;
}

export function task(spec: TaskSpec = {}): Task {
  seq += 1;
  const n = String(seq).padStart(12, "0");
  const project = spec.project === undefined ? "Mobile App" : spec.project;
  const status = spec.status === undefined ? "todo" : spec.status;
  return {
    id: `00000000-0000-4000-8000-${n}`,
    title: spec.title ?? `Task ${seq}`,
    details: spec.details ?? null,
    project: project ? { id: PROJECTS[project] ?? "10000000-0000-4000-8000-000000000099", name: project } : null,
    status: status ? { id: STATUS_IDS[status], name: STATUS_NAMES[status], category: status } : null,
    assignees: [MEMBER],
    priority: spec.priority === undefined ? 2 : spec.priority,
    flagColor: null,
    deadline: spec.due === undefined ? day(10) : spec.due === null ? null : day(spec.due),
    link: null,
    createdAt: `${day(-60)}T09:00:00+00:00`,
    updatedAt: `${day(spec.updated ?? -1)}T09:00:00+00:00`,
  };
}

/** Mirrors the seed's overloaded member: 9 open Mobile App tasks, 4 overdue, 1 done. */
export function overloadedMemberTasks(): Task[] {
  return [
    task({ title: "Add offline mode to task list", status: "in_progress", priority: 1, due: -12 }),
    task({ title: "Fix crash when opening attachments on Android 14", status: "in_progress", priority: 1, due: -5 }),
    task({ title: "Rework push notification permission prompt", status: "todo", priority: 2, due: -9 }),
    task({ title: "Replace legacy map SDK on tracking screen", status: "blocked", priority: 2, due: -20 }),
    task({ title: "Prepare offline sync load test", status: "todo", priority: 2, due: 4 }),
    task({ title: "Design empty states for the mobile dashboard", status: "todo", priority: 3, due: 14 }),
    task({ title: "Evaluate a new push provider for mobile", status: "todo", priority: 3, due: 25 }),
    task({ title: "Implement dark mode for the mobile app", status: "todo", priority: 3, due: 50 }),
    task({ title: "Spike on background sync battery impact", status: "todo", priority: 3, due: 20 }),
    task({ title: "Ship biometric login on iOS", status: "done", priority: 1, due: -40, updated: 0 }),
  ];
}
