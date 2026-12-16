import PgBoss from 'pg-boss';

export const JUDGE_QUEUE = 'judge';
export type JudgeJob = { submissionId: number; collegeId: number };

export async function startBoss(): Promise<PgBoss> {
  const boss = new PgBoss({ connectionString: process.env.DATABASE_URL!, schema: 'pgboss', max: 3 });
  boss.on('error', (e) => console.error('[pg-boss]', e));
  await boss.start();
  await boss.createQueue(JUDGE_QUEUE);
  return boss;
}

export function enqueueJudge(boss: PgBoss, job: JudgeJob) {
  return boss.send(JUDGE_QUEUE, job, { retryLimit: 2, retryDelay: 5, expireInSeconds: 120 });
}
