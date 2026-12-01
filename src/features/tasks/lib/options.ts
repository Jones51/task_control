import type { Priority } from "@/types/domain";

export const FLAG_COLORS = [
  { value: "#EF4444", name: "Red" },
  { value: "#F97316", name: "Orange" },
  { value: "#EAB308", name: "Yellow" },
  { value: "#22C55E", name: "Green" },
  { value: "#3B82F6", name: "Blue" },
  { value: "#A855F7", name: "Purple" },
] as const;

export function flagName(hex: string | null): string {
  if (!hex) return "No flag";
  return FLAG_COLORS.find((c) => c.value.toLowerCase() === hex.toLowerCase())?.name ?? hex;
}

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 1, label: "High" },
  { value: 2, label: "Medium" },
  { value: 3, label: "Low" },
];

/** Shared look for native <select> elements, matching the Input primitive. */
export const NATIVE_SELECT_CLASS =
  "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30 dark:[&>option]:bg-popover";
