import type { AuthInfo } from "@modelcontextprotocol/server";
import { isTokenFormat } from "@/features/tokens/server/token";
import type { RpcClient } from "./db";
import type { MemberRef } from "./workspace";

export const MCP_SCOPE = "tasks:read";

/** What the tools need to know about the caller, kept in `AuthInfo.extra`. */
export interface McpCaller {
  userId: string;
  tokenId: string;
  member: MemberRef | null;
}

interface AuthenticateRow {
  userId: string;
  tokenId: string;
  member: MemberRef | null;
}

/**
 * `verifyToken` for `withMcpAuth`. Returns `AuthInfo` for a valid, unrevoked
 * personal access token and `undefined` otherwise (withMcpAuth answers 401).
 *
 * - Malformed tokens are rejected without a database round trip.
 * - The raw token goes only to the `mcp_authenticate` RPC, which hashes and
 *   looks it up; it is never logged. Database errors are logged without it.
 */
export async function verifyPersonalAccessToken(
  db: RpcClient,
  bearerToken: string | undefined,
): Promise<AuthInfo | undefined> {
  if (!isTokenFormat(bearerToken)) return undefined;

  const { data, error } = await db.rpc("mcp_authenticate", { p_token: bearerToken });
  if (error) {
    console.error("[mcp] token verification failed", { code: error.code, message: error.message });
    return undefined;
  }
  if (!data) return undefined;

  const row = data as AuthenticateRow;
  const caller: McpCaller = {
    userId: row.userId,
    tokenId: row.tokenId,
    member: row.member ? { id: row.member.id, name: row.member.name } : null,
  };
  return {
    // The tools re-send the token to `mcp_workspace`, which re-verifies it.
    token: bearerToken,
    clientId: `pat:${caller.tokenId}`,
    scopes: [MCP_SCOPE],
    extra: { caller },
  };
}

/** Reads the caller stored by `verifyPersonalAccessToken`. */
export function callerFromAuthInfo(authInfo: AuthInfo | undefined): { token: string; caller: McpCaller } | null {
  const caller = authInfo?.extra?.caller as McpCaller | undefined;
  if (!authInfo?.token || !caller) return null;
  return { token: authInfo.token, caller };
}
