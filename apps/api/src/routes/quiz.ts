import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../lib/auth-hook.ts';
import { askAi } from '../lib/ai.ts';

// Starter questions. Answers stay on the server. [topic, question, options, correct index]
const QUESTIONS: [string, string, string[], number][] = [
  ['الرياضيات', 'ما ناتج 17 % 5 ؟', ['2', '3', '5'], 0],
  ['الرياضيات', 'مجموع الأعداد من 1 إلى 100؟', ['5000', '5050', '5100'], 1],
  ['البحث', 'تعقيد البحث الثنائي؟', ['O(n)', 'O(log n)', 'O(n²)'], 1],
  ['البحث', 'البحث الثنائي يشترط أن تكون المصفوفة:', ['مرتبة', 'فيها أعداد موجبة', 'بدون تكرار'], 0],
  ['هياكل بيانات', 'الـ BFS يستخدم:', ['Stack', 'Queue', 'Heap'], 1],
  ['هياكل بيانات', 'آخر عنصر يدخل هو أول عنصر يخرج في:', ['Queue', 'Stack', 'Set'], 1],
  ['DP', 'فكرة الـ DP الأساسية:', ['تخزين نتائج المسائل الفرعية', 'تجربة كل الحلول', 'الترتيب أولاً'], 0],
  ['DP', 'عدد طرق طلوع 4 درجات (درجة أو درجتين)؟', ['4', '5', '6'], 1],
];

export async function quizRoutes(app: FastifyInstance) {
  app.addHook('preHandler', authenticate);

  app.get('/quiz', async () => ({ questions: QUESTIONS.map(([topic, text, options]) => ({ topic, text, options })) }));

  app.post('/quiz/submit', { config: { rateLimit: { max: 5, timeWindow: '1 minute' } } }, async (req) => {
    const { answers } = z.object({ answers: z.array(z.number().int().min(0).max(5).nullable()).max(QUESTIONS.length) }).parse(req.body);
    const topics: Record<string, { wrong: number; total: number }> = {};
    let right = 0;
    QUESTIONS.forEach(([topic, , , correct], i) => {
      const t = (topics[topic] ??= { wrong: 0, total: 0 });
      t.total++;
      if (answers[i] === correct) right++; else t.wrong++;
    });
    // grading and the level decision are done by code; the AI only writes advice
    const score = Math.round((right * 100) / QUESTIONS.length);
    const weak = Object.entries(topics).filter(([, t]) => t.wrong).map(([name, t]) => ({ name, wrong: Math.round((t.wrong * 100) / t.total) }));
    const report = await askAi(
      'أنت مدرب برمجة تنافسية. اكتب بالعربي البسيط تقرير من 3 جمل عن مستوى الطالب وماذا يذاكر أولاً. بدون عناوين.',
      `النتيجة ${score}%. نسبة الغلط لكل توبيك: ${weak.map((w) => `${w.name} ${w.wrong}%`).join('، ') || 'لا يوجد'}`);
    return { score, weak, report };
  });
}
