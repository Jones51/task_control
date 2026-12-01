import { toISODate } from "@/lib/dates";

/** Local "YYYY-MM-DD" stamp for export filenames. */
export function toDateStamp(now: Date = new Date()): string {
  return toISODate(now);
}
