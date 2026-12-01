"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiRequestError, apiFetch, errorMessage } from "@/features/tasks/lib/api-client";
import type { InsightsResult } from "@/types/domain";

/** Calls POST /api/insights for one member. Throws ApiRequestError on failure. */
export function fetchInsights(memberId: string): Promise<InsightsResult> {
  return apiFetch<InsightsResult>("/api/insights", { method: "POST", body: JSON.stringify({ memberId }) });
}

export function insightsErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError && error.code === "rate_limited") {
    return "Insight limit reached. Please try again later.";
  }
  return `Could not generate insights. ${errorMessage(error)}`;
}

/** Mutation that generates insights for a member and toasts on failure. */
export function useInsights(memberId: string) {
  return useMutation({
    mutationFn: () => fetchInsights(memberId),
    onError: (e) => toast.error(insightsErrorMessage(e)),
  });
}
