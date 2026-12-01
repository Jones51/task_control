import { redirect } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";
import { QueryProvider } from "@/components/query-provider";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  // Defense in depth: the proxy normally redirects before we get here.
  if (!user) redirect("/login");
  return (
    <QueryProvider>
      <AppShell user={user}>{children}</AppShell>
    </QueryProvider>
  );
}
