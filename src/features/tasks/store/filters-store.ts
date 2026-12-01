import { create } from "zustand";
import { DEFAULT_SORT, EMPTY_FILTERS, type SortColumn, type TaskFilters, type TaskSort } from "../lib/filter-sort";

interface TaskViewState {
  filters: TaskFilters;
  sort: TaskSort;
  setFilter: <K extends keyof TaskFilters>(key: K, value: TaskFilters[K]) => void;
  clearFilters: () => void;
  /** Same column toggles direction; a new column starts ascending. */
  toggleSort: (column: SortColumn) => void;
}

export const useTaskViewStore = create<TaskViewState>((set) => ({
  filters: EMPTY_FILTERS,
  sort: DEFAULT_SORT,
  setFilter: (key, value) => set((s) => ({ filters: { ...s.filters, [key]: value } })),
  clearFilters: () => set({ filters: EMPTY_FILTERS }),
  toggleSort: (column) =>
    set((s) => ({
      sort:
        s.sort.column === column
          ? { column, direction: s.sort.direction === "asc" ? "desc" : "asc" }
          : { column, direction: "asc" },
    })),
}));
