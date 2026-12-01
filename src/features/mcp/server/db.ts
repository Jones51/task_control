import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { PostgresErrorLike } from "@/features/lookups/server/http";
import { publicEnv } from "@/lib/env";

/** The only database surface the MCP endpoint uses: two SECURITY DEFINER RPCs. */
export interface RpcClient {
  rpc(fn: "mcp_authenticate" | "mcp_workspace", args: { p_token: string }): PromiseLike<{
    data: unknown;
    error: PostgresErrorLike | null;
  }>;
}

/**
 * Supabase client with the publishable key and no session (role `anon`).
 * MCP requests carry no browser cookies, and the app has no service-role key:
 * the personal access token passed to the RPCs is the only credential.
 */
export function createMcpDbClient(): RpcClient {
  const env = publicEnv();
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return { rpc: (fn, args) => client.rpc(fn, args) };
}
