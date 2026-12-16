import type { Tenant } from '@jc/db';

export type AuthUser = {
  id: number;
  role: 'super_admin' | 'college_admin' | 'sub_admin' | 'student';
  collegeId: number | null;
  fullName: string;
  email: string;
  currentLevel: number | null;
};

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthUser;
    tenant?: Tenant;
    csrfToken?: string;
  }
}
