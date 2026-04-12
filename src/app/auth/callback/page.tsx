"use client";

import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    async function handleAuth() {
      try {
        // Checa se veio code (PKCE flow)
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            console.error("Erro ao trocar code:", error.message);
            window.location.href = "/login";
            return;
          }
          // Sessão estabelecida — redireciona com hard reload
          window.location.href = "/";
          return;
        }

        // Se não tem code, checa hash fragment (implicit flow)
        // O Supabase client detecta automaticamente
        // Aguarda o processamento
        await new Promise((resolve) => setTimeout(resolve, 500));

        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
          window.location.href = "/";
        } else {
          // Tenta mais uma vez após 1.5s
          await new Promise((resolve) => setTimeout(resolve, 1500));
          const { data: { session: retrySession } } =
            await supabase.auth.getSession();
          window.location.href = retrySession ? "/" : "/login";
        }
      } catch (err) {
        console.error("Erro no callback:", err);
        window.location.href = "/login";
      }
    }

    handleAuth();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="text-4xl mb-4 animate-spin">⏳</div>
        <p className="text-gray-500 text-lg">Autenticando...</p>
      </div>
    </div>
  );
}
