-- JudgeCraft PostgreSQL 16 Schema
-- Compatible with Docker Compose setup & local JudgeCraft API

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  logo_url TEXT DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'paid',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'sub_admin', 'college_admin')),
  scope TEXT NOT NULL DEFAULT 'all',
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 0 AND 4),
  points INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  force_password_change BOOLEAN NOT NULL DEFAULT FALSE,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, email)
);

CREATE TABLE IF NOT EXISTS sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT UNIQUE NOT NULL,
  csrf_token TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  level INT NOT NULL CHECK (level BETWEEN 1 AND 4),
  sort_order INT NOT NULL DEFAULT 1,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  depends_on_ar TEXT DEFAULT '—',
  depends_on_en TEXT DEFAULT '—',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS topic_resources (
  id TEXT PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('video', 'article', 'link')),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  is_paid BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  topic_id TEXT REFERENCES topics(id) ON DELETE SET NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  level INT NOT NULL CHECK (level BETWEEN 1 AND 4),
  source_type TEXT NOT NULL DEFAULT 'topic' CHECK (source_type IN ('topic', 'contest')),
  points INT NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft')),
  description TEXT NOT NULL DEFAULT '',
  input_spec TEXT NOT NULL DEFAULT '',
  output_spec TEXT NOT NULL DEFAULT '',
  constraints_text TEXT NOT NULL DEFAULT '',
  examples JSONB NOT NULL DEFAULT '[]'::jsonb,
  time_limit_ms INT NOT NULL DEFAULT 1000,
  memory_limit_mb INT NOT NULL DEFAULT 256,
  compare_mode TEXT NOT NULL DEFAULT 'trim' CHECK (compare_mode IN ('trim', 'strict', 'checker')),
  checker_code TEXT DEFAULT '',
  solution_notes TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS problem_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  case_index INT NOT NULL,
  input_data TEXT NOT NULL,
  expected_output TEXT NOT NULL,
  is_visible BOOLEAN NOT NULL DEFAULT FALSE,
  label TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id TEXT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  contest_id TEXT DEFAULT NULL,
  language TEXT NOT NULL,
  source_code TEXT NOT NULL,
  verdict TEXT NOT NULL CHECK (verdict IN ('PENDING', 'AC', 'WA', 'TLE', 'MLE', 'RE', 'CE')),
  runtime_ms INT NOT NULL DEFAULT 0,
  memory_mb INT NOT NULL DEFAULT 0,
  failed_test INT DEFAULT NULL,
  actual_output TEXT DEFAULT '',
  expected_output TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS question_bank (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  level INT NOT NULL CHECK (level BETWEEN 1 AND 4),
  topic_ar TEXT NOT NULL,
  topic_en TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('code', 'tf', 'fill', 'fix')),
  code_snippet TEXT DEFAULT '',
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL DEFAULT '',
  shown_to INT NOT NULL DEFAULT 0,
  correct_count INT NOT NULL DEFAULT 0,
  wrong_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_settings (
  school_id UUID PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
  questions_count INT NOT NULL DEFAULT 12,
  promote_pct INT NOT NULL DEFAULT 100,
  stay_pct INT NOT NULL DEFAULT 50,
  lower_level_pct INT NOT NULL DEFAULT 30,
  cooldown_hours INT NOT NULL DEFAULT 24
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_level INT NOT NULL,
  score_pct INT NOT NULL,
  passed BOOLEAN NOT NULL,
  weak_topics JSONB NOT NULL DEFAULT '[]'::jsonb,
  ai_report TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contests (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  level_label TEXT NOT NULL DEFAULT 'كل المستويات',
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  freeze_time TEXT DEFAULT '20:30',
  capacity INT NOT NULL DEFAULT 40,
  penalty_minutes INT NOT NULL DEFAULT 20,
  similarity_check BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('open', 'draft', 'ended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contest_problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contest_id TEXT NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  compare_mode TEXT NOT NULL DEFAULT 'trim',
  checker_code TEXT DEFAULT '',
  has_image BOOLEAN NOT NULL DEFAULT FALSE,
  has_tests BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS contest_registrations (
  contest_id TEXT NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (contest_id, user_id)
);

CREATE TABLE IF NOT EXISTS contest_questions (
  id TEXT PRIMARY KEY,
  contest_id TEXT NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  problem_code TEXT NOT NULL,
  question TEXT NOT NULL,
  reply TEXT DEFAULT '',
  audience TEXT NOT NULL DEFAULT 'student',
  answered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('auto', 'manual', 'contest')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'كل الطلبة',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS college_settings (
  school_id UUID PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
  logo_name TEXT DEFAULT '',
  allowed_languages JSONB NOT NULL DEFAULT '["C","C++","Java","Python"]'::jsonb,
  session_minutes INT NOT NULL DEFAULT 60,
  max_login_attempts INT NOT NULL DEFAULT 5,
  verify_email_on_signup BOOLEAN NOT NULL DEFAULT TRUE,
  force_admin_pass_change BOOLEAN NOT NULL DEFAULT TRUE,
  ai_hints_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  hint_after_attempts INT NOT NULL DEFAULT 3,
  max_hints_per_problem INT NOT NULL DEFAULT 3,
  disable_hints_in_contests BOOLEAN NOT NULL DEFAULT TRUE,
  auto_notif_new_problem BOOLEAN NOT NULL DEFAULT TRUE,
  auto_notif_contest_open BOOLEAN NOT NULL DEFAULT TRUE,
  auto_notif_contest_end BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  actor_email TEXT NOT NULL,
  action_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
