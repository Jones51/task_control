"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { memberInputSchema, type MemberInput } from "@/features/lookups/server/schemas";
import type { Member } from "@/types/domain";
import { useCreateMember, useUpdateMember } from "../hooks/use-lookup-mutations";
import { FormField } from "./LookupPrimitives";

type FormValues = z.input<typeof memberInputSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create mode. */
  member: Member | null;
}

export function MemberFormDialog({ open, onOpenChange, member }: Props) {
  // The inner form remounts per open/member so defaults always match the target row.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <MemberForm key={member?.id ?? "new"} member={member} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function MemberForm({ member, onDone }: { member: Member | null; onDone: () => void }) {
  const create = useCreateMember();
  const update = useUpdateMember();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, MemberInput>({
    resolver: zodResolver(memberInputSchema),
    defaultValues: { name: member?.name ?? "", email: member?.email ?? "" },
  });

  const onSubmit = handleSubmit(async (input) => {
    try {
      if (member) await update.mutateAsync({ id: member.id, input });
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
        <DialogTitle>{member ? "Edit member" : "New member"}</DialogTitle>
        <DialogDescription>Members are the people tasks can be assigned to.</DialogDescription>
      </DialogHeader>

      <FormField id="member-name" label="Name" error={errors.name && "Name is required (max 120 characters)."}>
        <Input id="member-name" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? "member-name-error" : undefined} {...register("name")} />
      </FormField>

      <FormField id="member-email" label="Email" error={errors.email && "Enter a valid email address."}>
        <Input
          id="member-email"
          type="email"
          inputMode="email"
          autoComplete="off"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "member-email-error" : undefined}
          {...register("email")}
        />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {member ? "Save changes" : "Add member"}
        </Button>
      </DialogFooter>
    </form>
  );
}
