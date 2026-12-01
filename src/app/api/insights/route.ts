import { NextResponse } from "next/server";
import { insightsRequestSchema } from "@/features/insights/schemas";
import { readInsightsConfig } from "@/features/insights/server/config";
import { consumeInsightQuota, getMemberRef, listMemberTasks } from "@/features/insights/server/repository";
import { generateInsights, RateLimitedError } from "@/features/insights/server/service";
import { errorResponse, parseBody } from "@/features/lookups/server/http";
import { apiError } from "@/lib/api-error";
import { isEditor } from "@/lib/auth/require-editor";
import { requireUser } from "@/lib/auth/require-user";
import { toISODate } from "@/lib/dates";

/** POST /api/insights `{ memberId }` → `InsightsResult`. */
export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth instanceof NextResponse) return auth;
  const db = auth.supabase;
  try {
    const { memberId } = await parseBody(request, insightsRequestSchema);
    const member = await getMemberRef(db, memberId);
    const tasks = await listMemberTasks(db, member.id);
    const result = await generateInsights(
      { member, tasks, today: toISODate(new Date()) },
      { config: readInsightsConfig(), canUseLlm: await isEditor(db), consumeQuota: (limit) => consumeInsightQuota(db, limit) },
    );
    return NextResponse.json(result, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof RateLimitedError) return apiError("rate_limited", error.message);
    return errorResponse(error, "read");
  }
}
