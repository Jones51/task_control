import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-error";
import { requireUser, type AuthContext } from "./require-user";

export const READ_ONLY_MESSAGE = "This is a read-only demo. Only the workspace owner can make changes.";

/** Whether the signed-in user may write (calls `public.is_editor()`). Errors count as false. */
export async function isEditor(supabase: AuthContext["supabase"]): Promise<boolean> {
  const { data, error } = await supabase.rpc("is_editor");
  return !error && data === true;
}

/** `requireUser()` plus an editor check: 401 when signed out, 403 for read-only viewers. */
export async function requireEditor(): Promise<AuthContext | NextResponse> {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  if (!(await isEditor(auth.supabase))) return apiError("forbidden", READ_ONLY_MESSAGE);
  return auth;
}
