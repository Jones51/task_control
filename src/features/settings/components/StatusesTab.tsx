"use client";

import { useMemo, useState } from "react";
import { Workflow } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useStatuses } from "@/features/lookups/hooks/use-lookups";
import type { Status } from "@/types/domain";
import { useDeleteStatus } from "../hooks/use-lookup-mutations";
import { nextStatusPosition, statusCategoryLabel } from "../lib/status-options";
import { LookupSection, RowActions } from "./LookupPrimitives";
import { StatusFormDialog } from "./StatusFormDialog";

export function StatusesTab() {
  const query = useStatuses();
  const del = useDeleteStatus();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Status | null>(null);
  const [deleting, setDeleting] = useState<Status | null>(null);
  const nextPosition = useMemo(() => nextStatusPosition(query.data), [query.data]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(status: Status) {
    setEditing(status);
    setFormOpen(true);
  }

  return (
    <>
      <LookupSection
        noun="status"
        plural="statuses"
        icon={Workflow}
        emptyDescription="Statuses describe where a task stands. Each one needs a category."
        query={query}
        onAdd={openCreate}
      >
        {(statuses) => (
          <div className="rounded-xl border">
            <Table className="min-w-[32rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="w-24">Position</TableHead>
                  <TableHead className="w-24 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statuses.map((status) => (
                  <TableRow key={status.id}>
                    <TableCell className="font-medium">{status.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{statusCategoryLabel(status.category)}</Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">{status.position}</TableCell>
                    <TableCell>
                      <RowActions label={status.name} onEdit={() => openEdit(status)} onDelete={() => setDeleting(status)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </LookupSection>

      <StatusFormDialog open={formOpen} onOpenChange={setFormOpen} status={editing} nextPosition={nextPosition} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this status?"
        description={deleting ? `"${deleting.name}" will be permanently deleted. Statuses still used by tasks cannot be deleted.` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleting) await del.mutateAsync(deleting.id);
        }}
      />
    </>
  );
}
