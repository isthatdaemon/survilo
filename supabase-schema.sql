-- Run this in Supabase SQL Editor to store trees and letters

create table if not exists public.trees (
  code text primary key,
  user_id text,
  first_name text not null,
  last_name text not null,
  email text not null,
  tree_design text not null default 'classic',
  created_at timestamptz not null default now()
);

create table if not exists public.letters (
  id text primary key,
  tree_code text not null references public.trees(code) on delete cascade,
  sender_name text not null,
  is_anonymous boolean not null default false,
  message text not null,
  gift_type text not null default 'snowflake',
  created_at timestamptz not null default now()
);

alter table public.trees enable row level security;
alter table public.letters enable row level security;

grant usage on schema public to anon, authenticated;
grant all on table public.trees to anon, authenticated;
grant all on table public.letters to anon, authenticated;

drop policy if exists "Public read trees" on public.trees;
drop policy if exists "Public insert trees" on public.trees;
drop policy if exists "Public update trees" on public.trees;
create policy "Public read trees" on public.trees for select using (true);
create policy "Public insert trees" on public.trees for insert with check (true);
create policy "Public update trees" on public.trees for update using (true);

drop policy if exists "Public read letters" on public.letters;
drop policy if exists "Public insert letters" on public.letters;
create policy "Public read letters" on public.letters for select using (true);
create policy "Public insert letters" on public.letters for insert with check (true);

insert into public.trees (code, user_id, first_name, last_name, email, tree_design)
values ('NATVRA-2026', 'demo', 'ნინო', 'ბერიძე', 'demo@natvra.ge', 'classic')
on conflict (code) do nothing;
