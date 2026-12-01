"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lookupKeys } from "@/features/lookups/hooks/use-lookups";
import type { Member, Project, Status, Task, TaskInput } from "@/types/domain";
import { apiFetch, errorMessage } from "../lib/api-client";

export const taskKeys = { all: ["tasks"] as const };

export function useTasks() {
  return useQuery({ queryKey: taskKeys.all, queryFn: () => apiFetch<Task[]>("/api/tasks") });
}

interface Lookups {
  members?: Member[];
  projects?: Project[];
  statuses?: Status[];
}

/** Builds a Task from form input, resolving lookups from the query cache (for optimistic UI). */
function materialize(input: TaskInput, base: Pick<Task, "id" | "createdAt" | "updatedAt">, l: Lookups): Task {
  const project = l.projects?.find((p) => p.id === input.projectId);
  const status = l.statuses?.find((s) => s.id === input.statusId);
  return {
    ...base,
    title: input.title,
    details: input.details,
    project: project ? { id: project.id, name: project.name } : null,
    status: status ? { id: status.id, name: status.name, category: status.category } : null,
    assignees: (l.members ?? []).filter((m) => input.assigneeIds.includes(m.id)).map((m) => ({ id: m.id, name: m.name })),
    priority: input.priority,
    flagColor: input.flagColor,
    deadline: input.deadline,
    link: input.link,
  };
}

function useOptimistic() {
  const qc = useQueryClient();
  return {
    qc,
    async begin() {
      await qc.cancelQueries({ queryKey: taskKeys.all });
      return { previous: qc.getQueryData<Task[]>(taskKeys.all) };
    },
    lookups(): Lookups {
      return {
        members: qc.getQueryData<Member[]>(lookupKeys.members),
        projects: qc.getQueryData<Project[]>(lookupKeys.projects),
        statuses: qc.getQueryData<Status[]>(lookupKeys.statuses),
      };
    },
    rollback(previous: Task[] | undefined, message: string, error: unknown) {
      if (previous) qc.setQueryData(taskKeys.all, previous);
      toast.error(`${message} ${errorMessage(error)}`);
    },
    settle() {
      return qc.invalidateQueries({ queryKey: taskKeys.all });
    },
  };
}

export function useCreateTask() {
  const o = useOptimistic();
  return useMutation({
    mutationFn: (input: TaskInput) => apiFetch<Task>("/api/tasks", { method: "POST", body: JSON.stringify(input) }),
    onMutate: async (input) => {
      const ctx = await o.begin();
      const now = new Date().toISOString();
      const temp = materialize(input, { id: `temp-${crypto.randomUUID()}`, createdAt: now, updatedAt: now }, o.lookups());
      o.qc.setQueryData<Task[]>(taskKeys.all, (old) => [temp, ...(old ?? [])]);
      return ctx;
    },
    onSuccess: () => toast.success("Task created"),
    onError: (e, _v, ctx) => o.rollback(ctx?.previous, "Could not create the task.", e),
    onSettled: o.settle,
  });
}

export function useUpdateTask() {
  const o = useOptimistic();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TaskInput }) =>
      apiFetch<Task>(`/api/tasks/${id}`, { method: "PUT", body: JSON.stringify(input) }),
    onMutate: async ({ id, input }) => {
      const ctx = await o.begin();
      const lookups = o.lookups();
      o.qc.setQueryData<Task[]>(taskKeys.all, (old) =>
        (old ?? []).map((t) =>
          t.id === id ? materialize(input, { id, createdAt: t.createdAt, updatedAt: new Date().toISOString() }, lookups) : t,
        ),
      );
      return ctx;
    },
    onSuccess: () => toast.success("Task updated"),
    onError: (e, _v, ctx) => o.rollback(ctx?.previous, "Could not update the task.", e),
    onSettled: o.settle,
  });
}

export function useDeleteTask() {
  const o = useOptimistic();
  return useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/api/tasks/${id}`, { method: "DELETE" }),
    onMutate: async (id) => {
      const ctx = await o.begin();
      o.qc.setQueryData<Task[]>(taskKeys.all, (old) => (old ?? []).filter((t) => t.id !== id));
      return ctx;
    },
    onSuccess: () => toast.success("Task deleted"),
    onError: (e, _v, ctx) => o.rollback(ctx?.previous, "Could not delete the task.", e),
    onSettled: o.settle,
  });
}
