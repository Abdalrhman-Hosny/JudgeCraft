import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { query } from '@jc/db';
import { config } from '../config.ts';

export const hashPassword = (pw: string) => hash(pw); // argon2id defaults
export const verifyPassword = (h: string, pw: string) => verify(h, pw).catch(() => false);

// verified against a dummy hash when the user doesn't exist, so timing doesn't reveal accounts
let dummy: Promise<string> | undefined;
export const dummyHash = () => (dummy ??= hash('not-a-real-password-for-timing'));

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(u: { id: number; collegeId: number | null; isSuper: boolean }, ip: string, ua?: string) {
  const token = randomBytes(32).toString('base64url');
  const csrf = randomBytes(24).toString('base64url');
  const expires = new Date(Date.now() + config.SESSION_DAYS * 86400_000);
  await query(
    `INSERT INTO sessions (token_hash, csrf_token, user_id, college_id, is_super, ip, user_agent, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [sha256(token), csrf, u.id, u.collegeId, u.isSuper, ip, ua?.slice(0, 300) ?? null, expires],
  );
  return { token, csrf, expires };
}

export async function loadSession(token: string) {
  const { rows } = await query(
    `SELECT id, csrf_token, user_id, college_id, is_super FROM sessions WHERE token_hash=$1 AND expires_at > now()`,
    [sha256(token)],
  );
  return rows[0] as { id: number; csrf_token: string; user_id: number; college_id: number | null; is_super: boolean } | undefined;
}

export const destroySession = (token: string) => query(`DELETE FROM sessions WHERE token_hash=$1`, [sha256(token)]);

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
