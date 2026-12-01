import { createMcpDbClient } from "@/features/mcp/server/db";
import { createTaskControlMcpHandler } from "@/features/mcp/server/handler";

/**
 * MCP server (Streamable HTTP) for Claude Code / Claude Desktop.
 * Auth: `Authorization: Bearer tc_pat_...` (Settings → API tokens). Read-only.
 * See docs/mcp.md.
 */
const handler = createTaskControlMcpHandler(createMcpDbClient);

export { handler as GET, handler as POST, handler as DELETE };
