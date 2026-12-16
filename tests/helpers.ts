import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { migrate } from '../packages/db/src/migrate.ts';

const ADMIN_URL = process.env.TEST_ADMIN_URL ?? 'postgres://postgres:postgres@127.0.0.1:5432/postgres';
const APP_PW = 'test-app-pw';

export type TestDb = { name: string; admin: pg.Client; appUrl: string; drop: () => Promise<void> };

/** Fresh database per test file: migrations applied by the owner, app connects as judgecraft_app. */
export async function createTestDb(): Promise<TestDb> {
  const name = 'jc_test_' + randomBytes(4).toString('hex');
  const root = new pg.Client({ connectionString: ADMIN_URL });
  await root.connect();
  await root.query(`CREATE DATABASE ${name}`);
  const withDb = (user?: string, pw?: string) => {
    const u = new URL(ADMIN_URL);
    u.pathname = '/' + name;
    if (user) { u.username = user; u.password = pw ?? ''; }
    return u.toString();
  };
  await migrate({ url: withDb(), appPassword: APP_PW, log: () => {} });
  const admin = new pg.Client({ connectionString: withDb() });
  await admin.connect();
  const appUrl = withDb('judgecraft_app', APP_PW);
  process.env.DATABASE_URL = appUrl;
  return {
    name, admin, appUrl,
    drop: async () => {
      await admin.end();
      await root.query(`DROP DATABASE ${name} WITH (FORCE)`);
      await root.end();
    },
  };
}

export async function seedCollege(admin: pg.Client, slug: string) {
  const { rows } = await admin.query(`INSERT INTO colleges (name, slug) VALUES ($1,$2) RETURNING id`, [slug, slug]);
  return rows[0].id as number;
}
export async function seedUser(admin: pg.Client, collegeId: number | null, email: string, role = 'student', level: number | null = 1, hash = 'x') {
  const { rows } = await admin.query(
    `INSERT INTO users (college_id, email, password_hash, full_name, role, current_level) VALUES ($1,$2,$3,'Test User',$4,$5) RETURNING id`,
    [collegeId, email, hash, role, level]);
  return rows[0].id as number;
}
/** topics are seeded by migration 003; return the first topic of a level */
export async function seedTopic(admin: pg.Client, levelId: number, _slug?: string) {
  const { rows } = await admin.query(`SELECT id FROM topics WHERE level_id=$1 ORDER BY id LIMIT 1`, [levelId]);
  return rows[0].id as number;
}
export async function seedProblem(admin: pg.Client, o: { collegeId: number | null; topicId: number; levelId: number; createdBy: number; slug: string; status?: string }) {
  const points = o.levelId * 100;
  const { rows } = await admin.query(
    `INSERT INTO problems (college_id, topic_id, level_id, title, slug, statement_md, points, status, created_by)
     VALUES ($1,$2,$3,$5,$6,'stmt',$4,$7,$8) RETURNING id`,
    [o.collegeId, o.topicId, o.levelId, points, o.slug, o.slug, o.status ?? 'published', o.createdBy]);
  return rows[0].id as number;
}
export async function seedSubmission(admin: pg.Client, o: { collegeId: number; userId: number; problemId: number; contestId?: number }) {
  const { rows } = await admin.query(
    `INSERT INTO submissions (college_id, user_id, problem_id, contest_id, language, source_code) VALUES ($1,$2,$3,$4,'python','x') RETURNING id`,
    [o.collegeId, o.userId, o.problemId, o.contestId ?? null]);
  return rows[0].id as number;
}
