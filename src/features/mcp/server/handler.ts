import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { MCP_SCOPE, verifyPersonalAccessToken } from "./auth";
import type { RpcClient } from "./db";
import { MCP_SERVER_INSTRUCTIONS, registerTools, type ToolDeps } from "./register";

/**
 * Web-standard handler for `/api/mcp`: Streamable HTTP via mcp-handler, with
 * `Authorization: Bearer tc_pat_...` required on every request (401 otherwise).
 */
export function createTaskControlMcpHandler(
  getDb: () => RpcClient,
  options: Omit<ToolDeps, "db"> = {},
): (request: Request) => Promise<Response> {
  const handler = createMcpHandler(
    (server) => {
      registerTools(server, { ...options, db: getDb() });
    },
    {
      serverInfo: { name: "task-control", version: "1.0.0" },
      instructions: MCP_SERVER_INSTRUCTIONS,
    },
  );
  return withMcpAuth(handler, (_req, bearerToken) => verifyPersonalAccessToken(getDb(), bearerToken), {
    required: true,
    requiredScopes: [MCP_SCOPE],
  });
}
