"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useCanEdit } from "@/features/my-tasks/hooks/use-me";
import { AlertTriangle, Pencil, Plus, Trash2, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface LookupSectionProps<T> {
  /** Singular noun, e.g. "member". */
  noun: string;
  /** Plural noun, e.g. "members". */
  plural: string;
  icon: LucideIcon;
  /** One-line explanation shown in the empty state. */
  emptyDescription: string;
  query: UseQueryResult<T[], Error>;
  onAdd: () => void;
  /** Renders the table for loaded, non-empty data. */
  children: (items: T[]) => React.ReactNode;
}

/** Header (count + Add), loading skeleton, error, empty and loaded states for one settings tab. */
export function LookupSection<T>({ noun, plural, icon, emptyDescription, query, onAdd, children }: LookupSectionProps<T>) {
  const { data, isPending, isError, error, refetch, isFetching } = query;
  const count = data?.length ?? 0;
  const canEdit = useCanEdit();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {data ? `${count} ${count === 1 ? noun : plural}` : " "}
        </p>
        {canEdit && (
          <Button onClick={onAdd} disabled={isPending || isError}>
            <Plus aria-hidden className="size-4" />
            Add {noun}
          </Button>
        )}
      </div>

      {isPending ? (
        <div className="space-y-2" role="status" aria-label={`Loading ${plural}`}>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={AlertTriangle}
          title={`Could not load ${plural}`}
          description={error.message}
          action={
            <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
              Try again
            </Button>
          }
        />
      ) : count === 0 ? (
        <EmptyState
          icon={icon}
          title={`No ${plural} yet`}
          description={emptyDescription}
          action={
            canEdit ? (
              <Button onClick={onAdd}>
                <Plus aria-hidden className="size-4" />
                Add {noun}
              </Button>
            ) : undefined
          }
        />
      ) : (
        children(data)
      )}
    </div>
  );
}

/** Edit and delete icon buttons for a table row. */
export function RowActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete: () => void }) {
  const canEdit = useCanEdit();
  if (!canEdit) return null;
  return (
    <div className="flex justify-end gap-1">
      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${label}`} onClick={onEdit}>
        <Pencil aria-hidden />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${label}`} onClick={onDelete}>
        <Trash2 aria-hidden />
      </Button>
    </div>
  );
}

/** Label, control and inline error for a form field (same markup as the task form). */
export function FormField({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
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
