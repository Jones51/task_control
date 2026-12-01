"use client";

import { ExternalLink } from "lucide-react";
import { useCanEdit } from "@/features/my-tasks/hooks/use-me";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Task } from "@/types/domain";
import { priorityLabel } from "../lib/csv";
import { DeadlineCell, FlagDot } from "./TasksTable";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] items-start gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

interface Props {
  task: Task | null;
  onOpenChange: (open: boolean) => void;
  onEdit: (task: Task) => void;
}

export function TaskDetailDialog({ task, onOpenChange, onEdit }: Props) {
  const canEdit = useCanEdit();
  return (
    <Dialog open={task !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {task && (
          <>
            <DialogHeader>
              <DialogTitle>{task.title}</DialogTitle>
              <DialogDescription>{task.project?.name ?? "No project"}</DialogDescription>
            </DialogHeader>
            <dl className="space-y-2.5">
              <Row label="Status">{task.status ? <Badge variant="secondary">{task.status.name}</Badge> : "—"}</Row>
              <Row label="Assignees">{task.assignees.length ? task.assignees.map((a) => a.name).join(", ") : "Unassigned"}</Row>
              <Row label="Deadline">{task.deadline ? <DeadlineCell task={task} /> : "—"}</Row>
              <Row label="Priority">{priorityLabel(task.priority) || "—"}</Row>
              <Row label="Flag">
                <FlagDot color={task.flagColor} />
              </Row>
              <Row label="Details">{task.details ? <span className="whitespace-pre-wrap">{task.details}</span> : "—"}</Row>
              <Row label="Link">
                {task.link ? (
                  <a href={task.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">
                    <span className="break-all">{task.link}</span>
                    <ExternalLink aria-hidden className="size-3.5 shrink-0" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  "—"
                )}
              </Row>
            </dl>
            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              {canEdit && <Button onClick={() => onEdit(task)}>Edit</Button>}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
