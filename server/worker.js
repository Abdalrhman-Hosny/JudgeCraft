const { ensureLocalDb, writeLocalDb } = require('./db');
const { judgeSubmission } = require('./judge');

function processPendingOnce() {
  const db = ensureLocalDb();
  let changed = false;
  for (const sub of db.submissions || []) {
    if (sub.verdict === 'PENDING') {
      const problem = (db.problems || []).find(p => p.id === sub.problemId);
      if (!problem) continue;
      const res = judgeSubmission(problem, sub.language, sub.sourceCode || '');
      Object.assign(sub, res);
      changed = true;
    }
  }
  if (changed) writeLocalDb(db);
}

if (require.main === module) {
  console.log('[worker] JudgeCraft worker started');
  setInterval(processPendingOnce, 2000);
}

module.exports = { processPendingOnce };
