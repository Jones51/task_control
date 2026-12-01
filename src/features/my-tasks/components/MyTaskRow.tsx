"use client";

import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeadlineCell, FlagDot } from "@/features/tasks/components/TasksTable";
import { priorityLabel } from "@/features/tasks/lib/csv";
import { cn } from "@/lib/utils";
import type { Task } from "@/types/domain";

interface Props {
  task: Task;
  onOpen: (task: Task) => void;
  onMarkDone?: (task: Task) => void;
  markDonePending?: boolean;
}

export function MyTaskRow({ task, onOpen, onMarkDone, markDonePending }: Props) {
  const pending = task.id.startsWith("temp-");
  return (
    <li className={cn("flex items-center gap-2 rounded-lg border bg-card p-2.5", pending && "opacity-60")}>
      <button
        type="button"
        onClick={() => onOpen(task)}
        className="flex min-w-0 flex-1 flex-col gap-1 rounded text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-2">
          <FlagDot color={task.flagColor} />
          <span className="min-w-0 break-words font-medium">{task.title}</span>
        </span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span>{task.project?.name ?? "No project"}</span>
          <DeadlineCell task={task} />
          {task.status && <Badge variant="secondary">{task.status.name}</Badge>}
          {task.priority && <span>{priorityLabel(task.priority)} priority</span>}
        </span>
      </button>
      {onMarkDone && (
        <Button
          variant="outline"
          size="sm"
          disabled={pending || markDonePending}
          aria-label={`Mark "${task.title}" as done`}
          onClick={() => onMarkDone(task)}
        >
          <Check aria-hidden className="size-4" />
          <span className="hidden sm:inline">Mark done</span>
        </Button>
      )}
    </li>
  );
}
