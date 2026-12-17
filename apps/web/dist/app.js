const app = document.getElementById('app');
const levels = ['', 'الأساسيات', 'الخوارزميات الأساسية', 'المتوسط', 'المتقدم'];
let user = null, csrf = '', timer;
// text is always inserted as text nodes, never as HTML
function h(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.flat().filter(k => k != null));
  return e;
}
async function api(path, body, method) {
  method ||= body ? 'POST' : 'GET';
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (method !== 'GET') headers['x-csrf-token'] = csrf;
  const r = await fetch('/api/v1' + path, { method, headers, body: body && JSON.stringify(body) });
  if (!r.ok) throw Object.assign(new Error(), { status: r.status });
  return r.json();
}
const message = e => ({ 400: 'راجع البيانات', 401: 'البيانات غلط', 403: 'غير مسموح', 409: 'الحساب موجود', 429: 'محاولات كتير، استنى شوية' })[e.status] || 'حصل خطأ، جرّب تاني';
function frame(active, ...content) {
  const link = (href, name) => h('a', { href, className: 'pill' + (active === href ? ' on' : '') }, name);
  const admin = active === '#admin';
  document.body.className = admin ? 'dark' : '';
  const points = h('span', { className: 'pill' }, '… نقطة');
  api('/problems').then(r => points.textContent = r.problems.filter(p => p.solved).reduce((t, p) => t + p.points, 0) + ' نقطة').catch(() => {});
  app.replaceChildren(h('nav', { className: 'row' }, h('b', { className: 'pill' }, h('span', { className: 'logo' }, '‹›'), 'JudgeCraft'),
    h('div', {}, admin ? [link('#admin', 'لوحة الادمن'), link('#home', 'رجوع للموقع')] : [link('#home', 'الرئيسية'), link('#problems', 'المسائل'), link('#contest', 'الهاكاثون'), link('#rank', 'الترتيب'), user.role === 'student' ? null : link('#admin', 'لوحة الادمن')]),
    h('div', {}, points, h('button', { title: 'خروج', className: 'av', onclick: async () => { await api('/auth/logout', null, 'POST'); user = null; document.body.className = ''; route(); } }))), ...content);
}
function loginPage(register) {
  if (!location.pathname.startsWith('/admin/')) location.replace('/admin/login-page/'); // the team's login page is the only one in use
  return;
  const field = (placeholder, type = 'text') => h('input', { placeholder, type, required: true });
  const slug = field('كود الكلية'), email = field('الإيميل', 'email'), pass = field('الباسورد', 'password'), name = field('الاسم');
  const err = h('p', { className: 'err' });
  const form = h('form', { className: 'card', onsubmit: async ev => {
    ev.preventDefault();
    const data = { collegeSlug: slug.value.trim(), email: email.value.trim(), password: pass.value };
    try {
      if (register) await api('/auth/register', { ...data, fullName: name.value });
      csrf = (await api('/auth/login', data)).csrfToken;
      location.hash = '#problems'; start();
    } catch (e) { err.textContent = message(e); }
  } }, h('h2', {}, register ? 'حساب جديد' : 'دخول JudgeCraft'), register ? name : null, slug, email, pass,
    h('button', { className: 'main' }, register ? 'سجّل' : 'دخول'), ' ',
    h('button', { type: 'button', onclick: () => loginPage(!register) }, register ? 'عندي حساب' : 'حساب جديد'), err);
  app.replaceChildren(form);
}
async function problemsPage() {
  const { problems } = await api('/problems');
  const body = h('tbody');
  const draw = level => body.replaceChildren(...problems.filter(p => !level || p.level_id == level).map(p => h('tr', {},
    h('td', {}, h('a', { href: '#p/' + p.id }, p.title)), h('td', {}, 'المستوى ' + p.level_id), h('td', {}, p.points + ' نقطة'),
    h('td', {}, p.solved ? 'اتحلت ✅' : p.attempts ? 'جربتها' : 'لسه'))));
  const filter = h('select', { onchange: () => draw(filter.value) }, h('option', { value: '' }, 'كل المستويات'),
    [1, 2, 3, 4].map(n => h('option', { value: n }, `المستوى ${n}: ${levels[n]}`)));
  draw();
  frame('#problems', h('div', { className: 'card' }, h('h2', {}, 'المسائل'), filter,
    h('table', {}, body), problems.length ? null : h('p', {}, 'لسه مفيش مسائل منشورة.')));
}
async function problemPage(id) {
  const p = await api('/problems/' + id);
  const rows = h('tbody'), err = h('p', { className: 'err' }), file = h('input', { type: 'file', accept: '.cpp,.cc,.c,.py,.java' });
  const load = async () => {
    const { submissions } = await api('/me/submissions?problemId=' + id);
    rows.replaceChildren(...submissions.map((s, i) => h('tr', {}, h('td', {}, submissions.length - i),
      h('td', {}, h('span', { className: 'tag ' + s.verdict }, s.verdict)),
      h('td', {}, s.time_ms == null ? '-' : s.time_ms + ' ms'), h('td', {}, s.memory_kb == null ? '-' : Math.ceil(s.memory_kb / 1024) + ' MB'))));
    clearTimeout(timer);
    if (location.hash === '#p/' + id && submissions.some(s => ['PENDING', 'RUNNING'].includes(s.verdict))) timer = setTimeout(load, 2000);
  };
  const send = h('button', { className: 'main', onclick: async () => {
    const f = file.files[0];
    if (!f || f.size > 65536) { err.textContent = 'اختار ملف أصغر من 64 كيلو'; return; }
    send.disabled = true; err.textContent = '';
    try { await api(`/problems/${id}/submissions`, { filename: f.name, code: await f.text() }); await load(); }
    catch (e) { err.textContent = message(e); }
    send.disabled = false;
  } }, 'إرسال');
  const word = h('input', { placeholder: 'كلمة إنجليزي من المسألة', maxLength: 40, dir: 'ltr' }), meaning = h('p', { className: 'text' });
  const translate = h('button', { onclick: async () => {
    translate.disabled = true; meaning.textContent = '...';
    try { meaning.textContent = (await api(`/problems/${id}/translate`, { word: word.value.trim() })).meaning; }
    catch (e) { meaning.textContent = ({ 400: 'اكتب من كلمة لـ 3 كلمات إنجليزي', 422: 'الكلمة دي مش موجودة في المسألة', 503: 'الترجمة لسه متفعلتش' })[e.status] || message(e); }
    translate.disabled = false;
  } }, 'ترجم الكلمة');
  const part = (title, text) => text ? [h('h4', {}, title), h('p', { className: 'text' }, text)] : [];
  frame('#problems', h('div', { className: 'cols' },
    h('div', { className: 'card' }, h('h2', {}, p.title),
      h('span', { className: 'tag' }, 'المستوى ' + p.levelId), h('span', { className: 'tag AC' }, p.points + ' نقطة'),
      h('span', { className: 'tag' }, `${p.timeLimitMs / 1000} ثانية · ${p.memoryLimitMb} ميجا`),
      h('p', { className: 'text' }, p.statementMd), part('المدخلات', p.inputMd), part('المخرجات', p.outputMd),
      (p.samples || []).map(s => h('pre', {}, `Input:\n${s.input}\nOutput:\n${s.output}`))),
    h('div', {}, h('div', { className: 'card' }, h('h3', {}, 'ترجمة كلمة'), word, translate, meaning), h('div', { className: 'card' }, h('h3', {}, 'ارفع ملف الحل'), h('div', { className: 'row' }, file, h('span', { className: 'tag blue' }, 'اللغة من الامتداد'), send), err),
      h('div', { className: 'card' }, h('table', {}, h('thead', {}, h('tr', {}, ['#', 'النتيجة', 'الوقت', 'الذاكرة'].map(t => h('th', {}, t)))), rows)), h('div', { className: 'card hint' }, h('h3', {}, 'جربت 3 محاولات، محتاج تلميح؟'), h('p', {}, 'التلميحات لسه بتتعمل.'), h('button', { disabled: true }, 'اطلب تلميح')))));
  await load();
}
async function route() {
  clearTimeout(timer);
  if (!user) return loginPage(false);
  const page = location.hash || '#problems';
  try {
    if (page.startsWith('#p/')) await problemPage(Number(page.slice(3)));
    else if (page === '#problems') await problemsPage();
    else { const name = pages[page] ? page : '#home'; frame(name, ...await pages[name]()); }
  } catch (e) { if (e.status === 401) { user = null; loginPage(false); } else frame(page, h('p', { className: 'card err' }, message(e))); }
}
async function start() {
  try { const me = await api('/auth/me'); user = me.user; csrf = me.csrfToken; } catch { user = null; }
  route();
}
window.addEventListener('hashchange', route);
start();
