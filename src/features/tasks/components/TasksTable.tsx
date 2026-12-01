"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2 } from "lucide-react";
import { useCanEdit } from "@/features/my-tasks/hooks/use-me";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { deadlineBadge, formatDate } from "@/lib/dates";
import type { Task } from "@/types/domain";
import type { SortColumn, TaskSort } from "../lib/filter-sort";
import { priorityLabel } from "../lib/csv";
import { flagName } from "../lib/options";

const BADGE_CLASS = {
  overdue: "bg-destructive/10 text-destructive",
  today: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  tomorrow: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  soon: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
} as const;

export function FlagDot({ color }: { color: string | null }) {
  if (!color) return <span className="text-muted-foreground" aria-label="No flag">—</span>;
  return (
    <span role="img" aria-label={`${flagName(color)} flag`} title={`${flagName(color)} flag`} className="inline-block size-3 rounded-full ring-1 ring-foreground/20" style={{ backgroundColor: color }} />
  );
}

export function DeadlineCell({ task }: { task: Task }) {
  const badge = deadlineBadge(task.deadline, { done: task.status?.category === "done" });
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span>{formatDate(task.deadline)}</span>
      {badge && (
        <Badge variant="outline" className={cn("border-transparent", BADGE_CLASS[badge.kind])}>
          {badge.label}
        </Badge>
      )}
    </span>
  );
}

function SortHead({ column, label, sort, onSort, className }: { column: SortColumn; label: string; sort: TaskSort; onSort: (c: SortColumn) => void; className?: string }) {
  const active = sort.column === column;
  const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead className={className} aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={() => onSort(column)} className="-ml-1 inline-flex items-center gap-1 rounded px-1 py-0.5 font-medium outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        {label}
        <Icon aria-hidden className={cn("size-3.5", !active && "opacity-40")} />
      </button>
    </TableHead>
  );
}

interface TasksTableProps {
  tasks: Task[];
  sort: TaskSort;
  onSort: (column: SortColumn) => void;
  onOpen: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}

export function TasksTable({ tasks, sort, onSort, onOpen, onEdit, onDelete }: TasksTableProps) {
  const canEdit = useCanEdit();
  return (
    <div className="rounded-xl border">
      <Table className="min-w-[56rem]">
        <TableHeader>
          <TableRow>
            <SortHead column="title" label="Title" sort={sort} onSort={onSort} />
            <SortHead column="project" label="Project" sort={sort} onSort={onSort} />
            <TableHead>Assignees</TableHead>
            <SortHead column="deadline" label="Deadline" sort={sort} onSort={onSort} />
            <SortHead column="status" label="Status" sort={sort} onSort={onSort} />
            <SortHead column="priority" label="Priority" sort={sort} onSort={onSort} />
            <SortHead column="flag" label="Flag" sort={sort} onSort={onSort} />
            <TableHead className="w-24 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const pending = task.id.startsWith("temp-");
            return (
              <TableRow key={task.id} className={cn("cursor-pointer", pending && "opacity-60")} onClick={() => onOpen(task)}>
                <TableCell className="max-w-[22rem] font-medium whitespace-normal">
                  <button
                    type="button"
                    className="rounded text-left outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(task);
                    }}
                  >
                    {task.title}
                  </button>
                </TableCell>
                <TableCell>{task.project?.name ?? "—"}</TableCell>
                <TableCell className="max-w-[14rem] whitespace-normal">{task.assignees.length ? task.assignees.map((a) => a.name).join(", ") : "—"}</TableCell>
                <TableCell>
                  <DeadlineCell task={task} />
                </TableCell>
                <TableCell>{task.status ? <Badge variant="secondary">{task.status.name}</Badge> : "—"}</TableCell>
                <TableCell>{priorityLabel(task.priority) || "—"}</TableCell>
                <TableCell>
                  <FlagDot color={task.flagColor} />
                </TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  {canEdit && (
                    <>
                      <Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
                        <Pencil aria-hidden />
                      </Button>
                      <Button variant="ghost" size="icon-sm" disabled={pending} aria-label={`Delete ${task.title}`} onClick={() => onDelete(task)}>
                        <Trash2 aria-hidden />
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
