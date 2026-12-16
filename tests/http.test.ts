import './env.ts';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';
import type PgBoss from 'pg-boss';
import { createTestDb, seedCollege, seedUser, seedTopic, type TestDb } from './helpers.ts';
import { closePool, startBoss, JUDGE_QUEUE, type JudgeJob } from '../packages/db/src/index.ts';
import { hashPassword } from '../apps/api/src/lib/security.ts';
import { startListener } from '../apps/api/src/lib/events.ts';
import { MockJudge } from '../apps/worker/src/judge.ts';
import { processSubmission } from '../apps/worker/src/process.ts';

const PW = 'correct-horse-battery';
let t: TestDb, app: FastifyInstance, boss: PgBoss, stopListener: () => Promise<void>, base: string;
let topic1: number;

type Sess = { cookie: string; csrf: string };
const api = async (method: string, url: string, s?: Sess, payload?: any) => {
  const res = await app.inject({
    method: method as any, url: '/api/v1' + url, payload,
    headers: s ? { cookie: s.cookie, 'x-csrf-token': s.csrf } : {},
  });
  return { status: res.statusCode, body: res.body ? JSON.parse(res.body) : null, res };
};
const sessionFrom = (r: Awaited<ReturnType<typeof api>>): Sess => ({
  cookie: (r.res.headers['set-cookie'] as string).split(';')[0], csrf: r.body.csrfToken,
});

before(async () => {
  t = await createTestDb();
  const cu = await seedCollege(t.admin, 'cu'); await seedCollege(t.admin, 'mu');
  topic1 = await seedTopic(t.admin, 1, 'math');
  await seedUser(t.admin, cu, 'admin@cu.edu', 'college_admin', null, await hashPassword(PW));
  await seedUser(t.admin, null, 'root@platform.io', 'super_admin', null, await hashPassword(PW));

  const { buildApp } = await import('../apps/api/src/app.ts');
  boss = await startBoss();
  // in-process worker, same code path as apps/worker/src/index.ts
  const judge = new MockJudge();
  await boss.work<JudgeJob>(JUDGE_QUEUE, { batchSize: 1, pollingIntervalSeconds: 1, includeMetadata: true }, async ([job]) => {
    await processSubmission(judge, job.data, job.retryCount >= job.retryLimit);
  });
  stopListener = await startListener(t.appUrl);
  app = await buildApp(boss);
  await app.listen({ port: 0, host: '127.0.0.1' });
  base = `http://127.0.0.1:${(app.server.address() as any).port}`;
});
after(async () => {
  await stopListener?.(); await app?.close(); await boss?.stop({ graceful: false, timeout: 2000 }); await closePool(); await t?.drop();
});

async function waitVerdict(s: Sess, id: number, ms = 20_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const r = await api('GET', `/submissions/${id}`, s);
    if (!['PENDING', 'RUNNING'].includes(r.body.verdict)) return r.body;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('timed out waiting for verdict');
}

let admin: Sess, student: Sess, problemId: number;

test('register validates, rejects weak passwords and duplicates', async () => {
  assert.equal((await api('POST', '/auth/register', undefined, { collegeSlug: 'cu', email: 's@cu.edu', password: 'short', fullName: 'Sara' })).status, 400);
  assert.equal((await api('POST', '/auth/register', undefined, { collegeSlug: 'nope', email: 's@cu.edu', password: PW, fullName: 'Sara' })).status, 400);
  const ok = await api('POST', '/auth/register', undefined, { collegeSlug: 'cu', email: 's@cu.edu', password: PW, fullName: 'Sara' });
  assert.equal(ok.status, 201);
  student = sessionFrom(ok);
  assert.match(ok.res.headers['set-cookie'] as string, /HttpOnly/i);
  assert.match(ok.res.headers['set-cookie'] as string, /SameSite=Lax/i);
  assert.equal((await api('POST', '/auth/register', undefined, { collegeSlug: 'cu', email: 'S@CU.edu', password: PW, fullName: 'Sara' })).status, 409);
});

