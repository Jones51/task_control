import type { NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { loginUrl, noStoreRedirect } from "@/lib/auth/responses";
import { createClient } from "@/lib/supabase/server";

/**
 * OAuth callback (PKCE). Google → Supabase → here with `?code=...`.
 * Exchanges the code for a session on the server (cookies are written through
 * `next/headers`), then redirects to the same-origin `next` path.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));

  if (searchParams.get("error")) {
    return noStoreRedirect(loginUrl(request.url, "oauth_denied", next));
  }

  const code = searchParams.get("code");
  if (!code) {
    return noStoreRedirect(loginUrl(request.url, "missing_code", next));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return noStoreRedirect(loginUrl(request.url, "exchange_failed", next));
  }

  return noStoreRedirect(new URL(next, request.url));
}
