"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCreateToken, useRevokeToken, useTokens } from "../hooks/use-tokens";
import { claudeCodeCommand, relativeTime } from "../lib/format";
import { createTokenInputSchema, type PersonalAccessToken } from "../schemas";

/** Settings → API tokens: create, list and revoke personal access tokens for the MCP endpoint. */
export function ApiTokensTab() {
  const query = useTokens();
  const revoke = useRevokeToken();
  const [revoking, setRevoking] = useState<PersonalAccessToken | null>(null);
  const [secret, setSecret] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="space-y-1 text-sm text-muted-foreground">
        <p>
          Personal access tokens let Claude Code or Claude Desktop read this workspace as you through the MCP endpoint
          (<code className="rounded bg-muted px-1 py-0.5 text-xs">/api/mcp</code>). Access is read-only.
        </p>
        <p>Treat a token like a password. Revoke it if it leaks or you stop using it.</p>
      </div>

      <CreateTokenForm onCreated={setSecret} />

      {query.isPending ? (
        <div className="space-y-2" role="status" aria-label="Loading tokens">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-11 w-full" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load tokens"
          description={query.error.message}
          action={
            <Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>
              Try again
            </Button>
          }
        />
      ) : query.data.length === 0 ? (
        <EmptyState icon={KeyRound} title="No tokens yet" description="Create a token to connect Claude to Task Control." />
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table className="min-w-[36rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Token</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {query.data.map((token) => (
                <TableRow key={token.id} className={token.revokedAt ? "text-muted-foreground" : undefined}>
                  <TableCell className="font-medium">{token.name}</TableCell>
                  <TableCell>
                    <code className="text-xs">{token.prefix}…</code>
                  </TableCell>
                  <TableCell>{relativeTime(token.createdAt)}</TableCell>
                  <TableCell>{relativeTime(token.lastUsedAt)}</TableCell>
                  <TableCell>
                    {token.revokedAt ? <Badge variant="outline">Revoked</Badge> : <Badge variant="secondary">Active</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    {!token.revokedAt && (
                      <Button variant="ghost" size="sm" onClick={() => setRevoking(token)} aria-label={`Revoke ${token.name}`}>
                        Revoke
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <NewTokenDialog secret={secret} onClose={() => setSecret(null)} />
      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(open) => !open && setRevoking(null)}
        title="Revoke this token?"
        description={
          revoking ? `"${revoking.name}" stops working immediately. Clients using it will lose access.` : undefined
        }
        confirmLabel="Revoke"
        destructive
        onConfirm={async () => {
          if (revoking) await revoke.mutateAsync(revoking.id);
        }}
      />
    </div>
  );
}

function CreateTokenForm({ onCreated }: { onCreated: (secret: string) => void }) {
  const create = useCreateToken();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = createTokenInputSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid name.");
      return;
    }
    setError(null);
    try {
      const created = await create.mutateAsync(parsed.data);
      setName("");
      onCreated(created.secret);
    } catch {
      // The hook toasts the server message.
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex-1 space-y-1.5">
        <label htmlFor="token-name" className="sr-only">
          Token name
        </label>
        <Input
          id="token-name"
          placeholder="Token name, e.g. Laptop – Claude Code"
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "token-name-error" : undefined}
        />
        {error && (
          <p id="token-name-error" role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
      <Button type="submit" disabled={create.isPending}>
        <KeyRound aria-hidden className="size-4" />
        Create token
      </Button>
    </form>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-start gap-2">
        <code className="min-w-0 flex-1 rounded-md border bg-muted px-2 py-1.5 font-mono text-xs break-all select-all">
          {value}
        </code>
        <Button type="button" variant="outline" size="icon-sm" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </div>
    </div>
  );
}

/** Shows a new token once. Closing the dialog drops the secret from memory. */
function NewTokenDialog({ secret, onClose }: { secret: string | null; onClose: () => void }) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <Dialog open={secret !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Copy your new token</DialogTitle>
          <DialogDescription>
            This is the only time the token is shown. Store it somewhere safe; if you lose it, revoke it and create a new
            one.
          </DialogDescription>
        </DialogHeader>
        {secret && (
          <div className="space-y-4">
            <CopyField label="Token" value={secret} />
            <CopyField label="Claude Code command" value={claudeCodeCommand(origin, secret)} />
          </div>
        )}
        <DialogFooter>
          <Button onClick={onClose}>Done</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
