import { z } from 'zod';

export const PERMISSIONS = [
  'manage_problems',
  'manage_contests',
  'view_students',
  'manage_admins',
  'manage_quiz',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const FINAL_VERDICTS = ['AC', 'WA', 'TLE', 'MLE', 'RE', 'CE', 'IE'] as const;
export type FinalVerdict = (typeof FINAL_VERDICTS)[number];

export const POINTS_BY_LEVEL: Record<number, number> = { 1: 100, 2: 200, 3: 300, 4: 400 };

/** +20% for first attempt, +10% for second. CE is never counted as an attempt. */
export function bonusFor(base: number, attemptNo: number): { points: number; reason: string } | null {
  if (attemptNo === 1) return { points: Math.round(base * 0.2), reason: 'first_try_bonus' };
  if (attemptNo === 2) return { points: Math.round(base * 0.1), reason: 'second_try_bonus' };
  return null;
}

const LANG_BY_EXT: Record<string, string> = {
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', c: 'c', py: 'python', java: 'java', js: 'javascript', rs: 'rust', go: 'go',
};
export function languageFromFilename(name: string): string | null {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  return m ? (LANG_BY_EXT[m[1].toLowerCase()] ?? null) : null;
}

// ---------- request schemas ----------
const password = z.string().min(10, 'password must be at least 10 characters').max(128);

export const registerSchema = z.object({
  collegeSlug: z.string().min(1).max(64),
  email: z.string().email().max(254),
  password,
  fullName: z.string().min(2).max(120),
});

export const loginSchema = z.object({
  collegeSlug: z.string().min(1).max(64).optional(), // omitted => super admin login
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
});

export const problemCreateSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(80),
  topicId: z.number().int().positive(),
  statementMd: z.string().min(1).max(50_000),
  inputMd: z.string().max(20_000).optional(),
  outputMd: z.string().max(20_000).optional(),
  timeLimitMs: z.number().int().min(100).max(10_000).default(1000),
  memoryLimitMb: z.number().int().min(16).max(512).default(256),
  checker: z.enum(['exact', 'tokens', 'float']).default('tokens'), // 'custom' arrives later
  floatEpsilon: z.number().positive().max(1).optional(),
  solutionNotes: z.string().max(20_000).optional(),
  externalUrl: z.string().url().max(500).optional(),
});
export const problemUpdateSchema = problemCreateSchema.omit({ slug: true, topicId: true }).partial();

export const testCaseSchema = z.object({
  input: z.string().max(1_000_000),
  expectedOutput: z.string().max(1_000_000),
  isSample: z.boolean().default(false),
  explanation: z.string().max(5_000).optional(),
});

export const submitSchema = z.object({
  filename: z.string().min(1).max(100),
  code: z.string().min(1).max(64 * 1024),
  contestId: z.number().int().positive().optional(),
});
