// apps/api/src/app.ts
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";

// apps/api/src/lib/errors.ts
var AppError = class extends Error {
  constructor(status, code, message) {
    super(message ?? code);
    this.status = status;
    this.code = code;
  }
  status;
  code;
};
var notFound = (what = "not_found") => new AppError(404, what);
var forbidden = () => new AppError(403, "forbidden");
var unauthorized = () => new AppError(401, "unauthorized");
var badRequest = (code, msg) => new AppError(400, code, msg);

// packages/shared/src/index.ts
import { z } from "zod";
var POINTS_BY_LEVEL = { 1: 100, 2: 200, 3: 300, 4: 400 };
function bonusFor(base, attemptNo) {
  if (attemptNo === 1) return { points: Math.round(base * 0.2), reason: "first_try_bonus" };
  if (attemptNo === 2) return { points: Math.round(base * 0.1), reason: "second_try_bonus" };
  return null;
}
var LANG_BY_EXT = {
  cpp: "cpp",
  cc: "cpp",
  cxx: "cpp",
  c: "c",
  py: "python",
  java: "java",
  js: "javascript",
  rs: "rust",
  go: "go"
};
function languageFromFilename(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? LANG_BY_EXT[m[1].toLowerCase()] ?? null : null;
}
var password = z.string().min(10, "password must be at least 10 characters").max(128);
var registerSchema = z.object({
  collegeSlug: z.string().min(1).max(64),
  email: z.string().email().max(254),
  password,
  fullName: z.string().min(2).max(120)
});
var loginSchema = z.object({
  collegeSlug: z.string().min(1).max(64).optional(),
  // omitted => super admin login
  email: z.string().email().max(254),
  password: z.string().min(1).max(128)
});
var problemCreateSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80),
  topicId: z.number().int().positive(),
  statementMd: z.string().min(1).max(5e4),
  inputMd: z.string().max(2e4).optional(),
  outputMd: z.string().max(2e4).optional(),
  timeLimitMs: z.number().int().min(100).max(1e4).default(1e3),
  memoryLimitMb: z.number().int().min(16).max(512).default(256),
  checker: z.enum(["exact", "tokens", "float"]).default("tokens"),
  // 'custom' arrives later
  floatEpsilon: z.number().positive().max(1).optional(),
  solutionNotes: z.string().max(2e4).optional(),
  externalUrl: z.string().url().max(500).optional()
});
var problemUpdateSchema = problemCreateSchema.omit({ slug: true, topicId: true }).partial();
var testCaseSchema = z.object({
  input: z.string().max(1e6),
  expectedOutput: z.string().max(1e6),
  isSample: z.boolean().default(false),
  explanation: z.string().max(5e3).optional()
});
var submitSchema = z.object({
  filename: z.string().min(1).max(100),
  code: z.string().min(1).max(64 * 1024),
  contestId: z.number().int().positive().optional()
});

// packages/db/src/index.ts
import pg from "pg";

// packages/db/src/queue.ts
import PgBoss from "pg-boss";
var JUDGE_QUEUE = "judge";
function enqueueJudge(boss, job) {
  return boss.send(JUDGE_QUEUE, job, { retryLimit: 2, retryDelay: 5, expireInSeconds: 120 });
}

// packages/db/src/index.ts
pg.types.setTypeParser(20, (v) => Number(v));
var _pool;
function getPool() {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    _pool = new pg.Pool({ connectionString, max: Number(process.env.DB_POOL_MAX ?? 10) });
  }
  return _pool;
}
async function withTenant(tenant, fn) {
  const db = await getPool().connect();
  try {
    await db.query("BEGIN");
    if ("super" in tenant) {
      await db.query(`SELECT set_config('app.is_super','on',true), set_config('app.college_id','',true)`);
    } else {
      if (!Number.isInteger(tenant.collegeId)) throw new Error("invalid collegeId");
      await db.query(`SELECT set_config('app.is_super','off',true), set_config('app.college_id',$1,true)`, [
        String(tenant.collegeId)
      ]);
    }
    const out = await fn(db);
    await db.query("COMMIT");
    return out;
  } catch (e) {
    await db.query("ROLLBACK").catch(() => {
    });
    throw e;
  } finally {
    db.release();
  }
}
async function query(text, params) {
  return getPool().query(text, params);
}

