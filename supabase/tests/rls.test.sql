-- T1 · Schema, RLS and auth-trigger tests. Run with: npx supabase test db
-- Everything runs inside a transaction that is rolled back.
begin;
create extension if not exists pgtap with schema extensions;

select plan(36);

-- ── Structure ───────────────────────────────────────────────────────────────

select ok(
  (select bool_and(c.relrowsecurity) and count(*) = 5
     from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname in ('members', 'projects', 'statuses', 'tasks', 'task_assignees')),
  'RLS is enabled on every table'
);

select results_eq(
  'select name, category, position from public.statuses order by position',
  $$values ('To Do'::text, 'todo'::text, 1), ('In Progress', 'in_progress', 2),
           ('Blocked', 'blocked', 3), ('Done', 'done', 4)$$,
  'default statuses are seeded by the migration'
);

-- ── Fixtures (as postgres) ──────────────────────────────────────────────────

insert into public.members (id, name, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'Ava Lindqvist', ' Ava@LumenWorks.example '),
  ('00000000-0000-0000-0000-0000000000a2', 'Ben Okafor',    'ben@lumenworks.example');

select is(
  (select email from public.members where id = '00000000-0000-0000-0000-0000000000a1'),
  'ava@lumenworks.example',
  'member emails are stored trimmed and lower-cased'
);

select throws_ok(
  $$insert into public.members (name, email) values ('Dup', 'AVA@lumenworks.example')$$,
  '23505', null,
  'member email is unique case-insensitively'
);

-- ── Auth trigger ────────────────────────────────────────────────────────────

-- Editors (managed by the owner). Only editors get a member created on sign-in.
insert into public.workspace_editors (email) values
  ('cora@lumenworks.example'), ('dev@lumenworks.example'), ('eli.north@lumenworks.example');

-- 1. Existing member is linked by email; no duplicate is created.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000001', 'AVA@lumenworks.example', now(), '{"full_name": "Ava L."}');

select is(
  (select user_id from public.members where id = '00000000-0000-0000-0000-0000000000a1'),
  '11111111-0000-0000-0000-000000000001'::uuid,
  'sign-up links the existing member with the same email'
);
select is(
  (select count(*)::int from public.members where email = 'ava@lumenworks.example'),
  1,
  'linking does not create a second member'
);
select is(
  (select name from public.members where id = '00000000-0000-0000-0000-0000000000a1'),
  'Ava Lindqvist',
  'linking keeps the member name chosen by the team'
);

-- 2. Unknown email: member created from full_name.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000002', 'cora@lumenworks.example', now(),
   '{"full_name": "Cora Mbeki", "name": "Cora"}');
select is(
  (select name from public.members where user_id = '11111111-0000-0000-0000-000000000002'),
  'Cora Mbeki',
  'sign-up creates a member named from full_name'
);

-- 3. Falls back to "name".
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000003', 'dev@lumenworks.example', now(), '{"name": "Dev Ramos"}');
select is(
  (select name from public.members where user_id = '11111111-0000-0000-0000-000000000003'),
  'Dev Ramos',
  'sign-up falls back to the name claim'
);

-- 4. Falls back to the email local part.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000004', 'eli.north@lumenworks.example', now(), '{}');
select is(
  (select name from public.members where user_id = '11111111-0000-0000-0000-000000000004'),
  'eli.north',
  'sign-up falls back to the email local part'
);

-- 5. Unconfirmed email: nothing until the email is confirmed.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000005', 'ben@lumenworks.example', null, '{}');
select is(
  (select user_id from public.members where id = '00000000-0000-0000-0000-0000000000a2'),
  null,
  'an unconfirmed sign-up does not claim a member'
);
update auth.users set email_confirmed_at = now() where id = '11111111-0000-0000-0000-000000000005';
select is(
  (select user_id from public.members where id = '00000000-0000-0000-0000-0000000000a2'),
  '11111111-0000-0000-0000-000000000005'::uuid,
  'confirming the email links the member'
);

-- 6. A visitor (not an editor, no member with that email) is not stored.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('11111111-0000-0000-0000-000000000006', 'visitor@example.com', now(), '{"full_name": "Demo Visitor"}');
select is(
  (select count(*)::int from public.members where email = 'visitor@example.com'),
  0,
  'a non-editor sign-in does not create a member'
);

-- ── Task fixtures ───────────────────────────────────────────────────────────

insert into public.projects (id, name) values
  ('00000000-0000-0000-0000-0000000000b1', 'pgTAP Fixture Project');
insert into public.tasks (id, title, project_id, status_id, priority) values
  ('00000000-0000-0000-0000-0000000000c1', 'Draft release notes',
   '00000000-0000-0000-0000-0000000000b1',
   (select id from public.statuses where category = 'todo'), 2);

-- ── anon gets nothing ───────────────────────────────────────────────────────

set local role anon;
set local request.jwt.claims to '{"role": "anon"}';

