"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, errorMessage } from "@/features/tasks/lib/api-client";
import type { CreatedToken, CreateTokenInput, PersonalAccessToken } from "../schemas";

export const tokenKeys = { all: ["personal-access-tokens"] as const };

export function useTokens() {
  return useQuery({
    queryKey: tokenKeys.all,
    queryFn: () => apiFetch<PersonalAccessToken[]>("/api/tokens"),
  });
}

/** Not optimistic: the secret only exists in the server response. */
export function useCreateToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTokenInput) =>
      apiFetch<CreatedToken>("/api/tokens", { method: "POST", body: JSON.stringify(input) }),
    onError: (error) => toast.error(`Could not create the token. ${errorMessage(error)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: tokenKeys.all }),
  });
}

export function useRevokeToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/tokens/${id}`, { method: "DELETE" }),
    onSuccess: () => toast.success("Token revoked"),
    onError: (error) => toast.error(`Could not revoke the token. ${errorMessage(error)}`),
    onSettled: () => qc.invalidateQueries({ queryKey: tokenKeys.all }),
  });
}
