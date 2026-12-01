import { ListChecks } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "All Tasks · Task Control" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader title="All Tasks" description="Every task across projects and teams." />
      <EmptyState icon={ListChecks} title="Coming in T6" description="This page is a placeholder until T6 lands." />
    </div>
  );
}
