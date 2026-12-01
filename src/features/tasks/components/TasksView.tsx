"use client";

import { useMemo, useState } from "react";
import { useCanEdit } from "@/features/my-tasks/hooks/use-me";
import { AlertTriangle, Download, ListChecks, Plus, SearchX } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toDateStamp } from "../lib/stamp";
import type { Task } from "@/types/domain";
import { useDeleteTask, useTasks } from "../hooks/use-tasks";
import { downloadCsv, tasksToCsv } from "../lib/csv";
import { filterAndSortTasks, hasActiveFilters } from "../lib/filter-sort";
import { useTaskViewStore } from "../store/filters-store";
import { TaskDetailDialog } from "./TaskDetailDialog";
import { TaskFilterBar } from "./TaskFilterBar";
import { TaskFormDialog } from "./TaskFormDialog";
import { TasksTable } from "./TasksTable";

export function TasksView() {
  const { data: tasks, isPending, isError, error, refetch, isFetching } = useTasks();
  const filters = useTaskViewStore((s) => s.filters);
  const sort = useTaskViewStore((s) => s.sort);
  const toggleSort = useTaskViewStore((s) => s.toggleSort);
  const clearFilters = useTaskViewStore((s) => s.clearFilters);
  const del = useDeleteTask();
  const canEdit = useCanEdit();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [detail, setDetail] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  const visible = useMemo(() => filterAndSortTasks(tasks ?? [], filters, sort), [tasks, filters, sort]);
  // Keep the detail dialog in sync with optimistic/refetched data.
  const liveDetail = detail ? (tasks?.find((t) => t.id === detail.id) ?? null) : null;

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(task: Task) {
    setDetail(null);
    setEditing(task);
    setFormOpen(true);
  }

  const total = tasks?.length ?? 0;
  const description = tasks
    ? hasActiveFilters(filters)
      ? `${visible.length} of ${total} tasks`
      : `${total} ${total === 1 ? "task" : "tasks"}`
    : "Every task across projects and teams.";

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Tasks"
        description={description}
        actions={
          <>
            <Button variant="outline" disabled={visible.length === 0} onClick={() => downloadCsv(tasksToCsv(visible), `tasks-${toDateStamp()}.csv`)}>
              <Download aria-hidden className="size-4" />
              Export CSV
            </Button>
            {canEdit && (
              <Button onClick={openCreate}>
                <Plus aria-hidden className="size-4" />
                New task
              </Button>
            )}
          </>
        }
      />

      <TaskFilterBar />

      <div aria-live="polite">
        {isPending ? (
          <div className="space-y-2" role="status" aria-label="Loading tasks">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState
            icon={AlertTriangle}
            title="Could not load tasks"
            description={error instanceof Error ? error.message : undefined}
            action={
              <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
                Try again
              </Button>
            }
          />
        ) : total === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            description={canEdit ? "Create your first task to get started." : "No tasks have been created yet."}
            action={
              canEdit ? (
                <Button onClick={openCreate}>
                  <Plus aria-hidden className="size-4" />
                  New task
                </Button>
              ) : undefined
            }
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="No tasks match your filters"
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <TasksTable tasks={visible} sort={sort} onSort={toggleSort} onOpen={setDetail} onEdit={openEdit} onDelete={setDeleting} />
        )}
      </div>

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
      <TaskDetailDialog task={liveDetail} onOpenChange={(o) => !o && setDetail(null)} onEdit={openEdit} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this task?"
        description={deleting ? `"${deleting.title}" will be permanently deleted.` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleting) await del.mutateAsync(deleting.id);
        }}
      />
    </div>
  );
}
