import type { Metadata } from "next";
import { loginErrorMessage } from "@/lib/auth/login-errors";
import { safeNextPath } from "@/lib/auth/redirect";
import Link from "next/link";
import { GoogleSignInButton } from "./GoogleSignInButton";

export const metadata: Metadata = { title: "Sign in · Task Control" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Signed-in users never reach this page: the proxy redirects them to `next`.
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const error = loginErrorMessage(first(params.error));
  const next = safeNextPath(first(params.next));

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-card text-card-foreground rounded-xl border p-8 w-full max-w-sm text-center shadow-sm">
        <h1 className="text-2xl font-bold mb-2">Task Control</h1>
        <p className="text-muted-foreground text-sm mb-8">Sign in to continue</p>

        {error && (
          <div role="alert" className="bg-destructive/10 text-destructive px-4 py-3 rounded-lg text-sm mb-4">
            {error}
          </div>
        )}

        <GoogleSignInButton next={next} />
        <p className="mt-6 text-xs text-muted-foreground">
          Portfolio demo with fictitious data ·{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy
          </Link>
        </p>
      </div>
    </div>
  );
}
