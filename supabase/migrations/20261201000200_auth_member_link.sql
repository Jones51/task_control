-- T1 · Link auth users to members.
-- When a user signs up (or confirms their email), link the member that has the
-- same email, or create one from the OAuth profile. Only confirmed emails are
-- linked, so nobody can claim a member by signing up with an address they do
-- not own. Anonymous users are ignored.
--
-- SECURITY DEFINER is required: the trigger runs as supabase_auth_admin, which
-- has no rights on public.members. search_path is empty and every name is
-- fully qualified.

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

  -- Already linked (e.g. re-confirmation): nothing to do.
  if exists (select 1 from public.members m where m.user_id = new.id) then
    return new;
  end if;

  -- Existing member invited before their first sign-in.
  update public.members m
     set user_id = new.id
   where m.email = v_email
     and m.user_id is null;
  if found then
    return new;
  end if;

  v_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(v_email, '@', 1)
  );

  -- ON CONFLICT: a member with this email is already linked to another auth
  -- user; never steal it, and never block the sign-up.
  insert into public.members (name, email, user_id)
  values (left(v_name, 120), v_email, new.id)
  on conflict do nothing;

  return new;
end;
$$;

revoke execute on function public.handle_auth_user_member() from public, anon, authenticated;

create trigger on_auth_user_created_link_member
  after insert on auth.users
  for each row execute function public.handle_auth_user_member();

-- Email/password sign-ups with confirmation enabled are inserted unconfirmed.
create trigger on_auth_user_confirmed_link_member
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_auth_user_member();
