-- Step 3: messaging between buyers and sellers, recording who bought an
-- item, and ratings both ways. Run once in Supabase: SQL Editor -> New query
-- -> paste -> Run (after 0001). It is safe to run again.

-- ---------------------------------------------------------------------------
-- Conversations: one per (listing, buyer). Only the two people in it can
-- see it.
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  buyer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  last_message_body text not null default '',
  last_sender_id uuid references public.profiles (id) on delete set null,
  buyer_last_read_at timestamptz not null default now(),
  seller_last_read_at timestamptz not null default '-infinity',
  unique (listing_id, buyer_id),
  check (buyer_id <> seller_id)
);

create index if not exists conversations_buyer_idx on public.conversations (buyer_id, last_message_at desc);
create index if not exists conversations_seller_idx on public.conversations (seller_id, last_message_at desc);

alter table public.conversations enable row level security;

drop policy if exists "People see their own conversations" on public.conversations;
create policy "People see their own conversations" on public.conversations
  for select to authenticated
  using ((select auth.uid()) in (buyer_id, seller_id));

-- A buyer can start a conversation about someone else's active listing.
drop policy if exists "Buyers start conversations" on public.conversations;
create policy "Buyers start conversations" on public.conversations
  for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = conversations.seller_id
        and l.seller_id <> (select auth.uid())
        and l.status = 'active'
    )
  );
-- No update/delete policies: the triggers and functions below keep the
-- summary columns up to date.

-- ---------------------------------------------------------------------------
-- Messages
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);

alter table public.messages enable row level security;

drop policy if exists "People read messages in their conversations" on public.messages;
create policy "People read messages in their conversations" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (select auth.uid()) in (c.buyer_id, c.seller_id)
    )
  );

drop policy if exists "People send messages in their conversations" on public.messages;
create policy "People send messages in their conversations" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (select auth.uid()) in (c.buyer_id, c.seller_id)
    )
  );

-- Keep the conversation's preview, ordering and the sender's "read up to"
-- time in step with each new message.
create or replace function public.on_message_sent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations c
  set last_message_at = new.created_at,
      last_message_body = left(new.body, 140),
      last_sender_id = new.sender_id,
      buyer_last_read_at = case when new.sender_id = c.buyer_id then new.created_at else c.buyer_last_read_at end,
      seller_last_read_at = case when new.sender_id = c.seller_id then new.created_at else c.seller_last_read_at end
  where c.id = new.conversation_id;
  return new;
end;
$$;

drop trigger if exists messages_after_insert on public.messages;
create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.on_message_sent();

-- Called when someone opens a conversation.
create or replace function public.mark_conversation_read(conversation uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.conversations
  set buyer_last_read_at = case when buyer_id = auth.uid() then now() else buyer_last_read_at end,
      seller_last_read_at = case when seller_id = auth.uid() then now() else seller_last_read_at end
  where id = conversation and auth.uid() in (buyer_id, seller_id);
$$;

revoke execute on function public.mark_conversation_read(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Who bought it: the seller picks someone who messaged them about the item.
-- ---------------------------------------------------------------------------
alter table public.listings
  add column if not exists sold_to uuid references public.profiles (id) on delete set null;

create or replace function public.check_sold_to()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active' then
    new.sold_to := null;
  elsif new.sold_to is not null and not exists (
    select 1 from public.conversations c
    where c.listing_id = new.id and c.buyer_id = new.sold_to
  ) then
    raise exception 'The buyer must be someone who messaged you about this item';
  end if;
  return new;
end;
$$;

drop trigger if exists listings_check_sold_to on public.listings;
create trigger listings_check_sold_to
  before insert or update of status, sold_to on public.listings
  for each row execute function public.check_sold_to();

-- ---------------------------------------------------------------------------
-- Ratings: after a sale, the seller rates the buyer and the buyer rates the
-- seller, once each per item. Ratings are public.
-- ---------------------------------------------------------------------------
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  rater_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ratee_id uuid not null references public.profiles (id) on delete cascade,
  -- The role of the person being rated in this sale.
  ratee_role text not null check (ratee_role in ('buyer', 'seller')),
  stars smallint not null check (stars between 1 and 5),
  comment text check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (listing_id, rater_id),
  check (rater_id <> ratee_id)
);

create index if not exists ratings_ratee_idx on public.ratings (ratee_id, created_at desc);

alter table public.ratings enable row level security;

drop policy if exists "Ratings are public" on public.ratings;
create policy "Ratings are public" on public.ratings
  for select using (true);

drop policy if exists "Buyer and seller rate each other" on public.ratings;
create policy "Buyer and seller rate each other" on public.ratings
  for insert to authenticated
  with check (
    rater_id = (select auth.uid())
    and exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.status = 'sold'
        and l.sold_to is not null
        and (
          (ratee_role = 'buyer' and l.seller_id = rater_id and l.sold_to = ratee_id)
          or (ratee_role = 'seller' and l.sold_to = rater_id and l.seller_id = ratee_id)
        )
    )
  );

drop policy if exists "People edit their own ratings" on public.ratings;
create policy "People edit their own ratings" on public.ratings
  for update to authenticated
  using (rater_id = (select auth.uid()))
  with check (rater_id = (select auth.uid()));

-- Only stars and comment can change after a rating is left.
create or replace function public.ratings_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.listing_id := old.listing_id;
  new.rater_id := old.rater_id;
  new.ratee_id := old.ratee_id;
  new.ratee_role := old.ratee_role;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists ratings_before_update on public.ratings;
create trigger ratings_before_update
  before update on public.ratings
  for each row execute function public.ratings_before_update();

-- Average stars per person, split by their role.
create or replace view public.profile_rating_summary
with (security_invoker = true) as
select
  ratee_id as profile_id,
  ratee_role as role,
  round(avg(stars)::numeric, 1) as average,
  count(*)::int as count
from public.ratings
group by ratee_id, ratee_role;

grant select on public.profile_rating_summary to anon, authenticated;
