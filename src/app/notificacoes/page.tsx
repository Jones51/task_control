"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { TarefaComUsuario } from "@/types";

interface UsuarioComTarefas {
  id: string;
  nome: string;
  email: string;
  tarefas: TarefaComUsuario[];
}

export default function NotificacoesPage() {
  const [usuariosComTarefas, setUsuariosComTarefas] = useState<
    UsuarioComTarefas[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState<Record<string, boolean>>({});
  const [mensagens, setMensagens] = useState<
    Record<string, { tipo: "sucesso" | "erro"; texto: string }>
  >({});

  async function fetchPendentes() {
    setLoading(true);

    const { data: tarefas, error } = await supabase
      .from("tarefas")
      .select("*, usuarios(id, nome, email)")
      .eq("status", "Pendente")
      .not("responsavel_id", "is", null)
      .order("deadline", { ascending: true });

    if (error) {
      console.error("Erro ao buscar tarefas:", error);
      setLoading(false);
      return;
    }

    // Agrupa tarefas por usuário
    const mapa = new Map<string, UsuarioComTarefas>();

    for (const t of tarefas || []) {
      const u = t.usuarios as { id: string; nome: string; email: string } | null;
      if (!u) continue;

      if (!mapa.has(u.id)) {
        mapa.set(u.id, { id: u.id, nome: u.nome, email: u.email, tarefas: [] });
      }
      mapa.get(u.id)!.tarefas.push(t as TarefaComUsuario);
    }

    setUsuariosComTarefas(Array.from(mapa.values()));
    setLoading(false);
  }

  async function enviarNotificacao(usuario: UsuarioComTarefas) {
    setEnviando((prev) => ({ ...prev, [usuario.id]: true }));
    setMensagens((prev) => {
      const copy = { ...prev };
      delete copy[usuario.id];
      return copy;
    });

    try {
      const res = await fetch("/api/notificacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinatario: { nome: usuario.nome, email: usuario.email },
          tarefas: usuario.tarefas.map((t) => ({
            nome_da_tarefa: t.nome_da_tarefa,
            prioridade: t.prioridade,
            deadline: t.deadline,
            detalhes: t.detalhes,
          })),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setMensagens((prev) => ({
          ...prev,
          [usuario.id]: { tipo: "sucesso", texto: "Email enviado com sucesso!" },
        }));
      } else {
        setMensagens((prev) => ({
          ...prev,
          [usuario.id]: { tipo: "erro", texto: data.error || "Erro ao enviar" },
        }));
      }
    } catch {
      setMensagens((prev) => ({
        ...prev,
        [usuario.id]: { tipo: "erro", texto: "Erro de conexão" },
      }));
    }

    setEnviando((prev) => ({ ...prev, [usuario.id]: false }));
  }

  async function enviarTodos() {
    for (const usuario of usuariosComTarefas) {
      await enviarNotificacao(usuario);
    }
  }

  useEffect(() => {
    fetchPendentes();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">🔔 Notificações</h1>
          <p className="text-gray-500 mt-1">
            Envie emails com tarefas pendentes para os responsáveis
          </p>
        </div>
        {usuariosComTarefas.length > 0 && (
          <button
            onClick={enviarTodos}
            className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
          >
            📧 Enviar para Todos
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Carregando...</div>
      ) : usuariosComTarefas.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">
            Nenhuma tarefa pendente com responsável atribuído.
          </p>
          <Link
            href="/tarefas"
            className="text-blue-500 hover:underline mt-2 inline-block"
          >
            Ir para Tarefas
          </Link>
        </div>
      ) : (
        <div className="grid gap-6">
          {usuariosComTarefas.map((usuario) => (
            <div
              key={usuario.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gray-50">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    👤 {usuario.nome}
                  </h2>
                  <p className="text-sm text-gray-500">{usuario.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  {mensagens[usuario.id] && (
                    <span
                      className={`text-sm font-medium ${
                        mensagens[usuario.id].tipo === "sucesso"
                          ? "text-emerald-600"
                          : "text-red-600"
                      }`}
                    >
                      {mensagens[usuario.id].texto}
                    </span>
                  )}
                  <button
                    onClick={() => enviarNotificacao(usuario)}
                    disabled={enviando[usuario.id]}
                    className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    {enviando[usuario.id] ? "Enviando..." : "📧 Enviar Email"}
                  </button>
                </div>
              </div>

              <div className="p-5">
                <p className="text-sm text-gray-500 mb-3">
                  {usuario.tarefas.length} tarefa(s) pendente(s):
                </p>
                <div className="grid gap-2">
                  {usuario.tarefas.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-gray-900">
                          {t.nome_da_tarefa}
                        </span>
                        {t.prioridade && (
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                              t.prioridade === "Alta"
                                ? "bg-red-100 text-red-700"
                                : t.prioridade === "Média"
                                ? "bg-yellow-100 text-yellow-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {t.prioridade}
                          </span>
                        )}
                      </div>
                      {t.deadline && (
                        <span className="text-sm text-gray-500">
                          📅{" "}
                          {new Date(
                            t.deadline + "T00:00:00"
                          ).toLocaleDateString("pt-BR")}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
