import { Bell } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";

export const metadata = { title: "Notifications · Task Control" };

export default function Page() {
  return (
    <div className="space-y-6">
      <PageHeader title="Notifications" description="Deadline and assignment alerts." />
      <EmptyState icon={Bell} title="Coming in T10" description="This page is a placeholder until T10 lands." />
    </div>
  );
}
