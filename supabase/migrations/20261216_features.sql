-- ValoPickr: VIP undo, likes received, ratings, reports, LFG board, public swipe counter.
-- Run once in the Supabase SQL editor (after 20261214_social.sql).

-- ============ Public swipe counter ============
create or replace function total_swipes() returns bigint as $$
  select count(*) from swipes;
$$ language sql stable security definer set search_path = public;
grant execute on function total_swipes() to anon, authenticated;

-- ============ VIP: undo last swipe ============
-- Removes the caller's most recent swipe (last 10 min). If it created a match with no messages yet, the match goes too.
create or replace function vip_undo_swipe() returns uuid as $$
declare s swipes%rowtype; u1 uuid; u2 uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and vip_until > now()) then
    raise exception 'VIP required';
  end if;
  select * into s from swipes where from_user_id = auth.uid() and created_at > now() - interval '10 minutes'
    order by created_at desc limit 1;
  if s.id is null then return null; end if;
  delete from swipes where id = s.id;
  select least(s.from_user_id, s.to_user_id), greatest(s.from_user_id, s.to_user_id) into u1, u2;
  delete from matches m where m.user1_id = u1 and m.user2_id = u2
    and not exists (select 1 from messages where match_id = m.id);
  return s.to_user_id;
end;
$$ language plpgsql security definer set search_path = public;

-- ============ Who liked me ============
-- Everyone sees how many liked them (and rank colours for the blurred preview); only VIPs see who.
create or replace function likes_received()
returns table (user_id uuid, display_name text, avatar_url text, rank text, rank_tier text, agent_mains text[], liked_at timestamptz) as $$
declare vip boolean;
begin
  select coalesce(vip_until > now(), false) into vip from profiles where id = auth.uid();
  return query
    select case when vip then p.id end, case when vip then p.display_name end, case when vip then p.avatar_url end,
           case when vip then p.rank end, p.rank_tier, case when vip then p.agent_mains end, s.created_at
    from swipes s join profiles p on p.id = s.from_user_id
    where s.to_user_id = auth.uid() and s.direction = 'right'
      and not exists (select 1 from swipes mine where mine.from_user_id = auth.uid() and mine.to_user_id = s.from_user_id)
    order by s.created_at desc limit 60;
end;
$$ language plpgsql stable security definer set search_path = public;

-- ============ Ratings (only between matched players) ============
create table if not exists ratings (
  rater_id uuid not null references profiles(id) on delete cascade,
  rated_id uuid not null references profiles(id) on delete cascade,
  score smallint not null check (score in (-1, 1)),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (rater_id, rated_id),
  check (rater_id <> rated_id)
);
alter table ratings enable row level security;

create or replace function are_matched(a uuid, b uuid) returns boolean as $$
  select exists (select 1 from matches where user1_id = least(a, b) and user2_id = greatest(a, b));
$$ language sql stable security definer set search_path = public;

drop policy if exists "Own ratings readable" on ratings;
create policy "Own ratings readable" on ratings for select to authenticated using (auth.uid() = rater_id);
drop policy if exists "Rate matches" on ratings;
create policy "Rate matches" on ratings for insert to authenticated with check (auth.uid() = rater_id and are_matched(rater_id, rated_id));
drop policy if exists "Update own rating" on ratings;
create policy "Update own rating" on ratings for update to authenticated using (auth.uid() = rater_id);

-- Aggregates only, so nobody can see who rated whom.
create or replace view reputation as
  select rated_id as user_id,
         count(*) filter (where score = 1)::int as up,
         count(*) filter (where score = -1)::int as down
  from ratings group by rated_id;
grant select on reputation to anon, authenticated;

-- ============ Reports ============
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles(id) on delete cascade,
  reported_id uuid not null references profiles(id) on delete cascade,
  reason text not null check (reason in ('toxic', 'spam', 'cheating', 'inappropriate', 'fake', 'other')),
  details text check (char_length(details) <= 500),
  context text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);
alter table reports enable row level security;

create or replace function is_admin() returns boolean as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false);
$$ language sql stable security definer set search_path = public;

drop policy if exists "Report others" on reports;
create policy "Report others" on reports for insert to authenticated
  with check (auth.uid() = reporter_id and reporter_id <> reported_id);
drop policy if exists "Admins read reports" on reports;
create policy "Admins read reports" on reports for select to authenticated using (is_admin());
drop policy if exists "Admins update reports" on reports;
create policy "Admins update reports" on reports for update to authenticated using (is_admin());

-- ============ LFG board ============
create table if not exists lfg_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 80),
  body text check (char_length(body) <= 1000),
  region text,
  mode text check (mode in ('competitive', 'unrated', 'premier', 'swiftplay', 'other')),
  rank_min text,
  rank_max text,
  slots int not null default 1 check (slots between 1 and 4),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table if not exists lfg_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references lfg_posts(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists lfg_posts_created_idx on lfg_posts (created_at desc);
create index if not exists lfg_replies_post_idx on lfg_replies (post_id, created_at);
alter table lfg_posts enable row level security;
alter table lfg_replies enable row level security;

drop policy if exists "LFG readable" on lfg_posts;
create policy "LFG readable" on lfg_posts for select to authenticated using (true);
drop policy if exists "LFG post own" on lfg_posts;
create policy "LFG post own" on lfg_posts for insert to authenticated with check (
  auth.uid() = user_id
  and (select count(*) from lfg_posts p where p.user_id = auth.uid() and p.expires_at > now()) < 3
);
drop policy if exists "LFG delete own or admin" on lfg_posts;
create policy "LFG delete own or admin" on lfg_posts for delete to authenticated using (auth.uid() = user_id or is_admin());

drop policy if exists "LFG replies readable" on lfg_replies;
create policy "LFG replies readable" on lfg_replies for select to authenticated using (true);
drop policy if exists "LFG reply own" on lfg_replies;
create policy "LFG reply own" on lfg_replies for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "LFG reply delete own or admin" on lfg_replies;
create policy "LFG reply delete own or admin" on lfg_replies for delete to authenticated using (auth.uid() = user_id or is_admin());

grant execute on function vip_undo_swipe(), likes_received(), are_matched(uuid, uuid), is_admin() to authenticated;

do $$ begin
  alter publication supabase_realtime add table lfg_replies;
exception when duplicate_object then null; end $$;
