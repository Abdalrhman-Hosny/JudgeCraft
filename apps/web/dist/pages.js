// Basic pages. Parts without an API yet show sample data, marked on screen.
const demo = () => h('span', { className: 'tag TLE' }, 'بيانات تجريبية');
const card = (title, ...kids) => h('div', { className: 'card' }, h('h3', {}, title), ...kids);
const table = (head, rows) => h('table', {}, h('tr', {}, head.map(t => h('th', {}, t))), rows.map(r => h('tr', {}, r.map(c => h('td', {}, c)))));
const bar = (label, value) => h('div', {}, h('div', {}, `${label}: ${value}%`), h('progress', { value, max: 100, style: 'width:100%' }));
const go = (href, text) => h('a', { href, className: 'pill on' }, text);
const chips = rows => rows.map(r => r.map((c, i) => i > 3 ? h('span', { className: 'tag ' + (c[0] === '-' ? 'WA' : 'AC') }, c) : c));
let questions = [], answers = [], result = null;
async function finish() {
  frame('#quiz', card('بنصحح إجاباتك…'));
  try {
    result = await api('/quiz/submit', { answers: questions.map((q, i) => answers[i] ?? null) });
    location.hash = '#result';
  } catch (e) { frame('#quiz', card(message(e))); }
}
function quiz(i) {
  const { text, options } = questions[i];
  const move = n => frame('#quiz', quiz(n));
  return card(`كويز تحديد المستوى · سؤال ${i + 1} من ${questions.length}`,
    h('progress', { value: i + 1, max: questions.length, style: 'width:100%' }), h('h3', {}, text),
    options.map((o, n) => h('label', { className: 'opt' },
      h('input', { type: 'radio', name: 'q', checked: answers[i] === n, onchange: () => answers[i] = n }), ' ' + o)),
    i ? h('button', { onclick: () => move(i - 1) }, 'السابق') : null, ' ',
    h('button', { className: 'main', onclick: () => i + 1 < questions.length ? move(i + 1) : finish() }, i + 1 < questions.length ? 'التالي' : 'إنهاء'));
}
const pages = {
  '#home': async () => {
    const [{ problems }, { submissions }, { notifications }] = await Promise.all([api('/problems'), api('/me/submissions'), api('/notifications')]);
    const level = user.currentLevel || 1, pct = v => submissions.length ? Math.round(submissions.filter(s => s.verdict === v).length * 100 / submissions.length) : 0;
    const box = n => { const all = problems.filter(p => p.level_id == n), done = all.filter(p => p.solved).length, v = all.length ? Math.round(done * 100 / all.length) : 0;
      return h('div', { className: 'lvl' }, h('div', { className: 'row' }, h('b', {}, `المستوى ${n}`), h('span', { className: 'tag AC' }, n > level ? 'مقفول' : v + '%')), h('h3', {}, levels[n]),
        h('div', { className: 'track' }, h('i', { style: `width:${v}%` })), h('small', {}, n > level ? 'اجتز كويز المستوى' : `${done} / ${all.length} مسألة`)); };
    return [h('div', { className: 'row' }, h('div', {}, h('small', {}, `أهلاً ${user.fullName}`), h('h1', {}, `كمّل رحلتك في المستوى ${level}`)), h('div', {}, go('#problems', 'كمّل حل المسائل'), ' ', go('#quiz', 'كويز المستوى'))),
      h('div', { className: 'two' },
        h('div', {}, card('المستويات', h('div', { className: 'half' }, [1, 2, 3, 4].map(box))),
          h('div', { className: 'half' }, card('نتائج محاولاتك', ['AC', 'WA', 'TLE'].map(v => h('span', { className: 'tag ' + v }, `${v} ${pct(v)}%`))),
            card('الإشعارات', notifications.length ? notifications.map(n => h('p', {}, ({ new_problem: 'اتضافت مسألة جديدة', points_awarded: 'كسبت نقاط جديدة' })[n.type] || 'إشعار')) : h('p', {}, 'مفيش إشعارات')))),
        h('div', {},
          h('div', { className: 'card green' }, h('h3', {}, 'خريطة طريق كليتك'), h('p', {}, 'فيديوهات شرح لكل توبيك من كليتك، ميزة مدفوعة.'), h('button', {}, 'اعرف أكتر'))))];
  },
  '#quiz': async () => { ({ questions } = await api('/quiz')); answers = []; return [quiz(0)]; },
  '#result': () => {
    if (!result) return [card('لسه معملتش الكويز', go('#quiz', 'ابدأ الكويز'))];
    const { score, weak, report } = result;
    return [h('div', { className: 'half' },
      card('نتيجتك', h('div', { className: 'ring', style: `background:conic-gradient(#12b76a ${score}%,#e2e8f0 0)` }, h('b', {}, score + '%')),
        h('p', {}, score < 50 ? 'راجع المستوى اللي قبله' : score < 100 ? 'تقدر تدخل المستوى، وركز على التوبيكس الضعيفة' : 'تقدر تنتقل للمستوى اللي بعده'), go('#home', 'الرئيسية')),
      card('التوبيكس اللي محتاجة مذاكرة', weak.length ? weak.map(w => bar(w.name + ' (غلط)', w.wrong)) : h('p', {}, 'مفيش'))),
      card('تقرير الذكاء الاصطناعي', h('p', { className: 'text' }, report || 'التقرير مش متاح دلوقتي.'))];
  },
  '#rank': async () => {
    const { me, students } = await api('/leaderboard');
    return [card('الترتيب داخل الكلية', table(['الرانك', 'الطالب', 'المستوى', 'المحلول', 'النقاط'], students.map(s => [s.rank, s.id == me ? `${s.full_name} (أنت)` : s.full_name, s.current_level || '-', s.solved, s.points_total])))];
  },
  '#contest': () => [card('هاكاثون الكلية', h('p', {}, 'المسابقات لسه بتتعمل.'))],
  '#admin': async () => {
    if (user.role === 'student') return [card('غير مسموح')];
    const { problems } = await api('/problems');
    const { students } = await api('/admin/students');
    const stat = (t, v) => h('div', { className: 'card' }, t, h('div', { className: 'big' }, v));
    const body = h('div'), search = h('input', { placeholder: 'ابحث عن طالب' });
    const draw = () => body.replaceChildren(table(['الرانك', 'الطالب', 'المستوى', 'النقاط', 'آخر نشاط'], students.filter(s => s.full_name.includes(search.value)).map(s => [s.rank, s.full_name, s.current_level || '-', s.points_total, s.last_active ? new Date(s.last_active).toLocaleDateString('ar-EG') : '-'])));
    search.oninput = draw; draw();
    return [h('div', { className: 'cols' }, stat('عدد الطلبة', students.length), stat('متوسط النقاط', students.length ? Math.round(students.reduce((t, s) => t + s.points_total, 0) / students.length) : 0), stat('المسائل المنشورة', problems.length)),
      card('الطلبة', search, body),
      card('المسائل المنشورة', table(['المسألة', 'المستوى', 'النقاط'], problems.map(p => [p.title, p.level_id, p.points])))];
  }
};
