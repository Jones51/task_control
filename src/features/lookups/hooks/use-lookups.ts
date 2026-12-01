"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/features/tasks/lib/api-client";
import type { Member, Project, Status } from "@/types/domain";

const STALE = 60_000;

export const lookupKeys = {
  members: ["members"] as const,
  projects: ["projects"] as const,
  statuses: ["statuses"] as const,
};

export function useMembers() {
  return useQuery({ queryKey: lookupKeys.members, queryFn: () => apiFetch<Member[]>("/api/members"), staleTime: STALE });
}

export function useProjects() {
  return useQuery({ queryKey: lookupKeys.projects, queryFn: () => apiFetch<Project[]>("/api/projects"), staleTime: STALE });
}

export function useStatuses() {
  return useQuery({ queryKey: lookupKeys.statuses, queryFn: () => apiFetch<Status[]>("/api/statuses"), staleTime: STALE });
}