test('login: same error for wrong password and unknown user; /me works; CSRF enforced', async () => {
  const bad1 = await api('POST', '/auth/login', undefined, { collegeSlug: 'cu', email: 's@cu.edu', password: 'wrong-password-1' });
  const bad2 = await api('POST', '/auth/login', undefined, { collegeSlug: 'cu', email: 'ghost@cu.edu', password: 'wrong-password-1' });
  assert.equal(bad1.status, 401); assert.deepEqual(bad1.body, bad2.body);
  const me = await api('GET', '/auth/me', student);
  assert.equal(me.body.user.role, 'student');
  assert.equal(me.body.user.password_hash, undefined);
  // state-changing request without CSRF header
  const noCsrf = await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: { cookie: student.cookie } });
  assert.equal(noCsrf.statusCode, 403);
  assert.equal((await api('GET', '/auth/me')).status, 401);
});

test('admin creates, populates and publishes a problem; points come from the level', async () => {
  admin = sessionFrom(await api('POST', '/auth/login', undefined, { collegeSlug: 'cu', email: 'admin@cu.edu', password: PW }));
  const c = await api('POST', '/problems', admin, { title: 'Sum of two', slug: 'sum-two', topicId: topic1, statementMd: 'Add **a** and **b**', solutionNotes: 'just add', checker: 'tokens' });
  assert.equal(c.status, 201); assert.equal(c.body.points, 100); problemId = c.body.id;
  assert.equal((await api('POST', '/problems', admin, { title: 'Dup', slug: 'sum-two', topicId: topic1, statementMd: 'x' })).status, 409);
  assert.equal((await api('POST', '/problems', admin, { title: 'Custom', slug: 'cx', topicId: topic1, statementMd: 'x', checker: 'custom' })).status, 400);
  // cannot publish without tests
  assert.equal((await api('POST', `/problems/${problemId}/publish`, admin)).status, 400);
  await api('POST', `/problems/${problemId}/testcases`, admin, { input: '1 2', expectedOutput: '3', isSample: true, explanation: '1+2' });
  await api('POST', `/problems/${problemId}/testcases`, admin, { input: '100 200', expectedOutput: '300' });
  assert.equal((await api('POST', `/problems/${problemId}/publish`, admin)).status, 200);
  assert.equal((await api('POST', `/problems/${problemId}/publish`, admin)).status, 409);
});

test('students: forbidden from admin actions; see samples only; never solution notes', async () => {
  assert.equal((await api('POST', '/problems', student, { title: 'Hax', slug: 'hax', topicId: topic1, statementMd: 'x' })).status, 403);
  assert.equal((await api('POST', `/problems/${problemId}/testcases`, student, { input: 'a', expectedOutput: 'b' })).status, 403);
  assert.equal((await api('GET', '/problems?status=draft', student)).status, 403);
  const p = await api('GET', `/problems/${problemId}`, student);
  assert.equal(p.status, 200);
  assert.equal(p.body.samples.length, 1);
  assert.equal(p.body.solutionNotes, undefined); assert.equal(p.body.testCases, undefined);
  assert.ok(!JSON.stringify(p.body).includes('300'), 'hidden test output leaked');
  const adm = await api('GET', `/problems/${problemId}`, admin);
  assert.equal(adm.body.testCases.length, 2); assert.equal(adm.body.solutionNotes, 'just add');
  assert.equal((await api('PATCH', `/problems/${problemId}`, admin, { title: 'Sum of two numbers' })).status, 200);
});

