/**
 * Open-redirect protection for the `next` parameter used by the sign-in flow.
 *
 * Only same-origin relative paths are accepted ("/tasks?view=mine"). Absolute
 * URLs, protocol-relative URLs ("//evil.example"), backslash tricks ("/\evil"),
 * control characters and auth routes (which would loop) fall back to `fallback`.
 */

const PLACEHOLDER_ORIGIN = "http://placeholder.invalid";

export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  // Browsers treat "\" like "/" so "/\evil.example" would become protocol-relative.
  if (raw.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;

  let url: URL;
  try {
    url = new URL(raw, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
  if (isAuthPath(url.pathname)) return fallback;

  return `${url.pathname}${url.search}${url.hash}`;
}

/** Routes that belong to the sign-in flow itself; never a useful post-login target. */
export function isAuthPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/")
  );
}

/**
 * True when a state-changing request comes from our own site. A missing
 * `Origin` header (same-origin GET-like navigations, older clients) is allowed;
 * SameSite=Lax cookies already keep cross-site POSTs unauthenticated.
 */
export function isSameOriginRequest(origin: string | null, host: string | null): boolean {
  if (!origin) return true;
  if (!host) return false;
  try {
    return new URL(origin).host === host.split(",")[0].trim();
  } catch {
    return false;
  }
}

/** Pages anyone can open without signing in (e.g. the privacy policy). */
export const PUBLIC_PATHS = ["/privacy"] as const;

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
