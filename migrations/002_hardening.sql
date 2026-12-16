-- JudgeCraft 002: hardening
-- Runs as the OWNER role. The app connects as judgecraft_app (no BYPASSRLS, not table owner).
-- Tenant context is set per transaction by packages/db withTenant():
--   SET LOCAL app.college_id = '<id>'   or   SET LOCAL app.is_super = 'on'

-- ---------- Tenant helpers ----------
CREATE FUNCTION app_college_id() RETURNS bigint LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.college_id', true), '')::bigint $$;

CREATE FUNCTION app_is_super() RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT COALESCE(current_setting('app.is_super', true), 'off') = 'on' $$;

-- ---------- college_id on every tenant-owned table ----------
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['admin_permissions','submissions','user_problem_stats','points_ledger',
                           'quiz_attempts','hints','notifications','contest_registrations']
  LOOP
    EXECUTE format('ALTER TABLE %I ADD COLUMN college_id bigint REFERENCES colleges(id)', t);
    EXECUTE format('UPDATE %I x SET college_id = u.college_id FROM users u WHERE u.id = x.user_id', t);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN college_id SET NOT NULL', t);
    EXECUTE format('ALTER TABLE %I ALTER COLUMN college_id SET DEFAULT app_college_id()', t);
    EXECUTE format('CREATE INDEX %I ON %I (college_id)', t || '_college_idx', t);
  END LOOP;
END $$;

ALTER TABLE quiz_answers ADD COLUMN college_id bigint REFERENCES colleges(id);
UPDATE quiz_answers x SET college_id = a.college_id FROM quiz_attempts a WHERE a.id = x.attempt_id;
ALTER TABLE quiz_answers ALTER COLUMN college_id SET NOT NULL;
ALTER TABLE quiz_answers ALTER COLUMN college_id SET DEFAULT app_college_id();

ALTER TABLE contest_problems ADD COLUMN college_id bigint REFERENCES colleges(id);
UPDATE contest_problems x SET college_id = c.college_id FROM contests c WHERE c.id = x.contest_id;
ALTER TABLE contest_problems ALTER COLUMN college_id SET NOT NULL;
ALTER TABLE contest_problems ALTER COLUMN college_id SET DEFAULT app_college_id();

-- test_cases: nullable (platform-wide problems have college_id NULL)
ALTER TABLE test_cases ADD COLUMN college_id bigint REFERENCES colleges(id);
UPDATE test_cases x SET college_id = p.college_id FROM problems p WHERE p.id = x.problem_id;

-- defaults so a college admin's inserts land in their own college automatically
ALTER TABLE problems       ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE test_cases     ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE quiz_questions ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE resources      ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE contests       ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE admin_invites  ALTER COLUMN college_id SET DEFAULT app_college_id();
ALTER TABLE audit_log      ALTER COLUMN college_id SET DEFAULT app_college_id();

-- ---------- Row Level Security ----------
-- Strictly tenant tables
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','admin_permissions','admin_invites','submissions','user_problem_stats',
        'points_ledger','quiz_attempts','quiz_answers','hints','notifications','contests',
        'contest_problems','contest_registrations','audit_log']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY tenant_isolation ON %I
      USING (app_is_super() OR college_id = app_college_id())
      WITH CHECK (app_is_super() OR college_id = app_college_id())$p$, t);
  END LOOP;
END $$;

-- Shared tables: college_id NULL = platform-wide (readable by all, writable by super only)
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['problems','test_cases','quiz_questions','resources']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format($p$CREATE POLICY shared_read ON %I FOR SELECT
      USING (app_is_super() OR college_id IS NULL OR college_id = app_college_id())$p$, t);
    EXECUTE format($p$CREATE POLICY tenant_write ON %I FOR ALL
      USING (app_is_super() OR college_id = app_college_id())
      WITH CHECK (app_is_super() OR college_id = app_college_id())$p$, t);
  END LOOP;
END $$;

-- colleges: everyone can read (needed to resolve slug at login); only super creates/deletes
ALTER TABLE colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE colleges FORCE ROW LEVEL SECURITY;
CREATE POLICY colleges_read   ON colleges FOR SELECT USING (true);
CREATE POLICY colleges_insert ON colleges FOR INSERT WITH CHECK (app_is_super());
CREATE POLICY colleges_update ON colleges FOR UPDATE
  USING (app_is_super() OR id = app_college_id())
  WITH CHECK (app_is_super() OR id = app_college_id());
CREATE POLICY colleges_delete ON colleges FOR DELETE USING (app_is_super());

-- ---------- Sessions (server-side, token stored hashed) ----------
-- No RLS on purpose: looked up by token hash before the tenant is known.
CREATE TABLE sessions (
  id          bigserial PRIMARY KEY,
  token_hash  text NOT NULL UNIQUE,
  csrf_token  text NOT NULL,
  user_id     bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  college_id  bigint REFERENCES colleges(id),
  is_super    boolean NOT NULL DEFAULT false,
  ip          inet,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

-- ---------- Quiz: remember which questions were drawn ----------
ALTER TABLE quiz_attempts
  ALTER COLUMN score_pct DROP NOT NULL,
  ALTER COLUMN result    DROP NOT NULL,
  ADD COLUMN question_ids bigint[] NOT NULL DEFAULT '{}',
  ADD COLUMN submitted_at timestamptz;

-- ---------- Problems ----------
ALTER TABLE problems DROP CONSTRAINT problems_slug_key;
CREATE UNIQUE INDEX problems_slug_uq ON problems (COALESCE(college_id, 0), slug);

-- points and level are frozen once a problem leaves draft
CREATE FUNCTION problems_lock_points() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status <> 'draft'
     AND (NEW.points IS DISTINCT FROM OLD.points OR NEW.level_id IS DISTINCT FROM OLD.level_id) THEN
    RAISE EXCEPTION 'points and level are locked after publish' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER problems_lock_points BEFORE UPDATE ON problems
  FOR EACH ROW EXECUTE FUNCTION problems_lock_points();

-- ---------- Points safety nets ----------
ALTER TABLE points_ledger ADD CONSTRAINT points_ledger_positive CHECK (points > 0);
CREATE UNIQUE INDEX points_ledger_once_uq ON points_ledger (user_id, problem_id, reason)
  WHERE reason IN ('first_ac','first_try_bonus','second_try_bonus');
ALTER TABLE users ADD CONSTRAINT users_points_nonneg CHECK (points_total >= 0);
CREATE INDEX submissions_user_problem_idx ON submissions (user_id, problem_id);
CREATE INDEX submissions_contest_idx ON submissions (contest_id, problem_id, user_id) WHERE contest_id IS NOT NULL;

-- ---------- Privileges for the application role ----------
GRANT USAGE ON SCHEMA public TO judgecraft_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO judgecraft_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO judgecraft_app;
-- append-only tables
REVOKE UPDATE, DELETE, TRUNCATE ON points_ledger, audit_log FROM judgecraft_app;
-- reference data is managed by migrations only
REVOKE INSERT, UPDATE, DELETE ON levels FROM judgecraft_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO judgecraft_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO judgecraft_app;
