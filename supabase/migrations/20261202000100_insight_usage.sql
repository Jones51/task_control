-- T9 · Daily quota for LLM insight generations.
-- One row per user per day. The insights API calls
--   supabase.rpc('consume_insight_quota', { p_limit })
-- before each LLM generation (rules-only generations are free).
--
-- SECURITY INVOKER: the function runs as the caller, so RLS applies and users
-- can only touch their own rows. Because that means users can also write the
-- table directly through PostgREST, a trigger makes the counter append-only:
-- rows are created for today with count 1, and updates may only increase the
-- count. There is no delete grant, so nobody can reset their own quota.

create table public.insight_usage (
  user_id uuid    not null references auth.users (id) on delete cascade,
  day     date    not null default current_date,
  count   integer not null default 0 check (count >= 0),
  primary key (user_id, day)
);

alter table public.insight_usage enable row level security;

revoke all on table public.insight_usage from anon, authenticated;
grant select, insert, update on table public.insight_usage to authenticated;

create policy "insight_usage: users read their own rows" on public.insight_usage
  for select to authenticated
  using (user_id = (select auth.uid()));
create policy "insight_usage: users insert their own rows" on public.insight_usage
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)) is false
  );
create policy "insight_usage: users update their own rows" on public.insight_usage
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Counter integrity: only "today, starting at 1" inserts and increasing updates.
create or replace function public.insight_usage_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.day <> current_date or new.count > 1 then
      raise exception 'insight_usage rows start today with count 1' using errcode = '42501';
    end if;
  elsif new.user_id <> old.user_id or new.day <> old.day or new.count < old.count then
    raise exception 'insight_usage can only be incremented' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger insight_usage_guard
  before insert or update on public.insight_usage
  for each row execute function public.insight_usage_guard();

-- Atomically counts one generation for the caller and returns whether it is
-- within p_limit. Concurrent calls serialise on the (user_id, day) row, so the
-- limit cannot be overshot. Over the limit: no change, returns false.
create or replace function public.consume_insight_quota(p_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_count integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_limit is null or p_limit < 1 then
    return false;
  end if;

  insert into public.insight_usage as u (user_id, day, count)
  values (v_user, current_date, 1)
  on conflict (user_id, day) do update
     set count = u.count + 1
   where u.count < p_limit
  returning u.count into v_count;

  return v_count is not null;
end;
$$;

revoke execute on function public.consume_insight_quota(integer) from public, anon;
grant execute on function public.consume_insight_quota(integer) to authenticated;
revoke execute on function public.insight_usage_guard() from public, anon, authenticated;
