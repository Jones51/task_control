import { deadlineBadge, type DeadlineBadge } from "@/lib/dates";
import type { Insight, Member, Task } from "@/types/domain";

export const MAX_DIGEST_TASKS = 15;

export interface DigestTask {
  id: string;
  title: string;
  project: string | null;
  status: string | null;
  deadline: string | null;
  badge: DeadlineBadge | null;
}

export interface Digest {
  member: Pick<Member, "id" | "name" | "email">;
  greeting: string;
  insights: Insight[];
  insightsSource: string;
  tasks: DigestTask[];
  /** Open tasks beyond the cap. */
  hiddenTaskCount: number;
  generatedOn: string;
}

function greetingFor(name: string, now: Date): string {
  const h = now.getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return `${part}, ${name.split(" ")[0]}`;
}

/** Pure: builds a member's digest from their tasks and insights. Open = status not "done". */
export function buildDigest(input: {
  member: Pick<Member, "id" | "name" | "email">;
  tasks: Task[];
  insights: Insight[];
  insightsSource: string;
  now: Date;
}): Digest {
  const { member, now } = input;
  const open = input.tasks
    .filter((t) => t.assignees.some((a) => a.id === member.id) && t.status?.category !== "done")
    .sort((a, b) => {
      if (a.deadline === b.deadline) return a.title.localeCompare(b.title);
      if (!a.deadline) return 1;
      if (!b.deadline) return -1;
      return a.deadline < b.deadline ? -1 : 1;
    });
  const shown = open.slice(0, MAX_DIGEST_TASKS);
  return {
    member: { id: member.id, name: member.name, email: member.email },
    greeting: greetingFor(member.name, now),
    insights: input.insights,
    insightsSource: input.insightsSource,
    tasks: shown.map((t) => ({
      id: t.id,
      title: t.title,
      project: t.project?.name ?? null,
      status: t.status?.name ?? null,
      deadline: t.deadline,
      badge: deadlineBadge(t.deadline, { now }),
    })),
    hiddenTaskCount: open.length - shown.length,
    generatedOn: now.toISOString().slice(0, 10),
  };
}
