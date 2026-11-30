-- Run in the Supabase SQL editor; this script is safe to rerun.
-- Enable Email sign-in and email confirmation under Authentication before using accounts.

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  role text,
  level text,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed')),
  current_index integer not null default 0,
  final_score integer,
  duration_sec integer,
  xp_awarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sessions
  add column if not exists status text not null default 'in_progress'
  check (status in ('in_progress', 'completed')),
  add column if not exists current_index integer not null default 0,
  add column if not exists final_score integer,
  add column if not exists duration_sec integer,
  add column if not exists xp_awarded boolean not null default false;

alter table public.sessions
  add column if not exists role text,
  add column if not exists level text,
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists sessions_id_user_id_unique
  on public.sessions (id, user_id);

create or replace function public.set_session_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists sessions_set_updated_at on public.sessions;
create trigger sessions_set_updated_at
before update on public.sessions
for each row execute function public.set_session_updated_at();

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Interview practice',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (session_id, user_id)
    references public.sessions(id, user_id) on delete cascade
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('assistant', 'user')),
  content text not null,
  turn_index integer not null check (turn_index >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (chat_id, turn_index, role),
  foreign key (chat_id, user_id)
    references public.chats(id, user_id) on delete cascade
);

create index if not exists messages_user_chat_turn_idx
  on public.messages (user_id, chat_id, turn_index);

insert into public.chats (id, session_id, user_id, title, created_at, updated_at)
select
  session.id,
  session.id,
  session.user_id,
  coalesce(nullif(concat_ws(' · ', nullif(session.role, ''), nullif(session.level, '')), ''), 'Interview practice'),
  session.created_at,
  session.updated_at
from public.sessions as session
where session.user_id is not null
on conflict (session_id) do nothing;

create or replace function public.create_chat_for_session()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.user_id is not null then
    insert into public.chats (id, session_id, user_id, title, created_at, updated_at)
    values (
      new.id,
      new.id,
      new.user_id,
      coalesce(nullif(concat_ws(' · ', nullif(new.role, ''), nullif(new.level, '')), ''), 'Interview practice'),
      new.created_at,
      new.updated_at
    )
    on conflict (session_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists sessions_create_chat on public.sessions;
create trigger sessions_create_chat
after insert on public.sessions
for each row execute function public.create_chat_for_session();

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  question text not null,
  user_answer text not null,
  score integer not null default 0,
  feedback jsonb not null default '{}'::jsonb,
  topic text,
  created_at timestamptz not null default now(),
  unique (session_id, question)
);

alter table public.answers
  add column if not exists user_id uuid references auth.users(id) on delete cascade,
  add column if not exists created_at timestamptz not null default now();

update public.answers as answer
set user_id = session.user_id
from public.sessions as session
where answer.session_id = session.id
  and answer.user_id is null
  and session.user_id is not null;

with numbered_answers as (
  select
    answer.session_id,
    answer.user_id,
    answer.question,
    answer.user_answer,
    answer.score,
    answer.feedback,
    answer.topic,
    answer.created_at,
    row_number() over (
      partition by answer.session_id
      order by answer.created_at, answer.id
    ) - 1 as turn_index
  from public.answers as answer
  where answer.user_id is not null
)
insert into public.messages (chat_id, user_id, role, content, turn_index, metadata, created_at)
select
  numbered.session_id,
  numbered.user_id,
  'assistant',
  numbered.question,
  numbered.turn_index,
  jsonb_build_object('topic', numbered.topic),
  numbered.created_at
from numbered_answers as numbered
on conflict (chat_id, turn_index, role) do update
set content = excluded.content,
    metadata = excluded.metadata;

with numbered_answers as (
  select
    answer.session_id,
    answer.user_id,
    answer.user_answer,
    answer.score,
    answer.feedback,
    answer.created_at,
    row_number() over (
      partition by answer.session_id
      order by answer.created_at, answer.id
    ) - 1 as turn_index
  from public.answers as answer
  where answer.user_id is not null
)
insert into public.messages (chat_id, user_id, role, content, turn_index, metadata, created_at)
select
  numbered.session_id,
  numbered.user_id,
  'user',
  numbered.user_answer,
  numbered.turn_index,
  jsonb_build_object('score', numbered.score, 'feedback', numbered.feedback),
  numbered.created_at
