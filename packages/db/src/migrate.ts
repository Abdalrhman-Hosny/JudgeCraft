import 'dotenv/config';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import PgBoss from 'pg-boss';

const dir = join(dirname(fileURLToPath(import.meta.url)), '../../../migrations');

export async function migrate(opts?: { url?: string; appPassword?: string; log?: (s: string) => void }) {
  const url = opts?.url ?? process.env.MIGRATE_DATABASE_URL;
  const appPassword = opts?.appPassword ?? process.env.APP_DB_PASSWORD;
  const log = opts?.log ?? console.log;
  if (!url) throw new Error('MIGRATE_DATABASE_URL is not set');
  if (!appPassword) throw new Error('APP_DB_PASSWORD is not set');

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    // application role: not superuser, cannot bypass RLS
    const exists = await client.query(`SELECT 1 FROM pg_roles WHERE rolname = 'judgecraft_app'`);
    const verb = exists.rowCount ? 'ALTER' : 'CREATE';
    const flags = exists.rowCount ? '' : 'NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE'; // managed DBs forbid altering these
    const { rows } = await client.query(
      `SELECT format('${verb} ROLE judgecraft_app LOGIN ${flags} PASSWORD %L', $1::text) AS q`,
      [appPassword],
    );
    await client.query(rows[0].q);

    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`,
    );
    const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      if (done.has(file)) continue;
      log(`applying ${file}`);
      await client.query('BEGIN');
      try {
        await client.query(readFileSync(join(dir, file), 'utf8'));
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw new Error(`migration ${file} failed: ${(e as Error).message}`);
      }
    }
    if (!process.env.SKIP_QUEUE) await installQueue(client, url, log);
    log('migrations up to date');
  } finally {
    await client.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  migrate().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

/**
 * pg-boss needs DDL rights (schema, partitions). The runtime role must not have CREATE on the database,
 * so the OWNER installs/upgrades pg-boss here and then hands the pgboss schema to the app role.
 */
async function installQueue(client: pg.Client, url: string, log: (s: string) => void) {
  const boss = new PgBoss({ connectionString: url, schema: 'pgboss', max: 2, supervise: false, schedule: false });
  boss.on('error', () => {});
  await boss.start();
  await boss.stop({ graceful: false, timeout: 2000 });
  await client.query(`
    DO $$ DECLARE r record; BEGIN
      ALTER SCHEMA pgboss OWNER TO judgecraft_app;
      FOR r IN SELECT c.oid::regclass AS name, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
               WHERE n.nspname='pgboss' AND c.relkind IN ('r','p','S','v') LOOP
        EXECUTE format('ALTER %s %s OWNER TO judgecraft_app',
          CASE r.relkind WHEN 'S' THEN 'SEQUENCE' WHEN 'v' THEN 'VIEW' ELSE 'TABLE' END, r.name);
      END LOOP;
      FOR r IN SELECT p.oid::regprocedure AS name FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='pgboss' LOOP
        EXECUTE format('ALTER FUNCTION %s OWNER TO judgecraft_app', r.name);
      END LOOP;
      FOR r IN SELECT t.oid::regtype AS name FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace
               WHERE n.nspname='pgboss' AND t.typtype='e' LOOP
        EXECUTE format('ALTER TYPE %s OWNER TO judgecraft_app', r.name);
      END LOOP;
    END $$;`);
  log('queue schema ready');
}
