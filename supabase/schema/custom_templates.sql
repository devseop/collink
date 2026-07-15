create table if not exists public.custom_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_template_id uuid references public.default_templates(id),
  category text,
  background_image_url text,
  background_color text,
  is_background_colored boolean not null default false,
  items jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  template_thumbnail text,
  animation_type text not null default 'default',
  canvas_width integer,
  canvas_height integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_custom_templates_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists on_custom_templates_updated on public.custom_templates;

create trigger on_custom_templates_updated
before update on public.custom_templates
for each row
execute procedure public.handle_custom_templates_updated_at();

alter table public.custom_templates enable row level security;

drop policy if exists "Users manage own custom templates" on public.custom_templates;
drop policy if exists "Allow read published custom templates" on public.custom_templates;

create policy "Users manage own custom templates"
on public.custom_templates
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Allow read published custom templates"
on public.custom_templates
for select
to anon, authenticated
using (is_published = true);

alter table if exists public.custom_templates
  add column if not exists source_template_id uuid references public.default_templates(id),
  add column if not exists template_thumbnail text,
  add column if not exists animation_type text not null default 'default',
  add column if not exists canvas_width integer,
  add column if not exists canvas_height integer,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.custom_template_items (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.custom_templates(id) on delete cascade,
  type text not null check (type in ('image', 'text')),
  pos_x double precision not null default 0,
  pos_y double precision not null default 0,
  rotation double precision not null default 0,
  z_index integer,
  order_index integer,
  image_url text,
  width double precision,
  height double precision,
  scale_percent double precision,
  text_content text,
  font_size double precision,
  font_weight integer,
  font_family text,
  font_color text,
  link_url text,
  link_description text,
  has_link boolean,
  text_decoration text,
  created_at timestamptz not null default now()
);

alter table if exists public.custom_template_items
  add column if not exists rotation double precision not null default 0,
  add column if not exists z_index integer,
  add column if not exists order_index integer,
  add column if not exists width double precision,
  add column if not exists height double precision,
  add column if not exists scale_percent double precision,
  add column if not exists link_url text,
  add column if not exists link_description text,
  add column if not exists has_link boolean,
  add column if not exists text_decoration text,
  add column if not exists created_at timestamptz not null default now();

alter table public.custom_template_items enable row level security;

drop policy if exists "Users manage own custom template items" on public.custom_template_items;
drop policy if exists "Allow read published custom template items" on public.custom_template_items;

create policy "Users manage own custom template items"
on public.custom_template_items
for all
to authenticated
using (
  exists (
    select 1
    from public.custom_templates
    where custom_templates.id = custom_template_items.template_id
      and custom_templates.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.custom_templates
    where custom_templates.id = custom_template_items.template_id
      and custom_templates.user_id = (select auth.uid())
  )
);

create policy "Allow read published custom template items"
on public.custom_template_items
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.custom_templates
    where custom_templates.id = custom_template_items.template_id
      and custom_templates.is_published = true
  )
);

create index if not exists custom_template_items_template_order_idx
  on public.custom_template_items (template_id, order_index);
