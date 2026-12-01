"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { projectInputSchema, type ProjectInput } from "@/features/lookups/server/schemas";
import type { Project } from "@/types/domain";
import { useCreateProject, useUpdateProject } from "../hooks/use-lookup-mutations";
import { FormField } from "./LookupPrimitives";

type FormValues = z.input<typeof projectInputSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create mode. */
  project: Project | null;
}

export function ProjectFormDialog({ open, onOpenChange, project }: Props) {
  // The inner form remounts per open/project so defaults always match the target row.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <ProjectForm key={project?.id ?? "new"} project={project} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm({ project, onDone }: { project: Project | null; onDone: () => void }) {
  const create = useCreateProject();
  const update = useUpdateProject();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, ProjectInput>({
    resolver: zodResolver(projectInputSchema),
    defaultValues: { name: project?.name ?? "" },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      if (project) await update.mutateAsync({ id: project.id, input });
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
        <DialogTitle>{project ? "Edit project" : "New project"}</DialogTitle>
        <DialogDescription>Projects group tasks. Each task can belong to one project.</DialogDescription>
      </DialogHeader>

      <FormField id="project-name" label="Name" error={errors.name && "Name is required (max 80 characters)."}>
        <Input id="project-name" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "project-name-error" : undefined} {...register("name")} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {project ? "Save changes" : "Add project"}
        </Button>
      </DialogFooter>
    </form>
  );
}
