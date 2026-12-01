import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env";
import { isAuthPath, isPublicPath, safeNextPath } from "@/lib/auth/redirect";

/**
 * Refreshes the Supabase session for a request and applies route protection.
 * Called from `src/proxy.ts`.
 *
 * - `/auth/*` passes through untouched (route handlers manage the session).
 * - `/api/*` gets its session refreshed but is never redirected; API routes
 *   answer 401 themselves through `requireUser()`.
 * - Signed-out page requests go to `/login?next=<path>`.
 * - Signed-in requests to `/login` go to `next` (or `/`).
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (pathname === "/auth" || pathname.startsWith("/auth/")) {
    return NextResponse.next({ request });
  }

  const env = publicEnv();
  let response = NextResponse.next({ request });
  // Cache headers sent by Supabase when it writes auth cookies, so CDNs never
  // cache a response that carries a session.
  let cacheHeaders: Record<string, string> = {};

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Update the request so Server Components / Route Handlers rendered
        // after the proxy see the refreshed tokens...
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        // ...and the response so the browser stores them.
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        cacheHeaders = { ...cacheHeaders, ...headers };
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not run code between createServerClient and getClaims(): it is what
  // refreshes an expiring session. getClaims() verifies the JWT signature
  // (locally with asymmetric keys, otherwise against the Auth server).
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (pathname === "/api" || pathname.startsWith("/api/")) {
    return response;
  }

  if (!signedIn && !isAuthPath(pathname) && !isPublicPath(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    const next = `${pathname}${request.nextUrl.search}`;
    if (next !== "/") loginUrl.searchParams.set("next", next);
    return redirectWithSession(loginUrl, response, cacheHeaders);
  }

  if (signedIn && (pathname === "/login" || pathname.startsWith("/login/"))) {
    const target = new URL(safeNextPath(request.nextUrl.searchParams.get("next")), request.url);
    return redirectWithSession(target, response, cacheHeaders);
  }

  return response;
}

/** A redirect that keeps any cookies and cache headers Supabase just set. */
function redirectWithSession(
  url: URL,
  sessionResponse: NextResponse,
  cacheHeaders: Record<string, string>,
): NextResponse {
  const redirect = NextResponse.redirect(url);
  sessionResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  Object.entries(cacheHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
  return redirect;
}
