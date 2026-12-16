import 'dotenv/config';
import { JUDGE_QUEUE, startBoss, closePool } from '@jc/db';
import type { JudgeJob } from '@jc/db';
import { createJudge } from './judge.ts';
import { processSubmission } from './process.ts';

const judge = createJudge();
const boss = await startBoss();

// one job at a time: the box has 1 CPU / 2 GB
await boss.work<JudgeJob>(JUDGE_QUEUE, { batchSize: 1, pollingIntervalSeconds: 1, includeMetadata: true }, async ([job]) => {
  const lastAttempt = job.retryCount >= job.retryLimit;
  await processSubmission(judge, job.data, lastAttempt);
});
console.log('worker ready');

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => { await boss.stop({ graceful: true, timeout: 30_000 }); await closePool(); process.exit(0); });
}
