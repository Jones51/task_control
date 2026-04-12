# 📋 Gerenciador de Tarefas

Sistema completo para controle de tarefas pessoal, com gerenciamento de usuários, autenticação via Google, notificações por email e deploy na Vercel.

## 🚀 Demo

[https://task-control-rust.vercel.app](https://task-control-rust.vercel.app)

## Tecnologias

- **Next.js 15** (App Router)
- **React 19**
- **TypeScript**
- **Tailwind CSS 4**
- **Supabase** (PostgreSQL + Auth)
- **Amazon SES** (Envio de emails)
- **Vercel** (Deploy)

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
  status text default 'Pendente' check (status in ('Pendente', 'Completa')),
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

### Trigger de Autenticação (opcional)

Cria automaticamente um registro na tabela `usuarios` quando um novo usuário faz login via Google:

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  if new.email not like '%@gmail.com' then
    raise exception 'Acesso restrito ao domínio @gmail.com';
  end if;

  insert into public.usuarios (id, nome, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email)
  on conflict (id) do nothing;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

## Instalação

1. Clone o repositório e entre na pasta do projeto

2. Copie o arquivo de variáveis de ambiente:
   ```bash
   cp .env.local.example .env.local
   ```

3. Edite o `.env.local` com suas credenciais:
   ```
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key_aqui

   # Amazon SES (para envio de emails)
   AWS_SES_REGION=us-east-1
   AWS_SES_ACCESS_KEY_ID=sua_access_key_aqui
   AWS_SES_SECRET_ACCESS_KEY=sua_secret_key_aqui
   AWS_SES_FROM_EMAIL=seu-email-verificado@gmail.com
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
│   ├── layout.tsx              # Layout principal
│   ├── page.tsx                # Página inicial
│   ├── globals.css             # Estilos globais
│   ├── login/page.tsx          # Login com Google OAuth
│   ├── auth/callback/page.tsx  # Callback do OAuth
│   ├── tarefas/
│   │   ├── page.tsx            # Listagem de tarefas
│   │   ├── nova/page.tsx       # Criar nova tarefa
│   │   └── [id]/editar/page.tsx # Editar tarefa
│   ├── usuarios/
│   │   ├── page.tsx            # Listagem de usuários
│   │   ├── novo/page.tsx       # Criar novo usuário
│   │   └── [id]/editar/page.tsx # Editar usuário
│   ├── notificacoes/page.tsx   # Envio de notificações por email
│   └── api/
│       └── notificacoes/route.ts  # API de envio via Amazon SES
├── components/
│   ├── AuthProvider.tsx     # Contexto de autenticação
│   └── NavBar.tsx           # Barra de navegação
├── lib/
│   └── supabase.ts          # Cliente Supabase
└── types/
    └── index.ts             # Tipos TypeScript
```

## Funcionalidades

### Tarefas
- ✅ CRUD completo de **Tarefas** (criar, listar, editar, excluir)
- ⚡ Prioridades (Baixa, Média, Alta)
- 📌 Status (Pendente, Completa)
- 🎨 Flags coloridas para tarefas
- 📅 Deadline com data
- 👤 Atribuição de responsável por tarefa

### Usuários
- 👥 CRUD completo de **Usuários** (criar, listar, editar, excluir)

### Autenticação
- 🔐 Login com **Google OAuth** via Supabase Auth
- 🛡️ Rotas protegidas — redireciona para login se não autenticado
- 👤 Foto e nome do Google exibidos na navbar

### Notificações
- 🔔 Página de notificações com tarefas pendentes agrupadas por responsável
- 📧 Envio de email via **Amazon SES** com lista de tarefas pendentes
- 📨 Envio individual ou para todos os responsáveis de uma vez

## Deploy

O projeto está configurado para deploy na **Vercel**:

1. Faça push do código para o GitHub
2. Importe o repositório na [Vercel](https://vercel.com)
3. Configure as variáveis de ambiente no painel do projeto
4. A Vercel detecta automaticamente o Next.js e faz o deploy

> Cada push na branch `main` dispara um deploy automático.
