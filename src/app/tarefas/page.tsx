"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { TarefaComUsuario } from "@/types";

const PRIORIDADE_CORES: Record<string, string> = {
  Alta: "bg-red-100 text-red-700",
  Média: "bg-yellow-100 text-yellow-700",
  Baixa: "bg-green-100 text-green-700",
};

const STATUS_CORES: Record<string, string> = {
  Pendente: "bg-orange-100 text-orange-700",
  Completa: "bg-emerald-100 text-emerald-700",
};

export default function TarefasPage() {
  const [tarefas, setTarefas] = useState<TarefaComUsuario[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchTarefas() {
    setLoading(true);
    const { data, error } = await supabase
      .from("tarefas")
      .select("*, usuarios(id, nome)")
      .order("criado_em", { ascending: false });

    if (error) {
      console.error("Erro ao buscar tarefas:", error);
    } else {
      setTarefas((data as TarefaComUsuario[]) || []);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja excluir esta tarefa?")) return;

    const { error } = await supabase.from("tarefas").delete().eq("id", id);
    if (error) {
      alert("Erro ao excluir tarefa: " + error.message);
    } else {
      fetchTarefas();
    }
  }

  useEffect(() => {
    fetchTarefas();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Controle de Tarefas</h1>
        <Link
          href="/tarefas/nova"
          className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
        >
          + Nova Tarefa
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Carregando...</div>
      ) : tarefas.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">Nenhuma tarefa cadastrada.</p>
          <Link
            href="/tarefas/nova"
            className="text-blue-500 hover:underline mt-2 inline-block"
          >
            Criar primeira tarefa
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {tarefas.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
              style={
                t.cor_flag
                  ? { borderLeft: `4px solid ${t.cor_flag}` }
                  : undefined
              }
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {t.nome_da_tarefa}
                    </h2>
                    {t.prioridade && (
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          PRIORIDADE_CORES[t.prioridade] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {t.prioridade}
                      </span>
                    )}
                    {t.status && (
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          STATUS_CORES[t.status] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {t.status}
                      </span>
                    )}
                  </div>

                  {t.detalhes && (
                    <p className="text-gray-600 text-sm mb-2">{t.detalhes}</p>
                  )}

                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    {t.usuarios && (
                      <span>👤 {t.usuarios.nome}</span>
                    )}
                    {t.deadline && (
                      <span>
                        📅 {new Date(t.deadline + "T00:00:00").toLocaleDateString("pt-BR")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 ml-4">
                  <Link
                    href={`/tarefas/${t.id}/editar`}
                    className="text-blue-500 hover:text-blue-700 text-sm font-medium"
                  >
                    Editar
                  </Link>
                  <button
                    onClick={() => handleDelete(t.id)}
                    className="text-red-500 hover:text-red-700 text-sm font-medium"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
