"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/features/tasks/lib/api-client";
import type { Member } from "@/types/domain";

export interface MeResponse {
  user: { id: string; email: string | null };
  member: Member | null;
  canEdit: boolean;
}

export const meKey = ["me"] as const;

export function useMe() {
  return useQuery({ queryKey: meKey, queryFn: () => apiFetch<MeResponse>("/api/me"), staleTime: 60_000 });
}

/** False while loading or for read-only viewers, so edit controls never flash. */
export function useCanEdit(): boolean {
  return useMe().data?.canEdit === true;
}
