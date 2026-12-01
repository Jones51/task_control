"use client";

import { PageHeader } from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiTokensTab } from "@/features/tokens/components/ApiTokensTab";
import { MembersTab } from "./MembersTab";
import { ProjectsTab } from "./ProjectsTab";
import { StatusesTab } from "./StatusesTab";

export function SettingsView() {
  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Members, projects and statuses used across tasks." />

      <Tabs defaultValue="members" className="gap-6">
        <TabsList>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
          <TabsTrigger value="statuses">Statuses</TabsTrigger>
          <TabsTrigger value="api-tokens">API tokens</TabsTrigger>
        </TabsList>
        <TabsContent value="members">
          <MembersTab />
        </TabsContent>
        <TabsContent value="projects">
          <ProjectsTab />
        </TabsContent>
        <TabsContent value="statuses">
          <StatusesTab />
        </TabsContent>
        <TabsContent value="api-tokens">
          <ApiTokensTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
