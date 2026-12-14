-- ValoPickr social features: global chat, groups, invites, VIP.
-- Run once in the Supabase SQL editor. Idempotent where possible.

-- ============ Profiles: invite + VIP columns ============
alter table profiles add column if not exists invite_code text unique;
alter table profiles add column if not exists invited_by uuid references profiles(id) on delete set null;
alter table profiles add column if not exists vip_until timestamptz;

update profiles set invite_code = substr(md5(id::text || random()::text), 1, 8) where invite_code is null;
alter table profiles alter column invite_code set default substr(md5(gen_random_uuid()::text), 1, 8);

-- Users may edit their own profile, but never their privileges or rewards.
-- Security-definer functions below run as the owner and are allowed through.
create or replace function protect_profile_columns()
returns trigger as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.is_admin is distinct from old.is_admin
       or new.vip_until is distinct from old.vip_until
       or new.invited_by is distinct from old.invited_by
       or new.invite_code is distinct from old.invite_code then
      raise exception 'Not allowed to change protected profile fields';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists protect_profile_columns on profiles;
create trigger protect_profile_columns before update on profiles
  for each row execute function protect_profile_columns();

-- ============ Global chat ============
create table if not exists global_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists global_messages_created_idx on global_messages (created_at desc);
alter table global_messages enable row level security;

drop policy if exists "Global chat readable" on global_messages;
create policy "Global chat readable" on global_messages for select to authenticated using (true);
drop policy if exists "Global chat post own" on global_messages;
create policy "Global chat post own" on global_messages for insert to authenticated
  with check (
    auth.uid() = user_id
    -- simple flood guard: max 1 message per 3 seconds
    and not exists (select 1 from global_messages g where g.user_id = auth.uid() and g.created_at > now() - interval '3 seconds')
  );
drop policy if exists "Global chat delete own or admin" on global_messages;
create policy "Global chat delete own or admin" on global_messages for delete to authenticated
  using (auth.uid() = user_id or exists (select 1 from profiles p where p.id = auth.uid() and p.is_admin));

-- ============ Groups ============
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 3 and 40),
  description text check (char_length(description) <= 200),
  owner_id uuid not null references profiles(id) on delete cascade,
  region text,
  max_members int not null default 5 check (max_members between 2 and 10),
  created_at timestamptz not null default now()
);

create table if not exists group_members (
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table if not exists group_messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references groups(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists group_messages_group_idx on group_messages (group_id, created_at);

alter table groups enable row level security;
alter table group_members enable row level security;
alter table group_messages enable row level security;

create or replace function is_group_member(g uuid)
returns boolean as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid());
$$ language sql stable security definer set search_path = public;

drop policy if exists "Groups readable" on groups;
create policy "Groups readable" on groups for select to authenticated using (true);
drop policy if exists "Owner updates group" on groups;
create policy "Owner updates group" on groups for update to authenticated using (auth.uid() = owner_id);
drop policy if exists "Owner deletes group" on groups;
create policy "Owner deletes group" on groups for delete to authenticated using (auth.uid() = owner_id);

drop policy if exists "Members readable" on group_members;
create policy "Members readable" on group_members for select to authenticated using (true);
drop policy if exists "Leave group" on group_members;
create policy "Leave group" on group_members for delete to authenticated
  using (auth.uid() = user_id and role <> 'owner');

drop policy if exists "Group messages for members" on group_messages;
create policy "Group messages for members" on group_messages for select to authenticated using (is_group_member(group_id));
drop policy if exists "Members post" on group_messages;
create policy "Members post" on group_messages for insert to authenticated
  with check (auth.uid() = user_id and is_group_member(group_id));

-- Create + join go through functions so size limits and ownership can't be bypassed.
create or replace function create_group(p_name text, p_description text, p_region text, p_max int)
returns uuid as $$
declare gid uuid;
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if (select count(*) from groups where owner_id = auth.uid()) >= 3 then
    raise exception 'You can own at most 3 groups';
  end if;
  insert into groups (name, description, owner_id, region, max_members)
    values (btrim(p_name), nullif(btrim(p_description), ''), auth.uid(), p_region, coalesce(p_max, 5))
    returning id into gid;
  insert into group_members (group_id, user_id, role) values (gid, auth.uid(), 'owner');
  return gid;
end;
$$ language plpgsql security definer set search_path = public;

create or replace function join_group(p_group uuid)
returns void as $$
declare cap int;
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  select max_members into cap from groups where id = p_group for update;
  if cap is null then raise exception 'Group not found'; end if;
  if (select count(*) from group_members where group_id = p_group) >= cap then
    raise exception 'Group is full';
  end if;
  insert into group_members (group_id, user_id) values (p_group, auth.uid()) on conflict do nothing;
end;
$$ language plpgsql security definer set search_path = public;

-- ============ Invites ============
-- Claim an invite once per account. Every 3 successful invites give the inviter 7 VIP days.
create or replace function claim_invite(p_code text)
returns text as $$
declare inviter uuid; me profiles%rowtype; n int;
begin
  if auth.uid() is null then return 'not_logged_in'; end if;
  select * into me from profiles where id = auth.uid();
  if me.invited_by is not null then return 'already_claimed'; end if;
  if me.created_at < now() - interval '7 days' then return 'too_old'; end if;
  select id into inviter from profiles where invite_code = lower(btrim(p_code));
  if inviter is null then return 'invalid'; end if;
  if inviter = auth.uid() then return 'self'; end if;

  update profiles set invited_by = inviter where id = auth.uid();
  select count(*) into n from profiles where invited_by = inviter;
  if n % 3 = 0 then
    update profiles set vip_until = greatest(coalesce(vip_until, now()), now()) + interval '7 days' where id = inviter;
  end if;
  return 'ok';
end;
$$ language plpgsql security definer set search_path = public;

-- ============ VIP direct message ============
-- VIPs can open a chat with anyone without a mutual like; reuses matches/messages.
create or replace function vip_start_chat(p_target uuid)
returns uuid as $$
declare u1 uuid; u2 uuid; mid uuid;
begin
  if auth.uid() is null then raise exception 'Not logged in'; end if;
  if p_target = auth.uid() then raise exception 'Not allowed'; end if;
  if not exists (select 1 from profiles where id = auth.uid() and vip_until > now()) then
    raise exception 'VIP required';
  end if;
  if not exists (select 1 from profiles where id = p_target) then raise exception 'User not found'; end if;
  select least(auth.uid(), p_target), greatest(auth.uid(), p_target) into u1, u2;
  select id into mid from matches where user1_id = u1 and user2_id = u2;
  if mid is null then
    insert into matches (user1_id, user2_id) values (u1, u2) returning id into mid;
  end if;
  return mid;
end;
$$ language plpgsql security definer set search_path = public;

grant execute on function create_group(text, text, text, int), join_group(uuid), claim_invite(text), vip_start_chat(uuid) to authenticated;

-- ============ Realtime ============
do $$ begin
  alter publication supabase_realtime add table global_messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table group_messages;
exception when duplicate_object then null; end $$;
