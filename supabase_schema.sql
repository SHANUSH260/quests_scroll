-- ============================================================
-- QUESTSCROLL — FULL DATABASE SCHEMA
-- Run this entire file in Supabase SQL Editor (one paste, run once)
-- ============================================================

-- ── PROFILES ──
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  display_name text not null,
  level integer not null default 1,
  xp integer not null default 0,
  streak_days integer not null default 0,
  last_active date default current_date,
  created_at timestamptz default now()
);

-- ── STUDY PLANS ──
create table if not exists study_plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  name text not null,
  source text default 'manual', -- 'manual' | 'pdf' | 'text'
  created_at timestamptz default now()
);

-- ── PLAN SECTIONS (chapters/headers) ──
create table if not exists plan_sections (
  id uuid default gen_random_uuid() primary key,
  plan_id uuid references study_plans(id) on delete cascade not null,
  title text not null,
  order_index integer default 0
);

-- ── PLAN TOPICS (checkbox items under a section) ──
create table if not exists plan_topics (
  id uuid default gen_random_uuid() primary key,
  section_id uuid references plan_sections(id) on delete cascade not null,
  text text not null,
  done boolean default false,
  order_index integer default 0
);

-- ── FRIENDSHIPS (one row per relationship, status tracks state) ──
create table if not exists friendships (
  id uuid default gen_random_uuid() primary key,
  requester_id uuid references profiles(id) on delete cascade not null,
  recipient_id uuid references profiles(id) on delete cascade not null,
  status text not null default 'pending', -- 'pending' | 'accepted'
  created_at timestamptz default now(),
  unique(requester_id, recipient_id)
);

-- ── CHAT MESSAGES ──
create table if not exists chat_messages (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references profiles(id) on delete cascade not null,
  recipient_id uuid references profiles(id) on delete cascade not null,
  text text not null,
  created_at timestamptz default now()
);

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table profiles enable row level security;
alter table study_plans enable row level security;
alter table plan_sections enable row level security;
alter table plan_topics enable row level security;
alter table friendships enable row level security;
alter table chat_messages enable row level security;

-- Profiles: everyone can read (needed for friend search), only owner can update
drop policy if exists "profiles_select_all" on profiles;
create policy "profiles_select_all" on profiles for select using (true);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update using (auth.uid() = id);

-- Study plans: only owner
drop policy if exists "plans_all_own" on study_plans;
create policy "plans_all_own" on study_plans for all using (auth.uid() = user_id);

-- Plan sections: only via owned plan
drop policy if exists "sections_all_own" on plan_sections;
create policy "sections_all_own" on plan_sections for all
  using (plan_id in (select id from study_plans where user_id = auth.uid()));

-- Plan topics: only via owned plan's section
drop policy if exists "topics_all_own" on plan_topics;
create policy "topics_all_own" on plan_topics for all
  using (section_id in (
    select ps.id from plan_sections ps
    join study_plans sp on sp.id = ps.plan_id
    where sp.user_id = auth.uid()
  ));

-- Friendships: visible to either side, only requester can insert, either side can update/delete
drop policy if exists "friendships_select" on friendships;
create policy "friendships_select" on friendships for select
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

drop policy if exists "friendships_insert" on friendships;
create policy "friendships_insert" on friendships for insert
  with check (auth.uid() = requester_id);

drop policy if exists "friendships_update" on friendships;
create policy "friendships_update" on friendships for update
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

drop policy if exists "friendships_delete" on friendships;
create policy "friendships_delete" on friendships for delete
  using (auth.uid() = requester_id or auth.uid() = recipient_id);

-- Chat: visible to sender/recipient, only sender can insert
drop policy if exists "chat_select" on chat_messages;
create policy "chat_select" on chat_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "chat_insert" on chat_messages;
create policy "chat_insert" on chat_messages for insert
  with check (auth.uid() = sender_id);

-- ============================================================
-- REALTIME (optional but recommended for chat + friend requests)
-- ============================================================
alter publication supabase_realtime add table chat_messages;
alter publication supabase_realtime add table friendships;
