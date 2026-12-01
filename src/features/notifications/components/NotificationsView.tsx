"use client";

import { Bell, Check, Copy, Info, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchInsights, insightsErrorMessage } from "@/features/insights/hooks/use-insights";
import { useMembers } from "@/features/lookups/hooks/use-lookups";
import { useTasks } from "@/features/tasks/hooks/use-tasks";
import { errorMessage } from "@/features/tasks/lib/api-client";
import type { Member } from "@/types/domain";
import { PreviewChannel, type RenderedPreview } from "../channels";
import { buildDigest } from "../lib/digest";

type Entry =
  | { memberId: string; name: string; state: "loading" }
  | { memberId: string; name: string; state: "error"; message: string }
  | { memberId: string; name: string; state: "ready"; preview: RenderedPreview };

export function NotificationsView() {
  const members = useMembers();
  const tasks = useTasks();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [running, setRunning] = useState(false);

  const list: Member[] = members.data ?? [];
  const allSelected = list.length > 0 && selected.size === list.length;

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function replace(entry: Entry) {
    setEntries((prev) => prev.map((e) => (e.memberId === entry.memberId ? entry : e)));
  }

  async function generate() {
    const chosen = list.filter((m) => selected.has(m.id));
    if (chosen.length === 0 || !tasks.data) return;
    setRunning(true);
    setEntries(chosen.map((m) => ({ memberId: m.id, name: m.name, state: "loading" as const })));
    const channel = new PreviewChannel();
    // Sequential on purpose: each member consumes insight quota.
    for (const member of chosen) {
      try {
        const result = await fetchInsights(member.id);
        const digest = buildDigest({
          member,
          tasks: tasks.data,
          insights: result.insights,
          insightsSource: result.source,
          now: new Date(),
        });
        await channel.send(digest);
        replace({ memberId: member.id, name: member.name, state: "ready", preview: channel.previews.get(member.id)! });
      } catch (e) {
        toast.error(insightsErrorMessage(e));
        replace({ memberId: member.id, name: member.name, state: "error", message: errorMessage(e) });
      }
    }
    setRunning(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="Preview the daily digest each member would receive." />
      <div role="note" className="flex items-start gap-2 rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 text-sm text-sky-800 dark:text-sky-200">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>Preview only — no emails are sent.</p>
      </div>

      {members.isPending || tasks.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : members.isError || tasks.isError ? (
        <EmptyState icon={Bell} title="Could not load data" description="Reload the page to try again." />
      ) : list.length === 0 ? (
        <EmptyState icon={Bell} title="No members yet" description="Add members in Settings to preview their digests." />
      ) : (
        <section aria-label="Recipients" className="space-y-3 rounded-xl border p-4">
          <label className="flex items-center gap-2 text-sm font-medium">
            <Checkbox
              checked={allSelected}
              indeterminate={selected.size > 0 && !allSelected}
              onCheckedChange={(v) => setSelected(v ? new Set(list.map((m) => m.id)) : new Set())}
            />
            Select all
          </label>
          <ul className="grid gap-2 sm:grid-cols-2">
            {list.map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={selected.has(m.id)} onCheckedChange={(v) => toggle(m.id, Boolean(v))} />
                  <span className="truncate">{m.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{m.email}</span>
                </label>
              </li>
            ))}
          </ul>
          <Button onClick={generate} disabled={running || selected.size === 0}>
            {running && <Loader2 className="animate-spin" />}
            {running ? "Generating…" : "Generate previews"}
          </Button>
        </section>
      )}

      <div className="space-y-6">
        {entries.map((e) => (
          <PreviewCard key={e.memberId} entry={e} />
        ))}
      </div>
    </div>
  );
}

function PreviewCard({ entry }: { entry: Entry }) {
  const [copied, setCopied] = useState(false);

  async function copy(html: string) {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy to the clipboard.");
    }
  }

  return (
    <section aria-label={`Preview for ${entry.name}`} className="space-y-3 rounded-xl border p-4">
      <h2 className="text-sm font-medium">{entry.name}</h2>
      {entry.state === "loading" && <Skeleton className="h-64 w-full" aria-busy="true" />}
      {entry.state === "error" && <p className="text-sm text-destructive">Could not build this digest. {entry.message}</p>}
      {entry.state === "ready" && (
        <>
          <p className="text-sm text-muted-foreground">
            Subject: <span className="text-foreground">{entry.preview.subject}</span>
          </p>
          <Tabs defaultValue="preview">
            <TabsList>
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="html">HTML</TabsTrigger>
            </TabsList>
            <TabsContent value="preview">
              <iframe
                title={`Email preview for ${entry.name}`}
                sandbox=""
                srcDoc={entry.preview.html}
                className="h-[560px] w-full rounded-lg border bg-white"
              />
            </TabsContent>
            <TabsContent value="html" className="space-y-2">
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => copy(entry.preview.html)}>
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy HTML"}
                </Button>
              </div>
              <textarea
                readOnly
                aria-label={`HTML source for ${entry.name}`}
                value={entry.preview.html}
                className="h-[420px] w-full rounded-lg border bg-muted/40 p-3 font-mono text-xs"
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </section>
  );
}
