import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { withTenant } from '@jc/db';
import { AppError, badRequest, notFound } from '../lib/errors.ts';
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

    const key = process.env.AI_API_KEY;
    if (!key) throw new AppError(503, 'ai_not_configured');
    const res = await fetch('https://abliterator.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'deepseek-v4.1-flash-abliterated',
        max_tokens: 800,
        messages: [
          { role: 'system', content: 'You translate one English word or short term into Arabic, using the problem text only to pick the right meaning. '
            + 'Reply in Arabic with the meaning and one short line explaining the term. Never translate, summarise or explain the problem, and never hint at a solution.' },
          { role: 'user', content: `<problem>\n${text}\n</problem>\nTerm: ${word}` },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    }).catch(() => null);
    if (!res?.ok) throw new AppError(502, 'ai_failed');
    const data = await res.json() as { choices?: { message?: { content?: string } }[] };
    const meaning = data.choices?.[0]?.message?.content?.trim();
    if (!meaning) throw new AppError(502, 'ai_failed');
    return { meaning: meaning.slice(0, 500) };
  });
}
