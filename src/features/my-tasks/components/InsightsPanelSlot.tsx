import type { Member } from "@/types/domain";

/**
 * SLOT for the AI insights panel. T9/T10 replace this body with the real
 * panel (rendered above the task groups). Renders nothing for now.
 */
export function InsightsPanelSlot(props: { member: Member }): React.ReactNode {
  void props;
  return null;
}