// apps/api/src/config.ts
import "dotenv/config";
import { z as z2 } from "zod";
var schema = z2.object({
  NODE_ENV: z2.enum(["development", "production", "test"]).default("development"),
  DATABASE_URL: z2.string().min(1),
  PORT: z2.coerce.number().default(3e3),
  COOKIE_SECURE: z2.enum(["true", "false"]).default("true"),
  SESSION_DAYS: z2.coerce.number().default(7)
});
var config = schema.parse(process.env);
var isProd = config.NODE_ENV === "production";

// apps/api/src/lib/security.ts
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
var hashPassword = (pw) => hash(pw);
var verifyPassword = (h, pw) => verify(h, pw).catch(() => false);
var dummy;
var dummyHash = () => dummy ??= hash("not-a-real-password-for-timing");
var sha256 = (s) => createHash("sha256").update(s).digest("hex");
async function createSession(u, ip, ua) {
  const token = randomBytes(32).toString("base64url");
  const csrf = randomBytes(24).toString("base64url");
  const expires = new Date(Date.now() + config.SESSION_DAYS * 864e5);
  await query(
    `INSERT INTO sessions (token_hash, csrf_token, user_id, college_id, is_super, ip, user_agent, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [sha256(token), csrf, u.id, u.collegeId, u.isSuper, ip, ua?.slice(0, 300) ?? null, expires]
  );
  return { token, csrf, expires };
}
async function loadSession(token) {
  const { rows } = await query(
    `SELECT id, csrf_token, user_id, college_id, is_super FROM sessions WHERE token_hash=$1 AND expires_at > now()`,
    [sha256(token)]
  );
  return rows[0];
}
var destroySession = (token) => query(`DELETE FROM sessions WHERE token_hash=$1`, [sha256(token)]);
function safeEqual(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// apps/api/src/lib/auth-hook.ts
var SESSION_COOKIE = "jc_sid";
var SAFE = /* @__PURE__ */ new Set(["GET", "HEAD", "OPTIONS"]);
async function authenticate(req) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) throw unauthorized();
  const s = await loadSession(token);
  if (!s) throw unauthorized();
  if (!SAFE.has(req.method)) {
    const sent = req.headers["x-csrf-token"];
    if (typeof sent !== "string" || !safeEqual(sent, s.csrf_token)) throw forbidden();
  }
  const tenant = s.is_super ? { super: true } : { collegeId: s.college_id };
  const user = await withTenant(tenant, async (db) => {
    const { rows } = await db.query(
      `SELECT id, role, college_id, full_name, email, current_level FROM users WHERE id=$1 AND is_active`,
      [s.user_id]
    );
    return rows[0];
  });
  if (!user) throw unauthorized();
  req.tenant = tenant;
  req.csrfToken = s.csrf_token;
  req.user = {
    id: user.id,
    role: user.role,
    collegeId: user.college_id,
    fullName: user.full_name,
    email: user.email,
    currentLevel: user.current_level
  };
}

// apps/api/src/routes/auth.ts
var cookieOpts = (expires) => ({
  httpOnly: true,
  sameSite: "lax",
  secure: config.COOKIE_SECURE === "true",
  path: "/",
  expires
});
async function authRoutes(app) {
  const strict = { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } };
  app.post("/register", strict, async (req, reply) => {
    const b = registerSchema.parse(req.body);
    const { rows: c } = await query(`SELECT id FROM colleges WHERE slug=$1`, [b.collegeSlug]);
    if (!c[0]) throw badRequest("unknown_college");
    const pwHash = await hashPassword(b.password);
    try {
      const user = await withTenant({ collegeId: c[0].id }, async (db) => {
        const { rows } = await db.query(
          `INSERT INTO users (college_id, email, password_hash, full_name, role)
           VALUES ($1,$2,$3,$4,'student') RETURNING id`,
          [c[0].id, b.email, pwHash, b.fullName]
        );
        return rows[0];
      });
      const s = await createSession({ id: user.id, collegeId: c[0].id, isSuper: false }, req.ip, req.headers["user-agent"]);
      reply.setCookie(SESSION_COOKIE, s.token, cookieOpts(s.expires));
      return reply.code(201).send({ csrfToken: s.csrf });
    } catch (e) {
      if (e.code === "23505") throw new AppError(409, "email_taken");
      throw e;
    }
  });
  app.post("/login", strict, async (req, reply) => {
    const b = loginSchema.parse(req.body);
    let collegeId = null;
    if (b.collegeSlug) {
      const { rows } = await query(`SELECT id FROM colleges WHERE slug=$1`, [b.collegeSlug]);
      collegeId = rows[0]?.id ?? null;
    }
    const tenant = b.collegeSlug ? collegeId ? { collegeId } : null : { super: true };
    const user = tenant ? await withTenant(tenant, async (db) => {
      const { rows } = await db.query(
        b.collegeSlug ? `SELECT id, password_hash, role FROM users WHERE email=$1 AND is_active` : `SELECT id, password_hash, role FROM users WHERE email=$1 AND college_id IS NULL AND role='super_admin' AND is_active`,
        [b.email]
      );
      return rows[0];
    }) : void 0;
    const ok = await verifyPassword(user?.password_hash ?? await dummyHash(), b.password);
    if (!user || !ok) throw new AppError(401, "invalid_credentials");
    const s = await createSession({ id: user.id, collegeId, isSuper: user.role === "super_admin" }, req.ip, req.headers["user-agent"]);
    reply.setCookie(SESSION_COOKIE, s.token, cookieOpts(s.expires));
    return { csrfToken: s.csrf };
  });
  app.post("/logout", { preHandler: authenticate }, async (req, reply) => {
    await destroySession(req.cookies[SESSION_COOKIE]);
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return { ok: true };
  });
  app.get("/me", { preHandler: authenticate }, async (req) => ({ user: req.user, csrfToken: req.csrfToken }));
}

// apps/api/src/lib/rbac.ts
async function can(db, user, perm, scope = {}) {
  if (user.role === "super_admin" || user.role === "college_admin") return true;
  if (user.role !== "sub_admin") return false;
  const { levelId, topicId } = scope;
  const { rowCount } = await db.query(
    `SELECT 1 FROM admin_permissions
      WHERE user_id=$1 AND permission=$2
        AND ($3::smallint IS NULL OR level_id IS NULL OR level_id=$3)
        AND ($4::bigint   IS NULL OR topic_id IS NULL OR topic_id=$4)
      LIMIT 1`,
    [user.id, perm, levelId ?? null, topicId ?? null]
  );
  return (rowCount ?? 0) > 0;
}

// apps/api/src/routes/problems.ts
var idParam = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw badRequest("invalid_id");
  return n;
};
async function problemRoutes(app) {
  app.addHook("preHandler", authenticate);
  app.get("/", async (req) => {
    const q = req.query;
    return withTenant(req.tenant, async (db) => {
      let status = "published";
      if (q.status && q.status !== "published") {
        if (!await can(db, req.user, "manage_problems")) throw forbidden();
        status = q.status;
      }
      const { rows } = await db.query(
        `SELECT p.id, p.title, p.slug, p.level_id, p.topic_id, p.points, p.status, p.external_url,
                COALESCE(s.solved,false) AS solved, COALESCE(s.attempts,0) AS attempts
           FROM problems p
           LEFT JOIN user_problem_stats s ON s.problem_id=p.id AND s.user_id=$1
          WHERE p.status=$2::problem_status
            AND ($3::smallint IS NULL OR p.level_id=$3) AND ($4::bigint IS NULL OR p.topic_id=$4)
          ORDER BY p.level_id, p.topic_id, p.id`,
        [req.user.id, status, q.level ? idParam(q.level) : null, q.topic ? idParam(q.topic) : null]
      );
      return { problems: rows };
    });
  });
  app.get("/:id", async (req) => {
    const id2 = idParam(req.params.id);
    return withTenant(req.tenant, async (db) => {
      const { rows } = await db.query(`SELECT * FROM problems WHERE id=$1`, [id2]);
      const p = rows[0];
      if (!p) throw notFound();
      const admin = p.status !== "published" || req.user.role !== "student" ? await can(db, req.user, "manage_problems", { levelId: p.level_id, topicId: p.topic_id }) : false;
      if (p.status !== "published" && !admin) throw notFound();
      const tests = await db.query(
        `SELECT idx, input, expected_output, explanation, is_sample FROM test_cases
          WHERE problem_id=$1 AND ($2 OR is_sample) ORDER BY idx`,
        [id2, admin]
      );
      const out = {
        id: p.id,
        title: p.title,
        slug: p.slug,
        levelId: p.level_id,
        topicId: p.topic_id,
        points: p.points,
        statementMd: p.statement_md,
        inputMd: p.input_md,
        outputMd: p.output_md,
        timeLimitMs: p.time_limit_ms,
        memoryLimitMb: p.memory_limit_mb,
        externalUrl: p.external_url,
        status: p.status,
        samples: tests.rows.filter((t) => t.is_sample).map((t) => ({ input: t.input, output: t.expected_output, explanation: t.explanation }))
      };
      if (admin) {
        out.checker = p.checker;
        out.floatEpsilon = p.float_epsilon;
        out.solutionNotes = p.solution_notes;
        out.testCases = tests.rows;
      }
      return out;
    });
  });
  app.post("/", async (req, reply) => {
    const b = problemCreateSchema.parse(req.body);
    if (b.checker === "float" && !b.floatEpsilon) throw badRequest("float_epsilon_required");
    return withTenant(req.tenant, async (db) => {
      const t = await db.query(`SELECT level_id FROM topics WHERE id=$1`, [b.topicId]);
      if (!t.rows[0]) throw badRequest("unknown_topic");
      const levelId = t.rows[0].level_id;
      if (!await can(db, req.user, "manage_problems", { levelId, topicId: b.topicId })) throw forbidden();
      try {
        const { rows } = await db.query(
          `INSERT INTO problems (topic_id, level_id, title, slug, statement_md, input_md, output_md, time_limit_ms,
                                 memory_limit_mb, points, checker, float_epsilon, solution_notes, external_url, created_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
          [
            b.topicId,
            levelId,
            b.title,
            b.slug,
            b.statementMd,
            b.inputMd ?? null,
            b.outputMd ?? null,
            b.timeLimitMs,
            b.memoryLimitMb,
            POINTS_BY_LEVEL[levelId],
            b.checker,
            b.floatEpsilon ?? null,
            b.solutionNotes ?? null,
            b.externalUrl ?? null,
            req.user.id
          ]
        );
        await audit(db, req, "problem.create", "problem", rows[0].id);
        return reply.code(201).send({ id: rows[0].id, levelId, points: POINTS_BY_LEVEL[levelId] });
      } catch (e) {
        if (e.code === "23505") throw new AppError(409, "slug_taken");
        throw e;
      }
    });
  });
  app.patch("/:id", async (req) => {
    const id2 = idParam(req.params.id);
    const b = problemUpdateSchema.parse(req.body);
    const cols = {
      title: "title",
      statementMd: "statement_md",
      inputMd: "input_md",
      outputMd: "output_md",
      timeLimitMs: "time_limit_ms",
      memoryLimitMb: "memory_limit_mb",
      checker: "checker",
      floatEpsilon: "float_epsilon",
      solutionNotes: "solution_notes",
      externalUrl: "external_url"
    };
    const sets = [], vals = [];
    for (const [k, col] of Object.entries(cols)) if (b[k] !== void 0) {
      vals.push(b[k]);
      sets.push(`${col}=$${vals.length}`);
    }
    if (!sets.length) throw badRequest("nothing_to_update");
    return withTenant(req.tenant, async (db) => {
      const cur = await db.query(`SELECT level_id, topic_id FROM problems WHERE id=$1`, [id2]);
      if (!cur.rows[0]) throw notFound();
      if (!await can(db, req.user, "manage_problems", { levelId: cur.rows[0].level_id, topicId: cur.rows[0].topic_id })) throw forbidden();
      vals.push(id2);
      await db.query(`UPDATE problems SET ${sets.join(", ")} WHERE id=$${vals.length}`, vals);
      await audit(db, req, "problem.update", "problem", id2);
      return { ok: true };
    });
  });
  app.post("/:id/testcases", async (req, reply) => {
    const id2 = idParam(req.params.id);
    const b = testCaseSchema.parse(req.body);
    return withTenant(req.tenant, async (db) => {
      const p = await db.query(`SELECT level_id, topic_id FROM problems WHERE id=$1 FOR UPDATE`, [id2]);
      if (!p.rows[0]) throw notFound();
      if (!await can(db, req.user, "manage_problems", { levelId: p.rows[0].level_id, topicId: p.rows[0].topic_id })) throw forbidden();
      const { rows } = await db.query(
        `INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample, explanation)
         VALUES ($1, COALESCE((SELECT max(idx)+1 FROM test_cases WHERE problem_id=$1),1), $2,$3,$4,$5) RETURNING idx`,
        [id2, b.input, b.expectedOutput, b.isSample, b.explanation ?? null]
      );
      return reply.code(201).send({ idx: rows[0].idx });
    });
  });
  app.post("/:id/publish", async (req) => {
    const id2 = idParam(req.params.id);
    return withTenant(req.tenant, async (db) => {
      const { rows } = await db.query(`SELECT * FROM problems WHERE id=$1 FOR UPDATE`, [id2]);
      const p = rows[0];
      if (!p) throw notFound();
      if (!await can(db, req.user, "manage_problems", { levelId: p.level_id, topicId: p.topic_id })) throw forbidden();
      if (p.status !== "draft") throw new AppError(409, "not_a_draft");
      const n = await db.query(`SELECT count(*)::int AS n FROM test_cases WHERE problem_id=$1`, [id2]);
      if (n.rows[0].n < 1) throw badRequest("needs_test_cases");
      await db.query(`UPDATE problems SET status='published', published_at=now() WHERE id=$1`, [id2]);
      if (p.college_id) {
        await db.query(
          `INSERT INTO notifications (user_id, type, payload)
           SELECT id, 'new_problem', jsonb_build_object('problemId',$1::bigint,'title',$2::text,'levelId',$3::smallint)
             FROM users WHERE role='student' AND is_active AND current_level=$3`,
          [id2, p.title, p.level_id]
        );
        await db.query(`SELECT pg_notify('jc_events', $1)`, [
          JSON.stringify({ t: "new_problem", collegeId: p.college_id, level: p.level_id, problemId: id2, title: p.title })
        ]);
      }
      await audit(db, req, "problem.publish", "problem", id2);
      return { ok: true };
    });
  });
}
async function audit(db, req, action, entity, entityId) {
  await db.query(
    `INSERT INTO audit_log (actor_id, action, entity, entity_id, ip) VALUES ($1,$2,$3,$4,$5)`,
    [req.user.id, action, entity, entityId, req.ip]
  );
}

