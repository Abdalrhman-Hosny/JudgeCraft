import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDb, seedCollege, seedUser, seedTopic, seedProblem, seedSubmission, type TestDb } from './helpers.ts';
import { closePool, withTenant } from '../packages/db/src/index.ts';
import { finalizeSubmission } from '../apps/worker/src/finalize.ts';
import { compareOutput } from '../apps/worker/src/compare.ts';

let t: TestDb, A: number, B: number, topic1: number, topic3: number, adminA: number, adminB: number;
let n = 0;
const uniq = () => `u${++n}`;

before(async () => {
  t = await createTestDb();
  A = await seedCollege(t.admin, 'a'); B = await seedCollege(t.admin, 'b');
  topic1 = await seedTopic(t.admin, 1, 't1'); topic3 = await seedTopic(t.admin, 3, 't3');
  adminA = await seedUser(t.admin, A, 'adm@a.edu', 'college_admin', null);
  adminB = await seedUser(t.admin, B, 'adm@b.edu', 'college_admin', null);
});
after(async () => { await closePool(); await t.drop(); });

const newProblem = (collegeId: number, createdBy: number, levelId = 1) =>
  seedProblem(t.admin, { collegeId, topicId: levelId === 1 ? topic1 : topic3, levelId, createdBy, slug: uniq() });
const total = async (userId: number) => (await t.admin.query(`SELECT points_total FROM users WHERE id=$1`, [userId])).rows[0].points_total as number;
const ledger = async (userId: number) => (await t.admin.query(`SELECT reason, points FROM points_ledger WHERE user_id=$1 ORDER BY id`, [userId])).rows;
const sub = (userId: number, problemId: number, collegeId = A, contestId?: number) => seedSubmission(t.admin, { collegeId, userId, problemId, contestId });

test('first-try AC: base + 20%, ledger rows, cached total', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA, 1);
  const r = await finalizeSubmission(A, await sub(u, p), { verdict: 'AC', timeMs: 5 });
  assert.deepEqual(r, { applied: true, awarded: 120 });
  assert.deepEqual(await ledger(u), [{ reason: 'first_ac', points: 100 }, { reason: 'first_try_bonus', points: 20 }]);
  assert.equal(await total(u), 120);
  const st = (await t.admin.query(`SELECT attempts, solved, points_awarded FROM user_problem_stats WHERE user_id=$1`, [u])).rows[0];
  assert.deepEqual(st, { attempts: 1, solved: true, points_awarded: 120 });
});

test('finalize twice for the same submission is a no-op (retry safety)', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA, 3);
  const s = await sub(u, p);
  assert.equal((await finalizeSubmission(A, s, { verdict: 'AC' })).awarded, 120);
  assert.deepEqual(await finalizeSubmission(A, s, { verdict: 'AC' }), { applied: false, awarded: 0 });
  assert.equal(await total(u), 120);
});

test('AC again on an already-solved problem gives nothing', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  await finalizeSubmission(A, await sub(u, p), { verdict: 'AC' });
  const r = await finalizeSubmission(A, await sub(u, p), { verdict: 'AC' });
  assert.equal(r.awarded, 0);
  assert.equal(await total(u), 120);
});

test('second attempt: +10%. CE does not count as an attempt', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  await finalizeSubmission(A, await sub(u, p), { verdict: 'CE' });
  await finalizeSubmission(A, await sub(u, p), { verdict: 'WA' });
  const r = await finalizeSubmission(A, await sub(u, p), { verdict: 'AC' });
  assert.equal(r.awarded, 110);
  assert.deepEqual((await ledger(u)).map((x) => x.reason), ['first_ac', 'second_try_bonus']);
});

test('third attempt or later: base only', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  for (const v of ['WA', 'TLE'] as const) await finalizeSubmission(A, await sub(u, p), { verdict: v });
  assert.equal((await finalizeSubmission(A, await sub(u, p), { verdict: 'AC' })).awarded, 100);
});

test('concurrent ACs for the same (user, problem) award points exactly once', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA, 2);
  const ids = await Promise.all([sub(u, p), sub(u, p), sub(u, p), sub(u, p)]);
  const res = await Promise.all(ids.map((id) => finalizeSubmission(A, id, { verdict: 'AC' })));
  assert.equal(res.filter((r) => r.awarded > 0).length, 1);
  assert.equal(await total(u), res.reduce((s, r) => s + r.awarded, 0));
  assert.equal((await ledger(u)).filter((l) => l.reason === 'first_ac').length, 1);
});

test('IE is not an attempt and gives no points', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  const s = await sub(u, p);
  await finalizeSubmission(A, s, { verdict: 'IE' });
  assert.equal((await t.admin.query(`SELECT count(*)::int n FROM user_problem_stats WHERE user_id=$1`, [u])).rows[0].n, 0);
  assert.equal((await t.admin.query(`SELECT verdict FROM submissions WHERE id=$1`, [s])).rows[0].verdict, 'IE');
  assert.equal(await total(u), 0);
});

