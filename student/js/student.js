const studentI18n = {
  ar: {
    langText: 'EN',
    student_badge: 'بوابة الطالب',
    grp_learning: 'التعلّم',
    grp_quick: 'روابط سريعة',
    nav_home: 'الرئيسية',
    nav_problems: 'المسائل',
    nav_hackathon: 'الهاكاثون',
    nav_leaderboard: 'الترتيب',
    nav_notifications: 'الإشعارات',
    nav_account: 'إعدادات الحساب',
    nav_admin: 'لوحة الأدمن',
    logout_label: 'تسجيل خروج',
    welcome_sub: 'أهلاً بك في JudgeCraft'
  },
  en: {
    langText: 'AR',
    student_badge: 'Student Portal',
    grp_learning: 'Learning',
    grp_quick: 'Quick Links',
    nav_home: 'Home',
    nav_problems: 'Problems',
    nav_hackathon: 'Hackathon',
    nav_leaderboard: 'Leaderboard',
    nav_notifications: 'Notifications',
    nav_account: 'Account Settings',
    nav_admin: 'Admin Panel',
    logout_label: 'Log Out',
    welcome_sub: 'Welcome to JudgeCraft'
  }
};

const moonSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const sunSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

let currentLang = localStorage.getItem('judge_lang') || 'en';
let currentDark = localStorage.getItem('judge_theme') === 'dark';
let currentPage = localStorage.getItem('judge_student_page') || 'dashboard';

let state = {
  level: Number(localStorage.getItem('judge_student_level')) || 1,
  topicId: localStorage.getItem('judge_student_topic_id') || 'top-3',
  problemId: localStorage.getItem('judge_student_problem_id') || 'prob-1',
  contestId: 'cnt-1',
  contestMode: false,
  prevPage: 'dashboard',
  unreadCount: 0,
  hasActiveContest: false,
  quizLevel: 2,
  quizType: 'placement',
  quizFromResume: false,
  quizQuestions: [],
  quizIndex: 0,
  quizAnswers: {},
  quizResult: null,
  notifSource: 'all',
  lbScope: 'level',
  hintStep: 0,
  lastHint: ''
};

function setStateTopicId(tid) {
  state.topicId = tid;
  try { localStorage.setItem('judge_student_topic_id', String(tid || '')); } catch (_) {}
}

function setStateProblemId(pid) {
  state.problemId = pid;
  try { localStorage.setItem('judge_student_problem_id', String(pid || '')); } catch (_) {}
}

const container = document.getElementById('studentPageContainer');
const themeToggle = document.getElementById('themeToggle');
const langBtn = document.getElementById('langBtn');
const langText = document.getElementById('langText');
const navItems = document.querySelectorAll('.nav-item[data-page]');