// apps/worker/src/judge.ts
var MockJudge = class {
  constructor() {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_JUDGE !== "i-know-this-is-fake")
      throw new Error("MockJudge is not allowed in production");
  }
  async judge({ code }) {
    const m = /verdict:\s*(AC|WA|TLE|MLE|RE|CE)/i.exec(code.slice(0, 200));
    const verdict = m?.[1]?.toUpperCase() ?? "WA";
    return {
      verdict,
      timeMs: 10,
      memoryKb: 1024,
      failedTestIdx: verdict === "AC" || verdict === "CE" ? void 0 : 1,
      compileOutput: verdict === "CE" ? "mock compile error" : void 0
    };
  }
};
function createJudge() {
  const mode = process.env.JUDGE_MODE ?? "docker";
  if (mode === "mock") return new MockJudge();
  throw new Error(`JUDGE_MODE=${mode} is not implemented yet (Judge step). Use JUDGE_MODE=mock for now.`);
}

// apps/worker/src/finalize.ts
async function finalizeSubmission(collegeId, submissionId, r) {
  return withTenant({ collegeId }, async (db) => {
    const cur = await db.query(
      `SELECT id, user_id, problem_id, contest_id, verdict FROM submissions WHERE id=$1 FOR UPDATE`,
      [submissionId]
    );
    const sub = cur.rows[0];
    if (!sub || !["PENDING", "RUNNING"].includes(sub.verdict)) return { applied: false, awarded: 0 };
    await db.query(
      `UPDATE submissions SET verdict=$2, time_ms=$3, memory_kb=$4, failed_test_idx=$5, compile_output=$6, judged_at=now()
        WHERE id=$1`,
      [
        submissionId,
        r.verdict,
        r.timeMs ?? null,
        r.memoryKb ?? null,
        r.failedTestIdx ?? null,
        r.compileOutput?.slice(0, 1e4) ?? null
      ]
    );
    let awarded = 0;
    if (r.verdict !== "IE" && sub.contest_id === null) {
      const countsAsAttempt = r.verdict !== "CE" ? 1 : 0;
      const st = await db.query(
        `INSERT INTO user_problem_stats (user_id, problem_id, attempts) VALUES ($1,$2,$3)
         ON CONFLICT (user_id, problem_id)
           DO UPDATE SET attempts = user_problem_stats.attempts + $3
         RETURNING attempts, solved`,
        [sub.user_id, sub.problem_id, countsAsAttempt]
      );
      const { attempts, solved } = st.rows[0];
      if (r.verdict === "AC" && !solved) {
        const { rows } = await db.query(`SELECT points FROM problems WHERE id=$1`, [sub.problem_id]);
        const base = rows[0].points;
        const bonus = bonusFor(base, attempts);
        awarded = base + (bonus?.points ?? 0);
        await db.query(
          `UPDATE user_problem_stats SET solved=true, points_awarded=$3, solved_at=now() WHERE user_id=$1 AND problem_id=$2`,
          [sub.user_id, sub.problem_id, awarded]
        );
        await db.query(
          `INSERT INTO points_ledger (user_id, problem_id, points, reason) VALUES ($1,$2,$3,'first_ac')`,
          [sub.user_id, sub.problem_id, base]
        );
        if (bonus && bonus.points > 0) {
          await db.query(
            `INSERT INTO points_ledger (user_id, problem_id, points, reason) VALUES ($1,$2,$3,$4)`,
            [sub.user_id, sub.problem_id, bonus.points, bonus.reason]
          );
        }
        await db.query(`UPDATE users SET points_total = points_total + $2 WHERE id=$1`, [sub.user_id, awarded]);
        await db.query(
          `INSERT INTO notifications (user_id, type, payload) VALUES ($1,'points_awarded',$2)`,
          [sub.user_id, JSON.stringify({ problemId: sub.problem_id, points: awarded })]
        );
      }
    }
    await db.query(`SELECT pg_notify('jc_events', $1)`, [
      JSON.stringify({ t: "submission_done", userId: sub.user_id, collegeId, submissionId, verdict: r.verdict, points: awarded })
    ]);
    return { applied: true, awarded };
  });
}

