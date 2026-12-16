# JudgeCraft

منصة تعليمية للبرمجة التنافسية (Multi-tenant: كل كلية ليها منصتها). Judge Hackathon 2026.

## تشغيل سريع (على جهازك)
```bash
cp .env.example .env            # غيّر كل CHANGE_ME (الملف ده مش بيترفع على GitHub)
docker compose up -d db         # Postgres على localhost بس
npm install
npm run db:migrate              # بيعمل الجداول + RLS + role التطبيق + طابور pg-boss
npm run db:seed:dev             # كلية demo + 3 حسابات بباسوردات عشوائية بتطبع مرة واحدة
npm run dev:api                 # http://localhost:3000/api/v1/health
npm run dev:worker              # JUDGE_MODE=mock للتجربة
```
أول تجربة: login بـ `{collegeSlug:"demo", email, password}` ← الرد فيه `csrfToken` وكوكي `jc_sid`.
كل طلب غير GET لازم يبعت `x-csrf-token`.

## الاختبارات
```bash
TEST_ADMIN_URL=postgres://postgres:PASSWORD@127.0.0.1:5432/postgres npm test
npm run typecheck
```
كل ملف اختبار بيعمل قاعدة بيانات جديدة ويمسحها. بيغطي: حساب النقاط، التزامن، الـ Retry، عزل الكليات (RLS)، الصلاحيات، CSRF، الـ Rate limit، وSSE.

## الهيكل
```
apps/api      Fastify: routes/ (auth, problems, submissions, events) + lib/ (security, rbac, events)
apps/worker   pg-boss consumer: process.ts → judge.ts (واجهة الـ Judge) → finalize.ts (Transaction النقاط)
packages/db   pool + withTenant() + migrate + queue
packages/shared  enums + zod schemas + قواعد النقاط
migrations/   001 (الـ schema الأصلي) · 002 (hardening + RLS) · 003 (التوبيكس)
infra/        Caddyfile
```

## قواعد لازم الفريق كله يلتزم بيها
1. **أي استعلام على بيانات كلية يمر على `withTenant(req.tenant, db => ...)`**. من غيرها الـ RLS بيرجّع صفر صفوف (وده المقصود).
2. التطبيق بيتصل بـ role اسمه `judgecraft_app` (مش owner ومش superuser). الـ owner للـ migrations بس.
3. نقاط ومستوى المسألة بتتقفل بعد النشر (Trigger في الـ DB).
4. المسابقة Scoreboard بس: الـ AC جواها مش بيدي نقاط تدريب.
5. `JUDGE_MODE=mock` مبيشغّلش كود فعلي، والـ Worker بيرفض يشتغل بيه في production.
6. أكواد الطلبة بيانات مش تعليمات: بتتبعت للـ Sandbox بس.

## الحالة
| جاهز ومتجرّب | الجاي |
|---|---|
| حسابات + جلسات + CSRF + RBAC + دعوات (الجدول) | Judge الحقيقي (Judge0 أو Docker runner) |
| CRUD المسائل + test cases + نشر + إشعارات | الكويز + مستويات الطالب |
| Submit → طابور → Worker → Verdict → نقاط | المسابقات + Scoreboard + شهادات |
| SSE للنتايج والإشعارات | داشبورد الأدمن + AI + الواجهة (React) |
| RLS على كل الجداول | رفع الأسئلة من Excel، دعوة الأدمن بالإيميل |

## اختلافات عن الخطة (وليه)
- **`pg` مباشرة بدل Prisma**: الـ RLS محتاج `SET LOCAL` جوه Transaction واحدة، والـ Transaction بتاعة النقاط SQL مباشر. Prisma هيزوّد طبقة ويصعّب الاتنين.
- **pg-boss بيتثبّت من الـ migration** بصلاحية الـ owner، والتطبيق مش بياخد `CREATE` على الداتابيز.
