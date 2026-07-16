-- Profiles table keeps auth user metadata such as username and avatar URL
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  avatar_url text,
  display_name text,
  bio text,
  is_user_visited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists display_name text,
  add column if not exists bio text;

create unique index if not exists profiles_username_lower_unique
  on public.profiles (lower(username))
  where username is not null;

create or replace function public.is_username_available(
  candidate text
)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not exists (
    select 1
    from public.profiles
    where lower(username) = lower(trim(candidate))
      and id <> auth.uid()
  );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to authenticated;

create or replace function public.handle_profiles_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_profiles_updated on public.profiles;

create trigger on_profiles_updated
before update on public.profiles
for each row
execute procedure public.handle_profiles_updated_at();

alter table public.profiles
  enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Anyone can read public profiles" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

create policy "Users can read own profile"
on public.profiles
for select
to authenticated
using ((select auth.uid()) = id);

create policy "Anyone can read public profiles"
on public.profiles
for select
to anon, authenticated
using (username is not null);

create policy "Users can insert own profile"
on public.profiles
for insert
to authenticated
with check ((select auth.uid()) = id);

create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

-- Storage bucket for profile images (run once)
insert into storage.buckets (id, name, public)
values ('profile-images', 'profile-images', true)
on conflict (id) do nothing;

drop policy if exists "Anyone can view profile images" on storage.objects;
drop policy if exists "Users can insert their profile images" on storage.objects;
drop policy if exists "Users can delete their profile images" on storage.objects;

create policy "Anyone can view profile images"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'profile-images');

create policy "Users can insert their profile images"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'profile-images' and (select auth.uid()) = owner);

create policy "Users can delete their profile images"
on storage.objects
for delete
to authenticated
using (bucket_id = 'profile-images' and (select auth.uid()) = owner);
