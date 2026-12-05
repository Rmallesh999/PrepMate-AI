-- ---------------------------------------------------------------------------
-- PrepMate AI — initial schema (PostgreSQL / Supabase compatible)
--
-- Apply with:  supabase db push   (or psql -f supabase/migrations/0001_init.sql)
--
-- Ownership model: every private table carries `user_id` (or `user_id` as its
-- primary key) and every policy compares `user_id = auth.uid()` so one account
-- can never read or write another account's rows.
-- The Next.js deployment enforces the same rule in the data layer by scoping
-- every query with the authenticated session's user id.
-- ---------------------------------------------------------------------------

create extension if not exists "pgcrypto";

-- ------------------------------- auth -------------------------------------

create table if not exists users (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null unique,
  password_hash      text not null,
  google_sub         text unique,
  email_verified     boolean not null default false,
  verification_token text,
  reset_token        text,
  reset_expires      timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table if not exists sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  user_agent text,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);

-- --------------------------- profile & prefs ------------------------------

create table if not exists profiles (
  user_id          uuid primary key references users(id) on delete cascade,
  full_name        text,
  college          text,
  degree           text,
  graduation_year  int check (graduation_year between 2020 and 2040),
  target_role      text not null default 'Frontend Developer',
  secondary_role   text,
  summary          text,
  daily_minutes    int not null default 90 check (daily_minutes between 15 and 720),
  onboarded        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists user_preferences (
  user_id                    uuid primary key references users(id) on delete cascade,
  theme                      text not null default 'system' check (theme in ('light','dark','system')),
  notify_upcoming            boolean not null default true,
  notify_overdue             boolean not null default true,
  notify_milestones          boolean not null default true,
  notify_reminders           boolean not null default true,
  profile_reminder_dismissed boolean not null default false,
  guided_tour_status         text not null default 'pending' check (guided_tour_status in ('pending','completed','skipped')),
  updated_at                 timestamptz not null default now()
);

-- ------------------------------- skills -----------------------------------

create table if not exists skills (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references users(id) on delete cascade,
  name               text not null,
  category           text not null default 'Programming',
  proficiency        text not null default 'Beginner'
                     check (proficiency in ('Beginner','Intermediate','Advanced')),
  target_proficiency text not null default 'Intermediate'
                     check (target_proficiency in ('Beginner','Intermediate','Advanced')),
  notes              text,
  goal               text,
  is_core            boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists skills_user_idx on skills(user_id);

create table if not exists skill_goals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  skill_id     uuid not null references skills(id) on delete cascade,
  title        text not null,
  target_level text not null default 'Intermediate',
  due_date     date,
  completed    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists skill_goals_user_idx on skill_goals(user_id);

-- ---------------------------- study planner --------------------------------

create table if not exists study_tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  title        text not null,
  description  text,
  subject      text not null default 'General',
  category     text not null default 'Study',
  priority     text not null default 'Medium'
               check (priority in ('Low','Medium','High','Critical')),
  due_date     date,
  start_time   text,
  end_time     text,
  est_minutes  int not null default 45 check (est_minutes between 5 and 1440),
  is_completed boolean not null default false,
  completed_at timestamptz,
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists study_tasks_user_idx on study_tasks(user_id);
create index if not exists study_tasks_due_idx on study_tasks(user_id, due_date);

create table if not exists study_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  subject    text not null default 'General',
  minutes    int not null check (minutes between 5 and 720),
  studied_on date not null,
  notes      text,
  created_at timestamptz not null default now()
);
create index if not exists study_sessions_user_idx on study_sessions(user_id, studied_on);

-- ------------------------------ dsa tracker --------------------------------

create table if not exists dsa_problems (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references users(id) on delete cascade,
  title              text not null,
  platform           text not null default 'LeetCode',
  url                text,
  difficulty         text not null default 'Medium' check (difficulty in ('Easy','Medium','Hard')),
  topic              text not null default 'Arrays',
  status             text not null default 'Attempted'
                     check (status in ('Attempted','Solved','Review')),
  attempted_on       date,
  solved_on          date,
  time_taken_minutes int check (time_taken_minutes > 0),
  notes              text,
  approach           text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists dsa_problems_user_idx on dsa_problems(user_id, status);

-- -------------------------- interview practice -----------------------------

create table if not exists interview_sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  category   text not null check (category in ('technical','hr')),
  topic      text not null,
  difficulty text not null default 'Medium' check (difficulty in ('Easy','Medium','Hard')),
  status     text not null default 'in_progress' check (status in ('in_progress','completed')),
  started_at timestamptz not null default now(),
  ended_at   timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists interview_sessions_user_idx on interview_sessions(user_id);

create table if not exists interview_answers (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references interview_sessions(id) on delete cascade,
  user_id      uuid not null references users(id) on delete cascade,
  question     text not null,
  answer       text,
  ai_feedback  text,
  ai_score     int check (ai_score between 0 and 100),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists interview_answers_user_idx on interview_answers(user_id);

-- ------------------------------ ai assistant -------------------------------

create table if not exists ai_conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  title      text not null default 'New conversation',
  mode       text not null default 'beginner',
  level      text not null default 'Beginner',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_conversations_user_idx on ai_conversations(user_id);

create table if not exists ai_messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references ai_conversations(id) on delete cascade,
  user_id         uuid not null references users(id) on delete cascade,
  role            text not null check (role in ('user','assistant','system')),
  content         text not null,
  created_at      timestamptz not null default now()
);
create index if not exists ai_messages_conversation_idx on ai_messages(conversation_id);

-- --------------------------- resources & alerts ----------------------------

create table if not exists learning_resources (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  title        text not null,
  url          text not null,
  category     text not null default 'Programming',
  subject      text,
  description  text,
  is_completed boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists learning_resources_user_idx on learning_resources(user_id);

create table if not exists notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users(id) on delete cascade,
  kind       text not null default 'general',
  title      text not null,
  body       text,
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on notifications(user_id, is_read);

create table if not exists app_settings (
  user_id    uuid primary key references users(id) on delete cascade,
  data       jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- The application signs in with email + password against `users` and issues its
-- own session cookie. For a Supabase-hosted deployment, map `auth.uid()` to the
-- app user by enabling Supabase Auth and replacing `user_id = auth.uid()` with
-- a subquery against your user table, or keep the app's session layer and rely
-- on the service-role connection (policies below are written for auth.uid()).
-- ---------------------------------------------------------------------------

alter table profiles            enable row level security;
alter table user_preferences    enable row level security;
alter table skills              enable row level security;
alter table skill_goals         enable row level security;
alter table study_tasks         enable row level security;
alter table study_sessions      enable row level security;
alter table dsa_problems        enable row level security;
alter table interview_sessions  enable row level security;
alter table interview_answers   enable row level security;
alter table ai_conversations    enable row level security;
alter table ai_messages         enable row level security;
alter table learning_resources  enable row level security;
alter table notifications       enable row level security;
alter table app_settings        enable row level security;
alter table sessions            enable row level security;
alter table users               enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','user_preferences','skills','skill_goals','study_tasks',
    'study_sessions','dsa_problems','interview_sessions','interview_answers',
    'ai_conversations','ai_messages','learning_resources','notifications',
    'app_settings','sessions'
  ] loop
    execute format('drop policy if exists "%s_owner_all" on %I', t, t);
    execute format(
      'create policy "%s_owner_all" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())',
      t, t);
  end loop;

  -- users: the row is the identity itself
  drop policy if exists "users_self" on users;
  create policy "users_self" on users for all
    using (id = auth.uid()) with check (id = auth.uid());
end $$;

-- profiles and app_settings use user_id as their primary key; the generic
-- policy above still applies because the column name matches.
-- If your deployment authenticates with Supabase Auth instead of the app's
-- cookie session, `auth.uid()` must return the same uuid as users.id.
