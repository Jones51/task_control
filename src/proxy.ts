import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/auth/proxy-session";

/**
 * Runs before every matched request.
 *
 * 1. Maintenance mode: set MAINTENANCE_MODE=true to serve a 503 page.
 * 2. Session refresh and route protection (see `updateSession`).
 *
 * The proxy is a convenience gate, not the security boundary: route handlers
 * call `requireUser()` and RLS protects the data.
 */
export async function proxy(request: NextRequest) {
  if (process.env.MAINTENANCE_MODE === "true") {
    return new NextResponse(MAINTENANCE_HTML, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": "3600" },
    });
  }

  return updateSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

const MAINTENANCE_HTML = `<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Under maintenance · Task Control</title></head>
  <body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#0b0f19;color:#e2e8f0;font-family:system-ui,sans-serif;">
    <div style="text-align:center;padding:24px;">
      <h1 style="margin:0 0 8px;font-size:24px;">Task Control is under maintenance</h1>
      <p style="margin:0;color:#94a3b8;">We'll be back shortly.</p>
    </div>
  </body>
</html>`;
