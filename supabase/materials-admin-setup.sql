-- Hi5 Education Centre: materials-only administrator access
-- Run this migration in the Supabase SQL Editor as project owner.
-- Keep the existing public.is_admin() function unchanged.

create table if not exists public.hi5_material_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.hi5_material_admins enable row level security;
revoke all on public.hi5_material_admins from anon, authenticated;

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
      );
$$;

revoke all on function public.is_material_admin() from public, anon;
grant execute on function public.is_material_admin() to authenticated;

-- Material records: grant uploader access only to this table.
grant select, insert, update, delete on public.learning_materials to authenticated;

drop policy if exists "Hi5 material admins can view learning materials" on public.learning_materials;
create policy "Hi5 material admins can view learning materials"
on public.learning_materials for select to authenticated
using (public.is_material_admin());

drop policy if exists "Hi5 material admins can add learning materials" on public.learning_materials;
create policy "Hi5 material admins can add learning materials"
on public.learning_materials for insert to authenticated
with check (public.is_material_admin());

drop policy if exists "Hi5 material admins can update learning materials" on public.learning_materials;
create policy "Hi5 material admins can update learning materials"
on public.learning_materials for update to authenticated
using (public.is_material_admin())
with check (public.is_material_admin());

drop policy if exists "Hi5 material admins can delete learning materials" on public.learning_materials;
create policy "Hi5 material admins can delete learning materials"
on public.learning_materials for delete to authenticated
using (public.is_material_admin());

-- Storage access for the existing learning-materials bucket.
drop policy if exists "Hi5 material admins can read learning files" on storage.objects;
create policy "Hi5 material admins can read learning files"
on storage.objects for select to authenticated
using (bucket_id = 'learning-materials' and public.is_material_admin());

drop policy if exists "Hi5 material admins can upload learning files" on storage.objects;
create policy "Hi5 material admins can upload learning files"
on storage.objects for insert to authenticated
with check (bucket_id = 'learning-materials' and public.is_material_admin());

drop policy if exists "Hi5 material admins can update learning files" on storage.objects;
create policy "Hi5 material admins can update learning files"
on storage.objects for update to authenticated
using (bucket_id = 'learning-materials' and public.is_material_admin())
with check (bucket_id = 'learning-materials' and public.is_material_admin());

drop policy if exists "Hi5 material admins can delete learning files" on storage.objects;
create policy "Hi5 material admins can delete learning files"
on storage.objects for delete to authenticated
using (bucket_id = 'learning-materials' and public.is_material_admin());

-- After creating each assistant as an Auth user, grant materials-only access:
-- insert into public.hi5_material_admins (user_id)
-- select id from auth.users where lower(email) = lower('assistant@example.com')
-- on conflict (user_id) do nothing;
--
-- To revoke an assistant's materials-only access:
-- delete from public.hi5_material_admins
-- where user_id = (select id from auth.users where lower(email) = lower('assistant@example.com'));
--
-- IMPORTANT: do not add assistants to any existing general-admin table.
