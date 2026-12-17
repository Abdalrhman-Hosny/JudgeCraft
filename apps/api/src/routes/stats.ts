import type { FastifyInstance } from 'fastify';
import { withTenant } from '@jc/db';
import { forbidden } from '../lib/errors.ts';
import { authenticate } from '../lib/auth-hook.ts';
import { can } from '../lib/rbac.ts';

const RANKED = `SELECT u.id, u.full_name, u.current_level, u.points_total,
    rank() OVER (ORDER BY u.points_total DESC) AS rank,
    (SELECT count(*)::int FROM user_problem_stats s WHERE s.user_id=u.id AND s.solved) AS solved,
    (SELECT max(created_at) FROM submissions x WHERE x.user_id=u.id) AS last_active
  FROM users u WHERE u.role='student' AND u.college_id=$1 ORDER BY u.points_total DESC, u.id LIMIT 200`;

export async function statsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.get('/leaderboard', async (req) => withTenant(req.tenant!, async (db) => {
    const { rows } = await db.query(RANKED, [req.user!.collegeId]);
    // students see names and scores only, not other students' activity
    return { me: req.user!.id, students: rows.map(({ last_active, ...r }) => r) };
  }));

  app.get('/admin/students', async (req) => withTenant(req.tenant!, async (db) => {
    if (!(await can(db, req.user!, 'view_students'))) throw forbidden();
    const { rows } = await db.query(RANKED, [req.user!.collegeId]);
    return { students: rows };
  }));

  app.get('/notifications', async (req) => withTenant(req.tenant!, async (db) => {
    const { rows } = await db.query(
      `SELECT type, created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5`, [req.user!.id]);
    return { notifications: rows };
  }));
}
