import { rowToTask, type TaskRow } from "@/features/tasks/server/repository";
import type { Member, Task } from "@/types/domain";
import type { RpcClient } from "./db";

export type MemberRef = Pick<Member, "id" | "name">;

/** Read-only view of the workspace the MCP tools work on. */
export interface Workspace {
  /** Team member linked to the token owner, or null if their account is not linked. */
  member: MemberRef | null;
  members: MemberRef[];
  /** Deadline ascending (nulls last), then newest first — same order as `listTasks`. */
  tasks: Task[];
  /** True when the workspace has more tasks than the snapshot returns. */
  truncated: boolean;
}

/** Thrown when the token is unknown, revoked or malformed. */
export class InvalidTokenError extends Error {
  constructor() {
    super("Invalid or revoked token.");
    this.name = "InvalidTokenError";
  }
}

interface WorkspaceRow {
  member: MemberRef | null;
  members: MemberRef[];
  tasks: TaskRow[];
  truncated: boolean;
}

/**
 * Loads the snapshot through the `mcp_workspace` SECURITY DEFINER function,
 * which re-verifies the token on every call (so revocation is immediate), and
 * maps tasks with the shared `rowToTask`.
 */
export async function loadWorkspace(db: RpcClient, token: string): Promise<Workspace> {
  const { data, error } = await db.rpc("mcp_workspace", { p_token: token });
  if (error) throw error;
  if (!data) throw new InvalidTokenError();
  const row = data as WorkspaceRow;
  return {
    member: row.member ? { id: row.member.id, name: row.member.name } : null,
    members: (row.members ?? []).map((m) => ({ id: m.id, name: m.name })),
    tasks: (row.tasks ?? []).map(rowToTask),
    truncated: row.truncated === true,
  };
}
