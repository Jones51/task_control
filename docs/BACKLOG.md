# Backlog — Task Control v2

Rebuild of Task Control into a team task tracker with AI insights, built by a team of AI agents.
Each task is a self-contained spec: a worker agent should be able to deliver it reading only this
file, `AGENTS.md` and the code already on `develop`.

**Status legend:** ⬜ todo · 🟦 in progress · ✅ done

## Execution plan

```
Wave 0  T0 → T0.5                       orchestrator (+ owner for dashboards)
Wave 1  T1 ─ T3 ─ T4                    3 worktrees in parallel
Wave 2  T2 ─ T5 ─ T6                    T6 builds against the T5 contract
Wave 3  T7 ─ T8 ─ T9 ─ T10
Wave 4  T15 → T11 → T12 → T13 → T14
```

Branches: `feat/T<id>-<slug>` off `develop` → reviewed and merged by the orchestrator →
`develop` → `main` through one release PR.

## Model assignment

| Agent | Used for | Why |
|---|---|---|
| Claude Opus 5.5 · high (orchestrator) | Specs, architecture, reviews, merges | Mistakes here propagate to every worker |
| Claude Opus 5.5 · medium | Data model + RLS, auth, LLM integration, MCP, security review | Errors are silent: code compiles but leaks data or fails in production |
| Claude Sonnet 5.5 · medium | Feature UI and API work with a clear contract | Mainstream code, verified by build, tests and review |
| Claude Haiku 5.5 · low/medium | Work that follows an existing pattern or is validated mechanically | Seed data is checked by the schema, CI checks itself, settings CRUD copies T5/T6 |

Every task's real cost and rework is recorded in [`agentic-log.md`](agentic-log.md).

---

## ✅ T0 — Foundation · orchestrator
Next 16 (`proxy.ts`), React 19.3, Supabase SSR clients, Zod domain contract (`src/types/domain.ts`),
date helpers with tests, ESLint flat config, Vitest, `AGENTS.md`, `.env.example`. Legacy pages and
the AWS SES integration removed.

## ✅ T0.5 — Infrastructure · owner + orchestrator
New Supabase project, Google OAuth client, Vercel Preview env vars, Supabase CLI linked to the repo.

## ✅ T1 — Database schema and RLS · Opus medium
**Owns:** `supabase/migrations/**`, `supabase/config.toml`
- Tables matching `src/types/domain.ts` (snake_case columns):
  `members (id, name, email unique, user_id → auth.users unique null, created_at)`,
  `projects (id, name unique, created_at)`,
  `statuses (id, name unique, category check in todo|in_progress|blocked|done, position)`,
  `tasks (id, title, details, project_id, status_id, priority smallint check 1–3, flag_color,
  deadline date, link, created_by → auth.users, created_at, updated_at)`,
  `task_assignees (task_id, member_id, primary key both, cascade on task delete)`.
- `updated_at` trigger; indexes on `tasks(deadline)`, `tasks(status_id)`, `task_assignees(member_id)`.
- On sign-up: trigger links an existing member by email or creates one from the Google profile.
- RLS on every table: authenticated users read and write (single shared workspace); anon gets nothing.
- Default statuses: To Do, In Progress, Blocked, Done.
- Done when: `supabase db reset` runs clean locally and a SQL test proves anon cannot read `tasks`.

## ✅ T2 — Fictitious seed data · Haiku low
**Owns:** `supabase/seed.sql` · **Needs:** T1
- Invented company *Lumen Works*, a product team of 8 invented members (`@lumenworks.example` emails),
  5 projects (e.g. Mobile App, Website, Onboarding, Data Platform, Customer Support).
- ~50 tasks with realistic titles. Deadlines relative to `current_date` so the demo always has
  overdue, due-this-week, future and undated tasks. Mix of priorities, statuses, flags, 1–3 assignees.
- Done when: `supabase db reset` loads it without errors.

## ✅ T3 — Authentication · Opus medium
**Owns:** `src/proxy.ts`, `src/lib/auth/**`, `src/app/login/**`, `src/app/auth/**`,
`src/components/AuthProvider.tsx` (to be removed)
- Session refresh in `proxy.ts` with `createServerClient` (`getAll`/`setAll`, copy cache headers);
  redirect signed-out users to `/login`; keep maintenance mode.
- OAuth callback as a route handler (`app/auth/callback/route.ts`) exchanging the code on the server.
- `requireUser()` helper for route handlers: returns the user + server client or a 401 `ApiError`.
- Remove the client-side guard once the proxy covers it.

## ✅ T4 — App shell and UI kit · Sonnet medium
**Owns:** `src/components/**` (except AuthProvider), `src/app/layout.tsx`, `src/app/globals.css`, `components.json`
- shadcn/ui setup (button, input, select, dialog, table, badge, dropdown-menu, sonner).
- Sidebar layout: All Tasks, My Tasks, Notifications, Settings; user menu with sign out.
- Light/dark theme with a toggle; tokens in `globals.css`. Responsive down to 360px.

