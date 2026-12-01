import { NextResponse } from "next/server";
import { errorResponse, parseBody, parseId } from "@/features/lookups/server/http";
import { deleteTask, getTask, updateTask } from "@/features/tasks/server/repository";
import { requireEditor } from "@/lib/auth/require-editor";
import { requireUser } from "@/lib/auth/require-user";
import { taskInputSchema } from "@/types/domain";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  try {
    return NextResponse.json(await getTask(auth.supabase, parseId((await params).id)));
  } catch (error) {
    return errorResponse(error, "read");
  }
}

export async function PUT(request: Request, { params }: Context) {
  const auth = await requireEditor();
  if (auth instanceof NextResponse) return auth;
  try {
    const id = parseId((await params).id);
    const input = await parseBody(request, taskInputSchema);
    return NextResponse.json(await updateTask(auth.supabase, id, input));
  } catch (error) {
    return errorResponse(error, "write");
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const auth = await requireEditor();
  if (auth instanceof NextResponse) return auth;
  try {
    await deleteTask(auth.supabase, parseId((await params).id));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error, "delete");
  }
}
