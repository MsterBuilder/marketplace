-- Step 2: profiles, listings and listing photos.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again: it skips what already exists.

-- ---------------------------------------------------------------------------
-- Profiles: one per account, created automatically at sign-up.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  location text check (char_length(location) <= 80),
  bio text check (char_length(bio) <= 500),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles
  for select using (true);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Only created if missing, so re-running this file never undoes the
-- ZIP code check that 0003 adds to this function.
do $do$
begin
  if to_regprocedure('public.handle_new_user()') is null then
    execute $sql$
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(new.email, '@', 1)
      ),
      50
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$fn$;
    $sql$;
  end if;
end;
$do$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for anyone who signed up before this script ran.
insert into public.profiles (id, display_name)
select id, left(split_part(email, '@', 1), 50) from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Listings
-- ---------------------------------------------------------------------------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '' check (char_length(description) <= 2000),
  price numeric(10, 2) not null check (price >= 0 and price < 100000000),
  category text not null check (category in (
    'electronics', 'furniture', 'home-garden', 'clothing', 'vehicles',
    'tools', 'sports-outdoors', 'toys-games', 'books-media',
    'collectibles', 'other'
  )),
  condition text not null check (condition in (
    'new', 'like-new', 'good', 'fair', 'for-parts'
  )),
  location text check (char_length(location) <= 80),
  open_to_trades boolean not null default false,
  status text not null default 'active' check (status in ('active', 'sold')),
  photos text[] not null default '{}' check (cardinality(photos) <= 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored
);

create index if not exists listings_created_at_idx on public.listings (created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id);
create index if not exists listings_category_idx on public.listings (category);
create index if not exists listings_search_idx on public.listings using gin (search);

alter table public.listings enable row level security;

drop policy if exists "Listings are public" on public.listings;
create policy "Listings are public" on public.listings
  for select using (true);

drop policy if exists "Users create their own listings" on public.listings;
create policy "Users create their own listings" on public.listings
  for insert to authenticated
  with check ((select auth.uid()) = seller_id);

drop policy if exists "Users update their own listings" on public.listings;
create policy "Users update their own listings" on public.listings
  for update to authenticated
  using ((select auth.uid()) = seller_id)
  with check ((select auth.uid()) = seller_id);

drop policy if exists "Users delete their own listings" on public.listings;
create policy "Users delete their own listings" on public.listings
  for delete to authenticated
  using ((select auth.uid()) = seller_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists listings_touch_updated_at on public.listings;
create trigger listings_touch_updated_at
  before update on public.listings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Photo storage: public to view, each user uploads into a folder named
-- after their own user id.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-photos', 'listing-photos', true, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Listing photos are public" on storage.objects;
create policy "Listing photos are public" on storage.objects
  for select using (bucket_id = 'listing-photos');

drop policy if exists "Users upload their own listing photos" on storage.objects;
create policy "Users upload their own listing photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own listing photos" on storage.objects;
create policy "Users delete their own listing photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'listing-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