function formatContestLevel(lv, ar) {
  const s = String(lv || '').trim();
  if (ar) return s || 'كل المستويات';
  if (!s || s === 'كل المستويات') return 'All Levels';
  const m = s.match(/(\d+)/);
  if (m) return `Level ${m[1]}`;
  return s;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getVerdictExplanation(verdict, ar) {
  const map = {
    CE: ar
      ? 'معنى الخطأ (CE - Compile Error): فشل المترجم (Compiler) في ترجمة الكود.'
      : 'Compile Error (CE): The compiler failed to compile your code.',
    WA: ar
      ? 'معنى الخطأ (WA - Wrong Answer): الكود اشتغل، لكن الناتج اللي طبعه مختلف عن الناتج الصحيح المطلوب في الاختبار.'
      : 'Wrong Answer (WA): Your program ran, but its output did not match the expected output.',
    TLE: ar
      ? 'معنى الخطأ (TLE - Time Limit Exceeded): الكود استغرق وقتاً أطول من الحد المسموح به للمسألة.'
      : 'Time Limit Exceeded (TLE): Your program exceeded the allowed time limit.',
    MLE: ar
      ? 'معنى الخطأ (MLE - Memory Limit Exceeded): الكود استهلك ذاكرة أكبر من الحد الأقصى المسموح للمسألة.'
      : 'Memory Limit Exceeded (MLE): Your program exceeded the allowed memory limit.',
    RE: ar
      ? 'معنى الخطأ (RE - Runtime Error): البرنامج انهار وتوقف بشكل غير متوقع أثناء التشغيل.'
      : 'Runtime Error (RE): Your program crashed unexpectedly during execution.'
  };
  return map[verdict] || '';
}

function detectLanguageFromCode(code) {
  const s = String(code || '').trim();
  if (!s) return '';
  if (/\bpublic\s+class\b|System\.out\.print|public\s+static\s+void\s+main/.test(s)) return 'Java';
  if (/#include\s*<\s*(iostream|bits\/stdc\+\+\.h|vector|string|algorithm|map|set|queue|stack|cmath|cstring|iomanip|numeric|unordered_map|unordered_set|utility|tuple|array)\s*>|using\s+namespace\s+std\b|\bstd::|\bcin\s*>>|\bcout\s*<</.test(s)) return 'C++';
  if (/(^|\n)\s*(def\s+\w+\s*\(|from\s+\w+\s+import\b|import\s+(sys|math|collections|itertools|heapq|bisect)\b|print\s*\(|input\s*\()/m.test(s) && !/#include/.test(s) && !/;/.test(s)) return 'Python';
  if (/#include\s*<\s*stdio\.h\s*>/.test(s) && !/#include\s*<\s*(iostream|bits\/stdc\+\+\.h|vector|string)\s*>|using\s+namespace\s+std/.test(s)) return 'C';
  return '';
}

function validateStudentCodeInput(code, filename, selectedLang, ar) {
  const trimmed = String(code || '').trim();
  if (!trimmed && !filename) {
    return ar ? 'يرجى كتابة كود الحل أو إرفاق ملف قبل الإرسال.' : 'Please write your solution code or attach a file before submitting.';
  }
  if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(String(code || ''))) {
    return ar ? 'غير مسموح بكتابة أي حروف عربية داخل كود الحل أو الملف المرفوع.' : 'Arabic characters are not allowed inside solution code or uploaded files.';
  }
  if (filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const extMap = { c: 'C', cpp: 'C++', cc: 'C++', cxx: 'C++', py: 'Python', java: 'Java' };
    if (extMap[ext] && extMap[ext] !== selectedLang) {
      return ar
        ? `خطأ: امتداد الملف (.${ext}) خاص بلغة ${extMap[ext]}، برجاء اختيار كومبايلر ${extMap[ext]}.`
        : `Error: File extension (.${ext}) is for ${extMap[ext]}, please select the ${extMap[ext]} compiler.`;
    }
  }
  const detectedCodeLang = detectLanguageFromCode(trimmed);
  if (detectedCodeLang && selectedLang && detectedCodeLang !== selectedLang) {
    return ar
      ? `الكود المكتوب بلغة ${detectedCodeLang}، برجاء اختيار كومبايلر ${detectedCodeLang}.`
      : `The code is written in ${detectedCodeLang}, please select the ${detectedCodeLang} compiler.`;
  }
  return '';
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  if (res.status === 401) {
    window.location.href = '/login-page/index.html';
    throw new Error('Session expired');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function buildContestScoreboardPanelHtml(sb, probs, isContestEnded, ar) {
  const sbProbs = (sb && sb.problems && sb.problems.length) ? sb.problems : (probs || []);
  const rows = (sb && sb.rows) || [];
  const isFrozen = !!(sb && sb.frozen) && !isContestEnded;
  const emptyText = isContestEnded
    ? (ar ? 'لا توجد مشاركات في هذه المسابقة.' : 'No participants recorded in this contest.')
    : (ar ? 'ستظهر النتائج المباشرة مع تسليمات المسابقة.' : 'Live standings will appear as submissions arrive.');
  return `
    <div class="panel" style="margin-bottom:0; overflow-x:auto;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
        <h3 class="settings-card-title" style="margin:0;">${isContestEnded ? (ar ? 'لوحة النتائج النهائية' : 'Final Scoreboard') : isFrozen ? (ar ? 'لوحة النتائج (مجمدة)' : 'Scoreboard (Frozen)') : (ar ? 'لوحة النتائج المباشرة' : 'Live Scoreboard')}</h3>
        <span class="${isContestEnded ? 'pill-neutral' : isFrozen ? 'pill-warn' : 'pill-ok'}">${isContestEnded ? (ar ? 'المسابقة انتهت' : 'Contest Ended') : isFrozen ? (ar ? 'فترة التجميد (Blind Mode)' : 'Frozen (Blind Mode)') : (ar ? 'تحديث لحظي' : 'Live Auto-Update')}</span>
      </div>
      <table class="data-table">
        <thead>
          <tr>
            <th>#</th>
            <th>${ar ? 'الطالب' : 'Student'}</th>
            <th>${ar ? 'حل' : 'Solved'}</th>
            <th>${ar ? 'الوقت' : 'Time'}</th>
            ${sbProbs.map(sp => `<th style="text-align:center;">${escapeHtml(sp.code)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.length ? rows.map(r => `
            <tr>
              <td><strong>${r.rank}</strong></td>
              <td><strong>${escapeHtml(r.name)}</strong></td>
              <td><strong>${r.solved}</strong></td>
              <td>${r.penalty}</td>
              ${sbProbs.map(sp => {
                const c = r.cells && r.cells[sp.code];
                if (!c || c.status === 'new') return '<td style="text-align:center; color:var(--text-muted);">—</td>';
                if (c.status === 'solved') {
                  const cls = c.isFirstSolve ? 'sb-cell-first' : 'sb-cell-ac';
                  const star = c.isFirstSolve ? '★ ' : '';
                  const triesTxt = c.wrongBeforeAc > 0 ? ` (${c.wrongBeforeAc + 1})` : '';
                  return `<td style="text-align:center;"><span class="${cls}" title="${c.isFirstSolve ? 'First Solve' : 'Accepted'}">${star}+${c.solveMinutes}${triesTxt}</span></td>`;
                }
                return `<td style="text-align:center;"><span class="sb-cell-wa">-${c.attempts}</span></td>`;
              }).join('')}
            </tr>
          `).join('') : `<tr><td colspan="${4 + sbProbs.length}" style="text-align:center; color:var(--text-muted);">${emptyText}</td></tr>`}
        </tbody>
      </table>
    </div>
  `;
}

function getSeenContestIds() {
  try {
    const raw = localStorage.getItem(`jc_seen_contests_${state.userId || 'anon'}`);
    return new Set(JSON.parse(raw || '[]'));
  } catch (_) {
    return new Set();
  }
}

function markContestsSeen(ids) {
  try {
    const set = getSeenContestIds();
    (ids || []).forEach(id => { if (id) set.add(String(id)); });
    localStorage.setItem(`jc_seen_contests_${state.userId || 'anon'}`, JSON.stringify(Array.from(set)));
  } catch (_) {}
}

function updateContestNavDot() {
  const navLink = document.querySelector('.sidebar-nav .nav-item[data-page="contests"]');
  if (!navLink) return;
  let dot = navLink.querySelector('.contest-live-dot');
  if (state.hasActiveContest) {
    if (!dot) {
      dot = document.createElement('span');
      dot.className = 'contest-live-dot';
      dot.style.cssText = 'width:8px;height:8px;border-radius:50%;background:#ef4444;display:inline-block;margin-inline-start:auto;flex-shrink:0;';
      navLink.appendChild(dot);
    }
    dot.style.display = 'inline-block';
  } else if (dot) {
    dot.style.display = 'none';
  }
}

function applyTheme() {
  document.body.classList.toggle('dark-mode', currentDark);
  if (themeToggle) themeToggle.innerHTML = currentDark ? sunSVG : moonSVG;
  localStorage.setItem('judge_theme', currentDark ? 'dark' : 'light');
}

let renderSeq = 0;

function applyLanguage(opts = {}) {
  const dict = studentI18n[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  if (langText) langText.textContent = dict.langText;
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  localStorage.setItem('judge_lang', currentLang);
  if (!opts.skipRender) renderStudentPage(currentPage);
}

function navigate(pageKey, opts = {}) {
  const pushHist = opts.pushHistory !== false;
  if (pageKey === 'quiz' && currentPage !== 'quiz') {
    state.prevPage = currentPage || 'dashboard';
    state.quizIntroAck = false;
  }
  const histState = { page: pageKey, topicId: state.topicId || null, level: state.level || 1, problemId: state.problemId || null };
  const sameTopicStay = pageKey === 'topic-detail' && opts.forcePush;
  if (pushHist && (currentPage !== pageKey || sameTopicStay)) {
    try { history.pushState(histState, '', `#${pageKey}`); } catch (_) {}
  } else if (!window.location.hash) {
    try { history.replaceState(histState, '', `#${pageKey}`); } catch (_) {}
  }
  currentPage = pageKey;
  localStorage.setItem('judge_student_page', pageKey);
  const navHighlight = {
    'level-map': 'level-map',
    'topic-detail': 'level-map',
    'problem-solve': 'level-map',
    'quiz': 'dashboard',
    'quiz-result': 'dashboard',
    'contest-live': 'contests',
    'contest-past': 'contests'
  }[pageKey] || pageKey;

  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.page === navHighlight);
  });
  renderStudentPage(pageKey);
  if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function updateUserHeader(user, notifCount) {
  if (!user) return;
  state.userId = user.id;
  const ar = currentLang === 'ar';
  const name = ar ? user.name : (user.nameEn || user.name);
  const ptsText = ar ? `${Number(user.points || 0).toLocaleString()} نقطة` : `${Number(user.points || 0).toLocaleString()} pts`;
  const sideName = document.getElementById('stuSidebarName');
  const sidePts = document.getElementById('stuSidebarPoints');
  const topName = document.getElementById('stuTopbarName');
  const ptsPill = document.getElementById('stuPointsPill');
  const avatar = document.getElementById('stuAvatarInitial');
  const badge = document.getElementById('stuNotifBadge');

  if (sideName) sideName.textContent = name;
  if (sidePts) sidePts.textContent = `${ptsText} • ${ar ? `المستوى ${user.level}` : `Level ${user.level}`}`;
  if (topName) topName.textContent = name;
  if (ptsPill) ptsPill.textContent = ptsText;
  if (avatar) avatar.textContent = name.slice(0, 1);
  if (badge && notifCount !== undefined) {
    state.unreadCount = Number(notifCount) || 0;
    badge.textContent = String(notifCount);
    badge.style.display = Number(notifCount) > 0 ? 'inline-block' : 'none';
    if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
  }
}

let tgPollTimer = null;

async function syncStudentHeader() {
  try {
    const dash = await apiFetch('/api/v1/student/dashboard');
    updateUserHeader(dash.user, dash.unreadCount);
    if (dash.user && dash.user.role === 'student' && !dash.user.telegramLinked) {
      renderTelegramGate(dash.user);
    }
  } catch (_) {}
}

async function renderTelegramGate(userObj) {
  const ar = currentLang === 'ar';
  document.body.classList.add('telegram-gate-active');
  if (tgPollTimer) { clearInterval(tgPollTimer); tgPollTimer = null; }
  if (!container) return;

  let tgStatus = { configured: false, linked: false, linkCode: '', deepLink: '', botUsername: '' };
  try {
    tgStatus = await apiFetch('/api/v1/student/telegram/status');
  } catch (_) {}

  if (tgStatus.linked) {
    document.body.classList.remove('telegram-gate-active');
    if (tgPollTimer) { clearInterval(tgPollTimer); tgPollTimer = null; }
    const placementMatch = (window.location.hash || '').replace(/^#/, '').match(/^placement-quiz-(\d+)$/);
    if (placementMatch) {
      state.quizLevel = Math.max(2, Math.min(4, Number(placementMatch[1])));
      state.quizType = 'placement';
      state.quizQuestions = [];
      navigate('quiz', { pushHistory: false });
    } else {
      navigate(currentPage === 'telegram-link' ? 'dashboard' : currentPage, { pushHistory: false });
    }
    return;
  }

  const tgLogoSvg = '<svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>';
  const startCmd = tgStatus.linkCode ? `/start ${tgStatus.linkCode}` : '';
  container.innerHTML = `
    <div class="panel" style="max-width:560px; margin:24px auto; text-align:center; padding:32px 24px; border-top:4px solid #229ED9;">
      <div style="width:72px; height:72px; margin:0 auto 14px; border-radius:50%; background:linear-gradient(135deg,#2AABEE 0%,#229ED9 100%); color:#fff; display:flex; align-items:center; justify-content:center; box-shadow:0 10px 24px rgba(34,158,217,0.28);">
        ${tgLogoSvg}
      </div>
      <span class="section-chip" style="margin-bottom:8px; background:rgba(34,158,217,0.12); color:#0284c7;">${ar ? 'ربط تيليجرام الإلزامي' : 'Required Telegram Link'}</span>
      <h1 class="page-title" style="margin-bottom:8px;">${ar ? 'اربط حسابك ببوت تيليجرام' : 'Link Your Telegram Account'}</h1>
      <p class="page-subtitle" style="line-height:1.75; margin-bottom:20px;">
        ${ar
          ? 'قبل الدخول إلى المنصة أو استخدام أي ميزة، اربط حسابك ببوت تيليجرام الرسمي لاستلام الإشعارات والتنبيهات الفورية.'
          : 'Before accessing the platform, link your account with our official Telegram bot to receive instant notifications.'}
      </p>

      ${tgStatus.configured ? `
        <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:14px; padding:18px; text-align:start; margin-bottom:18px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
            <strong style="font-size:0.95rem;">${ar ? '1. افتح البوت واضغط Start:' : '1. Open the bot & press Start:'}</strong>
            <span class="pill-neutral" style="direction:ltr;">@${escapeHtml(tgStatus.botUsername)}</span>
          </div>
          <a href="${escapeHtml(tgStatus.deepLink)}" target="_blank" rel="noopener" class="btn-primary" style="width:100%; justify-content:center; display:inline-flex; align-items:center; gap:10px; text-decoration:none; margin-bottom:14px; background:linear-gradient(135deg,#2AABEE 0%,#229ED9 100%); border-color:#229ED9; padding:11px 16px;">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>
            <span>${ar ? `فتح في تيليجرام (@${escapeHtml(tgStatus.botUsername)})` : `Open in Telegram (@${escapeHtml(tgStatus.botUsername)})`}</span>
          </a>
          <p style="margin:6px 0 8px; font-weight:700; font-size:0.9rem;">${ar ? '2. أو انسخ الكود وأرسله في محادثة البوت:' : '2. Or copy & send this command to the bot:'}</p>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <code style="flex:1; padding:9px 12px; border-radius:10px; background:var(--surface); border:1px solid var(--border); font-weight:700; direction:ltr; text-align:center;">${escapeHtml(startCmd)}</code>
            <button type="button" class="btn-outline" id="copyTgCmdBtn">${ar ? 'نسخ الأمر' : 'Copy'}</button>
          </div>
        </div>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
          <button type="button" class="btn-primary" id="verifyTgLinkBtn">${ar ? 'تحقق من الربط الآن ✓' : 'Verify Link Now ✓'}</button>
          <button type="button" class="btn-outline" id="tgGateLogoutBtn" style="color:var(--danger-text); border-color:var(--danger-text);">${ar ? 'تسجيل خروج' : 'Log Out'}</button>
        </div>
        <p id="tgLinkStatusMsg" class="field-hint" style="margin:0;">${ar ? 'في انتظار الضغط على Start في تيليجرام (يتم التحقق تلقائياً)...' : 'Waiting for you to press Start in Telegram (auto-checking)...'}</p>
      ` : `
        <div style="background:#fef3c7; color:#92400e; border:1px solid #f59e0b; border-radius:12px; padding:14px; margin-bottom:16px; font-weight:600;">
          ${ar
            ? 'بوت تيليجرام غير مفعّل حالياً على السيرفر. يرجى التواصل مع الأدمن لإضافة TELEGRAM_BOT_TOKEN و TELEGRAM_BOT_USERNAME.'
            : 'Telegram Bot is not configured on the server yet. Please ask the admin to configure TELEGRAM_BOT_TOKEN and TELEGRAM_BOT_USERNAME.'}
        </div>
        <button type="button" class="btn-outline" id="tgGateLogoutBtn" style="color:var(--danger-text); border-color:var(--danger-text);">${ar ? 'تسجيل خروج' : 'Log Out'}</button>
      `}
    </div>
  `;

  document.getElementById('copyTgCmdBtn')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(startCmd);
    const msg = document.getElementById('tgLinkStatusMsg');
    if (msg) msg.textContent = ar ? 'تم نسخ الأمر! أرسله في محادثة البوت.' : 'Copied! Send it in the bot chat.';
  });

  document.getElementById('tgGateLogoutBtn')?.addEventListener('click', () => {
    if (tgPollTimer) { clearInterval(tgPollTimer); tgPollTimer = null; }
    document.getElementById('studentLogoutBtn')?.click();
  });

  const checkNow = async () => {
    try {
      const s = await apiFetch('/api/v1/student/telegram/status');
      if (s.linked) {
        state.telegramLinked = true;
        if (tgPollTimer) { clearInterval(tgPollTimer); tgPollTimer = null; }
        document.body.classList.remove('telegram-gate-active');
        const pm = (window.location.hash || '').replace(/^#/, '').match(/^placement-quiz-(\d+)$/);
        if (pm) {
          state.quizLevel = Math.max(2, Math.min(4, Number(pm[1])));
          state.quizType = 'placement';
          state.quizQuestions = [];
          navigate('quiz', { pushHistory: false });
        } else {
          navigate('dashboard', { pushHistory: false });
        }
        return true;
      }
    } catch (_) {}
    return false;
  };

  document.getElementById('verifyTgLinkBtn')?.addEventListener('click', async () => {
    const msg = document.getElementById('tgLinkStatusMsg');
    if (msg) msg.textContent = ar ? 'جاري التحقق من تيليجرام...' : 'Checking Telegram...';
    const ok = await checkNow();
    if (!ok && msg) {
      msg.textContent = ar ? 'لم يصل التأكيد بعد. تأكد من إرسال /start للبوت ثم حاول مجدداً.' : 'Not linked yet. Make sure you pressed Start in the bot chat and try again.';
    }
  });

  if (tgStatus.configured) {
    tgPollTimer = setInterval(checkNow, 3000);
  }
}

async function renderStudentPage(pageKey) {
  const ar = currentLang === 'ar';
  if (!container) return;
  const mySeq = ++renderSeq;

  try {
    if (pageKey !== 'telegram-link' && state.telegramLinked !== true) {
      const meCheck = await apiFetch('/api/v1/student/dashboard');
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      if (meCheck.user && meCheck.user.role === 'student') {
        state.telegramLinked = !!meCheck.user.telegramLinked;
        if (!meCheck.user.telegramLinked) {
          updateUserHeader(meCheck.user, meCheck.unreadCount);
          await renderTelegramGate(meCheck.user);
          return;
        }
      }
      document.body.classList.remove('telegram-gate-active');
    }

    if (pageKey === 'dashboard') {
      const data = await apiFetch('/api/v1/student/dashboard');
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      if (data.user) state.telegramLinked = !!data.user.telegramLinked;
      const seenIds = getSeenContestIds();
      const upcomingIds = Array.isArray(data.upcomingContests) ? data.upcomingContests.map(c => c.id).filter(Boolean) : [];
      state.hasActiveContest = upcomingIds.some(id => !seenIds.has(String(id)));
      updateContestNavDot();
      if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
      updateUserHeader(data.user, data.unreadCount);
      state.level = data.user.level || 1;
      localStorage.setItem('judge_student_level', String(state.level));

      const totalTopicSolved = data.topicsProgress.reduce((s, t) => s + t.solved, 0);
      const totalTopicProbs = data.topicsProgress.reduce((s, t) => s + t.total, 0);
      const overallTopicPct = totalTopicProbs ? Math.round((totalTopicSolved / totalTopicProbs) * 100) : 0;

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">${ar ? `كمّل رحلتك في المستوى ${data.user.level}` : `Continue Level ${data.user.level}`}</h1>
            <p class="page-subtitle">${data.lastProblem ? (ar ? `آخر مسألة وقفت عندها: ${escapeHtml(data.lastProblem.titleAr)} (آخر محاولة: ${data.lastProblem.lastVerdict})` : `Last problem: ${escapeHtml(data.lastProblem.titleEn)} (${data.lastProblem.lastVerdict})`) : ''}</p>
          </div>
          ${data.lastProblem ? `<button type="button" class="btn-primary" id="continueLastProbBtn">${ar ? 'كمّل من آخر مسألة' : 'Resume Last Problem'}</button>` : ''}
        </div>

        <div class="two-col-asymmetric">
          <div>
            <div class="panel">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <h3 class="settings-card-title" style="margin:0;">${ar ? 'المستويات' : 'Levels'}</h3>
                <span class="pill-neutral">${ar ? `المستوى الحالي: ${data.user.level}` : `Current Level: ${data.user.level}`}</span>
              </div>
              <div class="form-grid">
                ${data.levelCards.map(lv => `
                  <div class="stu-level-card ${lv.unlocked ? '' : 'locked'}" data-lv="${lv.level}">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <strong>${ar ? `المستوى ${lv.level}: ${lv.titleAr}` : `Level ${lv.level}: ${lv.titleEn}`}</strong>
                      <span class="${lv.unlocked ? 'pill-ok' : 'pill-neutral'}">${lv.unlocked ? `${lv.pct}%` : (ar ? 'مقفول' : 'Locked')}</span>
                    </div>
                    <div class="progress-track"><div class="progress-fill" style="width:${lv.unlocked ? lv.pct : 0}%;"></div></div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <span class="field-hint">${lv.solved} / ${lv.total} ${ar ? 'مسألة' : 'problems'}</span>
                      ${!lv.unlocked ? `<button type="button" class="prob-action-link start-quiz-btn" data-lv="${lv.level}">${ar ? 'اجتز كويز المستوى' : 'Take Level Quiz'}</button>` : `<span class="prob-action-link">${ar ? 'دخول' : 'Open'}</span>`}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <div class="panel">
              <h3 class="settings-card-title">${ar ? `نتائج محاولاتك في المستوى ${data.user.level}` : `Level ${data.user.level} Verdict Breakdown`}</h3>
              <div class="rep-verdict-bar" style="align-items:flex-start; margin-bottom:16px;">
                ${data.overallVerdicts.ac > 0 ? `
                  <div style="flex:${data.overallVerdicts.ac}; min-width:54px; display:flex; flex-direction:column; gap:6px;">
                    <div class="rep-seg seg-ac"></div>
                    <span style="font-size:0.78rem; font-weight:700; color:var(--primary); text-align:center;">AC ${data.overallVerdicts.ac}%</span>
                  </div>
                ` : ''}
                ${data.overallVerdicts.wa > 0 ? `
                  <div style="flex:${data.overallVerdicts.wa}; min-width:54px; display:flex; flex-direction:column; gap:6px;">
                    <div class="rep-seg seg-wa"></div>
                    <span style="font-size:0.78rem; font-weight:700; color:#d97706; text-align:center;">WA ${data.overallVerdicts.wa}%</span>
                  </div>
                ` : ''}
                ${data.overallVerdicts.tle > 0 ? `
                  <div style="flex:${data.overallVerdicts.tle}; min-width:54px; display:flex; flex-direction:column; gap:6px;">
                    <div class="rep-seg seg-tle"></div>
                    <span style="font-size:0.78rem; font-weight:700; color:var(--text-muted); text-align:center;">TLE ${data.overallVerdicts.tle}%</span>
                  </div>
                ` : ''}
              </div>
              ${data.overallVerdicts.ac + data.overallVerdicts.wa + data.overallVerdicts.tle === 0
                ? `<p class="field-hint">${ar ? 'لم تقم بأي محاولات في هذا المستوى بعد.' : 'No submissions in this level yet.'}</p>`
                : `
                <p class="field-hint" style="margin-bottom:10px;">${ar ? 'لكل توبيك داخل المستوى' : 'Per topic inside level'}</p>
                ${data.topicsProgress.map(t => `
                  <div class="bar-row">
                    <div class="bar-top" style="flex-wrap:wrap; gap:6px;">
                      <span>${escapeHtml(ar ? t.nameAr : t.nameEn)}</span>
                      <span style="font-size:0.78rem; font-weight:700;">
                        <span style="color:var(--primary);">AC ${t.verdicts.ac}%</span> •
                        <span style="color:#d97706;">WA ${t.verdicts.wa}%</span> •
                        <span style="color:var(--text-muted);">TLE ${t.verdicts.tle}%</span>
                      </span>
                    </div>
                    <div class="rep-verdict-bar" style="margin:0;">
                      ${t.verdicts.ac > 0 ? `<div class="rep-seg seg-ac" style="height:10px; flex:${t.verdicts.ac};"></div>` : ''}
                      ${t.verdicts.wa > 0 ? `<div class="rep-seg seg-wa" style="height:10px; flex:${t.verdicts.wa};"></div>` : ''}
                      ${t.verdicts.tle > 0 ? `<div class="rep-seg seg-tle" style="height:10px; flex:${t.verdicts.tle};"></div>` : ''}
                    </div>
                  </div>
                `).join('')}`
              }
            </div>

            <div class="panel stu-notif-panel">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <h3 class="settings-card-title" style="margin:0;">${ar ? 'الإشعارات' : 'Notifications'}</h3>
                <button type="button" class="prob-action-link" id="dashAllNotifsBtn">${ar ? 'كل الإشعارات' : 'All Notifications'}</button>
              </div>
              ${data.notifications.length ? data.notifications.map(n => `
                <div class="notif-banner-card src-${escapeHtml(n.source || 'college')}">
                  <div>
                    <div class="field-hint">${getNotifSourceLabel(n, ar)}</div>
                    <strong>${escapeHtml(n.message)}</strong>
                  </div>
                  <span class="field-hint">${escapeHtml(ar ? n.timeAr : (n.timeEn || n.timeAr))}</span>
                </div>
              `).join('') : `<p class="field-hint">${ar ? 'لا توجد إشعارات جديدة حالياً.' : 'No new notifications yet.'}</p>`}
            </div>
          </div>

          <div>
            <div class="panel">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <h3 class="settings-card-title" style="margin:0;">${ar ? `تقدمك في توبيكس المستوى ${data.user.level}` : `Level ${data.user.level} Topics Progress`}</h3>
                <span class="pill-ok">${totalTopicSolved} / ${totalTopicProbs} • ${overallTopicPct}%</span>
              </div>
              ${data.topicsProgress.map(t => `
                <div class="bar-row clickable-row dash-topic-row" data-tid="${t.id}" style="padding:6px; border-radius:8px;">
                  <div class="bar-top">
                    <span><strong>${escapeHtml(ar ? t.nameAr : t.nameEn)}</strong></span>
                    <span class="${t.pct >= 50 ? 'pill-ok' : t.pct > 0 ? 'pill-warn' : 'pill-neutral'}">${t.pct}%</span>
                  </div>
                  <div class="progress-track"><div class="progress-fill" style="width:${t.pct}%;"></div></div>
                  <span class="field-hint">${ar ? `حليت ${t.solved} من ${t.total} سؤال` : `Solved ${t.solved} of ${t.total}`}</span>
                </div>
              `).join('')}
            </div>

            ${data.problemOfTheDay ? `
              <div class="potd-card">
                <div>
                  <span class="potd-label">${ar ? 'مسألة اليوم' : 'Problem of the Day'}</span>
                  <h3>${escapeHtml(ar ? data.problemOfTheDay.titleAr : data.problemOfTheDay.titleEn)}</h3>
                  <p style="font-size:0.84rem; opacity:0.9; margin-top:4px;">
                    ${ar ? `المستوى ${data.problemOfTheDay.level} • ${data.problemOfTheDay.points} نقطة • ${data.problemOfTheDay.streakDays} أيام متتالية` : `Level ${data.problemOfTheDay.level} • ${data.problemOfTheDay.points} pts • ${data.problemOfTheDay.streakDays} day streak`}
                  </p>
                </div>
                <button type="button" class="potd-btn" id="solvePotdBtn" data-pid="${data.problemOfTheDay.id}">${ar ? 'حلّها دلوقتي' : 'Solve Now'}</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      document.getElementById('continueLastProbBtn')?.addEventListener('click', () => {
        const rt = data.resumeTarget;
        if (rt && rt.type === 'quiz') {
          state.quizLevel = rt.nextLevel || (state.level < 4 ? state.level + 1 : state.level);
          state.quizType = 'level_up';
          state.quizFromResume = true;
          state.quizQuestions = [];
          state.quizIntroAck = false;
          navigate('quiz');
          return;
        }
        const targetPid = (rt && rt.type === 'problem' && rt.problemId) ? rt.problemId : data.lastProblem.id;
        setStateProblemId(targetPid);
        state.contestMode = false;
        navigate('problem-solve');
      });
      document.getElementById('solvePotdBtn')?.addEventListener('click', (e) => {
        setStateProblemId(e.currentTarget.dataset.pid);
        state.contestMode = false;
        navigate('problem-solve');
      });
      document.getElementById('dashAllNotifsBtn')?.addEventListener('click', () => navigate('notifications'));
      container.querySelectorAll('.dash-topic-row').forEach(row => {
        row.addEventListener('click', () => {
          setStateTopicId(row.dataset.tid);
          navigate('topic-detail');
        });
      });
      container.querySelectorAll('.stu-level-card:not(.locked)').forEach(card => {
        card.addEventListener('click', () => {
          state.level = Number(card.dataset.lv);
          localStorage.setItem('judge_student_level', String(state.level));
          navigate('level-map');
        });
      });
      container.querySelectorAll('.start-quiz-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.quizLevel = Number(btn.dataset.lv);
          state.quizFromResume = false;
          navigate('quiz');
        });
      });
      return;
    }

    if (pageKey === 'level-map') {
      const data = await apiFetch(`/api/v1/student/levels/${state.level}`);
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      container.innerHTML = `
        <div class="page-header">
          <div>
            <button type="button" class="back-link-btn" id="backToHomeBtn">${ar ? '← الرئيسية' : '← Home'}</button>
            <div style="display:flex; align-items:center; gap:10px;">
              <h1 class="page-title">${escapeHtml(ar ? data.titleAr : data.titleEn)}</h1>
              <span class="pill-ok">${ar ? `المستوى ${data.level}` : `Level ${data.level}`}</span>
            </div>
            <p class="page-subtitle">${data.totalSolved} ${ar ? 'من' : 'of'} ${data.totalProblems} ${ar ? 'مسألة' : 'problems'}</p>
          </div>
          ${(data.totalProblems > 0 && (data.totalSolved / data.totalProblems) >= 0.5 && data.level < 4)
            ? `<button type="button" class="btn-outline" id="takeLevelQuizBtn">${ar ? `اختبار الانتقال للمستوى ${data.level + 1}` : `Level ${data.level + 1} Promotion Quiz`}</button>`
            : ''
          }
        </div>

        <div class="panel" style="margin-bottom:16px; background:var(--primary-soft); border-color:var(--primary);">
          <p style="margin:0; font-size:0.86rem; font-weight:700; color:var(--primary);">
            ${ar ? 'ملاحظة: الملفات والمصادر المرفقة لتعلم التوبيكس مخصصة للغة C++ لأنها اللغة الشائعة في الـ Problem Solving.' : 'Note: Attached files and learning resources for these topics are in C++, as it is the standard language in problem solving.'}
          </p>
        </div>

        <div class="panel">
          <h3 class="settings-card-title">${ar ? 'خريطة التوبيكس في المستوى' : 'Level Topics Roadmap'}</h3>
          ${data.topics.length ? `
            <div class="roadmap-steps">
              ${data.topics.map((t, idx) => `
                <div class="roadmap-step">
                  <div class="roadmap-circle ${t.pct === 100 ? '' : t.solved > 0 ? 'pending' : 'idle'}">${idx + 1}</div>
                  <strong>${escapeHtml(ar ? t.nameAr : t.nameEn)}</strong>
                  <span class="field-hint">${t.solved} / ${t.total}</span>
                </div>
              `).join('')}
            </div>
          ` : `<p class="field-hint">${ar ? 'لم تتم إضافة خريطة توبيكس لهذا المستوى من الإدارة بعد.' : 'No roadmap topics have been added for this level yet.'}</p>`}
        </div>

        <div class="form-grid" style="margin-bottom:16px;">
          ${data.topics.length ? data.topics.map(t => {
            const outTxt = ar ? (t.outcomeAr || t.outcomeEn || '') : (t.outcomeEn || t.outcomeAr || '');
            return `
            <div class="panel" style="margin-bottom:0; border:1.5px solid rgba(13,122,74,0.28); border-top:4px solid var(--primary); box-shadow:0 4px 14px rgba(13,122,74,0.06);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <h3 class="settings-card-title" style="margin:0;">${escapeHtml(ar ? t.nameAr : t.nameEn)}</h3>
                <span class="${t.pct >= 50 ? 'pill-ok' : t.pct > 0 ? 'pill-warn' : 'pill-neutral'}">${t.pct}%</span>
              </div>
              <div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill" style="width:${t.pct}%;"></div></div>
              ${outTxt ? `<p class="page-subtitle" style="font-size:0.82rem; line-height:1.55; margin-bottom:10px;">${escapeHtml(outTxt)}</p>` : ''}
              <p class="field-hint" style="margin-bottom:12px;">${ar ? `مسائل: ${t.solved} / ${t.total} • مصادر: ${t.resourcesCount}` : `Problems: ${t.solved} / ${t.total} • Resources: ${t.resourcesCount}`}</p>
              <button type="button" class="btn-outline enter-topic-btn" data-tid="${t.id}" style="width:100%;">${ar ? 'ادخل التوبيك' : 'Enter Topic'}</button>
            </div>`;
          }).join('') : ''}
        </div>

        <div class="panel" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <h3 class="settings-card-title" style="margin-bottom:2px;">${ar ? 'تحدي نهاية المستوى' : 'End of Level Challenge'}</h3>
            <p class="page-subtitle">${ar ? `قريباً إضافة المسائل الخاصة بالمستوى ${data.level} كامل من موقع Codeforces وموقع CSES.` : `Coming soon: adding full Level ${data.level} problems from Codeforces and CSES.`}</p>
          </div>
          <span class="pill-neutral">${ar ? 'قريباً' : 'Coming Soon'}</span>
        </div>
      `;

      document.getElementById('backToHomeBtn')?.addEventListener('click', () => navigate('dashboard'));
      document.getElementById('takeLevelQuizBtn')?.addEventListener('click', () => {
        state.quizLevel = data.level < 4 ? data.level + 1 : data.level;
        state.quizType = 'level_up';
        state.quizFromResume = false;
        navigate('quiz');
      });
      container.querySelectorAll('.enter-topic-btn').forEach(b => {
        b.addEventListener('click', () => {
          setStateTopicId(b.dataset.tid);
          navigate('topic-detail');
        });
      });
      return;
    }

    if (pageKey === 'topic-detail') {
      const data = await apiFetch(`/api/v1/student/topics/${state.topicId}`);
      const t = data.topic;
      container.innerHTML = `
        <div class="page-header">
          <div>
            <button type="button" class="back-link-btn" id="backToLevelMapBtn">${ar ? '← المستوى' : '← Level'}</button>
            <div style="display:flex; align-items:center; gap:10px;">
              <h1 class="page-title">${escapeHtml(ar ? t.nameAr : t.nameEn)}</h1>
              <span class="pill-ok">${ar ? `المستوى ${t.level}` : `Level ${t.level}`}</span>
            </div>
            <p class="page-subtitle">${data.solvedCount} ${ar ? 'من' : 'of'} ${data.totalCount} ${ar ? 'مسائل' : 'problems'}</p>
          </div>
          ${data.problems.length ? `<button type="button" class="btn-primary" id="topicResumeBtn">${ar ? 'كمّل من آخر مسألة' : 'Resume Last Problem'}</button>` : ''}
        </div>

        <div class="two-col-asymmetric">
          <div class="panel" style="overflow-x:auto;">
            <h3 class="settings-card-title">${ar ? 'المسائل' : 'Problems'}</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>${ar ? 'المسألة' : 'Problem'}</th>
                  <th>${ar ? 'النقاط' : 'Points'}</th>
                  <th>${ar ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody>
                ${data.problems.map(p => `
                  <tr class="clickable-row topic-prob-row" data-pid="${p.id}">
                    <td><strong>${escapeHtml(ar ? p.titleAr : p.titleEn)}</strong></td>
                    <td>${p.points}</td>
                    <td>
                      <span class="${p.status === 'solved' ? 'pill-ok' : p.status === 'attempted' ? 'pill-danger' : 'pill-neutral'}">
                        ${p.status === 'solved' ? (ar ? '✓ محلولة' : '✓ Solved') : p.status === 'attempted' ? (ar ? '✗ خطأ' : '✗ Wrong') : (ar ? 'جديدة' : 'New')}
                      </span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>

          <div>
            ${(t.outcomeAr || t.outcomeEn) ? `
              <div class="panel" style="border-inline-start:4px solid var(--primary);">
                <h3 class="settings-card-title" style="margin-bottom:6px;">${ar ? 'ماذا ستتعلم بعد هذا التوبيك؟' : 'What You Will Learn'}</h3>
                <p class="page-subtitle" style="line-height:1.7; margin:0;">${escapeHtml(ar ? (t.outcomeAr || t.outcomeEn) : (t.outcomeEn || t.outcomeAr))}</p>
              </div>
            ` : ''}
            <div class="panel" style="border-inline-start:4px solid var(--primary);">
              <h3 class="settings-card-title">${ar ? 'المصادر' : 'Resources'}</h3>
              <p class="field-hint" style="margin-bottom:10px; padding:8px 10px; border-radius:8px; background:var(--primary-soft); color:var(--primary); font-weight:600;">
                ${ar ? 'ملاحظة: الملفات والمصادر المرفقة لتعلم هذا التوبيك مخصصة للغة C++ لأنها اللغة الشائعة في الـ Problem Solving.' : 'Note: Attached files and resources for this topic are in C++, as it is the standard language in problem solving.'}
              </p>
              ${(t.resources || []).map(r => {
                const rDesc = ar ? (r.descAr || r.descEn || r.desc || '') : (r.descEn || r.descAr || r.desc || '');
                return `
                <div class="resource-row" style="align-items:flex-start;">
                  <div style="flex:1; min-width:0;">
                    <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener" style="color:var(--primary); font-weight:700; text-decoration:underline; text-underline-offset:3px; display:inline-flex; align-items:center; gap:5px;">
                      <span>${r.type === 'video' ? (ar ? 'فيديو:' : 'Video:') : r.type === 'article' ? (ar ? 'مقال:' : 'Article:') : (ar ? 'رابط:' : 'Link:')} ${escapeHtml(r.title)}</span>
                      <span aria-hidden="true" style="font-size:0.85em;">↗</span>
                    </a>
                    ${rDesc ? `<div class="field-hint" style="margin-top:3px; line-height:1.5;">${escapeHtml(rDesc)}</div>` : ''}
                  </div>
                  <span class="${r.paid ? 'pill-ok' : 'pill-neutral'}" style="flex-shrink:0;">${r.paid ? (ar ? 'من الكلية' : 'College') : (ar ? 'مجاني' : 'Free')}</span>
                </div>`;
              }).join('') || `<p class="field-hint">${ar ? 'لا توجد مصادر حالياً.' : 'No resources yet.'}</p>`}
            </div>

            <div class="panel">
              <h3 class="settings-card-title">${ar ? 'المتطلبات / توبيكس المستوى' : 'Prerequisites (Same Level)'}</h3>
              ${data.prerequisites.length ? data.prerequisites.map(pr => `
                <div class="resource-row clickable-prereq-topic" data-tid="${escapeHtml(pr.id)}" role="button" tabindex="0" style="cursor:pointer; border-radius:8px; padding:8px 10px; transition:background 0.15s;">
                  <span style="color:var(--primary); font-weight:700; text-decoration:underline; text-underline-offset:3px;">${escapeHtml(ar ? pr.nameAr : pr.nameEn)}</span>
                  <span class="${pr.pct === 100 ? 'pill-ok' : pr.pct > 0 ? 'pill-warn' : 'pill-neutral'}">${pr.total > 0 ? `${pr.pct}% (${pr.solved}/${pr.total})` : (ar ? '0% (لا توجد مسائل)' : '0% (No problems)')}</span>
                </div>
              `).join('') : `<p class="field-hint">${ar ? 'لا توجد توبيكس أخرى في هذا المستوى.' : 'No other topics in this level.'}</p>`}
            </div>
          </div>
        </div>
      `;

      document.getElementById('backToLevelMapBtn')?.addEventListener('click', () => {
        state.level = t.level;
        navigate('level-map');
      });
      document.getElementById('topicResumeBtn')?.addEventListener('click', () => {
        const nextProb = data.problems.find(p => p.status !== 'solved') || data.problems[0];
        if (nextProb) {
          setStateProblemId(nextProb.id);
          state.contestMode = false;
          navigate('problem-solve');
        }
      });
      container.querySelectorAll('.topic-prob-row').forEach(r => {
        r.addEventListener('click', () => {
          setStateProblemId(r.dataset.pid);
          state.contestMode = false;
          navigate('problem-solve');
        });
      });
      container.querySelectorAll('.clickable-prereq-topic').forEach(row => {
        const goTopic = () => {
          const tid = row.dataset.tid;
          if (!tid || String(tid) === String(state.topicId)) return;
          setStateTopicId(tid);
          navigate('topic-detail', { forcePush: true });
        };
        row.addEventListener('click', goTopic);
        row.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTopic(); }
        });
      });
      return;
    }

    if (pageKey === 'problem-solve') {
      const data = await apiFetch(`/api/v1/student/problems/${state.problemId}`);
      const p = data.problem;
      const isSolved = data.submissions.some(s => s.verdict === 'AC');
      const latestFailed = data.submissions.find(s => s.verdict !== 'AC' && (s.expectedOutput !== undefined && s.expectedOutput !== '' || s.failedInput));

      container.innerHTML = `
        <div class="page-header">
          <div>
            <button type="button" class="back-link-btn" id="backFromProblemBtn">${state.contestMode ? (ar ? '← المسابقة' : '← Contest') : (ar ? '← التوبيك' : '← Topic')}</button>
            <h1 class="page-title">${escapeHtml(ar ? p.titleAr : p.titleEn)}</h1>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
              <span class="prob-level-pill">${ar ? `المستوى ${p.level}` : `Level ${p.level}`}</span>
              <span class="prob-source-pill">${escapeHtml(ar ? p.topicAr : p.topicEn)}</span>
              <span class="pill-ok">${p.points} ${ar ? 'نقطة' : 'pts'}</span>
              <span class="pill-neutral">${Math.round((p.timeLimit || 1000) / 1000)} ${ar ? 'ثانية' : 's'} • ${p.memoryLimit || 256} ${ar ? 'ميجا' : 'MB'}</span>
            </div>
          </div>
        </div>

        <div class="two-col-asymmetric">
          <div class="panel">
            <p style="font-size:0.96rem; line-height:1.8; margin-bottom:16px;">${escapeHtml(p.description)}</p>
            <h4 style="margin-bottom:4px;">${ar ? 'المدخلات' : 'Input'}</h4>
            <p class="page-subtitle" style="margin-bottom:12px;">${escapeHtml(p.inputSpec)}</p>
            <h4 style="margin-bottom:4px;">${ar ? 'المخرجات' : 'Output'}</h4>
            <p class="page-subtitle" style="margin-bottom:12px;">${escapeHtml(p.outputSpec)}</p>
            <h4 style="margin-bottom:4px;">${ar ? 'القيود' : 'Constraints'}</h4>
            <p class="page-subtitle" style="margin-bottom:14px; direction:ltr; text-align:start;">${escapeHtml(p.constraints)}</p>

            <h4 style="margin-bottom:8px;">${ar ? 'مثال' : 'Example'}</h4>
            ${(p.examples || []).map(ex => `
              <div style="margin-bottom:12px;">
                <div class="field-hint" style="margin-bottom:4px;">${ar ? 'المدخلات:' : 'Input:'}</div>
                <pre class="code-block-dark" style="margin-bottom:8px;">${escapeHtml(ex.input)}</pre>
                <div class="field-hint" style="margin-bottom:4px;">${ar ? 'المخرجات:' : 'Output:'}</div>
                <pre class="code-block-dark">${escapeHtml(ex.output)}</pre>
              </div>
            `).join('')}

            ${!state.contestMode ? `
            <div class="translate-bar">
              <strong style="font-size:0.84rem;">${ar ? 'ترجمة كلمة إنجليزية:' : 'Translate 1 English Word:'}</strong>
              <input type="text" id="wordTranslateInput" placeholder="${ar ? 'اكتب كلمة إنجليزية واحدة مثل constraints' : '1 word e.g. constraints'}" style="flex:1; min-width:150px;" />
              <button type="button" class="btn-outline" id="wordTranslateBtn">${ar ? 'ترجمة' : 'Translate'}</button>
              <span id="wordTranslateOutput" class="pill-ok" style="display:none;"></span>
            </div>` : ''}
          </div>

          <div>
            <div class="panel">
              <h3 class="settings-card-title">${ar ? 'ارفع ملف الحل' : 'Submit Solution'}</h3>
              <form id="submitSolutionForm" class="settings-stack">
                <div class="form-group">
                  <input type="file" id="solFileInput" accept=".cpp,.c,.py,.java" />
                  <small class="field-hint">${ar ? 'أو الصق الكود مباشرة بالأسفل:' : 'Or paste code directly below:'}</small>
                </div>
                <div class="form-group">
                  <textarea id="solCodeInput" rows="5" class="code-block-dark" placeholder="// C++ / Python / Java code..."></textarea>
                </div>
                <div style="display:flex; justify-content:flex-end; align-items:center; gap:8px; flex-wrap:wrap;">
                  <select id="solLangSelect" style="padding:6px 10px;">
                    ${data.allowedLanguages.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('')}
                  </select>
                  <button type="submit" class="btn-primary">${ar ? 'إرسال' : 'Submit'}</button>
                </div>
                <span id="submitFeedbackMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
                <div id="submitVerdictExplainBox" class="hint-box" style="display:none; margin-top:6px;"></div>
              </form>
            </div>

            <div class="panel" style="overflow-x:auto;">
              <h3 class="settings-card-title">${ar ? 'المحاولات' : 'Submissions'}</h3>
              ${data.submissions[0] && data.submissions[0].verdict !== 'AC' ? `
                <div class="hint-box" style="margin-bottom:12px; border-inline-start:4px solid var(--danger-text); background:var(--surface-soft);">
                  <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
                    <span class="pill-danger">${escapeHtml(data.submissions[0].verdict)}</span>
                    <strong>${ar ? 'توضيح معنى النتيجة:' : 'Verdict Meaning:'}</strong>
                  </div>
                  <p style="margin:0; font-size:0.86rem; line-height:1.7;">${escapeHtml(getVerdictExplanation(data.submissions[0].verdict, ar))}</p>
                </div>
              ` : ''}
              <table class="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>${ar ? 'النتيجة' : 'Verdict'}</th>
                    <th>${ar ? 'الوقت' : 'Time'}</th>
                    <th>${ar ? 'الذاكرة' : 'Memory'}</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.submissions.map((s, idx) => `
                    <tr>
                      <td>${data.submissions.length - idx}</td>
                      <td>
                        <span class="${s.verdict === 'AC' ? 'pill-ok' : s.verdict === 'TLE' ? 'pill-warn' : 'pill-danger'}">${s.verdict}</span>
                        ${s.failedTest ? `<span class="field-hint" style="margin-inline-start:6px;">${ar ? `فشل في الاختبار رقم ${s.failedTest}${s.failedLabel ? ` (${s.failedLabel})` : ''}` : `Failed test #${s.failedTest}`}</span>` : ''}
                      </td>
                      <td>${s.runtimeMs} ms</td>
                      <td>${s.memoryMb} MB</td>
                    </tr>
                  `).join('') || `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد محاولات بعد.' : 'No submissions yet.'}</td></tr>`}
                </tbody>
              </table>
            </div>

            ${(!isSolved && latestFailed) ? `
              <div class="panel">
                <h3 class="settings-card-title">${ar ? `مقارنة الاختبار الظاهر رقم ${latestFailed.failedTest || 1}` : `Visible Test #${latestFailed.failedTest || 1} Comparison`} (${escapeHtml(latestFailed.verdict)})</h3>
                <div class="settings-stack">
                  <div>
                    <div class="field-hint">${ar ? 'المدخلات' : 'Input'}</div>
                    <pre class="code-block-dark">${escapeHtml(latestFailed.failedInput || '')}</pre>
                  </div>
                  <div>
                    <div class="field-hint">${ar ? (latestFailed.verdict === 'WA' ? 'ناتجك' : 'المخرج / الخطأ') : (latestFailed.verdict === 'WA' ? 'Your Output' : 'Output / Error')}</div>
                    <pre class="code-block-dark">${escapeHtml(latestFailed.actualOutput || (latestFailed.verdict === 'RE' ? 'Runtime Error' : latestFailed.verdict === 'TLE' ? 'Time Limit Exceeded' : ''))}</pre>
                  </div>
                  <div>
                    <div class="field-hint">${ar ? 'الناتج الصحيح' : 'Expected Output'}</div>
                    <pre class="code-block-dark">${escapeHtml(latestFailed.expectedOutput || '')}</pre>
                  </div>
                </div>
                <p class="field-hint" style="margin-top:8px;">${ar ? 'الاختبارات المخفية بتظهر رقم الاختبار وتصنيفه بس، من غير بياناته.' : 'Hidden tests show only the test number and label, without data.'}</p>
              </div>
            ` : ''}

            ${(!isSolved && data.hintEligible && !state.contestMode) ? `
              <div class="hint-box">
                <strong>${ar ? `جربت ${data.failedCount} محاولات، محتاج تلميح؟` : `Tried ${data.failedCount} times, need a hint?`}</strong>
                <p id="hintDisplayText" style="margin:0;">${escapeHtml((ar ? state.lastHintAr : state.lastHintEn) || state.lastHint || (ar ? 'تلميح تفكيري: فكّر في أكبر قيمة ممكنة للمدخلات، وهل نوع المتغير يكفيها؟' : 'Think about maximum constraints and integer overflow.'))}</p>
                <button type="button" class="btn-outline" id="requestNextHintBtn" style="align-self:flex-start;">${ar ? 'اطلب تلميح تاني' : 'Request Another Hint'}</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      document.getElementById('backFromProblemBtn')?.addEventListener('click', () => {
        navigate(state.contestMode ? 'contest-live' : 'topic-detail');
      });

      document.getElementById('wordTranslateBtn')?.addEventListener('click', async () => {
        const inp = document.getElementById('wordTranslateInput');
        const out = document.getElementById('wordTranslateOutput');
        if (!inp || !out) return;
        try {
          const res = await apiFetch('/api/v1/translate-word', {
            method: 'POST',
            body: JSON.stringify({ problemId: p.id, word: inp.value, statement: p.description })
          });
          out.style.display = 'inline-block';
          out.textContent = res.translation;
        } catch (err) {
          out.style.display = 'inline-block';
          out.textContent = err.message;
        }
      });

      const fileInp = document.getElementById('solFileInput');
      const codeInp = document.getElementById('solCodeInput');
      const langSel = document.getElementById('solLangSelect');

      if (fileInp) {
        fileInp.addEventListener('change', () => {
          if (!fileInp.files.length) return;
          const f = fileInp.files[0];
          const ext = f.name.split('.').pop().toLowerCase();
          const detected = ext === 'py' ? 'Python' : ext === 'java' ? 'Java' : ext === 'c' ? 'C' : 'C++';
          if (langSel) langSel.value = detected;
          const reader = new FileReader();
          reader.onload = () => {
            if (codeInp && typeof reader.result === 'string') codeInp.value = reader.result;
          };
          reader.readAsText(f);
        });
      }
      if (codeInp && langSel) {
        codeInp.addEventListener('input', () => {
          const detected = detectLanguageFromCode(codeInp.value);
          if (detected && Array.from(langSel.options).some(o => o.value === detected)) {
            langSel.value = detected;
          }
        });
      }

      document.getElementById('submitSolutionForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fb = document.getElementById('submitFeedbackMsg');
        const explainBox = document.getElementById('submitVerdictExplainBox');
        const code = codeInp ? codeInp.value : '';
        const filename = fileInp && fileInp.files.length ? fileInp.files[0].name : '';
        const chosenLang = langSel ? langSel.value : 'C++';
        const valErr = validateStudentCodeInput(code, filename, chosenLang, ar);
        if (valErr) {
          if (fb) { fb.style.color = 'var(--danger-text)'; fb.textContent = valErr; }
          if (explainBox) explainBox.style.display = 'none';
          return;
        }
        try {
          const resp = await apiFetch('/api/v1/submissions', {
            method: 'POST',
            body: JSON.stringify({
              problemId: p.id,
              contestId: state.contestMode ? state.contestId : null,
              language: chosenLang,
              filename,
              sourceCode: code
            })
          });
          if (fb) {
            fb.style.color = 'var(--primary)';
            fb.textContent = `${resp.submission.verdict} (${resp.submission.runtimeMs} ms)`;
          }
          const exp = getVerdictExplanation(resp.submission.verdict, ar);
          if (explainBox && exp) {
            explainBox.style.display = 'block';
            explainBox.innerHTML = `<strong>${ar ? 'توضيح الخطأ:' : 'Error Meaning:'}</strong><p style="margin:4px 0 0;">${escapeHtml(exp)}</p>`;
          }
          renderStudentPage('problem-solve');
        } catch (err) {
          if (fb) { fb.style.color = 'var(--danger-text)'; fb.textContent = err.message; }
        }
      });

      document.getElementById('requestNextHintBtn')?.addEventListener('click', async () => {
        const hintBtn = document.getElementById('requestNextHintBtn');
        const txt = document.getElementById('hintDisplayText');
        const nextStep = (state.hintStep || 0) + 1;
        if (hintBtn) hintBtn.disabled = true;
        if (txt) {
          txt.innerHTML = `<span class="jc-spinner"></span> <span style="margin-inline-start:6px;">${ar ? 'جاري تجهيز التلميح بالذكاء الاصطناعي...' : 'Generating AI hint...'}</span>`;
        }
        try {
          const resp = await fetch('/api/v1/student/hints', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              problemId: p.id,
              step: nextStep,
              previousHints: state.hintHistory || []
            })
          });
          const res = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            const errMsg = ar ? (res.errorAr || res.error || 'وصلت للحد الأقصى لهذه المرحلة.') : (res.errorEn || res.error || 'Reached hint limit for this stage.');
            if (txt) txt.textContent = errMsg;
            return;
          }
          state.hintStep = nextStep;
          state.lastHintAr = res.hintAr || res.hint || '';
          state.lastHintEn = res.hintEn || res.hint || '';
          state.lastHint = ar ? state.lastHintAr : state.lastHintEn;
          state.hintHistory = Array.isArray(state.hintHistory) ? state.hintHistory : [];
          if (state.lastHintEn) state.hintHistory.push(state.lastHintEn);
          if (txt) txt.textContent = state.lastHint;
        } catch (err) {
          if (txt) txt.textContent = err.message;
        } finally {
          if (hintBtn) hintBtn.disabled = false;
        }
      });
      return;
    }

    if (pageKey === 'quiz') {
      const qType = state.quizType || 'placement';
      if (!state.quizIntroAck && !state.quizQuestions.length) {
        const lowerLevels = Array.from({ length: Math.max(0, state.quizLevel - 1) }, (_, i) => i + 1);
        const levelListAr = lowerLevels.length ? lowerLevels.map(l => `المستوى ${l}`).join(' و ') : '';
        const levelListEn = lowerLevels.length ? lowerLevels.map(l => `Level ${l}`).join(' & ') : '';
        const heading = qType === 'level_up'
          ? (ar ? `تعليمات اختبار الانتقال للمستوى ${state.quizLevel}` : `Level ${state.quizLevel} Promotion Quiz Instructions`)
          : (ar ? `تعليمات كويز تحديد المستوى ${state.quizLevel}` : `Level ${state.quizLevel} Placement Quiz Instructions`);
        container.innerHTML = `
          <div class="panel" style="max-width:640px; margin:16px auto; padding:24px;">
            <span class="section-chip" style="margin-bottom:8px;">${ar ? 'قبل البدء' : 'Before You Start'}</span>
            ${state.quizFromResume ? `
              <div style="margin-bottom:12px; padding:10px 14px; border-radius:10px; background:var(--warning-bg); color:var(--warning-text); font-weight:700; font-size:0.88rem;">
                ${ar ? `المسألة القادمة في المستوى التالي (المستوى ${state.quizLevel})، ولكن يجب إنهاء الكويز أولاً للانتقال إليه.` : `The next problem is in the next level (Level ${state.quizLevel}), so you must complete this quiz first to unlock it.`}
              </div>
            ` : ''}
            <h2 class="page-title" style="margin-bottom:10px;">${heading}</h2>
            <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:12px; padding:16px; margin-bottom:18px; line-height:1.8;">
              ${qType === 'placement' && lowerLevels.length ? `
                <p style="margin:0 0 8px;"><strong>• ${ar ? 'محتوى الاختبار:' : 'Quiz Scope:'}</strong> ${ar ? `سيظهر لك أسئلة من ${levelListAr} بالإضافة إلى أسئلة المستوى ${state.quizLevel}.` : `You will get questions from ${levelListEn} as well as Level ${state.quizLevel}.`}</p>
                <p style="margin:0 0 8px;"><strong>• ${ar ? 'شرط النجاح:' : 'Passing Rule:'}</strong> ${ar ? `للدخول إلى المستوى ${state.quizLevel} يجب اجتياز أسئلة المستويات السابقة والمستوى المطلوب بنسبة لا تقل عن 50% في كل مستوى.` : `To unlock Level ${state.quizLevel}, you must score at least 50% in each included level.`}</p>
                <p style="margin:0;"><strong>• ${ar ? 'في حالة عدم الاجتياز:' : 'If Not Passed:'}</strong> ${ar ? 'سيتم تحديد مستواك تلقائياً حسب أدائك مع تقرير بالذكاء الاصطناعي يوضح التوبيكس التي تحتاج لمراجعتها.' : 'Your level will be set based on your performance with an AI report showing topics to review.'}</p>
              ` : `
                <p style="margin:0 0 8px;"><strong>• ${ar ? 'محتوى الاختبار:' : 'Quiz Scope:'}</strong> ${ar ? `أسئلة تقييمية للمستوى ${state.quizLevel}.` : `Assessment questions for Level ${state.quizLevel}.`}</p>
                <p style="margin:0;"><strong>• ${ar ? 'شرط النجاح:' : 'Passing Rule:'}</strong> ${ar ? `يجب تحقيق نسبة 50% على الأقل للانتقال إلى المستوى ${state.quizLevel}.` : `You need at least 50% to advance to Level ${state.quizLevel}.`}</p>
              `}
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              <button type="button" class="btn-primary" id="startQuizNowBtn">${ar ? 'ابدأ الكويز الآن' : 'Start Quiz Now'}</button>
              <button type="button" class="btn-outline" id="backFromQuizIntroBtn">${ar ? '← رجوع' : '← Back'}</button>
            </div>
          </div>
        `;
        document.getElementById('startQuizNowBtn')?.addEventListener('click', () => {
          state.quizIntroAck = true;
          renderStudentPage('quiz');
        });
        document.getElementById('backFromQuizIntroBtn')?.addEventListener('click', () => navigate(state.prevPage || 'dashboard'));
        return;
      }

      if (!state.quizQuestions.length) {
        const qData = await apiFetch(`/api/v1/quiz/start?level=${state.quizLevel}&type=${qType}`);
        state.quizQuestions = qData.questions || [];
        state.quizIndex = 0;
        state.quizAnswers = {};
      }
      if (!state.quizQuestions.length) {
        container.innerHTML = `
          <div class="panel">
            <h2 style="margin-bottom:8px;">${ar ? 'الاختبار غير متاح حالياً' : 'Quiz Not Available Yet'}</h2>
            <p class="page-subtitle" style="margin-bottom:14px;">${ar ? 'لم يتم رفع أسئلة في بنك الأسئلة من قِبل الإدارة بعد. تواصل مع الأدمن لإضافة أسئلة الكويز.' : 'No quiz questions have been uploaded to the Question Bank by the admin yet.'}</p>
            <button type="button" class="btn-outline" id="backFromEmptyQuizBtn">${ar ? '← رجوع' : '← Back'}</button>
          </div>
        `;
        document.getElementById('backFromEmptyQuizBtn')?.addEventListener('click', () => navigate(state.prevPage || 'dashboard'));
        return;
      }
      const q = state.quizQuestions[state.quizIndex];
      const pct = Math.round(((state.quizIndex + 1) / state.quizQuestions.length) * 100);
      const selectedAns = state.quizAnswers[q.id];
      const quizHeading = (state.quizType === 'level_up')
        ? (ar ? `اختبار الانتقال للمستوى ${state.quizLevel}` : `Level ${state.quizLevel} Promotion Quiz`)
        : (ar ? `كويز تحديد المستوى ${state.quizLevel}` : `Level ${state.quizLevel} Placement Quiz`);

      container.innerHTML = `
        <div class="panel">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <h2 style="margin:0;">${quizHeading}</h2>
            <span class="field-hint">${ar ? `سؤال ${state.quizIndex + 1} من ${state.quizQuestions.length}` : `Question ${state.quizIndex + 1} of ${state.quizQuestions.length}`}</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>
        </div>

        <div class="panel">
          <h3 class="settings-card-title">${escapeHtml(ar ? q.titleAr : q.titleEn)}</h3>
          ${q.codeSnippet ? `<pre class="code-block-dark" style="margin-bottom:16px;">${escapeHtml(q.codeSnippet)}</pre>` : ''}
          <div class="settings-stack" style="margin-bottom:18px;">
            ${(q.options || []).map(opt => `
              <div class="quiz-option-card ${selectedAns === opt ? 'selected' : ''}" data-opt="${escapeHtml(opt)}">
                <span>${escapeHtml(opt)}</span>
                <input type="radio" name="quizOpt" ${selectedAns === opt ? 'checked' : ''} />
              </div>
            `).join('')}
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <button type="button" class="btn-outline" id="cancelQuizBtn">${ar ? 'إلغاء' : 'Cancel'}</button>
            <button type="button" class="btn-primary" id="nextQuizBtn">${state.quizIndex + 1 >= state.quizQuestions.length ? (ar ? 'إنهاء الكويز' : 'Finish Quiz') : (ar ? 'التالي' : 'Next')}</button>
          </div>
        </div>
      `;

      container.querySelectorAll('.quiz-option-card').forEach(card => {
        card.addEventListener('click', () => {
          state.quizAnswers[q.id] = card.dataset.opt;
          renderStudentPage('quiz');
        });
      });

      document.getElementById('cancelQuizBtn')?.addEventListener('click', () => {
        state.quizQuestions = [];
        navigate(state.prevPage || 'dashboard');
      });

      document.getElementById('nextQuizBtn')?.addEventListener('click', async () => {
        if (state.quizIndex + 1 < state.quizQuestions.length) {
          state.quizIndex++;
          renderStudentPage('quiz');
        } else {
          const btn = document.getElementById('nextQuizBtn');
          if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<span class="jc-spinner" style="border-color:rgba(255,255,255,0.35); border-top-color:#fff;"></span> <span style="margin-inline-start:6px;">${ar ? 'جاري التحليل... Wait' : 'Analyzing... Wait'}</span>`;
          }
          const result = await apiFetch('/api/v1/quiz/submit', {
            method: 'POST',
            body: JSON.stringify({ targetLevel: state.quizLevel, quizType: state.quizType || 'placement', answers: state.quizAnswers })
          });
          state.quizResult = result;
          state.quizQuestions = [];
          state.quizIntroAck = false;
          navigate('quiz-result');
        }
      });
      return;
    }

    if (pageKey === 'quiz-result') {
      const r = state.quizResult || {
        targetLevel: state.quizLevel,
        unlockedLevel: state.level || 1,
        scorePct: 0,
        passed: false,
        weakTopics: [],
        aiReportAr: 'لم يتم العثور على نتيجة اختبار.',
        aiReportEn: 'No quiz result found.'
      };
      const unlockedLv = r.unlockedLevel || 1;
      const reportText = ar ? (r.aiReportAr || r.aiReport || '') : (r.aiReportEn || r.aiReport || '');

      container.innerHTML = `
        <div class="two-col-equal" style="margin-bottom:16px;">
          <div class="panel" style="margin-bottom:0; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
            <div>
              <span class="field-hint">${ar ? `نتيجتك في كويز المستوى ${r.targetLevel}` : `Level ${r.targetLevel} Quiz Result`}</span>
              <div class="${r.passed ? 'pill-ok' : 'pill-warn'}" style="margin:10px 0;">
                ${r.passed ? (ar ? `تقدر تدخل المستوى ${unlockedLv}، وركّز على التوبيكس الضعيفة` : `You unlocked Level ${unlockedLv}!`) : (ar ? `ننصح بمراجعة أساسيات المستوى ${unlockedLv} أولاً` : `Review Level ${unlockedLv} basics first`)}
              </div>
              <button type="button" class="btn-primary" id="enterLevelAfterQuizBtn">${r.passed ? (ar ? `ادخل المستوى ${unlockedLv}` : `Enter Level ${unlockedLv}`) : (ar ? `متابعة في المستوى ${unlockedLv}` : `Continue Level ${unlockedLv}`)}</button>
            </div>
            <div class="quiz-ring" style="--pct:${r.scorePct};" data-label="${r.scorePct}%"></div>
          </div>

          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'التوبيكس اللي محتاجة مذاكرة' : 'Topics Needing Practice'}</h3>
            ${(r.weakTopics || []).map(w => `
              <div class="bar-row">
                <div class="bar-top"><span>${escapeHtml(w.topic)}</span><strong>${ar ? `${w.errorPct}% غلط` : `${w.errorPct}% error`}</strong></div>
                <div class="progress-track"><div class="progress-fill" style="width:${w.errorPct}%; background:${w.errorPct >= 50 ? 'var(--danger-text)' : '#f48c24'};"></div></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel">
          <h3 class="settings-card-title">${ar ? 'تقرير الذكاء الاصطناعي' : 'AI Diagnostic Report'}</h3>
          ${Array.isArray(r.levelBreakdown) && r.levelBreakdown.length ? `
            <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
              ${r.levelBreakdown.map(b => `<span class="${b.pct >= 50 ? 'pill-ok' : 'pill-warn'}">${ar ? `المستوى ${b.level}: ${b.pct}%` : `Level ${b.level}: ${b.pct}%`}</span>`).join('')}
            </div>
          ` : ''}
          <p style="line-height:1.8; margin-bottom:0;">${escapeHtml(reportText)}</p>
        </div>
      `;

      document.getElementById('enterLevelAfterQuizBtn')?.addEventListener('click', () => {
        state.level = unlockedLv;
        localStorage.setItem('judge_student_level', String(unlockedLv));
        navigate('level-map');
      });
      return;
    }

    if (pageKey === 'contests') {
      const data = await apiFetch('/api/v1/contests');
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      const now = Date.now();
      const parseStart = (c) => {
        const d = c.startDate || c.date;
        const t = c.startTime || c.time || '00:00';
        const ms = d ? Date.parse(`${d}T${t}:00`) : NaN;
        return Number.isNaN(ms) ? null : ms;
      };
      const parseEnd = (c) => {
        const d = c.endDate || c.date;
        const t = c.endTime || '';
        const ms = (d && t) ? Date.parse(`${d}T${t}:00`) : NaN;
        return Number.isNaN(ms) ? null : ms;
      };
      const isContestEnded = (c) => {
        if (c.status === 'ended') return true;
        if (c.status === 'draft') return false;
        const eMs = parseEnd(c);
        return eMs !== null && now >= eMs;
      };
      const formatLeft = (ms) => {
        if (ms === null || ms <= 0) return ar ? 'انتهت' : 'Ended';
        const totalSec = Math.floor(ms / 1000);
        const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
        const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
        const s = String(totalSec % 60).padStart(2, '0');
        return ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
      };
      const liveList = data.contests.filter(c => {
        if (c.status !== 'open' || isContestEnded(c)) return false;
        const sMs = parseStart(c);
        return c.isRegistered && (sMs === null || sMs <= now);
      });
      const upcomingList = data.contests.filter(c => {
        if (isContestEnded(c)) return false;
        if (c.status === 'draft') return true;
        const sMs = parseStart(c);
        return !c.isRegistered || (sMs !== null && sMs > now);
      });
      const pastList = data.contests.filter(c => isContestEnded(c));
      markContestsSeen([...liveList, ...upcomingList].map(c => c.id));
      state.hasActiveContest = false;
      updateContestNavDot();
      if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();

      container.innerHTML = `
        <div class="page-header">
          <div>
            <span class="section-chip">${ar ? 'المنافسات' : 'Competitions'}</span>
            <h1 class="page-title">${ar ? 'الهاكاثون' : 'Hackathons & Contests'}</h1>
          </div>
        </div>

        <div class="two-col-equal" style="margin-bottom:16px;">
          ${(liveList.length || upcomingList.length) ? `
            ${liveList.map(c => {
              const eMs = parseEnd(c);
              const leftTxt = eMs !== null ? formatLeft(eMs - now) : (ar ? 'جارية الآن' : 'Active');
              return `
              <div class="panel" style="margin-bottom:0; border:1.5px solid rgba(13,122,74,0.28); border-top:4px solid var(--primary); box-shadow:0 4px 14px rgba(13,122,74,0.06);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                  <span class="pill-ok">${ar ? 'جاري الآن' : 'Live Now'}</span>
                </div>
                <h3 class="settings-card-title" style="margin-bottom:4px;">${escapeHtml(ar ? c.title : (c.titleEn || c.title))}</h3>
                <p class="page-subtitle" style="margin-bottom:14px;">${escapeHtml(formatContestLevel(c.level, ar))} • ${(c.problems || []).length} ${ar ? 'مسائل' : 'problems'}</p>
                <button type="button" class="btn-primary enter-live-cnt-btn" data-id="${c.id}">${ar ? 'ادخل المسابقة' : 'Enter Contest'}</button>
              </div>`;
            }).join('')}

            ${upcomingList.map(c => {
              const sMs = parseStart(c);
              const alreadyStarted = c.status === 'open' && sMs !== null && now >= sMs;
              return `
              <div class="panel" style="margin-bottom:0; border:1.5px solid rgba(13,122,74,0.28); border-top:4px solid var(--primary); box-shadow:0 4px 14px rgba(13,122,74,0.06);">
                <div style="margin-bottom:10px;"><span class="${alreadyStarted ? 'pill-warn' : 'prob-level-pill'}">${alreadyStarted ? (ar ? 'بدأت بالفعل' : 'Already Started') : (ar ? 'قادمة' : 'Upcoming')}</span></div>
                <h3 class="settings-card-title" style="margin-bottom:4px;">${escapeHtml(ar ? c.title : (c.titleEn || c.title))}</h3>
                <p class="page-subtitle" style="margin-bottom:14px;">${escapeHtml(c.date)} • ${c.registered} / ${c.capacity} ${ar ? 'مقعد' : 'seats'}</p>
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                  ${alreadyStarted && !c.isRegistered ? `
                    <span class="pill-neutral">${ar ? 'انتهى وقت التسجيل (بدأت المسابقة)' : 'Registration closed (contest started)'}</span>
                  ` : `
                    <button type="button" class="${c.isRegistered ? 'btn-outline' : 'btn-primary'} book-cnt-btn" data-id="${c.id}" ${c.isRegistered ? 'disabled' : ''}>
                      ${c.isRegistered ? (ar ? 'تم حجز مقعدك ✓' : 'Seat Reserved ✓') : (ar ? 'احجز مقعدي' : 'Reserve Seat')}
                    </button>
                  `}
                  ${c.isRegistered ? (() => {
                    const diffMs = sMs !== null ? (sMs - now) : null;
                    if (c.canCancel) {
                      return `<button type="button" class="btn-outline cancel-cnt-btn" data-id="${c.id}" style="color:var(--danger-text); border-color:var(--danger-text);">${ar ? 'إلغاء الحجز' : 'Cancel Reservation'}</button>`;
                    }
                    if (diffMs !== null && diffMs <= 0) {
                      return `<span style="font-size:0.78rem; color:var(--text-muted);">${ar ? 'بدأت المسابقة بالفعل' : 'Contest already started'}</span>`;
                    }
                    if (diffMs !== null && diffMs < 3600000) {
                      const minsLeft = Math.max(1, Math.ceil(diffMs / 60000));
                      return `<span style="font-size:0.78rem; color:var(--text-muted);">${ar ? `لا يمكن الإلغاء (تبدأ خلال ${minsLeft} دقيقة)` : `Cancellation locked (starts in ${minsLeft}m)`}</span>`;
                    }
                    const hrsLeft = diffMs !== null ? Math.max(1, Math.ceil(diffMs / 3600000)) : null;
                    return `<span style="font-size:0.78rem; color:var(--text-muted);">${ar ? (hrsLeft ? `لا يمكن الإلغاء (تبدأ خلال ${hrsLeft} ساعة)` : 'لا يمكن الإلغاء قبل الهاكاثون بأقل من 24 ساعة') : (hrsLeft ? `Cancellation locked (starts in ${hrsLeft}h)` : 'Cancellation locked within 24h')}</span>`;
                  })() : ''}
                </div>
              </div>`;
            }).join('')}
          ` : `
            <div class="panel" style="grid-column:1 / -1; margin-bottom:0;">
              <p class="field-hint" style="margin:0;">${ar ? 'لا توجد مسابقات أو هاكاثونات متاحة حالياً.' : 'No live or upcoming hackathons/contests available yet.'}</p>
            </div>
          `}
        </div>

        <div class="panel" style="overflow-x:auto;">
          <h3 class="settings-card-title">${ar ? 'المسابقات السابقة' : 'Past Contests'}</h3>
          ${pastList.length ? `
            <table class="data-table">
              <thead>
                <tr>
                  <th>${ar ? 'المسابقة' : 'Contest'}</th>
                  <th>${ar ? 'التاريخ' : 'Date'}</th>
                  <th>${ar ? 'ترتيبك' : 'Your Rank'}</th>
                  <th>${ar ? 'حليت' : 'Solved'}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${pastList.map(c => `
                  <tr>
                    <td><strong>${escapeHtml(ar ? c.title : (c.titleEn || c.title))}</strong></td>
                    <td>${escapeHtml(c.date)}</td>
                    <td>${c.isRegistered ? (c.myRank ? `${c.myRank} ${ar ? 'من' : 'of'} ${c.participants || c.registered || 1}` : '—') : (ar ? 'لم يشارك' : 'Not registered')}</td>
                    <td>${c.isRegistered ? `${c.mySolved ?? 0} ${ar ? 'من' : 'of'} ${(c.problems || []).length}` : '—'}</td>
                    <td><button type="button" class="prob-action-link view-past-cnt-btn" data-id="${c.id}">${ar ? 'تفاصيل' : 'Details'}</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : `<p class="field-hint">${ar ? 'لا توجد مسابقات سابقة مسجلة بعد.' : 'No past contests recorded yet.'}</p>`}
        </div>
      `;

      container.querySelectorAll('.enter-live-cnt-btn').forEach(b => {
        b.addEventListener('click', () => {
          state.contestId = b.dataset.id;
          state.contestProblemCode = null;
          state.contestScoreboardView = false;
          navigate('contest-live');
        });
      });
      container.querySelectorAll('.book-cnt-btn').forEach(b => {
        b.addEventListener('click', async () => {
          await apiFetch(`/api/v1/contests/${b.dataset.id}/register`, { method: 'POST' });
          renderStudentPage('contests');
        });
      });
      container.querySelectorAll('.cancel-cnt-btn').forEach(b => {
        b.addEventListener('click', async () => {
          try {
            await apiFetch(`/api/v1/contests/${b.dataset.id}/register`, { method: 'DELETE' });
            renderStudentPage('contests');
          } catch (err) {
            alert(err.message || (ar ? 'تعذر إلغاء الحجز.' : 'Could not cancel reservation.'));
          }
        });
      });
      container.querySelectorAll('.view-past-cnt-btn').forEach(b => {
        b.addEventListener('click', () => {
          state.contestId = b.dataset.id;
          navigate('contest-past');
        });
      });
      return;
    }

    if (pageKey === 'contest-live') {
      const data = await apiFetch('/api/v1/contests');
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      const contest = data.contests.find(c => c.id === state.contestId) || data.contests[0];
      const probs = contest.problems || [];
      const activeProb = state.contestProblemCode
        ? probs.find(p => p.code === state.contestProblemCode) || null
        : null;
      const endMs = contest.endAtIso
        ? Date.parse(contest.endAtIso)
        : ((contest.endDate || contest.date) && contest.endTime
            ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`)
            : NaN);
      const isContestEnded = contest.status === 'ended' || (!Number.isNaN(endMs) && Date.now() >= endMs);
      let liveLeftTxt = isContestEnded ? (ar ? 'انتهت' : 'Ended') : (ar ? 'جارية الآن' : 'Live Now');
      if (!isContestEnded && !Number.isNaN(endMs)) {
        const diff = endMs - Date.now();
        if (diff <= 0) {
          liveLeftTxt = ar ? 'انتهت' : 'Ended';
        } else {
          const sec = Math.floor(diff / 1000);
          const h = String(Math.floor(sec / 3600)).padStart(2, '0');
          const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
          const s = String(sec % 60).padStart(2, '0');
          liveLeftTxt = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
        }
      }

      const standingsData = await apiFetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`).catch(() => ({ rows: [], problems: probs }));

      function buildScoreboardHtml(sb) {
        return buildContestScoreboardPanelHtml(sb, probs, isContestEnded, ar);
      }

      const visibleExamples = activeProb
        ? ((activeProb.testCases && activeProb.testCases.length)
            ? activeProb.testCases.filter(tc => tc.visible)
            : ((activeProb.inputSpec || activeProb.outputSpec) ? [{ index: 1, input: activeProb.inputSpec || '', expected: activeProb.outputSpec || '' }] : []))
        : [];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <button type="button" class="back-link-btn" id="backToContestsBtn">${ar ? '← المسابقات' : '← Contests'}</button>
            <h1 class="page-title">${escapeHtml(ar ? contest.title : (contest.titleEn || contest.title))}</h1>
            <p class="page-subtitle">${escapeHtml(formatContestLevel(contest.level, ar))}</p>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            ${(activeProb || state.contestScoreboardView) ? `<button type="button" class="btn-outline" id="toggleContestScoreboardBtn">${state.contestScoreboardView ? (ar ? '← العودة للمسائل' : '← Back to Problems') : (ar ? 'عرض لوحة النتائج' : 'View Scoreboard')}</button>` : ''}
            <span class="pill-warn" id="contestLiveCountdown">${escapeHtml(liveLeftTxt)}</span>
          </div>
        </div>

        ${state.contestScoreboardView ? `
          <div id="liveContestScoreboardWrap" style="margin-bottom:16px;">
            ${buildScoreboardHtml(standingsData)}
          </div>
        ` : activeProb ? `
          <div class="panel" style="margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
              <div>
                <button type="button" class="back-link-btn" id="closeContestProbBtn">${ar ? '← العودة لقائمة مسائل المسابقة' : '← Back to Contest Problems'}</button>
                <h2 style="margin:4px 0 0;" dir="ltr">${escapeHtml(activeProb.code)}: ${escapeHtml(activeProb.title)}</h2>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <span class="pill-neutral">${activeProb.timeLimit || 1000} ms • ${activeProb.memoryLimit || 256} MB</span>
                <span class="pill-neutral">${ar ? 'وضع المسابقة (بدون تلميحات أو ترجمة)' : 'Contest Mode (No Hints / No Translation)'}</span>
              </div>
            </div>

            <div dir="ltr" style="text-align:left; margin-bottom:16px;">
              <h3 class="settings-card-title" style="margin-bottom:6px;">Problem Statement</h3>
              <p style="line-height:1.8; margin-bottom:12px;">${escapeHtml(activeProb.desc || activeProb.description || '')}</p>
              ${activeProb.inputSpec ? `<h4 style="margin:10px 0 4px;">Input</h4><p class="page-subtitle" style="line-height:1.7;">${escapeHtml(activeProb.inputSpec)}</p>` : ''}
              ${activeProb.outputSpec ? `<h4 style="margin:10px 0 4px;">Output</h4><p class="page-subtitle" style="line-height:1.7;">${escapeHtml(activeProb.outputSpec)}</p>` : ''}
              ${activeProb.constraints ? `<h4 style="margin:10px 0 4px;">Constraints</h4><p class="page-subtitle" style="line-height:1.7;">${escapeHtml(activeProb.constraints)}</p>` : ''}

              ${visibleExamples.length ? `
                <h4 style="margin:14px 0 8px;">Examples</h4>
                <div style="display:grid; gap:10px;">
                  ${visibleExamples.map((ex, i) => `
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:10px; border:1px solid var(--border); border-radius:10px; background:var(--surface-soft);">
                      <div>
                        <div class="field-hint" style="margin-bottom:4px;">Input ${i + 1}</div>
                        <pre style="margin:0; font-size:0.84rem; white-space:pre-wrap;">${escapeHtml(ex.input || '')}</pre>
                      </div>
                      <div>
                        <div class="field-hint" style="margin-bottom:4px;">Output ${i + 1}</div>
                        <pre style="margin:0; font-size:0.84rem; white-space:pre-wrap;">${escapeHtml(ex.expected || '')}</pre>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            ${isContestEnded ? `
              <div class="panel" style="margin:0; background:var(--surface-soft); border-style:dashed;">
                <p style="margin:0; font-weight:700; color:var(--text-muted);">${ar ? 'انتهت المسابقة — يمكنك استعراض المسائل ومحاولاتك السابقة فقط، ولا يمكن رفع حلول جديدة.' : 'Contest has ended — you can read problems and view your past submissions, but new submissions are closed.'}</p>
              </div>
            ` : `
            <form id="contestInlineSubmitForm" class="settings-stack">
              <div class="form-group">
                <label for="cntInlineFile">${ar ? 'ارفع ملف الحل أو الصق الكود بالأسفل:' : 'Upload solution file or paste code below:'}</label>
                <input type="file" id="cntInlineFile" accept=".cpp,.c,.py,.java" />
              </div>
              <div class="form-group">
                <textarea id="cntInlineCode" rows="6" class="code-block-dark" placeholder="// C++ / Python / Java code..."></textarea>
              </div>
              <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                <select id="cntInlineLang" style="padding:6px 10px;">
                  <option value="C++">C++</option>
                  <option value="C">C</option>
                  <option value="Python">Python</option>
                  <option value="Java">Java</option>
                </select>
                <button type="submit" class="btn-primary">${ar ? 'إرسال الحل في المسابقة' : 'Submit Contest Solution'}</button>
                <span id="cntInlineMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
              </div>
            </form>
            `}

            ${(() => {
              const probSubs = (contest.mySubmissions || []).filter(s =>
                s.problemCode === activeProb.code
                || s.problemId === activeProb.problemId
                || s.problemId === `${contest.id}-${activeProb.code}`
              );
              return `
                <div style="margin-top:20px; border-top:1px solid var(--border); padding-top:16px; overflow-x:auto;">
                  <h3 class="settings-card-title" style="margin-bottom:10px;">${ar ? 'محاولاتي' : 'My Submissions'}</h3>
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>${ar ? 'النتيجة' : 'Verdict'}</th>
                        <th>${ar ? 'اللغة' : 'Language'}</th>
                        <th>${ar ? 'الوقت' : 'Time'}</th>
                        <th>${ar ? 'التاريخ' : 'Submitted'}</th>
                      </tr>
                    </thead>
                    <tbody id="cntProbSubsBody">
                      ${probSubs.length ? probSubs.map(s => {
                        const cls = s.verdict === 'AC' ? 'pill-ok' : (s.verdict === 'TLE' ? 'pill-warn' : 'pill-danger');
                        const dt = s.createdAt ? new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                        return `<tr><td><span class="${cls}">${escapeHtml(s.verdict)}</span></td><td>${escapeHtml(s.language || '—')}</td><td>${s.runtimeMs ?? 0} ms</td><td>${escapeHtml(dt)}</td></tr>`;
                      }).join('') : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">${ar ? 'لم تقم بأي محاولات لهذه المسألة بعد.' : 'No submissions for this problem yet.'}</td></tr>`}
                    </tbody>
                  </table>
                </div>
              `;
            })()}
          </div>
        ` : `
          <div class="two-col-equal" style="margin-bottom:16px;">
            <div class="panel" style="margin-bottom:0; border:1.5px solid rgba(13,122,74,0.28); border-top:4px solid var(--primary); box-shadow:0 4px 14px rgba(13,122,74,0.06);">
              <h3 class="settings-card-title">${ar ? 'المسائل' : 'Problems'}</h3>
              ${probs.map((pr) => {
                const st = (contest.myProblemStatus && contest.myProblemStatus[pr.code]) || 'new';
                const pillCls = st === 'solved' ? 'pill-ok' : st === 'attempted' ? 'pill-warn' : 'pill-neutral';
                const pillLbl = st === 'solved' ? (ar ? 'محلولة' : 'Solved') : st === 'attempted' ? (ar ? 'محاولة' : 'Attempted') : (ar ? 'جديدة' : 'New');
                return `
                <div class="resource-row clickable-row live-cnt-prob" data-code="${escapeHtml(pr.code)}" data-pid="${pr.problemId || `${contest.id}-${pr.code}`}">
                  <strong>${escapeHtml(pr.code)}: ${escapeHtml(pr.title)}</strong>
                  <span class="${pillCls}">${pillLbl}</span>
                </div>`;
              }).join('')}
            </div>

            <div id="liveContestScoreboardWrap">
              ${buildScoreboardHtml(standingsData)}
            </div>
          </div>
        `}

        ${(contest.isRegistered && !activeProb && !state.contestScoreboardView) ? (() => {
          const myQs = (contest.questions || []).filter(q => !state.userId || q.userId === state.userId || q.audience === 'all');
          return `
            <div class="panel">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
                <h3 class="settings-card-title" style="margin:0;">${ar ? 'الأسئلة وردود الحكم' : 'Questions & Judge Replies'}</h3>
                <span class="pill-neutral">${myQs.length}</span>
              </div>
              ${myQs.length ? `
                <div class="settings-stack">
                  ${myQs.map(q => {
                    const pObj = probs.find(pr => pr.code === q.problem);
                    const pLabel = q.problem === 'General'
                      ? (ar ? 'تنويه عام من الحكم' : 'General Judge Announcement')
                      : `${q.problem}${pObj ? `: ${pObj.title}` : (q.problemTitle ? `: ${q.problemTitle}` : '')}`;
                    return `
                      <div style="padding:12px 14px; border:1px solid var(--border); border-radius:12px; background:var(--surface-soft);">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                          <strong>${escapeHtml(pLabel)}</strong>
                          <span class="${q.answered ? 'pill-ok' : 'pill-warn'}">${q.isAnnouncement ? (ar ? 'تنويه عام' : 'Announcement') : q.edited ? (ar ? 'تم تعديل الرد' : 'Reply Edited') : (q.answered ? (ar ? 'تم الرد' : 'Answered') : (ar ? 'بانتظار الرد' : 'Pending'))}</span>
                        </div>
                        ${q.question ? `<p style="margin:0 0 6px; font-weight:600;">${ar ? 'السؤال:' : 'Q:'} ${escapeHtml(q.question)}</p>` : ''}
                        ${q.answered ? `<p style="margin:0; color:var(--primary); font-weight:700; ${q.question ? 'padding-top:6px; border-top:1px dashed var(--border);' : ''}">${q.isAnnouncement ? (ar ? 'التعليق:' : 'Note:') : (ar ? 'رد الحكم:' : 'Judge Reply:')} ${escapeHtml(q.reply)}</p>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `<p class="field-hint" style="margin:0;">${ar ? 'لم ترسل أي أسئلة للحكم بعد.' : 'No questions sent to the judge yet.'}</p>`}
            </div>
          `;
        })() : ''}

        ${(contest.isRegistered && activeProb && !state.contestScoreboardView) ? `
          <div class="panel">
            <h3 class="settings-card-title">${isContestEnded ? (ar ? 'ردود الحكم' : 'Judge Replies') : (ar ? 'اسأل الحكم' : 'Ask the Judge')}</h3>
            ${!isContestEnded ? `
            <form id="askJudgeForm" class="settings-stack" style="margin-bottom:16px;">
              <div class="form-group">
                <label for="askProbCode">${ar ? 'المسألة' : 'Problem'}</label>
                <select id="askProbCode">
                  ${probs.map(pr => `<option value="${escapeHtml(pr.code)}" ${activeProb && activeProb.code === pr.code ? 'selected' : ''}>${escapeHtml(pr.code)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label for="askQuestionText">${ar ? 'سؤالك' : 'Your Question'}</label>
                <textarea id="askQuestionText" rows="3" required placeholder="${ar ? 'اكتب سؤالك عن المسألة' : 'Write your question about the problem'}"></textarea>
              </div>
              <button type="submit" class="btn-primary" style="align-self:flex-start;">${ar ? 'إرسال السؤال' : 'Send Question'}</button>
            </form>

            <h4 style="margin-bottom:8px;">${ar ? 'ردود الحكم' : 'Judge Replies'}</h4>
            ` : ''}
            ${(contest.questions || []).filter(q => !state.userId || q.userId === state.userId || q.audience === 'all').map(q => `
              <div class="resource-row">
                <span><strong>${escapeHtml(q.problem === 'General' ? (ar ? 'عام' : 'General') : q.problem)}:</strong> ${escapeHtml(q.question || (ar ? 'تنويه من الحكم' : 'Judge Note'))}</span>
                <span class="${q.answered ? 'pill-ok' : 'pill-warn'}">${q.answered ? `${ar ? 'الرد:' : 'Reply:'} ${escapeHtml(q.reply)}` : (ar ? 'بانتظار الرد' : 'Pending')}</span>
              </div>
            `).join('') || `<p class="field-hint">${ar ? 'لا توجد أسئلة بعد.' : 'No questions yet.'}</p>`}
          </div>
        ` : ''}
      `;

      window.__refreshLiveStandings = async () => {
        if (isContestEnded || (standingsData && standingsData.frozen)) return;
        const wrap = document.getElementById('liveContestScoreboardWrap');
        if (!wrap || currentPage !== 'contest-live') return;
        try {
          const fresh = await apiFetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`);
          if (currentPage === 'contest-live' && document.getElementById('liveContestScoreboardWrap')) {
            document.getElementById('liveContestScoreboardWrap').innerHTML = buildScoreboardHtml(fresh);
          }
        } catch (_) {}
      };
      if (window.__contestStandingsTimer) { clearInterval(window.__contestStandingsTimer); window.__contestStandingsTimer = null; }

      if (window.__contestTabGuardHandler) {
        document.removeEventListener('visibilitychange', window.__contestTabGuardHandler);
        window.__contestTabGuardHandler = null;
      }
      if (!isContestEnded && contest.isRegistered) {
        let tabWarnCount = 0;
        window.__contestTabGuardHandler = () => {
          if (currentPage !== 'contest-live' || !document.hidden) return;
          tabWarnCount++;
          try {
            fetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/tab-switch`, {
              method: 'POST',
              credentials: 'include',
              keepalive: true
            }).catch(() => {});
          } catch (_) {}
          const oldW = document.getElementById('jcTabGuardModal');
          if (oldW) oldW.remove();
          const wm = document.createElement('div');
          wm.id = 'jcTabGuardModal';
          wm.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.65); z-index:10000; display:flex; align-items:center; justify-content:center; padding:16px;';
          wm.innerHTML = `
            <div class="panel" style="max-width:420px; width:100%; border-top:4px solid #dc2626; text-align:center;">
              <h3 class="settings-card-title" style="color:#dc2626; margin-bottom:8px;">${ar ? 'تحذير: الخروج من تبويب المسابقة' : 'Warning: Left Contest Tab'}</h3>
              <p class="page-subtitle" style="line-height:1.7; margin-bottom:14px;">
                ${ar ? `تم رصد خروجك من صفحة المسابقة (تنبيه رقم ${tabWarnCount}). يُمنع فتح تبويبات خارجية أثناء المسابقة وقد يتم إبلاغ الإدارة.` : `Leaving the contest tab was detected (Warning #${tabWarnCount}). External tabs are not allowed during the contest.`}
              </p>
              <button type="button" class="btn-primary" id="closeTabGuardBtn">${ar ? 'فهمت، العودة للمسابقة' : 'Understood, Return'}</button>
            </div>
          `;
          document.body.appendChild(wm);
          wm.querySelector('#closeTabGuardBtn')?.addEventListener('click', () => wm.remove());
        };
        document.addEventListener('visibilitychange', window.__contestTabGuardHandler);
      }

      if (window.__contestClockTimer) { clearInterval(window.__contestClockTimer); window.__contestClockTimer = null; }
      if (!isContestEnded && !Number.isNaN(endMs)) {
        window.__contestClockTimer = setInterval(() => {
          const el = document.getElementById('contestLiveCountdown');
          if (!el || currentPage !== 'contest-live') {
            clearInterval(window.__contestClockTimer);
            window.__contestClockTimer = null;
            return;
          }
          const diff = endMs - Date.now();
          if (diff <= 0) {
            el.textContent = ar ? 'انتهت' : 'Ended';
            clearInterval(window.__contestClockTimer);
            window.__contestClockTimer = null;
            if (window.__contestStandingsTimer) { clearInterval(window.__contestStandingsTimer); window.__contestStandingsTimer = null; }
            renderStudentPage('contest-live');
            return;
          }
          const sec = Math.floor(diff / 1000);
          const h = String(Math.floor(sec / 3600)).padStart(2, '0');
          const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
          const s = String(sec % 60).padStart(2, '0');
          el.textContent = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
        }, 1000);
      }

      if (window.__contestSyncTimer) { clearInterval(window.__contestSyncTimer); window.__contestSyncTimer = null; }
      window.__seenJudgeReplyIds = window.__seenJudgeReplyIds || new Set(
        (contest.questions || []).filter(q => q.answered && (q.audience === 'all' || q.userId === state.userId)).map(q => `${q.id}:${q.repliedAt || ''}`)
      );
      if (!isContestEnded) {
        window.__contestSyncTimer = setInterval(async () => {
          if (currentPage !== 'contest-live') {
            clearInterval(window.__contestSyncTimer);
            window.__contestSyncTimer = null;
            return;
          }
          try {
            const syncRes = await apiFetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/questions/sync`);
            const qs = Array.isArray(syncRes?.questions) ? syncRes.questions : [];
            for (const q of qs) {
              const seenKey = q && q.id ? `${q.id}:${q.repliedAt || ''}` : '';
              if (q && q.id && q.answered && !window.__seenJudgeReplyIds.has(seenKey)) {
                window.__seenJudgeReplyIds.add(seenKey);
                showJudgeReplyModal(q);
                renderStudentPage('contest-live');
                break;
              }
            }
          } catch (_) {}
        }, 4000);
      }

      document.getElementById('toggleContestScoreboardBtn')?.addEventListener('click', () => {
        if (state.contestScoreboardView) {
          state.contestScoreboardView = false;
          state.contestProblemCode = null;
        } else {
          state.contestScoreboardView = true;
        }
        try { history.pushState({ page: 'contest-live', contestId: state.contestId, problemCode: state.contestProblemCode, scoreboard: state.contestScoreboardView }, '', '#contest-live'); } catch (_) {}
        renderStudentPage('contest-live');
      });
      document.getElementById('backToContestsBtn')?.addEventListener('click', () => {
        state.contestProblemCode = null;
        state.contestScoreboardView = false;
        navigate('contests');
      });
      document.getElementById('closeContestProbBtn')?.addEventListener('click', () => {
        state.contestProblemCode = null;
        state.contestScoreboardView = false;
        renderStudentPage('contest-live');
      });
      document.getElementById('cntInlineFile')?.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const ext = f.name.split('.').pop().toLowerCase();
        const detected = ext === 'py' ? 'Python' : ext === 'java' ? 'Java' : ext === 'c' ? 'C' : 'C++';
        const cntLang = document.getElementById('cntInlineLang');
        if (cntLang) cntLang.value = detected;
        const r = new FileReader();
        r.onload = () => { document.getElementById('cntInlineCode').value = String(r.result || ''); };
        r.readAsText(f);
      });
      document.getElementById('cntInlineCode')?.addEventListener('input', (e) => {
        const detected = detectLanguageFromCode(e.target.value);
        const cntLang = document.getElementById('cntInlineLang');
        if (detected && cntLang && Array.from(cntLang.options).some(o => o.value === detected)) {
          cntLang.value = detected;
        }
      });
      document.getElementById('contestInlineSubmitForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const codeText = document.getElementById('cntInlineCode').value;
        const lang = document.getElementById('cntInlineLang').value;
        const file = document.getElementById('cntInlineFile')?.files?.[0];
        const msgEl = document.getElementById('cntInlineMsg');
        const expBox = document.getElementById('cntInlineExplainBox');
        const valErr = validateStudentCodeInput(codeText, file ? file.name : '', lang, ar);
        if (valErr) {
          if (msgEl) { msgEl.style.color = 'var(--danger-text)'; msgEl.textContent = valErr; }
          if (expBox) expBox.style.display = 'none';
          return;
        }
        try {
          const res = await apiFetch('/api/v1/submissions', {
            method: 'POST',
            body: JSON.stringify({
              problemId: activeProb?.problemId || `${contest.id}-${activeProb?.code || 'A'}`,
              problemCode: activeProb?.code || '',
              contestId: contest.id,
              language: lang,
              filename: file ? file.name : '',
              sourceCode: codeText
            })
          });
          const codeBoxEl = document.getElementById('cntInlineCode');
          const fileBoxEl = document.getElementById('cntInlineFile');
          if (codeBoxEl) codeBoxEl.value = '';
          if (fileBoxEl) fileBoxEl.value = '';
          if (msgEl && res.submission) {
            const v = res.submission.verdict;
            const shortNames = {
              AC: 'Accepted (AC)',
              WA: 'Wrong Answer (WA)',
              RE: 'Runtime Error (RE)',
              TLE: 'Time Limit Exceeded (TLE)',
              CE: 'Compilation Error (CE)'
            };
            msgEl.style.color = v === 'AC' ? 'var(--primary)' : 'var(--danger-text)';
            msgEl.textContent = `${shortNames[v] || v} (${res.submission.runtimeMs ?? 0} ms)`;

            const subsBody = document.getElementById('cntProbSubsBody');
            if (subsBody) {
              const cls = v === 'AC' ? 'pill-ok' : (v === 'TLE' ? 'pill-warn' : 'pill-danger');
              const dt = res.submission.createdAt ? new Date(res.submission.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
              const newRow = `<tr><td><span class="${cls}">${escapeHtml(v)}</span></td><td>${escapeHtml(res.submission.language || lang)}</td><td>${res.submission.runtimeMs ?? 0} ms</td><td>${escapeHtml(dt)}</td></tr>`;
              if (subsBody.querySelector('td[colspan="4"]')) subsBody.innerHTML = newRow;
              else subsBody.insertAdjacentHTML('afterbegin', newRow);
            }
          }
        } catch (err) {
          if (msgEl) { msgEl.style.color = 'var(--danger-text)'; msgEl.textContent = err.message; }
        }
      });
      container.querySelectorAll('.live-cnt-prob').forEach(r => {
        r.addEventListener('click', () => {
          state.contestProblemCode = r.dataset.code;
          state.contestScoreboardView = false;
          try { history.pushState({ page: 'contest-live', contestId: state.contestId, problemCode: r.dataset.code, scoreboard: false }, '', '#contest-live'); } catch (_) {}
          renderStudentPage('contest-live');
        });
      });
      document.getElementById('askJudgeForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        await apiFetch(`/api/v1/contests/${contest.id}/questions`, {
          method: 'POST',
          body: JSON.stringify({
            problem: document.getElementById('askProbCode').value,
            question: document.getElementById('askQuestionText').value
          })
        });
        renderStudentPage('contest-live');
      });
      return;
    }

    if (pageKey === 'contest-past') {
      const data = await apiFetch('/api/v1/contests');
      if (mySeq !== renderSeq || currentPage !== pageKey) return;
      const contest = data.contests.find(c => c.id === state.contestId) || data.contests[data.contests.length - 1];
      const probs = contest.problems || [];
      const standingsData = await apiFetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`).catch(() => ({ rows: [], problems: probs }));

      container.innerHTML = `
        <div class="page-header">
          <div>
            <button type="button" class="back-link-btn" id="backToContestsPastBtn">${ar ? 'الرجوع للمسابقات' : 'Back to Contests'}</button>
            <h1 class="page-title">${escapeHtml(ar ? contest.title : (contest.titleEn || contest.title))}</h1>
            <p class="page-subtitle">${escapeHtml(contest.date || '')} • ${escapeHtml(formatContestLevel(contest.level, ar))}</p>
          </div>
        </div>

        ${contest.isRegistered ? `
          <div class="student-kpis-grid">
            <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'ترتيبك' : 'Your Rank'}</span><strong class="student-kpi-val">${contest.myRank ? `${contest.myRank} ${ar ? 'من' : 'of'} ${contest.participants || contest.registered || 1}` : '—'}</strong></div>
            <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'حليت' : 'Solved'}</span><strong class="student-kpi-val">${contest.mySolved ?? 0} ${ar ? 'من' : 'of'} ${probs.length}</strong></div>
            <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'الوقت الكلي' : 'Total Time'}</span><strong class="student-kpi-val">${contest.myTime ? `${contest.myTime} ${ar ? 'دقيقة' : 'mins'}` : '—'}</strong></div>
          </div>
        ` : ''}

        <div style="margin-bottom:16px;">
          ${buildContestScoreboardPanelHtml(standingsData, probs, true, ar)}
        </div>

        <div class="panel" style="overflow-x:auto;">
          <h3 class="settings-card-title">${ar ? 'أسئلة المسابقة' : 'Contest Problems'}</h3>
          ${probs.length ? `
            <div class="settings-stack">
              ${probs.map(pr => `
                <div class="resource-row clickable-row past-cnt-prob" data-code="${escapeHtml(pr.code)}" style="padding:12px 14px; border:1px solid var(--border); border-radius:12px; background:var(--surface-soft);">
                  <div>
                    <strong style="font-size:1rem;">${escapeHtml(pr.code)}: ${escapeHtml(pr.title)}</strong>
                    ${(pr.desc || pr.description) ? `<p class="page-subtitle" style="margin:6px 0 0; line-height:1.6;">${escapeHtml(pr.desc || pr.description)}</p>` : ''}
                  </div>
                  <span class="prob-action-link">${ar ? 'عرض المسألة' : 'View Problem'}</span>
                </div>
              `).join('')}
            </div>
          ` : `<p class="field-hint">${ar ? 'لا توجد مسائل مضافة في هذه المسابقة.' : 'No problems listed in this contest.'}</p>`}
        </div>
      `;

      container.querySelectorAll('.past-cnt-prob').forEach(row => {
        row.addEventListener('click', () => {
          state.contestId = contest.id;
          state.contestProblemCode = row.dataset.code;
          state.contestScoreboardView = false;
          navigate('contest-live');
        });
      });
      document.getElementById('backToContestsPastBtn')?.addEventListener('click', () => navigate('contests'));
      return;
    }

    if (pageKey === 'leaderboard') {
      const data = await apiFetch(`/api/v1/leaderboard?scope=${state.lbScope}`);
      const p1 = data.podium[0];
      const p2 = data.podium[1];
      const p3 = data.podium[2];

      container.innerHTML = `
        <div class="page-header">
          <div>
            <span class="section-chip">${ar ? 'الترتيب' : 'Leaderboard'}</span>
            <h1 class="page-title">${ar ? 'ترتيب الكلية' : 'College Leaderboard'}</h1>
          </div>
          <div class="filter-pills-row" style="margin:0;">
            <button type="button" class="filter-pill-btn ${state.lbScope === 'level' ? 'active' : ''}" data-scope="level">${ar ? `مستواي: المستوى ${data.myLevel}` : `My Level: ${data.myLevel}`}</button>
            <button type="button" class="filter-pill-btn ${state.lbScope === 'all' ? 'active' : ''}" data-scope="all">${ar ? 'كل المستويات' : 'All Levels'}</button>
          </div>
        </div>

        <div class="panel" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <span class="field-hint">${ar ? 'ترتيبك الحالي' : 'Your Current Rank'}</span>
            <h2 style="font-size:1.5rem; font-weight:800;">${data.myRank} ${ar ? 'من' : 'of'} ${data.totalStudents}</h2>
          </div>
          <span class="pill-ok">${data.pointsNeeded > 0 ? (ar ? `ناقصك ${data.pointsNeeded} نقطة علشان تطلع المركز الأعلى` : `${data.pointsNeeded} pts to next rank`) : (ar ? 'أنت في الصدارة!' : 'You are #1!')}</span>
        </div>

        <div class="podium-grid">
          ${p3 ? `<div class="podium-card"><div class="student-big-avatar">3</div><strong>${escapeHtml(ar ? p3.name : p3.nameEn)}</strong><span class="field-hint">${p3.points.toLocaleString()} ${ar ? 'نقطة' : 'pts'}</span><span class="pill-neutral">${ar ? 'المركز الثالث' : '3rd Place'}</span></div>` : ''}
          ${p1 ? `<div class="podium-card first"><div class="student-big-avatar">1</div><strong>${escapeHtml(ar ? p1.name : p1.nameEn)}</strong><span class="field-hint">${p1.points.toLocaleString()} ${ar ? 'نقطة' : 'pts'}</span><span class="pill-ok">${ar ? 'المركز الأول' : '1st Place'}</span></div>` : ''}
          ${p2 ? `<div class="podium-card"><div class="student-big-avatar">2</div><strong>${escapeHtml(ar ? p2.name : p2.nameEn)}</strong><span class="field-hint">${p2.points.toLocaleString()} ${ar ? 'نقطة' : 'pts'}</span><span class="pill-neutral">${ar ? 'المركز الثاني' : '2nd Place'}</span></div>` : ''}
        </div>

        <div class="panel" style="overflow-x:auto;">
          <table class="data-table">
            <thead><tr><th>${ar ? 'الترتيب' : 'Rank'}</th><th>${ar ? 'الطالب' : 'Student'}</th><th>${ar ? 'النقاط' : 'Points'}</th><th>${ar ? 'المستوى' : 'Level'}</th></tr></thead>
            <tbody>
              ${data.rows.map(r => `
                <tr class="${r.isMe ? 'selected-row' : ''}">
                  <td>${r.rank}</td>
                  <td><strong>${escapeHtml(ar ? r.name : r.nameEn)}</strong> ${r.isMe ? `<span class="pill-ok" style="margin-inline-start:6px;">${ar ? 'أنت' : 'You'}</span>` : ''}</td>
                  <td>${r.points.toLocaleString()}</td>
                  <td>${ar ? `المستوى ${r.level}` : `Level ${r.level}`}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;

      container.querySelectorAll('[data-scope]').forEach(b => {
        b.addEventListener('click', () => {
          state.lbScope = b.dataset.scope;
          renderStudentPage('leaderboard');
        });
      });
      return;
    }

    if (pageKey === 'notifications') {
      const data = await apiFetch(`/api/v1/notifications?source=${state.notifSource}`);
      const badge = document.getElementById('stuNotifBadge');
      if (badge) {
        badge.textContent = String(data.unreadCount);
        badge.style.display = Number(data.unreadCount) > 0 ? 'inline-block' : 'none';
      }

      container.innerHTML = `
        <div class="page-header">
          <div>
            <span class="section-chip">${ar ? 'التنبيهات' : 'Alerts'}</span>
            <h1 class="page-title">${ar ? 'الإشعارات' : 'Notifications'}</h1>
            <p class="page-subtitle">${ar ? 'اللون بيوضح مصدر الإشعار: بنفسجي من إدارة الكلية، أخضر من النظام، أصفر للمسابقات.' : 'Color indicates source: purple from College Admin, green from System, amber for Contests.'}</p>
          </div>
        </div>

        <div class="filter-pills-row">
          <button type="button" class="filter-pill-btn ${state.notifSource === 'all' ? 'active' : ''}" data-ns="all">${ar ? 'غير مقروءة' : 'Unread'}</button>
          <button type="button" class="filter-pill-btn ${state.notifSource === 'college' ? 'active' : ''}" data-ns="college">${ar ? 'من إدارة الكلية' : 'College Admin'}</button>
          <button type="button" class="filter-pill-btn ${state.notifSource === 'system' ? 'active' : ''}" data-ns="system">${ar ? 'من النظام' : 'System'}</button>
          <button type="button" class="filter-pill-btn ${state.notifSource === 'contests' ? 'active' : ''}" data-ns="contests">${ar ? 'المسابقات' : 'Contests'}</button>
          <button type="button" class="filter-pill-btn ${state.notifSource === 'read' ? 'active' : ''}" data-ns="read">${ar ? 'تمت قراءته' : 'Read'}</button>
        </div>

        <div class="panel">
          ${data.notifications.map(n => {
            const nTitle = ar ? (n.title || '') : (n.titleEn || n.title || '');
            const nMsg = ar ? (n.message || '') : (n.messageEn || n.message || '');
            return `
            <div class="notif-banner-card src-${escapeHtml(n.source || 'college')} ${n.isRead ? '' : 'notif-unread-item'}" data-nid="${escapeHtml(n.id)}" data-source="${escapeHtml(n.source || 'college')}" style="cursor:pointer; ${n.isRead ? 'opacity:0.8;' : ''}">
              <div style="flex:1; min-width:0;">
                <div class="field-hint">${n.source === 'system' ? (ar ? 'من النظام' : 'System') : n.source === 'contests' ? (ar ? 'المسابقات' : 'Contests') : (ar ? 'من إدارة الكلية' : 'College Admin')}</div>
                ${nTitle && nTitle !== nMsg ? `<div style="font-weight:800; margin-bottom:2px;">${escapeHtml(nTitle)}</div>` : ''}
                <div class="notif-msg-clamp" style="font-weight:600; line-height:1.5;">${escapeHtml(nMsg)}</div>
              </div>
              <span class="field-hint" style="white-space:nowrap;">${escapeHtml(ar ? n.timeAr : (n.timeEn || n.timeAr))}</span>
            </div>`;
          }).join('') || `<p class="field-hint">${ar ? 'لا توجد إشعارات في هذا التصنيف.' : 'No notifications here.'}</p>`}
        </div>
      `;

      container.querySelectorAll('.notif-banner-card').forEach(card => {
        card.addEventListener('click', async () => {
          const isContestNtf = card.dataset.source === 'contests';
          card.classList.toggle('expanded');
          if (card.classList.contains('notif-unread-item')) {
            card.classList.remove('notif-unread-item');
            card.style.opacity = '0.8';
            state.unreadCount = Math.max(0, (Number(state.unreadCount) || 0) - 1);
            if (badge) {
              badge.textContent = String(state.unreadCount);
              badge.style.display = state.unreadCount > 0 ? 'inline-block' : 'none';
            }
            if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
            try {
              const res = await apiFetch(`/api/v1/notifications/${card.dataset.nid}/read`, { method: 'POST' });
              if (res && res.unreadCount !== undefined) {
                state.unreadCount = Number(res.unreadCount) || 0;
                if (badge) {
                  badge.textContent = String(state.unreadCount);
                  badge.style.display = state.unreadCount > 0 ? 'inline-block' : 'none';
                }
                if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
              }
            } catch (_) {}
          }
          if (isContestNtf) {
            state.hasActiveContest = false;
            updateContestNavDot();
            if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
            navigate('contests');
          }
        });
      });

      container.querySelectorAll('[data-ns]').forEach(b => {
        b.addEventListener('click', () => {
          state.notifSource = b.dataset.ns;
          renderStudentPage('notifications');
        });
      });
      return;
    }

    if (pageKey === 'account-settings') {
      const dash = await apiFetch('/api/v1/student/dashboard');
      const u = dash.user || {};
      container.innerHTML = `
        <div class="page-header">
          <div>
            <span class="section-chip">${ar ? 'الحساب' : 'Account'}</span>
            <h1 class="page-title">${ar ? 'إعدادات حساب الطالب' : 'Student Account Settings'}</h1>
          </div>
        </div>
        <div class="panel">
          <form id="studentAccountForm" class="form-grid">
            <div class="form-group">
              <label for="stuAccName">${ar ? 'الاسم الظاهر' : 'Display Name'}</label>
              <input id="stuAccName" type="text" value="${escapeHtml(u.name || '')}" required />
            </div>
            <div class="form-group">
              <label>${ar ? 'حساب تيليجرام المربوط' : 'Linked Telegram Account'}</label>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 12px; border:1px solid rgba(34,158,217,0.35); border-radius:12px; background:rgba(34,158,217,0.07);">
                <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                  <span style="width:32px; height:32px; flex-shrink:0; border-radius:50%; background:linear-gradient(135deg,#2AABEE,#229ED9); color:#fff; display:inline-flex; align-items:center; justify-content:center;">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>
                  </span>
                  <div style="min-width:0;">
                    <div style="font-weight:800; color:#0284c7; overflow:hidden; text-overflow:ellipsis;">${u.telegramLinked ? escapeHtml(u.telegramUsername || 'Telegram') : (ar ? 'غير مربوط' : 'Not linked')}</div>
                    <div style="font-size:0.75rem; color:var(--text-muted);">${u.telegramLinked ? (ar ? 'مفعل لاستلام الإشعارات' : 'Active for notifications') : ''}</div>
                  </div>
                </div>
                ${u.telegramLinked ? `<button type="button" class="btn-outline" id="unlinkTelegramBtn" style="color:var(--danger-text); border-color:var(--danger-text); padding:6px 10px; font-size:0.8rem; flex-shrink:0;">${ar ? 'فك الربط' : 'Unlink'}</button>` : ''}
              </div>
              <small class="field-hint">${ar ? 'في حالة فك الربط، سيُطلب منك ربط حساب تيليجرام إجبارياً قبل متابعة استخدام الموقع.' : 'If unlinked, you must link Telegram again before using the platform.'}</small>
            </div>
            <div class="form-group">
              <label for="stuAccAcademic">${ar ? 'الرقم الأكاديمي' : 'Academic Number'}</label>
              <input id="stuAccAcademic" type="text" value="${escapeHtml(u.academicNumber || '—')}" disabled readonly style="opacity:0.75; cursor:not-allowed;" />
              <small class="field-hint">${ar ? 'لا يمكن تعديل الرقم الأكاديمي. تواصل مع الإدارة عند الحاجة.' : 'Academic number cannot be changed. Contact admin if needed.'}</small>
            </div>
            <div class="form-group">
              <label for="stuAccEmail">${ar ? 'البريد الجامعي' : 'University Email'}</label>
              <input id="stuAccEmail" type="email" value="${escapeHtml(u.email || '')}" disabled readonly style="opacity:0.75; cursor:not-allowed;" />
              <small class="field-hint">${ar ? 'لا يمكن تعديله من حساب الطالب.' : 'Cannot be edited by student.'}</small>
            </div>
            <div class="form-group">
              <label for="stuAccPrefLang">${ar ? 'لغة البرمجة المفضلة للحل' : 'Preferred Programming Language'}</label>
              <select id="stuAccPrefLang">
                ${['C++', 'Python', 'Java', 'C'].map(l => `<option value="${l}" ${(u.preferredLanguage || 'C++') === l ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="stuAccNewPass">${ar ? 'كلمة المرور الجديدة (اختياري)' : 'New Password (Optional)'}</label>
              <input id="stuAccNewPass" type="password" placeholder="••••••" />
            </div>
            <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
              <button type="submit" class="btn-primary">${ar ? 'حفظ التغييرات' : 'Save Changes'}</button>
              <span id="stuAccMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
            </div>
          </form>
        </div>
      `;
      document.getElementById('unlinkTelegramBtn')?.addEventListener('click', async () => {
        try {
          await apiFetch('/api/v1/student/telegram/unlink', { method: 'POST' });
          state.telegramLinked = false;
          await renderTelegramGate({ ...(u || {}), telegramLinked: false });
        } catch (err) {
          const msgEl = document.getElementById('stuAccMsg');
          if (msgEl) {
            msgEl.style.color = '#dc2626';
            msgEl.textContent = err.message || (ar ? 'تعذر فك الربط.' : 'Unlink failed.');
          }
        }
      });

      document.getElementById('studentAccountForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('stuAccName').value.trim();
        const preferredLanguage = document.getElementById('stuAccPrefLang')?.value || 'C++';
        const newPassword = document.getElementById('stuAccNewPass').value;
        const msgEl = document.getElementById('stuAccMsg');
        const isStrongPw = (pw) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
        if (newPassword && !isStrongPw(newPassword)) {
          if (msgEl) {
            msgEl.style.color = '#dc2626';
            msgEl.textContent = ar
              ? 'كلمة المرور ضعيفة: يجب أن لا تقل عن 8 أحرف وتشمل حرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً.'
              : 'Weak password: must be 8+ chars with uppercase, lowercase, number, and symbol.';
          }
          return;
        }
        try {
          const res = await apiFetch('/api/v1/account/profile', {
            method: 'PATCH',
            body: JSON.stringify({ scope: 'student', name, preferredLanguage, newPassword: newPassword || undefined })
          });
          if (res.user) {
            const sbName = document.getElementById('stuSidebarName');
            const tbName = document.getElementById('stuTopbarName');
            if (sbName) sbName.textContent = res.user.name;
            if (tbName) tbName.textContent = res.user.name;
            document.getElementById('stuAccNewPass').value = '';
            msgEl.style.color = 'var(--primary)';
            msgEl.textContent = ar ? 'تم تحديث بيانات الحساب بنجاح.' : 'Account updated successfully.';
          }
        } catch (err) {
          msgEl.style.color = '#dc2626';
          msgEl.textContent = err.message || (ar ? 'تعذر التحديث.' : 'Update failed.');
        }
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="panel"><p class="rep-err">${escapeHtml(err.message)}</p></div>`;
  }
}

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    currentDark = !currentDark;
    applyTheme();
  });
}

if (langBtn) {
  langBtn.addEventListener('click', () => {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    applyLanguage();
  });
}

navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    navigate(item.dataset.page);
  });
});

document.getElementById('studentLogoutBtn')?.addEventListener('click', async () => {
  try { await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }); } catch (_) {}
  window.location.href = '/login-page/index.html';
});

try {
  const evt = new EventSource('/api/v1/events');
  evt.addEventListener('notification', (e) => {
    try {
      const payload = JSON.parse(e.data || '{}');
      if (Array.isArray(payload.targetUserIds) && state.userId && !payload.targetUserIds.includes(state.userId)) return;
      state.unreadCount = (Number(state.unreadCount) || 0) + 1;
      const badge = document.getElementById('stuNotifBadge');
      if (badge) {
        badge.textContent = String(state.unreadCount);
        badge.style.display = 'inline-block';
      }
      if (payload.source === 'contests') {
        state.hasActiveContest = true;
        updateContestNavDot();
      }
      if (typeof window.__renderStudentMobileNav === 'function') window.__renderStudentMobileNav();
    } catch (_) {}
    if (currentPage === 'notifications' || currentPage === 'dashboard') {
      renderStudentPage(currentPage);
    }
  });
  evt.addEventListener('submission', () => {
    if (currentPage === 'contest-live' && typeof window.__refreshLiveStandings === 'function') {
      window.__refreshLiveStandings();
    }
  });
  evt.addEventListener('contest-reply', (e) => {
    try {
      const payload = JSON.parse(e.data || '{}');
      const q = payload.question;
      if (!q) return;
      if (Array.isArray(payload.registeredUserIds) && state.userId && !payload.registeredUserIds.includes(state.userId)) return;
      if (q.audience === 'all' || (state.userId && q.userId === state.userId)) {
        if (!window.__seenJudgeReplyIds) window.__seenJudgeReplyIds = new Set();
        const seenKey = q.id ? `${q.id}:${q.repliedAt || ''}` : '';
        if (seenKey && window.__seenJudgeReplyIds.has(seenKey)) return;
        if (seenKey) window.__seenJudgeReplyIds.add(seenKey);
        showJudgeReplyModal(q);
        if (currentPage === 'contest-live') renderStudentPage('contest-live');
      }
    } catch (_) {}
  });
} catch (_) {}

function showJudgeReplyModal(q) {
  const ar = currentLang === 'ar';
  const old = document.getElementById('judgeReplyPopupModal');
  if (old) old.remove();
  const probLabel = q.problem === 'General'
    ? (ar ? 'تنويه عام' : 'General')
    : `${q.problem || ''}${q.problemTitle ? `: ${q.problemTitle}` : ''}`;
  const modal = document.createElement('div');
  modal.id = 'judgeReplyPopupModal';
  modal.className = 'jc-modal-backdrop';
  modal.style.zIndex = '9999';
  modal.innerHTML = `
    <div class="jc-modal-card" style="max-width:480px; border-top:4px solid var(--primary);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px; flex-wrap:wrap;">
        <span class="pill-ok">${q.isAnnouncement ? (ar ? 'تنويه من الحكم' : 'Judge Announcement') : q.edited ? (ar ? 'تم تعديل الرد' : 'Reply Edited') : (ar ? 'رد جديد من الحكم' : 'New Judge Reply')}</span>
        <span class="pill-neutral" dir="ltr">${escapeHtml(probLabel)}</span>
      </div>
      ${q.question ? `
        <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:10px; padding:12px; margin-bottom:12px;">
          <div class="field-hint" style="margin-bottom:4px;">${ar ? 'سؤالك:' : 'Your Question:'}</div>
          <p style="margin:0; font-weight:600; line-height:1.6;">${escapeHtml(q.question)}</p>
        </div>
      ` : ''}
      <div style="background:var(--primary-soft); border:1px solid var(--primary); border-radius:10px; padding:12px; margin-bottom:16px;">
        <div class="field-hint" style="color:var(--primary); font-weight:700; margin-bottom:4px;">${q.isAnnouncement ? (ar ? 'التعليق:' : 'Message:') : (ar ? 'رد الحكم:' : 'Judge Reply:')}</div>
        <p style="margin:0; font-weight:700; line-height:1.6;">${escapeHtml(q.reply || '')}</p>
      </div>
      <div style="display:flex; justify-content:flex-end;">
        <button type="button" class="btn-primary" id="closeJudgeReplyModalBtn">${ar ? 'حسناً' : 'Got it'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.getElementById('closeJudgeReplyModalBtn')?.addEventListener('click', () => modal.remove());
}

applyTheme();
applyLanguage({ skipRender: true });
syncStudentHeader();

window.addEventListener('popstate', (e) => {
  const target = e.state?.page || window.location.hash.replace('#', '') || 'dashboard';
  if (e.state?.topicId) setStateTopicId(e.state.topicId);
  if (e.state?.level) state.level = e.state.level;
  if (e.state?.problemId) setStateProblemId(e.state.problemId);
  if (target === 'contest-live') {
    state.contestProblemCode = e.state?.problemCode || null;
    state.contestScoreboardView = !!e.state?.scoreboard;
    if (e.state?.contestId) state.contestId = e.state.contestId;
  } else {
    state.contestProblemCode = null;
    state.contestScoreboardView = false;
  }
  if (!target.startsWith('placement-quiz-')) {
    navigate(target, { pushHistory: false });
  }
});

const initialHash = window.location.hash.replace('#', '');
const placementMatch = initialHash.match(/^placement-quiz-(\d+)$/);
if (placementMatch) {
  state.quizLevel = Math.max(2, Math.min(4, Number(placementMatch[1])));
  state.quizType = 'placement';
  state.quizQuestions = [];
  navigate('quiz', { pushHistory: false });
} else if (initialHash && ['dashboard', 'level-map', 'topic-detail', 'problem-solve', 'contests', 'contest-live', 'contest-past', 'leaderboard', 'notifications', 'account-settings'].includes(initialHash)) {
  navigate(initialHash, { pushHistory: false });
} else {
  navigate(currentPage, { pushHistory: false });
}

function initStudentMobileNav() {
  if (document.getElementById('stuMobileBottomBar')) return;
  const bar = document.createElement('nav');
  bar.id = 'stuMobileBottomBar';
  bar.className = 'mobile-bottom-bar';
  document.body.appendChild(bar);

  const backdrop = document.createElement('div');
  backdrop.id = 'stuMobileSheetBackdrop';
  backdrop.className = 'mobile-sheet-backdrop';
  backdrop.innerHTML = '<div class="mobile-sheet-panel" id="stuMobileSheetPanel"></div>';
  document.body.appendChild(backdrop);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      backdrop.classList.remove('open');
      document.body.classList.remove('sheet-open');
    }
  });

  function renderStudentMobileNav() {
    const ar = currentLang === 'ar';
    const dict = studentI18n[currentLang];
    const primary = [
      { page: 'dashboard', label: dict.nav_home, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
      { page: 'level-map', label: dict.nav_problems, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>' },
      { page: 'contests', label: dict.nav_hackathon, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>' }
    ];

    bar.innerHTML = primary.map(it => {
      const showDot = it.page === 'contests' && state.hasActiveContest;
      return `
      <button type="button" class="mobile-nav-btn ${currentPage === it.page ? 'active' : ''}" data-mpage="${it.page}">
        ${it.svg}
        <span>${escapeHtml(it.label)}</span>
        ${showDot ? '<span class="mobile-nav-dot" aria-label="New contest"></span>' : ''}
      </button>`;
    }).join('') + `
      <button type="button" class="mobile-nav-btn" id="stuMoreNavBtn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
        <span>${ar ? 'المزيد' : 'More'}</span>
        ${state.unreadCount > 0 ? '<span class="mobile-nav-dot" aria-label="Unread notifications"></span>' : ''}
      </button>
    `;

    bar.querySelectorAll('[data-mpage]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigate(btn.dataset.mpage);
        renderStudentMobileNav();
      });
    });

    document.getElementById('stuMoreNavBtn')?.addEventListener('click', () => {
      const name = document.getElementById('stuSidebarName')?.textContent || (ar ? 'طالب' : 'Student');
      const pts = document.getElementById('stuSidebarPoints')?.textContent || '';
      const sidebarItems = Array.from(document.querySelectorAll('.sidebar-nav .nav-item[data-page]')).map(el => ({
        page: el.dataset.page,
        label: el.querySelector('.nav-label')?.textContent || el.textContent.trim(),
        icon: el.querySelector('.nav-icon')?.innerHTML || '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/></svg>'
      }));

      const panel = document.getElementById('stuMobileSheetPanel');
      panel.innerHTML = `
        <div class="mobile-sheet-handle"></div>
        <div class="mobile-sheet-account">
          <div class="mobile-sheet-account-left">
            <div class="mobile-sheet-avatar">${escapeHtml(name.slice(0, 1))}</div>
            <div class="mobile-sheet-meta">
              <strong>${escapeHtml(name)}</strong>
              <span>${escapeHtml(pts)}</span>
            </div>
          </div>
          <button type="button" class="btn-outline" id="mobileStuLogoutBtn" style="padding:6px 10px; font-size:0.78rem; color:var(--danger-text); border-color:var(--danger-text);">${dict.logout_label}</button>
        </div>
        <div class="mobile-sheet-grid">
          ${sidebarItems.map(it => {
            const tileDot = (it.page === 'notifications' && state.unreadCount > 0) || (it.page === 'contests' && state.hasActiveContest);
            return `
            <button type="button" class="mobile-sheet-tile ${currentPage === it.page ? 'active' : ''}" data-spage="${escapeHtml(it.page)}">
              ${it.icon}
              <span>${escapeHtml(it.label)}</span>
              ${tileDot ? '<span class="mobile-nav-dot"></span>' : ''}
            </button>`;
          }).join('')}
        </div>
      `;

      panel.querySelectorAll('.mobile-sheet-tile').forEach(tile => {
        tile.addEventListener('click', () => {
          backdrop.classList.remove('open');
          document.body.classList.remove('sheet-open');
          navigate(tile.dataset.spage);
          renderStudentMobileNav();
        });
      });

      document.getElementById('mobileStuLogoutBtn')?.addEventListener('click', () => {
        document.body.classList.remove('sheet-open');
        document.getElementById('studentLogoutBtn')?.click();
      });

      document.body.classList.add('sheet-open');
      backdrop.classList.add('open');
    });
  }

  window.__renderStudentMobileNav = renderStudentMobileNav;
  renderStudentMobileNav();
}

initStudentMobileNav();

function getNotifSourceLabel(n, ar) {
  if (n.source === 'system') return ar ? 'من النظام' : 'System';
  if (n.source === 'contests') return ar ? 'المسابقات' : 'Contests';
  const base = ar ? 'من إدارة الكلية' : 'College Admin';
  if (n.senderName) {
    return ar ? `${base} — م / ${n.senderName}` : `${base} — Eng. ${n.senderName}`;
  }
  return base;
}

function initInlineFormValidation() {
  document.addEventListener('invalid', (e) => {
    const el = e.target;
    if (!el || !el.form) return;
    e.preventDefault();
    const ar = currentLang === 'ar';
    el.classList.add('jc-input-invalid');
    const wrap = el.closest('.form-group') || el.parentElement;
    if (!wrap) return;
    let errEl = wrap.querySelector('.jc-field-error');
    if (!errEl) {
      errEl = document.createElement('div');
      errEl.className = 'jc-field-error';
      wrap.appendChild(errEl);
    }
    const v = el.validity;
    let msg = ar ? 'برجاء ملء هذا الحقل.' : 'Please fill in this field.';
    if (v.typeMismatch && el.type === 'email') msg = ar ? 'برجاء إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.';
    else if (v.tooShort) msg = ar ? `الحد الأدنى ${el.minLength} أحرف.` : `Minimum ${el.minLength} characters required.`;
    errEl.textContent = msg;
  }, true);

  const clearErr = (e) => {
    const el = e.target;
    if (!el || !el.classList) return;
    el.classList.remove('jc-input-invalid');
    const wrap = el.closest('.form-group') || el.parentElement;
    const errEl = wrap?.querySelector('.jc-field-error');
    if (errEl) errEl.remove();
  };
  document.addEventListener('input', clearErr, true);
  document.addEventListener('change', clearErr, true);
}

function attachStudentPasswordEyeToggles(root) {
  if (!root) return;
  const eyeSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const eyeOffSvg = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  root.querySelectorAll('input[type="password"]').forEach(inp => {
    if (inp.closest('.pw-eye-wrap')) return;
    const wrap = document.createElement('div');
    wrap.className = 'pw-eye-wrap';
    wrap.style.cssText = 'position:relative; width:100%; display:flex; align-items:center;';
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    inp.style.paddingInlineEnd = '38px';
    inp.style.width = '100%';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-eye-toggle-btn';
    btn.setAttribute('aria-label', 'Toggle password visibility');
    btn.style.cssText = 'position:absolute; inset-inline-end:10px; top:50%; transform:translateY(-50%); background:transparent; border:none; color:var(--text-muted); cursor:pointer; padding:4px; display:grid; place-items:center;';
    btn.innerHTML = eyeSvg;
    btn.addEventListener('click', () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? eyeOffSvg : eyeSvg;
    });
    wrap.appendChild(btn);
  });
}

const __stuPwObserver = new MutationObserver(() => attachStudentPasswordEyeToggles(container));
if (container) __stuPwObserver.observe(container, { childList: true, subtree: true });

initInlineFormValidation();

window.addEventListener('pageshow', async (e) => {
  if (!e.persisted || window.location.protocol === 'file:') return;
  try {
    const r = await fetch('/api/v1/auth/me', { credentials: 'include' });
    if (!r.ok) window.location.replace('/login-page/index.html');
  } catch (_) {}
});

(function initStudentSlidingIdleSession() {
  if (window.location.protocol === 'file:') return;
  let lastActiveAt = Date.now();
  let lastHeartbeatAt = Date.now();
  let sessionMins = 60;
  fetch('/api/v1/auth/me', { credentials: 'include' })
    .then(r => r.ok ? r.json() : null)
    .then(d => { if (d && d.sessionMinutes) sessionMins = Math.max(5, Number(d.sessionMinutes) || 60); })
    .catch(() => {});
  const getTimeoutMs = () => sessionMins * 60 * 1000;
  const forceLogout = async () => {
    try { await fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' }); } catch (_) {}
    window.location.replace('/login-page/index.html');
  };
  const markActive = () => {
    if (document.hidden) return;
    const now = Date.now();
    if (now - lastActiveAt >= getTimeoutMs()) {
      forceLogout();
      return;
    }
    lastActiveAt = now;
    if (now - lastHeartbeatAt >= 60000) {
      lastHeartbeatAt = now;
      fetch('/api/v1/auth/me', { credentials: 'include' })
        .then(r => r.ok ? r.json() : (r.status === 401 ? (window.location.replace('/login-page/index.html'), null) : null))
        .then(d => { if (d && d.sessionMinutes) sessionMins = Math.max(5, Number(d.sessionMinutes) || 60); })
        .catch(() => {});
    }
  };
  ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, markActive, { passive: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (Date.now() - lastActiveAt >= getTimeoutMs()) {
        forceLogout();
      } else {
        lastActiveAt = Date.now();
        lastHeartbeatAt = Date.now();
        fetch('/api/v1/auth/me', { credentials: 'include' })
          .then(r => r.ok ? r.json() : (r.status === 401 ? (window.location.replace('/login-page/index.html'), null) : null))
          .then(d => { if (d && d.sessionMinutes) sessionMins = Math.max(5, Number(d.sessionMinutes) || 60); })
          .catch(() => {});
      }
    }
  });
  window.addEventListener('focus', () => {
    if (!document.hidden) {
      if (Date.now() - lastActiveAt >= getTimeoutMs()) {
        forceLogout();
      } else {
        lastActiveAt = Date.now();
      }
    }
  });
})();
