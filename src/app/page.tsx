import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">
        📋 Gerenciador de Tarefas
      </h1>
      <p className="text-gray-500 text-lg mb-12 text-center max-w-md">
        Organize suas tarefas e gerencie seus usuários de forma simples e
        prática.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-lg">
        <Link
          href="/tarefas"
          className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-300 transition-all text-center group"
        >
          <div className="text-4xl mb-3">✅</div>
          <h2 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
            Tarefas
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Criar, editar e gerenciar tarefas
          </p>
        </Link>

        <Link
          href="/usuarios"
          className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-lg hover:border-blue-300 transition-all text-center group"
        >
          <div className="text-4xl mb-3">👥</div>
          <h2 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
            Usuários
          </h2>
          <p className="text-gray-500 text-sm mt-1">
            Gerenciar usuários cadastrados
          </p>
        </Link>
      </div>
    </div>
  );
}
