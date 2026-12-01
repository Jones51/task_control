"use client";

// Temporary navigation. T4 replaces it with the sidebar app shell.

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export function NavBar() {
  const { user, loading, signOut } = useAuth();
  if (loading || !user) return null;

  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email;
  const avatar = user.user_metadata?.avatar_url as string | undefined;

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold text-slate-900">
          Task Control
        </Link>
        <div className="flex items-center gap-3">
          {avatar && (
            // eslint-disable-next-line @next/next/no-img-element -- Google avatar host is not configured for next/image yet.
            <img src={avatar} alt="" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
          )}
          <span className="text-sm text-slate-600 hidden sm:block">{name}</span>
          <button onClick={signOut} className="text-sm text-red-600 hover:text-red-700 font-medium">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
