-- T1 · Row Level Security.
-- Single shared workspace: every signed-in (non-anonymous) user can read and
-- write every row. anon gets nothing: no policies and no table privileges.
-- Anonymous sign-ins also carry the `authenticated` role, so policies check
-- the is_anonymous claim as a second guard (they are disabled in config too).

alter table public.members        enable row level security;
alter table public.projects       enable row level security;
alter table public.statuses       enable row level security;
alter table public.tasks          enable row level security;
alter table public.task_assignees enable row level security;

revoke all on table
  public.members, public.projects, public.statuses, public.tasks, public.task_assignees
  from anon;

grant select, insert, update, delete on table
  public.members, public.projects, public.statuses, public.tasks, public.task_assignees
  to authenticated;

-- `(select ...)` lets Postgres evaluate the JWT check once per statement.

-- members
create policy "members: signed-in users can read" on public.members
  for select to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "members: signed-in users can insert" on public.members
  for insert to authenticated
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "members: signed-in users can update" on public.members
  for update to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false)
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "members: signed-in users can delete" on public.members
  for delete to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

-- projects
create policy "projects: signed-in users can read" on public.projects
  for select to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "projects: signed-in users can insert" on public.projects
  for insert to authenticated
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "projects: signed-in users can update" on public.projects
  for update to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false)
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "projects: signed-in users can delete" on public.projects
  for delete to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

-- statuses
create policy "statuses: signed-in users can read" on public.statuses
  for select to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "statuses: signed-in users can insert" on public.statuses
  for insert to authenticated
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "statuses: signed-in users can update" on public.statuses
  for update to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false)
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "statuses: signed-in users can delete" on public.statuses
  for delete to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

-- tasks
create policy "tasks: signed-in users can read" on public.tasks
  for select to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "tasks: signed-in users can insert" on public.tasks
  for insert to authenticated
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "tasks: signed-in users can update" on public.tasks
  for update to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false)
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "tasks: signed-in users can delete" on public.tasks
  for delete to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);

-- task_assignees
create policy "task_assignees: signed-in users can read" on public.task_assignees
  for select to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "task_assignees: signed-in users can insert" on public.task_assignees
  for insert to authenticated
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "task_assignees: signed-in users can update" on public.task_assignees
  for update to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false)
  with check ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
create policy "task_assignees: signed-in users can delete" on public.task_assignees
  for delete to authenticated
  using ((select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false);