// apps/worker/src/process.ts
async function processSubmission(judge, job, lastAttempt) {
  const { collegeId, submissionId } = job;
  const loaded = await withTenant({ collegeId }, async (db) => {
    const { rows } = await db.query(
      `UPDATE submissions SET verdict='RUNNING' WHERE id=$1 AND verdict IN ('PENDING','RUNNING')
       RETURNING id, language, source_code, problem_id`,
      [submissionId]
    );
    if (!rows[0]) return null;
    const p = await db.query(
      `SELECT time_limit_ms, memory_limit_mb, checker, float_epsilon FROM problems WHERE id=$1`,
      [rows[0].problem_id]
    );
    const t = await db.query(`SELECT idx, input, expected_output FROM test_cases WHERE problem_id=$1 ORDER BY idx`, [rows[0].problem_id]);
    return { sub: rows[0], problem: p.rows[0], tests: t.rows };
  });
  if (!loaded) return;
  try {
    const result = await judge.judge({
      language: loaded.sub.language,
      code: loaded.sub.source_code,
      // untrusted data: only ever passed to the sandbox, never interpreted here
      problem: {
        timeLimitMs: loaded.problem.time_limit_ms,
        memoryLimitMb: loaded.problem.memory_limit_mb,
        checker: loaded.problem.checker,
        floatEpsilon: loaded.problem.float_epsilon
      },
      tests: loaded.tests.map((t) => ({ idx: t.idx, input: t.input, expectedOutput: t.expected_output }))
    });
    await finalizeSubmission(collegeId, submissionId, result);
  } catch (e) {
    if (!lastAttempt) throw e;
    console.error(`[worker] submission ${submissionId} failed permanently`, e);
    await finalizeSubmission(collegeId, submissionId, { verdict: "IE" });
  }
}

