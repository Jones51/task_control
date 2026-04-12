import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gerenciador de Tarefas",
  description: "CRUD simples para controle de tarefas pessoal",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gray-50">
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link
              href="/"
              className="text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors"
            >
              📋 Tarefas
            </Link>
            <div className="flex gap-6">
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
            </div>
          </div>
        </nav>
        <main className="max-w-5xl mx-auto px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
