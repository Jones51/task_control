import { QueryProvider } from "@/components/query-provider";

// TODO(orchestrator): hoist QueryProvider into a shared layout once other pages need it.
export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
