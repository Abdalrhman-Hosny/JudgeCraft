import { withTenant } from '@jc/db';
import type { JudgeJob } from '@jc/db';
import { finalizeSubmission } from './finalize.ts';
import type { Judge } from './judge.ts';

/** `lastAttempt` = pg-boss will not retry again, so an error becomes verdict IE. */
export async function processSubmission(judge: Judge, job: JudgeJob, lastAttempt: boolean) {
  const { collegeId, submissionId } = job;

  const loaded = await withTenant({ collegeId }, async (db) => {
    const { rows } = await db.query(
      `UPDATE submissions SET verdict='RUNNING' WHERE id=$1 AND verdict IN ('PENDING','RUNNING')
       RETURNING id, language, source_code, problem_id`, [submissionId]);
    if (!rows[0]) return null; // already judged (retry after success)
    const p = await db.query(
      `SELECT time_limit_ms, memory_limit_mb, checker, float_epsilon FROM problems WHERE id=$1`, [rows[0].problem_id]);
    const t = await db.query(`SELECT idx, input, expected_output FROM test_cases WHERE problem_id=$1 ORDER BY idx`, [rows[0].problem_id]);
    return { sub: rows[0], problem: p.rows[0], tests: t.rows };
  });
  if (!loaded) return;

  try {
    const result = await judge.judge({
      language: loaded.sub.language,
      code: loaded.sub.source_code, // untrusted data: only ever passed to the sandbox, never interpreted here
      problem: {
        timeLimitMs: loaded.problem.time_limit_ms, memoryLimitMb: loaded.problem.memory_limit_mb,
        checker: loaded.problem.checker, floatEpsilon: loaded.problem.float_epsilon,
      },
      tests: loaded.tests.map((t) => ({ idx: t.idx, input: t.input, expectedOutput: t.expected_output })),
    });
    await finalizeSubmission(collegeId, submissionId, result);
  } catch (e) {
    if (!lastAttempt) throw e; // let pg-boss retry
    console.error(`[worker] submission ${submissionId} failed permanently`, e);
    await finalizeSubmission(collegeId, submissionId, { verdict: 'IE' });
  }
}
