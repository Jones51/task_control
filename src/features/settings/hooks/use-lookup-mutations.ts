"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lookupKeys } from "@/features/lookups/hooks/use-lookups";
import type { MemberInput, ProjectInput, StatusInput } from "@/features/lookups/server/schemas";
import { taskKeys } from "@/features/tasks/hooks/use-tasks";
import { apiFetch, errorMessage } from "@/features/tasks/lib/api-client";
import type { Member, Project, Status } from "@/types/domain";

interface Messages {
  success: string;
  failure: string;
}

/**
 * Shared wiring for settings mutations. Not optimistic: the dialog stays busy until the server
 * answers. Lookups also invalidate the task list, because task rows embed member, project and
 * status names. Errors are toasted with the server message (e.g. "...is in use...").
 */
function useLookupMutation<TVars, TData>(
  lookupKey: readonly string[],
  mutationFn: (vars: TVars) => Promise<TData>,
  messages: Messages,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(messages.success),
    onError: (error) => toast.error(`${messages.failure} ${errorMessage(error)}`),
    onSettled: () =>
      Promise.all([qc.invalidateQueries({ queryKey: lookupKey }), qc.invalidateQueries({ queryKey: taskKeys.all })]),
  });
}

const json = (body: unknown) => JSON.stringify(body);

export function useCreateMember() {
  return useLookupMutation(
    lookupKeys.members,
    (input: MemberInput) => apiFetch<Member>("/api/members", { method: "POST", body: json(input) }),
    { success: "Member added", failure: "Could not add the member." },
  );
}

export function useUpdateMember() {
  return useLookupMutation(
    lookupKeys.members,
    ({ id, input }: { id: string; input: MemberInput }) =>
      apiFetch<Member>(`/api/members/${id}`, { method: "PUT", body: json(input) }),
    { success: "Member updated", failure: "Could not update the member." },
  );
}

export function useDeleteMember() {
  return useLookupMutation(
    lookupKeys.members,
    (id: string) => apiFetch<void>(`/api/members/${id}`, { method: "DELETE" }),
    { success: "Member deleted", failure: "Could not delete the member." },
  );
}

export function useCreateProject() {
  return useLookupMutation(
    lookupKeys.projects,
    (input: ProjectInput) => apiFetch<Project>("/api/projects", { method: "POST", body: json(input) }),
    { success: "Project added", failure: "Could not add the project." },
  );
}

export function useUpdateProject() {
  return useLookupMutation(
    lookupKeys.projects,
    ({ id, input }: { id: string; input: ProjectInput }) =>
      apiFetch<Project>(`/api/projects/${id}`, { method: "PUT", body: json(input) }),
    { success: "Project updated", failure: "Could not update the project." },
  );
}

export function useDeleteProject() {
  return useLookupMutation(
    lookupKeys.projects,
    (id: string) => apiFetch<void>(`/api/projects/${id}`, { method: "DELETE" }),
    { success: "Project deleted", failure: "Could not delete the project." },
  );
}

export function useCreateStatus() {
  return useLookupMutation(
    lookupKeys.statuses,
    (input: StatusInput) => apiFetch<Status>("/api/statuses", { method: "POST", body: json(input) }),
    { success: "Status added", failure: "Could not add the status." },
  );
}

export function useUpdateStatus() {
  return useLookupMutation(
    lookupKeys.statuses,
    ({ id, input }: { id: string; input: StatusInput }) =>
      apiFetch<Status>(`/api/statuses/${id}`, { method: "PUT", body: json(input) }),
    { success: "Status updated", failure: "Could not update the status." },
  );
}

export function useDeleteStatus() {
  return useLookupMutation(
    lookupKeys.statuses,
    (id: string) => apiFetch<void>(`/api/statuses/${id}`, { method: "DELETE" }),
    { success: "Status deleted", failure: "Could not delete the status." },
  );
}
