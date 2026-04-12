# 📋 Gerenciador de Tarefas

CRUD simples para controle de tarefas pessoal, com gerenciamento de usuários e tarefas, conectado ao Supabase.

## Tecnologias

- **Next.js 15** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase** (PostgreSQL)

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18+ instalado
- Uma conta no [Supabase](https://supabase.com/) com o projeto configurado

## Configuração do Banco de Dados

Execute os seguintes SQLs no Supabase SQL Editor:

```sql
create table public.usuarios (
  id uuid not null default gen_random_uuid(),
  nome text not null,
  email text not null,
  criado_em timestamp with time zone null default now(),
  constraint usuarios_pkey primary key (id),
  constraint usuarios_email_key unique (email)
);

create table public.tarefas (
  id uuid not null default gen_random_uuid(),
  nome_da_tarefa text not null,
  prioridade text null,
  deadline date null,
  detalhes text null,
  cor_flag text null,
  responsavel_id uuid null,
  criado_em timestamp with time zone null default now(),
  constraint tarefas_pkey primary key (id),
  constraint tarefas_responsavel_id_fkey foreign key (responsavel_id) references usuarios (id) on delete set null,
  constraint tarefas_prioridade_check check (
    prioridade = any (array['Baixa'::text, 'Média'::text, 'Alta'::text])
  )
);
```

## Instalação

1. Clone o repositório e entre na pasta do projeto

2. Copie o arquivo de variáveis de ambiente:
   ```bash
   cp .env.local.example .env.local
   ```

3. Edite o `.env.local` com suas credenciais do Supabase:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key_aqui
   ```

4. Instale as dependências:
   ```bash
   npm install
   ```

5. Rode o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```

6. Acesse [http://localhost:3000](http://localhost:3000)

## Estrutura do Projeto

```
src/
├── app/
│   ├── layout.tsx          # Layout principal com navegação
│   ├── page.tsx            # Página inicial
│   ├── globals.css         # Estilos globais
│   ├── tarefas/
│   │   ├── page.tsx        # Listagem de tarefas
│   │   ├── nova/page.tsx   # Criar nova tarefa
│   │   └── [id]/editar/page.tsx  # Editar tarefa
│   └── usuarios/
│       ├── page.tsx        # Listagem de usuários
│       ├── novo/page.tsx   # Criar novo usuário
│       └── [id]/editar/page.tsx  # Editar usuário
├── lib/
│   └── supabase.ts         # Cliente Supabase
└── types/
    └── index.ts            # Tipos TypeScript
```

## Funcionalidades

- ✅ CRUD completo de **Tarefas** (criar, listar, editar, excluir)
- 👥 CRUD completo de **Usuários** (criar, listar, editar, excluir)
- 🎨 Flags coloridas para tarefas
- ⚡ Prioridades (Baixa, Média, Alta)
- 📅 Deadline com data
- 👤 Atribuição de responsável por tarefa
