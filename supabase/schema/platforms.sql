create table if not exists public.platforms (
  id uuid primary key default gen_random_uuid(),
  platform_name text not null unique,
  platform_logo text not null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_platforms_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_platforms_updated on public.platforms;

create trigger on_platforms_updated
before update on public.platforms
for each row
execute procedure public.handle_platforms_updated_at();

alter table public.platforms enable row level security;

drop policy if exists "Anyone can read active platforms" on public.platforms;

create policy "Anyone can read active platforms"
on public.platforms
for select
to anon, authenticated
using (is_active = true);

insert into public.platforms (id, platform_name, platform_logo, sort_order)
values
  ('00000000-0000-4000-8000-000000000001', '인스타그램', 'instagram', 1),
  ('00000000-0000-4000-8000-000000000002', '틱톡', 'tiktok', 2),
  ('00000000-0000-4000-8000-000000000003', '유튜브', 'youtube', 3),
  ('00000000-0000-4000-8000-000000000004', '스레드', 'threads', 4),
  ('00000000-0000-4000-8000-000000000005', '페이스북', 'facebook', 5),
  ('00000000-0000-4000-8000-000000000006', 'X', 'x', 6),
  ('00000000-0000-4000-8000-000000000011', '웹사이트', 'website', 7),
  ('00000000-0000-4000-8000-000000000012', '치지직', 'chzzk', 8),
  ('00000000-0000-4000-8000-000000000013', '숲', 'soop', 9),
  ('00000000-0000-4000-8000-000000000014', '스포티파이', 'spotify', 10),
  ('00000000-0000-4000-8000-000000000008', 'Apple Music', 'apple-music', 11),
  ('00000000-0000-4000-8000-000000000009', '사운드클라우드', 'soundcloud', 12)
on conflict (id) do update set
  platform_name = excluded.platform_name,
  platform_logo = excluded.platform_logo,
  sort_order = excluded.sort_order,
  is_active = true;

update public.platforms
set is_active = false
where platform_logo in ('pinterest', 'email');

alter table public.profile_links
  add column if not exists platform_id uuid references public.platforms(id);

alter table public.profile_links
  alter column type drop not null;

update public.profile_links as profile_link
set platform_id = platform.id
from public.platforms as platform
where profile_link.platform_id is null
  and (
    (profile_link.type::text = 'instagram' and platform.platform_logo = 'instagram')
    or (profile_link.type::text = 'youtube' and platform.platform_logo = 'youtube')
    or (profile_link.type::text = 'tiktok' and platform.platform_logo = 'tiktok')
    or (profile_link.type::text = 'twitter' and platform.platform_logo = 'x')
    or (profile_link.type::text = 'email' and platform.platform_logo = 'email')
  );

drop index if exists public.profile_links_user_platform_unique;

with ranked_profile_links as (
  select
    id,
    row_number() over (
      partition by user_id, platform_id
      order by updated_at desc, created_at desc, id
    ) as row_number
  from public.profile_links
  where platform_id is not null
)
delete from public.profile_links
using ranked_profile_links
where profile_links.id = ranked_profile_links.id
  and ranked_profile_links.row_number > 1;

create unique index if not exists profile_links_user_platform_unique
  on public.profile_links (user_id, platform_id);
