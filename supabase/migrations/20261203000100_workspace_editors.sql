-- Read-only public demo: only workspace editors can write.
--
-- Any signed-in user can read the workspace. Writes to members, projects,
-- statuses, tasks and task_assignees require the user's confirmed email to be
-- listed in workspace_editors. The list is managed by the project owner in the
-- SQL editor (never committed), for example:
--
--   insert into public.workspace_editors (email) values ('you@example.com');
--
-- Visitors are no longer turned into members on sign-in, so their names and
-- emails are never stored where other users can read them.

-- ── Editors list ────────────────────────────────────────────────────────────

create table public.workspace_editors (
  email      text primary key check (email = lower(btrim(email)) and email <> ''),
  created_at timestamptz not null default now()
);

alter table public.workspace_editors enable row level security;
-- No policies and no grants: not readable or writable through the API.
revoke all on table public.workspace_editors from anon, authenticated;

-- True when the current user is a confirmed, non-anonymous editor.
create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from auth.users u
      join public.workspace_editors e on e.email = lower(btrim(u.email))
     where u.id = auth.uid()
       and u.email_confirmed_at is not null
       and coalesce(u.is_anonymous, false) = false
  );
$$;

revoke execute on function public.is_editor() from public, anon;
grant execute on function public.is_editor() to authenticated;

-- ── Write policies: editors only ────────────────────────────────────────────

do $$
declare
  t text;
begin
  foreach t in array array['members', 'projects', 'statuses', 'tasks', 'task_assignees'] loop
    execute format('drop policy if exists %I on public.%I', t || ': signed-in users can insert', t);
    execute format('drop policy if exists %I on public.%I', t || ': signed-in users can update', t);
    execute format('drop policy if exists %I on public.%I', t || ': signed-in users can delete', t);

    execute format(
      'create policy %I on public.%I for insert to authenticated with check ((select public.is_editor()))',
      t || ': editors can insert', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using ((select public.is_editor())) with check ((select public.is_editor()))',
      t || ': editors can update', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using ((select public.is_editor()))',
      t || ': editors can delete', t);
  end loop;
end;
$$;

-- ── Sign-in trigger: link existing members, create one only for editors ─────

create or replace function public.handle_auth_user_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(new.email, '')));
  v_name  text;
begin
  if v_email = '' or new.email_confirmed_at is null or coalesce(new.is_anonymous, false) then
    return new;
  end if;

  if exists (select 1 from public.members m where m.user_id = new.id) then
    return new;
  end if;

  -- A member with this email was added by an editor: link it.
  update public.members m
     set user_id = new.id
   where m.email = v_email
     and m.user_id is null;
  if found then
    return new;
  end if;

  -- Visitors are not stored as members (privacy in the public demo).
  if not exists (select 1 from public.workspace_editors e where e.email = v_email) then
    return new;
  end if;

  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1)
  );

  insert into public.members (name, email, user_id)
  values (left(v_name, 120), v_email, new.id)
  on conflict do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_auth_user_member() from public, anon, authenticated;
