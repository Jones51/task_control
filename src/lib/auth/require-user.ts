import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { apiError } from "@/lib/api-error";
import { createClient } from "@/lib/supabase/server";

export interface AuthContext {
  user: User;
  supabase: Awaited<ReturnType<typeof createClient>>;
}

/**
 * Authenticates a Route Handler request.
 *
 * Returns the signed-in user and a server Supabase client acting as that user
 * (RLS applies), or a 401 `ApiError` response to return as-is:
 *
 * ```ts
 * const auth = await requireUser();
 * if (auth instanceof NextResponse) return auth;
 * const { user, supabase } = auth;
 * ```
 *
 * Uses `getUser()`, which validates the session with the Auth server, so a
 * revoked session is rejected even if its JWT has not expired yet.
 */
export async function requireUser(): Promise<AuthContext | NextResponse> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return apiError("unauthorized", "You must be signed in.");
  }
  return { user: data.user, supabase };
}
