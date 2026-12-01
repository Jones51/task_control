import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Minimal, serializable view of the signed-in user for UI components. */
export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

/**
 * Signed-in user for Server Components, or null. The proxy already redirects
 * signed-out page requests, so pages can usually treat null as unreachable.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;

  const meta = user.user_metadata ?? {};
  const email = user.email ?? "";
  const name = (meta.full_name as string | undefined) || (meta.name as string | undefined) || email || "Account";
  return { id: user.id, name, email, avatarUrl: (meta.avatar_url as string | undefined) ?? null };
}
