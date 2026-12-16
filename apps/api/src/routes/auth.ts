import type { FastifyInstance } from 'fastify';
import { loginSchema, registerSchema } from '@jc/shared';
import { query, withTenant } from '@jc/db';
import { config } from '../config.ts';
import { AppError, badRequest } from '../lib/errors.ts';
import { createSession, destroySession, dummyHash, hashPassword, verifyPassword } from '../lib/security.ts';
import { SESSION_COOKIE, authenticate } from '../lib/auth-hook.ts';

const cookieOpts = (expires: Date) => ({
  httpOnly: true, sameSite: 'lax' as const, secure: config.COOKIE_SECURE === 'true', path: '/', expires,
});

export async function authRoutes(app: FastifyInstance) {
  const strict = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

  app.post('/register', strict, async (req, reply) => {
    const b = registerSchema.parse(req.body);
    const { rows: c } = await query(`SELECT id FROM colleges WHERE slug=$1`, [b.collegeSlug]);
    if (!c[0]) throw badRequest('unknown_college');
    const pwHash = await hashPassword(b.password);
    try {
      const user = await withTenant({ collegeId: c[0].id }, async (db) => {
        const { rows } = await db.query(
          `INSERT INTO users (college_id, email, password_hash, full_name, role)
           VALUES ($1,$2,$3,$4,'student') RETURNING id`,
          [c[0].id, b.email, pwHash, b.fullName],
        );
        return rows[0];
      });
      const s = await createSession({ id: user.id, collegeId: c[0].id, isSuper: false }, req.ip, req.headers['user-agent']);
      reply.setCookie(SESSION_COOKIE, s.token, cookieOpts(s.expires));
      return reply.code(201).send({ csrfToken: s.csrf });
    } catch (e: any) {
      if (e.code === '23505') throw new AppError(409, 'email_taken');
      throw e;
    }
  });

  app.post('/login', strict, async (req, reply) => {
    const b = loginSchema.parse(req.body);
    let collegeId: number | null = null;
    if (b.collegeSlug) {
      const { rows } = await query(`SELECT id FROM colleges WHERE slug=$1`, [b.collegeSlug]);
      collegeId = rows[0]?.id ?? null;
    }
    const tenant = b.collegeSlug ? (collegeId ? { collegeId } : null) : ({ super: true } as const);
    const user = tenant
      ? await withTenant(tenant, async (db) => {
          const { rows } = await db.query(
            b.collegeSlug
              ? `SELECT id, password_hash, role FROM users WHERE email=$1 AND is_active`
              : `SELECT id, password_hash, role FROM users WHERE email=$1 AND college_id IS NULL AND role='super_admin' AND is_active`,
            [b.email],
          );
          return rows[0];
        })
      : undefined;
    const ok = await verifyPassword(user?.password_hash ?? (await dummyHash()), b.password);
    if (!user || !ok) throw new AppError(401, 'invalid_credentials'); // same answer for every failure
    const s = await createSession({ id: user.id, collegeId, isSuper: user.role === 'super_admin' }, req.ip, req.headers['user-agent']);
    reply.setCookie(SESSION_COOKIE, s.token, cookieOpts(s.expires));
    return { csrfToken: s.csrf };
  });

  app.post('/logout', { preHandler: authenticate }, async (req, reply) => {
    await destroySession(req.cookies[SESSION_COOKIE]!);
    reply.clearCookie(SESSION_COOKIE, { path: '/' });
    return { ok: true };
  });

  app.get('/me', { preHandler: authenticate }, async (req) => ({ user: req.user, csrfToken: req.csrfToken }));
}