test('submit -> queue -> worker -> verdict + points, and SSE delivers the result', async () => {
  // open SSE stream as the student
  const ctl = new AbortController();
  const sse = await fetch(base + '/api/v1/events', { headers: { cookie: student.cookie }, signal: ctl.signal });
  assert.equal(sse.status, 200);
  const reader = sse.body!.getReader(); let seen = '';
  const gotEvent = (async () => {
    const dec = new TextDecoder();
    while (!seen.includes('submission_done')) { const { value, done } = await reader.read(); if (done) break; seen += dec.decode(value); }
  })();

  assert.equal((await api('POST', `/problems/${problemId}/submissions`, student, { filename: 'a.txt', code: 'x' })).status, 400);
  const r = await api('POST', `/problems/${problemId}/submissions`, student, { filename: 'sol.py', code: '# verdict: AC\nprint(3)' });
  assert.equal(r.status, 202);
  const done = await waitVerdict(student, r.body.submissionId);
  assert.equal(done.verdict, 'AC');
  await Promise.race([gotEvent, new Promise((_, rej) => setTimeout(() => rej(new Error('no SSE event')), 5000))]);
  ctl.abort();
  assert.match(seen, /"verdict":"AC"/); assert.match(seen, /"points":120/);

  const pts = (await t.admin.query(`SELECT points_total FROM users WHERE email='s@cu.edu'`)).rows[0].points_total;
  assert.equal(pts, 120);
  const list = await api('GET', '/problems', student);
  assert.deepEqual([list.body.problems[0].solved, list.body.problems[0].attempts], [true, 1]);
  const notes = (await t.admin.query(`SELECT type FROM notifications WHERE user_id=(SELECT id FROM users WHERE email='s@cu.edu')`)).rows.map((x) => x.type);
  assert.ok(notes.includes('points_awarded'));
});

test('another college cannot see this college\'s problems or submissions', async () => {
  const other = sessionFrom(await api('POST', '/auth/register', undefined, { collegeSlug: 'mu', email: 'x@mu.edu', password: PW, fullName: 'Omar' }));
  assert.equal((await api('GET', `/problems/${problemId}`, other)).status, 404);
  assert.equal((await api('GET', '/problems', other)).body.problems.length, 0);
  const subs = await api('GET', '/me/submissions', student);
  assert.equal((await api('GET', `/submissions/${subs.body.submissions[0].id}`, other)).status, 404);
  assert.equal((await api('POST', `/problems/${problemId}/submissions`, other, { filename: 's.py', code: 'x' })).status, 404);
});

test('submitting for an unpublished problem fails; plain students cannot read others\' code', async () => {
  const d = await api('POST', '/problems', admin, { title: 'Draft one', slug: 'draft-one', topicId: topic1, statementMd: 'x' });
  assert.equal((await api('POST', `/problems/${d.body.id}/submissions`, student, { filename: 's.py', code: 'x' })).status, 404);
  assert.equal((await api('GET', `/problems/${d.body.id}`, student)).status, 404);
  const mate = sessionFrom(await api('POST', '/auth/register', undefined, { collegeSlug: 'cu', email: 'mate@cu.edu', password: PW, fullName: 'Mate' }));
  const subs = await api('GET', '/me/submissions', student);
  assert.equal((await api('GET', `/submissions/${subs.body.submissions[0].id}`, mate)).status, 404);
});

test('super admin logs in without a college slug; students cannot use that path', async () => {
  const sup = await api('POST', '/auth/login', undefined, { email: 'root@platform.io', password: PW });
  assert.equal(sup.status, 200);
  assert.equal((await api('POST', '/auth/login', undefined, { email: 's@cu.edu', password: PW })).status, 401);
});

test('body-less POST with a JSON content-type works; malformed JSON is a clean 400', async () => {
  const r = await app.inject({ method: 'POST', url: '/api/v1/auth/logout', headers: { cookie: student.cookie, 'x-csrf-token': student.csrf, 'content-type': 'application/json' } });
  assert.equal(r.statusCode, 200);
  const bad = await app.inject({ method: 'POST', url: '/api/v1/auth/login', headers: { 'content-type': 'application/json' }, payload: '{nope' });
  assert.equal(bad.statusCode, 400);
});

test('login is rate limited', async () => {
  let last = 0;
  for (let i = 0; i < 12; i++) last = (await api('POST', '/auth/login', undefined, { collegeSlug: 'cu', email: 'nobody@cu.edu', password: 'x' + i })).status;
  assert.equal(last, 429);
});
