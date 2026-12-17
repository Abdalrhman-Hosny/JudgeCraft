import { createJudge } from '../../../worker/src/judge.ts';
import { processSubmission } from '../../../worker/src/process.ts';
import type { FastifyInstance } from 'fastify';
import type PgBoss from 'pg-boss';
import { languageFromFilename, submitSchema } from '@jc/shared';
import { enqueueJudge, withTenant } from '@jc/db';
import { AppError, badRequest, forbidden, notFound } from '../lib/errors.ts';
import { authenticate } from '../lib/auth-hook.ts';
import { can } from '../lib/rbac.ts';

const id = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw badRequest('invalid_id');
  return n;
};

export function submissionRoutes(boss: PgBoss | null) {
  return async (app: FastifyInstance) => {
    app.addHook('preHandler', authenticate);

    app.post('/problems/:id/submissions', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req, reply) => {
      const problemId = id((req.params as any).id);
      const b = submitSchema.parse(req.body);
      const language = languageFromFilename(b.filename);
      if (!language) throw badRequest('unsupported_language');
      if (req.user!.role !== 'student') throw forbidden();

      const sub = await withTenant(req.tenant!, async (db) => {
        const p = await db.query(`SELECT id FROM problems WHERE id=$1 AND status='published'`, [problemId]);
        if (!p.rows[0]) throw notFound();

        // cap in-flight work per student (protects the single worker)
        const pending = await db.query(
          `SELECT count(*)::int AS n FROM submissions WHERE user_id=$1 AND verdict IN ('PENDING','RUNNING')`, [req.user!.id]);
        if (pending.rows[0].n >= 3) throw new AppError(429, 'too_many_pending');

        if (b.contestId) {
          const c = await db.query(
            `SELECT 1 FROM contests c
               JOIN contest_registrations r ON r.contest_id=c.id AND r.user_id=$2
               JOIN contest_problems cp ON cp.contest_id=c.id AND cp.problem_id=$3
              WHERE c.id=$1 AND c.status <> 'draft' AND now() >= c.starts_at AND now() < c.ends_at`,
            [b.contestId, req.user!.id, problemId]);
          if (!c.rows[0]) throw forbidden();
        }
        const { rows } = await db.query(
          `INSERT INTO submissions (user_id, problem_id, contest_id, language, source_code)
           VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at`,
          [req.user!.id, problemId, b.contestId ?? null, language, b.code]);
        return rows[0];
      });

      // enqueue AFTER commit; a reaper for stuck PENDING rows comes with the Judge step
      const job = { submissionId: sub.id, collegeId: req.user!.collegeId! };
      if (boss) await enqueueJudge(boss, job);
      else await processSubmission(createJudge(), job, true); // serverless: no worker process
      return reply.code(202).send({ submissionId: sub.id, verdict: 'PENDING' });
    });

    app.get('/submissions/:id', async (req) => {
      const sid = id((req.params as any).id);
      return withTenant(req.tenant!, async (db) => {
        const { rows } = await db.query(
          `SELECT s.id, s.user_id, s.problem_id, s.language, s.verdict, s.time_ms, s.memory_kb, s.failed_test_idx,
                  s.compile_output, s.created_at, s.judged_at, s.source_code, p.level_id, p.topic_id
             FROM submissions s JOIN problems p ON p.id=s.problem_id WHERE s.id=$1`, [sid]);
        const s = rows[0];
        if (!s) throw notFound();
        const mine = s.user_id === req.user!.id;
        if (!mine && !(await can(db, req.user!, 'view_students', { levelId: s.level_id }))) throw notFound();
        const { level_id, topic_id, user_id, ...out } = s;
        return out;
      });
    });

    app.get('/me/submissions', async (req) => {
      const pid = (req.query as any).problemId;
      return withTenant(req.tenant!, async (db) => {
        const { rows } = await db.query(
          `SELECT id, problem_id, language, verdict, time_ms, memory_kb, created_at FROM submissions
            WHERE user_id=$1 AND ($2::bigint IS NULL OR problem_id=$2) ORDER BY id DESC LIMIT 100`,
          [req.user!.id, pid ? id(pid) : null]);
        return { submissions: rows };
      });
    });
  };
}
