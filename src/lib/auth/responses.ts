import { NextResponse } from "next/server";
import type { LoginErrorCode } from "@/lib/auth/login-errors";

/** Responses that set or clear auth cookies must never be cached. */
export const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
  Expires: "0",
  Pragma: "no-cache",
} as const;

/** 303 redirect (always followed with GET) that is never cached. */
export function noStoreRedirect(url: URL): NextResponse {
  const response = NextResponse.redirect(url, 303);
  Object.entries(NO_STORE_HEADERS).forEach(([key, value]) => response.headers.set(key, value));
  return response;
}

/** URL of the login page with an error code and, when useful, the `next` path. */
export function loginUrl(base: string | URL, error?: LoginErrorCode, next?: string): URL {
  const url = new URL("/login", base);
  if (error) url.searchParams.set("error", error);
  if (next && next !== "/") url.searchParams.set("next", next);
  return url;
}
