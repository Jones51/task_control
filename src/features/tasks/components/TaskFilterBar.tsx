"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMembers, useProjects, useStatuses } from "@/features/lookups/hooks/use-lookups";
import { hasActiveFilters } from "../lib/filter-sort";
import { FLAG_COLORS, NATIVE_SELECT_CLASS } from "../lib/options";
import { useTaskViewStore } from "../store/filters-store";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-[9rem] flex-1 flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      {children}
    </label>
  );
}

export function TaskFilterBar() {
  const filters = useTaskViewStore((s) => s.filters);
  const setFilter = useTaskViewStore((s) => s.setFilter);
  const clearFilters = useTaskViewStore((s) => s.clearFilters);
  const { data: statuses } = useStatuses();
  const { data: members } = useMembers();
  const { data: projects } = useProjects();

  return (
    <form role="search" aria-label="Filter tasks" className="space-y-3" onSubmit={(e) => e.preventDefault()}>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search by title, project or assignee"
          placeholder="Search title, project or assignee"
          className="pl-8"
          value={filters.search}
          onChange={(e) => setFilter("search", e.target.value)}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Status">
          <select className={NATIVE_SELECT_CLASS} value={filters.statusId ?? ""} onChange={(e) => setFilter("statusId", e.target.value || null)}>
            <option value="">All statuses</option>
            {statuses?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Assignee">
          <select className={NATIVE_SELECT_CLASS} value={filters.assigneeId ?? ""} onChange={(e) => setFilter("assigneeId", e.target.value || null)}>
            <option value="">Anyone</option>
            {members?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Project">
          <select className={NATIVE_SELECT_CLASS} value={filters.projectId ?? ""} onChange={(e) => setFilter("projectId", e.target.value || null)}>
            <option value="">All projects</option>
            {projects?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Flag">
          <select className={NATIVE_SELECT_CLASS} value={filters.flag ?? ""} onChange={(e) => setFilter("flag", e.target.value || null)}>
            <option value="">Any flag</option>
            <option value="none">No flag</option>
            {FLAG_COLORS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Deadline from">
          <Input type="date" value={filters.deadlineFrom ?? ""} max={filters.deadlineTo ?? undefined} onChange={(e) => setFilter("deadlineFrom", e.target.value || null)} />
        </Field>
        <Field label="Deadline to">
          <Input type="date" value={filters.deadlineTo ?? ""} min={filters.deadlineFrom ?? undefined} onChange={(e) => setFilter("deadlineTo", e.target.value || null)} />
        </Field>
        {hasActiveFilters(filters) && (
          <Button type="button" variant="ghost" onClick={clearFilters}>
            <X aria-hidden className="size-4" />
            Clear filters
          </Button>
        )}
      </div>
    </form>
  );
}