test('contest submissions never touch practice points', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  const c = (await t.admin.query(
    `INSERT INTO contests (college_id,title,starts_at,ends_at,created_by) VALUES ($1,'c',now(),now()+interval '1 hour',$2) RETURNING id`, [A, adminA])).rows[0].id;
  const r = await finalizeSubmission(A, await sub(u, p, A, c), { verdict: 'AC' });
  assert.equal(r.awarded, 0);
  assert.equal(await total(u), 0);
});

test('RLS: tenant A cannot see or write tenant B data', async () => {
  const ua = await seedUser(t.admin, A, uniq() + '@a.edu'); const ub = await seedUser(t.admin, B, uniq() + '@b.edu');
  const pb = await newProblem(B, adminB); const sb = await sub(ub, pb, B);
  await withTenant({ collegeId: A }, async (db) => {
    assert.equal((await db.query(`SELECT 1 FROM submissions WHERE id=$1`, [sb])).rowCount, 0);
    assert.equal((await db.query(`SELECT 1 FROM users WHERE college_id=$1`, [B])).rowCount, 0);
    assert.equal((await db.query(`SELECT 1 FROM problems WHERE id=$1`, [pb])).rowCount, 0);
    assert.equal((await db.query(`UPDATE users SET points_total=999 WHERE id=$1`, [ub])).rowCount, 0);
  });
  await assert.rejects(withTenant({ collegeId: A }, (db) =>
    db.query(`INSERT INTO submissions (college_id,user_id,problem_id,language,source_code) VALUES ($1,$2,$3,'python','x')`, [B, ua, pb])));
  await withTenant({ super: true }, async (db) => {
    assert.ok(((await db.query(`SELECT 1 FROM submissions WHERE id=$1`, [sb])).rowCount ?? 0) > 0);
  });
  // forgetting withTenant entirely (no context) sees nothing
  const { getPool } = await import('../packages/db/src/index.ts');
  assert.equal((await getPool().query(`SELECT 1 FROM submissions`)).rowCount, 0);
});

test('platform-wide problems are readable by every college but not writable', async () => {
  const sup = await seedUser(t.admin, null, 'super@x.edu', 'super_admin', null);
  const p = await seedProblem(t.admin, { collegeId: null, topicId: topic1, levelId: 1, createdBy: sup, slug: uniq() });
  await withTenant({ collegeId: A }, async (db) => {
    assert.equal((await db.query(`SELECT 1 FROM problems WHERE id=$1`, [p])).rowCount, 1);
    assert.equal((await db.query(`UPDATE problems SET title='hacked' WHERE id=$1`, [p])).rowCount, 0);
  });
});

test('append-only: app role cannot edit or delete the points ledger / audit log', async () => {
  const u = await seedUser(t.admin, A, uniq() + '@a.edu'); const p = await newProblem(A, adminA);
  await finalizeSubmission(A, await sub(u, p), { verdict: 'AC' });
  await assert.rejects(withTenant({ collegeId: A }, (db) => db.query(`UPDATE points_ledger SET points=9999 WHERE user_id=$1`, [u])), /permission denied/);
  await assert.rejects(withTenant({ collegeId: A }, (db) => db.query(`DELETE FROM audit_log`)), /permission denied/);
});

test('points and level are locked after publish', async () => {
  const p = await seedProblem(t.admin, { collegeId: A, topicId: topic1, levelId: 1, createdBy: adminA, slug: uniq(), status: 'published' });
  await assert.rejects(t.admin.query(`UPDATE problems SET points=9999 WHERE id=$1`, [p]), /locked/);
  const d = await seedProblem(t.admin, { collegeId: A, topicId: topic1, levelId: 1, createdBy: adminA, slug: uniq(), status: 'draft' });
  await t.admin.query(`UPDATE problems SET points=150 WHERE id=$1`, [d]); // draft: allowed
});

test('compare: exact / tokens / float', () => {
  assert.equal(compareOutput('exact', '1 2\n', '1 2\n'), true);
  assert.equal(compareOutput('exact', '1 2 \n', '1 2\n'), false);
  assert.equal(compareOutput('tokens', ' 1   2\n\n', '1 2'), true);
  assert.equal(compareOutput('tokens', '1 3', '1 2'), false);
  assert.equal(compareOutput('float', '3.1415926', '3.14159265', 1e-6), true);
  assert.equal(compareOutput('float', '3.15', '3.14159265', 1e-6), false);
  assert.equal(compareOutput('float', 'YES 1.0', 'YES 1.0000001', 1e-6), true);
  assert.equal(compareOutput('float', '1 2', '1', 1e-6), false);
});
