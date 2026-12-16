import pg from 'pg';

// bigint/bigserial come back as strings by default; our ids and counters are far below 2^53
pg.types.setTypeParser(20, (v) => Number(v));

export type Tenant = { collegeId: number } | { super: true };
export type Db = pg.PoolClient;

let _pool: pg.Pool | undefined;

/** Pool for the restricted application role (RLS enforced). */
export function getPool(): pg.Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    _pool = new pg.Pool({ connectionString, max: Number(process.env.DB_POOL_MAX ?? 10) });
  }
  return _pool;
}

export async function closePool() {
  if (_pool) await _pool.end();
  _pool = undefined;
}

/**
 * Runs fn inside ONE transaction with the tenant set via SET LOCAL semantics.
 * Every query that touches tenant data must go through this.
 */
export async function withTenant<T>(tenant: Tenant, fn: (db: Db) => Promise<T>): Promise<T> {
  const db = await getPool().connect();
  try {
    await db.query('BEGIN');
    if ('super' in tenant) {
      await db.query(`SELECT set_config('app.is_super','on',true), set_config('app.college_id','',true)`);
    } else {
      if (!Number.isInteger(tenant.collegeId)) throw new Error('invalid collegeId');
      await db.query(`SELECT set_config('app.is_super','off',true), set_config('app.college_id',$1,true)`, [
        String(tenant.collegeId),
      ]);
    }
    const out = await fn(db);
    await db.query('COMMIT');
    return out;
  } catch (e) {
    await db.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    db.release();
  }
}

/** For tables without RLS (sessions) or before the tenant is known (resolve slug). */
export async function query<R extends pg.QueryResultRow = any>(text: string, params?: any[]) {
  return getPool().query<R>(text, params);
}

export * from './queue.ts';
