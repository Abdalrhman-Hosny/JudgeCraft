import type { FastifyInstance } from 'fastify';
import { authenticate } from '../lib/auth-hook.ts';
import { addConn } from '../lib/events.ts';

export async function eventRoutes(app: FastifyInstance) {
  app.get('/events', { preHandler: authenticate }, (req, reply) => {
    reply.hijack();
    const res = reply.raw;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive', 'X-Accel-Buffering': 'no',
    });
    res.write(': connected\n\n');
    const off = addConn({ userId: req.user!.id, collegeId: req.user!.collegeId, level: req.user!.currentLevel, res });
    req.raw.on('close', off);
  });
}
