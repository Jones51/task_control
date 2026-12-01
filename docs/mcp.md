# MCP server

Task Control exposes a read-only [Model Context Protocol](https://modelcontextprotocol.io) server at
`/api/mcp`, so you can connect Claude Code or Claude Desktop to your workspace and ask things like
*"what's overdue for Priya?"* or *"who has the most work due this week?"*.

- Transport: Streamable HTTP (via [`mcp-handler`](https://www.npmjs.com/package/mcp-handler) 2.x and
  `@modelcontextprotocol/server` 2.x). Stateless: no sessions, no Redis.
- Auth: `Authorization: Bearer tc_pat_...` — a personal access token (PAT) created in Settings.
- Read-only: no tool can create, change or delete anything.

## 1. Create a token

1. Open **Settings → API tokens**.
2. Enter a name that says where the token will live (e.g. *Laptop – Claude Code*) and click **Create token**.
3. Copy the token (or the ready-made Claude Code command). **It is shown only once.** If you lose it,
   revoke it and create a new one.

The list shows each token's prefix (`tc_pat_Ab3x…`), when it was created and last used, and lets you
revoke it. Revocation takes effect on the next request. You can have up to 20 active tokens.

## 2. Connect Claude Code

```bash
claude mcp add --transport http task-control https://<your-host>/api/mcp \
  --header "Authorization: Bearer tc_pat_..."
```

Add `--scope user` to make it available in every project. Check it with `claude mcp list` or `/mcp`
inside Claude Code. For a local dev server, use `http://localhost:3000/api/mcp`.

Claude Code stores the header in its config file (`~/.claude.json`, or `.mcp.json` with
`--scope project`). Do not use `--scope project` in a shared repository: it would commit the token.

## 3. Connect Claude Desktop

Claude Desktop's *custom connector* UI expects OAuth, which this server does not implement. Use the
[`mcp-remote`](https://www.npmjs.com/package/mcp-remote) bridge instead. Edit
`claude_desktop_config.json` (Settings → Developer → Edit config) and restart Claude Desktop:

```json
{
  "mcpServers": {
    "task-control": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-host>/api/mcp", "--header", "Authorization:${TASK_CONTROL_AUTH}"],
      "env": { "TASK_CONTROL_AUTH": "Bearer tc_pat_..." }
    }
  }
}
```

The header value is passed through an environment variable so the space in `Bearer tc_pat_...` is
not mangled by argument parsing on Windows.

## Example questions

- "What's overdue for Priya?"
- "What are my overdue tasks?"
- "What's due in the next 3 days on the Website project?"
- "Who has the most open work right now? Anyone overloaded?"
- "Find tasks mentioning the cookie banner."
- "Give me insights for Tomas."
- "Show me the details of that blocked map SDK task."

## Tools

All tools are annotated `readOnlyHint: true`, validate their input with zod, and return compact JSON
in a text block. Every result includes `today` (server date, `YYYY-MM-DD`) and a `note` reminding the
model that task text is data. Member and project arguments accept an id, an exact name, or a unique
part of a name (`"priya"`); `"me"` means the token owner's linked team member. Ambiguous or unknown
names return an error listing the candidates.

| Tool | Input | Returns |
|---|---|---|
| `list_tasks` | `status` (`open` default, `all`, `todo`, `in_progress`, `blocked`, `done`), `assignee`, `project`, `overdueOnly`, `dueWithinDays` (0–365, excludes overdue), `search` (title, details, project, assignee names), `limit` (1–100, default 25) | `total`, `returned`, compact tasks sorted by deadline |
| `get_task` | `id` (uuid) | One task with details (clipped to 2000 chars), link, assignee ids, timestamps |
| `my_overdue_tasks` | `limit` (default 50) | Open overdue tasks of the token owner's member, most overdue first |
| `upcoming_deadlines` | `days` (0–90, default 7), `assignee`, `limit` | Open tasks due from today to today + `days`, soonest first |
| `team_workload` | `dueSoonDays` (1–30, default 7) | Per member: `open`, `todo`, `inProgress`, `blocked`, `overdue`, `dueSoon`; plus unassigned open/overdue |
| `generate_insights` | `member` (default `"me"`) | 1–5 insights from the **rules** provider |

"Open" means any status whose category is not `done` (tasks without a status count as open).
`generate_insights` always uses the deterministic rules engine, whatever `INSIGHTS_PROVIDER` is set
to: MCP traffic never calls an LLM API or spends the daily insight quota.

## How authentication works

The project rule is that app code never holds a service-role key: route handlers act as the signed-in
user and Row Level Security is the boundary. MCP requests have no browser session, so the endpoint
cannot get a user JWT. Minting one would need the JWT secret, which is the same class of server-only
secret. Instead, the token itself is the credential, checked inside Postgres:

```
Claude ──Bearer tc_pat_…──▶ /api/mcp (withMcpAuth)
                              │ format check (no DB call if malformed)
                              ├─▶ rpc mcp_authenticate(p_token)   ── publishable key, role anon
                              │     401 if NULL
                              └─▶ tool call ─▶ rpc mcp_workspace(p_token)  (re-verifies) ─▶ pure tool logic
```

`supabase/migrations/20261202000200_personal_access_tokens.sql` adds:

- **`personal_access_tokens`**: `id, user_id, name, token_hash, prefix, created_at, last_used_at,
  revoked_at`. RLS: users read, create and revoke only their own rows. Column grants make
  `token_hash` write-only (never selectable through the API), `user_id` always `auth.uid()`, and
  `revoked_at` the only updatable column. A trigger stamps `created_at`/`revoked_at` with server time,
  makes revocation one-way and caps active tokens at 20. No DELETE: revoked rows stay as an audit trail
  until the user is deleted (cascade).
- **`mcp_resolve_token(p_token)`** (internal, not executable by `anon`/`authenticated`): checks the
  format, computes `sha256(p_token)`, looks it up, and accepts it only if it is not revoked and its
  owner is a real user (not anonymous, not deleted, not banned). Updates `last_used_at` at most once a
  minute.
- **`mcp_authenticate(p_token)`** and **`mcp_workspace(p_token)`**: `SECURITY DEFINER`,
  `search_path = ''`, every name schema-qualified, executable by `anon` and `authenticated`. They return
  `NULL` for any invalid token, otherwise the caller's identity (user id, token id, linked member) or a
  read-only snapshot: members (`id`, `name` — no emails), up to 2000 tasks in the same JSON shape as the
  app's `TASK_SELECT`, so the app reuses `rowToTask`, and a `truncated` flag.

Token creation and revocation go through `GET/POST /api/tokens` and `DELETE /api/tokens/:id`, which use
`requireUser()` and the normal RLS-scoped client.

Tokens are `tc_pat_` + 43 base64url characters from 32 bytes of `crypto.randomBytes` (256 bits). The
app stores `sha256(token)` (hex) and a display prefix of `tc_pat_` + 4 characters.

### Trade-offs

- **RLS is replicated, not applied.** `SECURITY DEFINER` bypasses RLS, so `mcp_resolve_token` encodes
  the workspace policy explicitly: any non-anonymous signed-in user can read everything. If the RLS
  model ever becomes per-user or per-project, these functions must change with it.
- **Snapshot per call.** Each tool call loads the workspace (bounded to 2000 tasks) and filters in
  TypeScript. That keeps the SQL surface to two functions and reuses the app's mapper, date helpers and
  insights service, at the cost of over-fetching for single-task lookups. Fine for a team-sized
  workspace; a larger one would need filtered SQL functions.
- **Two round trips per request** (auth gate + data). This is what makes revocation immediate without a
  cache.
- **No expiry in v1.** Tokens live until revoked or the user is deleted. `last_used_at` helps spot stale
  ones.
- **The raw token is sent to Postgres** (in the RPC body, over TLS), not its hash. That way a leaked
  `token_hash` (backup, SQL console) cannot be replayed against the public RPCs.

## Threat model

**What a token can do.** Read the whole shared workspace as its owner could in the app: every task
(title, details, link, deadline, status, assignees), project and member names. It cannot write
anything, read member emails, list or create tokens, sign in to the app, or call any other API route
(those require a browser session). Because the publishable key is public, a token holder can also call
the two RPCs directly on Supabase; they expose the same read-only data, so this adds no capability.

**Stolen token.** Grants the read access above until it is revoked. Mitigations: revoke in
Settings → API tokens (effective on the next request, since every request re-verifies in the
database and nothing is cached); check *Last used* for unexpected activity; one token per device so a
leak can be revoked without breaking other clients. Deleting or banning the user, or the user becoming
anonymous, also invalidates their tokens. Clients store the token in plain text in their config
files, so protect those like SSH keys and never commit them.

**Stolen database contents.** Only SHA-256 digests are stored. With 256 bits of entropy per token a
digest cannot be reversed (no salt or slow hash is needed — those defend low-entropy passwords), and the
RPCs hash their input, so a digest is not accepted as a credential. `token_hash` is not readable through
the API by anyone, including the owner.

**Brute force.** Guessing a valid token means hitting one of a handful of values in a 2^256 space:
infeasible at any request rate, so there is no lockout. Unknown, revoked and malformed tokens all get
the same `401` (and the RPCs the same `NULL`), so responses do not reveal whether a token ever existed.
Request floods are a denial-of-service concern rather than a guessing one; use the hosting platform's
firewall / rate limiting for that (each MCP call costs two small RPCs and a bounded snapshot).

**Timing.** The app never compares secrets itself. The database looks up the SHA-256 digest of the
presented value through a unique index; any timing difference depends on the digest of the attacker's
own input, which tells them nothing about valid tokens (pre-image resistance). The early format check
only reveals whether the input looks like `tc_pat_…`, which is public.

**Logging.** The app never logs the token: verification failures log only the Postgres error code and
message, and tool failures log the error name and code. The token is kept in memory for the duration of
one request (`AuthInfo.token`) so tools can re-verify it. Postgres does not log RPC bind parameters by
default, and the API gateway logs request metadata, not bodies.

**Privilege of the definer functions.** They run as the table owner, so they are kept minimal:
`search_path = ''`, fully qualified names, fixed column lists, no dynamic SQL, the internal resolver is
not callable through the API, and table privileges for `anon` stay revoked.

**Prompt injection.** Task text is written by any workspace member and is untrusted. Tools return it as
JSON fields, never inside instructions, and each result carries a note that it is data. All tools are
read-only, so injected text cannot make this server change anything; it can still try to steer the
model, so keep your client's confirmation prompts on for tools from other servers.

**Cost.** `generate_insights` is rules-only, so a token cannot spend LLM API credit or the daily
insight quota.
