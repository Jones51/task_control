import { InsightsPanel } from "@/features/insights/components/InsightsPanel";
import type { Member } from "@/types/domain";

/** Insights panel rendered above the task groups; nothing without a member. */
export function InsightsPanelSlot({ member }: { member: Member | null }): React.ReactNode {
  if (!member) return null;
  return <InsightsPanel memberId={member.id} />;
}
