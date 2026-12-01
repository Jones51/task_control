/** Display helpers for the API tokens tab. Pure, so they are unit-tested. */

/** `claude mcp add` command for Claude Code. */
export function claudeCodeCommand(origin: string, secret: string): string {
  return `claude mcp add --transport http task-control ${origin}/api/mcp --header "Authorization: Bearer ${secret}"`;
}

/** "Never", "Just now", "5 min ago", "3 h ago", "2 days ago" or a date. */
export function relativeTime(iso: string | null, now: Date = new Date()): string {
  if (!iso) return "Never";
  const then = new Date(iso);
  const seconds = Math.round((now.getTime() - then.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "—";
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return then.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
