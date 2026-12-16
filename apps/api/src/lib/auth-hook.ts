import type { FastifyRequest } from 'fastify';
import { withTenant } from '@jc/db';
import { loadSession, safeEqual } from './security.ts';
import { forbidden, unauthorized } from './errors.ts';
import type { AuthUser } from '../types.ts';

export const SESSION_COOKIE = 'jc_sid';
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Session cookie -> req.user + req.tenant. CSRF header required on state-changing requests. */
export async function authenticate(req: FastifyRequest) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) throw unauthorized();
  const s = await loadSession(token);
  if (!s) throw unauthorized();

  if (!SAFE.has(req.method)) {
    const sent = req.headers['x-csrf-token'];
    if (typeof sent !== 'string' || !safeEqual(sent, s.csrf_token)) throw forbidden();
  }

  const tenant = s.is_super ? ({ super: true } as const) : { collegeId: s.college_id! };
  const user = await withTenant(tenant, async (db) => {
    const { rows } = await db.query(
      `SELECT id, role, college_id, full_name, email, current_level FROM users WHERE id=$1 AND is_active`,
      [s.user_id],
    );
    return rows[0];
  });
  if (!user) throw unauthorized();

  req.tenant = tenant;
  req.csrfToken = s.csrf_token;
  req.user = {
    id: user.id, role: user.role, collegeId: user.college_id, fullName: user.full_name,
    email: user.email, currentLevel: user.current_level,
  } satisfies AuthUser;
}

export const requireAdmin = async (req: FastifyRequest) => {
  if (!req.user || req.user.role === 'student') throw forbidden();
};