## ✅ T5 — Tasks API · Sonnet medium
**Owns:** `src/app/api/tasks/**`, `src/features/tasks/server/**` · **Needs:** T1, T3
- `GET /api/tasks` (all tasks with project, status, assignees), `POST /api/tasks`,
  `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`; same for lookups under `/api/members`,
  `/api/projects`, `/api/statuses`.
- One repository module maps rows ↔ `Task` (no duplicated select/mapping code).
- Input parsed with `taskInputSchema`; errors as `ApiError`; assignees replaced atomically (RPC or
  delete+insert inside a Postgres function).
- Tests for the row ↔ domain mapping.

## ✅ T6 — Tasks UI · Sonnet medium
**Owns:** `src/features/tasks/components/**`, `src/features/tasks/hooks/**`, `src/app/(app)/tasks/**` · **Needs:** T4, T5 contract
- Table: title, project, assignees, deadline (with `deadlineBadge`), status, priority, flag.
- Search (title, project, assignee) and filters (status, assignee, project, flag, deadline range);
  column sort; filter state in Zustand; "Clear filters".
- Create/edit dialog (react-hook-form + `taskInputSchema`), detail dialog, delete confirmation.
- Optimistic create/update/delete through TanStack Query with rollback and a toast on failure.
- Export the filtered list to CSV (proper escaping).

## ✅ T7 — My Tasks · Sonnet medium
**Owns:** `src/features/my-tasks/**`, `src/app/(app)/my-tasks/**` · **Needs:** T6
- Tasks assigned to the signed-in member, grouped: Overdue, Due in the next 7 days, Other open, Completed.
- Counters per group and a filter (all / due / completed). Insights panel slot for T9.

## ✅ T8 — Settings · Haiku medium
**Owns:** `src/features/settings/**`, `src/app/(app)/settings/**` · **Needs:** T5, T6
- Tabs for Members, Projects, Statuses with list, create, edit, delete (follow T6 patterns).
- Status form includes category; deleting a lookup in use shows a clear error.

## ✅ T9 — AI insights · Opus medium
**Owns:** `src/features/insights/**`, `src/app/api/insights/**` · **Needs:** T5
- `InsightProvider` interface: `generate(member, tasks) → InsightsResult`.
- `rules` provider (no LLM): overdue (with days), concentration (>50% of open tasks in one project),
  under-defined tasks (no deadline, status or priority), recent completions.
- `gemini` provider (Google AI Studio free tier) and `anthropic` provider (Claude Haiku 5.5), both
  validating output with `insightsResultSchema`; any failure or 429 falls back to `rules`.
- Task text is untrusted input: delimit it in the prompt and never let it change the output format.
- Rate limit: N generations per user per day (table + check). Unit tests for the rules provider.

## ✅ T10 — Notification preview · Sonnet medium
**Owns:** `src/features/notifications/**`, `src/app/(app)/notifications/**` · **Needs:** T9
- Pick members → render each member's digest (insights + open tasks) as an email preview in the app.
- Template built as a React component rendered to static HTML; all user text escaped.
- No email is sent. `NotificationChannel` interface documented so a provider can be added later.

## ✅ T15 — MCP server · Opus medium
**Owns:** `src/app/api/mcp/**`, `src/features/mcp/**`, personal access tokens UI in settings · **Needs:** T5, T9
- `/api/mcp` with `mcp-handler` + `withMcpAuth`. Auth via personal access tokens created in Settings
  (stored hashed, revocable); queries run as that user so RLS applies.
- Read-only tools: `list_tasks` (filters), `get_task`, `my_overdue_tasks`, `upcoming_deadlines`,
  `generate_insights`. Write tools are out of scope for v1.
- Docs: how to connect Claude Code / Claude Desktop.

## ⏸ T11 — Tests (deferred) · Sonnet medium
**Owns:** `tests/**`, `playwright.config.ts`
- Unit coverage for filters/sort, CSV export, insight rules and parsing.
- Playwright smoke test of the main flows against a seeded local Supabase.

## ✅ T12 — CI · Haiku low
**Owns:** `.github/workflows/**`
- On PR: install, typecheck, lint, unit tests, build. Cache npm.

## ✅ T13 — Security review · Opus high (read-only)
- RLS policies, auth flow, API input validation, XSS in previews, prompt injection paths, secrets,
  MCP token handling, and a scan for any real names or company data. Output: findings report.

## ✅ T14 — README and case study · orchestrator (Haiku for polish)
**Owns:** `README.md`, `docs/**`
- Product overview, screenshots, architecture diagram, setup guide, and the agentic development case
  study built from `agentic-log.md`. Includes a short `/privacy` page needed by the Google consent screen.