// apps/api/src/routes/submissions.ts
var id = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw badRequest("invalid_id");
  return n;
};
function submissionRoutes(boss) {
  return async (app) => {
    app.addHook("preHandler", authenticate);
    app.post("/problems/:id/submissions", { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } }, async (req, reply) => {
      const problemId = id(req.params.id);
      const b = submitSchema.parse(req.body);
      const language = languageFromFilename(b.filename);
      if (!language) throw badRequest("unsupported_language");
      if (req.user.role !== "student") throw forbidden();
      const sub = await withTenant(req.tenant, async (db) => {
        const p = await db.query(`SELECT id FROM problems WHERE id=$1 AND status='published'`, [problemId]);
        if (!p.rows[0]) throw notFound();
        const pending = await db.query(
          `SELECT count(*)::int AS n FROM submissions WHERE user_id=$1 AND verdict IN ('PENDING','RUNNING')`,
          [req.user.id]
        );
        if (pending.rows[0].n >= 3) throw new AppError(429, "too_many_pending");
        if (b.contestId) {
          const c = await db.query(
            `SELECT 1 FROM contests c
               JOIN contest_registrations r ON r.contest_id=c.id AND r.user_id=$2
               JOIN contest_problems cp ON cp.contest_id=c.id AND cp.problem_id=$3
              WHERE c.id=$1 AND c.status <> 'draft' AND now() >= c.starts_at AND now() < c.ends_at`,
            [b.contestId, req.user.id, problemId]
          );
          if (!c.rows[0]) throw forbidden();
        }
        const { rows } = await db.query(
          `INSERT INTO submissions (user_id, problem_id, contest_id, language, source_code)
           VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at`,
          [req.user.id, problemId, b.contestId ?? null, language, b.code]
        );
        return rows[0];
      });
      const job = { submissionId: sub.id, collegeId: req.user.collegeId };
      if (boss) await enqueueJudge(boss, job);
      else await processSubmission(createJudge(), job, true);
      return reply.code(202).send({ submissionId: sub.id, verdict: "PENDING" });
    });
    app.get("/submissions/:id", async (req) => {
      const sid = id(req.params.id);
      return withTenant(req.tenant, async (db) => {
        const { rows } = await db.query(
          `SELECT s.id, s.user_id, s.problem_id, s.language, s.verdict, s.time_ms, s.memory_kb, s.failed_test_idx,
                  s.compile_output, s.created_at, s.judged_at, s.source_code, p.level_id, p.topic_id
             FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.id=$1`,
          [sid]
        );
        const s = rows[0];
        if (!s) throw notFound();
        const mine = s.user_id === req.user.id;
        if (!mine && !await can(db, req.user, "view_students", { levelId: s.level_id })) throw notFound();
        const { level_id, topic_id, user_id, ...out } = s;
        return out;
      });
    });
    app.get("/me/submissions", async (req) => {
      const pid = req.query.problemId;
      return withTenant(req.tenant, async (db) => {
        const { rows } = await db.query(
          `SELECT id, problem_id, language, verdict, time_ms, memory_kb, created_at FROM submissions
            WHERE user_id=$1 AND ($2::bigint IS NULL OR problem_id=$2) ORDER BY id DESC LIMIT 100`,
          [req.user.id, pid ? id(pid) : null]
        );
        return { submissions: rows };
      });
    });
  };
}

