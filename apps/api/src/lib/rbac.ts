import type { Db } from '@jc/db';
import type { Permission } from '@jc/shared';
import type { AuthUser } from '../types.ts';

/**
 * super_admin / college_admin: everything inside their scope.
 * sub_admin: needs an admin_permissions row; level_id/topic_id NULL = whole college.
 * No levelId/topicId given => "has this permission for anything".
 */
export async function can(db: Db, user: AuthUser, perm: Permission, scope: { levelId?: number; topicId?: number } = {}) {
  if (user.role === 'super_admin' || user.role === 'college_admin') return true;
  if (user.role !== 'sub_admin') return false;
  const { levelId, topicId } = scope;
  const { rowCount } = await db.query(
    `SELECT 1 FROM admin_permissions
      WHERE user_id=$1 AND permission=$2
        AND ($3::smallint IS NULL OR level_id IS NULL OR level_id=$3)
        AND ($4::bigint   IS NULL OR topic_id IS NULL OR topic_id=$4)
      LIMIT 1`,
    [user.id, perm, levelId ?? null, topicId ?? null],
  );
  return (rowCount ?? 0) > 0;
}
