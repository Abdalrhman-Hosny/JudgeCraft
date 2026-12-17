import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import type PgBoss from 'pg-boss';
import { AppError } from './lib/errors.ts';
import { authRoutes } from './routes/auth.ts';
import { problemRoutes } from './routes/problems.ts';
import { submissionRoutes } from './routes/submissions.ts';
import { translateRoutes } from './routes/translate.ts';
import { quizRoutes } from './routes/quiz.ts';
import { statsRoutes } from './routes/stats.ts';
import { eventRoutes } from './routes/events.ts';
import { isProd } from './config.ts';

export async function buildApp(boss: PgBoss | null) {
  const app = Fastify({
    logger: isProd ? { redact: ['req.headers.cookie', 'req.headers.authorization'] } : false,
    trustProxy: true, // behind Caddy
    bodyLimit: 2 * 1024 * 1024,
  });
  // browsers send Content-Type: application/json even on body-less POSTs (publish, logout)
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => {
    if (!body) return done(null, undefined);
    try { done(null, JSON.parse(body as string)); } catch { done(Object.assign(new Error('invalid json'), { statusCode: 400 }), undefined); }
  });
  await app.register(helmet);
  await app.register(cookie);
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });

  app.setErrorHandler((err: any, _req, reply) => {
    if (err instanceof ZodError) return reply.code(400).send({ error: 'validation', issues: err.issues.map((i) => ({ path: i.path, message: i.message })) });
    if (err instanceof AppError) return reply.code(err.status).send({ error: err.code });
    if (err.code === '23514') return reply.code(409).send({ error: 'locked' }); // check_violation (points lock)
    if (err.statusCode && err.statusCode < 500) return reply.code(err.statusCode).send({ error: err.code ?? 'bad_request' });
    app.log.error(err);
    return reply.code(500).send({ error: 'internal' }); // never leak internals
  });

  app.get('/api/v1/health', async () => ({ ok: true }));
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(problemRoutes, { prefix: '/api/v1/problems' });
  await app.register(submissionRoutes(boss), { prefix: '/api/v1' });
  await app.register(translateRoutes, { prefix: '/api/v1' });
  await app.register(quizRoutes, { prefix: '/api/v1' });
  await app.register(statsRoutes, { prefix: '/api/v1' });
  await app.register(eventRoutes, { prefix: '/api/v1' });
  return app;
}
