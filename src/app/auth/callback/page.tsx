"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "SIGNED_IN" && session) {
          router.push("/");
        }
      }
    );

    // Tenta trocar o code por sessão (PKCE flow)
    const { searchParams } = new URL(window.location.href);
    const code = searchParams.get("code");

    if (code) {
      supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
        if (error) {
          console.error("Erro no callback:", error.message);
          router.push("/login");
        }
      });
    } else {
      // Sem code, talvez hash fragment — o onAuthStateChange vai pegar
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
          router.push("/");
        } else {
          // Aguarda um pouco para o hash ser processado
          setTimeout(() => {
            supabase.auth.getSession().then(({ data: { session } }) => {
              router.push(session ? "/" : "/login");
            });
          }, 1000);
        }
      });
    }

    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-spin">⏳</div>
        <p className="text-gray-500 text-lg">Autenticando...</p>
      </div>
    </div>
  );
}