select throws_ok('select * from public.tasks', '42501', null, 'anon cannot read tasks');
select throws_ok('select * from public.members', '42501', null, 'anon cannot read members');
select throws_ok('select * from public.task_assignees', '42501', null, 'anon cannot read task_assignees');
select throws_ok(
  $$insert into public.projects (name) values ('Hijack')$$,
  '42501', null, 'anon cannot insert projects'
);
select throws_ok(
  $$select public.set_task_assignees('00000000-0000-0000-0000-0000000000c1', '{}')$$,
  '42501', null, 'anon cannot call set_task_assignees'
);

reset role;

-- ── Anonymous sign-ins (role authenticated, is_anonymous claim) see nothing ─

set local role authenticated;
set local request.jwt.claims to
  '{"sub": "11111111-0000-0000-0000-000000000009", "role": "authenticated", "is_anonymous": true}';

select is_empty('select * from public.tasks', 'anonymous-sign-in users cannot read tasks');

reset role;

-- ── Signed-in users read and write ──────────────────────────────────────────

set local role authenticated;
set local request.jwt.claims to
  '{"sub": "11111111-0000-0000-0000-000000000002", "role": "authenticated"}';

select is((select count(*)::int from public.tasks where id = '00000000-0000-0000-0000-0000000000c1'), 1, 'authenticated users can read tasks');
select is((select count(*)::int from public.statuses), 4, 'authenticated users can read statuses');

insert into public.tasks (id, title) values ('00000000-0000-0000-0000-0000000000c2', 'Plan onboarding survey');
select is(
  (select created_by from public.tasks where id = '00000000-0000-0000-0000-0000000000c2'),
  '11111111-0000-0000-0000-000000000002'::uuid,
  'created_by defaults to the signed-in user'
);

update public.tasks set updated_at = '2000-01-01' where id = '00000000-0000-0000-0000-0000000000c2';
select ok(
  (select updated_at > now() - interval '1 minute' from public.tasks where id = '00000000-0000-0000-0000-0000000000c2'),
  'updated_at is maintained by the trigger'
);

select lives_ok(
  $$select public.set_task_assignees('00000000-0000-0000-0000-0000000000c1',
      array['00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a2',
            '00000000-0000-0000-0000-0000000000a2']::uuid[])$$,
  'set_task_assignees accepts duplicates'
);
select set_eq(
  $$select member_id from public.task_assignees where task_id = '00000000-0000-0000-0000-0000000000c1'$$,
  $$values ('00000000-0000-0000-0000-0000000000a1'::uuid), ('00000000-0000-0000-0000-0000000000a2'::uuid)$$,
  'set_task_assignees inserts the given members'
);

select public.set_task_assignees('00000000-0000-0000-0000-0000000000c1',
  array['00000000-0000-0000-0000-0000000000a2']::uuid[]);
select set_eq(
  $$select member_id from public.task_assignees where task_id = '00000000-0000-0000-0000-0000000000c1'$$,
  $$values ('00000000-0000-0000-0000-0000000000a2'::uuid)$$,
  'set_task_assignees replaces the previous assignees'
);

select throws_ok(
  $$select public.set_task_assignees('00000000-0000-0000-0000-0000000000c1',
      array['00000000-0000-0000-0000-0000000000ff']::uuid[])$$,
  '23503', null, 'set_task_assignees rejects unknown members'
);
select throws_ok(
  $$select public.set_task_assignees('00000000-0000-0000-0000-0000000000ff', '{}')$$,
  'P0002', null, 'set_task_assignees reports a missing task'
);

-- ── Constraints ─────────────────────────────────────────────────────────────

select throws_ok(
  $$insert into public.tasks (title, priority) values ('Bad priority', 4)$$,
  '23514', null, 'priority must be 1-3'
);
select throws_ok(
  $$insert into public.tasks (title, link) values ('Bad link', 'javascript:alert(1)')$$,
  '23514', null, 'link must be http(s)'
);
select throws_ok(
  $$delete from public.statuses where category = 'todo'$$,
  '23503', null, 'a status in use cannot be deleted'
);

delete from public.tasks where id = '00000000-0000-0000-0000-0000000000c1';
select is_empty(
  $$select 1 from public.task_assignees where task_id = '00000000-0000-0000-0000-0000000000c1'$$,
  'deleting a task cascades to its assignees'
);

reset role;

-- ── Signed-in viewers (not editors) are read-only ──────────────────────────

set local role authenticated;
set local request.jwt.claims to
  '{"sub": "11111111-0000-0000-0000-000000000006", "role": "authenticated"}';

select is((select public.is_editor()), false, 'a visitor is not an editor');
select ok((select count(*) from public.tasks) > 0, 'viewers can read tasks');
select throws_ok(
  $$insert into public.projects (name) values ('Viewer project')$$,
  '42501', null, 'viewers cannot insert'
);
select is_empty(
  $$update public.tasks set title = 'Hijacked' returning id$$,
  'viewers cannot update tasks'
);

reset role;

select * from finish();
rollback;
