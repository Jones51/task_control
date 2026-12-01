"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMembers } from "@/features/lookups/hooks/use-lookups";
import type { Member } from "@/types/domain";
import { useDeleteMember } from "../hooks/use-lookup-mutations";
import { LookupSection, RowActions } from "./LookupPrimitives";
import { MemberFormDialog } from "./MemberFormDialog";

export function MembersTab() {
  const query = useMembers();
  const del = useDeleteMember();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState<Member | null>(null);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(member: Member) {
    setEditing(member);
    setFormOpen(true);
  }

  return (
    <>
      <LookupSection
        noun="member"
        plural="members"
        icon={UserRound}
        emptyDescription="Add the people tasks can be assigned to."
        query={query}
        onAdd={openCreate}
      >
        {(members) => (
          <div className="rounded-xl border">
            <Table className="min-w-[36rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="w-24 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="font-medium">{member.name}</TableCell>
                    <TableCell>{member.email}</TableCell>
                    <TableCell>
                      {member.userId ? (
                        <Badge variant="secondary" title="This member has signed in">
                          Linked
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">Not linked</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <RowActions label={member.name} onEdit={() => openEdit(member)} onDelete={() => setDeleting(member)} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </LookupSection>

      <MemberFormDialog open={formOpen} onOpenChange={setFormOpen} member={editing} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this member?"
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