// apps/api/src/lib/events.ts
import pg2 from "pg";
var conns = /* @__PURE__ */ new Set();
function addConn(c) {
  conns.add(c);
  return () => conns.delete(c);
}

// apps/api/src/routes/events.ts
async function eventRoutes(app) {
  app.get("/events", { preHandler: authenticate }, (req, reply) => {
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });
    res.write(": connected\n\n");
    const off = addConn({ userId: req.user.id, collegeId: req.user.collegeId, level: req.user.currentLevel, res });
    req.raw.on("close", off);
  });
}

// apps/api/src/app.ts
async function buildApp(boss) {
  const app = Fastify({
    logger: isProd ? { redact: ["req.headers.cookie", "req.headers.authorization"] } : false,
    trustProxy: true,
    // behind Caddy
    bodyLimit: 2 * 1024 * 1024
  });
  app.addContentTypeParser("application/json", { parseAs: "string" }, (_req, body, done) => {
    if (!body) return done(null, void 0);
    try {
      done(null, JSON.parse(body));
    } catch {
      done(Object.assign(new Error("invalid json"), { statusCode: 400 }), void 0);
    }
  });
  await app.register(helmet);
  await app.register(cookie);
  await app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: "validation", issues: err.issues.map((i) => ({ path: i.path, message: i.message })) });
    if (err instanceof AppError) return reply.code(err.status).send({ error: err.code });
    if (err.code === "23514") return reply.code(409).send({ error: "locked" });
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.code ?? "bad_request" });
    app.log.error(err);
    return reply.code(500).send({ error: "internal" });
  });
  app.get("/api/v1/health", async () => ({ ok: true }));
  await app.register(authRoutes, { prefix: "/api/v1/auth" });
  await app.register(problemRoutes, { prefix: "/api/v1/problems" });
  await app.register(submissionRoutes(boss), { prefix: "/api/v1" });
  await app.register(eventRoutes, { prefix: "/api/v1" });
  return app;
}

// scripts/vercel-entry.ts
var ready = buildApp(null).then(async (app) => {
  await app.ready();
  return app;
});
async function handler(req, res) {
  (await ready).server.emit("request", req, res);
}
export {
  handler as default
};
