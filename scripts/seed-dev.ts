/**
 * DEV ONLY: creates a demo college, a super admin, a college admin and a student.
 * Passwords are random and printed once; nothing is stored in the repo.
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { closePool, withTenant } from '../packages/db/src/index.ts';
import { hashPassword } from '../apps/api/src/lib/security.ts';

if (process.env.NODE_ENV === 'production') throw new Error('refusing to seed in production');
const pw = () => randomBytes(9).toString('base64url');
const out: Record<string, string> = {};

await withTenant({ super: true }, async (db) => {
  const c = await db.query(
    `INSERT INTO colleges (name, slug) VALUES ('Demo College','demo') ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name RETURNING id`);
  const cid = c.rows[0].id;
  const mk = async (college: number | null, email: string, name: string, role: string, level: number | null) => {
    const p = pw();
    const r = await db.query(
      `INSERT INTO users (college_id, email, password_hash, full_name, role, current_level) VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT DO NOTHING RETURNING id`, [college, email, await hashPassword(p), name, role, level]);
    out[email] = r.rowCount ? p : '(already exists, password unchanged)';
  };
  await mk(null, 'root@judgecraft.local', 'Super Admin', 'super_admin', null);
  await mk(cid, 'admin@demo.local', 'Demo Admin', 'college_admin', null);
  await mk(cid, 'student@demo.local', 'Demo Student', 'student', 1);
});
await closePool();
console.log('college slug: demo');
console.table(out);
