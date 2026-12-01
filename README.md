# Task Control

Team task tracking with AI-generated insights and an MCP server, so you can ask Claude about your
team's work. Built with **Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Supabase** — and built
by a **team of AI agents** coordinated by an orchestrator (see [the case study](#how-it-was-built-an-agentic-case-study)).

**Live demo:** [task-control-rust.vercel.app](https://task-control-rust.vercel.app) — sign in with Google.
The demo is **read-only** for visitors and uses fictitious data from an invented company, *Lumen Works*.

**The problem:** teams lose track of who owns what and what is late. Task Control keeps tasks, deadlines
and workload in one place and turns them into short, actionable insights for each member.

## Screenshots

> All data in these screenshots is **fictitious**: an invented company (*Lumen Works*), invented people
> and invented tasks. No real person or company appears anywhere in the demo.

<img alt="All Tasks page: table of 50+ fictitious tasks with search, filters by status, assignee, project, flag and deadline range, deadline badges and an Export CSV button" src="docs/images/tasks.png" width="100%">

<img alt="Notification preview: a fictitious member's email digest with an overdue task, tasks due this week, workload and recently completed work" src="docs/images/notifications.png" width="100%">

## Features

- **Tasks** — table with search, filters (status, assignee, project, flag, deadline range), sorting,
  deadline badges (overdue / today / tomorrow / soon), create/edit/delete with optimistic updates and
  rollback, multiple assignees, and CSV export.
- **My Tasks** — the signed-in member's work grouped into Overdue, Due in the next 7 days, Other open
  and Completed, with one-click "Mark done".
- **AI insights** — 3–5 actionable insights per member. A deterministic **rules engine** is the default
  and the fallback; **Gemini** (free tier) or **Claude Haiku** can be switched on. Task text is treated
  as untrusted input, model output is schema-validated, and LLM use has a per-user daily quota.
- **Notification preview** — per-member email digest (insights + open tasks), rendered with React
  (auto-escaped) inside a sandboxed iframe. Preview only: no email is sent; channels are pluggable.
- **MCP server** — `/api/mcp` exposes read-only tools (`list_tasks`, `my_overdue_tasks`,
  `team_workload`, `generate_insights`, …) to Claude Code or Claude Desktop, authenticated with
  personal access tokens. See [docs/mcp.md](docs/mcp.md).
- **Settings** — members, projects, statuses (with categories) and API tokens.
- **Security** — Google OAuth with server-side session refresh, Row Level Security on every table,
  editor-only writes, no service-role key in app code. See [docs/security-review.md](docs/security-review.md).

## Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/diagrams/architecture-dark.png">
  <img alt="Architecture: the browser signs in with Google through Supabase Auth and uses a Next.js app backed by Postgres with row level security; Claude clients call read-only MCP tools with personal access tokens; insights come from a rules engine with optional Gemini and Claude Haiku." src="docs/diagrams/architecture.png" width="100%">
</picture>

```
src/
  app/               routes only (pages, layouts, route handlers)
  features/<name>/   components, hooks, server (repositories/services), lib, tests
  components/ui/     shadcn/ui primitives (Base UI)
  lib/               supabase clients, auth helpers, env, dates
  types/domain.ts    Zod domain contract shared by every feature
supabase/
  migrations/        schema, RLS, triggers, RPCs (8 migrations)
  tests/             pgTAP tests (RLS, triggers, constraints)
  seed.sql           Lumen Works demo data
```

## Getting started

Requirements: Node 22+, Docker (for the local Supabase stack).

```bash
npm install
cp .env.example .env.local          # see the comments inside
npx supabase start                  # local Postgres, Auth, API
npx supabase db reset               # migrations + seed
npm run dev                         # http://localhost:3000
```

To use a hosted Supabase project instead: create the project, enable the Google provider, put its URL
and publishable key in `.env.local`, then `npx supabase link` and `npx supabase db push --remote --include-seed`.

**Editors.** Everyone who signs in can read; only editors can write. Add yourself once in the SQL editor:

```sql
insert into public.workspace_editors (email) values ('you@example.com');
```

**AI insights.** `INSIGHTS_PROVIDER=rules` needs no key. For Gemini, create a free key in
[Google AI Studio](https://aistudio.google.com) and set `INSIGHTS_PROVIDER=gemini` and `GEMINI_API_KEY`.

### Quality checks

```bash
npm run typecheck && npm run lint && npm test && npm run build   # 215 unit tests
npx supabase test db                                              # 36 pgTAP tests
```

CI (GitHub Actions) runs both suites on every pull request.

## How it was built: an agentic case study

This project started from a smaller practice version (a simple CRUD with Google login). It was rebuilt
into the current product by **one orchestrator agent and 14 worker agents**, each working in its own
git worktree and branch, from specs in [`docs/BACKLOG.md`](docs/BACKLOG.md). Every task's model, time,
tokens and rework is recorded in [`docs/agentic-log.md`](docs/agentic-log.md).

### Process

1. **Foundation first (orchestrator).** Framework upgrade, folder conventions, and a single Zod
   **domain contract** (`src/types/domain.ts`) that every agent builds against. `AGENTS.md` sets the
   rules: work only in your paths, fictitious data only, definition of done = typecheck + lint + tests + build.
2. **Waves of parallel workers.** Tasks were grouped by dependency into waves (DB + auth + UI shell →
   seed + API + tasks UI → my tasks + settings + insights → notifications + MCP + CI → security).
   Each task **owns specific paths**, so parallel branches merged without conflicts.
3. **Contract-first parallelism.** The tasks API and the tasks UI were built at the same time by
   different agents against the contract; neither saw the other's code, and they merged unchanged.
4. **Orchestrator review on every merge.** Diff review, scope check (did the agent stay in its paths?),
   a name scan for any non-fictitious data, the full check suite, and integration fixes.
5. **Independent security review**, then fixes, decided by the human owner (read-only demo).

### Model assignment

The rule was **cost of a mistake**, not size of the task:

| Model | Used for | Why | Tasks |
|---|---|---|---|
| Claude Opus 5.5 · high | Orchestrator: specs, contract, reviews, merges | Its mistakes propagate to every worker | T0, integrations |
| Claude Opus 5.5 · medium | Data model + RLS, auth, LLM integration, MCP, security review | Errors here are silent: code compiles but leaks data | T1, T3, T9, T13, T15 |
| Claude Sonnet 5.5 · medium | Feature UI and API with a clear contract | Mainstream code, verified by build/tests/review | T4, T5, T6, T7, T10, read-only mode |
| Claude Haiku 5.5 · low/medium | Work that follows an existing pattern or is checked mechanically | Seed checked by SQL counts, CI by parsing, settings CRUD copies T5/T6 | T2, T8, T12 |

### Results

| | Opus workers | Sonnet workers | Haiku workers | Total |
|---|---|---|---|---|
| Tasks | 5 | 6 | 3 | 14 |
| Agent wall time | 43 min | 22 min | 7 min | **72 min** |
| Tokens | 701k | 483k | 233k | **1.42M** |

- **Every worker task passed its definition of done on the first try**, with zero review rounds sent back.
- Haiku delivered the seed (53 tasks in exact deadline buckets) in under 3 minutes — the cheapest model
  where the output can be verified mechanically.
- Security went **beyond the specs** where Opus owned the work: only confirmed emails link to members,
  task links restricted to http(s), an append-only quota counter, and token hashing inside Postgres so
  the MCP endpoint needs no service-role key.

### What I learned

- **Agents skip what they can't easily run.** The API and UI agents never hit a real database or
  browser; the orchestrator closed the gap with an integration smoke test. Specs should say *how to
  verify end to end*, not only which commands must pass.
- **Cross-checking catches what isolation misses.** The MCP agent discovered that the database test
  suite only passed on an empty database — missed by the three agents that wrote the schema, the seed
  and the CI.
- **Path ownership beats merge-conflict resolution.** Deciding up front who owns `layout.tsx` avoided
  conflicts entirely.
- **Budget is a constraint to design for.** Two expensive agents in parallel hit the plan's usage limit;
  afterwards agents ran one at a time at default effort, with checkpoints.
- **Clean room by instruction, verified by review.** Agents were told to work only in their worktree;
  each merge was checked with a diff review and a name scan.
