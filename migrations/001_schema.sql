-- JudgeCraft MVP schema (PostgreSQL 16)
-- Multi-tenant: every college-owned row carries college_id.
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------- Enums ----------
CREATE TYPE user_role      AS ENUM ('super_admin','college_admin','sub_admin','student');
CREATE TYPE verdict        AS ENUM ('PENDING','RUNNING','AC','WA','TLE','MLE','RE','CE','IE');
CREATE TYPE checker_type   AS ENUM ('exact','tokens','float','custom');
CREATE TYPE problem_status AS ENUM ('draft','published','archived');
CREATE TYPE question_type  AS ENUM ('mcq','true_false','fill','code','fix');
CREATE TYPE quiz_result    AS ENUM ('promoted','stay','go_back');
CREATE TYPE contest_status AS ENUM ('draft','open','running','ended');
CREATE TYPE resource_type  AS ENUM ('video','article','link');

-- ---------- Colleges & users ----------
CREATE TABLE colleges (
  id          bigserial PRIMARY KEY,
  name        text NOT NULL,
  slug        citext NOT NULL UNIQUE,
  is_paid     boolean NOT NULL DEFAULT false,          -- unlocks college videos / roadmap
  settings    jsonb NOT NULL DEFAULT '{
    "quiz_promote_pct": 100,
    "quiz_stay_pct": 50,
    "quiz_size": 12,
    "lower_level_ratio": 0.3,
    "hints_after_attempts": 3
  }',
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             bigserial PRIMARY KEY,
  college_id     bigint REFERENCES colleges(id),       -- NULL only for super_admin
  email          citext NOT NULL,
  password_hash  text NOT NULL,                        -- argon2id
  full_name      text NOT NULL,
  role           user_role NOT NULL DEFAULT 'student',
  current_level  smallint CHECK (current_level BETWEEN 1 AND 4),
  points_total   integer NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (college_id, email)
);
CREATE UNIQUE INDEX users_super_email_uq ON users (email) WHERE college_id IS NULL;
CREATE INDEX users_leaderboard_idx ON users (college_id, points_total DESC) WHERE role = 'student';

-- ---------- RBAC ----------
-- permission examples: manage_problems, manage_contests, view_students, manage_admins, manage_quiz
-- level_id / topic_id NULL = whole college; set = limited scope
CREATE TABLE admin_permissions (
  id          bigserial PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  permission  text NOT NULL,
  level_id    smallint,
  topic_id    bigint
);
CREATE UNIQUE INDEX admin_permissions_uq
  ON admin_permissions (user_id, permission, COALESCE(level_id, 0), COALESCE(topic_id, 0));