from numbered_answers as numbered
on conflict (chat_id, turn_index, role) do update
set content = excluded.content,
    metadata = excluded.metadata;

create or replace function public.touch_chat_from_message()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.chats
  set updated_at = now()
  where id = new.chat_id and user_id = new.user_id;
  return new;
end;
$$;

drop trigger if exists messages_touch_chat on public.messages;
create trigger messages_touch_chat
after insert or update on public.messages
for each row execute function public.touch_chat_from_message();

create table if not exists public.learned_questions (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  learned_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.bookmarked_questions (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default '',
  level text not null default '',
  daily_goal_minutes integer not null default 20
    check (daily_goal_minutes between 1 and 240),
  streak integer not null default 0,
  xp integer not null default 0,
  last_practice_date date
);

alter table public.profiles
  add column if not exists name text not null default '',
  add column if not exists email text not null default '',
  add column if not exists role text not null default '',
  add column if not exists level text not null default '',
  add column if not exists daily_goal_minutes integer not null default 20
    check (daily_goal_minutes between 1 and 240);

alter table public.sessions enable row level security;
alter table public.answers enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
alter table public.learned_questions enable row level security;
alter table public.bookmarked_questions enable row level security;
alter table public.profiles enable row level security;

drop policy if exists "Users manage their sessions" on public.sessions;
create policy "Users manage their sessions"
on public.sessions for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their answers" on public.answers;
create policy "Users manage their answers"
on public.answers for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their chats" on public.chats;
create policy "Users manage their chats"
on public.chats for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their messages" on public.messages;
create policy "Users manage their messages"
on public.messages for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage learned questions" on public.learned_questions;
create policy "Users manage learned questions"
on public.learned_questions for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage bookmarks" on public.bookmarked_questions;
create policy "Users manage bookmarks"
on public.bookmarked_questions for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage their profile" on public.profiles;
create policy "Users manage their profile"
on public.profiles for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.answers to authenticated;
grant select, insert, update, delete on public.chats to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.learned_questions to authenticated;
grant select, insert, update, delete on public.bookmarked_questions to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;

drop function if exists public.update_streak_and_xp(uuid, integer);

create or replace function public.update_streak_and_xp(
  p_user_id uuid,
  p_xp_gain integer,
  p_session_id uuid
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.profiles;
  claimed_session uuid;
begin
  if auth.uid() is distinct from p_user_id then
    raise exception 'not authorized';
  end if;

  if p_xp_gain < 0 then
    raise exception 'XP gain cannot be negative';
  end if;

  update public.sessions as session
  set xp_awarded = true
  where session.id = p_session_id
    and session.user_id = p_user_id
    and session.status = 'completed'
    and not session.xp_awarded
  returning session.id into claimed_session;

  if claimed_session is null then
    if exists (
      select 1
      from public.sessions as session
      where session.id = p_session_id
        and session.user_id = p_user_id
        and session.status = 'completed'
        and session.xp_awarded
    ) then
      select * into result
      from public.profiles as profile
      where profile.user_id = p_user_id;
      if found then return result; end if;
    end if;
    raise exception 'Completed session not found or already updated';
  end if;

  insert into public.profiles (user_id, streak, xp, last_practice_date)
  values (p_user_id, 1, p_xp_gain, current_date)
  on conflict (user_id) do update
  set
    streak = case
      when public.profiles.last_practice_date = current_date then public.profiles.streak
      when public.profiles.last_practice_date = current_date - 1 then public.profiles.streak + 1
      else 1
    end,
    xp = public.profiles.xp + p_xp_gain,
    last_practice_date = current_date
  returning * into result;

  return result;
end;
$$;

revoke all on function public.update_streak_and_xp(uuid, integer, uuid) from public;
grant execute on function public.update_streak_and_xp(uuid, integer, uuid) to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'sessions'
  ) then
    execute 'alter publication supabase_realtime add table public.sessions';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chats'
  ) then
    execute 'alter publication supabase_realtime add table public.chats';
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;
