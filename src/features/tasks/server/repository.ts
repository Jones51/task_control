import { statusCategorySchema, type Task, type TaskInput } from "@/types/domain";
import type { Db } from "@/features/lookups/server/handlers";
import { NotFoundError, unwrap } from "@/features/lookups/server/http";

/** The only select string for tasks: row + project + status + assignees. */
export const TASK_SELECT =
  "id, title, details, priority, flag_color, deadline, link, created_at, updated_at, " +
  "project:projects(id, name), status:statuses(id, name, category), " +
  "assignees:task_assignees(member:members(id, name))";

/** Shape returned by PostgREST for `TASK_SELECT`. */
export interface TaskRow {
  id: string;
  title: string;
  details: string | null;
  priority: number | null;
  flag_color: string | null;
  deadline: string | null;
  link: string | null;
  created_at: string;
  updated_at: string;
  project: { id: string; name: string } | null;
  status: { id: string; name: string; category: string } | null;
  assignees: { member: { id: string; name: string } | null }[];
}

/** The single row -> domain mapper. Assignees are sorted by name for stable output. */
export function rowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    details: row.details,
    project: row.project ? { id: row.project.id, name: row.project.name } : null,
    status: row.status
      ? { id: row.status.id, name: row.status.name, category: statusCategorySchema.parse(row.status.category) }
      : null,
    assignees: row.assignees
      .flatMap((a) => (a.member ? [{ id: a.member.id, name: a.member.name }] : []))
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)),
    priority: row.priority as Task["priority"],
    flagColor: row.flag_color,
    deadline: row.deadline,
    link: row.link,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** TaskInput -> columns of the `tasks` table (assignees are written separately). */
export function inputToColumns(input: TaskInput) {
  return {
    title: input.title,
    details: input.details,
    project_id: input.projectId,
    status_id: input.statusId,
    priority: input.priority,
    flag_color: input.flagColor,
    deadline: input.deadline,
    link: input.link,
  };
}

/** Deadline ascending (nulls last), then newest first. */
export async function listTasks(db: Db): Promise<Task[]> {
  const rows = unwrap(
    await db
      .from("tasks")
      .select(TASK_SELECT)
      .order("deadline", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false }),
  );
  return (rows as unknown as TaskRow[]).map(rowToTask);
}

export async function getTask(db: Db, id: string): Promise<Task> {
  const row = unwrap(await db.from("tasks").select(TASK_SELECT).eq("id", id).maybeSingle());
  if (!row) throw new NotFoundError("Task");
  return rowToTask(row as unknown as TaskRow);
}

/**
 * Creates the task row, then replaces its assignees through the
 * `set_task_assignees` RPC, then re-reads the full task.
 *
 * Supabase-js has no multi-statement transaction, so if the RPC fails after
 * the insert we run a compensating delete of the new task (best effort) and
 * rethrow the original error, so no half-created task is left behind.
 */
export async function createTask(db: Db, input: TaskInput): Promise<Task> {
  const created = unwrap(await db.from("tasks").insert(inputToColumns(input)).select("id").single()) as { id: string };
  const { error } = await db.rpc("set_task_assignees", { p_task_id: created.id, p_member_ids: input.assigneeIds });
  if (error) {
    const cleanup = await db.from("tasks").delete().eq("id", created.id);
    if (cleanup.error) console.error("[api] failed to roll back task after assignee error", cleanup.error);
    throw error;
  }
  return getTask(db, created.id);
}

/** Updates the row, replaces assignees, re-reads. 404 if the task does not exist. */
export async function updateTask(db: Db, id: string, input: TaskInput): Promise<Task> {
  const updated = unwrap(await db.from("tasks").update(inputToColumns(input)).eq("id", id).select("id").maybeSingle());
  if (!updated) throw new NotFoundError("Task");
  unwrap(await db.rpc("set_task_assignees", { p_task_id: id, p_member_ids: input.assigneeIds }));
  return getTask(db, id);
}

export async function deleteTask(db: Db, id: string): Promise<void> {
  const rows = unwrap(await db.from("tasks").delete().eq("id", id).select("id"));
  if (!rows || rows.length === 0) throw new NotFoundError("Task");
}
