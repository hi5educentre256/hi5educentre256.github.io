-- Hi5 Education Centre: owner controls for materials administrators
-- Run once in Supabase SQL Editor after materials-admin-setup.sql.
-- Assistant accounts must first be created in Supabase Authentication > Users.

alter table public.hi5_material_admins
  add column if not exists email text,
  add column if not exists is_active boolean not null default true;

-- Backfill emails for any existing materials-admin rows.
update public.hi5_material_admins a
set email = u.email
from auth.users u
where u.id = a.user_id and a.email is null;

-- Only the existing Hi5 owner/admin can list or change assistant records.
drop policy if exists "Hi5 owners can view materials admins" on public.hi5_material_admins;
create policy "Hi5 owners can view materials admins"
on public.hi5_material_admins for select to authenticated
using (public.is_admin());

create or replace function public.is_material_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.is_admin(), false)
      or exists (
        select 1
        from public.hi5_material_admins a
        where a.user_id = (select auth.uid())
          and a.is_active = true
      );
$$;

revoke all on function public.is_material_admin() from public, anon;
grant execute on function public.is_material_admin() to authenticated;

create or replace function public.manage_hi5_material_admin(
  p_email text,
  p_action text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_email text;
  v_is_already_active boolean := false;
  v_active_count integer := 0;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Only the Hi5 owner can manage materials administrators.';
  end if;

  v_email := lower(trim(p_email));
  if v_email = '' or v_email is null then
    raise exception 'Enter an assistant email address.';
  end if;

  select u.id into v_user_id
  from auth.users u
  where lower(u.email) = v_email
  limit 1;

  if v_user_id is null then
    raise exception 'No Supabase Auth user was found for this email. Create or invite the user in Authentication > Users first.';
  end if;

  if v_email = lower(coalesce((select u.email from auth.users u where u.id = auth.uid()), '')) then
    raise exception 'The owner account cannot be added as a materials-only administrator.';
  end if;

  if p_action in ('approve', 'reactivate') then
    -- Serialise approvals/reactivations so two simultaneous requests cannot exceed four.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('hi5_material_admin_active_limit'));
    select coalesce(bool_or(a.is_active), false) into v_is_already_active
    from public.hi5_material_admins a
    where a.user_id = v_user_id;
    select count(*) into v_active_count
    from public.hi5_material_admins a
    where a.is_active = true;

    if not v_is_already_active and v_active_count >= 4 then
      raise exception 'The limit of four active materials administrators has been reached. Pause or remove an existing assistant before approving another.';
    end if;

    if p_action = 'approve' then
      insert into public.hi5_material_admins(user_id, email, is_active)
      values (v_user_id, v_email, true)
      on conflict (user_id) do update
        set email = excluded.email, is_active = true;
      return 'Materials administrator approved and activated.';
    else
      update public.hi5_material_admins
      set is_active = true, email = v_email
      where user_id = v_user_id;
      if not found then raise exception 'This email is not registered as a materials administrator.'; end if;
      return 'Materials administrator access reactivated.';
    end if;
  elsif p_action = 'pause' then
    update public.hi5_material_admins
    set is_active = false, email = v_email
    where user_id = v_user_id;
    if not found then raise exception 'This email is not registered as a materials administrator.'; end if;
    return 'Materials administrator paused. Further materials access is blocked.';
    elsif p_action = 'remove' then
    delete from public.hi5_material_admins where user_id = v_user_id;
    if not found then raise exception 'This email is not registered as a materials administrator.'; end if;
    return 'Materials administrator permission removed.';
  else
    raise exception 'Unsupported administrator action.';
  end if;
end;
$$;

revoke all on function public.manage_hi5_material_admin(text, text) from public, anon;
grant execute on function public.manage_hi5_material_admin(text, text) to authenticated;
