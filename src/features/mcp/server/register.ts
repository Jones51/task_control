import type { AuthInfo, CallToolResult, McpServer } from "@modelcontextprotocol/server";
import { toISODate } from "@/lib/dates";
import { callerFromAuthInfo } from "./auth";
import { DATA_NOTE, MCP_TOOLS, type McpTool, type ToolResult } from "./tools";
import { InvalidTokenError, loadWorkspace, type Workspace } from "./workspace";
import type { RpcClient } from "./db";

export const MCP_SERVER_INSTRUCTIONS =
  "Read-only access to a Task Control workspace (tasks, deadlines, assignees, workload). " +
  `${DATA_NOTE} Dates are YYYY-MM-DD; "today" is included in every result.`;

export interface ToolDeps {
  db: RpcClient;
  /** Today's date, "YYYY-MM-DD". Injected for tests. */
  today?: () => string;
  /** Workspace loader override for tests. */
  loadWorkspace?: (db: RpcClient, token: string) => Promise<Workspace>;
}

/** MCP result for a tool outcome: compact JSON in a text block, or an `isError` message. */
export function toCallToolResult(result: ToolResult): CallToolResult {
  if (!result.ok) return { isError: true, content: [{ type: "text", text: result.error }] };
  return { content: [{ type: "text", text: JSON.stringify({ note: DATA_NOTE, ...result.data }) }] };
}

/** Runs one tool for an authenticated request. Never throws: failures become `isError` results. */
export async function runTool(tool: McpTool, args: unknown, authInfo: AuthInfo | undefined, deps: ToolDeps) {
  const auth = callerFromAuthInfo(authInfo);
  if (!auth) return toCallToolResult({ ok: false, error: "Not authenticated." });
  try {
    const workspace = await (deps.loadWorkspace ?? loadWorkspace)(deps.db, auth.token);
    const today = (deps.today ?? (() => toISODate(new Date())))();
    return toCallToolResult(await tool.execute(args, { workspace, caller: auth.caller, today }));
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      return toCallToolResult({ ok: false, error: "The access token is no longer valid." });
    }
    const code = (error as { code?: unknown } | null)?.code;
    console.error(`[mcp] ${tool.name} failed`, error instanceof Error ? error.name : "error", code ?? "");
    return toCallToolResult({ ok: false, error: "Something went wrong while reading the workspace." });
  }
}

/** Registers every read-only tool on the server. */
export function registerTools(server: McpServer, deps: ToolDeps): void {
  for (const tool of MCP_TOOLS) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      },
      (args, ctx) => runTool(tool, args, ctx.http?.authInfo, deps),
    );
  }
}
