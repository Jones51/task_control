import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { apiError } from "@/lib/api-error";
import { loginUrl, noStoreRedirect } from "@/lib/auth/responses";
import { isSameOriginRequest } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /auth/signout — clears the session and redirects to /login.
 * Use a plain form so it works without JavaScript:
 * `<form action="/auth/signout" method="post"><button>Sign out</button></form>`
 */
export async function POST(request: NextRequest) {
  // Reject cross-site form posts (basic CSRF protection).
  if (
    !isSameOriginRequest(
      request.headers.get("origin"),
      request.headers.get("x-forwarded-host") ?? request.headers.get("host"),
    )
  ) {
    return apiError("forbidden", "Cross-origin sign-out is not allowed.");
  }

  const supabase = await createClient();
  // "local" ends this browser's session only; other devices stay signed in.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    // The Auth server could not be reached; still drop the session cookies.
    const cookieStore = await cookies();
    cookieStore
      .getAll()
      .filter(({ name }) => name.startsWith("sb-"))
      .forEach(({ name }) => cookieStore.delete(name));
  }

  return noStoreRedirect(loginUrl(request.url));
}
