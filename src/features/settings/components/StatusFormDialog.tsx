"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { statusInputSchema, type StatusInput } from "@/features/lookups/server/schemas";
import { NATIVE_SELECT_CLASS } from "@/features/tasks/lib/options";
import type { Status } from "@/types/domain";
import { useCreateStatus, useUpdateStatus } from "../hooks/use-lookup-mutations";
import { STATUS_CATEGORY_OPTIONS } from "../lib/status-options";
import { FormField } from "./LookupPrimitives";

type FormValues = z.input<typeof statusInputSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create mode. */
  status: Status | null;
  /** Position pre-filled for new statuses. */
  nextPosition: number;
}

export function StatusFormDialog({ open, onOpenChange, status, nextPosition }: Props) {
  // The inner form remounts per open/status so defaults always match the target row.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <StatusForm key={status?.id ?? "new"} status={status} nextPosition={nextPosition} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function StatusForm({ status, nextPosition, onDone }: { status: Status | null; nextPosition: number; onDone: () => void }) {
  const create = useCreateStatus();
  const update = useUpdateStatus();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, StatusInput>({
    resolver: zodResolver(statusInputSchema),
    defaultValues: {
      name: status?.name ?? "",
      category: status?.category ?? "todo",
      position: status?.position ?? nextPosition,
    },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      if (status) await update.mutateAsync({ id: status.id, input });
      else await create.mutateAsync(input);
      onDone();
    } catch {
      // The hook has already toasted the server message; keep the dialog open to retry.
    }
  });

  const busy = isSubmitting || create.isPending || update.isPending;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <DialogHeader>
        <DialogTitle>{status ? "Edit status" : "New status"}</DialogTitle>
        <DialogDescription>The category, not the name, decides whether a task counts as done or blocked.</DialogDescription>
      </DialogHeader>

      <FormField id="status-name" label="Name" error={errors.name && "Name is required (max 40 characters)."}>
        <Input id="status-name" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "status-name-error" : undefined} {...register("name")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="status-category" label="Category" error={errors.category && "Choose a category."}>
          <select id="status-category" className={NATIVE_SELECT_CLASS} {...register("category")}>
            {STATUS_CATEGORY_OPTIONS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="status-position" label="Position" error={errors.position && "Enter a whole number."}>
          <Input
            id="status-position"
            type="number"
            step={1}
            aria-invalid={!!errors.position}
            aria-describedby={errors.position ? "status-position-error" : undefined}
            {...register("position", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {status ? "Save changes" : "Add status"}
        </Button>
      </DialogFooter>
    </form>
  );
}
