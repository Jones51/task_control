"use client";

import { useState } from "react";
import { FolderKanban } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProjects } from "@/features/lookups/hooks/use-lookups";
import type { Project } from "@/types/domain";
import { useDeleteProject } from "../hooks/use-lookup-mutations";
import { LookupSection, RowActions } from "./LookupPrimitives";
import { ProjectFormDialog } from "./ProjectFormDialog";

export function ProjectsTab() {
  const query = useProjects();
  const del = useDeleteProject();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(project: Project) {
    setEditing(project);
    setFormOpen(true);
  }

  return (
    <>
      <LookupSection
        noun="project"
        plural="projects"
        icon={FolderKanban}
        emptyDescription="Group tasks under projects."
        query={query}
        onAdd={openCreate}
      >
        {(projects) => (
          <div className="rounded-xl border">
            <Table className="min-w-[24rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="w-24 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell>
                      <RowActions label={project.name} onEdit={() => openEdit(project)} onDelete={() => setDeleting(project)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </LookupSection>

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this project?"
        description={deleting ? `"${deleting.name}" will be permanently deleted.` : undefined}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (deleting) await del.mutateAsync(deleting.id);
        }}
      />
    </>
  );
}
