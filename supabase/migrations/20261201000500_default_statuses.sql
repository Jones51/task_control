-- T1 · Default statuses. Part of the schema (not seed data) so every
-- environment, including production, starts with a usable workflow.

insert into public.statuses (name, category, position) values
  ('To Do',       'todo',        1),
  ('In Progress', 'in_progress', 2),
  ('Blocked',     'blocked',     3),
  ('Done',        'done',        4)
on conflict (name) do nothing;
