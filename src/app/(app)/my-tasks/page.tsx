import { CheckSquare } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "My Tasks · Task Control" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader title="My Tasks" description="Tasks assigned to you." />
      <EmptyState icon={CheckSquare} title="Coming in T7" description="This page is a placeholder until T7 lands." />
    </div>
  );
}
