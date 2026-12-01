import type { Insight, Member, Task } from "@/types/domain";

/** Everything a provider needs. Tasks are loaded on the server, never taken from the client. */
export interface InsightContext {
  member: Pick<Member, "id" | "name">;
  /** Tasks assigned to `member`. */
  tasks: Task[];
  /** Reference date, "YYYY-MM-DD". Injected so results are deterministic in tests. */
  today: string;
}

export interface InsightProvider {
  /** Short provider id, reported as `InsightsResult.source`. */
  readonly name: string;
  generate(ctx: InsightContext): Promise<Insight[]>;
}
