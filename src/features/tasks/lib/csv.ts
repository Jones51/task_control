import type { Task } from "@/types/domain";

const HEADER = ["Title", "Project", "Assignees", "Deadline", "Status", "Priority", "Flag", "Details", "Link"];
const PRIORITY_LABEL = { 1: "High", 2: "Medium", 3: "Low" } as const;

export function priorityLabel(priority: Task["priority"]): string {
  return priority ? PRIORITY_LABEL[priority] : "";
}

/** Quotes a field when it contains a comma, quote, CR or LF; doubles embedded quotes. */
export function escapeCsvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function tasksToCsv(tasks: Task[]): string {
  const rows = tasks.map((t) => [
    t.title,
    t.project?.name ?? "",
    t.assignees.map((a) => a.name).join("; "),
    t.deadline ?? "",
    t.status?.name ?? "",
    priorityLabel(t.priority),
    t.flagColor ?? "",
    t.details ?? "",
    t.link ?? "",
  ]);
  return [HEADER, ...rows].map((r) => r.map(escapeCsvField).join(",")).join("\r\n");
}

/** Triggers a browser download. A BOM keeps Excel from mangling UTF-8. */
export function downloadCsv(csv: string, filename: string): void {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
