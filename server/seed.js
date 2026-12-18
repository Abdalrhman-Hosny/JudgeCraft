const { ensureLocalDb, createInitialSeed, writeLocalDb, getPgPool } = require('./db');

async function runSeed() {
  const pool = await getPgPool();
  if (!pool) {
    const db = ensureLocalDb();
    if (!db.users || !db.users.length) {
      writeLocalDb(createInitialSeed());
    }
    console.log('[seed] Local database ready (demo accounts: admin@demo.local / Admin@123, student@demo.local / Student@123)');
    return;
  }
  console.log('[seed] PostgreSQL seed handled via migrations/002_seed.sql');
  await pool.end();
}

if (require.main === module) {
  runSeed().catch(err => {
    console.error('[seed] Error:', err);
    process.exit(1);
  });
}

module.exports = { runSeed };
