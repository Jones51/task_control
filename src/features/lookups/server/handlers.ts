import { NextResponse } from "next/server";
import type { z } from "zod";
import { requireEditor } from "@/lib/auth/require-editor";
import { requireUser, type AuthContext } from "@/lib/auth/require-user";
import { errorResponse, parseBody, parseId } from "./http";

export type Db = AuthContext["supabase"];

/** Repository shape shared by members, projects and statuses. */
export interface LookupRepository<T, I> {
  list(db: Db): Promise<T[]>;
  create(db: Db, input: I): Promise<T>;
  update(db: Db, id: string, input: I): Promise<T>;
  remove(db: Db, id: string): Promise<void>;
}

type ItemContext = { params: Promise<{ id: string }> };

/** GET (list) and POST (create) handlers for a lookup collection. */
export function lookupCollectionHandlers<T, S extends z.ZodType>(repo: LookupRepository<T, z.output<S>>, schema: S) {
  return {
    async GET() {
      const auth = await requireUser();
      if (auth instanceof NextResponse) return auth;
      try {
        return NextResponse.json(await repo.list(auth.supabase));
      } catch (error) {
        return errorResponse(error, "read");
      }
    },
    async POST(request: Request) {
      const auth = await requireEditor();
      if (auth instanceof NextResponse) return auth;
      try {
        const input = await parseBody(request, schema);
        return NextResponse.json(await repo.create(auth.supabase, input), { status: 201 });
      } catch (error) {
        return errorResponse(error, "write");
      }
    },
  };
}

/** PUT (update) and DELETE handlers for a single lookup row. */
export function lookupItemHandlers<T, S extends z.ZodType>(repo: LookupRepository<T, z.output<S>>, schema: S) {
  return {
    async PUT(request: Request, { params }: ItemContext) {
      const auth = await requireEditor();
      if (auth instanceof NextResponse) return auth;
      try {
        const id = parseId((await params).id);
        const input = await parseBody(request, schema);
        return NextResponse.json(await repo.update(auth.supabase, id, input));
      } catch (error) {
        return errorResponse(error, "write");
      }
    },
    async DELETE(_request: Request, { params }: ItemContext) {
      const auth = await requireEditor();
      if (auth instanceof NextResponse) return auth;
      try {
        const id = parseId((await params).id);
        await repo.remove(auth.supabase, id);
        return new NextResponse(null, { status: 204 });
      } catch (error) {
        return errorResponse(error, "delete");
      }
    },
  };
}
