const { ensureLocalDb, createInitialSeed, writeLocalDb, getPgPool } = require('./db');

async function runSeed() {
  const forceReset = process.argv.includes('--reset');
  const pool = await getPgPool();
  if (!pool) {
    const db = ensureLocalDb();
    if (forceReset || !db.users || !db.users.length) {
      writeLocalDb(createInitialSeed());
    }
    console.log('[seed] Production database initialized (admin: hsnyb2762@gmail.com)');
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
