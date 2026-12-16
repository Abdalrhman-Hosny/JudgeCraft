import { withTenant } from '@jc/db';
import { bonusFor } from '@jc/shared';
import type { JudgeResult } from './judge.ts';

export type FinalizeOutcome = { applied: boolean; awarded: number };

/**
 * The scoring transaction. Safe to call twice for the same submission (pg-boss retries):
 *  - FOR UPDATE + verdict guard makes the second call a no-op
 *  - the upsert on user_problem_stats serializes concurrent submissions of the same (user, problem)
 *  - the unique index on points_ledger is a last-resort net
 */
export async function finalizeSubmission(
  collegeId: number,
  submissionId: number,
  r: JudgeResult,
): Promise<FinalizeOutcome> {
  return withTenant({ collegeId }, async (db) => {
    const cur = await db.query(
      `SELECT id, user_id, problem_id, contest_id, verdict FROM submissions WHERE id=$1 FOR UPDATE`,
      [submissionId],
    );
    const sub = cur.rows[0];
    if (!sub || !['PENDING', 'RUNNING'].includes(sub.verdict)) return { applied: false, awarded: 0 };

    await db.query(
      `UPDATE submissions SET verdict=$2, time_ms=$3, memory_kb=$4, failed_test_idx=$5, compile_output=$6, judged_at=now()
        WHERE id=$1`,
      [submissionId, r.verdict, r.timeMs ?? null, r.memoryKb ?? null, r.failedTestIdx ?? null,
       r.compileOutput?.slice(0, 10_000) ?? null],
    );

    let awarded = 0;
    // IE = our fault: not an attempt, no points. Contest submissions never touch practice stats.
    if (r.verdict !== 'IE' && sub.contest_id === null) {
      const countsAsAttempt = r.verdict !== 'CE' ? 1 : 0;
      const st = await db.query(
        `INSERT INTO user_problem_stats (user_id, problem_id, attempts) VALUES ($1,$2,$3)
         ON CONFLICT (user_id, problem_id)
           DO UPDATE SET attempts = user_problem_stats.attempts + $3
         RETURNING attempts, solved`,
        [sub.user_id, sub.problem_id, countsAsAttempt],
      );
      const { attempts, solved } = st.rows[0];

      if (r.verdict === 'AC' && !solved) {
        const { rows } = await db.query(`SELECT points FROM problems WHERE id=$1`, [sub.problem_id]);
        const base: number = rows[0].points;
        const bonus = bonusFor(base, attempts);
        awarded = base + (bonus?.points ?? 0);

        await db.query(
          `UPDATE user_problem_stats SET solved=true, points_awarded=$3, solved_at=now() WHERE user_id=$1 AND problem_id=$2`,
          [sub.user_id, sub.problem_id, awarded],
        );
        await db.query(`INSERT INTO points_ledger (user_id, problem_id, points, reason) VALUES ($1,$2,$3,'first_ac')`,
          [sub.user_id, sub.problem_id, base]);
        if (bonus && bonus.points > 0) {
          await db.query(`INSERT INTO points_ledger (user_id, problem_id, points, reason) VALUES ($1,$2,$3,$4)`,
            [sub.user_id, sub.problem_id, bonus.points, bonus.reason]);
        }
        await db.query(`UPDATE users SET points_total = points_total + $2 WHERE id=$1`, [sub.user_id, awarded]);
        await db.query(
          `INSERT INTO notifications (user_id, type, payload) VALUES ($1,'points_awarded',$2)`,
          [sub.user_id, JSON.stringify({ problemId: sub.problem_id, points: awarded })],
        );
      }
    }

    // delivered by Postgres only after COMMIT
    await db.query(`SELECT pg_notify('jc_events', $1)`, [
      JSON.stringify({ t: 'submission_done', userId: sub.user_id, collegeId, submissionId, verdict: r.verdict, points: awarded }),
    ]);
    return { applied: true, awarded };
  });
}
