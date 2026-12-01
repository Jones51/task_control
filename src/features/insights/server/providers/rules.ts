import { daysUntil, parseISODate } from "@/lib/dates";
import type { Insight, InsightType, Task } from "@/types/domain";
import type { InsightContext, InsightProvider } from "./types";

/**
 * Deterministic insights without an LLM. This is the default provider and the
 * fallback whenever an LLM provider is unavailable or misbehaves.
 */

const TYPE_ORDER: Record<InsightType, number> = { danger: 0, warn: 1, info: 2, success: 3 };
const MAX_INSIGHTS = 5;
const MIN_INSIGHTS = 3;
const SOON_DAYS = 7;
const RECENT_DONE_DAYS = 14;
const MAX_LISTED = 3;
const BODY_MAX = 600;

const isDone = (t: Task) => t.status?.category === "done";

/** `"A", "B", "C" and 2 more` */
function listTitles(tasks: Task[], max = MAX_LISTED): string {
  const shown = tasks.slice(0, max).map((t) => `"${t.title}"`);
  const rest = tasks.length - shown.length;
  if (rest > 0) return `${shown.join(", ")} and ${rest} more`;
  if (shown.length <= 1) return shown.join("");
  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function clip(text: string, max = BODY_MAX): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function insight(type: InsightType, title: string, body: string): Insight {
  return { type, title: clip(title, 80), body: clip(body) };
}

function dueLabel(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

/** Whole days since the calendar date of an ISO datetime (UTC date part). */
function daysSince(iso: string, now: Date): number | null {
  const diff = daysUntil(iso.slice(0, 10), now);
  return diff === null ? null : -diff;
}

function overdueInsight(open: Task[], now: Date): Insight | null {
  const overdue = open
    .map((task) => ({ task, days: daysUntil(task.deadline, now) }))
    .filter((x): x is { task: Task; days: number } => x.days !== null && x.days < 0)
    .sort((a, b) => a.days - b.days);
  if (overdue.length === 0) return null;

  const worst = overdue[0];
  const high = overdue.filter((x) => x.task.priority === 1).map((x) => x.task);
  const parts = [
    overdue.length === 1
      ? `"${worst.task.title}" is ${plural(-worst.days, "day")} late.`
      : `The oldest is "${worst.task.title}", ${plural(-worst.days, "day")} late.`,
  ];
  if (high.length > 0) {
    parts.push(
      high.length === 1 && overdue.length === 1
        ? "It is high priority, so tackle it first."
        : `High priority: ${listTitles(high)}.`,
    );
  } else if (overdue.length > 1) {
    parts.push("Renegotiate the dates or close what is no longer needed.");
  }
  return insight("danger", plural(overdue.length, "overdue task"), parts.join(" "));
}

function dueSoonInsight(open: Task[], now: Date): Insight | null {
  const soon = open
    .map((task) => ({ task, days: daysUntil(task.deadline, now) }))
    .filter((x): x is { task: Task; days: number } => x.days !== null && x.days >= 0 && x.days <= SOON_DAYS)
    .sort((a, b) => a.days - b.days || (a.task.priority ?? 4) - (b.task.priority ?? 4));
  if (soon.length === 0) return null;

  const next = soon[0];
  const parts = [
    soon.length === 1
      ? `"${next.task.title}" is due ${dueLabel(next.days)}.`
      : `Next up: "${next.task.title}", due ${dueLabel(next.days)}.`,
  ];
  if (soon.length > 1) parts.push(`Also coming: ${listTitles(soon.slice(1).map((x) => x.task))}.`);
  const title = soon.length === 1 ? "1 task due this week" : `${soon.length} tasks due this week`;
  return insight("warn", title, parts.join(" "));
}

function concentrationInsight(open: Task[]): Insight | null {
  if (open.length < 3) return null;
  const byProject = new Map<string, { name: string; count: number }>();
  for (const task of open) {
    if (!task.project) continue;
    const entry = byProject.get(task.project.id) ?? { name: task.project.name, count: 0 };
    entry.count += 1;
    byProject.set(task.project.id, entry);
  }
  const top = [...byProject.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))[0];
  if (!top || top.count * 2 <= open.length) return null;

  const share = Math.round((top.count / open.length) * 100);
  const body =
    top.count === open.length
      ? `All ${open.length} open tasks are in ${top.name}. A delay there blocks everything you own, so check that priorities are explicit.`
      : `${top.count} of ${open.length} open tasks (${share}%) are in ${top.name}. Consider whether some of that work can be shared.`;
  return insight("info", `Workload focused on ${top.name}`, body);
}

function underDefinedInsight(open: Task[]): Insight | null {
  const vague = open.filter(
    (t) => (t.deadline === null && t.status === null) || (t.priority === null && t.deadline === null),
  );
  if (vague.length === 0) return null;
  const subject = vague.length === 1 ? "is missing" : "are missing";
  return insight(
    "info",
    vague.length === 1 ? "1 task needs more detail" : `${vague.length} tasks need more detail`,
    `${listTitles(vague)} ${subject} a deadline plus a status or priority. Add them so the work can be planned.`,
  );
}

function completionsInsight(done: Task[], now: Date): Insight | null {
  if (done.length === 0) return null;
  const sorted = [...done].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const recent = sorted.filter((t) => {
    const age = daysSince(t.updatedAt, now);
    return age !== null && age >= 0 && age <= RECENT_DONE_DAYS;
  });
  if (recent.length > 0) {
    return insight(
      "success",
      `${plural(recent.length, "task")} completed recently`,
      `Finished in the last ${RECENT_DONE_DAYS} days: ${listTitles(recent)}.`,
    );
  }
  return insight("success", `${plural(done.length, "task")} completed`, `Completed so far: ${listTitles(sorted)}.`);
}

function workloadInsight(open: Task[], now: Date): Insight | null {
  if (open.length === 0) return null;
  const count = (c: string) => open.filter((t) => t.status?.category === c).length;
  const inProgress = count("in_progress");
  const blocked = count("blocked");
  const todo = open.length - inProgress - blocked;
  const nextDated = open
    .map((t) => ({ t, d: daysUntil(t.deadline, now) }))
    .filter((x): x is { t: Task; d: number } => x.d !== null && x.d >= 0)
    .sort((a, b) => a.d - b.d)[0];
  const parts = [`${inProgress} in progress, ${todo} not started, ${blocked} blocked.`];
  if (nextDated) parts.push(`Next deadline: "${nextDated.t.title}" ${dueLabel(nextDated.d)}.`);
  return insight("info", plural(open.length, "open task"), parts.join(" "));
}

/** Pure rules engine. Exported for tests and for the fallback path. */
export function buildRuleInsights({ tasks, today }: Pick<InsightContext, "tasks" | "today">): Insight[] {
  const now = parseISODate(today);
  if (!now) throw new Error(`Invalid today date: ${today}`);

  if (tasks.length === 0) {
    return [
      insight("info", "No tasks assigned yet", "Nothing is assigned to this member, so there is nothing to flag."),
    ];
  }

  const open = tasks.filter((t) => !isDone(t));
  const done = tasks.filter(isDone);

  const attention = [
    overdueInsight(open, now),
    dueSoonInsight(open, now),
    concentrationInsight(open),
    underDefinedInsight(open),
  ].filter((x): x is Insight => x !== null);

  const result = [...attention];
  const completions = completionsInsight(done, now);
  if (completions) result.push(completions);

  if (attention.length === 0) {
    result.push(
      insight(
        "success",
        "All clear",
        open.length === 0
          ? "No open tasks. Everything assigned is done."
          : "Nothing is overdue, due this week or missing key details.",
      ),
    );
  }

  if (result.length < MIN_INSIGHTS) {
    const workload = workloadInsight(open, now);
    if (workload) result.push(workload);
  }

  return result
    .map((item, index) => ({ item, index }))
    .sort((a, b) => TYPE_ORDER[a.item.type] - TYPE_ORDER[b.item.type] || a.index - b.index)
    .slice(0, MAX_INSIGHTS)
    .map(({ item }) => item);
}

export const rulesProvider: InsightProvider = {
  name: "rules",
  async generate(ctx) {
    return buildRuleInsights(ctx);
  },
};
