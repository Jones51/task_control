"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Usuario } from "@/types";

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchUsuarios() {
    setLoading(true);
    const { data, error } = await supabase
      .from("usuarios")
      .select("*")
      .order("criado_em", { ascending: false });

    if (error) {
      console.error("Erro ao buscar usuários:", error);
    } else {
      setUsuarios(data || []);
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja excluir este usuário?")) return;

    const { error } = await supabase.from("usuarios").delete().eq("id", id);
    if (error) {
      alert("Erro ao excluir usuário: " + error.message);
    } else {
      fetchUsuarios();
    }
  }

  useEffect(() => {
    fetchUsuarios();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Usuários</h1>
        <Link
          href="/usuarios/novo"
          className="bg-blue-500 hover:bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium transition-colors"
        >
          + Novo Usuário
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Carregando...</div>
      ) : usuarios.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">Nenhum usuário cadastrado.</p>
          <Link
            href="/usuarios/novo"
            className="text-blue-500 hover:underline mt-2 inline-block"
          >
            Cadastrar primeiro usuário
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">
                  Nome
                </th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">
                  Email
                </th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-600">
                  Criado em
                </th>
                <th className="text-right px-6 py-3 text-sm font-semibold text-gray-600">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {usuarios.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {u.nome}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{u.email}</td>
                  <td className="px-6 py-4 text-gray-500 text-sm">
                    {u.criado_em
                      ? new Date(u.criado_em).toLocaleDateString("pt-BR")
                      : "—"}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Link
                      href={`/usuarios/${u.id}/editar`}
                      className="text-blue-500 hover:text-blue-700 text-sm font-medium"
                    >
                      Editar
                    </Link>
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="text-red-500 hover:text-red-700 text-sm font-medium"
                    >
                      Excluir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
