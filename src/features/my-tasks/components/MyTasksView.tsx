"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckSquare, PartyPopper, UserX } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useStatuses } from "@/features/lookups/hooks/use-lookups";
import { TaskDetailDialog } from "@/features/tasks/components/TaskDetailDialog";
import { TaskFormDialog } from "@/features/tasks/components/TaskFormDialog";
import { useTasks, useUpdateTask } from "@/features/tasks/hooks/use-tasks";
import { cn } from "@/lib/utils";
import type { Task, TaskInput } from "@/types/domain";
import { useMe } from "../hooks/use-me";
import { filterGroups, groupMyTasks, type MyTasksFilter } from "../lib/group-tasks";
import { InsightsPanelSlot } from "./InsightsPanelSlot";
import { MyTaskRow } from "./MyTaskRow";

const FILTERS: { value: MyTasksFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "due", label: "Due" },
  { value: "completed", label: "Completed" },
];

function toInput(task: Task, statusId: string): TaskInput {
  return {
    title: task.title,
    details: task.details,
    projectId: task.project?.id ?? null,
    statusId,
    assigneeIds: task.assignees.map((a) => a.id),
    priority: task.priority,
    flagColor: task.flagColor,
    deadline: task.deadline,
    link: task.link,
  };
}

function Loading() {
  return (
    <div className="space-y-2" role="status" aria-label="Loading your tasks">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

export function MyTasksView() {
  const me = useMe();
  const canEdit = me.data?.canEdit === true;
  const tasks = useTasks();
  const statuses = useStatuses();
  const update = useUpdateTask();
  const [filter, setFilter] = useState<MyTasksFilter>("all");
  const [detail, setDetail] = useState<Task | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const member = me.data?.member ?? null;
  const groups = useMemo(() => (member && tasks.data ? groupMyTasks(tasks.data, member.id) : []), [member, tasks.data]);
  const shown = filterGroups(groups, filter);
  const shownCount = shown.reduce((n, g) => n + g.tasks.length, 0);
  const total = groups.reduce((n, g) => n + g.tasks.length, 0);
  const doneStatus = useMemo(
    () => (statuses.data ?? []).filter((s) => s.category === "done").sort((a, b) => a.position - b.position)[0] ?? null,
    [statuses.data],
  );
  const liveDetail = detail ? (tasks.data?.find((t) => t.id === detail.id) ?? null) : null;
  const markDone = doneStatus
    ? (task: Task) => update.mutate({ id: task.id, input: toInput(task, doneStatus.id) })
    : undefined;

  const description = member ? `${total} ${total === 1 ? "task" : "tasks"} assigned to you` : "Tasks assigned to you.";

  let body: React.ReactNode;
  if (me.isPending || (member && tasks.isPending)) {
    body = <Loading />;
  } else if (me.isError || tasks.isError) {
    const err = me.error ?? tasks.error;
    body = (
      <EmptyState
        icon={AlertTriangle}
        title="Could not load your tasks"
        description={err instanceof Error ? err.message : undefined}
        action={
          <Button
            variant="outline"
            onClick={() => {
              void me.refetch();
              void tasks.refetch();
            }}
          >
            Try again
          </Button>
        }
      />
    );
  } else if (!member) {
    body = (
      <EmptyState
        icon={UserX}
        title="Your account is not linked to a team member yet"
        description="Ask an admin to add a member with your email address in Settings, then reload this page."
      />
    );
  } else if (total === 0) {
    body = (
      <EmptyState icon={CheckSquare} title="No tasks assigned to you" description="Tasks assigned to you will show up here." />
    );
  } else {
    body = (
      <div className="space-y-6">
        {shownCount === 0 && <EmptyState icon={PartyPopper} title={filter === "due" ? "Nothing due" : "Nothing completed yet"} />}
        {shown
          .filter((g) => g.tasks.length > 0 || filter === "all")
          .map((g) => {
            const headingId = `group-${g.key}`;
            return (
              <section key={g.key} aria-labelledby={headingId} className="space-y-2">
                <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold">
                  {g.label}
                  <span
                    className={cn(
                      "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground",
                      g.key === "overdue" && g.tasks.length > 0 && "bg-destructive/10 text-destructive",
                    )}
                    aria-label={`${g.tasks.length} ${g.tasks.length === 1 ? "task" : "tasks"}`}
                  >
                    {g.tasks.length}
                  </span>
                </h2>
                {g.tasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nothing here.</p>
                ) : (
                  <ul className="space-y-2">
                    {g.tasks.map((t) => (
                      <MyTaskRow
                        key={t.id}
                        task={t}
                        onOpen={setDetail}
                        onMarkDone={g.key === "completed" || !canEdit ? undefined : markDone}
                        markDonePending={update.isPending && update.variables?.id === t.id}
                      />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Tasks" description={description} />
      {member && <InsightsPanelSlot member={member} />}
      {member && total > 0 && (
        <div role="group" aria-label="Filter tasks" className="inline-flex rounded-lg border p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                filter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      <div aria-live="polite">{body}</div>
      <TaskDetailDialog
        task={liveDetail}
        onOpenChange={(o) => !o && setDetail(null)}
        onEdit={(t) => {
          setDetail(null);
          setEditing(t);
          setFormOpen(true);
        }}
      />
      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
    </div>
  );
}
