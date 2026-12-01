import type { StatusCategory } from "@/types/domain";

export const STATUS_CATEGORY_OPTIONS: { value: StatusCategory; label: string }[] = [
  { value: "todo", label: "To do" },
  { value: "in_progress", label: "In progress" },
  { value: "blocked", label: "Blocked" },
  { value: "done", label: "Done" },
];

export function statusCategoryLabel(category: StatusCategory): string {
  return STATUS_CATEGORY_OPTIONS.find((o) => o.value === category)?.label ?? category;
}

/** Position for a new status: right after the highest existing position (0 when there are none). */
export function nextStatusPosition(statuses: readonly { position: number }[] | undefined): number {
  if (!statuses?.length) return 0;
  return Math.max(...statuses.map((s) => s.position)) + 1;
}
