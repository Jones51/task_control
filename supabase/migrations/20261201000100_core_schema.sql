-- T1 · Core schema for Task Control.
-- Shapes mirror src/types/domain.ts (snake_case columns). Length and format
-- checks repeat the Zod limits so the database stays valid even if a caller
-- skips validation.

-- ── Helpers ─────────────────────────────────────────────────────────────────

-- Keeps tasks.updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Stores member emails trimmed and lower-cased so the unique constraint and
-- the sign-up link (see the auth migration) are case-insensitive.
create or replace function public.normalize_member_email()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.email := lower(btrim(new.email));
  return new;
end;
$$;

-- ── Lookups ─────────────────────────────────────────────────────────────────

create table public.members (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  user_id    uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint members_email_key unique (email),
  constraint members_user_id_key unique (user_id),
  constraint members_name_length check (char_length(btrim(name)) between 1 and 120),
  constraint members_email_format check (email ~ '^[^@[:space:]]+@[^@[:space:]]+$' and char_length(email) <= 320)
);
comment on table public.members is
  'People tasks can be assigned to. user_id is set once the person signs in.';

create trigger members_normalize_email
  before insert or update of email on public.members
  for each row execute function public.normalize_member_email();

create table public.projects (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now(),
  constraint projects_name_key unique (name),
  constraint projects_name_length check (char_length(btrim(name)) between 1 and 80)
);

create table public.statuses (
  id       uuid primary key default gen_random_uuid(),
  name     text not null,
  category text not null,
  position integer not null default 0,
  constraint statuses_name_key unique (name),
  constraint statuses_name_length check (char_length(btrim(name)) between 1 and 40),
  constraint statuses_category_check check (category in ('todo', 'in_progress', 'blocked', 'done'))
);
comment on column public.statuses.category is
  'Drives app logic (todo | in_progress | blocked | done); never infer meaning from name.';

-- ── Tasks ───────────────────────────────────────────────────────────────────

-- Lookups use ON DELETE RESTRICT: deleting a project/status/member that is in
-- use fails with SQLSTATE 23503, which the settings UI reports as a clear error.
create table public.tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  details    text,
  project_id uuid references public.projects (id) on delete restrict,
  status_id  uuid references public.statuses (id) on delete restrict,
  priority   smallint,
  flag_color text,
  deadline   date,
  link       text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_title_length check (char_length(btrim(title)) between 1 and 300),
  constraint tasks_details_length check (details is null or char_length(details) <= 5000),
  constraint tasks_priority_check check (priority is null or priority between 1 and 3),
  constraint tasks_flag_color_format check (flag_color is null or flag_color ~ '^#[0-9A-Fa-f]{6}$'),
  -- Only web links: blocks javascript:/data: URLs from ever being rendered as hrefs.
  constraint tasks_link_format check (link is null or (link ~* '^https?://' and char_length(link) <= 2048))
);
comment on column public.tasks.priority is '1 = high, 2 = medium, 3 = low.';

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table public.task_assignees (
  task_id   uuid not null references public.tasks (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete restrict,
  primary key (task_id, member_id)
);

-- ── Indexes ─────────────────────────────────────────────────────────────────

create index tasks_deadline_idx on public.tasks (deadline);
create index tasks_status_id_idx on public.tasks (status_id);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_created_by_idx on public.tasks (created_by);
create index task_assignees_member_id_idx on public.task_assignees (member_id);

-- Trigger helpers are not an API surface.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.normalize_member_email() from public, anon, authenticated;
