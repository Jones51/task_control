import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const siteDesativado = process.env.SITE_DESATIVADO === "true";

  if (siteDesativado) {
    return new NextResponse(
      `<!DOCTYPE html>
      <html lang="pt-BR">
        <head><meta charset="UTF-8"><title>Site em Manutenção</title></head>
        <body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#f8fafc;font-family:system-ui,sans-serif;">
          <div style="text-align:center;">
            <div style="font-size:64px;margin-bottom:16px;">🔧</div>
            <h1 style="color:#1e293b;margin-bottom:8px;">Site em Manutenção</h1>
            <p style="color:#64748b;">Voltamos em breve!</p>
          </div>
        </body>
      </html>`,
      {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Aplica em todas as rotas exceto assets internos
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
