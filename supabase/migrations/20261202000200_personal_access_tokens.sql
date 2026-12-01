-- T15 · Personal access tokens (PATs) for the MCP endpoint (/api/mcp).
--
-- A PAT lets an MCP client (Claude Code, Claude Desktop) read the workspace as
-- its owner without a browser session. The app never holds a service-role key,
-- so the MCP endpoint talks to PostgREST with the publishable key (role `anon`)
-- and calls the SECURITY DEFINER functions below with the raw token. They hash
-- it, check it, and return read-only data. See docs/mcp.md for the threat model.
--
-- Token format: 'tc_pat_' + 43 base64url chars (32 random bytes). Only the
-- SHA-256 hex digest is stored. The digest is never readable through the API
-- (column grants) and is not a credential on its own: the functions take the
-- raw token and hash it themselves, so a leaked digest cannot be replayed.

create table public.personal_access_tokens (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null,
  token_hash   text not null,
  prefix       text not null,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at   timestamptz,
  constraint personal_access_tokens_token_hash_key unique (token_hash),
  constraint personal_access_tokens_token_hash_format check (token_hash ~ '^[0-9a-f]{64}$'),
  constraint personal_access_tokens_prefix_format check (prefix ~ '^tc_pat_[A-Za-z0-9_-]{4}$'),
  constraint personal_access_tokens_name_length check (char_length(btrim(name)) between 1 and 60)
);
comment on table public.personal_access_tokens is
  'Personal access tokens for the MCP endpoint. Only the SHA-256 digest of each token is stored.';

create index personal_access_tokens_user_id_idx on public.personal_access_tokens (user_id, created_at desc);

-- ── Privileges and RLS: users manage only their own tokens ──────────────────
-- Column grants keep token_hash write-only, user_id defaulted from the JWT,
-- and revoked_at the only updatable column. There is no DELETE: revoked rows
-- stay as an audit trail (and are removed with the user).

alter table public.personal_access_tokens enable row level security;

revoke all on table public.personal_access_tokens from anon, authenticated;
grant select (id, user_id, name, prefix, created_at, last_used_at, revoked_at)
  on table public.personal_access_tokens to authenticated;
grant insert (name, token_hash, prefix) on table public.personal_access_tokens to authenticated;
grant update (revoked_at) on table public.personal_access_tokens to authenticated;

create policy "personal_access_tokens: users read their own" on public.personal_access_tokens
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "personal_access_tokens: users create their own" on public.personal_access_tokens
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false
  );
create policy "personal_access_tokens: users revoke their own" on public.personal_access_tokens
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Max active tokens per user; mirrored by the API for a friendly error.
-- Inserts start clean; revocation is one-way and stamped with the server time.
create or replace function public.personal_access_tokens_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at   := now();
    new.last_used_at := null;
    new.revoked_at   := null;
    if (select count(*) from public.personal_access_tokens t
         where t.user_id = new.user_id and t.revoked_at is null) >= 20 then
      raise exception 'too many active tokens' using errcode = '23514';
    end if;
  elsif new.revoked_at is distinct from old.revoked_at then
    if old.revoked_at is not null then
      raise exception 'token already revoked' using errcode = '42501';
    end if;
    new.revoked_at := now();
  end if;
  return new;
end;
$$;

create trigger personal_access_tokens_guard
  before insert or update on public.personal_access_tokens
  for each row execute function public.personal_access_tokens_guard();

revoke execute on function public.personal_access_tokens_guard() from public, anon, authenticated;

-- ── Token resolution (internal) ─────────────────────────────────────────────
-- Returns the token and its owner when the token is well formed, matches a
-- stored digest, is not revoked, and the owner is a real (non-anonymous,
-- non-deleted, non-banned) user — the same people the shared-workspace RLS
-- policies admit. Touches last_used_at at most once a minute.
-- Not callable through the API: only the SECURITY DEFINER wrappers use it.

