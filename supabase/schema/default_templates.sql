-- Default templates master data
create table if not exists public.default_templates (
  id uuid primary key default gen_random_uuid(),
  category text,
  thumbnail_url text,
  background_image_url text,
  background_color text,
  is_background_colored boolean not null default false,
  items jsonb,
  animation_type text not null default 'default',
  canvas_width integer,
  canvas_height integer
);

alter table public.default_templates
  add column if not exists animation_type text not null default 'default',
  add column if not exists canvas_width integer,
  add column if not exists canvas_height integer;

alter table public.default_templates enable row level security;

drop policy if exists "Anyone can read default templates" on public.default_templates;

create policy "Anyone can read default templates"
on public.default_templates
for select
to anon, authenticated
using (true);
