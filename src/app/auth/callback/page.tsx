"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const processed = useRef(false);
  const [status, setStatus] = useState("Processando autenticação...");
  const [debugInfo, setDebugInfo] = useState("");

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    async function handleAuth() {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        const errorParam = url.searchParams.get("error_description");

        // Se veio erro do Supabase/Google
        if (errorParam) {
          setStatus("Erro na autenticação");
          setDebugInfo(`Erro retornado: ${errorParam}\n\nURL completa: ${window.location.href}`);
          return;
        }

        if (code) {
          setStatus("Trocando código por sessão...");
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            setStatus("Erro ao trocar código");
            setDebugInfo(`Erro: ${error.message}\n\nCode: ${code.substring(0, 20)}...`);
            return;
          }

          if (data.session) {
            setStatus("Sessão criada! Redirecionando...");
            setDebugInfo(`Usuário: ${data.session.user.email}`);
            await new Promise((r) => setTimeout(r, 500));
            window.location.href = "/";
            return;
          }

          setStatus("Sessão não retornada");
          setDebugInfo(JSON.stringify(data, null, 2));
          return;
        }

        // Sem code — tenta ler sessão do hash fragment
        setStatus("Sem code, verificando sessão...");

        // Checa se tem hash com access_token (implicit flow)
        const hash = window.location.hash;
        setDebugInfo(`Hash: ${hash ? hash.substring(0, 50) + "..." : "vazio"}\nSearch: ${url.search || "vazio"}`);

        await new Promise((r) => setTimeout(r, 1000));

        const { data: { session } } = await supabase.auth.getSession();

        if (session) {
          setStatus("Sessão encontrada! Redirecionando...");
          await new Promise((r) => setTimeout(r, 500));
          window.location.href = "/";
        } else {
          setStatus("Nenhuma sessão encontrada");
          setDebugInfo((prev) => prev + "\n\nNenhuma sessão no storage. O login pode ter falhado no Supabase.");
        }
      } catch (err) {
        setStatus("Erro inesperado");
        setDebugInfo(String(err));
      }
    }

    handleAuth();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-lg mx-auto p-6">
        <div className="text-4xl mb-4">⏳</div>
        <p className="text-gray-700 text-lg font-medium mb-2">{status}</p>
        {debugInfo && (
          <pre className="mt-4 text-left bg-gray-100 border border-gray-200 rounded-lg p-4 text-xs text-gray-600 whitespace-pre-wrap break-all">
            {debugInfo}
          </pre>
        )}
      </div>
    </div>
  );
}
