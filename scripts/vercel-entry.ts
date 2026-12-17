// Vercel serverless entry: same Fastify app, no queue, judging happens inside the request.
import { buildApp } from '../apps/api/src/app.ts';

const ready = buildApp(null).then(async (app) => { await app.ready(); return app; });

export default async function handler(req: any, res: any) {
  (await ready).server.emit('request', req, res);
}
