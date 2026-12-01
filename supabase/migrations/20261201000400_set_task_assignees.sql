-- T1 · Atomic assignee replacement, called by the tasks API (T5) via
--   supabase.rpc('set_task_assignees', { p_task_id, p_member_ids })
-- SECURITY INVOKER: runs as the caller, so RLS applies.
-- Errors: P0002 when the task does not exist (or is not visible),
--         23503 when a member id does not exist.

create or replace function public.set_task_assignees(p_task_id uuid, p_member_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Locks the task row (serialising concurrent replacements) and bumps
  -- updated_at, since assignees are part of the task.
  update public.tasks t
     set updated_at = now()
   where t.id = p_task_id;
  if not found then
    raise exception 'task % not found', p_task_id using errcode = 'P0002';
  end if;

  delete from public.task_assignees ta
   where ta.task_id = p_task_id
     and not (ta.member_id = any (coalesce(p_member_ids, '{}'::uuid[])));

  insert into public.task_assignees (task_id, member_id)
  select distinct p_task_id, m.member_id
    from unnest(coalesce(p_member_ids, '{}'::uuid[])) as m (member_id)
   where m.member_id is not null
  on conflict (task_id, member_id) do nothing;
end;
$$;

revoke execute on function public.set_task_assignees(uuid, uuid[]) from public, anon;
grant execute on function public.set_task_assignees(uuid, uuid[]) to authenticated;
