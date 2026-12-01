# Agentic development log

One row per backlog task, filled in when the task is merged. This is the raw data behind the case
study in the README: it shows which model did what, at what effort, and how much rework it needed.

| Task | Agent (model · effort) | Wall time | Tokens | Review rounds | Passed DoD first try | Notes |
|---|---|---|---|---|---|---|
| T0 | Opus 5.5 · high (orchestrator) | — | — | — | yes | Next 16 upgrade, domain contract, tooling |
| T4 | Sonnet 5.5 · medium | 5.3 min | 84k | 0 | yes | shadcn (Base UI) kit, theme without next-themes, app shell. Removed a junk `cn` package the shadcn CLI added on its own |
| T3 | Opus 5.5 · medium | 6.7 min | 99k | 0 | yes | Session refresh in proxy (`getClaims`), server OAuth callback, open-redirect guard, Origin-checked sign-out, 38 tests |
| T1 | Opus 5.5 · medium | 9.3 min | 84k | 0 | yes | 5 migrations, 31 pgTAP tests. Went beyond spec on security: only confirmed emails link to members, anonymous sign-ins blocked, `link` limited to http(s) |
| T2 | Haiku 5.5 · low | 2.9 min | 80k | 0 | yes | 53 tasks in the exact buckets asked for (10 overdue / 10 this week / 15 later / 8 undated / 10 done), verified with SQL counts. Cheapest model, mechanically checkable output |
| T5 | Sonnet 5.5 · medium | 3.5 min | 74k | 0 | yes | Shared handler factories for lookups, compensating delete when the assignee RPC fails. Not run against a DB by the agent |
| T6 | Sonnet 5.5 · medium | 4.0 min | 91k | 0 | yes | Built against the T5 contract in parallel, never saw T5 code; optimistic updates with rollback, CSV with BOM. Not run in a browser by the agent |
| T8 | Haiku 5.5 · medium | 2.5 min | 97k | 0 | yes | Settings CRUD (members, projects, statuses) mirroring T5/T6 patterns; stayed inside its paths and reused shared modules without editing them |
| T7 | Sonnet 5.5 · medium | 3.2 min | 82k | 0 | yes | `/api/me`, grouped personal view with Mark done; reused TaskDetailDialog/TaskFormDialog instead of rebuilding |
| T9 | Opus 5.5 · medium | 9.5 min | 189k | 0 | yes | Rules engine + Gemini + Claude Haiku providers with fallback, prompt-injection delimiting, append-only quota table (guard trigger stops users resetting their own counter). Verified migration and rules on a local stack |
| T10 | Sonnet 5.5 · medium | 3.9 min | 83k | 0 | yes | Insights panel in My Tasks; email digest preview rendered with React (auto-escaped) inside a fully sandboxed iframe; XSS test with a malicious task title |
| T12 | Haiku 5.5 · low | 1.2 min | 56k | 0 | yes | Two jobs: app checks and database (Supabase in the runner + pgTAP). Validated locally as YAML only; first real run on PR #3 passed both jobs (~1–2 min each) |
| T15 | Opus 5.5 · medium | 14.7 min | 220k | 0 | yes | Personal access tokens (hash only, column grants, one-way revoke) + `/api/mcp` with 6 read-only tools; auth via security-definer functions that hash the raw token in Postgres, so no service-role key. Verified live with curl and 24 ad-hoc pgTAP checks. Caught a seed/test collision in T1's suite |
| T15 follow-up | Opus 5.5 · high (orchestrator) | — | — | — | yes | Made `rls.test.sql` seed-independent (it would have failed the CI database job); 31/31 pass with and without seed |
| T13 | Opus 5.5 · default (medium) | 2.9 min | 109k | 0 | yes | Static review: 0 critical, 2 high, 2 medium, 6 low. First attempt at effort high was cut off by the usage limit; rerun at default effort with a "read purposefully" instruction |
| Security fixes (F-01/F-03/F-04) | Opus 5.5 · high (orchestrator) + Sonnet 5.5 · default | 2.4 min (Sonnet) | 69k | 0 | yes | Owner decision: read-only demo. Orchestrator wrote the RLS migration + pgTAP (36/36); Sonnet added `requireEditor()`, 403s, `canEdit` in `/api/me`, hidden controls, LLM insights for editors only |
| Wave 3 housekeeping | Opus 5.5 · high (orchestrator) | — | — | — | yes | Fixed a critical cross-spawn advisory pulled in by the shadcn CLI and moved shadcn to devDependencies |
| Wave 2 integration | Opus 5.5 · high (orchestrator) | — | — | — | yes | Hoisted QueryProvider; pinned Supabase CLI 3.5.0; integration smoke test of the data layer on a local stack (RLS, trigger, RPC, CRUD, restrict) passed |
| T1 follow-up | Opus 5.5 · high (orchestrator) | — | — | — | yes | Tightened `linkSchema` in the domain contract to match the DB check |
| T3+T4 integration | Opus 5.5 · high (orchestrator) | — | — | — | yes | Removed client AuthProvider; shell gets the user from the server; sign-out via form POST |

## Observations

- **Clean room is instruction-based.** Workers run from a session that can read the original project; isolation relies on the prompt ("work only in your worktree"). Each merge is checked with a diff review and a name scan.
- **Ownership by path worked.** T3 and T4 both touched auth UI; assigning `layout.tsx` to T4 and leaving the AuthProvider removal to the orchestrator avoided merge conflicts entirely.
- **Parallel contract-first work.** T5 (API) and T6 (UI) ran at the same time against an orchestrator-written contract and merged without changes on either side.
- **Agents skip what they can't easily run.** Neither T5 nor T6 exercised a real database or browser; the orchestrator closed that gap with an integration smoke test. Lesson: put "how to verify end-to-end" into the spec, not just the DoD commands.
- **Tooling drift.** The newest Supabase CLI tried to pull a Docker image matching the remote project's API version, which doesn't exist; the local stack only started after bypassing the linked-project cache.
- **Cross-checking between agents pays off.** T15, while testing its own migration, found that T1's SQL test only passed on an empty database — something T1, T2 and the T12 CI author each missed in isolation.
- **Usage limits are a real constraint.** Running T11 (Playwright) and T13 (Opus, high effort) in parallel hit the 5-hour plan limit. From then on agents ran one at a time at default effort, with checkpoints.
