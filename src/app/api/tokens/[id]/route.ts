import { NextResponse } from "next/server";
import { errorResponse, parseId } from "@/features/lookups/server/http";
import { revokeToken } from "@/features/tokens/server/repository";
import { requireUser } from "@/lib/auth/require-user";

/** DELETE /api/tokens/:id → revokes the token (the row is kept for the audit trail). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  try {
    const id = parseId((await params).id);
    await revokeToken(auth.supabase, id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error, "write");
  }
}
