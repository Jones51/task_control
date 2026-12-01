import { Settings } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Settings · Task Control" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Members, projects and statuses." />
      <EmptyState icon={Settings} title="Coming in T8" description="This page is a placeholder until T8 lands." />
    </div>
  );
}
