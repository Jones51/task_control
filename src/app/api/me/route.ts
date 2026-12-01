import { NextResponse } from "next/server";
import { errorResponse, unwrap } from "@/features/lookups/server/http";
import { rowToMember } from "@/features/lookups/server/repositories";
import { isEditor } from "@/lib/auth/require-editor";
import { requireUser } from "@/lib/auth/require-user";

/** GET /api/me → the signed-in user and the team member linked to them (or null). */
export async function GET() {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const { user, supabase } = auth;
  try {
    const row = unwrap(await supabase.from("members").select("*").eq("user_id", user.id).maybeSingle());
    return NextResponse.json({
      user: { id: user.id, email: user.email ?? null },
      canEdit: await isEditor(supabase),
      member: row ? rowToMember(row) : null,
    });
  } catch (error) {
    return errorResponse(error, "read");
  }
}
