import type { FastifyInstance } from 'fastify';
import { POINTS_BY_LEVEL, problemCreateSchema, problemUpdateSchema, testCaseSchema } from '@jc/shared';
import { withTenant } from '@jc/db';
import { AppError, badRequest, forbidden, notFound } from '../lib/errors.ts';
import { authenticate } from '../lib/auth-hook.ts';
import { can } from '../lib/rbac.ts';

const idParam = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw badRequest('invalid_id');
  return n;
};

export async function problemRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  // list: students see published only; admins with manage_problems may ask for ?status=draft
  app.get('/', async (req) => {
    const q = req.query as { level?: string; topic?: string; status?: string };
    return withTenant(req.tenant!, async (db) => {
      let status = 'published';
      if (q.status && q.status !== 'published') {
        if (!(await can(db, req.user!, 'manage_problems'))) throw forbidden();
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
        [req.user!.id, status, q.level ? idParam(q.level) : null, q.topic ? idParam(q.topic) : null],
      );
      return { problems: rows };
    });
  });

  app.get('/:id', async (req) => {
    const id = idParam((req.params as any).id);
    return withTenant(req.tenant!, async (db) => {
      const { rows } = await db.query(`SELECT * FROM problems WHERE id=$1`, [id]);
      const p = rows[0];
      if (!p) throw notFound();
      const admin = p.status !== 'published' || req.user!.role !== 'student'
        ? await can(db, req.user!, 'manage_problems', { levelId: p.level_id, topicId: p.topic_id })
        : false;
      if (p.status !== 'published' && !admin) throw notFound();
      const tests = await db.query(
        `SELECT idx, input, expected_output, explanation, is_sample FROM test_cases
          WHERE problem_id=$1 AND ($2 OR is_sample) ORDER BY idx`,
        [id, admin],
      );
      const out: any = {
        id: p.id, title: p.title, slug: p.slug, levelId: p.level_id, topicId: p.topic_id, points: p.points,
        statementMd: p.statement_md, inputMd: p.input_md, outputMd: p.output_md,
        timeLimitMs: p.time_limit_ms, memoryLimitMb: p.memory_limit_mb, externalUrl: p.external_url, status: p.status,
        samples: tests.rows.filter((t) => t.is_sample).map((t) => ({ input: t.input, output: t.expected_output, explanation: t.explanation })),
      };
      if (admin) {
        out.checker = p.checker; out.floatEpsilon = p.float_epsilon; out.solutionNotes = p.solution_notes;
        out.testCases = tests.rows;
      }
      return out;
    });
  });

  app.post('/', async (req, reply) => {
    const b = problemCreateSchema.parse(req.body);
    if (b.checker === 'float' && !b.floatEpsilon) throw badRequest('float_epsilon_required');
    return withTenant(req.tenant!, async (db) => {
      const t = await db.query(`SELECT level_id FROM topics WHERE id=$1`, [b.topicId]);
      if (!t.rows[0]) throw badRequest('unknown_topic');
      const levelId: number = t.rows[0].level_id;
      if (!(await can(db, req.user!, 'manage_problems', { levelId, topicId: b.topicId }))) throw forbidden();
      try {
        const { rows } = await db.query(
          `INSERT INTO problems (topic_id, level_id, title, slug, statement_md, input_md, output_md, time_limit_ms,
                                 memory_limit_mb, points, checker, float_epsilon, solution_notes, external_url, created_by)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
          [b.topicId, levelId, b.title, b.slug, b.statementMd, b.inputMd ?? null, b.outputMd ?? null, b.timeLimitMs,
           b.memoryLimitMb, POINTS_BY_LEVEL[levelId], b.checker, b.floatEpsilon ?? null, b.solutionNotes ?? null,
           b.externalUrl ?? null, req.user!.id],
        );
        await audit(db, req, 'problem.create', 'problem', rows[0].id);
        return reply.code(201).send({ id: rows[0].id, levelId, points: POINTS_BY_LEVEL[levelId] });
      } catch (e: any) {
        if (e.code === '23505') throw new AppError(409, 'slug_taken');
        throw e;
      }
    });
  });

  app.patch('/:id', async (req) => {
    const id = idParam((req.params as any).id);
    const b = problemUpdateSchema.parse(req.body);
    const cols: Record<string, string> = {
      title: 'title', statementMd: 'statement_md', inputMd: 'input_md', outputMd: 'output_md',
      timeLimitMs: 'time_limit_ms', memoryLimitMb: 'memory_limit_mb', checker: 'checker',
      floatEpsilon: 'float_epsilon', solutionNotes: 'solution_notes', externalUrl: 'external_url',
    };
    const sets: string[] = [], vals: any[] = [];
    for (const [k, col] of Object.entries(cols)) if ((b as any)[k] !== undefined) { vals.push((b as any)[k]); sets.push(`${col}=$${vals.length}`); }
    if (!sets.length) throw badRequest('nothing_to_update');
    return withTenant(req.tenant!, async (db) => {
      const cur = await db.query(`SELECT level_id, topic_id FROM problems WHERE id=$1`, [id]);
      if (!cur.rows[0]) throw notFound();
      if (!(await can(db, req.user!, 'manage_problems', { levelId: cur.rows[0].level_id, topicId: cur.rows[0].topic_id }))) throw forbidden();
      vals.push(id);
      await db.query(`UPDATE problems SET ${sets.join(', ')} WHERE id=$${vals.length}`, vals);
      await audit(db, req, 'problem.update', 'problem', id);
      return { ok: true };
    });
  });

  app.post('/:id/testcases', async (req, reply) => {
    const id = idParam((req.params as any).id);
    const b = testCaseSchema.parse(req.body);
    return withTenant(req.tenant!, async (db) => {
      const p = await db.query(`SELECT level_id, topic_id FROM problems WHERE id=$1 FOR UPDATE`, [id]);
      if (!p.rows[0]) throw notFound();
      if (!(await can(db, req.user!, 'manage_problems', { levelId: p.rows[0].level_id, topicId: p.rows[0].topic_id }))) throw forbidden();
      const { rows } = await db.query(
        `INSERT INTO test_cases (problem_id, idx, input, expected_output, is_sample, explanation)
         VALUES ($1, COALESCE((SELECT max(idx)+1 FROM test_cases WHERE problem_id=$1),1), $2,$3,$4,$5) RETURNING idx`,
        [id, b.input, b.expectedOutput, b.isSample, b.explanation ?? null],
      );
      return reply.code(201).send({ idx: rows[0].idx });
    });
  });

  app.post('/:id/publish', async (req) => {
    const id = idParam((req.params as any).id);
    return withTenant(req.tenant!, async (db) => {
      const { rows } = await db.query(`SELECT * FROM problems WHERE id=$1 FOR UPDATE`, [id]);
      const p = rows[0];
      if (!p) throw notFound();
      if (!(await can(db, req.user!, 'manage_problems', { levelId: p.level_id, topicId: p.topic_id }))) throw forbidden();
      if (p.status !== 'draft') throw new AppError(409, 'not_a_draft');
      const n = await db.query(`SELECT count(*)::int AS n FROM test_cases WHERE problem_id=$1`, [id]);
      if (n.rows[0].n < 1) throw badRequest('needs_test_cases');
      await db.query(`UPDATE problems SET status='published', published_at=now() WHERE id=$1`, [id]);
      if (p.college_id) {
        // notify students of that level (bulk) + live push
        await db.query(
          `INSERT INTO notifications (user_id, type, payload)
           SELECT id, 'new_problem', jsonb_build_object('problemId',$1::bigint,'title',$2::text,'levelId',$3::smallint)
             FROM users WHERE role='student' AND is_active AND current_level=$3`,
          [id, p.title, p.level_id],
        );
        await db.query(`SELECT pg_notify('jc_events', $1)`, [
          JSON.stringify({ t: 'new_problem', collegeId: p.college_id, level: p.level_id, problemId: id, title: p.title }),
        ]);
      }
      await audit(db, req, 'problem.publish', 'problem', id);
      return { ok: true };
    });
  });
}

async function audit(db: any, req: any, action: string, entity: string, entityId: number) {
  await db.query(`INSERT INTO audit_log (actor_id, action, entity, entity_id, ip) VALUES ($1,$2,$3,$4,$5)`,
    [req.user.id, action, entity, entityId, req.ip]);
}
