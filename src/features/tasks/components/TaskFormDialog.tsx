"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMembers, useProjects, useStatuses } from "@/features/lookups/hooks/use-lookups";
import { cn } from "@/lib/utils";
import { taskInputSchema, type Task, type TaskInput } from "@/types/domain";
import { FLAG_COLORS, NATIVE_SELECT_CLASS, PRIORITY_OPTIONS } from "../lib/options";
import { useCreateTask, useUpdateTask } from "../hooks/use-tasks";

type FormValues = z.input<typeof taskInputSchema>;

function toFormValues(task: Task | null): FormValues {
  return {
    title: task?.title ?? "",
    details: task?.details ?? null,
    projectId: task?.project?.id ?? null,
    statusId: task?.status?.id ?? null,
    assigneeIds: task?.assignees.map((a) => a.id) ?? [],
    priority: task?.priority ?? null,
    flagColor: task?.flagColor ?? null,
    deadline: task?.deadline ?? null,
    link: task?.link ?? null,
  };
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create mode. */
  task: Task | null;
}

export function TaskFormDialog({ open, onOpenChange, task }: Props) {
  // The inner form remounts per open/task so defaults always match the target task.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <TaskForm key={task?.id ?? "new"} task={task} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TaskForm({ task, onDone }: { task: Task | null; onDone: () => void }) {
  const { data: members } = useMembers();
  const { data: projects } = useProjects();
  const { data: statuses } = useStatuses();
  const create = useCreateTask();
  const update = useUpdateTask();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, TaskInput>({
    resolver: zodResolver(taskInputSchema),
    defaultValues: toFormValues(task),
  });

  const onSubmit = handleSubmit(async (input) => {
    // Errors are toasted and rolled back inside the hooks; close right away (optimistic).
    if (task) update.mutate({ id: task.id, input });
    else create.mutate(input);
    onDone();
  });

  const nullable = (v: string) => (v === "" ? null : v);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <DialogHeader>
        <DialogTitle>{task ? "Edit task" : "New task"}</DialogTitle>
        <DialogDescription>{task ? "Update the task details." : "Fill in the details of the new task."}</DialogDescription>
      </DialogHeader>

      <Field id="task-title" label="Title" error={errors.title && "Title is required (max 300 characters)."}>
        <Input id="task-title" autoFocus aria-invalid={!!errors.title} aria-describedby={errors.title ? "task-title-error" : undefined} {...register("title")} />
      </Field>

      <Field id="task-details" label="Details" error={errors.details?.message}>
        <Controller
          control={control}
          name="details"
          render={({ field }) => <Textarea id="task-details" rows={3} value={field.value ?? ""} onChange={(e) => field.onChange(nullable(e.target.value))} onBlur={field.onBlur} />}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="task-project" label="Project">
          <Controller
            control={control}
            name="projectId"
            render={({ field }) => (
              <select id="task-project" className={NATIVE_SELECT_CLASS} value={field.value ?? ""} onChange={(e) => field.onChange(nullable(e.target.value))}>
                <option value="">No project</option>
                {projects?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
          />
        </Field>
        <Field id="task-status" label="Status">
          <Controller
            control={control}
            name="statusId"
            render={({ field }) => (
              <select id="task-status" className={NATIVE_SELECT_CLASS} value={field.value ?? ""} onChange={(e) => field.onChange(nullable(e.target.value))}>
                <option value="">No status</option>
                {statuses?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          />
        </Field>
        <Field id="task-priority" label="Priority">
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <select
                id="task-priority"
                className={NATIVE_SELECT_CLASS}
                value={field.value ?? ""}
                onChange={(e) => field.onChange(e.target.value === "" ? null : Number(e.target.value))}
              >
                <option value="">No priority</option>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
          />
        </Field>
        <Field id="task-deadline" label="Deadline" error={errors.deadline && "Enter a valid date."}>
          <Controller
            control={control}
            name="deadline"
            render={({ field }) => <Input id="task-deadline" type="date" value={field.value ?? ""} onChange={(e) => field.onChange(nullable(e.target.value))} />}
          />
        </Field>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Assignees</legend>
        <Controller
          control={control}
          name="assigneeIds"
          render={({ field }) => {
            const selected = field.value ?? [];
            return (
              <div className="grid max-h-36 gap-1 overflow-y-auto rounded-lg border p-2 sm:grid-cols-2">
                {members?.length ? (
                  members.map((m) => (
                    <label key={m.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={selected.includes(m.id)}
                        onChange={(e) => field.onChange(e.target.checked ? [...selected, m.id] : selected.filter((id) => id !== m.id))}
                      />
                      {m.name}
                    </label>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No members available.</p>
                )}
              </div>
            );
          }}
        />
        {errors.assigneeIds && (
          <p role="alert" className="text-xs text-destructive">
            Select at most 20 assignees.
          </p>
        )}
      </fieldset>

      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Flag</legend>
        <Controller
          control={control}
          name="flagColor"
          render={({ field }) => (
            <div role="radiogroup" aria-label="Flag color" className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                role="radio"
                aria-checked={field.value === null}
                onClick={() => field.onChange(null)}
                className={cn("h-7 rounded-full border px-2.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50", field.value === null && "border-foreground bg-muted font-medium")}
              >
                None
              </button>
              {FLAG_COLORS.map((c) => {
                const checked = field.value?.toLowerCase() === c.value.toLowerCase();
                return (
                  <button
                    key={c.value}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    aria-label={c.name}
                    title={c.name}
                    onClick={() => field.onChange(c.value)}
                    className={cn("size-7 rounded-full outline-none ring-offset-2 ring-offset-popover focus-visible:ring-3 focus-visible:ring-ring/50", checked ? "ring-2 ring-foreground" : "ring-1 ring-foreground/20")}
                    style={{ backgroundColor: c.value }}
                  />
                );
              })}
            </div>
          )}
        />
      </fieldset>

      <Field id="task-link" label="Link" error={errors.link && "Enter a valid http(s) URL."}>
        <Controller
          control={control}
          name="link"
          render={({ field }) => (
            <Input
              id="task-link"
              type="url"
              inputMode="url"
              placeholder="https://"
              aria-invalid={!!errors.link}
              aria-describedby={errors.link ? "task-link-error" : undefined}
              value={field.value ?? ""}
              onChange={(e) => field.onChange(nullable(e.target.value.trim()))}
              onBlur={field.onBlur}
            />
          )}
        />
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {task ? "Save changes" : "Create task"}
        </Button>
      </DialogFooter>
    </form>
  );
}
