/**
 * DEV ONLY: sets a new random password for one account and prints it once.
 * Usage: npx tsx scripts/reset-password.ts admin@demo.local
 */
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { closePool, withTenant } from '../packages/db/src/index.ts';
import { hashPassword } from '../apps/api/src/lib/security.ts';

if (process.env.NODE_ENV === 'production') throw new Error('refusing to run in production');
const email = process.argv[2];
if (!email) throw new Error('usage: reset-password.ts <email>');
const password = randomBytes(9).toString('base64url');

const updated = await withTenant({ super: true }, async (db) =>
  (await db.query('UPDATE users SET password_hash=$1 WHERE email=$2', [await hashPassword(password), email])).rowCount);
await closePool();
console.log(updated ? `${email} new password: ${password}` : 'no such account');
