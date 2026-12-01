/**
 * Date helpers for task deadlines. Deadlines are calendar dates
 * ("YYYY-MM-DD"), so all math is done on local midnight to avoid
 * time-zone off-by-one errors.
 */

const DAY_MS = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses "YYYY-MM-DD" as local midnight. Returns null for anything else. */
export function parseISODate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = ISO_DATE.exec(value);
  if (!m) return null;
  const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Reject impossible dates such as 2026-02-31, which Date would roll over.
  if (date.getMonth() !== Number(m[2]) - 1) return null;
  return date;
}

/** Local midnight of the given moment (defaults to now). */
export function startOfDay(now: Date = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Formats a Date as "YYYY-MM-DD" in local time. */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Whole days from today until the deadline (negative = overdue). */
export function daysUntil(deadline: string | null | undefined, now: Date = new Date()): number | null {
  const d = parseISODate(deadline);
  if (!d) return null;
  return Math.round((d.getTime() - startOfDay(now).getTime()) / DAY_MS);
}

export type DeadlineBadgeKind = "overdue" | "today" | "tomorrow" | "soon";

export interface DeadlineBadge {
  kind: DeadlineBadgeKind;
  label: string;
}

/**
 * Short label for deadlines that need attention: overdue, today, tomorrow
 * or within the next 7 days. Returns null for later or missing deadlines,
 * and for completed tasks (pass `done: true`).
 */
export function deadlineBadge(
  deadline: string | null | undefined,
  { done = false, now = new Date() }: { done?: boolean; now?: Date } = {},
): DeadlineBadge | null {
  if (done) return null;
  const diff = daysUntil(deadline, now);
  if (diff === null) return null;
  if (diff < -1) return { kind: "overdue", label: `${-diff}d overdue` };
  if (diff === -1) return { kind: "overdue", label: "Yesterday" };
  if (diff === 0) return { kind: "today", label: "Today" };
  if (diff === 1) return { kind: "tomorrow", label: "Tomorrow" };
  if (diff <= 7) return { kind: "soon", label: `In ${diff}d` };
  return null;
}

/** "Mar 5, 2026" style label, or an em dash when there is no date. */
export function formatDate(value: string | null | undefined, locale = "en-US"): string {
  const d = parseISODate(value);
  if (!d) return "—";
  return d.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" });
}
