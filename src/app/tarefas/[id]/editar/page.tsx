"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Usuario } from "@/types";

type UsuarioOption = Pick<Usuario, "id" | "nome">;

const CORES_FLAG = [
  { label: "Sem cor", value: "" },
  { label: "🔴 Vermelho", value: "#ef4444" },
  { label: "🟠 Laranja", value: "#f97316" },
  { label: "🟡 Amarelo", value: "#eab308" },
  { label: "🟢 Verde", value: "#22c55e" },
  { label: "🔵 Azul", value: "#3b82f6" },
  { label: "🟣 Roxo", value: "#a855f7" },
];

export default function EditarTarefaPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [usuarios, setUsuarios] = useState<UsuarioOption[]>([]);
  const [nomeDaTarefa, setNomeDaTarefa] = useState("");
  const [prioridade, setPrioridade] = useState("");
  const [deadline, setDeadline] = useState("");
  const [detalhes, setDetalhes] = useState("");
  const [corFlag, setCorFlag] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const [status, setStatus] = useState("Pendente");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchData() {
      const [tarefaRes, usuariosRes] = await Promise.all([
        supabase.from("tarefas").select("*").eq("id", id).single(),
        supabase.from("usuarios").select("id, nome").order("nome"),
      ]);

      if (tarefaRes.error) {
        setError("Tarefa não encontrada.");
      } else if (tarefaRes.data) {
        const t = tarefaRes.data;
        setNomeDaTarefa(t.nome_da_tarefa);
        setPrioridade(t.prioridade || "");
        setDeadline(t.deadline || "");
        setDetalhes(t.detalhes || "");
        setCorFlag(t.cor_flag || "");
        setResponsavelId(t.responsavel_id || "");
        setStatus(t.status || "Pendente");
      }

      setUsuarios(usuariosRes.data || []);
      setLoading(false);
    }

    fetchData();
  }, [id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const { error: err } = await supabase
      .from("tarefas")
      .update({
        nome_da_tarefa: nomeDaTarefa,
        prioridade: prioridade || null,
        status: status || "Pendente",
        deadline: deadline || null,
        detalhes: detalhes || null,
        cor_flag: corFlag || null,
        responsavel_id: responsavelId || null,
      })
      .eq("id", id);

    if (err) {
      setError(err.message);
      setSaving(false);
    } else {
      router.push("/tarefas");
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Carregando...</div>;
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <Link
          href="/tarefas"
          className="text-blue-500 hover:text-blue-700 text-sm"
        >
          ← Voltar para Tarefas
        </Link>
      </div>

      <h1 className="text-3xl font-bold text-gray-900 mb-8">Editar Tarefa</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-200 p-6 space-y-5"
      >
        {error && (
          <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nome da Tarefa *
          </label>
          <input
            type="text"
            value={nomeDaTarefa}
            onChange={(e) => setNomeDaTarefa(e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Prioridade
            </label>
            <select
              value={prioridade}
              onChange={(e) => setPrioridade(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value="">Sem prioridade</option>
              <option value="Baixa">Baixa</option>
              <option value="Média">Média</option>
              <option value="Alta">Alta</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          >
            <option value="Pendente">Pendente</option>
            <option value="Completa">Completa</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Responsável
          </label>
          <select
            value={responsavelId}
            onChange={(e) => setResponsavelId(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
          >
            <option value="">Sem responsável</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Cor (flag)
          </label>
          <div className="flex gap-2 flex-wrap">
            {CORES_FLAG.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setCorFlag(c.value)}
                className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                  corFlag === c.value
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Detalhes
          </label>
          <textarea
            value={detalhes}
            onChange={(e) => setDetalhes(e.target.value)}
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            {saving ? "Salvando..." : "Salvar Alterações"}
          </button>
          <Link
            href="/tarefas"
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium transition-colors"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
