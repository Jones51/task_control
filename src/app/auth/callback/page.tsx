"use client";

// Temporary client-side OAuth callback. T3 moves this to a route handler
// (app/auth/callback/route.ts) that exchanges the code on the server.

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const processed = useRef(false);
  const [message, setMessage] = useState("Signing you in…");

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    (async () => {
      const supabase = createClient();
      const url = new URL(window.location.href);
      const errorDescription = url.searchParams.get("error_description");
      if (errorDescription) {
        setMessage(`Sign-in failed: ${errorDescription}`);
        return;
      }

      const code = url.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setMessage(`Sign-in failed: ${error.message}`);
          return;
        }
      }

      const { data } = await supabase.auth.getSession();
      if (data.session) window.location.replace("/");
      else setMessage("No session was created. Please try again.");
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <p className="text-slate-700 text-lg font-medium">{message}</p>
    </div>
  );
}