create or replace function public.mcp_resolve_token(p_token text)
returns table (token_id uuid, user_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_user_id  uuid;
begin
  if p_token is null or p_token !~ '^tc_pat_[A-Za-z0-9_-]{43}$' then
    return;
  end if;

  select t.id, t.user_id
    into v_token_id, v_user_id
    from public.personal_access_tokens t
    join auth.users u on u.id = t.user_id
   where t.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
     and t.revoked_at is null
     and coalesce(u.is_anonymous, false) is false
     and u.deleted_at is null
     and (u.banned_until is null or u.banned_until <= now());

  if v_token_id is null then
    return;
  end if;

  update public.personal_access_tokens t
     set last_used_at = now()
   where t.id = v_token_id
     and (t.last_used_at is null or t.last_used_at < now() - interval '1 minute');

  token_id := v_token_id;
  user_id  := v_user_id;
  return next;
end;
$$;

revoke execute on function public.mcp_resolve_token(text) from public, anon, authenticated;

-- ── Public RPCs for the MCP endpoint ────────────────────────────────────────
-- Both return NULL for any invalid token (no distinction between unknown,
-- revoked or malformed), so callers learn nothing beyond "not valid".

-- Identity of the token owner: { userId, tokenId, member: { id, name } | null }.
create or replace function public.mcp_authenticate(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_user_id  uuid;
begin
  select r.token_id, r.user_id into v_token_id, v_user_id
    from public.mcp_resolve_token(p_token) r;
  if v_user_id is null then
    return null;
  end if;

  return jsonb_build_object(
    'userId',  v_user_id,
    'tokenId', v_token_id,
    'member',  (select jsonb_build_object('id', m.id, 'name', m.name)
                  from public.members m where m.user_id = v_user_id)
  );
end;
$$;

-- Read-only snapshot of the workspace for the MCP tools:
-- { member, members: [{ id, name }], tasks: [...], truncated }.
-- Tasks use the same JSON shape PostgREST returns for TASK_SELECT in
-- src/features/tasks/server/repository.ts, so the app reuses rowToTask.
-- Emails are left out on purpose (the tools do not need them).
create or replace function public.mcp_workspace(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_tasks constant integer := 2000;
  v_user_id uuid;
  v_tasks   jsonb;
  v_total   bigint;
begin
  select r.user_id into v_user_id from public.mcp_resolve_token(p_token) r;
  if v_user_id is null then
    return null;
  end if;

  select count(*) into v_total from public.tasks;

  select coalesce(jsonb_agg(x.task order by x.ord), '[]'::jsonb)
    into v_tasks
    from (
      select row_number() over (order by t.deadline asc nulls last, t.created_at desc, t.id) as ord,
             jsonb_build_object(
               'id',         t.id,
               'title',      t.title,
               'details',    t.details,
               'priority',   t.priority,
               'flag_color', t.flag_color,
               'deadline',   t.deadline,
               'link',       t.link,
               'created_at', t.created_at,
               'updated_at', t.updated_at,
               'project',    case when p.id is null then null
                                  else jsonb_build_object('id', p.id, 'name', p.name) end,
               'status',     case when s.id is null then null
                                  else jsonb_build_object('id', s.id, 'name', s.name, 'category', s.category) end,
               'assignees',  coalesce((
                               select jsonb_agg(jsonb_build_object('member', jsonb_build_object('id', m.id, 'name', m.name)))
                                 from public.task_assignees ta
                                 join public.members m on m.id = ta.member_id
                                where ta.task_id = t.id
                             ), '[]'::jsonb)
             ) as task
        from public.tasks t
        left join public.projects p on p.id = t.project_id
        left join public.statuses s on s.id = t.status_id
       order by t.deadline asc nulls last, t.created_at desc, t.id
       limit c_max_tasks
    ) x;

  return jsonb_build_object(
    'member',    (select jsonb_build_object('id', m.id, 'name', m.name)
                    from public.members m where m.user_id = v_user_id),
    'members',   coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name) order by m.name, m.id)
                             from public.members m), '[]'::jsonb),
    'tasks',     v_tasks,
    'truncated', v_total > c_max_tasks
  );
end;
$$;

-- The MCP endpoint calls these with the publishable key (role anon). The
-- token is the only credential; without a valid one they return NULL.
revoke execute on function public.mcp_authenticate(text) from public;
revoke execute on function public.mcp_workspace(text) from public;
grant execute on function public.mcp_authenticate(text) to anon, authenticated;
grant execute on function public.mcp_workspace(text) to anon, authenticated;
