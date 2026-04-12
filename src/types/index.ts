export interface Usuario {
  id: string;
  nome: string;
  email: string;
  criado_em: string | null;
}

export interface Tarefa {
  id: string;
  nome_da_tarefa: string;
  prioridade: "Baixa" | "Média" | "Alta" | null;
  status: "Pendente" | "Completa" | null;
  deadline: string | null;
  detalhes: string | null;
  cor_flag: string | null;
  responsavel_id: string | null;
  criado_em: string | null;
}

export interface TarefaComUsuario extends Tarefa {
  usuarios: Pick<Usuario, "id" | "nome"> | null;
}
