import { NextResponse } from "next/server";
import { errorResponse, parseBody } from "@/features/lookups/server/http";
import { createTask, listTasks } from "@/features/tasks/server/repository";
import { requireEditor } from "@/lib/auth/require-editor";
import { requireUser } from "@/lib/auth/require-user";
import { taskInputSchema } from "@/types/domain";

export async function GET() {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  try {
    return NextResponse.json(await listTasks(auth.supabase));
  } catch (error) {
    return errorResponse(error, "read");
  }
}

export async function POST(request: Request) {
  const auth = await requireEditor();
  if (auth instanceof NextResponse) return auth;
  try {
    const input = await parseBody(request, taskInputSchema);
    return NextResponse.json(await createTask(auth.supabase, input), { status: 201 });
  } catch (error) {
    return errorResponse(error, "write");
  }
}
