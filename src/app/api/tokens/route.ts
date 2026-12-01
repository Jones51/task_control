import { NextResponse } from "next/server";
import { errorResponse, parseBody } from "@/features/lookups/server/http";
import { createTokenInputSchema } from "@/features/tokens/schemas";
import { createToken, listTokens } from "@/features/tokens/server/repository";
import { requireUser } from "@/lib/auth/require-user";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** GET /api/tokens → the caller's personal access tokens (never the secrets). */
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  try {
    return NextResponse.json(await listTokens(auth.supabase), { headers: NO_STORE });
  } catch (error) {
    return errorResponse(error, "read");
  }
}

/** POST /api/tokens `{ name }` → `{ token, secret }`. The secret is returned only here. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  try {
    const { name } = await parseBody(request, createTokenInputSchema);
    return NextResponse.json(await createToken(auth.supabase, name), { status: 201, headers: NO_STORE });
  } catch (error) {
    return errorResponse(error, "write");
  }
}
