"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export function NavBar() {
  const { user, loading, signOut } = useAuth();

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link
          href="/"
          className="text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors"
        >
          📋 Tarefas
        </Link>

        {!loading && user && (
          <div className="flex items-center gap-6">
            <Link
              href="/tarefas"
              className="text-gray-600 hover:text-blue-600 font-medium transition-colors"
            >
              Tarefas
            </Link>
            <Link
              href="/usuarios"
              className="text-gray-600 hover:text-blue-600 font-medium transition-colors"
            >
              Usuários
            </Link>
            <Link
              href="/notificacoes"
              className="text-gray-600 hover:text-blue-600 font-medium transition-colors"
            >
              🔔 Notificações
            </Link>

            <div className="flex items-center gap-3 ml-2 pl-4 border-l border-gray-200">
              {user.user_metadata?.avatar_url && (
                <img
                  src={user.user_metadata.avatar_url}
                  alt="Avatar"
                  className="w-8 h-8 rounded-full"
                  referrerPolicy="no-referrer"
                />
              )}
              <span className="text-sm text-gray-600 hidden sm:block">
                {user.user_metadata?.full_name || user.email}
              </span>
              <button
                onClick={signOut}
                className="text-sm text-red-500 hover:text-red-700 font-medium transition-colors"
              >
                Sair
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
