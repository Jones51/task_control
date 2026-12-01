# Agent guide — Task Control

Read this before changing anything. It applies to every agent (orchestrator and workers).

## This is NOT the Next.js you know

The project runs **Next.js 16** with React 19. APIs, conventions and file names differ from older
training data. Before writing framework code, read the matching guide in `node_modules/next/dist/docs/`.
Known differences that matter here:

- `src/proxy.ts` replaces `middleware.ts` (export `proxy`, not `middleware`).
- `cookies()`, `headers()`, `params` and `searchParams` are **async only**.
- Lint runs through the ESLint CLI (`npm run lint`), not `next lint`.

## Ground rules

1. **Clean room.** Implement only from the specs in `docs/BACKLOG.md` and this file. Do not look for,
   reference or copy code or data from any other project.
2. **Fictitious data only.** Seed data, examples, prompts and screenshots use the invented company
   *Lumen Works* and invented people. No real names, emails or companies.
3. **Stay in your lane.** Each backlog task lists the paths it owns. Edit only those. If you need a
   change in a shared file (`package.json`, `src/types/domain.ts`, `src/lib/**`, `AGENTS.md`), stop and
   say so in your report instead of editing it.
4. **English everywhere**: UI copy, code, comments, commits.
5. **Secrets never enter the repo.** Use `process.env`; document new variables in `.env.example`.

## Architecture

```
src/
  app/                 routes only (pages, layouts, route handlers) — thin
  features/<feature>/  components/, hooks/, server/ (repositories, services), schemas.ts
  components/ui/       shadcn/ui primitives
  lib/                 cross-cutting helpers (supabase clients, env, dates, utils)
  types/domain.ts      domain contract (Zod schemas + types) — orchestrator-owned
supabase/
  migrations/          SQL migrations, applied with the Supabase CLI
  seed.sql             fictitious demo data
```

- **Data access:** server code uses `createClient()` from `@/lib/supabase/server`; it acts as the
  signed-in user, so **RLS is the security boundary**. Never use a service-role key in app code.
- **Validation:** every route handler parses input with the Zod schemas from `@/types/domain`.
- **Errors:** route handlers return `ApiError` (`{ error: { code, message } }`) with a matching status.
- **Client state:** server data through TanStack Query; UI-only state (filters, sort) in Zustand.
  Optimistic updates must roll back on failure.
- **Dates:** deadlines are `YYYY-MM-DD` strings; use helpers from `@/lib/dates`.
- **Status logic:** use `status.category` (`todo | in_progress | blocked | done`), never the status name.

## Definition of done (run before reporting)

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

All four must pass. Add or update tests for logic you write (pure functions at minimum).

## Commits

Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`), one logical change per commit,
on your task branch `feat/T<id>-<slug>`. Never push, never touch `main`.
