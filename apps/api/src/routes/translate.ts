import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { withTenant } from '@jc/db';
import { AppError, badRequest, notFound } from '../lib/errors.ts';
import { askAi } from '../lib/ai.ts';
import { authenticate } from '../lib/auth-hook.ts';

// 1 to 3 English words only: not a sentence, not a question to the model
const body = z.object({ word: z.string().trim().max(40).regex(/^[A-Za-z][A-Za-z'-]*( [A-Za-z][A-Za-z'-]*){0,2}$/) });

export async function translateRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.post('/problems/:id/translate', { config: { rateLimit: { max: 15, timeWindow: '1 minute' } } }, async (req) => {
    const id = Number((req.params as { id: string }).id);
    if (!Number.isInteger(id) || id <= 0) throw badRequest('invalid_id');
    const { word } = body.parse(req.body);

    const p = await withTenant(req.tenant!, async (db) => (await db.query(
      `SELECT title, statement_md, input_md, output_md FROM problems WHERE id=$1 AND status='published'`, [id])).rows[0]);
    if (!p) throw notFound();
    const text = [p.title, p.statement_md, p.input_md, p.output_md].join('\n');
    // only words that really appear in this problem (the input is letters only, so safe inside a RegExp)
    if (!new RegExp(`\\b${word}\\b`, 'i').test(text)) throw new AppError(422, 'word_not_in_problem');

    if (!process.env.AI_API_KEY) throw new AppError(503, 'ai_not_configured');
    const meaning = await askAi(
      'Translate the term into Arabic as it is used in the problem. Reply with the Arabic translation ONLY: a few words, no explanation, no punctuation, no extra lines.',
      `<problem>\n${text}\n</problem>\nTerm: ${word}`);
    if (!meaning) throw new AppError(502, 'ai_failed');
    return { meaning: meaning.split('\n')[0].slice(0, 60) };
  });
}