CREATE TABLE admin_invites (
  id           bigserial PRIMARY KEY,
  college_id   bigint NOT NULL REFERENCES colleges(id),
  email        citext NOT NULL,
  role         user_role NOT NULL,
  permissions  jsonb NOT NULL DEFAULT '[]',
  token_hash   text NOT NULL UNIQUE,                   -- store a hash, never the raw token
  expires_at   timestamptz NOT NULL,
  used_at      timestamptz,
  invited_by   bigint NOT NULL REFERENCES users(id),
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ---------- Levels, topics, learning resources ----------
CREATE TABLE levels (
  id           smallint PRIMARY KEY CHECK (id BETWEEN 1 AND 4),
  title_ar     text NOT NULL,
  title_en     text NOT NULL,
  description  text
);
INSERT INTO levels (id, title_ar, title_en) VALUES
  (1, 'الأساسيات', 'Fundamentals'),
  (2, 'الخوارزميات الأساسية', 'Core Algorithms'),
  (3, 'المتوسط', 'Intermediate'),
  (4, 'المتقدم', 'Advanced');

CREATE TABLE topics (
  id           bigserial PRIMARY KEY,
  level_id     smallint NOT NULL REFERENCES levels(id),
  slug         text NOT NULL UNIQUE,
  title        text NOT NULL,
  description  text,
  order_index  integer NOT NULL DEFAULT 0
);

CREATE TABLE topic_prerequisites (                     -- also feeds the roadmap / graph view
  topic_id           bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  requires_topic_id  bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  PRIMARY KEY (topic_id, requires_topic_id),
  CHECK (topic_id <> requires_topic_id)
);

CREATE TABLE resources (
  id           bigserial PRIMARY KEY,
  topic_id     bigint NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  college_id   bigint REFERENCES colleges(id),          -- NULL = platform-wide
  type         resource_type NOT NULL,
  title        text NOT NULL,
  url          text NOT NULL,                           -- embed link (YouTube unlisted / Bunny / Vimeo)
  order_index  integer NOT NULL DEFAULT 0,
  is_premium   boolean NOT NULL DEFAULT false
);

-- ---------- Problems & judging ----------
CREATE TABLE problems (
  id              bigserial PRIMARY KEY,
  college_id      bigint REFERENCES colleges(id),       -- NULL = platform-wide problem
  topic_id        bigint NOT NULL REFERENCES topics(id),
  level_id        smallint NOT NULL REFERENCES levels(id),
  title           text NOT NULL,
  slug            text NOT NULL UNIQUE,
  statement_md    text NOT NULL,
  input_md        text,
  output_md       text,
  time_limit_ms   integer NOT NULL DEFAULT 1000,
  memory_limit_mb integer NOT NULL DEFAULT 256,
  points          integer NOT NULL,                     -- 100/200/300/400 by level
  checker         checker_type NOT NULL DEFAULT 'tokens',
  checker_code    text,                                 -- only for custom checker
  float_epsilon   double precision,                     -- only for float checker
  solution_notes  text,                                 -- admin-only, grounds the AI hints
  external_url    text,                                 -- link to original (e.g. CSES) if any
  status          problem_status NOT NULL DEFAULT 'draft',
  created_by      bigint NOT NULL REFERENCES users(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  published_at    timestamptz
);
CREATE INDEX problems_level_topic_idx ON problems (level_id, topic_id) WHERE status = 'published';

CREATE TABLE test_cases (
  id               bigserial PRIMARY KEY,
  problem_id       bigint NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  idx              integer NOT NULL,
  input            text NOT NULL,
  expected_output  text NOT NULL,
  is_sample        boolean NOT NULL DEFAULT false,      -- only samples are shown to students
  explanation      text,
  UNIQUE (problem_id, idx)
);

CREATE TABLE submissions (
  id               bigserial PRIMARY KEY,
  user_id          bigint NOT NULL REFERENCES users(id),
  problem_id       bigint NOT NULL REFERENCES problems(id),
  contest_id       bigint,                              -- FK added below
  language         text NOT NULL,                       -- detected from file extension
  source_code      text NOT NULL,
  verdict          verdict NOT NULL DEFAULT 'PENDING',
  time_ms          integer,
  memory_kb        integer,
  failed_test_idx  integer,
  compile_output   text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  judged_at        timestamptz
);
CREATE INDEX submissions_user_idx    ON submissions (user_id, created_at DESC);
CREATE INDEX submissions_problem_idx ON submissions (problem_id, verdict);
CREATE INDEX submissions_pending_idx ON submissions (created_at) WHERE verdict IN ('PENDING','RUNNING');

-- ---------- Scoring ----------
-- One row per (student, problem); points are awarded once, on first AC.
CREATE TABLE user_problem_stats (
  user_id         bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id      bigint NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  attempts        integer NOT NULL DEFAULT 0,
  solved          boolean NOT NULL DEFAULT false,
  hint_used       boolean NOT NULL DEFAULT false,
  points_awarded  integer NOT NULL DEFAULT 0,
  solved_at       timestamptz,
  PRIMARY KEY (user_id, problem_id)
);

CREATE TABLE points_ledger (                            -- auditable history; users.points_total is the cached sum
  id          bigserial PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id),
  problem_id  bigint REFERENCES problems(id),
  points      integer NOT NULL,
  reason      text NOT NULL,                            -- 'first_ac', 'first_try_bonus', ...
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------- Placement quiz ----------
CREATE TABLE quiz_questions (
  id            bigserial PRIMARY KEY,
  college_id    bigint REFERENCES colleges(id),         -- NULL = platform-wide bank
  level_id      smallint NOT NULL REFERENCES levels(id),
  topic_id      bigint NOT NULL REFERENCES topics(id),
  type          question_type NOT NULL,
  question_md   text NOT NULL,
  options       jsonb,                                  -- for mcq
  answer        jsonb NOT NULL,                         -- reference answer from the Excel sheet
  explanation   text,
  is_active     boolean NOT NULL DEFAULT true,
  import_batch  text                                    -- id of the Excel upload
);
CREATE INDEX quiz_questions_pick_idx ON quiz_questions (level_id, topic_id) WHERE is_active;

CREATE TABLE quiz_attempts (
  id                 bigserial PRIMARY KEY,
  user_id            bigint NOT NULL REFERENCES users(id),
  chosen_level       smallint NOT NULL REFERENCES levels(id),
  score_pct          numeric(5,2) NOT NULL,
  result             quiz_result NOT NULL,
  recommended_level  smallint REFERENCES levels(id),
  analysis           jsonb NOT NULL DEFAULT '{}',       -- per level/topic error stats (computed by code)
  ai_feedback        text,                              -- Arabic report written by the AI
  created_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE quiz_answers (
  attempt_id   bigint NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id  bigint NOT NULL REFERENCES quiz_questions(id),
  given        jsonb,
  is_correct   boolean NOT NULL,
  ai_graded    boolean NOT NULL DEFAULT false,
  PRIMARY KEY (attempt_id, question_id)
);

-- ---------- AI hints ----------
CREATE TABLE hints (
  id             bigserial PRIMARY KEY,
  user_id        bigint NOT NULL REFERENCES users(id),
  problem_id     bigint NOT NULL REFERENCES problems(id),
  submission_id  bigint REFERENCES submissions(id),
  hint_level     smallint NOT NULL DEFAULT 1,
  hint_text      text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- ---------- Contests (college hackathons) ----------
CREATE TABLE contests (
  id               bigserial PRIMARY KEY,
  college_id       bigint NOT NULL REFERENCES colleges(id),
  title            text NOT NULL,
  level_id         smallint REFERENCES levels(id),      -- NULL = all levels
  starts_at        timestamptz NOT NULL,
  ends_at          timestamptz NOT NULL,
  freeze_at        timestamptz,                         -- scoreboard freeze
  capacity         integer,
  penalty_minutes  integer NOT NULL DEFAULT 20,         -- ICPC style
  status           contest_status NOT NULL DEFAULT 'draft',
  created_by       bigint NOT NULL REFERENCES users(id),
  CHECK (ends_at > starts_at)
);
ALTER TABLE submissions
  ADD CONSTRAINT submissions_contest_fk FOREIGN KEY (contest_id) REFERENCES contests(id);

CREATE TABLE contest_problems (
  contest_id  bigint NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  problem_id  bigint NOT NULL REFERENCES problems(id),
  label       text NOT NULL,                            -- A, B, C ...
  PRIMARY KEY (contest_id, problem_id),
  UNIQUE (contest_id, label)
);

CREATE TABLE contest_registrations (                    -- check capacity inside a transaction
  contest_id     bigint NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
  user_id        bigint NOT NULL REFERENCES users(id),
  registered_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (contest_id, user_id)
);

-- ---------- Notifications & audit ----------
CREATE TABLE notifications (
  id          bigserial PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        text NOT NULL,                            -- 'new_problem', 'contest_open', ...
  payload     jsonb NOT NULL DEFAULT '{}',
  read_at     timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor_id    bigint REFERENCES users(id),
  college_id  bigint REFERENCES colleges(id),
  action      text NOT NULL,                            -- 'problem.publish', 'admin.invite', ...
  entity      text,
  entity_id   bigint,
  meta        jsonb NOT NULL DEFAULT '{}',
  ip          inet,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_college_idx ON audit_log (college_id, created_at DESC);

-- ---------- Optional hardening: Row Level Security ----------
-- Example for one table; repeat for the others and set app.college_id per request:
--   ALTER TABLE users ENABLE ROW LEVEL SECURITY;
--   CREATE POLICY tenant_isolation ON users
--     USING (college_id = current_setting('app.college_id', true)::bigint);
