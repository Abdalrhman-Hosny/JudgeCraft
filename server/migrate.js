const fs = require('fs');
const path = require('path');
const { getPgPool, ensureLocalDb } = require('./db');

async function runMigrate() {
  const pool = await getPgPool();
  if (!pool) {
    ensureLocalDb();
    console.log('[migrate] Initialized local JSON database at data/judgecraft-db.json');
    return;
  }

  const migDir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(migDir).filter(f => f.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migDir, file), 'utf8');
    await pool.query(sql);
    console.log(`[migrate] Applied ${file}`);
  }
  await pool.end();
}

if (require.main === module) {
  runMigrate().catch(err => {
    console.error('[migrate] Error:', err);
    process.exit(1);
  });
}

module.exports = { runMigrate };
