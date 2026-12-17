// Basic pages. Parts without an API yet show sample data, marked on screen.
const demo = () => h('span', { className: 'tag TLE' }, 'بيانات تجريبية');
const card = (title, ...kids) => h('div', { className: 'card' }, h('h3', {}, title), ...kids);
const table = (head, rows) => h('table', {}, h('tr', {}, head.map(t => h('th', {}, t))), rows.map(r => h('tr', {}, r.map(c => h('td', {}, c)))));
const bar = (label, value) => h('div', {}, h('div', {}, `${label}: ${value}%`), h('progress', { value, max: 100, style: 'width:100%' }));
const go = (href, text) => h('a', { href, className: 'pill on' }, text);
const chips = rows => rows.map(r => r.map((c, i) => i > 3 ? h('span', { className: 'tag ' + (c[0] === '-' ? 'WA' : 'AC') }, c) : c));
const questions = [
  ['ما ناتج جمع الأرقام من 1 لـ 4؟', ['4', '10', '15', '24'], 1],
  ['تعقيد البحث الثنائي؟', ['O(n)', 'O(log n)', 'O(n²)'], 1],
  ['الـ BFS بيستخدم أنهي هيكل؟', ['Stack', 'Queue', 'Heap'], 1]
];
let answers = [];
function quiz(i) {
  const [text, options] = questions[i];
  const move = n => frame('#quiz', quiz(n));
  return card(`كويز تحديد المستوى · سؤال ${i + 1} من ${questions.length}`, demo(),
    h('progress', { value: i + 1, max: questions.length, style: 'width:100%' }), h('h3', {}, text),
    options.map((o, n) => h('label', { className: 'opt' },
      h('input', { type: 'radio', name: 'q', checked: answers[i] === n, onchange: () => answers[i] = n }), ' ' + o)),
    i ? h('button', { onclick: () => move(i - 1) }, 'السابق') : null, ' ',
    h('button', { className: 'main', onclick: () => i + 1 < questions.length ? move(i + 1) : location.hash = '#result' }, i + 1 < questions.length ? 'التالي' : 'إنهاء'));
}
const pages = {
  '#home': async () => {
    const [{ problems }, { submissions }] = await Promise.all([api('/problems'), api('/me/submissions')]);
    const level = user.currentLevel || 1, pct = v => submissions.length ? Math.round(submissions.filter(s => s.verdict === v).length * 100 / submissions.length) : 0;
    const skills = [['Backtracking', 78], ['هياكل بيانات', 60], ['DP أساسي', 46], ['رسوم أساسية', 72], ['الرياضيات', 42], ['النصوص', 81]];
    const point = (v, i) => { const t = Math.PI / 3 * i; return `${100 + v * Math.sin(t)},${100 - v * Math.cos(t)}`; };
    const radar = h('div', { style: 'text-align:center' });
    radar.innerHTML = `<svg width="200" height="200" fill="none"><polygon stroke="#d5d8e0" points="${skills.map((s, i) => point(90, i)).join(' ')}"/><polygon stroke="#12b76a" stroke-width="2" fill="#12b76a33" points="${skills.map((s, i) => point(s[1] * .9, i)).join(' ')}"/></svg>`;
    const box = n => { const all = problems.filter(p => p.level_id == n), done = all.filter(p => p.solved).length, v = all.length ? Math.round(done * 100 / all.length) : 0;
      return h('div', { className: 'lvl' }, h('div', { className: 'row' }, h('b', {}, `المستوى ${n}`), h('span', { className: 'tag AC' }, n > level ? 'مقفول' : v + '%')), h('h3', {}, levels[n]),
        h('div', { className: 'track' }, h('i', { style: `width:${v}%` })), h('small', {}, n > level ? 'اجتز كويز المستوى' : `${done} / ${all.length} مسألة`)); };
    return [h('div', { className: 'row' }, h('div', {}, h('small', {}, `أهلاً ${user.fullName}`), h('h1', {}, `كمّل رحلتك في المستوى ${level}`)), h('div', {}, go('#problems', 'كمّل حل المسائل'), ' ', go('#quiz', 'كويز المستوى'))),
      h('div', { className: 'two' },
        h('div', {}, card('المستويات', h('div', { className: 'half' }, [1, 2, 3, 4].map(box))),
          h('div', { className: 'half' }, card('نتائج محاولاتك', ['AC', 'WA', 'TLE'].map(v => h('span', { className: 'tag ' + v }, `${v} ${pct(v)}%`))),
            card('الإشعارات', demo(), h('p', {}, 'تمت إضافة مسألة جديدة في المستوى 2'), h('p', {}, 'هاكاثون الكلية متاح، احجز مقعدك')))),
        h('div', {}, card('مهاراتك في التوبيكس', demo(), radar, skills.map(([n, v]) => h('div', { className: 'row' }, n, h('span', { className: 'tag ' + (v >= 70 ? 'AC' : v >= 50 ? 'TLE' : 'WA') }, v + '%')))),
          h('div', { className: 'card green' }, h('h3', {}, 'خريطة طريق كليتك'), h('p', {}, 'فيديوهات شرح لكل توبيك من كليتك، ميزة مدفوعة.'), h('button', {}, 'اعرف أكتر'))))];
  },
  '#quiz': () => { answers = []; return [quiz(0)]; },
  '#result': () => {
    const score = Math.round(questions.filter((q, i) => q[2] === answers[i]).length * 100 / questions.length);
    return [h('div', { className: 'half' }, card('نتيجتك', demo(), h('div', { className: 'ring', style: `background:conic-gradient(#12b76a ${score}%,#e2e8f0 0)` }, h('b', {}, score + '%')), h('p', {}, score < 50 ? 'راجع المستوى اللي قبله' : score < 100 ? 'تقدر تدخل المستوى، وركز على التوبيكس الضعيفة' : 'تقدر تنتقل للمستوى اللي بعده'), go('#home', 'الرئيسية')), card('التوبيكس اللي محتاجة مذاكرة', demo(), bar('DP أساسي (غلط)', 60), bar('رسوم أساسية (غلط)', 40), bar('Backtracking (غلط)', 20))),
      card('تقرير الذكاء الاصطناعي', h('p', {}, 'هيظهر هنا بعد ربط الـ AI.'))];
  },
  '#rank': () => [card('الترتيب داخل الكلية', demo(), table(['الرانك', 'الطالب', 'المستوى', 'النقاط'], [[1, 'طالب (1)', 3, '2,150'], [2, 'طالب (2)', 2, '1,640'], [3, 'طالب (3)', 2, '1,240']]))],
  '#contest': () => [card('هاكاثون الكلية', demo(), h('p', {}, 'المستوى 2 · 18 / 40 مقعد'),
      h('button', { className: 'main', onclick: e => { e.target.textContent = 'تم الحجز (تجريبي)'; e.target.disabled = true; } }, 'احجز مقعدي')),
    card('لوحة النتائج (متجمدة في آخر ساعة)', table(['الترتيب', 'الطالب', 'حل', 'الوقت', 'A', 'B', 'C'], chips([[1, 'طالب (1)', 3, 142, '+12', '+48', '+82'], [2, 'طالب (2)', 3, 171, '+20', '+61', '+90'], [3, 'طالب (3)', 2, 75, '+15', '+60', '-1']])))],
  '#admin': async () => {
    if (user.role === 'student') return [card('غير مسموح')];
    const { problems } = await api('/problems');
    const side = h('div', { className: 'card side' }, ['نظرة عامة', 'الطلبة', 'المسائل', 'بنك الأسئلة (Excel)', 'المسابقات', 'الإشعارات', 'الادمن والصلاحيات', 'التقارير'].map(t => h('a', { className: t === 'الطلبة' ? 'on' : '' }, t)));
    const stat = (t, v) => h('div', { className: 'card' }, t, h('div', { className: 'big' }, v));
    return [h('div', { className: 'two', style: 'grid-template-columns:1fr 3fr' }, side, h('div', {},
      h('div', { className: 'row' }, h('h2', {}, 'الطلبة'), demo(), h('input', { placeholder: 'ابحث عن طالب', style: 'width:240px' }), h('button', { className: 'main' }, 'دعوة ادمن')),
      h('div', { className: 'cols' }, stat('عدد الطلبة', 5), stat('متوسط النقاط', '1,262'), stat('مسائل حُلّت اليوم', 7)),
      card('', table(['الرانك', 'الطالب', 'المستوى', 'النقاط', 'آخر نشاط'], [[1, 'طالب (1)', 3, '2,150', 'اليوم'], [2, 'طالب (2)', 2, '1,640', 'اليوم'], [3, 'طالب (3)', 2, '1,240', 'أمس'], [4, 'طالب (4)', 1, '720', 'من 3 أيام'], [5, 'طالب (5)', 1, '560', 'من 5 أيام']])),
      card('المسائل المنشورة', table(['المسألة', 'المستوى', 'النقاط'], problems.map(p => [p.title, p.level_id, p.points])))))];
  }
};
