import type { Member, Task } from "@/types/domain";
import type { Db } from "@/features/lookups/server/handlers";
import { NotFoundError, unwrap } from "@/features/lookups/server/http";
import { rowToTask, TASK_SELECT, type TaskRow } from "@/features/tasks/server/repository";

/** Upper bound on tasks analysed per member; keeps queries and prompts bounded. */
const MAX_MEMBER_TASKS = 500;

export async function getMemberRef(db: Db, id: string): Promise<Pick<Member, "id" | "name">> {
  const row = unwrap(await db.from("members").select("id, name").eq("id", id).maybeSingle()) as
    | { id: string; name: string }
    | null;
  if (!row) throw new NotFoundError("Member");
  return { id: row.id, name: row.name };
}

/** Tasks assigned to the member, mapped with the shared tasks mapper. */
export async function listMemberTasks(db: Db, memberId: string): Promise<Task[]> {
  const links = unwrap(
    await db.from("task_assignees").select("task_id").eq("member_id", memberId).limit(MAX_MEMBER_TASKS),
  ) as { task_id: string }[];
  if (links.length === 0) return [];
  const rows = unwrap(
    await db
      .from("tasks")
      .select(TASK_SELECT)
      .in(
        "id",
        links.map((l) => l.task_id),
      )
      .order("deadline", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
  );
  return (rows as unknown as TaskRow[]).map(rowToTask);
}

/** Calls `consume_insight_quota`; true when this generation fits in today's limit. */
export async function consumeInsightQuota(db: Db, limit: number): Promise<boolean> {
  const allowed = unwrap(await db.rpc("consume_insight_quota", { p_limit: limit }));
  return allowed === true;
}
