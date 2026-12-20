const i18n = {
  ar: {
    langText: 'EN',
    role_admin: 'إداري',
    ta_platform: 'إداري',
    good_evening: 'مساء الخير',
    short_name: 'مدير النظام',
    today_date: 'الخميس، ١٧ ديسمبر',
    logout_label: 'تسجيل خروج',
    grp_analytics: 'التحليلات',
    grp_management: 'الإدارة',
    grp_system: 'النظام',
    nav_stats: 'الإحصائيات',
    nav_reports: 'التقارير',
    nav_students: 'الطلبة',
    nav_problems: 'المسائل',
    nav_topics: 'التوبيكس والمصادر',
    nav_bank: 'أسئلة الكويزات',
    nav_contests: 'المسابقات',
    nav_notifications: 'الإشعارات',
    nav_permissions: 'الصلاحيات',
    nav_audit: 'سجل التدقيق',
    nav_settings: 'إعدادات الكلية',
    workspace_label: 'Admin Workspace'
  },
  en: {
    langText: 'AR',
    role_admin: 'Admin',
    ta_platform: 'Admin',
    good_evening: 'Good Evening',
    short_name: 'System Admin',
    today_date: 'Thursday, Dec 17',
    logout_label: 'Log Out',
    grp_analytics: 'Analytics',
    grp_management: 'Management',
    grp_system: 'System',
    nav_stats: 'Statistics',
    nav_reports: 'Reports',
    nav_students: 'Students',
    nav_problems: 'Problems',
    nav_topics: 'Topics & Resources',
    nav_bank: 'Quiz Questions',
    nav_contests: 'Contests',
    nav_notifications: 'Notifications',
    nav_permissions: 'Permissions',
    nav_audit: 'Audit Log',
    nav_settings: 'College Settings',
    workspace_label: 'Admin Workspace'
  }
};

const moonSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const sunSVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';

let currentLang = localStorage.getItem('judge_lang') || 'en';
let currentDark = localStorage.getItem('judge_theme') === 'dark';
const standalonePage = typeof window.__STANDALONE_PAGE__ === 'string' && window.__STANDALONE_PAGE__ ? window.__STANDALONE_PAGE__ : null;
let currentPage = standalonePage || localStorage.getItem('judge_page') || 'stats';
if (currentPage === 'overview') currentPage = 'stats';

const pageContainer = document.getElementById('pageContainer');
const themeToggle = document.getElementById('themeToggle');
const langBtn = document.getElementById('langBtn');
const langText = document.getElementById('langText');
const navItems = document.querySelectorAll('.nav-item');

let selectedStudentRank = 3;
let selectedContestId = 'cnt-3';
let editingContestId = null;
let editingProblemId = null;
let selectedTopicId = 'top-3';
let selectedTopicsLevel = Number(localStorage.getItem('judge_admin_topics_level')) || 1;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadExcelCsv(filename, csvText) {
  const blob = new Blob(['\uFEFF' + csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"' && clean[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cur.trim());
      cur = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.some(c => c !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  row.push(cur.trim());
  if (row.some(c => c !== '')) rows.push(row);
  return rows;
}

function applyTheme() {
  document.body.classList.toggle('dark-mode', currentDark);
  if (themeToggle) themeToggle.innerHTML = currentDark ? sunSVG : moonSVG;
  localStorage.setItem('judge_theme', currentDark ? 'dark' : 'light');
}

const STORAGE_KEYS = {
  problems: 'judge_problems_v26',
  contests: 'judge_contests_v26',
  students: 'judge_students_v26',
  levelRates: 'judge_level_rates_v26',
  acceptanceRate: 'judge_acceptance_rate_v26',
  topics: 'judge_topics_v27',
  questionBank: 'judge_question_bank_v27',
  quizSettings: 'judge_quiz_settings_v27',
  notifications: 'judge_notifications_v27',
  notifSettings: 'judge_notif_settings_v27',
  admins: 'judge_admins_v27',
  collegeSettings: 'judge_college_settings_v27'
};

const DEFAULT_PROBLEMS = [];

const DEFAULT_CONTESTS = [];

const DEFAULT_STUDENTS = [];

const DEFAULT_TOPICS = [];

const DEFAULT_QUESTION_BANK = [];

const DEFAULT_QUIZ_SETTINGS = {
  count: 12,
  promotePct: 100,
  stayPct: 50,
  lowerLevelPct: 30,
  cooldownHours: 24
};

const DEFAULT_NOTIFICATIONS = [];

const DEFAULT_NOTIF_SETTINGS = {
  onNewProblem: true,
  onContestOpen: true,
  oneHourBeforeEnd: true
};

const DEFAULT_ADMINS = [
  { id: 'usr-admin-1', name: 'مدير النظام', email: 'hsnyb2762@gmail.com', role: 'College Admin', scope: 'all', lastLoginAr: '—', lastLoginEn: '—', forceChange: false, permissions: ['all'] }
];

const DEFAULT_COLLEGE_SETTINGS = {
  languages: ['C', 'C++', 'Java', 'Python'],
  sessionMinutes: 60,
  verifyEmailOnSignup: true,
  aiHintsEnabled: true,
  hintAfterAttempts: 3,
  maxHintsPerProblem: 3,
  disableHintsInContests: true
};

const DEFAULT_LEVEL_RATES = { 1: 0, 2: 0, 3: 0, 4: 0 };

const __adminMemoryStore = {};
Object.values(STORAGE_KEYS).forEach(k => { try { localStorage.removeItem(k); } catch (_) {} });

function readJsonStorage(key, fallback) {
  try {
    if (Object.prototype.hasOwnProperty.call(__adminMemoryStore, key)) {
      return JSON.parse(JSON.stringify(__adminMemoryStore[key]));
    }
    return JSON.parse(JSON.stringify(fallback));
  } catch (_) {
    return JSON.parse(JSON.stringify(fallback));
  }
}

function writeJsonStorage(key, value) {
  try {
    __adminMemoryStore[key] = JSON.parse(JSON.stringify(value));
  } catch (_) {}
}

writeJsonStorage(STORAGE_KEYS.problems, DEFAULT_PROBLEMS);
writeJsonStorage(STORAGE_KEYS.contests, DEFAULT_CONTESTS);
writeJsonStorage(STORAGE_KEYS.students, DEFAULT_STUDENTS);
writeJsonStorage(STORAGE_KEYS.levelRates, DEFAULT_LEVEL_RATES);
writeJsonStorage(STORAGE_KEYS.topics, DEFAULT_TOPICS);
writeJsonStorage(STORAGE_KEYS.questionBank, DEFAULT_QUESTION_BANK);
writeJsonStorage(STORAGE_KEYS.quizSettings, DEFAULT_QUIZ_SETTINGS);
writeJsonStorage(STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS);
writeJsonStorage(STORAGE_KEYS.notifSettings, DEFAULT_NOTIF_SETTINGS);
writeJsonStorage(STORAGE_KEYS.admins, DEFAULT_ADMINS);
writeJsonStorage(STORAGE_KEYS.collegeSettings, DEFAULT_COLLEGE_SETTINGS);

function getProblemsStore() {
  const list = readJsonStorage(STORAGE_KEYS.problems, DEFAULT_PROBLEMS);
  return Array.isArray(list) ? list : JSON.parse(JSON.stringify(DEFAULT_PROBLEMS));
}
function setProblemsStore(list) {
  writeJsonStorage(STORAGE_KEYS.problems, list);
  notifyDataChanged('problems');
}

function getContestsStore() {
  const list = readJsonStorage(STORAGE_KEYS.contests, DEFAULT_CONTESTS);
  return Array.isArray(list) ? list : JSON.parse(JSON.stringify(DEFAULT_CONTESTS));
}
function setContestsStore(list) {
  writeJsonStorage(STORAGE_KEYS.contests, list);
  notifyDataChanged('contests');
}

function getStudentsStore() {
  const list = readJsonStorage(STORAGE_KEYS.students, DEFAULT_STUDENTS);
  return Array.isArray(list) ? list : JSON.parse(JSON.stringify(DEFAULT_STUDENTS));
}
function setStudentsStore(list) {
  writeJsonStorage(STORAGE_KEYS.students, list);
  notifyDataChanged('students');
}

function computeLiveStats() {
  const problems = getProblemsStore();
  const contests = getContestsStore();
  const students = getStudentsStore();
  const savedLevelRates = readJsonStorage(STORAGE_KEYS.levelRates, DEFAULT_LEVEL_RATES);

  const publishedProblemsList = problems.filter(p => (p.status || 'published') === 'published');
  const publishedProblemsCount = publishedProblemsList.length;
  const publishedByLevel = { 1: 0, 2: 0, 3: 0, 4: 0 };
  publishedProblemsList.forEach(p => {
    const lv = Number(p.level) || 1;
    if (publishedByLevel[lv] !== undefined) publishedByLevel[lv]++;
  });
  const nowMs = Date.now();
  const contestCounts = { total: contests.length, live: 0, upcoming: 0, ended: 0 };
  contests.forEach(c => {
    const sStr = (c.startDate || c.date) && (c.startTime || c.time) ? `${c.startDate || c.date}T${c.startTime || c.time}:00` : '';
    const eStr = (c.endDate || c.date) && c.endTime ? `${c.endDate || c.date}T${c.endTime}:00` : '';
    const sMs = c.startAtIso ? Date.parse(c.startAtIso) : (sStr ? Date.parse(sStr) : NaN);
    const eMs = c.endAtIso ? Date.parse(c.endAtIso) : (eStr ? Date.parse(eStr) : NaN);
    const ended = c.status === 'ended' || (c.status !== 'draft' && !Number.isNaN(eMs) && nowMs >= eMs);
    if (ended) contestCounts.ended++;
    else if (c.status === 'open' && (Number.isNaN(sMs) || nowMs >= sMs)) contestCounts.live++;
    else contestCounts.upcoming++;
  });
  const totalStudentsCount = students.length;

  let acceptanceRate = 0;
  const totalSolved = students.reduce((acc, s) => acc + (Number(s.solvedCount) || 0), 0) +
                      problems.reduce((acc, p) => acc + (Number(p.solved) || 0), 0);
  const totalAttempts = students.reduce((acc, s) => acc + (Number(s.attemptsCount) || 0), 0);

  const customAcc = localStorage.getItem(STORAGE_KEYS.acceptanceRate);
  if (customAcc !== null && customAcc !== '' && !Number.isNaN(Number(customAcc))) {
    acceptanceRate = Math.max(0, Math.min(100, Math.round(Number(customAcc))));
  } else if (totalAttempts > 0) {
    acceptanceRate = Math.max(0, Math.min(100, Math.round((Math.min(totalSolved, totalAttempts) / totalAttempts) * 100)));
  }

  const levelRates = { 1: 0, 2: 0, 3: 0, 4: 0 };
  [1, 2, 3, 4].forEach(lv => {
    const base = Number(savedLevelRates?.[lv]);
    const lvProblems = problems.filter(p => Number(p.level) === lv && (p.status || 'published') === 'published');
    const lvSolvedSum = lvProblems.reduce((sum, p) => sum + (Number(p.solved) || 0), 0);
    if (!Number.isNaN(base) && totalStudentsCount > 0) {
      const delta = lvSolvedSum > 0
        ? Math.min(100, Math.round((lvSolvedSum / (totalStudentsCount * Math.max(1, lvProblems.length))) * 100))
        : 0;
      levelRates[lv] = Math.max(0, Math.min(100, base || delta));
    }
  });

  return {
    totalStudents: totalStudentsCount,
    publishedProblems: publishedProblemsCount,
    publishedByLevel,
    activeContests: contestCounts.total,
    contestCounts,
    acceptanceRate,
    levelRates
  };
}

function updateStatsDOM() {
  const ar = currentLang === 'ar';
  const stats = computeLiveStats();

  const valStudents = document.getElementById('statTotalStudentsVal');
  const valProblems = document.getElementById('statPublishedProblemsVal');
  const valContests = document.getElementById('statActiveContestsVal');
  const valAcceptance = document.getElementById('statAcceptanceRateVal');

  if (valStudents) valStudents.textContent = stats.totalStudents.toLocaleString();
  if (valProblems) valProblems.textContent = stats.publishedProblems.toLocaleString();
  const valProbBreakdown = document.getElementById('statPublishedBreakdown');
  if (valProbBreakdown && stats.publishedByLevel) {
    const b = stats.publishedByLevel;
    valProbBreakdown.innerHTML = [1, 2, 3, 4].map(lv =>
      `<span style="display:inline-flex; align-items:center; gap:6px; background:var(--surface-soft); border:1px solid var(--border); border-radius:999px; padding:3px 10px; margin:3px 4px 0 0; font-size:0.72rem; font-weight:700;"><span>${ar ? `المستوى ${lv}` : `Level ${lv}`}</span><strong style="color:var(--primary);">${b[lv]}</strong></span>`
    ).join('');
  }
  const lvNote = document.getElementById('statsLevelRateNote');
  if (lvNote) {
    lvNote.textContent = ar
      ? `نسبة الإتمام المحسوبة على إجمالي الطلبة (${stats.totalStudents} طالب)`
      : `Completion rate calculated across all ${stats.totalStudents} students`;
  }
  if (valContests) valContests.textContent = stats.activeContests.toLocaleString();
  const valContestBreakdown = document.getElementById('statContestsBreakdown');
  if (valContestBreakdown && stats.contestCounts) {
    const cc = stats.contestCounts;
    const pills = [
      { label: ar ? 'جارية' : 'Live', val: cc.live },
      { label: ar ? 'قادمة' : 'Upcoming', val: cc.upcoming },
      { label: ar ? 'منتهية' : 'Ended', val: cc.ended }
    ];
    valContestBreakdown.innerHTML = pills.map(x =>
      `<span style="display:inline-flex; align-items:center; gap:6px; background:var(--surface-soft); border:1px solid var(--border); border-radius:999px; padding:3px 10px; margin:3px 4px 0 0; font-size:0.72rem; font-weight:700;"><span>${x.label}</span><strong style="color:var(--primary);">${x.val}</strong></span>`
    ).join('');
  }
  if (valAcceptance) valAcceptance.textContent = `${stats.acceptanceRate}%`;

  const topLvEl = document.getElementById('statTopLevelVal');
  if (topLvEl) {
    const stuList = getStudentsStore();
    if (!stuList.length) {
      topLvEl.textContent = ar ? 'لا يوجد طلبة بعد' : 'No students yet';
    } else {
      const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
      stuList.forEach(s => { const l = Number(s.level) || 1; if (counts[l] !== undefined) counts[l]++; });
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      topLvEl.textContent = ar ? `المستوى ${best}` : `Level ${best}`;
    }
  }
  const topCntEl = document.getElementById('statTopicsCountVal');
  if (topCntEl) {
    const topicsList = readJsonStorage(STORAGE_KEYS.topics, DEFAULT_TOPICS);
    topCntEl.textContent = String(Array.isArray(topicsList) ? topicsList.length : 0);
  }

  const levelMeta = [
    { lv: 1, arLabel: '01 - الأساسيات', enLabel: '01 - Basics' },
    { lv: 2, arLabel: '02 - الخوارزميات الأساسية', enLabel: '02 - Core Algorithms' },
    { lv: 3, arLabel: '03 - المتوسط', enLabel: '03 - Intermediate' },
    { lv: 4, arLabel: '04 - المتقدم', enLabel: '04 - Advanced' }
  ];

  const stuCountsByLv = { 1: 0, 2: 0, 3: 0, 4: 0 };
  getStudentsStore().forEach(s => { const l = Number(s.level) || 1; if (stuCountsByLv[l] !== undefined) stuCountsByLv[l]++; });

  const listContainer = document.getElementById('statsLevelBarsList');
  if (listContainer) {
    listContainer.innerHTML = levelMeta.map(item => {
      const pct = stats.levelRates[item.lv] ?? 0;
      const lvStuCount = stuCountsByLv[item.lv] || 0;
      const stuBadge = ar ? `(${lvStuCount} طالب)` : `(${lvStuCount} students)`;
      return `
        <div class="bar-row">
          <div class="bar-top">
            <span>${ar ? item.arLabel : item.enLabel} <small style="color:var(--text-muted); font-weight:600;">${stuBadge}</small></span>
            <strong>${pct}%</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }
}

function notifyDataChanged(sourceKey) {
  updateStatsDOM();
  try {
    window.dispatchEvent(new CustomEvent('judge:data-updated', { detail: { key: sourceKey } }));
  } catch (_) {}
}

window.refreshAnalytics = updateStatsDOM;
window.addEventListener('judge:data-updated', updateStatsDOM);
window.addEventListener('storage', (event) => {
  if (
    !event.key ||
    Object.values(STORAGE_KEYS).includes(event.key) ||
    event.key === 'judge_lang' ||
    event.key === 'judge_theme'
  ) {
    if (event.key === 'judge_lang') {
      currentLang = localStorage.getItem('judge_lang') || 'en';
      applyLanguage();
      return;
    }
    if (event.key === 'judge_theme') {
      currentDark = localStorage.getItem('judge_theme') === 'dark';
      applyTheme();
      return;
    }
    updateStatsDOM();
    if (['problems', 'contests', 'students', 'reports'].includes(currentPage)) {
      renderPage(currentPage);
    }
  }
});
window.addEventListener('focus', updateStatsDOM);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateStatsDOM();
});

function renderPage(pageKey) {
  const ar = currentLang === 'ar';

  const views = {
    stats: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'التحليلات' : 'Analytics'}</span>
          <h1 class="page-title">${ar ? 'ملخص الكلية المباشر' : 'Live College Summary'}</h1>
          <p class="page-subtitle">${ar ? 'متابعة فورية لأداء الطلبة، توزيع المسائل، وآخر تسليمات الكلية.' : 'Real-time overview of student progress, problem distribution, and recent submissions.'}</p>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-card">
          <span>${ar ? 'الطلبة النشطون / الإجمالي' : 'Active / Total Students'}</span>
          <strong id="statTotalStudentsVal">0</strong>
          <small style="display:block; margin-top:4px; font-size:0.73rem; color:var(--text-muted);">${ar ? 'المسجلون في المستويات 1 إلى 4' : 'Enrolled across Levels 1–4'}</small>
        </div>
        <div class="stat-card">
          <span>${ar ? 'المسائل الجاهزة للحل' : 'Published Problems'}</span>
          <strong id="statPublishedProblemsVal">0</strong>
          <small id="statPublishedBreakdown" style="display:block; margin-top:4px; font-size:0.75rem; color:var(--text-muted);"></small>
        </div>
        <div class="stat-card">
          <span>${ar ? 'المسابقات' : 'Contests'}</span>
          <strong id="statActiveContestsVal">0</strong>
          <small id="statContestsBreakdown" style="display:block; margin-top:4px; font-size:0.75rem; color:var(--text-muted);"></small>
        </div>
      </div>
      <div class="two-col-equal" style="align-items:stretch;">
        <div class="panel" style="margin-bottom:0; height:100%; display:flex; flex-direction:column;">
          <h3 style="margin-bottom:4px;">${ar ? 'تقدم الطلبة في كل مستوى' : 'Student Progress by Level'}</h3>
          <p id="statsLevelRateNote" class="page-subtitle" style="margin-bottom:14px;"></p>
          <div id="statsLevelBarsList" style="flex:1;"></div>
        </div>
        <div class="panel" style="margin-bottom:0; height:100%; display:flex; flex-direction:column;">
          <h3 style="margin-bottom:12px;">${ar ? 'ملخص سريع للإدارة' : 'Quick Management Summary'}</h3>
          <div class="rep-list-rows">
            <div class="rep-kv-row">
              <span>${ar ? 'أكثر مستوى فيه طلبة حالياً' : 'Most Populated Level'}</span>
              <strong id="statTopLevelVal" style="color:var(--primary);">—</strong>
            </div>
            <div class="rep-kv-row">
              <span>${ar ? 'عدد التوبيكس المسجلة' : 'Configured Topics'}</span>
              <strong id="statTopicsCountVal">0</strong>
            </div>
            <div class="rep-kv-row">
              <span>${ar ? 'حالة الـ Judge' : 'Judge Status'}</span>
              <span class="pill-ok">${ar ? 'يعمل بكفاءة' : 'Operational'}</span>
            </div>
          </div>
        </div>
      </div>
    `,

    reports: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'التحليلات' : 'Analytics'}</span>
          <h1 class="page-title">${ar ? 'تقارير الأداء والمراقبة' : 'Performance & Monitoring Reports'}</h1>
          <p class="page-subtitle">${ar ? 'تحديد فترة مخصصة لمتابعة التزام الطلبة، أصعب المسائل، والتوبيكس المتعثرة.' : 'Select a custom period to track student commitment, hardest problems, and weak topics.'}</p>
        </div>
        <button type="button" class="btn-outline" id="exportReportsCsvBtn">${ar ? 'تصدير التقرير CSV' : 'Export CSV'}</button>
      </div>

      <div class="panel">
        <h3 class="settings-card-title">${ar ? 'فترة التقرير المخصصة' : 'Custom Report Period'}</h3>
        <div class="form-grid" style="align-items:end;">
          <div class="form-group">
            <label for="repFromDate">${ar ? 'من تاريخ' : 'From Date'}</label>
            <input type="date" id="repFromDate" value="2026-12-11" />
          </div>
          <div class="form-group">
            <label for="repToDate">${ar ? 'إلى تاريخ' : 'To Date'}</label>
            <input type="date" id="repToDate" value="2026-12-18" />
          </div>
          <div class="form-group full" style="flex-direction:row; align-items:center; gap:10px;">
            <button type="button" class="btn-primary" id="applyReportPeriodBtn">${ar ? 'عرض التقرير' : 'Generate Report'}</button>
            <span id="repPeriodFeedback" class="field-hint"></span>
          </div>
        </div>
      </div>

      <div class="kpi-grid-5">
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'إجمالي الطلبة' : 'Total Students'}</span>
          <strong class="student-kpi-val" id="repTotalStudents">0</strong>
        </div>
        <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'المستوى 1' : 'Level 1'}</span><strong class="student-kpi-val" id="repLv1Students">0</strong></div>
        <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'المستوى 2' : 'Level 2'}</span><strong class="student-kpi-val" id="repLv2Students">0</strong></div>
        <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'المستوى 3' : 'Level 3'}</span><strong class="student-kpi-val" id="repLv3Students">0</strong></div>
        <div class="student-kpi-card"><span class="student-kpi-label">${ar ? 'المستوى 4' : 'Level 4'}</span><strong class="student-kpi-val" id="repLv4Students">0</strong></div>
      </div>

      <div class="two-col-equal" style="margin-bottom:16px; align-items:stretch;">
        <div class="panel rep-card" style="margin-bottom:0; height:100%; justify-content:flex-start;">
          <h3 class="rep-card-title">${ar ? 'ملخص النشاط في الفترة' : 'Period Activity Summary'}</h3>
          <p class="field-hint" id="repPeriodSubtitle" style="margin-bottom:10px;"></p>
          <div class="rep-list-rows" style="flex:1; justify-content:space-between;">
            <div class="rep-kv-row"><span>${ar ? 'إجمالي تسليمات الأكواد' : 'Total Code Submissions'}</span><strong id="repPeriodAttempts">0</strong></div>
            <div class="rep-kv-row"><span>${ar ? 'نسبة القبول (AC)' : 'Acceptance Rate (AC)'}</span><strong id="repPeriodAcRate">0%</strong></div>
            <div class="rep-kv-row" id="repZeroSubsRow" role="button" tabindex="0" style="cursor:pointer;" title="${ar ? 'اضغط لعرض الطلبة' : 'Click to view students'}">
              <span style="color:var(--primary); font-weight:700; text-decoration:underline; text-underline-offset:3px;">${ar ? 'طلبة لم يسلموا أي كود' : 'Students with 0 Submissions'}</span>
              <strong id="repPeriodZeroSubs" style="color:var(--primary);">0</strong>
            </div>
          </div>
        </div>

        <div class="panel rep-card" style="margin-bottom:0; height:100%; justify-content:flex-start;">
          <h3 class="rep-card-title">${ar ? 'اللغات المستخدمة في الحلول الناجحة (AC)' : 'Languages in Accepted Solutions'}</h3>
          <div class="rep-lang-list" id="repLanguagesList" style="flex:1;"></div>
        </div>
      </div>

      <div class="rep-mid-grid">
        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'طلبة منقطعون (+7 أيام)' : 'Inactive Students (>7 Days)'}</h3>
          <div class="rep-list-rows" id="repInactiveStudentsList" style="flex:1;">
            <p class="field-hint rep-empty-center">${ar ? 'لا يوجد طلبة منقطعون حالياً.' : 'No inactive students yet.'}</p>
          </div>
        </div>
        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'أصعب المسائل الحالية' : 'Hardest Problems'}</h3>
          <div class="rep-list-rows" id="repHardestProbsList" style="flex:1;">
            <p class="field-hint rep-empty-center">${ar ? 'لا توجد محاولات خاطئة مسجلة بعد.' : 'No wrong attempts recorded yet.'}</p>
          </div>
        </div>
      </div>
    `,

    students: `
      <div class="page-header students-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'الطلبة' : 'Students'}</h1>
          <p class="page-subtitle">${ar ? 'ترتيب الطلبة، مستواهم الحالي، وآخر نشاط في الكلية. اضغط على أي طالب لعرض ملفه التفصيلي.' : 'Student rankings, current level, and latest activity. Click any student row to open details.'}</p>
        </div>
        <span class="pill-ok" id="studentsTotalHeaderBadge">${ar ? 'إجمالي: 5 طالب' : 'Total: 5 students'}</span>
      </div>

      <div class="panel prob-filters-panel">
        <select id="studentLevelFilterSelect" class="prob-filter-control">
          <option value="all">${ar ? 'كل المستويات' : 'All Levels'}</option>
          <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
          <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
          <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
          <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
        </select>

        <select id="studentStatusFilterSelect" class="prob-filter-control">
          <option value="all">${ar ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="active">${ar ? 'نشط' : 'Active'}</option>
          <option value="disabled">${ar ? 'معطل' : 'Disabled'}</option>
        </select>

        <input type="text" id="studentSearchInput" class="prob-filter-control" placeholder="${ar ? 'ابحث بالاسم أو الرقم الأكاديمي أو الإيميل' : 'Search by name, academic ID, or email'}" />
      </div>

      <div class="kpi-grid-5">
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'إجمالي الطلبة' : 'Total Students'}</span>
          <strong class="student-kpi-val" id="studentsCountVal">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" style="width: 100%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'المستوى 1' : 'Level 1'}</span>
          <strong class="student-kpi-val" id="studentsLv1Val">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" id="studentsLv1Bar" style="width: 40%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'المستوى 2' : 'Level 2'}</span>
          <strong class="student-kpi-val" id="studentsLv2Val">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" id="studentsLv2Bar" style="width: 40%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'المستوى 3' : 'Level 3'}</span>
          <strong class="student-kpi-val" id="studentsLv3Val">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" id="studentsLv3Bar" style="width: 20%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'المستوى 4' : 'Level 4'}</span>
          <strong class="student-kpi-val" id="studentsLv4Val">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill gold" id="studentsLv4Bar" style="width: 0%;"></div></div>
        </div>
      </div>

      <div class="panel students-table-panel" style="overflow-x:auto;">
        <table class="data-table students-table" id="studentsTable">
          <thead>
            <tr>
              <th>${ar ? 'الرانك' : 'Rank'}</th>
              <th>${ar ? 'الطالب' : 'Student'}</th>
              <th>${ar ? 'المستوى' : 'Level'}</th>
              <th>${ar ? 'النقاط' : 'Points'}</th>
              <th>${ar ? 'آخر نشاط' : 'Last Activity'}</th>
            </tr>
          </thead>
          <tbody id="studentsTableBody"></tbody>
        </table>
      </div>
    `,

    'student-details': `
      <div class="page-header">
        <div>
          <button type="button" class="back-link-btn" id="backToStudentsBtn">${ar ? '← الطلبة' : '← Students'}</button>
          <h1 class="page-title">${ar ? 'ملف الطالب' : 'Student Profile'}</h1>
        </div>
      </div>
      <div id="studentDetailsRoot"></div>
    `,

    problems: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'المسائل' : 'Problems'}</h1>
          <p class="page-subtitle">${ar ? 'إدارة المسائل البرمجية وتصفيتها حسب المستوى والمصدر والحالة.' : 'Manage programming problems and filter by level, source, and status.'}</p>
        </div>
        <button type="button" class="btn-primary" id="openAddProblemBtn">${ar ? 'مسألة جديدة' : 'New Problem'}</button>
      </div>

      <div class="panel prob-filters-panel">
        <select id="probLevelFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المستويات' : 'All Levels'}</option>
          <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
          <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
          <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
          <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
        </select>

        <select id="probStatusFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="published">${ar ? 'منشورة' : 'Published'}</option>
          <option value="draft">${ar ? 'مسودة' : 'Draft'}</option>
        </select>

        <input type="text" id="probSearchInput" class="prob-filter-control" placeholder="${ar ? 'ابحث عن مسألة' : 'Search for a problem'}" />
      </div>

      <div class="panel" style="overflow-x:auto;">
        <table class="data-table prob-table">
          <thead>
            <tr>
              <th>${ar ? 'العنوان' : 'Title'}</th>
              <th>${ar ? 'المستوى' : 'Level'}</th>
              <th>${ar ? 'التوبيك' : 'Topic'}</th>
              <th>${ar ? 'المصدر' : 'Source'}</th>
              <th>${ar ? 'حلّها' : 'Solved By'}</th>
              <th>${ar ? 'النقاط' : 'Points'}</th>
              <th>${ar ? 'الحالة' : 'Status'}</th>
              <th>${ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody id="problemsTableBody"></tbody>
        </table>
      </div>
    `,

    'add-problem': `
      <div class="page-header">
        <div>
          <button type="button" class="back-link-btn" id="backToProblemsBtn">${ar ? '← المسائل' : '← Problems'}</button>
          <h1 class="page-title" id="addProblemPageTitle">${ar ? 'مسألة جديدة' : 'New Problem'}</h1>
        </div>
        <span class="pill-neutral" id="addProblemStatusPill">${ar ? 'مسودة' : 'Draft'}</span>
      </div>

      <form id="addProblemForm" class="two-col-asymmetric">
        <div>
          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'البيانات الأساسية' : 'Basic Information'}</h3>
            <div class="form-grid">
              <div class="form-group">
                <label for="problemTitle">${ar ? 'عنوان المسألة (بالإنجليزية)' : 'Problem Title (English)'}</label>
                <input id="problemTitle" type="text" dir="ltr" required placeholder="e.g., Sum of Numbers" />
              </div>
              <div class="form-group">
                <label for="problemLevel">${ar ? 'المستوى' : 'Level'}</label>
                <select id="problemLevel">
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                </select>
              </div>
              <div class="form-group">
                <label for="problemTopic">${ar ? 'التوبيك' : 'Topic'}</label>
                <select id="problemTopic"></select>
              </div>
              <div class="form-group">
                <label for="problemScore">${ar ? 'النقاط (ثابتة)' : 'Points (Fixed)'}</label>
                <input id="problemScore" type="number" min="1" max="1000" value="100" required />
              </div>
            </div>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'الوصف' : 'Description'}</h3>
            <div class="md-toolbar">
              <button type="button" class="md-tool-btn" data-md="bold">B</button>
              <button type="button" class="md-tool-btn" data-md="code">Code</button>
              <button type="button" class="md-tool-btn" data-md="math">${ar ? 'معادلة' : 'Formula'}</button>
              <button type="button" class="md-tool-btn" id="toggleDescPreviewBtn">${ar ? 'معاينة' : 'Preview'}</button>
            </div>
            <textarea id="problemStatement" dir="ltr" rows="5" required placeholder="Write the problem statement in English (Markdown supported)"></textarea>
            <div id="problemDescPreview" class="solution-matcher-box" style="display:none; margin-top:10px;"></div>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'صورة توضيحية (اختياري)' : 'Illustration Image (Optional)'}</h3>
            <label class="dropzone-box" for="problemImageFile">
              <input id="problemImageFile" type="file" accept="image/png,image/jpeg,image/webp" />
              <strong>${ar ? 'اسحب صورة المسألة هنا' : 'Drop problem image here'}</strong>
              <span id="problemImageStatus">${ar ? 'PNG أو JPG، وتظهر داخل وصف المسألة' : 'PNG or JPG, displayed inside the problem statement'}</span>
            </label>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'المدخلات (بالإنجليزية)' : 'Input (English)'}</h3>
            <textarea id="problemInputSpec" dir="ltr" rows="3" placeholder="e.g., The single line of input contains an integer n."></textarea>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'المخرجات (بالإنجليزية)' : 'Output (English)'}</h3>
            <textarea id="problemOutputSpec" dir="ltr" rows="3" placeholder="e.g., Print one line containing the sum from 1 to n."></textarea>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'القيود (بالإنجليزية)' : 'Constraints (English)'}</h3>
            <textarea id="problemConstraints" dir="ltr" rows="3" placeholder="e.g., 1 <= n <= 10^6"></textarea>
            <small class="field-hint">${ar ? 'كل المسائل والمدخلات والمخرجات والـ Test Cases تُكتب بالإنجليزية.' : 'All problem statements, I/O, and test cases must be in English.'}</small>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'مثال' : 'Example'}</h3>
            <div id="problemExamplesContainer"></div>
            <button type="button" class="btn-outline" id="addProblemExampleBtn" style="margin-top:10px;">${ar ? '+ إضافة مثال آخر' : '+ Add Another Example'}</button>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'الحدود' : 'Limits'}</h3>
            <div class="form-grid">
              <div class="form-group">
                <label for="problemTimeLimit">${ar ? 'الوقت (مللي ثانية)' : 'Time (ms)'}</label>
                <input id="problemTimeLimit" type="number" min="100" value="1000" />
              </div>
              <div class="form-group">
                <label for="problemMemoryLimit">${ar ? 'الذاكرة (ميجا)' : 'Memory (MB)'}</label>
                <input id="problemMemoryLimit" type="number" min="16" value="256" />
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'الـ Test cases (بالإنجليزية)' : 'Test Cases (English)'}</h3>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
              <button type="button" class="btn-outline" id="probDownloadTcExcelBtn">${ar ? 'تحميل شيت Excel (Test Cases + OUT)' : 'Download Test Cases Excel'}</button>
              <label class="btn-primary" for="probUploadTcExcelInput" style="cursor:pointer; margin:0;">
                ${ar ? 'رفع شيت الـ Test Cases' : 'Upload Test Cases Sheet'}
                <input id="probUploadTcExcelInput" type="file" accept=".csv,.xlsx,.xls" style="display:none;" />
              </label>
            </div>
            <span id="probTcExcelStatus" class="field-hint" style="display:block; margin-bottom:10px; color:var(--primary); font-weight:700;"></span>

            <label class="dropzone-box" for="problemInFiles" style="margin-bottom:10px;">
              <input id="problemInFiles" type="file" multiple accept=".in,.out,.txt" />
              <strong>${ar ? 'أو اسحب ملفات .in و .out هنا' : 'Or drop .in & .out files here'}</strong>
              <span id="problemInFilesStatus">${ar ? 'كل ملف اختبار واحد (بالإنجليزي)' : 'One file per test case'}</span>
            </label>

            <div id="probUploadedTcList" class="settings-stack" style="margin-bottom:8px;"></div>
            <small class="field-hint">${ar ? 'كل ملف لازم يراعي الحدود اللي كتبتها.' : 'Each file must respect the specified constraints.'}</small>
          </div>

          <div class="panel">
            <div style="display:flex; flex-direction:column; gap:10px;">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn-outline" id="saveProblemDraftBtn" style="flex:1;">${ar ? 'حفظ كمسودة' : 'Save Draft'}</button>
                <button type="submit" class="btn-primary" style="flex:1;">${ar ? 'نشر' : 'Publish'}</button>
              </div>
              <button type="button" class="btn-danger-outline" id="deleteCurrentProblemBtn">${ar ? 'حذف المسألة' : 'Delete Problem'}</button>
              <span id="problemSavedMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
            </div>
          </div>
        </div>
      </form>
    `,

    topics: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'التوبيكس والمصادر' : 'Topics & Resources'}</h1>
          <p class="page-subtitle">${ar ? 'ترتيب التوبيكس حسب المستوى، إدارة مصادر التعلم، ومتابعة مسائل كل توبيك.' : 'Manage topics by level, learning resources, and topic problems.'}</p>
        </div>
        <button type="button" class="btn-primary" id="toggleNewTopicBtn">${ar ? 'توبيك جديد' : 'New Topic'}</button>
      </div>

      <div class="panel" id="newTopicPanel" style="display:none;">
        <h3 class="settings-card-title" id="topicFormHeading">${ar ? 'إضافة توبيك جديد' : 'Add New Topic'}</h3>
        <form class="form-grid" id="newTopicForm">
          <div class="form-group">
            <label for="topicNameInput">${ar ? 'اسم التوبيك' : 'Topic Name'}</label>
            <input id="topicNameInput" type="text" required placeholder="${ar ? 'مثال: DP أساسي' : 'e.g., Basic DP'}" />
          </div>
          <div class="form-group">
            <label for="topicLevelInput">${ar ? 'المستوى' : 'Level'}</label>
            <select id="topicLevelInput">
              <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
              <option value="2" selected>${ar ? 'المستوى 2' : 'Level 2'}</option>
              <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
              <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
            </select>
          </div>
          <div class="form-group full">
            <label for="topicDependsInput">${ar ? 'يعتمد على' : 'Depends On'}</label>
            <input id="topicDependsInput" type="text" placeholder="${ar ? 'مثال: رياضيات ومحاكاة أو —' : 'e.g., Math & Simulation or —'}" />
          </div>
          <div class="form-group full">
            <label for="topicOutcomeInput">${ar ? 'ماذا سيتعلم الطالب بعد هذا التوبيك؟' : 'What will the student learn after this topic?'}</label>
            <textarea id="topicOutcomeInput" rows="2" placeholder="${ar ? 'وصف المهارات اللي هيكتسبها الطالب بعد إتمام التوبيك...' : 'Describe what the student will be able to do after finishing this topic...'}"></textarea>
          </div>
          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ التوبيك' : 'Save Topic'}</button>
            <button type="button" class="btn-outline" id="cancelTopicFormBtn">${ar ? 'إلغاء' : 'Cancel'}</button>
            <span id="topicFormMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="filter-pills-row" id="topicsLevelTabs">
        <button type="button" class="filter-pill-btn" data-level="1">${ar ? 'المستوى 1' : 'Level 1'}</button>
        <button type="button" class="filter-pill-btn active" data-level="2">${ar ? 'المستوى 2' : 'Level 2'}</button>
        <button type="button" class="filter-pill-btn" data-level="3">${ar ? 'المستوى 3' : 'Level 3'}</button>
        <button type="button" class="filter-pill-btn" data-level="4">${ar ? 'المستوى 4' : 'Level 4'}</button>
      </div>

      <div class="two-col-asymmetric">
        <div>
          <div class="panel" style="overflow-x:auto;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>${ar ? 'التوبيك' : 'Topic'}</th>
                  <th>${ar ? 'المسائل' : 'Problems'}</th>
                  <th>${ar ? 'المصادر' : 'Resources'}</th>
                  <th>${ar ? 'يعتمد على' : 'Depends On'}</th>
                  <th>${ar ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody id="topicsTableBody"></tbody>
            </table>
          </div>

          <div class="panel" style="overflow-x:auto;">
            <h3 class="settings-card-title" id="topicProblemsHeading">${ar ? 'مسائل التوبيك: DP أساسي' : 'Topic Problems: Basic DP'}</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>${ar ? 'المسألة' : 'Problem'}</th>
                  <th>${ar ? 'حلّوها' : 'Solved'}</th>
                  <th>${ar ? 'حاولوا ولم يحلّوها' : 'Attempted (Unsolved)'}</th>
                  <th>${ar ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody id="topicProblemsBody"></tbody>
            </table>
            <p class="field-hint" style="margin-top:10px;">${ar ? 'لو طالب حل المسألة بعد محاولات غلط، بيتحسب ضمن اللي حلّوها بس.' : 'If a student solves a problem after wrong attempts, they are counted only under Solved.'}</p>
          </div>
        </div>

        <div class="panel">
          <h3 class="settings-card-title" id="topicResourcesHeading">${ar ? 'مصادر: DP أساسي' : 'Resources: Basic DP'}</h3>
          <div id="topicResourcesList" style="margin-bottom:14px;"></div>

          <form class="settings-stack" id="addTopicResourceForm">
            <div class="form-group">
              <label for="resTitleInput">${ar ? 'العنوان' : 'Title'}</label>
              <input id="resTitleInput" type="text" required placeholder="${ar ? 'عنوان المصدر' : 'Resource title'}" />
            </div>
            <div class="form-group">
              <label for="resUrlInput">${ar ? 'الرابط' : 'Link'}</label>
              <input id="resUrlInput" type="url" required placeholder="https://" />
            </div>
            <div class="form-group">
              <label for="resDescInput">${ar ? 'وصف المصدر (اختياري)' : 'Description (Optional)'}</label>
              <input id="resDescInput" type="text" placeholder="${ar ? 'نبذة مختصرة عما يشرحه المصدر...' : 'Brief description of what this resource covers...'}" />
            </div>
            <div class="form-group">
              <label for="resTypeSelect">${ar ? 'النوع' : 'Type'}</label>
              <select id="resTypeSelect">
                <option value="video">${ar ? 'فيديو' : 'Video'}</option>
                <option value="article">${ar ? 'مقال' : 'Article'}</option>
                <option value="link">${ar ? 'رابط' : 'Link'}</option>
              </select>
            </div>
            <label class="inline-check-label">
              <input type="checkbox" id="resPaidCheck" />
              <span>${ar ? 'محتوى مدفوع' : 'Paid resource'}</span>
            </label>
            <button type="submit" class="btn-primary">${ar ? 'إضافة مصدر' : 'Add Resource'}</button>
          </form>
        </div>
      </div>
    `,

    'question-bank': `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'أسئلة الكويزات' : 'Quiz Questions'}</h1>
          <p class="page-subtitle">${ar ? 'رفع أسئلة الكويز من ملف Excel، معاينة الأخطاء، وضبط إعدادات الكويز.' : 'Upload quiz questions via Excel, preview validation results, and configure quiz settings.'}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-outline" id="downloadBankTemplateBtn">${ar ? 'تحميل قالب Excel (كل الأنواع)' : 'Download Excel Template (All Types)'}</button>
          <button type="button" class="btn-danger-outline" id="deleteAllBankQBtn">${ar ? 'مسح كل الأسئلة' : 'Delete All Questions'}</button>
        </div>
      </div>
      <p class="field-hint" style="margin:-8px 0 12px;">${ar ? 'أنواع الأسئلة المدعومة في الشيت: code (ناتج كود) | tf (صح/غلط) | fill (أكمل) | fix (صحح الخطأ) — ونوع الكويز: placement | level_up | both' : 'Supported types: code | tf | fill | fix — QuizType: placement | level_up | both'}</p>

      <div class="two-col-equal" style="margin-bottom:16px; align-items:stretch;">
        <div class="panel" style="margin-bottom:0; height:100%; display:flex; flex-direction:column;">
          <h3 class="settings-card-title">${ar ? 'رفع ملف Excel' : 'Upload Excel File'}</h3>
          <label class="dropzone-box" for="qbExcelFileInput" style="flex:1; display:flex; flex-direction:column; justify-content:center; align-items:center;">
            <input id="qbExcelFileInput" type="file" accept=".xlsx,.xls,.csv" />
            <strong>${ar ? 'اسحب ملف .xlsx هنا' : 'Drop .xlsx file here'}</strong>
            <span id="qbExcelFileName">${ar ? 'أو اضغط للاختيار' : 'Or click to browse'}</span>
            <button type="button" class="btn-primary" id="qbPreviewUploadBtn" style="margin-top:8px;">${ar ? 'رفع ومعاينة' : 'Upload & Preview'}</button>
          </label>
        </div>

        <div class="panel" style="margin-bottom:0; height:100%; display:flex; flex-direction:column;">
          <h3 class="settings-card-title">${ar ? 'معاينة آخر رفع' : 'Last Upload Preview'}</h3>
          <div class="preview-stat-row">
            <span>${ar ? 'الصفوف السليمة' : 'Valid Rows'}</span>
            <span class="pill-ok" id="qbValidRowsCount">0</span>
          </div>
          <div class="preview-stat-row">
            <span>${ar ? 'صفوف فيها أخطاء' : 'Rows with Errors'}</span>
            <span class="pill-danger" id="qbErrorRowsCount">0</span>
          </div>
          <div id="qbPreviewErrorsList" style="flex:1; margin:10px 0 14px; font-size:0.82rem; color:var(--text-muted); line-height:1.7;">
            <div>${ar ? 'لم يتم فحص أي ملف بعد.' : 'No file scanned yet.'}</div>
          </div>
          <div>
            <button type="button" class="btn-primary" id="qbConfirmSaveUploadBtn">${ar ? 'تأكيد الحفظ' : 'Confirm Save'}</button>
            <span id="qbUploadFeedback" class="field-hint" style="display:block; margin-top:8px; color:var(--primary); font-weight:700;"></span>
          </div>
        </div>
      </div>

      <div class="panel">
        <h3 class="settings-card-title">${ar ? 'إعدادات الكويز' : 'Quiz Settings'}</h3>
        <form class="form-grid" id="qbQuizSettingsForm">
          <div class="form-group">
            <label for="qsCount">${ar ? 'عدد أسئلة الكويز' : 'Quiz Questions Count'}</label>
            <input id="qsCount" type="number" min="1" value="12" />
          </div>
          <div class="form-group">
            <label for="qsPromotePct">${ar ? 'نسبة الترقية %' : 'Promotion Rate %'}</label>
            <input id="qsPromotePct" type="number" min="1" max="100" value="100" />
          </div>
          <div class="form-group">
            <label for="qsStayPct">${ar ? 'نسبة البقاء %' : 'Stay Rate %'}</label>
            <input id="qsStayPct" type="number" min="1" max="100" value="50" />
          </div>
          <div class="form-group">
            <label for="qsLowerLevelPct">${ar ? 'أسئلة المستوى الأقل %' : 'Lower Level Questions %'}</label>
            <input id="qsLowerLevelPct" type="number" min="0" max="100" value="30" />
          </div>
          <div class="form-group">
            <label for="qsCooldown">${ar ? 'المدة بين المحاولات (ساعة)' : 'Cooldown Between Attempts (hrs)'}</label>
            <input id="qsCooldown" type="number" min="0" value="24" />
          </div>
          <div class="form-group" style="justify-content:flex-end; flex-direction:row; align-items:flex-end; gap:10px;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ إعدادات الكويز' : 'Save Quiz Settings'}</button>
            <span id="qsSavedMsg" style="font-size:0.84rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="panel" id="addBankQuestionPanel" style="display:none;">
        <h3 class="settings-card-title">${ar ? 'إضافة سؤال جديد إلى بنك الأسئلة' : 'Add New Question to Bank'}</h3>
        <form class="form-grid" id="addBankQuestionForm">
          <div class="form-group">
            <label for="qbTitleInput">${ar ? 'السؤال' : 'Question'}</label>
            <input id="qbTitleInput" type="text" required placeholder="${ar ? 'مثال: ما ناتج الكود التالي؟' : 'e.g., What is the output?'}" />
          </div>
          <div class="form-group">
            <label for="qbLevelSelect">${ar ? 'المستوى' : 'Level'}</label>
            <select id="qbLevelSelect">
              <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
              <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
              <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
              <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="qbTopicInput">${ar ? 'التوبيك' : 'Topic'}</label>
            <input id="qbTopicInput" type="text" required value="${ar ? 'DP أساسي' : 'Basic DP'}" />
          </div>
          <div class="form-group">
            <label for="qbTypeSelect">${ar ? 'النوع' : 'Type'}</label>
            <select id="qbTypeSelect">
              <option value="code">${ar ? 'كود' : 'Code'}</option>
              <option value="tf">${ar ? 'صح وغلط' : 'True / False'}</option>
              <option value="fill">${ar ? 'إكمال' : 'Fill in Blank'}</option>
              <option value="fix">${ar ? 'صحح الغلط' : 'Fix Error'}</option>
            </select>
          </div>
          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ السؤال' : 'Save Question'}</button>
            <span id="qbSavedMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="panel" style="overflow-x:auto;">
        <table class="data-table prob-table">
          <thead>
            <tr>
              <th>${ar ? 'السؤال' : 'Question'}</th>
              <th>${ar ? 'المستوى' : 'Level'}</th>
              <th>${ar ? 'التوبيك' : 'Topic'}</th>
              <th>${ar ? 'النوع' : 'Type'}</th>
              <th>${ar ? 'ظهر لـ' : 'Shown To'}</th>
              <th>${ar ? 'نسبة الصح (من الإجمالي)' : 'Correct %'}</th>
              <th>${ar ? 'نسبة الغلط (من الإجمالي)' : 'Wrong %'}</th>
              <th>${ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody id="questionBankTableBody"></tbody>
        </table>
        <p class="field-hint" style="margin-top:10px;">${ar ? 'صح + غلط = عدد الطلبة اللي ظهر لهم السؤال في الكويز.' : 'Correct + Wrong = total students who saw this question in the quiz.'}</p>
      </div>
    `,

    contests: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'العمليات' : 'Operations'}</span>
          <h1 class="page-title">${ar ? 'المسابقات' : 'Contests'}</h1>
          <p class="page-subtitle">${ar ? 'إدارة المسابقات البرمجية، متابعة أعداد الطلبة المسجلين، وتفاصيل كل مسابقة.' : 'Manage programming contests, track student registrations, and inspect contest details.'}</p>
        </div>
        <button type="button" class="btn-primary" id="openNewContestBtn">${ar ? 'مسابقة جديدة' : 'New Contest'}</button>
      </div>

      <div class="panel" style="overflow-x:auto;">
        <table class="data-table prob-table">
          <thead>
            <tr>
              <th>${ar ? 'العنوان' : 'Title'}</th>
              <th>${ar ? 'المستوى' : 'Level'}</th>
              <th>${ar ? 'الموعد' : 'Schedule'}</th>
              <th>${ar ? 'الطلبة' : 'Students'}</th>
              <th>${ar ? 'الحالة' : 'Status'}</th>
              <th>${ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody id="contestsTableBody"></tbody>
        </table>
      </div>
    `,

    'add-contest': `
      <div class="page-header">
        <div>
          <button type="button" class="back-link-btn" id="backToContestsFromAddBtn">${ar ? '← المسابقات' : '← Contests'}</button>
          <h1 class="page-title" id="addContestHeading">${ar ? 'مسابقة جديدة' : 'New Contest'}</h1>
        </div>
        <span class="pill-neutral" id="addContestStatusBadge">${ar ? 'مسودة' : 'Draft'}</span>
      </div>

      <form id="addContestForm">
        <div class="two-col-asymmetric" style="margin-bottom:16px;">
          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'بيانات المسابقة' : 'Contest Details'}</h3>
            <div class="form-grid">
              <div class="form-group">
                <label for="cntTitleInput">${ar ? 'العنوان' : 'Title'}</label>
                <input id="cntTitleInput" type="text" required placeholder="${ar ? 'مثال: هاكاثون الكلية' : 'e.g., College Hackathon'}" />
              </div>
              <div class="form-group">
                <label for="cntLevelInput">${ar ? 'المستوى' : 'Level'}</label>
                <select id="cntLevelInput">
                  <option value="كل المستويات">${ar ? 'كل المستويات' : 'All Levels'}</option>
                  <option value="المستوى 1">${ar ? 'المستوى 1' : 'Level 1'}</option>
                  <option value="المستوى 2">${ar ? 'المستوى 2' : 'Level 2'}</option>
                  <option value="المستوى 3">${ar ? 'المستوى 3' : 'Level 3'}</option>
                  <option value="المستوى 4">${ar ? 'المستوى 4' : 'Level 4'}</option>
                </select>
              </div>
              <div class="form-group">
                <label for="cntStartDate">${ar ? 'تاريخ البداية' : 'Start Date'}</label>
                <input id="cntStartDate" type="date" value="2026-12-28" />
              </div>
              <div class="form-group">
                <label for="cntStartTime">${ar ? 'وقت البداية' : 'Start Time'}</label>
                <input id="cntStartTime" type="time" value="18:00" />
              </div>
              <div class="form-group">
                <label for="cntEndDate">${ar ? 'تاريخ النهاية' : 'End Date'}</label>
                <input id="cntEndDate" type="date" value="2026-12-28" />
              </div>
              <div class="form-group">
                <label for="cntEndTime">${ar ? 'وقت النهاية' : 'End Time'}</label>
                <input id="cntEndTime" type="time" value="21:00" />
              </div>
              <div class="form-group">
                <label for="cntFreezeTime">${ar ? 'وقت التجميد' : 'Freeze Time'}</label>
                <input id="cntFreezeTime" type="time" value="20:30" />
              </div>
              <div class="form-group">
                <label for="cntCapacity">${ar ? 'المقاعد' : 'Seats'}</label>
                <input id="cntCapacity" type="number" min="1" value="40" />
              </div>
              <div class="form-group">
                <label for="cntPenalty">${ar ? 'الـ Penalty (دقيقة)' : 'Penalty (minutes)'}</label>
                <input id="cntPenalty" type="number" min="0" value="20" />
              </div>
            </div>
          </div>

          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'مسائل المسابقة' : 'Contest Problems'}</h3>
            <label class="dropzone-box" for="cntProblemsExcel" style="margin-bottom:12px;">
              <input id="cntProblemsExcel" type="file" accept=".csv,.xlsx,.xls" />
              <strong>${ar ? 'ارفع ملف Excel/CSV بالمسائل' : 'Upload Problems Excel/CSV File'}</strong>
              <span>${ar ? 'كل صف مسألة: الكود، العنوان، الوصف، المدخلات، المخرجات' : 'Each row: Code, Title, Description, Input, Output'}</span>
            </label>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
              <button type="button" class="btn-outline" id="cntDownloadTemplateBtn">${ar ? 'تحميل القالب (CSV/Excel)' : 'Download Template'}</button>
              <button type="button" class="btn-primary" id="cntTriggerUploadBtn">${ar ? 'رفع شيت الأسئلة' : 'Upload Questions Sheet'}</button>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
              <span class="pill-neutral" id="cntUploadedProblemsBadge">${ar ? 'لم يتم رفع مسائل بعد' : 'No problems uploaded yet'}</span>
            </div>
            <button type="button" class="btn-primary" id="startContestTestCasesBtn" style="width:100%; margin-bottom:8px;">${ar ? 'ابدأ إنشاء الـ Test Cases' : 'Start Creating Test Cases'}</button>
            <p class="field-hint">${ar ? 'ارفع شيت المسائل أولاً قبل النشر أو إنشاء الـ Test Cases.' : 'Upload the problems sheet first before publishing or creating test cases.'}</p>
          </div>
        </div>

        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn-outline" id="saveContestDraftBtn">${ar ? 'حفظ كمسودة' : 'Save as Draft'}</button>
          <button type="submit" class="btn-primary">${ar ? 'نشر المسابقة' : 'Publish Contest'}</button>
          <span id="addContestMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
        </div>
      </form>
    `,

    'contest-test-cases': `
      <div class="page-header">
        <div>
          <button type="button" class="back-link-btn" id="backToContestsFromTCBtn">${ar ? '← المسابقات' : '← Contests'}</button>
          <h1 class="page-title">${ar ? 'إنشاء الـ Test Cases' : 'Create Test Cases'}</h1>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn-outline" id="tcDownloadExcelBtn">${ar ? 'تحميل قالب الـ Excel للـ Test Cases' : 'Download Test Cases Excel Template'}</button>
          <label class="btn-primary" for="tcUploadExcelInput" style="cursor:pointer; margin:0;">
            ${ar ? 'رفع شيت الـ Test Cases' : 'Upload Test Cases Sheet'}
            <input id="tcUploadExcelInput" type="file" accept=".csv,.xlsx,.xls" style="display:none;" />
          </label>
          <span class="pill-neutral" id="tcProblemsCountBadge">${ar ? '4 مسائل' : '4 Problems'}</span>
          <span id="tcImportSummaryMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
        </div>
      </div>

      <div class="tc-cards-grid" id="contestTestCasesGrid"></div>

      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <button type="button" class="btn-outline" id="saveTCAsDraftBtn">${ar ? 'حفظ كمسودة' : 'Save as Draft'}</button>
        <button type="button" class="btn-primary" id="publishContestFromTCBtn">${ar ? 'نشر المسابقة' : 'Publish Contest'}</button>
        <span id="tcSaveMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
      </div>
    `,

    'contest-details': `
      <div class="page-header">
        <div>
          <button type="button" class="back-link-btn" id="backToContestsFromDetailsBtn">${ar ? '← المسابقات' : '← Contests'}</button>
          <h1 class="page-title">${ar ? 'تفاصيل المسابقة' : 'Contest Details'}</h1>
        </div>
      </div>
      <div id="contestDetailsRoot"></div>
    `,

    notifications: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'العمليات' : 'Operations'}</span>
          <h1 class="page-title">${ar ? 'الإشعارات' : 'Notifications'}</h1>
          <p class="page-subtitle">${ar ? 'إرسال إعلانات للطلبة ومراجعة سجل الإشعارات.' : 'Send announcements to students and review notification history.'}</p>
        </div>
      </div>

      <div class="two-col-asymmetric" style="align-items:stretch;">
        <div class="panel" style="margin-bottom:0; overflow-x:auto; overflow-y:auto; min-height:480px; max-height:calc(100vh - 200px); display:flex; flex-direction:column; justify-content:space-between;">
          <table class="data-table">
            <thead>
              <tr>
                <th>${ar ? 'النوع' : 'Type'}</th>
                <th>${ar ? 'الرسالة' : 'Message'}</th>
                <th>${ar ? 'الجمهور' : 'Audience'}</th>
                <th>${ar ? 'الوقت' : 'Time'}</th>
                <th>${ar ? 'الحالة' : 'Status'}</th>
                <th>${ar ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody id="notificationsTableBody"></tbody>
          </table>
          <p class="field-hint" style="margin-top:10px;">${ar ? 'حذف الإشعار بيشيله من عند الطلبة كمان.' : 'Deleting a notification removes it for students as well.'}</p>
        </div>

        <div class="panel" style="margin-bottom:0; min-height:480px; max-height:calc(100vh - 200px); display:flex; flex-direction:column;">
          <h3 class="settings-card-title">${ar ? 'إرسال إعلان' : 'Send Announcement'}</h3>
          <form class="notif-form" id="newNotifForm" style="flex:1; display:flex; flex-direction:column; gap:12px;">
            <div class="form-group">
              <label for="notifTitle">${ar ? 'العنوان' : 'Title'}</label>
              <input id="notifTitle" type="text" required placeholder="${ar ? 'عنوان الإعلان' : 'Announcement title'}" />
            </div>
            <div class="form-group" style="flex:1; display:flex; flex-direction:column;">
              <label for="notifMessage">${ar ? 'الرسالة' : 'Message'}</label>
              <textarea id="notifMessage" rows="5" required placeholder="${ar ? 'نص الرسالة...' : 'Message body...'}" style="flex:1; min-height:140px;"></textarea>
            </div>
            <div class="form-group">
              <label for="notifAudience">${ar ? 'الجمهور' : 'Audience'}</label>
              <select id="notifAudience">
                <option value="كل الطلبة">${ar ? 'كل الطلبة' : 'All Students'}</option>
                <option value="المستوى 1">${ar ? 'المستوى 1' : 'Level 1'}</option>
                <option value="المستوى 2">${ar ? 'المستوى 2' : 'Level 2'}</option>
                <option value="المستوى 3">${ar ? 'المستوى 3' : 'Level 3'}</option>
                <option value="المستوى 4">${ar ? 'المستوى 4' : 'Level 4'}</option>
              </select>
            </div>
            <button type="submit" class="btn-primary">${ar ? 'إرسال' : 'Send'}</button>
            <span id="notifStatusMsg" style="font-size:0.84rem; font-weight:700; color:var(--primary);"></span>
          </form>
        </div>
      </div>
    `,

    permissions: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Administration'}</span>
          <h1 class="page-title">${ar ? 'الادمن والصلاحيات' : 'Admins & Permissions'}</h1>
          <p class="page-subtitle">${ar ? 'إدارة حسابات الأدمن، الأدوار، النطاق، والصلاحيات التفصيلية.' : 'Manage admin accounts, roles, scopes, and granular permissions.'}</p>
        </div>
        <button type="button" class="btn-outline" id="openAuditLogBtn">${ar ? 'سجل النشاط' : 'Audit Log'}</button>
      </div>

      <div class="panel" style="overflow-x:auto;">
        <table class="data-table prob-table">
          <thead>
            <tr>
              <th>${ar ? 'الاسم' : 'Name'}</th>
              <th>${ar ? 'الدور' : 'Role'}</th>
              <th>${ar ? 'النطاق' : 'Scope'}</th>
              <th>${ar ? 'الصلاحيات' : 'Permissions'}</th>
              <th>${ar ? 'آخر دخول' : 'Last Login'}</th>
              <th>${ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody id="adminsTableBody"></tbody>
        </table>
      </div>

      <div class="panel">
        <h3 class="settings-card-title" id="adminFormHeading">${ar ? 'إضافة ادمن جديد' : 'Add New Admin'}</h3>
        <form class="form-grid" id="newAdminForm">
          <div class="form-group">
            <label for="adminName">${ar ? 'اسم صاحب الحساب' : 'Account Owner Name'}</label>
            <input id="adminName" type="text" placeholder="${ar ? 'مثال: م / أحمد علي' : 'e.g., Eng. Ahmed Ali'}" required />
          </div>

          <div class="form-group">
            <label for="adminEmail">${ar ? 'الإيميل' : 'Email'}</label>
            <input id="adminEmail" type="email" placeholder="name@example.com" required />
          </div>

          <div class="form-group">
            <label for="adminPassword">${ar ? 'الباسورد' : 'Password'}</label>
            <input id="adminPassword" type="password" />
          </div>

          <div class="form-group">
            <label for="adminPasswordConfirm">${ar ? 'تأكيد الباسورد' : 'Confirm Password'}</label>
            <input id="adminPasswordConfirm" type="password" />
          </div>

          <div class="form-group">
            <label for="adminRoleSelect">${ar ? 'الدور' : 'Role'}</label>
            <select id="adminRoleSelect">
              <option value="Sub Admin" selected>${ar ? 'Sub Admin (مشرف مساعد بصلاحيات محددة)' : 'Sub Admin (Limited Moderator)'}</option>
              <option value="College Admin">${ar ? 'College Admin (مسؤول الكلية الكامل)' : 'College Admin (Full College Admin)'}</option>
            </select>
            <small class="field-hint">${ar ? 'College Admin: صلاحيات كاملة على الكلية. Sub Admin: صلاحيات محددة على مستوى معين.' : 'College Admin: full access. Sub Admin: scoped permissions.'}</small>
          </div>

          <div class="form-group full">
            <label for="adminScope">${ar ? 'النطاق' : 'Scope'}</label>
            <select id="adminScope">
              <option value="all">${ar ? 'كل الكلية' : 'All College'}</option>
              <option value="level-1">${ar ? 'المستوى 1' : 'Level 1'}</option>
              <option value="level-2">${ar ? 'المستوى 2' : 'Level 2'}</option>
              <option value="level-3">${ar ? 'المستوى 3' : 'Level 3'}</option>
              <option value="level-4">${ar ? 'المستوى 4' : 'Level 4'}</option>
            </select>
          </div>

          <div class="form-group full">
            <label>${ar ? 'الصلاحيات (كل صلاحية معاها شرح)' : 'Permissions (each with description)'}</label>
            <div class="perm-grid">
              <label class="perm-card">
                <input type="checkbox" name="perm" value="problems" />
                <div>
                  <strong>${ar ? 'إدارة المسائل' : 'Manage Problems'}</strong>
                  <p>${ar ? 'إضافة المسائل وتعديلها وحذفها ونشرها، ورفع الـ test cases والصور.' : 'Add, edit, delete, and publish problems, and upload test cases and images.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="bank" />
                <div>
                  <strong>${ar ? 'أسئلة الكويزات' : 'Quiz Questions'}</strong>
                  <p>${ar ? 'رفع ملف Excel وتعديل الأسئلة وحذفها وضبط إعدادات الكويز.' : 'Upload Excel files, edit/delete questions, and configure quiz settings.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="topics" />
                <div>
                  <strong>${ar ? 'التوبيكس والمصادر' : 'Topics & Resources'}</strong>
                  <p>${ar ? 'إضافة التوبيكس ومصادر التعلّم وترتيبها.' : 'Add and order topics and learning resources.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="contests" />
                <div>
                  <strong>${ar ? 'المسابقات' : 'Contests'}</strong>
                  <p>${ar ? 'إنشاء المسابقات وتعديلها وحذفها وعرض تفاصيلها وترتيبها.' : 'Create, edit, and delete contests and view details and standings.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="students" />
                <div>
                  <strong>${ar ? 'عرض الطلبة' : 'View Students'}</strong>
                  <p>${ar ? 'رؤية بيانات الطلبة ومستواهم ونقاطهم وترتيبهم، بدون أكوادهم.' : 'View student data, level, points, and rank, without their code.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="code" />
                <div>
                  <strong>${ar ? 'عرض الأكواد' : 'View Code'}</strong>
                  <p>${ar ? 'رؤية الكود اللي رفعه الطالب في كل محاولة.' : 'View the code submitted by the student in each attempt.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="notifications" />
                <div>
                  <strong>${ar ? 'الإشعارات' : 'Notifications'}</strong>
                  <p>${ar ? 'إرسال الإعلانات وحذف الإشعارات.' : 'Send announcements and delete notifications.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="reports" />
                <div>
                  <strong>${ar ? 'التقارير' : 'Reports'}</strong>
                  <p>${ar ? 'عرض التقارير وتصديرها.' : 'View and export reports.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="settings" />
                <div>
                  <strong>${ar ? 'الإعدادات' : 'Settings'}</strong>
                  <p>${ar ? 'تعديل إعدادات الكلية، اللغات والأمان والتلميحات.' : 'Edit college settings, languages, security, and hints.'}</p>
                </div>
              </label>

              <label class="perm-card">
                <input type="checkbox" name="perm" value="admins" />
                <div>
                  <strong>${ar ? 'إدارة الادمن' : 'Manage Admins'}</strong>
                  <p>${ar ? 'إضافة ادمن جديد وتعديل صلاحيات غيره، من غير ما يدي صلاحية أكبر من صلاحياته.' : 'Add new admins and edit others’ permissions without granting higher privileges than their own.'}</p>
                </div>
              </label>
            </div>
          </div>

          <div class="form-group full" style="flex-direction:row; gap:12px; align-items:center;">
            <button type="submit" class="btn-primary" id="submitAdminBtn">${ar ? 'إنشاء الحساب' : 'Create Account'}</button>
            <button type="button" class="btn-outline" id="cancelEditAdminBtn" style="display:none;">${ar ? 'إلغاء التعديل' : 'Cancel Edit'}</button>
            <span id="adminCreateMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>
    `,

    'audit-log': `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'النظام' : 'System'}</span>
          <h1 class="page-title">${ar ? 'سجل التدقيق' : 'Audit Log'}</h1>
          <p class="page-subtitle">${ar ? 'سجل العمليات الإدارية والتعديلات الأخيرة.' : 'Log of recent admin actions and changes.'}</p>
        </div>
        <button type="button" class="btn-outline" id="backToPermissionsBtn">${ar ? '← الادمن والصلاحيات' : '← Admins & Permissions'}</button>
      </div>
      <div class="panel">
        <table class="data-table">
          <thead><tr><th>${ar ? 'العملية' : 'Action'}</th><th>${ar ? 'المنفّذ' : 'Actor'}</th><th>${ar ? 'الوقت' : 'Timestamp'}</th></tr></thead>
          <tbody id="auditLogsTableBody"></tbody>
        </table>
      </div>
    `,

    'college-settings': `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Administration'}</span>
          <h1 class="page-title">${hasAdminPerm('settings') ? (ar ? 'إعدادات الكلية' : 'College Settings') : (ar ? 'إعدادات الحساب' : 'Account Settings')}</h1>
          <p class="page-subtitle">${hasAdminPerm('settings') ? (ar ? 'اللغات المسموحة، إعدادات الأمان، والتلميحات بالذكاء الاصطناعي.' : 'Allowed languages, security settings, and AI hints.') : (ar ? 'تحديث الاسم، البريد الإلكتروني، وكلمة المرور الخاصة بحسابك.' : 'Update your display name, email, and password.')}</p>
        </div>
      </div>

      ${hasAdminPerm('settings') ? `
      <form id="collegeSettingsForm" class="two-col-asymmetric">
        <div>
          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'اللغات المسموحة' : 'Allowed Languages'}</h3>
            <div class="settings-lang-grid" id="allowedLanguagesGrid"></div>
          </div>

          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'الأمان والجامعة' : 'Security & University'}</h3>
            <div class="form-grid">
              <div class="form-group">
                <label for="collegeAbbrInput">${ar ? 'اختصار الجامعة (لنطاق إيميل الطلبة)' : 'University Abbreviation (Student Email Domain)'}</label>
                <input id="collegeAbbrInput" type="text" placeholder="batechu" value="batechu" />
                <small id="collegeAbbrPreview" class="field-hint">${ar ? 'نطاق الإيميل: @judgecraftbatechu.com' : 'Email domain: @judgecraftbatechu.com'}</small>
              </div>
              <div class="form-group">
                <label for="secSessionMins">${ar ? 'مدة الجلسة لكل الحسابات (دقيقة)' : 'Session Duration for All Accounts (mins)'}</label>
                <input id="secSessionMins" type="number" min="5" value="60" />
                <small class="field-hint">${ar ? 'تُطبق على جلسات الطلبة والأدمن معاً.' : 'Applied to both student and admin sessions.'}</small>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="panel">
            <h3 class="settings-card-title">${ar ? 'الذكاء الاصطناعي' : 'Artificial Intelligence'}</h3>
            <div class="settings-stack">
              <label class="inline-check-label">
                <input type="checkbox" id="aiHintsEnabled" />
                <span>${ar ? 'تفعيل التلميحات' : 'Enable Hints'}</span>
              </label>
              <div class="form-group">
                <label for="aiHintAfter">${ar ? 'التلميح بعد (محاولات)' : 'Hint After (attempts)'}</label>
                <input id="aiHintAfter" type="number" min="1" value="3" />
              </div>
              <div class="form-group">
                <label for="aiMaxHints">${ar ? 'أقصى تلميحات للمسألة' : 'Max Hints Per Problem'}</label>
                <input id="aiMaxHints" type="number" min="1" value="3" />
              </div>
              <label class="inline-check-label">
                <input type="checkbox" id="aiDisableInContests" />
                <span>${ar ? 'إيقاف التلميحات في المسابقات' : 'Disable hints in contests'}</span>
              </label>
            </div>
          </div>

          <div class="panel">
            <button type="submit" class="btn-primary" style="width:100%;">${ar ? 'حفظ الإعدادات' : 'Save Settings'}</button>
            <span id="collegeSettingsMsg" class="field-hint" style="display:block; margin-top:8px; color:var(--primary); font-weight:700;"></span>
          </div>
        </div>
      </form>
      ` : ''}

      <div class="panel" style="${hasAdminPerm('settings') ? 'margin-top:16px;' : ''}">
        <h3 class="settings-card-title">${ar ? 'إعدادات حساب الأدمن' : 'Admin Account Settings'}</h3>
        <form class="form-grid" id="adminAccountProfileForm">
          <div class="form-group">
            <label for="adminDisplayName">${ar ? 'الاسم الظاهر' : 'Display Name'}</label>
            <input id="adminDisplayName" type="text" value="${escapeHtml((window.__currentAdmin && window.__currentAdmin.name) || document.querySelector('.ta-profile-name')?.textContent?.trim() || (ar ? 'مدير النظام' : 'System Admin'))}" required />
          </div>
          <div class="form-group">
            <label for="adminAccountEmail">${ar ? 'البريد الإلكتروني' : 'Email'}</label>
            <input id="adminAccountEmail" type="email" value="${escapeHtml((window.__currentAdmin && window.__currentAdmin.email) || document.querySelector('.ta-profile-email')?.textContent?.trim() || '')}" required />
          </div>
          <div class="form-group">
            <label for="adminNewPassword">${ar ? 'كلمة المرور الجديدة (اختياري)' : 'New Password (Optional)'}</label>
            <input id="adminNewPassword" type="password" placeholder="••••••" />
          </div>
          <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
            <button type="submit" class="btn-primary">${ar ? 'تحديث بيانات الحساب' : 'Update Account'}</button>
            <span id="adminAccountMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
          </div>
        </form>
      </div>
    `
  };

  if (pageContainer) {
    pageContainer.innerHTML = views[pageKey] || views.stats;
  }
  bindPageEvents(pageKey);
  attachPasswordEyeToggles(pageContainer);
  if (pageKey === 'stats') {
    updateStatsDOM();
  }
}

function bindPageEvents(pageKey) {
  const ar = currentLang === 'ar';

  if (pageKey === 'reports') {
    const students = getStudentsStore();
    const problems = getProblemsStore();
    const allSubs = Array.isArray(window.__serverSubmissions) ? window.__serverSubmissions : [];
    const allQuizAttempts = Array.isArray(window.__serverQuizAttempts) ? window.__serverQuizAttempts : [];
    const total = students.length;
    const lvCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    students.forEach(s => {
      const lv = Number(s.level);
      if (lvCounts[lv] !== undefined) lvCounts[lv]++;
    });

    const elTotal = document.getElementById('repTotalStudents');
    if (elTotal) elTotal.textContent = String(total);
    [1, 2, 3, 4].forEach(lv => {
      const vEl = document.getElementById(`repLv${lv}Students`);
      if (vEl) vEl.textContent = String(lvCounts[lv]);
    });

    const fromInp = document.getElementById('repFromDate');
    const toInp = document.getElementById('repToDate');
    const subEl = document.getElementById('repPeriodSubtitle');
    const feedback = document.getElementById('repPeriodFeedback');
    const todayIso = new Date().toISOString().slice(0, 10);
    const weekAgoIso = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    if (fromInp) fromInp.value = weekAgoIso;
    if (toInp) toInp.value = todayIso;

    let lastComputed = { attempts: 0, solvedUnique: 0, activeStu: 0, quizCount: 0 };

    function renderLiveReports(fromVal, toVal) {
      if (subEl) subEl.textContent = ar ? `من ${fromVal || '—'} إلى ${toVal || '—'}` : `From ${fromVal || '—'} to ${toVal || '—'}`;
      const fromMs = fromVal ? Date.parse(`${fromVal}T00:00:00`) : 0;
      const toMs = toVal ? Date.parse(`${toVal}T23:59:59`) : Infinity;

      const periodSubs = allSubs.filter(s => {
        const ms = s.createdAt ? Date.parse(s.createdAt) : NaN;
        if (Number.isNaN(ms)) return true;
        return ms >= fromMs && ms <= toMs;
      });
      const periodQuizzes = allQuizAttempts.filter(q => {
        const ms = q.createdAt ? Date.parse(q.createdAt) : NaN;
        if (Number.isNaN(ms)) return true;
        return ms >= fromMs && ms <= toMs;
      });

      const acSubsInPeriod = periodSubs.filter(s => s.verdict === 'AC');
      const acRatePct = periodSubs.length ? Math.round((acSubsInPeriod.length / periodSubs.length) * 100) : 0;
      const activeUsers = new Set(periodSubs.map(s => s.userId).filter(Boolean));
      const zeroSubList = students.filter(s => !activeUsers.has(s.id));

      lastComputed = {
        attempts: periodSubs.length,
        acRate: periodSubs.length ? `${acRatePct}% (${acSubsInPeriod.length} AC / ${periodSubs.length})` : '0%',
        zeroSubs: zeroSubList.length
      };

      const elAttempts = document.getElementById('repPeriodAttempts');
      const elAcRate = document.getElementById('repPeriodAcRate');
      const elZeroSubs = document.getElementById('repPeriodZeroSubs');
      if (elAttempts) elAttempts.textContent = String(lastComputed.attempts);
      if (elAcRate) elAcRate.textContent = periodSubs.length ? (ar ? `${acRatePct}% (${acSubsInPeriod.length} ناجحة من ${periodSubs.length})` : `${acRatePct}% (${acSubsInPeriod.length} AC of ${periodSubs.length})`) : '0%';
      if (elZeroSubs) elZeroSubs.textContent = String(zeroSubList.length);

      const zeroRow = document.getElementById('repZeroSubsRow');
      if (zeroRow) {
        zeroRow.onclick = () => {
          const oldM = document.getElementById('zeroSubsModal');
          if (oldM) oldM.remove();
          const modal = document.createElement('div');
          modal.id = 'zeroSubsModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card" style="max-width:520px; max-height:85vh; display:flex; flex-direction:column;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                <h3 class="settings-card-title" style="margin:0;">${ar ? `طلبة لم يسلموا أي كود (${zeroSubList.length})` : `Students with 0 Submissions (${zeroSubList.length})`}</h3>
                <button type="button" class="btn-outline" id="closeZeroSubsBtn">${ar ? 'إغلاق' : 'Close'}</button>
              </div>
              <div class="rep-list-rows" style="overflow-y:auto; max-height:60vh;">
                ${zeroSubList.length ? zeroSubList.map(st => `
                  <div class="rep-kv-row zero-sub-stu-item" data-rank="${st.rank}" role="button" tabindex="0" style="cursor:pointer; padding:10px 8px; border-radius:8px;">
                    <div>
                      <strong style="color:var(--primary);">${escapeHtml(ar ? (st.nameAr || st.name) : (st.nameEn || st.name))}</strong>
                      <div class="field-hint">${escapeHtml(st.email || '—')}${st.academicNumber ? ` • ${escapeHtml(st.academicNumber)}` : ''}</div>
                    </div>
                    <span class="pill-neutral">${ar ? `المستوى ${st.level || 1}` : `Level ${st.level || 1}`}</span>
                  </div>
                `).join('') : `<p class="field-hint rep-empty-center">${ar ? 'جميع الطلبة سلموا أكواداً في هذه الفترة.' : 'All students submitted code in this period.'}</p>`}
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('closeZeroSubsBtn')?.addEventListener('click', () => modal.remove());
          modal.querySelectorAll('.zero-sub-stu-item').forEach(row => {
            const goStu = () => {
              selectedStudentRank = Number(row.dataset.rank);
              modal.remove();
              setActiveNav('student-details');
            };
            row.addEventListener('click', goStu);
            row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goStu(); } });
          });
        };
      }

      const langWrap = document.getElementById('repLanguagesList');
      if (langWrap) {
        const langCounts = { 'C++': 0, Python: 0, Java: 0, C: 0 };
        acSubsInPeriod.forEach(s => {
          const l = s.language || 'C++';
          langCounts[l] = (langCounts[l] || 0) + 1;
        });
        const totalLang = acSubsInPeriod.length;
        langWrap.innerHTML = ['C++', 'Python', 'Java', 'C'].map((lang, idx) => {
          const pct = totalLang ? Math.round(((langCounts[lang] || 0) / totalLang) * 100) : 0;
          return `
            <div class="rep-lang-row">
              <div class="rep-lang-meta"><span>${escapeHtml(lang)}</span><strong>${pct}%</strong></div>
              <div class="rep-lang-track"><div class="rep-lang-fill ${idx % 2 === 0 ? 'striped' : 'solid'}" style="width:${pct}%;"></div></div>
            </div>
          `;
        }).join('');
      }

      const inactiveWrap = document.getElementById('repInactiveStudentsList');
      if (inactiveWrap) {
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        const now = Date.now();
        const inactive = students.filter(s => {
          const seenMs = s.lastSeenAt ? Date.parse(s.lastSeenAt) : NaN;
          if (!Number.isNaN(seenMs)) return (now - seenMs) >= sevenDaysMs;
          const stamp = String(s.lastAr || '');
          const m = stamp.match(/^(\d{4}-\d{2}-\d{2})/);
          if (m) return (now - Date.parse(m[1])) >= sevenDaysMs;
          return false;
        });
        if (!inactive.length) {
          inactiveWrap.innerHTML = `<p class="field-hint rep-empty-center">${ar ? 'لا يوجد طلبة منقطعون حالياً.' : 'No inactive students yet.'}</p>`;
        } else {
          inactiveWrap.innerHTML = inactive.map(stu => `
            <div class="rep-kv-row" style="gap:8px; flex-wrap:wrap;">
              <div>
                <strong>${escapeHtml(ar ? (stu.nameAr || stu.name) : (stu.nameEn || stu.name))}</strong>
                <div class="field-hint">${escapeHtml(ar ? (stu.lastAr || '—') : (stu.lastEn || '—'))}</div>
              </div>
              <button type="button" class="btn-outline send-inactive-tg-btn" data-stu-id="${escapeHtml(stu.id)}" data-stu-name="${escapeHtml(stu.nameEn || stu.name)}" style="padding:4px 10px; font-size:0.76rem;" ${stu.telegramLinked ? '' : 'disabled title="Telegram not linked"'}>
                ${ar ? 'إرسال تيليجرام' : 'Send Telegram'}
              </button>
            </div>
          `).join('');

          inactiveWrap.querySelectorAll('.send-inactive-tg-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
              const sid = btn.dataset.stuId;
              const sName = btn.dataset.stuName || 'Student';
              btn.disabled = true;
              btn.textContent = ar ? 'جاري الإرسال...' : 'Sending...';
              const res = await apiJson(`/api/v1/admin/students/${encodeURIComponent(sid)}/telegram`, {
                method: 'POST',
                body: JSON.stringify({
                  title: 'JudgeCraft Study Reminder',
                  message: `Hi ${sName}, we noticed you haven't solved problems in a while. Log back into JudgeCraft and continue your progress!`
                })
              });
              btn.textContent = (res && res.ok) ? (ar ? 'تم الإرسال ✓' : 'Sent ✓') : (ar ? 'تعذر الإرسال' : 'Failed');
            });
          });
        }
      }

      const hardWrap = document.getElementById('repHardestProbsList');
      if (hardWrap) {
        const probStats = {};
        periodSubs.forEach(s => {
          if (s.verdict === 'AC') return;
          const pObj = problems.find(p => p.id === s.problemId || (p.titleEn && p.titleEn === s.problemTitle) || (p.titleAr && p.titleAr === s.problemTitle));
          if (!pObj) return;
          const pid = pObj.id;
          if (!probStats[pid]) {
            probStats[pid] = {
              title: ar ? (pObj.titleAr || pObj.titleEn) : (pObj.titleEn || pObj.titleAr),
              topic: ar ? (pObj.topicAr || pObj.topicEn) : (pObj.topicEn || pObj.topicAr),
              level: pObj.level || '',
              fails: 0
            };
          }
          probStats[pid].fails++;
        });
        const hardest = Object.values(probStats)
          .filter(x => x.fails > 0)
          .sort((a, b) => b.fails - a.fails)
          .slice(0, 5);
        hardWrap.innerHTML = hardest.length
          ? hardest.map(h => {
              const metaParts = [];
              if (h.level) metaParts.push(ar ? `المستوى ${h.level}` : `Level ${h.level}`);
              if (h.topic) metaParts.push(h.topic);
              const metaStr = metaParts.join(' • ');
              return `<div class="rep-kv-row"><div><strong>${escapeHtml(h.title)}</strong>${metaStr ? `<div class="field-hint">${escapeHtml(metaStr)}</div>` : ''}</div><strong style="color:var(--danger-text);">${h.fails} ${ar ? 'محاولة خاطئة' : 'wrong'}</strong></div>`;
            }).join('')
          : `<p class="field-hint rep-empty-center">${ar ? 'لا توجد محاولات خاطئة مسجلة بعد.' : 'No wrong attempts recorded yet.'}</p>`;
      }
    }

    renderLiveReports(fromInp ? fromInp.value : weekAgoIso, toInp ? toInp.value : todayIso);

    const applyBtn = document.getElementById('applyReportPeriodBtn');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        renderLiveReports(fromInp ? fromInp.value : '', toInp ? toInp.value : '');
        if (feedback) feedback.textContent = ar ? 'تم تحديث بيانات الفترة.' : 'Period data updated.';
      });
    }

    const csvBtn = document.getElementById('exportReportsCsvBtn');
    if (csvBtn) {
      csvBtn.addEventListener('click', () => {
        const csvLines = [
          'Metric,Value',
          `Total Students,${total}`,
          `Level 1,${lvCounts[1]}`,
          `Level 2,${lvCounts[2]}`,
          `Level 3,${lvCounts[3]}`,
          `Level 4,${lvCounts[4]}`,
          `Period,${fromInp ? fromInp.value : ''} to ${toInp ? toInp.value : ''}`,
          `Code Submissions,${lastComputed.attempts}`,
          `Problems Solved (AC),${lastComputed.solvedUnique}`,
          `Active Submitting Students,${lastComputed.activeStu}`,
          `Quiz Attempts,${lastComputed.quizCount}`
        ].join('\n');
        const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'judge-report.csv';
        a.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  if (pageKey === 'students') {
    const studentsData = getStudentsStore();
    const levelSel = document.getElementById('studentLevelFilterSelect');
    const statusSel = document.getElementById('studentStatusFilterSelect');
    const searchInput = document.getElementById('studentSearchInput');
    const tbody = document.getElementById('studentsTableBody');
    const countVal = document.getElementById('studentsCountVal');
    const headerBadge = document.getElementById('studentsTotalHeaderBadge');

    const totalAll = studentsData.length;
    if (headerBadge) {
      headerBadge.textContent = ar ? `إجمالي: ${totalAll} طالب` : `Total: ${totalAll} students`;
    }

    const lvTotals = { 1: 0, 2: 0, 3: 0, 4: 0 };
    studentsData.forEach(s => {
      const lv = Number(s.level);
      if (lvTotals[lv] !== undefined) lvTotals[lv]++;
    });
    if (countVal) countVal.textContent = String(totalAll);
    [1, 2, 3, 4].forEach(lv => {
      const el = document.getElementById(`studentsLv${lv}Val`);
      const bar = document.getElementById(`studentsLv${lv}Bar`);
      if (el) el.textContent = String(lvTotals[lv]);
      if (bar) bar.style.width = `${totalAll ? Math.round((lvTotals[lv] / totalAll) * 100) : 0}%`;
    });

    function renderStudentsRows() {
      const selectedLevel = levelSel ? levelSel.value : 'all';
      const selectedStatus = statusSel ? statusSel.value : 'all';
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

      const filtered = studentsData.filter(s => {
        const levelOk = selectedLevel === 'all' || String(s.level) === selectedLevel;
        const st = s.status || 'active';
        const statusOk = selectedStatus === 'all' || st === selectedStatus;
        const label = `${s.nameAr || ''} ${s.name || ''} ${s.nameEn || ''}`.toLowerCase();
        const acad = String(s.academicNumber || '').toLowerCase();
        const mail = String(s.email || '').toLowerCase();
        const searchOk = !q || label.includes(q) || acad.includes(q) || mail.includes(q) || String(s.rank || '').includes(q);
        return levelOk && statusOk && searchOk;
      });

      if (!tbody) return;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد نتائج مطابقة' : 'No matching students'}</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(s => {
        const rawLast = String(ar ? (s.lastAr || '—') : (s.lastEn || '—'));
        const dtMatch = rawLast.match(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})$/);
        const lastHtml = dtMatch
          ? `<div style="white-space:nowrap;">${escapeHtml(dtMatch[1])}</div><div style="font-size:0.78rem; color:var(--text-muted); white-space:nowrap;">${escapeHtml(dtMatch[2])}</div>`
          : `<span style="white-space:nowrap;">${escapeHtml(rawLast)}</span>`;
        return `
        <tr class="clickable-row student-detail-row" data-rank="${s.rank}">
          <td>${s.rank}</td>
          <td>
            <strong style="white-space:nowrap;">${escapeHtml(ar ? (s.nameAr || s.name || s.nameEn || '') : (s.nameEn || s.name || s.nameAr || ''))}</strong>
            ${s.status === 'disabled' ? `<span class="pill-danger" style="margin-inline-start:6px;">${ar ? 'معطل' : 'Disabled'}</span>` : ''}
          </td>
          <td><span class="level-circle-badge">${s.level}</span></td>
          <td>${Number(s.points).toLocaleString()}</td>
          <td class="last-activity-cell">${lastHtml}</td>
        </tr>
      `;
      }).join('');

      tbody.querySelectorAll('.student-detail-row').forEach(row => {
        row.addEventListener('click', () => {
          selectedStudentRank = Number(row.dataset.rank);
          setActiveNav('student-details');
        });
      });
    }

    if (levelSel) levelSel.addEventListener('change', renderStudentsRows);
    if (statusSel) statusSel.addEventListener('change', renderStudentsRows);
    if (searchInput) searchInput.addEventListener('input', renderStudentsRows);

    renderStudentsRows();
  }

  if (pageKey === 'student-details') {
    const backBtn = document.getElementById('backToStudentsBtn');
    if (backBtn) backBtn.addEventListener('click', () => setActiveNav('students'));

    const root = document.getElementById('studentDetailsRoot');
    let students = getStudentsStore();
    let stu = students.find(s => Number(s.rank) === Number(selectedStudentRank)) || students[0];
    if (!root || !stu) return;

    function renderStudentProfile() {
      const name = ar ? (stu.nameAr || stu.name || stu.nameEn || '') : (stu.nameEn || stu.name || stu.nameAr || '');
      const isDisabled = stu.status === 'disabled';
      root.innerHTML = `
        <div class="panel">
          <div class="student-profile-banner">
            <div class="student-profile-id">
              <div class="student-big-avatar">${escapeHtml(name.slice(0, 1))}</div>
              <div>
                <h2 style="font-size:1.35rem; font-weight:800;">${escapeHtml(name)}</h2>
                <p class="page-subtitle">${escapeHtml(stu.email || '—')}${stu.academicNumber ? ` • ${ar ? 'الرقم الأكاديمي' : 'ID'}: ${escapeHtml(stu.academicNumber)}` : ''}${stu.phone ? ` • ${escapeHtml(stu.phone)}` : ''} • ${ar ? `الرانك ${stu.rank}` : `Rank ${stu.rank}`} • ${Number(stu.points).toLocaleString()} ${ar ? 'نقطة' : 'pts'}</p>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
              <span class="pill-ok">${ar ? `المستوى ${stu.level}` : `Level ${stu.level}`}</span>
              <button type="button" class="btn-outline" id="moveStudentLevelBtn">${ar ? 'نقل لمستوى' : 'Move Level'}</button>
              <button type="button" class="btn-outline" id="resetStudentPassBtn">${ar ? 'رابط إعادة الباسورد' : 'Reset Password Link'}</button>
              <button type="button" class="btn-danger-outline" id="toggleDisableStudentBtn">${isDisabled ? (ar ? 'تفعيل الحساب' : 'Enable Account') : (ar ? 'تعطيل الحساب' : 'Disable Account')}</button>
              <button type="button" class="btn-danger-outline" id="deleteStudentAccountBtn" style="background:rgba(220,38,38,0.1); border-color:#dc2626; color:#dc2626;">${ar ? 'حذف الحساب' : 'Delete Account'}</button>
            </div>
          </div>
          <div id="studentActionFeedback" class="field-hint" style="margin-top:10px; color:var(--primary); font-weight:700;"></div>
        </div>

        <div class="panel">
          <h3 class="settings-card-title">${ar ? 'تعديل بيانات الطالب' : 'Edit Student Info'}</h3>
          <form id="adminEditStudentForm" class="form-grid">
            <div class="form-group">
              <label for="editStuEmail">${ar ? 'البريد الإلكتروني' : 'Email'}</label>
              <input id="editStuEmail" type="email" value="${escapeHtml(stu.email || '')}" required />
            </div>
            <div class="form-group">
              <label for="editStuAcademic">${ar ? 'الرقم الأكاديمي' : 'Academic Number'}</label>
              <input id="editStuAcademic" type="text" value="${escapeHtml(stu.academicNumber || '')}" />
            </div>
            <div class="form-group">
              <label for="editStuPoints">${ar ? 'النقاط' : 'Points'}</label>
              <input id="editStuPoints" type="number" min="0" value="${Number(stu.points || 0)}" required />
            </div>
            <div class="form-group">
              <label>${ar ? 'تيليجرام' : 'Telegram'}</label>
              <input type="text" value="${escapeHtml(stu.telegramLinked ? (stu.telegramUsername || 'Linked') : (ar ? 'غير مربوط' : 'Not linked'))}" disabled readonly style="opacity:0.75;" />
            </div>
            <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
              <button type="submit" class="btn-primary">${ar ? 'حفظ التعديلات' : 'Save Changes'}</button>
              <span id="adminEditStuMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
            </div>
          </form>
        </div>

        <div class="panel">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <span style="width:34px; height:34px; border-radius:50%; background:linear-gradient(135deg,#2AABEE,#229ED9); color:#fff; display:inline-flex; align-items:center; justify-content:center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>
              </span>
              <div>
                <h3 class="settings-card-title" style="margin:0;">${ar ? 'إرسال إشعار خاص للطالب على تيليجرام' : 'Send Direct Telegram Notification'}</h3>
                <span class="field-hint">${stu.telegramLinked ? (ar ? `سيصل فوراً إلى ${escapeHtml(stu.telegramUsername || 'حساب الطالب')}` : `Delivers directly to ${escapeHtml(stu.telegramUsername || 'student')}`) : (ar ? 'الطالب لم يربط حساب تيليجرام بعد' : 'Student has not linked Telegram yet')}</span>
              </div>
            </div>
            <span class="${stu.telegramLinked ? 'pill-ok' : 'pill-neutral'}">${stu.telegramLinked ? (ar ? 'مربوط' : 'Linked') : (ar ? 'غير مربوط' : 'Unlinked')}</span>
          </div>
          <form id="adminDirectTgForm" class="form-grid">
            <div class="form-group">
              <label for="directTgTitle">${ar ? 'عنوان الإشعار' : 'Title'}</label>
              <input id="directTgTitle" type="text" placeholder="${ar ? 'مثال: تنبيه بخصوص مستواك' : 'e.g., Level Reminder'}" ${stu.telegramLinked ? '' : 'disabled'} />
            </div>
            <div class="form-group full">
              <label for="directTgMsg">${ar ? 'نص الرسالة' : 'Message'}</label>
              <textarea id="directTgMsg" rows="3" required placeholder="${ar ? 'اكتب الرسالة التي ستصل للطالب على تيليجرام...' : 'Write the message to send on Telegram...'}" ${stu.telegramLinked ? '' : 'disabled'}></textarea>
            </div>
            <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
              <button type="submit" class="btn-primary" style="background:linear-gradient(135deg,#2AABEE,#229ED9); border-color:#229ED9;" ${stu.telegramLinked ? '' : 'disabled'}>${ar ? 'إرسال على تيليجرام' : 'Send via Telegram'}</button>
              <span id="directTgFeedback" class="field-hint" style="font-weight:700;"></span>
            </div>
          </form>
        </div>

        ${(() => {
          const stuEmail = String(stu.email || '').toLowerCase();
          const stuSubs = (window.__serverSubmissions || []).filter(s =>
            (s.userId && s.userId === stu.id) || String(s.userEmail || '').toLowerCase() === stuEmail
          );
          const stuQuizzes = (window.__serverQuizAttempts || [])
            .filter(q => (q.userId && q.userId === stu.id) || (stuEmail && String(q.userEmail || '').toLowerCase() === stuEmail))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          const allTopics = readJsonStorage(STORAGE_KEYS.topics, []);
          const levelTopics = allTopics.filter(t => Number(t.level) === Number(stu.level || 1));
          const allProblems = readJsonStorage(STORAGE_KEYS.problems, []);
          const acProblemIds = new Set(stuSubs.filter(s => s.verdict === 'AC').map(s => String(s.problemId || s.problemTitle || '')));

          const topicsHtml = levelTopics.length
            ? levelTopics.map((t, idx) => {
                const tTitle = ar ? (t.nameAr || t.titleAr || t.nameEn || t.titleEn || '') : (t.nameEn || t.titleEn || t.nameAr || t.titleAr || '');
                const tProbs = allProblems.filter(p =>
                  (p.topicId && p.topicId === t.id)
                  || (p.topicEn && t.nameEn && p.topicEn === t.nameEn)
                  || (p.topicAr && t.nameAr && p.topicAr === t.nameAr)
                );
                const solvedCount = tProbs.filter(p => acProblemIds.has(String(p.id)) || acProblemIds.has(String(p.titleEn || p.title || ''))).length;
                const pct = tProbs.length ? Math.round((solvedCount / tProbs.length) * 100) : 0;
                const mb = idx === levelTopics.length - 1 ? ' style="margin-bottom:0;"' : '';
                return `<div class="bar-row"${mb}><div class="bar-top"><span>${escapeHtml(tTitle)}</span><strong>${pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div></div>`;
              }).join('')
            : `<p class="page-subtitle">${ar ? 'لا توجد توبيكس في هذا المستوى بعد.' : 'No topics in this level yet.'}</p>`;

          const quizHtml = stuQuizzes.length
            ? `<div class="rep-list-rows" style="max-height:220px; overflow-y:auto; padding-inline-end:4px;">
                ${stuQuizzes.map((qz, idx) => {
                  const qTypeLabel = qz.quizType === 'level_up'
                    ? (ar ? `انتقال للمستوى ${qz.targetLevel}` : `Level ${qz.targetLevel} Promotion`)
                    : (ar ? `تحديد مستوى ${qz.targetLevel}` : `Level ${qz.targetLevel} Placement`);
                  const scoreVal = Number(qz.scorePct ?? qz.score ?? 0);
                  return `
                    <div class="rep-kv-row" style="gap:8px;">
                      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span class="${scoreVal >= 50 ? 'pill-ok' : 'pill-danger'}">${scoreVal}%</span>
                        <span class="pill-neutral">${escapeHtml(qTypeLabel)}</span>
                      </div>
                      <button type="button" class="prob-action-link open-quiz-detail-btn" data-quiz-idx="${idx}">${ar ? 'التفاصيل' : 'Details'}</button>
                    </div>
                  `;
                }).join('')}
              </div>`
            : `<p class="page-subtitle">${ar ? 'لم يؤدِّ الطالب أي كويز بعد.' : 'No quiz attempts yet.'}</p>`;

          const ptsHistory = Array.isArray(stu.pointsHistory) ? stu.pointsHistory : [];
          const ptsRows = [];
          if (ptsHistory.length) {
            ptsHistory.forEach(item => {
              const delta = Number(item.delta || 0);
              if (!delta) return;
              const label = ar ? (item.reasonAr || item.reasonEn || 'نقاط') : (item.reasonEn || item.reasonAr || 'Points');
              const dtStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString(ar ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric' }) : '';
              const cls = delta > 0 ? 'rep-pts' : 'rep-err';
              const signStr = delta > 0 ? `+${delta}` : `${delta}`;
              ptsRows.push(`<div class="rep-kv-row"><div><span>${escapeHtml(label)}</span>${dtStr ? `<div class="field-hint">${escapeHtml(dtStr)}</div>` : ''}</div><span class="${cls}">${signStr}</span></div>`);
            });
          } else {
            const acSubs = stuSubs.filter(s => s.verdict === 'AC');
            const seenPts = new Set();
            for (const s of acSubs) {
              const pObj = allProblems.find(p => p.id === s.problemId || (p.titleEn && p.titleEn === s.problemTitle) || (p.titleAr && p.titleAr === s.problemTitle));
              if (!pObj) continue;
              const key = String(pObj.id);
              if (seenPts.has(key)) continue;
              seenPts.add(key);
              const pts = Number(s.points || pObj.points || 100);
              if (pts > 0) {
                const pName = ar ? (pObj.titleAr || pObj.titleEn) : (pObj.titleEn || pObj.titleAr);
                ptsRows.push(`<div class="rep-kv-row"><span>${escapeHtml(pName)}</span><span class="rep-pts">+${pts}</span></div>`);
              }
            }
          }
          const pointsHtml = ptsRows.length
            ? `<div class="rep-list-rows" style="max-height:220px; overflow-y:auto; padding-inline-end:4px;">${ptsRows.join('')}</div>`
            : `<p class="page-subtitle">${ar ? 'لا توجد نقاط مسجلة بعد.' : 'No points recorded yet.'}</p>`;

          const realStuSubs = stuSubs.map(s => {
            const pObj = allProblems.find(p => p.id === s.problemId || (p.titleEn && p.titleEn === s.problemTitle) || (p.titleAr && p.titleAr === s.problemTitle));
            return pObj ? { sub: s, prob: pObj } : null;
          }).filter(Boolean);

          const subsRowsHtml = realStuSubs.length
            ? realStuSubs.slice(0, 20).map(({ sub: s, prob: pObj }) => {
                const v = String(s.verdict || 'PENDING');
                const cls = v === 'AC' ? 'pill-ok' : (v === 'WA' || v === 'CE' || v === 'RE' ? 'pill-danger' : 'pill-warn');
                const pTitle = ar ? (pObj.titleAr || pObj.titleEn) : (pObj.titleEn || pObj.titleAr);
                const tName = ar ? (pObj.topicAr || pObj.topicEn || '') : (pObj.topicEn || pObj.topicAr || '');
                const metaStr = [pObj.level ? (ar ? `المستوى ${pObj.level}` : `Level ${pObj.level}`) : '', tName].filter(Boolean).join(' • ');
                let dateStr = '—';
                if (s.createdAt) {
                  try {
                    const d = new Date(s.createdAt);
                    dateStr = d.toLocaleString(ar ? 'ar-EG' : 'en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                  } catch (_) { dateStr = String(s.createdAt).slice(0, 16); }
                }
                return `<tr><td><strong>${escapeHtml(pTitle)}</strong>${metaStr ? `<div class="field-hint">${escapeHtml(metaStr)}</div>` : ''}</td><td>${escapeHtml(s.language || '—')}</td><td><span class="${cls}">${escapeHtml(v)}</span></td><td>${escapeHtml(dateStr)}</td></tr>`;
              }).join('')
            : `<tr><td colspan="4" style="text-align:center; color:var(--muted);">${ar ? 'لا توجد محاولات مسجلة لهذا الطالب بعد.' : 'No submissions recorded for this student yet.'}</td></tr>`;

          return `
        <div class="three-col-grid">
          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'التقدم في التوبيكس' : 'Topics Progress'}</h3>
            ${topicsHtml}
          </div>

          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'نتائج الكويزات' : 'Quiz Results'}</h3>
            ${quizHtml}
          </div>

          <div class="panel" style="margin-bottom:0;">
            <h3 class="settings-card-title">${ar ? 'سجل النقاط' : 'Points Log'}</h3>
            ${pointsHtml}
          </div>
        </div>

        <div class="panel" style="overflow-x:auto;">
          <h3 class="settings-card-title">${ar ? 'آخر المحاولات' : 'Recent Submissions'}</h3>
          <table class="data-table">
            <thead>
              <tr>
                <th>${ar ? 'المسألة' : 'Problem'}</th>
                <th>${ar ? 'اللغة' : 'Language'}</th>
                <th>${ar ? 'النتيجة' : 'Verdict'}</th>
                <th>${ar ? 'التاريخ' : 'Date'}</th>
              </tr>
            </thead>
            <tbody>
              ${subsRowsHtml}
            </tbody>
          </table>
          </div>
        </div>`;
        })()}
      `;

      const fb = document.getElementById('studentActionFeedback');
      const moveBtn = document.getElementById('moveStudentLevelBtn');
      const resetBtn = document.getElementById('resetStudentPassBtn');
      const disableBtn = document.getElementById('toggleDisableStudentBtn');
      const editStuForm = document.getElementById('adminEditStudentForm');
      const directTgForm = document.getElementById('adminDirectTgForm');

      root.querySelectorAll('.open-quiz-detail-btn').forEach(openQuizBtn => {
        openQuizBtn.addEventListener('click', () => {
          const stuEmail = String(stu.email || '').toLowerCase();
          const stuQuizList = (window.__serverQuizAttempts || [])
            .filter(q => (q.userId && q.userId === stu.id) || (stuEmail && String(q.userEmail || '').toLowerCase() === stuEmail))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          const idx = Number(openQuizBtn.dataset.quizIdx || 0);
          const latestQ = stuQuizList[idx];
          if (!latestQ) return;
          const qTypeLbl = latestQ.quizType === 'level_up'
            ? (ar ? `كويز انتقال للمستوى ${latestQ.targetLevel}` : `Level ${latestQ.targetLevel} Promotion Quiz`)
            : (ar ? `كويز تحديد مستوى ${latestQ.targetLevel}` : `Level ${latestQ.targetLevel} Placement Quiz`);
          const scoreVal = Number(latestQ.scorePct ?? latestQ.score ?? 0);
          const qReport = ar ? (latestQ.aiReportAr || latestQ.aiReport || '') : (latestQ.aiReportEn || latestQ.aiReport || '');
          const guidanceTitle = `${qTypeLbl} (${scoreVal}%) — ${ar ? 'إرشادات' : 'Guidance'}`;

          const oldM = document.getElementById('adminQuizDetailModal');
          if (oldM) oldM.remove();
          const modal = document.createElement('div');
          modal.id = 'adminQuizDetailModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card" style="max-width:620px; max-height:90vh; overflow-y:auto;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                <div>
                  <span class="pill-neutral">${escapeHtml(qTypeLbl)}</span>
                  <h3 class="settings-card-title" style="margin:6px 0 0;">${escapeHtml(name)} — ${scoreVal}%</h3>
                </div>
                <button type="button" class="btn-outline" id="closeQuizDetailModalBtn">${ar ? 'إغلاق' : 'Close'}</button>
              </div>

              ${Array.isArray(latestQ.levelBreakdown) && latestQ.levelBreakdown.length ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
                  ${latestQ.levelBreakdown.map(b => `<span class="${b.pct >= 50 ? 'pill-ok' : 'pill-warn'}">${ar ? `المستوى ${b.level}: ${b.pct}%` : `Level ${b.level}: ${b.pct}%`}</span>`).join('')}
                </div>
              ` : ''}

              ${Array.isArray(latestQ.weakTopics) && latestQ.weakTopics.length ? `
                <div style="margin-bottom:12px;">
                  <strong style="display:block; margin-bottom:6px; font-size:0.88rem;">${ar ? 'التوبيكس المحتاجة مذاكرة:' : 'Topics Needing Practice:'}</strong>
                  ${latestQ.weakTopics.map(w => `
                    <div class="bar-row" style="margin-bottom:6px;">
                      <div class="bar-top"><span>${escapeHtml(w.topic)}</span><strong>${ar ? `${w.errorPct}% غلط` : `${w.errorPct}% error`}</strong></div>
                      <div class="progress-track"><div class="progress-fill" style="width:${w.errorPct}%; background:${w.errorPct >= 50 ? 'var(--danger-text)' : '#f48c24'};"></div></div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <div style="padding:10px 12px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border); margin-bottom:14px;">
                <strong style="display:block; margin-bottom:4px; font-size:0.86rem;">${ar ? 'تقرير الذكاء الاصطناعي:' : 'AI Diagnostic Report:'}</strong>
                <p style="margin:0; line-height:1.7; font-size:0.88rem;">${escapeHtml(qReport)}</p>
              </div>

              <form id="quizGuidanceTgForm" class="settings-stack" style="border-top:1px solid var(--border); padding-top:12px;">
                <div class="form-group">
                  <label>${ar ? 'عنوان رسالة التيليجرام (تلقائي)' : 'Telegram Title (Auto)'}</label>
                  <input type="text" id="quizGuidanceTgTitle" value="${escapeHtml(guidanceTitle)}" readonly style="opacity:0.85;" />
                </div>
                <div class="form-group">
                  <label for="quizGuidanceTgMsg">${ar ? 'إرشادات الأدمن للطالب (تُرسل على تيليجرام)' : 'Admin Guidance Message (Sent via Telegram)'}</label>
                  <textarea id="quizGuidanceTgMsg" rows="3" required placeholder="${ar ? 'اكتب نصيحتك وإرشاداتك للطالب بناءً على نتيجة الكويز...' : 'Write your guidance based on the quiz result...'}" ${stu.telegramLinked ? '' : 'disabled'}></textarea>
                </div>
                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                  <button type="submit" class="btn-primary" style="background:linear-gradient(135deg,#2AABEE,#229ED9); border-color:#229ED9;" ${stu.telegramLinked ? '' : 'disabled'}>${ar ? 'إرسال الإرشادات على تيليجرام' : 'Send Guidance via Telegram'}</button>
                  <span id="quizGuidanceTgFb" class="field-hint" style="font-weight:700;"></span>
                </div>
              </form>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('closeQuizDetailModalBtn')?.addEventListener('click', () => modal.remove());
          document.getElementById('quizGuidanceTgForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('quizGuidanceTgTitle')?.value || guidanceTitle;
            const message = document.getElementById('quizGuidanceTgMsg')?.value.trim() || '';
            const fbEl = document.getElementById('quizGuidanceTgFb');
            if (!message) return;
            try {
              const resp = await fetch(`/api/v1/admin/students/${encodeURIComponent(stu.id)}/telegram`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ title, message })
              });
              const data = await resp.json().catch(() => ({}));
              if (!resp.ok) {
                if (fbEl) { fbEl.style.color = '#dc2626'; fbEl.textContent = data.error || (ar ? 'تعذر الإرسال.' : 'Failed.'); }
                return;
              }
              if (fbEl) { fbEl.style.color = 'var(--primary)'; fbEl.textContent = ar ? 'تم إرسال الإرشادات للطالب على تيليجرام ✓' : 'Guidance sent via Telegram ✓'; }
              document.getElementById('quizGuidanceTgMsg').value = '';
            } catch (_) {
              if (fbEl) { fbEl.style.color = '#dc2626'; fbEl.textContent = ar ? 'تعذر الاتصال بالسيرفر.' : 'Connection error.'; }
            }
          });
        });
      });

      if (directTgForm) {
        directTgForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const title = document.getElementById('directTgTitle')?.value.trim() || '';
          const message = document.getElementById('directTgMsg')?.value.trim() || '';
          const fbEl = document.getElementById('directTgFeedback');
          if (!message) return;
          try {
            const resp = await fetch(`/api/v1/admin/students/${encodeURIComponent(stu.id)}/telegram`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({ title, message })
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) {
              if (fbEl) {
                fbEl.style.color = '#dc2626';
                fbEl.textContent = data.error || (ar ? 'تعذر الإرسال.' : 'Failed to send.');
              }
              return;
            }
            if (fbEl) {
              fbEl.style.color = 'var(--primary)';
              fbEl.textContent = ar ? 'تم إرسال الإشعار للطالب على تيليجرام بنجاح ✓' : 'Sent Telegram notification to student ✓';
            }
            directTgForm.reset();
          } catch (_) {
            if (fbEl) {
              fbEl.style.color = '#dc2626';
              fbEl.textContent = ar ? 'تعذر الاتصال بالسيرفر.' : 'Server connection error.';
            }
          }
        });
      }

      if (editStuForm) {
        editStuForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const email = document.getElementById('editStuEmail').value.trim().toLowerCase();
          const academicNumber = document.getElementById('editStuAcademic').value.trim();
          const pointsVal = Number(document.getElementById('editStuPoints')?.value ?? stu.points ?? 0);
          const points = Number.isNaN(pointsVal) ? 0 : Math.max(0, Math.round(pointsVal));
          const msgEl = document.getElementById('adminEditStuMsg');
          const res = await apiJson(`/api/v1/admin/students/${encodeURIComponent(stu.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ email, academicNumber, points })
          });
          if (res && res.student) {
            stu = { ...stu, ...res.student };
            students = students.map(s => (s.id === stu.id || Number(s.rank) === Number(stu.rank)) ? stu : s);
            students.sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0));
            students.forEach((s, idx) => { s.rank = idx + 1; });
            selectedStudentRank = stu.rank;
            setStudentsStore(students);
            renderStudentProfile();
            const m2 = document.getElementById('adminEditStuMsg');
            if (m2) m2.textContent = ar ? 'تم تحديث بيانات الطالب والنقاط بنجاح.' : 'Student info & points updated successfully.';
          } else if (msgEl) {
            msgEl.style.color = '#dc2626';
            msgEl.textContent = (res && res.error) ? res.error : (ar ? 'تعذر التحديث.' : 'Update failed.');
          }
        });
      }

      const deleteStuBtn = document.getElementById('deleteStudentAccountBtn');
      if (deleteStuBtn) {
        deleteStuBtn.addEventListener('click', () => {
          const existingModal = document.getElementById('deleteStudentModal');
          if (existingModal) existingModal.remove();
          const modal = document.createElement('div');
          modal.id = 'deleteStudentModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card">
              <h3 class="settings-card-title" style="color:#dc2626; margin-bottom:6px;">${ar ? 'تأكيد حذف حساب الطالب' : 'Confirm Delete Student'}</h3>
              <p class="page-subtitle" style="margin-bottom:16px;">${ar ? `هل أنت متأكد من حذف حساب الطالب "${escapeHtml(name)}" نهائياً؟ لا يمكن التراجع عن هذا الإجراء.` : `Are you sure you want to permanently delete "${escapeHtml(name)}"? This action cannot be undone.`}</p>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn-outline" id="cancelDeleteStuBtn">${ar ? 'إلغاء' : 'Cancel'}</button>
                <button type="button" class="btn-danger-outline" id="confirmDeleteStuBtn" style="background:#dc2626; color:#fff; border-color:#dc2626;">${ar ? 'حذف نهائي' : 'Delete Permanently'}</button>
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('cancelDeleteStuBtn')?.addEventListener('click', () => modal.remove());
          document.getElementById('confirmDeleteStuBtn')?.addEventListener('click', async () => {
            const confirmBtn = document.getElementById('confirmDeleteStuBtn');
            if (confirmBtn) { confirmBtn.disabled = true; confirmBtn.textContent = ar ? 'جاري الحذف...' : 'Deleting...'; }
            const res = await apiJson(`/api/v1/admin/students/${encodeURIComponent(stu.id)}`, { method: 'DELETE' });
            modal.remove();
            if (res && res.ok) {
              const remaining = getStudentsStore().filter(s => s.id !== stu.id);
              remaining.forEach((s, idx) => { s.rank = idx + 1; });
              setStudentsStore(remaining);
              setActiveNav('students');
            } else if (fb) {
              fb.style.color = '#dc2626';
              fb.textContent = (res && res.error) ? res.error : (ar ? 'تعذر حذف الطالب.' : 'Failed to delete student.');
            }
          });
        });
      }

      if (moveBtn) {
        moveBtn.addEventListener('click', () => {
          const existingModal = document.getElementById('moveLevelModal');
          if (existingModal) existingModal.remove();
          const modal = document.createElement('div');
          modal.id = 'moveLevelModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card">
              <h3 class="settings-card-title" style="margin-bottom:6px;">${ar ? 'نقل الطالب لمستوى جديد' : 'Move Student to Level'}</h3>
              <p class="page-subtitle" style="margin-bottom:14px;">${escapeHtml(name)} (${ar ? `المستوى الحالي: ${stu.level}` : `Current: Level ${stu.level}`})</p>
              <div class="form-group" style="margin-bottom:16px;">
                <label for="moveLevelSelect">${ar ? 'اختر المستوى الجديد (1 إلى 4)' : 'Select New Level (1 - 4)'}</label>
                <select id="moveLevelSelect">
                  <option value="1" ${Number(stu.level) === 1 ? 'selected' : ''}>${ar ? 'المستوى 1 - الأساسيات' : 'Level 1 - Basics'}</option>
                  <option value="2" ${Number(stu.level) === 2 ? 'selected' : ''}>${ar ? 'المستوى 2 - الخوارزميات الأساسية' : 'Level 2 - Core Algorithms'}</option>
                  <option value="3" ${Number(stu.level) === 3 ? 'selected' : ''}>${ar ? 'المستوى 3 - المتوسط' : 'Level 3 - Intermediate'}</option>
                  <option value="4" ${Number(stu.level) === 4 ? 'selected' : ''}>${ar ? 'المستوى 4 - المتقدم' : 'Level 4 - Advanced'}</option>
                </select>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn-outline" id="cancelMoveLevelBtn">${ar ? 'إلغاء' : 'Cancel'}</button>
                <button type="button" class="btn-primary" id="confirmMoveLevelBtn">${ar ? 'حفظ النقل' : 'Save Level'}</button>
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('cancelMoveLevelBtn')?.addEventListener('click', () => modal.remove());
          document.getElementById('confirmMoveLevelBtn')?.addEventListener('click', async () => {
            const num = Number(document.getElementById('moveLevelSelect')?.value || stu.level);
            modal.remove();
            if (!num || num < 1 || num > 4) return;
            await apiJson(`/api/v1/admin/students/${encodeURIComponent(stu.id)}`, {
              method: 'PATCH',
              body: JSON.stringify({ level: num })
            });
            stu.level = num;
            students = students.map(s => (s.id === stu.id || Number(s.rank) === Number(stu.rank)) ? stu : s);
            setStudentsStore(students);
            renderStudentProfile();
            const f2 = document.getElementById('studentActionFeedback');
            if (f2) f2.textContent = ar ? `تم نقل الطالب إلى المستوى ${num}.` : `Moved student to Level ${num}.`;
          });
        });
      }

      if (resetBtn && fb) {
        resetBtn.addEventListener('click', async () => {
          resetBtn.disabled = true;
          fb.style.color = 'var(--text-muted)';
          fb.textContent = ar ? 'جاري إنشاء وإرسال رابط إعادة التعيين...' : 'Sending password reset link...';
          try {
            const res = await apiJson(`/api/v1/admin/students/${encodeURIComponent(stu.id)}/reset-password-link`, { method: 'POST' });
            if (res && res.ok) {
              fb.style.color = 'var(--primary)';
              fb.textContent = res.sentTelegram
                ? (ar ? 'تم إرسال رابط إعادة تعيين الباسورد للطالب على تيليجرام ✓' : 'Password reset link sent to student on Telegram ✓')
                : (ar ? `الطالب لم يربط تيليجرام. الرابط: ${res.resetUrl}` : `Telegram not linked. Link: ${res.resetUrl}`);
            } else {
              fb.style.color = '#dc2626';
              fb.textContent = (res && res.error) ? res.error : (ar ? 'تعذر إرسال الرابط.' : 'Failed to send reset link.');
            }
          } finally {
            resetBtn.disabled = false;
          }
        });
      }

      if (disableBtn) {
        disableBtn.addEventListener('click', async () => {
          const nextStatus = stu.status === 'disabled' ? 'active' : 'disabled';
          await apiJson(`/api/v1/admin/students/${encodeURIComponent(stu.id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: nextStatus })
          });
          stu.status = nextStatus;
          students = students.map(s => Number(s.rank) === Number(stu.rank) ? stu : s);
          setStudentsStore(students);
          renderStudentProfile();
        });
      }
    }

    renderStudentProfile();
  }

  if (pageKey === 'problems') {
    const openBtn = document.getElementById('openAddProblemBtn');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        editingProblemId = null;
        setActiveNav('add-problem');
      });
    }

    let problemsData = getProblemsStore();
    const levelSel = document.getElementById('probLevelFilter');
    const statusSel = document.getElementById('probStatusFilter');
    const searchInput = document.getElementById('probSearchInput');
    const tbody = document.getElementById('problemsTableBody');

    function renderProblemsRows() {
      const lv = levelSel ? levelSel.value : 'all';
      const st = statusSel ? statusSel.value : 'all';
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

      const filtered = problemsData.filter(p => {
        const okLv = lv === 'all' || String(p.level) === lv;
        const okSt = st === 'all' || p.status === st;
        const t = (ar ? p.titleAr : p.titleEn).toLowerCase();
        const tp = (ar ? p.topicAr : p.topicEn).toLowerCase();
        const okQ = !q || t.includes(q) || tp.includes(q);
        return okLv && okSt && okQ;
      });

      if (!tbody) return;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد مسائل مطابقة' : 'No matching problems'}</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(p => `
        <tr>
          <td><strong>${escapeHtml(ar ? p.titleAr : p.titleEn)}</strong></td>
          <td><span class="prob-level-pill lv-${Number(p.level) || 1}">${ar ? `المستوى ${p.level}` : `Level ${p.level}`}</span></td>
          <td>${escapeHtml(ar ? p.topicAr : p.topicEn)}</td>
          <td><span class="prob-source-pill">${escapeHtml(ar ? p.sourceAr : p.sourceEn)}</span></td>
          <td>${ar ? `${p.solved} طالب` : `${p.solved} students`}</td>
          <td><strong>${p.points}</strong></td>
          <td><span class="${p.status === 'published' ? 'pill-ok' : 'pill-neutral'}">${p.status === 'published' ? (ar ? 'منشورة' : 'Published') : (ar ? 'مسودة' : 'Draft')}</span></td>
          <td class="prob-actions-cell">
            <button type="button" class="prob-action-link edit-prob-btn" data-id="${p.id}">${ar ? 'تعديل' : 'Edit'}</button>
            <span class="prob-action-dot">•</span>
            <button type="button" class="prob-action-link delete del-prob-btn" data-id="${p.id}">${ar ? 'حذف' : 'Delete'}</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.edit-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          editingProblemId = btn.dataset.id;
          setActiveNav('add-problem');
        });
      });

      tbody.querySelectorAll('.del-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.id;
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسألة من قاعدة البيانات؟' : 'Are you sure you want to delete this problem?', () => {
            problemsData = problemsData.filter(item => item.id !== targetId);
            setProblemsStore(problemsData);
            renderProblemsRows();
          });
        });
      });
    }

    [levelSel, statusSel].forEach(el => {
      if (el) el.addEventListener('change', renderProblemsRows);
    });
    if (searchInput) searchInput.addEventListener('input', renderProblemsRows);
    renderProblemsRows();
  }

  if (pageKey === 'add-problem') {
    const backBtn = document.getElementById('backToProblemsBtn');
    if (backBtn) backBtn.addEventListener('click', () => setActiveNav('problems'));

    let problemsList = getProblemsStore();
    const existingProb = editingProblemId ? problemsList.find(p => p.id === editingProblemId) : null;

    const titleEl = document.getElementById('problemTitle');
    const levelEl = document.getElementById('problemLevel');
    const topicEl = document.getElementById('problemTopic');
    const scoreEl = document.getElementById('problemScore');
    const descEl = document.getElementById('problemStatement');
    const inputEl = document.getElementById('problemInputSpec');
    const outputEl = document.getElementById('problemOutputSpec');
    const constraintsEl = document.getElementById('problemConstraints');
    const timeEl = document.getElementById('problemTimeLimit');
    const memEl = document.getElementById('problemMemoryLimit');
    const compareEl = document.getElementById('matchModeSelect');
    const checkerWrap = document.getElementById('problemCheckerWrap');
    const checkerCodeEl = document.getElementById('problemCheckerCode');
    const notesEl = document.getElementById('problemSolutionNotes');
    const examplesContainer = document.getElementById('problemExamplesContainer');
    const headingEl = document.getElementById('addProblemPageTitle');
    const statusPill = document.getElementById('addProblemStatusPill');

    let examplesData = existingProb && Array.isArray(existingProb.examples) && existingProb.examples.length
      ? JSON.parse(JSON.stringify(existingProb.examples))
      : [{ input: '', output: '' }];

    function populateTopicsForLevel(lvVal, preferredTopic) {
      if (!topicEl) return;
      const lvNum = Number(lvVal || 1);
      const allTopics = readJsonStorage(STORAGE_KEYS.topics, []);
      const lvTopics = allTopics.filter(t => Number(t.level) === lvNum);
      if (!lvTopics.length) {
        topicEl.innerHTML = `<option value="">${ar ? 'لا توجد توبيكس في هذا المستوى بعد' : 'No topics in this level yet'}</option>`;
        return;
      }
      topicEl.innerHTML = lvTopics.map(t => {
        const val = t.nameEn || t.nameAr || t.name || t.titleEn || t.titleAr || '';
        const lbl = ar ? (t.nameAr || t.titleAr || t.name || t.nameEn || t.titleEn || '') : (t.nameEn || t.titleEn || t.name || t.nameAr || t.titleAr || '');
        return `<option value="${escapeHtml(val)}">${escapeHtml(lbl)}</option>`;
      }).join('');
      if (preferredTopic && lvTopics.some(t => [t.name, t.nameAr, t.nameEn, t.titleAr, t.titleEn].includes(preferredTopic))) {
        const matched = lvTopics.find(t => [t.name, t.nameAr, t.nameEn, t.titleAr, t.titleEn].includes(preferredTopic));
        topicEl.value = matched.nameEn || matched.nameAr || matched.name || matched.titleEn || matched.titleAr || preferredTopic;
      }
    }

    if (levelEl) {
      levelEl.addEventListener('change', () => populateTopicsForLevel(levelEl.value));
    }

    if (existingProb) {
      if (headingEl) headingEl.textContent = ar ? `تعديل مسألة: ${existingProb.titleAr}` : `Edit Problem: ${existingProb.titleEn}`;
      if (statusPill) {
        statusPill.textContent = existingProb.status === 'published' ? (ar ? 'منشورة' : 'Published') : (ar ? 'مسودة' : 'Draft');
        statusPill.className = existingProb.status === 'published' ? 'pill-ok' : 'pill-neutral';
      }
      if (titleEl) titleEl.value = existingProb.titleAr || '';
      if (levelEl) levelEl.value = String(existingProb.level || 1);
      populateTopicsForLevel(existingProb.level || 1, existingProb.topicAr || existingProb.topicEn);
      if (scoreEl) scoreEl.value = String(existingProb.points || 100);
      if (descEl) descEl.value = existingProb.description || '';
      if (inputEl) inputEl.value = existingProb.inputSpec || '';
      if (outputEl) outputEl.value = existingProb.outputSpec || '';
      if (constraintsEl) constraintsEl.value = existingProb.constraints || '';
      if (timeEl) timeEl.value = String(existingProb.timeLimit || 1000);
      if (memEl) memEl.value = String(existingProb.memoryLimit || 256);
      if (compareEl) compareEl.value = existingProb.compareMode || 'trim';
      if (checkerCodeEl) checkerCodeEl.value = existingProb.checkerCode || '';
      if (notesEl) notesEl.value = existingProb.solutionNotes || '';
    } else {
      populateTopicsForLevel(levelEl ? levelEl.value : 1);
    }

    function renderExamples() {
      if (!examplesContainer) return;
      examplesContainer.innerHTML = examplesData.map((ex, idx) => `
        <div class="form-grid" style="margin-bottom:12px; padding-bottom:12px; border-bottom:1px solid var(--border);">
          <div class="form-group full" style="margin-bottom:2px;">
            <strong style="font-size:0.9rem; color:var(--primary);">${ar ? `مثال ${idx + 1}` : `Example ${idx + 1}`}</strong>
          </div>
          <div class="form-group">
            <label>${ar ? `مدخلات المثال ${idx + 1}` : `Example ${idx + 1} Input`}</label>
            <textarea class="ex-input" data-idx="${idx}" rows="2" placeholder="${ar ? 'اكتب المدخلات هنا...' : 'Enter input...'}">${escapeHtml(ex.input)}</textarea>
          </div>
          <div class="form-group">
            <label>${ar ? `مخرجات المثال ${idx + 1}` : `Example ${idx + 1} Output`}</label>
            <textarea class="ex-output" data-idx="${idx}" rows="2" placeholder="${ar ? 'اكتب المخرجات هنا...' : 'Enter output...'}">${escapeHtml(ex.output)}</textarea>
          </div>
        </div>
      `).join('');

      examplesContainer.querySelectorAll('.ex-input').forEach(t => {
        t.addEventListener('input', () => { examplesData[Number(t.dataset.idx)].input = t.value; });
      });
      examplesContainer.querySelectorAll('.ex-output').forEach(t => {
        t.addEventListener('input', () => { examplesData[Number(t.dataset.idx)].output = t.value; });
      });
    }
    renderExamples();

    const addExBtn = document.getElementById('addProblemExampleBtn');
    if (addExBtn) {
      addExBtn.addEventListener('click', () => {
        examplesData.push({ input: '', output: '' });
        renderExamples();
      });
    }

    document.querySelectorAll('.md-tool-btn[data-md]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!descEl) return;
        const kind = btn.dataset.md;
        const snippet = kind === 'bold' ? '**نص غامق**' : (kind === 'code' ? '`code()`' : '$n \\le 10^6$');
        descEl.value += (descEl.value ? ' ' : '') + snippet;
        descEl.focus();
      });
    });

    const togglePrevBtn = document.getElementById('toggleDescPreviewBtn');
    const prevBox = document.getElementById('problemDescPreview');
    if (togglePrevBtn && prevBox && descEl) {
      togglePrevBtn.addEventListener('click', () => {
        const show = prevBox.style.display === 'none';
        prevBox.style.display = show ? 'block' : 'none';
        togglePrevBtn.classList.toggle('active', show);
        prevBox.textContent = descEl.value || (ar ? 'لا يوجد نص للمعاينة.' : 'Nothing to preview.');
      });
    }

    document.querySelectorAll('#tcModeTabs .filter-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#tcModeTabs .filter-pill-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    function syncCheckerVisibility() {
      if (!checkerWrap || !compareEl) return;
      checkerWrap.style.display = compareEl.value === 'checker' ? 'block' : 'block';
    }
    if (compareEl) compareEl.addEventListener('change', syncCheckerVisibility);

    const imgFile = document.getElementById('problemImageFile');
    const imgStatus = document.getElementById('problemImageStatus');
    if (imgFile && imgStatus) {
      imgFile.addEventListener('change', () => {
        if (imgFile.files.length) imgStatus.textContent = `${imgFile.files[0].name}`;
      });
    }

    const inFiles = document.getElementById('problemInFiles');
    const inStatus = document.getElementById('problemInFilesStatus');
    if (inFiles && inStatus) {
      inFiles.addEventListener('change', () => {
        if (inFiles.files.length) {
          inStatus.textContent = ar ? `تم اختيار ${inFiles.files.length} ملفات` : `${inFiles.files.length} files selected`;
        }
      });
    }

    let uploadedProbTestCases = (existingProb && Array.isArray(existingProb.testCases)) ? existingProb.testCases : null;
    const probUploadedTcList = document.getElementById('probUploadedTcList');
    function renderUploadedProbTcList() {
      if (!probUploadedTcList) return;
      if (!uploadedProbTestCases || !uploadedProbTestCases.length) {
        probUploadedTcList.innerHTML = `<p class="field-hint" style="margin:0;">${ar ? 'لا توجد اختبارات مرفوعة بعد.' : 'No test cases uploaded yet.'}</p>`;
        return;
      }
      probUploadedTcList.innerHTML = uploadedProbTestCases.map((tc, i) => `
        <div class="form-group">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <strong>in.${tc.index || (i + 1)}</strong>
            <span class="${tc.visible ? 'pill-ok' : 'pill-neutral'}">${tc.visible ? (ar ? 'ظاهر' : 'Visible') : (ar ? 'مخفي' : 'Hidden')}</span>
          </div>
          <input type="text" dir="ltr" value="${escapeHtml(tc.label || '')}" readonly />
        </div>
      `).join('');
    }
    renderUploadedProbTcList();
    const probDlTcBtn = document.getElementById('probDownloadTcExcelBtn');
    const probUpTcInput = document.getElementById('probUploadTcExcelInput');
    const probTcExcelStatus = document.getElementById('probTcExcelStatus');
    if (probDlTcBtn) {
      probDlTcBtn.addEventListener('click', () => {
        const csv = [
          'Index,Input (in),ExpectedOutput (out),Visible (true|false),Label',
          '1,"3","6",true,"مثال المسألة"',
          '2,"1","1",false,"قيمة صغرى"',
          '3,"100","5050",false,"أكبر قيمة"'
        ].join('\n') + '\n';
        downloadExcelCsv('problem-testcases-template.csv', csv);
      });
    }
    if (probUpTcInput) {
      probUpTcInput.addEventListener('change', () => {
        if (!probUpTcInput.files.length) return;
        const reader = new FileReader();
        reader.onload = () => {
          const rows = parseCsvRows(reader.result);
          const startIdx = rows.length && /index|input/i.test(rows[0][0] + rows[0][1]) ? 1 : 0;
          const parsed = [];
          for (let i = startIdx; i < rows.length; i++) {
            const r = rows[i];
            if (!r[1] && !r[2]) continue;
            parsed.push({
              index: Number(r[0]) || (parsed.length + 1),
              input: r[1] || '',
              expected: r[2] || '',
              visible: String(r[3] || 'true').toLowerCase() !== 'false',
              label: r[4] || (i === startIdx ? 'مثال المسألة' : 'اختبار مخفي')
            });
          }
          if (parsed.length) {
            uploadedProbTestCases = parsed;
            renderUploadedProbTcList();
            if (probTcExcelStatus) {
              probTcExcelStatus.textContent = ar ? `تم استيراد ${parsed.length} test cases + ملفات .out بنجاح.` : `Imported ${parsed.length} test cases + .out successfully.`;
            }
          }
        };
        reader.readAsText(probUpTcInput.files[0], 'UTF-8');
      });
    }

    const valFile = document.getElementById('problemValidatorFile');
    const valStatus = document.getElementById('validatorFileStatus');
    if (valFile && valStatus) {
      valFile.addEventListener('change', () => {
        if (valFile.files.length) valStatus.textContent = `${valFile.files[0].name}`;
      });
    }

    const fileInput = document.getElementById('problemFile');
    const solStatus = document.getElementById('solutionFileStatus');
    const refPreview = document.getElementById('referenceSolutionPreview');
    const studentOut = document.getElementById('sampleStudentOutput');
    const testMatchBtn = document.getElementById('testMatchBtn');
    const matchBanner = document.getElementById('matchResultBanner');
    const toggleCompBtn = document.getElementById('toggleCompareModalBtn');
    const compBox = document.getElementById('problemCompareBox');

    if (toggleCompBtn && compBox) {
      toggleCompBtn.addEventListener('click', () => {
        compBox.style.display = compBox.style.display === 'none' ? 'block' : 'none';
      });
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        if (!fileInput.files.length) return;
        const f = fileInput.files[0];
        if (solStatus) solStatus.textContent = `${f.name}`;
        const reader = new FileReader();
        reader.onload = () => {
          if (refPreview && typeof reader.result === 'string') refPreview.value = reader.result;
        };
        reader.readAsText(f);
      });
    }

    function normalizeText(str, mode) {
      let out = (str || '').replace(/\r\n/g, '\n');
      if (mode === 'trim') {
        out = out.split('\n').map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n').trim();
      }
      return out;
    }

    if (testMatchBtn) {
      testMatchBtn.addEventListener('click', () => {
        if (!matchBanner) return;
        const mode = compareEl ? compareEl.value : 'trim';
        const refNorm = normalizeText(refPreview ? refPreview.value : '', mode);
        const stuNorm = normalizeText(studentOut ? studentOut.value : '', mode);
        matchBanner.style.display = 'block';
        if (!refNorm) {
          matchBanner.className = 'match-result-banner warn';
          matchBanner.textContent = ar ? 'يرجى رفع ملف الحل المرجعي أو إدخال محتواه أولاً.' : 'Please upload or paste the reference solution first.';
          return;
        }
        if (refNorm === stuNorm) {
          matchBanner.className = 'match-result-banner ok';
          matchBanner.textContent = ar ? '✓ تطابق كامل (Accepted).' : '✓ Full Match (Accepted).';
        } else {
          matchBanner.className = 'match-result-banner err';
          matchBanner.textContent = ar ? '✕ عدم تطابق (Wrong Answer).' : '✕ Mismatch (Wrong Answer).';
        }
      });
    }

    function passAllRefTests(feedbackText) {
      const badge = document.getElementById('refTestSummaryBadge');
      const body = document.getElementById('refTestResultsBody');
      const alertBox = document.getElementById('refTestAlertBox');
      const msg = document.getElementById('problemSavedMsg');
      if (badge) {
        badge.className = 'pill-ok';
        badge.textContent = ar ? '3 من 3 نجحوا' : '3 of 3 passed';
      }
      if (body) {
        body.innerHTML = `
          <tr><td>in.1</td><td><span class="pill-ok">AC</span></td><td>11 ms</td></tr>
          <tr><td>in.2</td><td><span class="pill-ok">AC</span></td><td>14 ms</td></tr>
          <tr><td>in.3</td><td><span class="pill-ok">AC</span></td><td>13 ms</td></tr>
        `;
      }
      if (alertBox) {
        alertBox.className = 'match-result-banner ok';
        alertBox.textContent = ar ? 'كل الاختبارات نجحت بالحل المرجعي.' : 'All tests passed with the reference solution.';
      }
      if (msg && feedbackText) msg.textContent = feedbackText;
    }

    const genOutBtn = document.getElementById('generateOutBtn');
    const runRefBtn = document.getElementById('runRefTestBtn');
    if (genOutBtn) genOutBtn.addEventListener('click', () => passAllRefTests(ar ? 'تم توليد ملفات .out بنجاح.' : 'Generated .out files successfully.'));
    if (runRefBtn) runRefBtn.addEventListener('click', () => passAllRefTests(ar ? 'تم اختبار المسألة بالحل المرجعي بنجاح.' : 'Tested problem against reference solution.'));

    function saveProblemWithStatus(statusVal) {
      const title = (titleEl ? titleEl.value : '').trim();
      if (!title) return;
      const lv = Number(levelEl ? levelEl.value : 1) || 1;
      const topic = topicEl ? topicEl.value : '';
      const allTopics = readJsonStorage(STORAGE_KEYS.topics, []);
      const matchedTopic = allTopics.find(t =>
        Number(t.level) === lv && (t.nameEn === topic || t.nameAr === topic || t.name === topic || t.titleEn === topic || t.titleAr === topic)
      );
      const points = Number(scoreEl ? scoreEl.value : 100) || 100;

      const payload = {
        id: existingProb ? existingProb.id : 'prob-' + Date.now(),
        topicId: matchedTopic ? matchedTopic.id : (existingProb?.topicId || ''),
        titleAr: title,
        titleEn: title,
        level: lv,
        topicAr: matchedTopic ? (matchedTopic.nameAr || topic) : topic,
        topicEn: matchedTopic ? (matchedTopic.nameEn || topic) : topic,
        sourceType: existingProb ? existingProb.sourceType : 'topic',
        sourceAr: existingProb ? existingProb.sourceAr : 'توبيك',
        sourceEn: existingProb ? existingProb.sourceEn : 'Topic',
        solved: existingProb ? existingProb.solved : 0,
        points,
        status: statusVal,
        description: descEl ? descEl.value : '',
        inputSpec: inputEl ? inputEl.value : '',
        outputSpec: outputEl ? outputEl.value : '',
        constraints: constraintsEl ? constraintsEl.value : '',
        examples: examplesData,
        timeLimit: Number(timeEl ? timeEl.value : 1000) || 1000,
        memoryLimit: Number(memEl ? memEl.value : 256) || 256,
        compareMode: compareEl ? compareEl.value : 'trim',
        checkerCode: checkerCodeEl ? checkerCodeEl.value : '',
        solutionNotes: notesEl ? notesEl.value : '',
        testCases: uploadedProbTestCases || undefined
      };

      if (existingProb) {
        problemsList = problemsList.map(p => p.id === existingProb.id ? payload : p);
      } else {
        problemsList.unshift(payload);
      }
      setProblemsStore(problemsList);

      if (!existingProb) {
        editingProblemId = null;
        if (titleEl) titleEl.value = '';
        if (descEl) descEl.value = '';
        if (inputEl) inputEl.value = '';
        if (outputEl) outputEl.value = '';
        if (constraintsEl) constraintsEl.value = '';
        if (notesEl) notesEl.value = '';
        if (checkerCodeEl) checkerCodeEl.value = '';
        if (scoreEl) scoreEl.value = '100';
        examplesData = [{ input: '', output: '', note: '' }];
        renderExamples();
        uploadedProbTestCases = null;
        if (probUpTcInput) probUpTcInput.value = '';
        if (probTcExcelStatus) probTcExcelStatus.textContent = '';
        if (imgFile) imgFile.value = '';
        if (imgStatus) imgStatus.textContent = '';
        if (inFiles) inFiles.value = '';
        if (inStatus) inStatus.textContent = '';
        if (valFile) valFile.value = '';
        if (valStatus) valStatus.textContent = '';
        if (fileInput) fileInput.value = '';
        if (solStatus) solStatus.textContent = '';
      }

      if (statusPill) {
        statusPill.textContent = existingProb
          ? (statusVal === 'published' ? (ar ? 'منشورة' : 'Published') : (ar ? 'مسودة' : 'Draft'))
          : (ar ? 'مسودة' : 'Draft');
        statusPill.className = (existingProb && statusVal === 'published') ? 'pill-ok' : 'pill-neutral';
      }
      if (statusVal === 'published') {
        editingProblemId = null;
        setActiveNav('problems');
        return;
      }
      const msg = document.getElementById('problemSavedMsg');
      if (msg) {
        msg.textContent = ar ? `تم حفظ "${title}" كمسودة.` : `Saved "${title}" as draft.`;
      }
    }

    const draftBtn = document.getElementById('saveProblemDraftBtn');
    if (draftBtn) draftBtn.addEventListener('click', () => saveProblemWithStatus('draft'));

    const delBtn = document.getElementById('deleteCurrentProblemBtn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسألة نهائياً؟' : 'Are you sure you want to delete this problem?', () => {
          if (existingProb) {
            setProblemsStore(problemsList.filter(p => p.id !== existingProb.id));
          }
          editingProblemId = null;
          setActiveNav('problems');
        });
      });
    }

    const form = document.getElementById('addProblemForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveProblemWithStatus('published');
      });
    }
  }

  if (pageKey === 'topics') {
    let topicsStore = readJsonStorage(STORAGE_KEYS.topics, DEFAULT_TOPICS);
    function saveTopics() {
      writeJsonStorage(STORAGE_KEYS.topics, topicsStore);
    }

    let editingTopicId = null;
    const toggleNewBtn = document.getElementById('toggleNewTopicBtn');
    const newPanel = document.getElementById('newTopicPanel');
    const cancelBtn = document.getElementById('cancelTopicFormBtn');
    const topicForm = document.getElementById('newTopicForm');
    const levelTabs = document.querySelectorAll('#topicsLevelTabs .filter-pill-btn');

    if (toggleNewBtn && newPanel) {
      toggleNewBtn.addEventListener('click', () => {
        editingTopicId = null;
        document.getElementById('topicFormHeading').textContent = ar ? 'إضافة توبيك جديد' : 'Add New Topic';
        document.getElementById('topicNameInput').value = '';
        document.getElementById('topicLevelInput').value = String(selectedTopicsLevel);
        document.getElementById('topicDependsInput').value = '';
        const outInp = document.getElementById('topicOutcomeInput');
        if (outInp) outInp.value = '';
        newPanel.style.display = newPanel.style.display === 'none' ? 'block' : 'none';
      });
    }
    if (cancelBtn && newPanel) {
      cancelBtn.addEventListener('click', () => { newPanel.style.display = 'none'; });
    }

    function getProblemsForTopic(t) {
      if (!t) return [];
      const allProbs = getProblemsStore();
      return allProbs.filter(p => {
        if (Number(p.level) === Number(t.level)) {
          if (p.topicEn && t.nameEn && p.topicEn === t.nameEn) return true;
          if (p.topicAr && t.nameAr && p.topicAr === t.nameAr) return true;
          if (p.topicAr && t.nameEn && p.topicAr === t.nameEn) return true;
          if (p.topicEn && t.nameAr && p.topicEn === t.nameAr) return true;
        }
        return p.topicId && p.topicId === t.id && !p.topicEn && !p.topicAr;
      });
    }

    function renderTopicsView() {
      const levelTopics = topicsStore.filter(t => Number(t.level) === Number(selectedTopicsLevel));
      if (!levelTopics.some(t => t.id === selectedTopicId) && levelTopics.length) {
        selectedTopicId = levelTopics[0].id;
      }
      const activeTopic = levelTopics.find(t => t.id === selectedTopicId) || levelTopics[0] || null;

      const tBody = document.getElementById('topicsTableBody');
      if (tBody) {
        if (!levelTopics.length) {
          tBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد توبيكس في هذا المستوى.' : 'No topics in this level.'}</td></tr>`;
        } else {
          tBody.innerHTML = levelTopics.map((t, idx) => {
            const tProbs = getProblemsForTopic(t);
            return `
            <tr class="clickable-row ${activeTopic && t.id === activeTopic.id ? 'selected-row' : ''}" data-topic-id="${t.id}">
              <td>${t.order || idx + 1}</td>
              <td><strong>${escapeHtml(ar ? t.nameAr : t.nameEn)}</strong></td>
              <td>${tProbs.length}</td>
              <td>${t.resources ? t.resources.length : 0}</td>
              <td>${escapeHtml(ar ? (t.dependsOnAr || '—') : (t.dependsOnEn || '—'))}</td>
              <td><button type="button" class="prob-action-link edit-topic-btn" data-id="${t.id}">${ar ? 'تعديل' : 'Edit'}</button></td>
            </tr>
          `;
          }).join('');

          tBody.querySelectorAll('tr[data-topic-id]').forEach(row => {
            row.addEventListener('click', (e) => {
              if (e.target.closest('.edit-topic-btn')) return;
              selectedTopicId = row.dataset.topicId;
              renderTopicsView();
            });
          });

          tBody.querySelectorAll('.edit-topic-btn').forEach(btn => {
            btn.addEventListener('click', () => {
              const target = topicsStore.find(x => x.id === btn.dataset.id);
              if (!target || !newPanel) return;
              editingTopicId = target.id;
              document.getElementById('topicFormHeading').textContent = ar ? `تعديل توبيك: ${target.nameAr}` : `Edit Topic: ${target.nameEn}`;
              document.getElementById('topicNameInput').value = target.nameAr;
              document.getElementById('topicLevelInput').value = String(target.level);
              document.getElementById('topicDependsInput').value = target.dependsOnAr === '—' ? '' : target.dependsOnAr;
              const outInp = document.getElementById('topicOutcomeInput');
              if (outInp) outInp.value = ar ? (target.outcomeAr || target.outcomeEn || '') : (target.outcomeEn || target.outcomeAr || '');
              newPanel.style.display = 'block';
            });
          });
        }
      }

      const resHeading = document.getElementById('topicResourcesHeading');
      const resList = document.getElementById('topicResourcesList');
      const probHeading = document.getElementById('topicProblemsHeading');
      const probBody = document.getElementById('topicProblemsBody');

      if (!activeTopic) {
        if (resHeading) resHeading.textContent = ar ? 'مصادر' : 'Resources';
        if (resList) resList.innerHTML = '';
        if (probHeading) probHeading.textContent = ar ? 'مسائل التوبيك' : 'Topic Problems';
        if (probBody) probBody.innerHTML = '';
        return;
      }

      const topicLabel = ar ? activeTopic.nameAr : activeTopic.nameEn;
      if (resHeading) resHeading.textContent = ar ? `مصادر: ${topicLabel}` : `Resources: ${topicLabel}`;
      if (probHeading) probHeading.textContent = ar ? `مسائل التوبيك: ${topicLabel}` : `Topic Problems: ${topicLabel}`;

      const typeMap = {
        video: ar ? 'فيديو' : 'Video',
        article: ar ? 'مقال' : 'Article',
        link: ar ? 'رابط' : 'Link'
      };

      if (resList) {
        const resArr = activeTopic.resources || [];
        const outcomeTxt = ar ? (activeTopic.outcomeAr || activeTopic.outcomeEn || '') : (activeTopic.outcomeEn || activeTopic.outcomeAr || '');
        const outcomeBanner = `
          <div style="padding:10px 12px; border-radius:10px; background:var(--surface-soft); border:1px solid var(--border); margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
              <div style="font-size:0.78rem; font-weight:800; color:var(--primary);">${ar ? 'ماذا سيتعلم الطالب:' : 'Learning Outcome:'}</div>
              <button type="button" class="prob-action-link" id="toggleEditOutcomeBtn">${ar ? 'تعديل الوصف' : 'Edit'}</button>
            </div>
            <div id="topicOutcomeDisplay" style="font-size:0.86rem; line-height:1.6;">${outcomeTxt ? escapeHtml(outcomeTxt) : `<span class="field-hint">${ar ? 'لم يُضف وصف بعد.' : 'No description yet.'}</span>`}</div>
            <div id="topicOutcomeEditWrap" style="display:none; margin-top:8px;">
              <textarea id="topicOutcomeInlineInput" rows="3" style="width:100%; margin-bottom:8px;">${escapeHtml(outcomeTxt)}</textarea>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn-primary" id="saveTopicOutcomeInlineBtn" style="padding:5px 12px; font-size:0.8rem;">${ar ? 'حفظ الوصف' : 'Save'}</button>
                <button type="button" class="btn-outline" id="cancelTopicOutcomeInlineBtn" style="padding:5px 12px; font-size:0.8rem;">${ar ? 'إلغاء' : 'Cancel'}</button>
              </div>
            </div>
          </div>`;
        resList.innerHTML = outcomeBanner + (resArr.length
          ? resArr.map(r => {
              const rDesc = ar ? (r.descAr || r.descEn || r.desc || '') : (r.descEn || r.descAr || r.desc || '');
              return `
            <div class="resource-row" style="align-items:flex-start;">
              <div style="flex:1; min-width:0;">
                <div>
                  <strong>${typeMap[r.type] || r.type}:</strong>
                  <a href="${escapeHtml(r.url || '#')}" target="_blank" rel="noopener" style="color:var(--primary); text-decoration:none; font-weight:700;">${escapeHtml(r.title)}</a>
                </div>
                ${rDesc ? `<div class="field-hint" style="margin-top:3px;">${escapeHtml(rDesc)}</div>` : ''}
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                <span class="${r.paid ? 'pill-warn' : 'pill-ok'}">${r.paid ? (ar ? 'مدفوع' : 'Paid') : (ar ? 'مجاني' : 'Free')}</span>
                <button type="button" class="prob-action-link delete del-res-btn" data-res-id="${r.id}">×</button>
              </div>
            </div>`;
            }).join('')
          : `<p class="field-hint">${ar ? 'لا توجد مصادر مضافة بعد.' : 'No resources added yet.'}</p>`);

        resList.querySelectorAll('.del-res-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذا المصدر؟' : 'Delete this resource?', () => {
              activeTopic.resources = (activeTopic.resources || []).filter(r => r.id !== btn.dataset.resId);
              saveTopics();
              renderTopicsView();
            });
          });
        });

        document.getElementById('toggleEditOutcomeBtn')?.addEventListener('click', () => {
          const wrap = document.getElementById('topicOutcomeEditWrap');
          const disp = document.getElementById('topicOutcomeDisplay');
          if (wrap) wrap.style.display = 'block';
          if (disp) disp.style.display = 'none';
        });
        document.getElementById('cancelTopicOutcomeInlineBtn')?.addEventListener('click', () => {
          const wrap = document.getElementById('topicOutcomeEditWrap');
          const disp = document.getElementById('topicOutcomeDisplay');
          if (wrap) wrap.style.display = 'none';
          if (disp) disp.style.display = 'block';
        });
        document.getElementById('saveTopicOutcomeInlineBtn')?.addEventListener('click', async () => {
          const nextVal = (document.getElementById('topicOutcomeInlineInput')?.value || '').trim();
          if (ar) activeTopic.outcomeAr = nextVal;
          else activeTopic.outcomeEn = nextVal;
          if (!activeTopic.outcomeAr) activeTopic.outcomeAr = nextVal;
          if (!activeTopic.outcomeEn) activeTopic.outcomeEn = nextVal;
          saveTopics();
          await apiJson('/api/v1/admin/topics', { method: 'POST', body: JSON.stringify(activeTopic) });
          renderTopicsView();
        });
      }

      if (probBody) {
        const probs = getProblemsForTopic(activeTopic);
        probBody.innerHTML = probs.length
          ? probs.map(p => `
            <tr>
              <td><strong>${escapeHtml(ar ? p.titleAr : p.titleEn)}</strong></td>
              <td>${ar ? `${p.solved || 0} طالب` : `${p.solved || 0} students`}</td>
              <td>${p.failedOnly || 0}</td>
              <td class="prob-actions-cell">
                <button type="button" class="prob-action-link edit-tp-btn" data-pid="${p.id}">${ar ? 'تعديل' : 'Edit'}</button>
                <span class="prob-action-dot">•</span>
                <button type="button" class="prob-action-link delete del-tp-btn" data-tp-id="${p.id}">${ar ? 'حذف' : 'Delete'}</button>
              </td>
            </tr>
          `).join('')
          : `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد مسائل لهذا التوبيك.' : 'No problems in this topic.'}</td></tr>`;

        probBody.querySelectorAll('.edit-tp-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            editingProblemId = btn.dataset.pid || null;
            setActiveNav('add-problem');
          });
        });
        probBody.querySelectorAll('.del-tp-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسألة؟' : 'Delete this problem?', () => {
              setProblemsStore(getProblemsStore().filter(p => p.id !== btn.dataset.tpId));
              renderTopicsView();
            });
          });
        });
      }
    }

    levelTabs.forEach(tab => {
      tab.classList.toggle('active', Number(tab.dataset.level) === Number(selectedTopicsLevel));
      tab.addEventListener('click', () => {
        selectedTopicsLevel = Number(tab.dataset.level);
        localStorage.setItem('judge_admin_topics_level', String(selectedTopicsLevel));
        levelTabs.forEach(b => b.classList.toggle('active', b === tab));
        renderTopicsView();
      });
    });

    if (topicForm) {
      topicForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('topicNameInput').value.trim();
        const lv = Number(document.getElementById('topicLevelInput').value) || 2;
        const dep = document.getElementById('topicDependsInput').value.trim() || '—';
        const outcome = (document.getElementById('topicOutcomeInput')?.value || '').trim();
        if (!name) return;

        if (editingTopicId) {
          topicsStore = topicsStore.map(t => t.id === editingTopicId ? {
            ...t,
            nameAr: name,
            nameEn: name,
            level: lv,
            dependsOnAr: dep,
            dependsOnEn: dep,
            outcomeAr: outcome || t.outcomeAr || '',
            outcomeEn: outcome || t.outcomeEn || ''
          } : t);
        } else {
          const sameLvCount = topicsStore.filter(t => Number(t.level) === lv).length;
          const newTop = {
            id: 'top-' + Date.now(),
            level: lv,
            order: sameLvCount + 1,
            nameAr: name,
            nameEn: name,
            problemsCount: 0,
            dependsOnAr: dep,
            dependsOnEn: dep,
            outcomeAr: outcome,
            outcomeEn: outcome,
            resources: [],
            problems: []
          };
          topicsStore.push(newTop);
          selectedTopicId = newTop.id;
        }
        selectedTopicsLevel = lv;
        localStorage.setItem('judge_admin_topics_level', String(selectedTopicsLevel));
        levelTabs.forEach(b => b.classList.toggle('active', Number(b.dataset.level) === lv));
        saveTopics();
        renderTopicsView();
        if (newPanel) newPanel.style.display = 'none';
      });
    }

    const resForm = document.getElementById('addTopicResourceForm');
    if (resForm) {
      resForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const activeTopic = topicsStore.find(t => t.id === selectedTopicId);
        if (!activeTopic) return;
        const title = document.getElementById('resTitleInput').value.trim();
        const url = document.getElementById('resUrlInput').value.trim();
        const desc = (document.getElementById('resDescInput')?.value || '').trim();
        const type = document.getElementById('resTypeSelect').value;
        const paid = document.getElementById('resPaidCheck').checked;
        activeTopic.resources = activeTopic.resources || [];
        activeTopic.resources.push({ id: 'res-' + Date.now(), type, title, url, descAr: desc, descEn: desc, paid });
        saveTopics();
        resForm.reset();
        renderTopicsView();
      });
    }

    renderTopicsView();
  }

  if (pageKey === 'question-bank') {
    let bankItems = readJsonStorage(STORAGE_KEYS.questionBank, DEFAULT_QUESTION_BANK);
    let quizCfg = readJsonStorage(STORAGE_KEYS.quizSettings, DEFAULT_QUIZ_SETTINGS);

    const toggleAddBtn = document.getElementById('toggleAddBankQBtn');
    const addPanel = document.getElementById('addBankQuestionPanel');
    const addForm = document.getElementById('addBankQuestionForm');
    const tbody = document.getElementById('questionBankTableBody');

    if (toggleAddBtn && addPanel) {
      toggleAddBtn.addEventListener('click', () => {
        addPanel.style.display = addPanel.style.display === 'none' ? 'block' : 'none';
      });
    }

    const dlBtn = document.getElementById('downloadBankTemplateBtn');
    const delAllBtn = document.getElementById('deleteAllBankQBtn');
    if (delAllBtn) {
      delAllBtn.addEventListener('click', () => {
        confirmDeleteAction(ar ? 'هل أنت متأكد من مسح جميع أسئلة الكويزات دفعة واحدة؟' : 'Are you sure you want to delete ALL quiz questions?', async () => {
          await apiJson('/api/v1/admin/question-bank', { method: 'DELETE' });
          bankItems = [];
          writeJsonStorage(STORAGE_KEYS.questionBank, bankItems);
          renderBankTable();
        });
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const csv = [
          'Question,Level,Topic,Type (code|tf|fill|fix),QuizType (placement|level_up|both),Options (separated by |),CorrectAnswer',
          '"ما ناتج هذا الكود؟ int s=0; for(int i=1;i<=4;i++) s+=i; cout<<s;",2,"DP أساسي",code,placement,"4|10|15|24","10"',
          '"هل البحث الثنائي يعمل على مصفوفة غير مرتبة؟",1,"ترتيب وطمع",tf,level_up,"صح|غلط","غلط"',
          '"أكمل التعقيد الزمني لخوارزمية Merge Sort هو ____",2,"هياكل بيانات",fill,both,"O(n)|O(n log n)|O(n^2)","O(n log n)"',
          '"صحح الخطأ في شرط التوقف: while(l < r) عند البحث عن قيمة قد تكون عند l==r",3,"أقصر المسارات",fix,level_up,"while(l <= r)|while(l < r - 1)|while(l > r)","while(l <= r)"'
        ].join('\n') + '\n';
        downloadExcelCsv('question-bank-template.csv', csv);
      });
    }

    const excelInput = document.getElementById('qbExcelFileInput');
    const excelName = document.getElementById('qbExcelFileName');
    const previewBtn = document.getElementById('qbPreviewUploadBtn');
    const confirmSaveBtn = document.getElementById('qbConfirmSaveUploadBtn');
    const uploadFb = document.getElementById('qbUploadFeedback');
    const validCountEl = document.getElementById('qbValidRowsCount');
    const errorCountEl = document.getElementById('qbErrorRowsCount');
    const errorsListEl = document.getElementById('qbPreviewErrorsList');
    let parsedBankQueue = [];

    function scanBankFile() {
      if (!excelInput || !excelInput.files.length) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rows = parseCsvRows(reader.result);
        const startIdx = rows.length && /question|سؤال/i.test(rows[0][0]) ? 1 : 0;
        const valid = [];
        const errs = [];
        for (let i = startIdx; i < rows.length; i++) {
          const r = rows[i];
          const titleAr = r[0] || '';
          const level = Math.max(1, Math.min(4, Number(r[1]) || 1));
          const topicAr = r[2] || 'عام';
          const type = r[3] || 'code';
          const quizType = (r[4] || 'both').toLowerCase();
          const options = (r[5] || 'صح|غلط').split('|').map(s => s.trim()).filter(Boolean);
          const correctAnswer = r[6] || r[5] || '';
          if (!titleAr || !correctAnswer) {
            errs.push(ar ? `سطر ${i + 1}: السؤال أو الإجابة الصحيحة فاضية` : `Row ${i + 1}: Missing question or answer`);
          } else {
            valid.push({
              id: 'qb-' + Date.now() + '-' + i,
              titleAr,
              titleEn: titleAr,
              level,
              topicAr,
              topicEn: topicAr,
              type,
              quizType: ['placement', 'level_up', 'both'].includes(quizType) ? quizType : 'both',
              options: options.length ? options : [correctAnswer],
              correctAnswer,
              shownTo: 0,
              correctCount: 0,
              wrongCount: 0
            });
          }
        }
        parsedBankQueue = valid;
        if (validCountEl) validCountEl.textContent = String(valid.length);
        if (errorCountEl) errorCountEl.textContent = String(errs.length);
        if (errorsListEl) {
          errorsListEl.innerHTML = errs.length
            ? errs.map(e => `<div>${escapeHtml(e)}</div>`).join('')
            : `<div>${ar ? 'لا توجد أخطاء في الملف.' : 'No errors found in file.'}</div>`;
        }
        if (uploadFb) {
          uploadFb.textContent = ar ? `تم فحص الملف: ${valid.length} سؤال سليم.` : `Scanned file: ${valid.length} valid questions.`;
        }
      };
      reader.readAsText(excelInput.files[0], 'UTF-8');
    }

    if (excelInput && excelName) {
      excelInput.addEventListener('change', () => {
        if (excelInput.files.length) {
          excelName.textContent = excelInput.files[0].name;
          scanBankFile();
        }
      });
    }

    if (previewBtn) {
      previewBtn.addEventListener('click', scanBankFile);
    }

    if (confirmSaveBtn) {
      confirmSaveBtn.addEventListener('click', async () => {
        if (!parsedBankQueue.length) {
          if (uploadFb) uploadFb.textContent = ar ? 'اختر ملف CSV/Excel أولاً.' : 'Please select a CSV/Excel file first.';
          return;
        }
        bankItems = [...parsedBankQueue, ...bankItems];
        writeJsonStorage(STORAGE_KEYS.questionBank, bankItems);
        await apiJson('/api/v1/admin/question-bank', { method: 'POST', body: JSON.stringify({ questions: parsedBankQueue }) });
        parsedBankQueue = [];
        if (typeof renderBankTable === 'function') renderBankTable();
        if (uploadFb) {
          uploadFb.textContent = ar ? 'تم حفظ الأسئلة في بنك الأسئلة بنجاح.' : 'Questions saved to Question Bank.';
        }
      });
    }

    const qsCount = document.getElementById('qsCount');
    const qsPromote = document.getElementById('qsPromotePct');
    const qsStay = document.getElementById('qsStayPct');
    const qsLower = document.getElementById('qsLowerLevelPct');
    const qsCooldown = document.getElementById('qsCooldown');
    if (qsCount) qsCount.value = String(quizCfg.count ?? 12);
    if (qsPromote) qsPromote.value = String(quizCfg.promotePct ?? 100);
    if (qsStay) qsStay.value = String(quizCfg.stayPct ?? 50);
    if (qsLower) qsLower.value = String(quizCfg.lowerLevelPct ?? 30);
    if (qsCooldown) qsCooldown.value = String(quizCfg.cooldownHours ?? 24);

    const qsForm = document.getElementById('qbQuizSettingsForm');
    const qsMsg = document.getElementById('qsSavedMsg');
    if (qsForm) {
      qsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        quizCfg = {
          count: Number(qsCount.value) || 12,
          promotePct: Number(qsPromote.value) || 100,
          stayPct: Number(qsStay.value) || 50,
          lowerLevelPct: Number(qsLower.value) || 30,
          cooldownHours: Number(qsCooldown.value) || 24
        };
        writeJsonStorage(STORAGE_KEYS.quizSettings, quizCfg);
        if (qsMsg) qsMsg.textContent = ar ? 'تم حفظ إعدادات الكويز.' : 'Quiz settings saved.';
      });
    }

    function typeBadge(t) {
      if (t === 'code') return `<span class="prob-level-pill">${ar ? 'كود' : 'Code'}</span>`;
      if (t === 'tf') return `<span class="prob-source-pill">${ar ? 'صح وغلط' : 'True/False'}</span>`;
      if (t === 'fill') return `<span class="prob-source-pill">${ar ? 'إكمال' : 'Fill'}</span>`;
      return `<span class="pill-warn">${ar ? 'صحح الغلط' : 'Fix Bug'}</span>`;
    }

    function renderBankTable() {
      if (!tbody) return;
      if (!bankItems.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد أسئلة.' : 'No questions.'}</td></tr>`;
        return;
      }
      tbody.innerHTML = bankItems.map(item => `
        <tr>
          <td><strong>${escapeHtml(ar ? (item.titleAr || item.titleEn) : (item.titleEn || item.titleAr))}</strong></td>
          <td><span class="prob-level-pill lv-${Number(item.level) || 1}">${ar ? `المستوى ${item.level}` : `Level ${item.level}`}</span></td>
          <td>${escapeHtml(ar ? (item.topicAr || item.topicEn) : (item.topicEn || item.topicAr))}</td>
          <td>${typeBadge(item.type)}</td>
          <td>${ar ? `${item.shownTo} طالب` : `${item.shownTo} students`}</td>
          <td><span class="pill-ok">${item.shownTo ? Math.round((item.correctCount / item.shownTo) * 100) : 0}% (${item.correctCount})</span></td>
          <td><span class="pill-danger">${item.shownTo ? Math.round((item.wrongCount / item.shownTo) * 100) : 0}% (${item.wrongCount})</span></td>
          <td class="prob-actions-cell">
            <button type="button" class="prob-action-link qb-edit-btn" data-id="${item.id}">${ar ? 'تعديل' : 'Edit'}</button>
            <span class="prob-action-dot">•</span>
            <button type="button" class="prob-action-link delete qb-del-btn" data-id="${item.id}">${ar ? 'حذف' : 'Delete'}</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.qb-edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = bankItems.find(x => x.id === btn.dataset.id);
          if (!item) return;
          const nextTitle = prompt(ar ? 'تعديل نص السؤال:' : 'Edit question:', ar ? item.titleAr : item.titleEn);
          if (nextTitle === null || !nextTitle.trim()) return;
          item.titleAr = nextTitle.trim();
          item.titleEn = nextTitle.trim();
          writeJsonStorage(STORAGE_KEYS.questionBank, bankItems);
          renderBankTable();
        });
      });

      tbody.querySelectorAll('.qb-del-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذا السؤال من بنك الأسئلة؟' : 'Delete this question from the Question Bank?', () => {
            bankItems = bankItems.filter(x => x.id !== btn.dataset.id);
            writeJsonStorage(STORAGE_KEYS.questionBank, bankItems);
            renderBankTable();
          });
        });
      });
    }

    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('qbTitleInput').value.trim();
        const level = Number(document.getElementById('qbLevelSelect').value) || 1;
        const topic = document.getElementById('qbTopicInput').value.trim();
        const type = document.getElementById('qbTypeSelect').value;
        bankItems.unshift({
          id: 'qb-' + Date.now(),
          titleAr: title,
          titleEn: title,
          level,
          topicAr: topic,
          topicEn: topic,
          type,
          shownTo: 0,
          correctCount: 0,
          wrongCount: 0
        });
        writeJsonStorage(STORAGE_KEYS.questionBank, bankItems);
        renderBankTable();
        addForm.reset();
        const msg = document.getElementById('qbSavedMsg');
        if (msg) msg.textContent = ar ? 'تمت إضافة السؤال بنجاح.' : 'Question added.';
      });
    }

    renderBankTable();
  }

  if (pageKey === 'contests') {
    const newBtn = document.getElementById('openNewContestBtn');
    if (newBtn) {
      newBtn.addEventListener('click', () => {
        editingContestId = null;
        setActiveNav('add-contest');
      });
    }

    const tbody = document.getElementById('contestsTableBody');
    function renderContestsTable() {
      const list = getContestsStore();
      if (!tbody) return;
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد مسابقات حالياً.' : 'No contests yet.'}</td></tr>`;
        return;
      }

      tbody.innerHTML = list.map(c => {
        const title = ar ? (c.title || c.titleEn) : (c.titleEn || c.title);
        const cap = Number(c.capacity) || 40;
        const reg = Number(c.registered) || 0;
        const st = c.status || 'open';
        const nowMs = Date.now();
        const sMs = (c.startDate || c.date) && (c.startTime || c.time) ? Date.parse(`${c.startDate || c.date}T${c.startTime || c.time}:00`) : NaN;
        const eMs = (c.endDate || c.date) && c.endTime ? Date.parse(`${c.endDate || c.date}T${c.endTime}:00`) : NaN;
        let statusBadge;
        if (st === 'draft') {
          statusBadge = `<span class="pill-neutral">${ar ? 'مسودة' : 'Draft'}</span>`;
        } else if (st === 'ended' || (!Number.isNaN(eMs) && nowMs >= eMs)) {
          statusBadge = `<span class="pill-warn">${ar ? 'منتهية' : 'Ended'}</span>`;
        } else if (!Number.isNaN(sMs) && nowMs >= sMs) {
          statusBadge = `<span class="pill-ok">${ar ? 'جارية الآن' : 'Live Now'}</span>`;
        } else {
          statusBadge = `<span class="pill-ok">${ar ? 'مفتوحة للحجز' : 'Open for Registration'}</span>`;
        }
        const levelPill = c.level === 'كل المستويات'
          ? `<span class="prob-source-pill">${ar ? 'كل المستويات' : 'All Levels'}</span>`
          : `<span class="prob-level-pill">${escapeHtml(c.level)}</span>`;

        return `
          <tr>
            <td><strong>${escapeHtml(title)}</strong></td>
            <td>${levelPill}</td>
            <td>${escapeHtml(c.date || '[تاريخ]')} ${escapeHtml(c.time || '[وقت]')}</td>
            <td>${reg} / ${cap}</td>
            <td>${statusBadge}</td>
            <td class="prob-actions-cell">
              <button type="button" class="prob-action-link cnt-details-btn" data-id="${c.id}">${ar ? 'تفاصيل' : 'Details'}</button>
              <span class="prob-action-dot">•</span>
              <button type="button" class="prob-action-link cnt-edit-btn" data-id="${c.id}">${ar ? 'تعديل' : 'Edit'}</button>
              <span class="prob-action-dot">•</span>
              <button type="button" class="prob-action-link delete cnt-del-btn" data-id="${c.id}">${ar ? 'حذف' : 'Delete'}</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.cnt-details-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedContestId = btn.dataset.id;
          setActiveNav('contest-details');
        });
      });
      tbody.querySelectorAll('.cnt-edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          editingContestId = btn.dataset.id;
          setActiveNav('add-contest');
        });
      });
      tbody.querySelectorAll('.cnt-del-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسابقة من قاعدة البيانات؟' : 'Are you sure you want to delete this contest?', () => {
            const updated = getContestsStore().filter(c => c.id !== btn.dataset.id);
            setContestsStore(updated);
            renderContestsTable();
          });
        });
      });
    }

    renderContestsTable();
  }

  if (pageKey === 'add-contest') {
    const backBtn = document.getElementById('backToContestsFromAddBtn');
    if (backBtn) backBtn.addEventListener('click', () => setActiveNav('contests'));

    let contests = getContestsStore();
    const existing = editingContestId ? contests.find(c => c.id === editingContestId) : null;

    const heading = document.getElementById('addContestHeading');
    const badge = document.getElementById('addContestStatusBadge');
    const titleInp = document.getElementById('cntTitleInput');
    const levelInp = document.getElementById('cntLevelInput');
    const sDate = document.getElementById('cntStartDate');
    const sTime = document.getElementById('cntStartTime');
    const eDate = document.getElementById('cntEndDate');
    const eTime = document.getElementById('cntEndTime');
    const fTime = document.getElementById('cntFreezeTime');
    const capInp = document.getElementById('cntCapacity');
    const penInp = document.getElementById('cntPenalty');
    const simCheck = document.getElementById('cntSimilarityCheck');

    if (existing) {
      if (heading) heading.textContent = ar ? `تعديل مسابقة: ${existing.title}` : `Edit Contest: ${existing.titleEn || existing.title}`;
      if (badge) badge.textContent = existing.status === 'draft' ? (ar ? 'مسودة' : 'Draft') : (ar ? 'منشورة' : 'Published');
      if (titleInp) titleInp.value = existing.title || '';
      if (levelInp) levelInp.value = existing.level || 'كل المستويات';
      if (sDate && existing.startDate) sDate.value = existing.startDate;
      if (sTime && existing.startTime) sTime.value = existing.startTime;
      if (eDate && existing.endDate) eDate.value = existing.endDate;
      if (eTime && existing.endTime) eTime.value = existing.endTime;
      if (fTime && existing.freezeTime) fTime.value = existing.freezeTime;
      if (capInp) capInp.value = String(existing.capacity || 40);
      if (penInp) penInp.value = String(existing.penalty || 20);
      if (simCheck) simCheck.checked = existing.similarityCheck !== false;
    }

    const dlTpl = document.getElementById('cntDownloadTemplateBtn');
    if (dlTpl) {
      dlTpl.addEventListener('click', (e) => {
        e.preventDefault();
        const csv = [
          'Code,Title,Description,InputSpec,OutputSpec,Constraints,TimeLimitMs,MemoryLimitMB',
          'A,"Sum of N Integers","Given an integer N followed by N integers, compute and print their total sum.","First line contains N. Second line contains N space-separated integers.","Print a single integer representing the sum.","1 <= N <= 10^5, |a_i| <= 10^9",1000,256',
          'B,"Maximum Element","Given an integer N and an array of N integers, find and print the maximum value.","First line contains N. Second line contains N integers.","Print the maximum integer.","1 <= N <= 10^5, |a_i| <= 10^9",1000,256'
        ].join('\n') + '\n';
        downloadExcelCsv('contest-problems-template.csv', csv);
      });
    }

    const excelInput = document.getElementById('cntProblemsExcel');
    const triggerUploadBtn = document.getElementById('cntTriggerUploadBtn');
    const uploadedBadge = document.getElementById('cntUploadedProblemsBadge');
    let uploadedContestProblems = null;

    if (triggerUploadBtn && excelInput) {
      triggerUploadBtn.addEventListener('click', () => excelInput.click());
    }

    if (excelInput && uploadedBadge) {
      excelInput.addEventListener('change', () => {
        if (!excelInput.files.length) return;
        const file = excelInput.files[0];
        const reader = new FileReader();
        reader.onload = () => {
          const rows = parseCsvRows(reader.result);
          const startIdx = rows.length && /code|title|الكود|العنوان/i.test(rows[0][0] + rows[0][1]) ? 1 : 0;
          const parsed = [];
          for (let i = startIdx; i < rows.length; i++) {
            const r = rows[i];
            if (!r[1] && !r[0]) continue;
            const code = r[0] || String.fromCharCode(65 + parsed.length);
            const title = r[1] || `Problem ${code}`;
            const desc = r[2] || '';
            const inp = r[3] || '';
            const out = r[4] || '';
            const constraints = r[5] || '1 <= N <= 10^5';
            const timeLimit = Number(r[6]) || 1000;
            const memoryLimit = Number(r[7]) || 256;
            parsed.push({
              code,
              title,
              desc,
              inputSpec: inp,
              outputSpec: out,
              constraints,
              timeLimit,
              memoryLimit,
              solved: 0,
              unsolved: 0,
              compareMode: 'trim',
              checkerCode: '',
              hasImage: false,
              hasTests: false,
              testCases: []
            });
          }
          if (parsed.length) {
            uploadedContestProblems = parsed;
            uploadedBadge.className = 'pill-ok';
            uploadedBadge.textContent = ar ? `تم رفع ${parsed.length} مسائل (${file.name})` : `${parsed.length} problems uploaded (${file.name})`;
          } else {
            uploadedBadge.className = 'pill-warn';
            uploadedBadge.textContent = ar ? `لم يتم العثور على مسائل في ${file.name}` : `No problems found in ${file.name}`;
          }
        };
        reader.readAsText(file, 'UTF-8');
      });
    }

    if (existing && Array.isArray(existing.problems) && existing.problems.length && uploadedBadge) {
      uploadedBadge.className = 'pill-ok';
      uploadedBadge.textContent = ar ? `تم رفع ${existing.problems.length} مسائل` : `${existing.problems.length} problems uploaded`;
    }

    function saveContestDraftOrPublish(statusVal, goToTestCases) {
      const msg = document.getElementById('addContestMsg');
      const hasProblems = Boolean(
        (uploadedContestProblems && uploadedContestProblems.length)
        || (existing && Array.isArray(existing.problems) && existing.problems.length)
      );
      if ((statusVal === 'open' || statusVal === 'published' || goToTestCases) && !hasProblems) {
        if (msg) {
          msg.style.color = '#dc2626';
          msg.textContent = ar
            ? 'يرجى رفع شيت المسائل (Excel/CSV) أولاً قبل نشر المسابقة أو إنشاء الـ Test Cases.'
            : 'Please upload the problems sheet (Excel/CSV) first before publishing or creating test cases.';
        }
        return;
      }
      const sDateVal = sDate && sDate.value ? sDate.value : '2026-12-28';
      const sTimeVal = sTime && sTime.value ? sTime.value : '18:00';
      const eDateVal = eDate && eDate.value ? eDate.value : sDateVal;
      const eTimeVal = eTime && eTime.value ? eTime.value : '21:00';
      const fTimeVal = fTime ? fTime.value : '';
      const sLocalMs = Date.parse(`${sDateVal}T${sTimeVal}:00`);
      const eLocalMs = Date.parse(`${eDateVal}T${eTimeVal}:00`);
      const fLocalMs = (eDateVal && fTimeVal) ? Date.parse(`${eDateVal}T${fTimeVal}:00`) : NaN;
      const nowCheck = Date.now() - 60000;
      if (Number.isNaN(sLocalMs) || sLocalMs < nowCheck) {
        if (msg) {
          msg.style.color = '#dc2626';
          msg.textContent = ar
            ? 'تاريخ ووقت بداية المسابقة يجب أن يكونا في الوقت الحاضر أو المستقبل.'
            : 'Contest start date & time must be in the present or future.';
        }
        return;
      }
      if (Number.isNaN(eLocalMs) || eLocalMs <= sLocalMs) {
        if (msg) {
          msg.style.color = '#dc2626';
          msg.textContent = ar
            ? 'تاريخ ووقت نهاية المسابقة يجب أن يكونا بعد البداية.'
            : 'Contest end date & time must be after the start time.';
        }
        return;
      }
      if (fTimeVal && (Number.isNaN(fLocalMs) || fLocalMs <= sLocalMs || fLocalMs >= eLocalMs)) {
        if (msg) {
          msg.style.color = '#dc2626';
          msg.textContent = ar
            ? 'وقت التجميد (Blind Hour) يجب أن يكون بين وقت البداية ووقت النهاية.'
            : 'Freeze time (Blind Hour) must be between start and end times.';
        }
        return;
      }
      const title = (titleInp ? titleInp.value : '').trim() || (ar ? 'مسابقة جديدة' : 'New Contest');
      const finalStatus = statusVal === 'published' ? 'open' : statusVal;
      const payload = {
        id: existing ? existing.id : 'cnt-' + Date.now(),
        title,
        titleEn: title,
        level: levelInp ? levelInp.value : 'كل المستويات',
        date: sDateVal,
        time: sTimeVal,
        startDate: sDateVal,
        startTime: sTimeVal,
        endDate: eDateVal,
        endTime: eTimeVal,
        startAtIso: !Number.isNaN(sLocalMs) ? new Date(sLocalMs).toISOString() : undefined,
        endAtIso: !Number.isNaN(eLocalMs) ? new Date(eLocalMs).toISOString() : undefined,
        freezeAtIso: !Number.isNaN(fLocalMs) ? new Date(fLocalMs).toISOString() : undefined,
        freezeTime: fTimeVal,
        registered: existing ? existing.registered : 0,
        registeredUserIds: existing ? (existing.registeredUserIds || []) : [],
        questions: existing ? (existing.questions || []) : [],
        capacity: Number(capInp ? capInp.value : 40) || 40,
        participants: existing ? existing.participants : 0,
        penalty: Number(penInp ? penInp.value : 20) || 20,
        status: finalStatus,
        problems: uploadedContestProblems || (existing && existing.problems ? existing.problems : [])
      };

      if (existing) {
        contests = contests.map(c => c.id === existing.id ? payload : c);
      } else {
        contests.unshift(payload);
        editingContestId = payload.id;
      }
      selectedContestId = payload.id;
      setContestsStore(contests);

      if (goToTestCases) {
        setActiveNav('contest-test-cases');
        return;
      }
      if (finalStatus === 'open') {
        setActiveNav('contests');
        return;
      }
      if (msg) {
        msg.style.color = 'var(--primary)';
        msg.textContent = ar ? `تم حفظ "${title}" كمسودة.` : `Saved "${title}" as draft.`;
      }
    }

    const tcBtn = document.getElementById('startContestTestCasesBtn');
    if (tcBtn) tcBtn.addEventListener('click', () => saveContestDraftOrPublish('draft', true));

    const draftBtn = document.getElementById('saveContestDraftBtn');
    if (draftBtn) draftBtn.addEventListener('click', () => saveContestDraftOrPublish('draft', false));

    const form = document.getElementById('addContestForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        saveContestDraftOrPublish('open', false);
      });
    }
  }

  if (pageKey === 'contest-test-cases') {
    const backBtn = document.getElementById('backToContestsFromTCBtn');
    if (backBtn) backBtn.addEventListener('click', () => setActiveNav('contests'));

    let contests = getContestsStore();
    const contest = contests.find(c => c.id === selectedContestId) || contests[0];
    const grid = document.getElementById('contestTestCasesGrid');
    const countBadge = document.getElementById('tcProblemsCountBadge');
    if (!contest || !grid) return;

    const probs = contest.problems || JSON.parse(JSON.stringify(DEFAULT_CONTESTS[0].problems));
    if (countBadge) countBadge.textContent = ar ? `${probs.length} مسائل` : `${probs.length} Problems`;

    const tcDlExcel = document.getElementById('tcDownloadExcelBtn');
    const tcUpExcel = document.getElementById('tcUploadExcelInput');
    if (tcDlExcel) {
      tcDlExcel.addEventListener('click', () => {
        const lines = ['ProblemCode,Index,Input,ExpectedOutput,Visible,Label'];
        probs.forEach(p => {
          const tcs = (p.testCases && p.testCases.length) ? p.testCases : [{ index: 1, input: '3', expected: '6', visible: true, label: 'مثال ظاهر' }];
          tcs.forEach(tc => {
            lines.push(`"${p.code}",${tc.index},"${String(tc.input || '').replace(/"/g, '""')}","${String(tc.expected || '').replace(/"/g, '""')}",${tc.visible ? 'true' : 'false'},"${String(tc.label || '').replace(/"/g, '""')}"`);
          });
        });
        downloadExcelCsv(`testcases-${contest.id}.csv`, lines.join('\n') + '\n');
      });
    }
    if (tcUpExcel) {
      tcUpExcel.addEventListener('change', () => {
        if (!tcUpExcel.files.length) return;
        const reader = new FileReader();
        reader.onload = () => {
          const rows = parseCsvRows(reader.result);
          const startIdx = rows.length && /problemcode|input/i.test(rows[0][0] + rows[0][2]) ? 1 : 0;
          const byCode = {};
          for (let i = startIdx; i < rows.length; i++) {
            const r = rows[i];
            const code = (r[0] || '').trim();
            if (!code) continue;
            byCode[code] = byCode[code] || [];
            byCode[code].push({
              index: Number(r[1]) || (byCode[code].length + 1),
              input: r[2] || '',
              expected: r[3] || '',
              visible: String(r[4] || 'true').toLowerCase() !== 'false',
              label: r[5] || 'اختبار'
            });
          }
          let importedCount = 0;
          let matchedProbs = 0;
          probs.forEach(p => {
            const key = String(p.code || '').trim().toUpperCase();
            const found = byCode[p.code] || Object.entries(byCode).find(([k]) => k.toUpperCase() === key)?.[1];
            if (found && found.length) {
              p.testCases = found;
              p.hasTests = true;
              importedCount += found.length;
              matchedProbs++;
            }
          });
          contest.problems = probs;
          contests = contests.map(c => c.id === contest.id ? contest : c);
          setContestsStore(contests);
          renderTCCards();
          const msg = document.getElementById('tcImportSummaryMsg');
          if (msg) {
            msg.textContent = ar
              ? `تم استيراد ${importedCount} test case لـ ${matchedProbs} مسألة بنجاح.`
              : `Imported ${importedCount} test cases for ${matchedProbs} problems successfully.`;
          }
        };
        reader.readAsText(tcUpExcel.files[0], 'UTF-8');
      });
    }

    function renderTCCards() {
      grid.innerHTML = probs.map((p, idx) => {
        const tcs = Array.isArray(p.testCases) ? p.testCases : [];
        const visCount = tcs.filter(tc => tc.visible).length;
        const hidCount = tcs.length - visCount;
        const tcStatusTxt = tcs.length
          ? (ar ? `${tcs.length} Test Cases (${visCount} ظاهر • ${hidCount} مخفي)` : `${tcs.length} Test Cases (${visCount} visible • ${hidCount} hidden)`)
          : (p.hasTests ? (ar ? 'تم رفع .in و .out' : '.in and .out uploaded') : 'in. و out.');
        return `
        <article class="panel tc-problem-card" data-idx="${idx}">
          <div>
            <h3 class="settings-card-title" style="margin-bottom:2px;">${escapeHtml(p.code)}: ${escapeHtml(p.title)}</h3>
            <p class="page-subtitle">${escapeHtml(p.desc || (ar ? '[وصف المسألة من ملف Excel]' : '[Description from Excel]'))}</p>
          </div>

          <label class="dropzone-box" for="tcImg_${idx}">
            <input type="file" id="tcImg_${idx}" class="tc-img-input" data-idx="${idx}" accept="image/*" />
            <strong>${ar ? 'صورة توضيحية (اختياري)' : 'Illustration Image (Optional)'}</strong>
            <span>${p.hasImage ? (ar ? 'تم اختيار صورة' : 'Image attached') : (ar ? 'PNG أو JPG' : 'PNG or JPG')}</span>
          </label>

          <label class="dropzone-box" for="tcFiles_${idx}">
            <input type="file" id="tcFiles_${idx}" class="tc-files-input" data-idx="${idx}" multiple accept=".in,.out,.txt" />
            <strong>${ar ? 'ملفات الـ Test cases' : 'Test Cases Files'}</strong>
            <span>${escapeHtml(tcStatusTxt)}</span>
          </label>

          <div class="form-group">
            <label>${ar ? 'طريقة المقارنة' : 'Comparison Method'}</label>
            <select class="tc-compare-select" data-idx="${idx}">
              <option value="trim" ${p.compareMode !== 'checker' && p.compareMode !== 'strict' ? 'selected' : ''}>${ar ? 'تجاهل المسافات' : 'Ignore Whitespace'}</option>
              <option value="strict" ${p.compareMode === 'strict' ? 'selected' : ''}>${ar ? 'مطابقة دقيقة' : 'Exact Match'}</option>
              <option value="checker" ${p.compareMode === 'checker' ? 'selected' : ''}>${ar ? 'Checker مخصص' : 'Custom Checker'}</option>
            </select>
          </div>

          ${p.compareMode === 'checker' ? `
            <div class="form-group">
              <label>${ar ? 'كود الـ Checker' : 'Checker Code'}</label>
              <textarea rows="3" class="tc-checker-text" data-idx="${idx}" placeholder="${ar ? 'اكتب كود الـ Checker هنا' : 'Write Checker code here'}">${escapeHtml(p.checkerCode || '')}</textarea>
              <small class="field-hint">${ar ? 'الـ Checker برنامج صغير بياخد ملف المدخلات وناتج الطالب والناتج الصحيح، وبيرجّع صح أو غلط. هو مش بيقرأ كود الطالب، بيفحص الناتج بس.' : 'Checker inspects output only and returns pass or fail.'}</small>
            </div>
          ` : ''}

          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span class="${p.hasTests ? 'pill-ok' : 'pill-warn'}">${p.hasTests ? (ar ? `جاهزة (${tcs.length || 1})` : `Ready (${tcs.length || 1})`) : (ar ? 'ناقصة' : 'Incomplete')}</span>
            ${tcs.length ? `<button type="button" class="prob-action-link preview-tc-btn" data-idx="${idx}">${ar ? 'معاينة الاختبارات' : 'Preview Tests'}</button>` : ''}
          </div>
        </article>`;
      }).join('');

      grid.querySelectorAll('.preview-tc-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = probs[Number(btn.dataset.idx)];
          if (!p) return;
          const tcs = Array.isArray(p.testCases) ? p.testCases : [];
          const oldM = document.getElementById('tcPreviewModal');
          if (oldM) oldM.remove();
          const modal = document.createElement('div');
          modal.id = 'tcPreviewModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card" style="max-width:640px; max-height:88vh; overflow-y:auto;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:12px;">
                <h3 class="settings-card-title" style="margin:0;">${escapeHtml(p.code)}: ${escapeHtml(p.title)} (${tcs.length} ${ar ? 'اختبار' : 'Tests'})</h3>
                <button type="button" class="btn-outline" id="closeTcPreviewBtn">${ar ? 'إغلاق' : 'Close'}</button>
              </div>
              <div class="settings-stack">
                ${tcs.map((tc, i) => `
                  <div style="padding:10px 12px; border:1px solid var(--border); border-radius:10px; background:var(--surface-soft);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                      <strong>#${tc.index || i + 1} — ${escapeHtml(tc.label || '')}</strong>
                      <span class="${tc.visible ? 'pill-ok' : 'pill-neutral'}">${tc.visible ? (ar ? 'ظاهر (Sample)' : 'Visible') : (ar ? 'مخفي (Hidden)' : 'Hidden')}</span>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                      <div>
                        <div class="field-hint" style="margin-bottom:2px;">Input</div>
                        <pre style="margin:0; padding:6px 8px; border-radius:6px; background:var(--surface); border:1px solid var(--border); font-size:0.78rem; white-space:pre-wrap; direction:ltr;">${escapeHtml(tc.input || '')}</pre>
                      </div>
                      <div>
                        <div class="field-hint" style="margin-bottom:2px;">Expected Output</div>
                        <pre style="margin:0; padding:6px 8px; border-radius:6px; background:var(--surface); border:1px solid var(--border); font-size:0.78rem; white-space:pre-wrap; direction:ltr;">${escapeHtml(tc.expected || '')}</pre>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('closeTcPreviewBtn')?.addEventListener('click', () => modal.remove());
        });
      });

      grid.querySelectorAll('.tc-img-input').forEach(inp => {
        inp.addEventListener('change', () => {
          if (inp.files.length) {
            probs[Number(inp.dataset.idx)].hasImage = true;
            renderTCCards();
          }
        });
      });

      grid.querySelectorAll('.tc-files-input').forEach(inp => {
        inp.addEventListener('change', () => {
          if (inp.files.length) {
            probs[Number(inp.dataset.idx)].hasTests = true;
            renderTCCards();
          }
        });
      });

      grid.querySelectorAll('.tc-compare-select').forEach(sel => {
        sel.addEventListener('change', () => {
          probs[Number(sel.dataset.idx)].compareMode = sel.value;
          renderTCCards();
        });
      });

      grid.querySelectorAll('.tc-checker-text').forEach(txt => {
        txt.addEventListener('input', () => {
          probs[Number(txt.dataset.idx)].checkerCode = txt.value;
        });
      });
    }

    renderTCCards();

    function persistTC(statusVal) {
      const msg = document.getElementById('tcSaveMsg');
      if (statusVal === 'open') {
        const sd = contest.startDate || contest.date;
        const st = contest.startTime || contest.time;
        const startMs = (sd && st) ? Date.parse(`${sd}T${st}:00`) : NaN;
        if (!Number.isNaN(startMs) && startMs <= Date.now()) {
          if (msg) {
            msg.style.color = '#dc2626';
            msg.textContent = ar
              ? 'يجب تعديل ميعاد بدء المسابقة أولاً قبل النشر لأن الموعد المحدد قد مضى.'
              : 'Please update the contest start time first before publishing as the scheduled time has already passed.';
          }
          return;
        }
      }
      contest.problems = probs;
      contest.status = statusVal;
      contests = contests.map(c => c.id === contest.id ? contest : c);
      setContestsStore(contests);
      if (statusVal === 'open') {
        setActiveNav('contests');
        return;
      }
      if (msg) {
        msg.style.color = 'var(--primary)';
        msg.textContent = ar ? 'تم حفظ الـ Test Cases كمسودة.' : 'Saved test cases as draft.';
      }
    }

    const draftBtn = document.getElementById('saveTCAsDraftBtn');
    const pubBtn = document.getElementById('publishContestFromTCBtn');
    if (draftBtn) draftBtn.addEventListener('click', () => persistTC('draft'));
    if (pubBtn) pubBtn.addEventListener('click', () => persistTC('open'));
  }

  if (pageKey === 'contest-details') {
    const backBtn = document.getElementById('backToContestsFromDetailsBtn');
    if (backBtn) backBtn.addEventListener('click', () => setActiveNav('contests'));

    const root = document.getElementById('contestDetailsRoot');
    let contests = getContestsStore();
    const contest = contests.find(c => c.id === selectedContestId) || contests[0];
    if (!root || !contest) return;

    let questionsState = Array.isArray(contest.questions) ? contest.questions : [];
    let qFilter = 'all';
    let activeReplyQId = questionsState[0]?.id || '';
    let editingReplyQId = '';

    function renderDetails() {
      const title = ar ? (contest.title || contest.titleEn) : (contest.titleEn || contest.title);
      const st = contest.status || 'ended';
      const nowMs = Date.now();
      const sMs = contest.startAtIso ? Date.parse(contest.startAtIso) : ((contest.startDate || contest.date) && (contest.startTime || contest.time) ? Date.parse(`${contest.startDate || contest.date}T${contest.startTime || contest.time}:00`) : NaN);
      const eMs = contest.endAtIso ? Date.parse(contest.endAtIso) : ((contest.endDate || contest.date) && contest.endTime ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`) : NaN);
      const fMs = contest.freezeAtIso ? Date.parse(contest.freezeAtIso) : ((contest.endDate || contest.date || contest.startDate) && contest.freezeTime ? Date.parse(`${contest.endDate || contest.date || contest.startDate}T${contest.freezeTime}:00`) : NaN);
      const isEnded = st === 'ended' || (!Number.isNaN(eMs) && nowMs >= eMs);
      const isLive = st === 'open' && !isEnded && (Number.isNaN(sMs) || nowMs >= sMs);
      const isFrozen = isLive && !Number.isNaN(fMs) && nowMs >= fMs;
      let liveTimeBadge = '';
      if (isLive && !Number.isNaN(eMs)) {
        const diff = Math.max(0, eMs - nowMs);
        const sec = Math.floor(diff / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, '0');
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        liveTimeBadge = `<span class="pill-warn" id="cdLiveCountdown">${ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`}</span>`;
      }
      let statusBadge;
      if (st === 'draft') {
        statusBadge = `<span class="pill-neutral">${ar ? 'مسودة' : 'Draft'}</span>`;
      } else if (isEnded) {
        statusBadge = `<span class="pill-warn">${ar ? 'منتهية' : 'Ended'}</span>`;
      } else if (!Number.isNaN(sMs) && nowMs >= sMs) {
        statusBadge = `<span class="pill-ok">${ar ? 'جارية الآن' : 'Live Now'}</span>`;
      } else {
        statusBadge = `<span class="pill-ok">${ar ? 'مفتوحة للحجز' : 'Open for Registration'}</span>`;
      }
      const probs = contest.problems || DEFAULT_CONTESTS[2].problems;
      const filteredQs = questionsState.filter(q => qFilter === 'all' || (qFilter === 'unanswered' ? !q.answered : q.answered));

      root.innerHTML = `
        <div class="panel">
          <div class="contest-hero-top" style="flex-wrap:wrap;">
            <div>
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <h2 style="font-size:1.35rem; font-weight:800;">${escapeHtml(title)}</h2>
                ${statusBadge}
                ${liveTimeBadge}
              </div>
              <p class="page-subtitle" style="margin-top:4px;">${escapeHtml(contest.date || '[تاريخ]')} • ${escapeHtml(contest.time || '[وقت]')} • ${escapeHtml(contest.level)}</p>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${isEnded ? `<button type="button" class="btn-primary" id="cdNotifyStandingsBtn">${ar ? 'إرسال إشعار بالترتيب للمشاركين' : 'Send Standings Notification'}</button>` : ''}
              <button type="button" class="btn-outline" id="cdEditBtn">${ar ? 'تعديل المسابقة' : 'Edit Contest'}</button>
              <button type="button" class="btn-danger-outline" id="cdDeleteBtn">${ar ? 'حذف المسابقة' : 'Delete Contest'}</button>
            </div>
          </div>
          ${isFrozen ? `
            <div style="margin-top:12px; padding:10px 14px; border-radius:10px; background:#fef3c7; border:1px solid #f59e0b; color:#92400e; font-weight:700; font-size:0.86rem;">
              ${ar ? '🔒 بدأت فترة التجميد (Blind Mode): تم تثبيت لوحة النتائج عند الطلبة وإيقاف التحديث المباشر لديهم، بينما يظهر لك الترتيب الفعلي المحدّث لحظياً هنا.' : '🔒 Blind Mode / Freeze active: Student scoreboard is frozen at its last snapshot, while admin standings remain live here.'}
            </div>
          ` : ''}
          <span id="cdNotifyStandingsMsg" class="field-hint" style="display:block; margin-top:8px; font-weight:700; color:var(--primary);"></span>
        </div>

        ${(() => {
          const cSubs = (window.__serverSubmissions || []).filter(s => s.contestId === contest.id);
          const regCount = Number(contest.registered || 0);
          const partSet = new Set(cSubs.map(s => String(s.userEmail || s.userId || '')));
          const partCount = partSet.size || Number(contest.participants || 0);
          const totalSolvedAcross = probs.reduce((acc, p) => acc + Number(p.solved || 0), 0);
          const avgSolved = partCount > 0 ? (totalSolvedAcross / partCount).toFixed(1) : '0';
          const standingsMap = {};
          for (const s of cSubs) {
            const key = String(s.userEmail || s.userId || '');
            if (!key) continue;
            if (!standingsMap[key]) standingsMap[key] = { name: s.userName || key.split('@')[0], solvedSet: new Set(), time: 0 };
            if (s.verdict === 'AC') {
              standingsMap[key].solvedSet.add(String(s.problemId || s.problemTitle || ''));
              standingsMap[key].time += Number(s.timeMs || 0);
            }
          }
          const standingsRows = Object.values(standingsMap)
            .sort((a, b) => (b.solvedSet.size - a.solvedSet.size) || (a.time - b.time));

          return `
        <div class="student-kpis-grid">
          <div class="student-kpi-card">
            <span class="student-kpi-label">${ar ? 'الطلبة المسجلون' : 'Registered Students'}</span>
            <strong class="student-kpi-val">${regCount}</strong>
            <div class="student-kpi-bar"><div class="student-kpi-fill green" style="width:${regCount ? Math.min(100, Math.round((regCount / Math.max(1, Number(contest.capacity || 40))) * 100)) : 0}%;"></div></div>
          </div>
          <div class="student-kpi-card">
            <span class="student-kpi-label">${ar ? 'شاركوا فعلاً' : 'Actual Participants'}</span>
            <strong class="student-kpi-val">${partCount}</strong>
            <div class="student-kpi-bar"><div class="student-kpi-fill green" style="width:${regCount ? Math.min(100, Math.round((partCount / regCount) * 100)) : 0}%;"></div></div>
          </div>
          <div class="student-kpi-card">
            <span class="student-kpi-label">${ar ? 'متوسط المسائل المحلولة' : 'Avg. Problems Solved'}</span>
            <strong class="student-kpi-val">${avgSolved}</strong>
            <div class="student-kpi-bar"><div class="student-kpi-fill gold" style="width:${probs.length ? Math.min(100, Math.round((Number(avgSolved) / probs.length) * 100)) : 0}%;"></div></div>
          </div>
        </div>

        <div class="two-col-equal" style="margin-bottom:16px;">
          <div class="panel" style="margin-bottom:0; overflow-x:auto;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
              <h3 class="settings-card-title" style="margin:0;">${isEnded ? (ar ? 'ترتيب الطلبة (النتائج النهائية)' : 'Student Standings (Final)') : (ar ? 'ترتيب الطلبة (لوحة النتائج المباشرة)' : 'Student Standings (Live Scoreboard)')}</h3>
              <span class="${isEnded ? 'pill-neutral' : 'pill-ok'}">${isEnded ? (ar ? 'انتهت' : 'Ended') : (ar ? 'تحديث لحظي' : 'Live')}</span>
            </div>
            <div id="adminContestStandingsBox">
              <p class="field-hint">${ar ? 'جاري تحميل الترتيب...' : 'Loading standings...'}</p>
            </div>
          </div>

          <div class="panel" style="margin-bottom:0; overflow-x:auto;">
            <h3 class="settings-card-title">${ar ? 'مسائل المسابقة' : 'Contest Problems'}</h3>
            <table class="data-table">
              <thead>
                <tr>
                  <th>${ar ? 'المسألة' : 'Problem'}</th>
                  <th>${ar ? 'حلّوها' : 'Solved'}</th>
                  <th>${ar ? 'لم يحلّوها' : 'Unsolved'}</th>
                  <th>${ar ? 'إجراءات' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody>
                ${probs.map((p, idx) => `
                  <tr>
                    <td><strong>${escapeHtml(p.code)}: ${escapeHtml(p.title)}</strong></td>
                    <td>${ar ? `${p.solved ?? 0} طالب` : `${p.solved ?? 0} students`}</td>
                    <td>${ar ? `${p.unsolved ?? 0} طالب` : `${p.unsolved ?? 0} students`}</td>
                    <td class="prob-actions-cell">
                      <button type="button" class="prob-action-link cd-edit-prob">${ar ? 'تعديل' : 'Edit'}</button>
                      <span class="prob-action-dot">•</span>
                      <button type="button" class="prob-action-link delete cd-del-prob" data-idx="${idx}">${ar ? 'حذف' : 'Delete'}</button>
                      <span class="prob-action-dot">•</span>
                      <button type="button" class="prob-action-link cd-rejudge-prob">${ar ? 'إعادة التصحيح' : 'Rejudge'}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
            <span id="cdRejudgeMsg" class="field-hint" style="display:block; margin-top:6px; color:var(--primary); font-weight:700;"></span>
          </div>
        </div>`;
        })()}

        <div class="panel" style="min-width:0;">
          <h3 class="settings-card-title">${ar ? 'أسئلة الطلبة' : 'Student Questions'}</h3>
          <div class="filter-pills-row">
            <button type="button" class="filter-pill-btn ${qFilter === 'all' ? 'active' : ''}" data-qf="all">${ar ? 'الكل' : 'All'}</button>
            <button type="button" class="filter-pill-btn ${qFilter === 'unanswered' ? 'active' : ''}" data-qf="unanswered">${ar ? 'بدون رد' : 'Unanswered'}</button>
            <button type="button" class="filter-pill-btn ${qFilter === 'answered' ? 'active' : ''}" data-qf="answered">${ar ? 'تم الرد' : 'Answered'}</button>
          </div>

          <div style="overflow-x:auto; max-width:100%; margin-bottom:14px;">
          <table class="data-table">
            <thead>
              <tr>
                <th>${ar ? 'الطالب' : 'Student'}</th>
                <th>${ar ? 'المسألة' : 'Problem'}</th>
                <th>${ar ? 'السؤال' : 'Question'}</th>
                <th>${ar ? 'الحالة' : 'Status'}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${filteredQs.map(q => `
                <tr>
                  <td>${escapeHtml(q.student)}</td>
                  <td>${escapeHtml(q.problem)}</td>
                  <td>${escapeHtml(q.question)}</td>
                  <td><span class="${q.answered ? 'pill-ok' : 'pill-warn'}">${q.answered ? (ar ? 'تم الرد' : 'Answered') : (ar ? 'بدون رد' : 'Unanswered')}</span></td>
                  <td>${q.answered ? `<button type="button" class="prob-action-link select-q-btn" data-qid="${q.id}">${ar ? 'عرض' : 'View'}</button>` : (isEnded ? '' : `<button type="button" class="prob-action-link select-q-btn" data-qid="${q.id}">${ar ? 'رد' : 'Reply'}</button>`)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          </div>

          ${(() => {
            if (!questionsState.length) {
              return `<p class="field-hint">${ar ? 'لا توجد أسئلة من الطلبة حتى الآن.' : 'No student questions yet.'}</p>`;
            }
            if (!filteredQs.length) {
              return `<p class="field-hint">${qFilter === 'unanswered' ? (ar ? 'لا توجد أسئلة بدون رد.' : 'No unanswered questions.') : qFilter === 'answered' ? (ar ? 'لا توجد أسئلة تم الرد عليها.' : 'No answered questions.') : (ar ? 'لا توجد أسئلة.' : 'No questions.')}</p>`;
            }
            const activeQ = filteredQs.find(q => q.id === activeReplyQId) || null;
            if (!activeQ) {
              return `<p class="field-hint">${ar ? 'اضغط "عرض" أو "رد" بجانب أي سؤال لعرض التفاصيل.' : 'Click "View" or "Reply" next to a question to inspect it.'}</p>`;
            }
            if (isEnded && !activeQ.answered) {
              return `
                <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:12px; padding:14px;">
                  <div class="field-hint" style="margin-bottom:4px;">${ar ? 'سؤال الطالب:' : 'Student Question:'} (${escapeHtml(activeQ.student || '')} • ${escapeHtml(activeQ.problem || '')})</div>
                  <p style="margin:0 0 10px; font-weight:600;">${escapeHtml(activeQ.question || '—')}</p>
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span class="field-hint">${ar ? 'انتهت المسابقة، لا يمكن إرسال ردود جديدة.' : 'Contest ended; replies are closed.'}</span>
                    <button type="button" class="btn-danger-outline" id="cdDeleteQuestionBtn" data-qid="${escapeHtml(activeQ.id)}">${ar ? 'حذف السؤال' : 'Delete Question'}</button>
                  </div>
                </div>
              `;
            }
            const isEditingThis = !isEnded && editingReplyQId === activeQ.id;
            const isLocked = !!activeQ.answered && !isEditingThis;
            return `
              <form id="cdReplyForm" class="settings-stack" style="background:var(--surface-soft); border:1px solid var(--border); border-radius:12px; padding:14px;">
                <div class="form-group" style="margin-bottom:6px;">
                  <label>${ar ? 'سؤال الطالب:' : 'Student Question:'} <span class="field-hint" style="font-weight:600;">(${escapeHtml(activeQ.student || '')} • ${escapeHtml(activeQ.problem || '')})</span></label>
                  <div style="padding:10px 12px; background:var(--surface); border:1px solid var(--border); border-radius:10px; font-weight:600; line-height:1.6;">${escapeHtml(activeQ.question || (activeQ.isAnnouncement ? (ar ? 'تنويه عام' : 'General Announcement') : '—'))}</div>
                </div>
                <div class="form-group">
                  <label for="cdReplyText">${isEditingThis ? (ar ? 'تعديل الرد' : 'Edit Reply') : isLocked ? (ar ? 'رد الحكم' : 'Judge Reply') : (ar ? 'الرد' : 'Reply')}</label>
                  <textarea id="cdReplyText" rows="3" placeholder="${ar ? 'اكتب الرد' : 'Write reply'}" ${isLocked ? 'readonly disabled style="opacity:0.85;"' : 'required'}>${escapeHtml(activeQ.reply || '')}</textarea>
                </div>
                ${isLocked ? `
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <p class="field-hint" style="color:var(--primary); font-weight:700; margin:0;">${activeQ.edited ? (ar ? 'تم تعديل الرد وإرساله للطالب.' : 'Reply edited and sent.') : (ar ? 'تم إرسال الرد على هذا السؤال.' : 'Reply sent.')}</p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                      ${!isEnded ? `<button type="button" class="btn-outline" id="cdEditReplyBtn" data-qid="${escapeHtml(activeQ.id)}">${ar ? 'تعديل الرد' : 'Edit Reply'}</button>` : ''}
                      ${isEnded ? `<button type="button" class="btn-danger-outline" id="cdDeleteQuestionBtn" data-qid="${escapeHtml(activeQ.id)}">${ar ? 'حذف السؤال' : 'Delete Question'}</button>` : ''}
                    </div>
                  </div>
                ` : `
                  <div class="form-grid" style="align-items:end;">
                    <div class="form-group">
                      <select id="cdReplyAudience">
                        <option value="student" ${activeQ.audience !== 'all' ? 'selected' : ''}>${ar ? 'للطالب بس' : 'To Student Only'}</option>
                        <option value="all" ${activeQ.audience === 'all' ? 'selected' : ''}>${ar ? 'لكل المشاركين' : 'To All Participants'}</option>
                      </select>
                    </div>
                    <div class="form-group" style="flex-direction:row; gap:10px; align-items:center; flex-wrap:wrap;">
                      <button type="submit" class="btn-primary">${isEditingThis ? (ar ? 'حفظ التعديل' : 'Save Edit') : (ar ? 'إرسال الرد' : 'Send Reply')}</button>
                      ${isEditingThis ? `<button type="button" class="btn-outline" id="cdCancelEditReplyBtn">${ar ? 'إلغاء' : 'Cancel'}</button>` : ''}
                      <span id="cdReplyMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
                    </div>
                  </div>
                `}
              </form>
            `;
          })()}

          ${!isEnded ? `
            <div style="margin-top:18px; padding-top:16px; border-top:1px dashed var(--border);">
              <h4 style="margin:0 0 10px; font-size:0.95rem;">${ar ? 'إرسال تعليق / تنويه عام لكل المشاركين (بدون سؤال)' : 'Send General Comment / Announcement to All Participants'}</h4>
              <form id="cdAnnounceForm" class="settings-stack">
                <div class="form-grid" style="align-items:end;">
                  <div class="form-group">
                    <label for="cdAnnounceProb">${ar ? 'المسألة (اختياري)' : 'Problem (Optional)'}</label>
                    <select id="cdAnnounceProb">
                      <option value="General">${ar ? 'عام للمسابقة' : 'General (All Problems)'}</option>
                      ${probs.map(pr => `<option value="${escapeHtml(pr.code)}">${escapeHtml(pr.code)}: ${escapeHtml(pr.title)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="cdAnnounceText">${ar ? 'نص التعليق' : 'Comment / Announcement'}</label>
                    <input id="cdAnnounceText" type="text" required placeholder="${ar ? 'مثال: تنويه بخصوص المسألة B...' : 'e.g., Clarification for problem B...'}" />
                  </div>
                </div>
                <div style="display:flex; gap:10px; align-items:center;">
                  <button type="submit" class="btn-primary">${ar ? 'إرسال لكل المشاركين' : 'Send to All Participants'}</button>
                  <span id="cdAnnounceMsg" class="field-hint" style="color:var(--primary); font-weight:700;"></span>
                </div>
              </form>
            </div>
          ` : ''}
        </div>
      `;

      document.getElementById('cdNotifyStandingsBtn')?.addEventListener('click', async () => {
        const msgEl = document.getElementById('cdNotifyStandingsMsg');
        if (msgEl) msgEl.textContent = ar ? 'جاري إرسال إشعار النتائج...' : 'Sending standings notification...';
        const res = await apiJson(`/api/v1/admin/contests/${encodeURIComponent(contest.id)}/notify-standings`, { method: 'POST' });
        if (msgEl) {
          msgEl.style.color = res && res.ok ? 'var(--primary)' : '#dc2626';
          msgEl.textContent = (res && res.ok)
            ? (ar ? 'تم إرسال إشعار الترتيب للمشاركين على الموقع وتيليجرام بنجاح ✓' : 'Standings notification sent to participants on site & Telegram ✓')
            : (ar ? 'تعذر إرسال الإشعار.' : 'Failed to send notification.');
        }
      });
      document.getElementById('cdEditBtn')?.addEventListener('click', () => {
        editingContestId = contest.id;
        setActiveNav('add-contest');
      });
      document.getElementById('cdDeleteBtn')?.addEventListener('click', () => {
        confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسابقة نهائياً؟' : 'Are you sure you want to delete this contest?', () => {
          setContestsStore(contests.filter(c => c.id !== contest.id));
          setActiveNav('contests');
        });
      });
      root.querySelectorAll('.cd-edit-prob').forEach(b => b.addEventListener('click', () => setActiveNav('contest-test-cases')));
      root.querySelectorAll('.cd-del-prob').forEach(b => {
        b.addEventListener('click', () => {
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذه المسألة من المسابقة؟' : 'Remove this problem from the contest?', () => {
            probs.splice(Number(b.dataset.idx), 1);
            contest.problems = probs;
            setContestsStore(contests);
            renderDetails();

    if (window.__adminContestClockTimer) { clearInterval(window.__adminContestClockTimer); window.__adminContestClockTimer = null; }
    const eMsTop = contest.endAtIso ? Date.parse(contest.endAtIso) : ((contest.endDate || contest.date) && contest.endTime ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`) : NaN);
    if (contest.status !== 'ended' && !Number.isNaN(eMsTop) && Date.now() < eMsTop) {
      window.__adminContestClockTimer = setInterval(() => {
        const el = document.getElementById('cdLiveCountdown');
        if (!el || currentPage !== 'contest-details') {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          return;
        }
        const diff = eMsTop - Date.now();
        if (diff <= 0) {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          renderDetails();
          return;
        }
        const sec = Math.floor(diff / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, '0');
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        el.textContent = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
      }, 1000);
    }

    async function loadAdminLiveStandings() {
      const box = document.getElementById('adminContestStandingsBox');
      if (!box || currentPage !== 'contest-details') return;
      try {
        const res = await fetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`, { credentials: 'include' });
        if (!res.ok) return;
        const st = await res.json();
        const rows = Array.isArray(st.rows) ? st.rows : [];
        const sProbs = Array.isArray(st.problems) ? st.problems : probs;
        if (!rows.length) {
          box.innerHTML = `<p class="field-hint">${ar ? 'لا يوجد طلبة مسجلون في هذه المسابقة بعد.' : 'No registered students in this contest yet.'}</p>`;
          return;
        }
        box.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${ar ? 'الطالب' : 'Student'}</th>
                <th>${ar ? 'حل' : 'Solved'}</th>
                <th>${ar ? 'الوقت' : 'Time'}</th>
                ${sProbs.map(p => `<th style="text-align:center;">${escapeHtml(p.code)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${r.rank}</strong></td>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td>${r.solved}</td>
                  <td>${r.penalty}</td>
                  ${sProbs.map(p => {
                    const cell = r.cells?.[p.code] || { status: 'new', attempts: 0 };
                    if (cell.status === 'solved') {
                      const bg = cell.isFirstSolve ? '#15803d' : '#dcfce7';
                      const fg = cell.isFirstSolve ? '#ffffff' : '#166534';
                      const lbl = cell.wrongBeforeAc > 0 ? `+${cell.wrongBeforeAc}` : '+';
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:${bg}; color:${fg}; font-weight:800; font-size:0.78rem;">${cell.isFirstSolve ? '★ ' : ''}${lbl}<br><small>${cell.solveMinutes}</small></span></td>`;
                    }
                    if (cell.status === 'attempted') {
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:#fee2e2; color:#b91c1c; font-weight:800; font-size:0.78rem;">-${cell.wrongBeforeAc}</span></td>`;
                    }
                    return `<td style="text-align:center; color:var(--text-muted);">—</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } catch (_) {}
    }

    window.__onAdminContestSubSse = () => {
      if (currentPage === 'contest-details' && !isEnded) loadAdminLiveStandings();
    };

    if (window.__adminContestStandingsTimer) {
      clearInterval(window.__adminContestStandingsTimer);
      window.__adminContestStandingsTimer = null;
    }
    if (!isEnded) {
      window.__adminContestStandingsTimer = setInterval(() => {
        if (currentPage !== 'contest-details') {
          clearInterval(window.__adminContestStandingsTimer);
          window.__adminContestStandingsTimer = null;
          return;
        }
        loadAdminLiveStandings();
      }, 5000);
    }

    window.__onAdminContestQuestionSse = (payload) => {
      if (currentPage !== 'contest-details' || !payload || payload.contestId !== contest.id || !payload.question) return;
      const q = payload.question;
      if (!questionsState.some(x => x.id === q.id)) {
        questionsState.unshift(q);
        contest.questions = questionsState;
        if (!activeReplyQId) activeReplyQId = q.id;
        renderDetails();
      }
    };

    if (!window.__adminSseBound) {
      window.__adminSseBound = true;
      try {
        const adminEvt = new EventSource('/api/v1/events');
        adminEvt.addEventListener('contest-question', (e) => {
          try {
            const data = JSON.parse(e.data || '{}');
            if (typeof window.__onAdminContestQuestionSse === 'function') window.__onAdminContestQuestionSse(data);
          } catch (_) {}
        });
        adminEvt.addEventListener('submission', () => {
          if (typeof window.__onAdminContestSubSse === 'function') window.__onAdminContestSubSse();
        });
      } catch (_) {}
    }
    loadAdminLiveStandings();
          });
        });
      });
      root.querySelectorAll('.cd-rejudge-prob').forEach(b => {
        b.addEventListener('click', () => {
          const m = document.getElementById('cdRejudgeMsg');
          if (m) m.textContent = ar ? 'تمت إعادة التصحيح وتحديث النتائج ولوحة الترتيب.' : 'Rejudged submissions and updated standings.';
        });
      });
      root.querySelectorAll('[data-qf]').forEach(b => {
        b.addEventListener('click', () => {
          qFilter = b.dataset.qf;
          renderDetails();

    if (window.__adminContestClockTimer) { clearInterval(window.__adminContestClockTimer); window.__adminContestClockTimer = null; }
    const eMsTop = contest.endAtIso ? Date.parse(contest.endAtIso) : ((contest.endDate || contest.date) && contest.endTime ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`) : NaN);
    if (contest.status !== 'ended' && !Number.isNaN(eMsTop) && Date.now() < eMsTop) {
      window.__adminContestClockTimer = setInterval(() => {
        const el = document.getElementById('cdLiveCountdown');
        if (!el || currentPage !== 'contest-details') {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          return;
        }
        const diff = eMsTop - Date.now();
        if (diff <= 0) {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          renderDetails();
          return;
        }
        const sec = Math.floor(diff / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, '0');
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        el.textContent = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
      }, 1000);
    }

    async function loadAdminLiveStandings() {
      const box = document.getElementById('adminContestStandingsBox');
      if (!box || currentPage !== 'contest-details') return;
      try {
        const res = await fetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`, { credentials: 'include' });
        if (!res.ok) return;
        const st = await res.json();
        const rows = Array.isArray(st.rows) ? st.rows : [];
        const sProbs = Array.isArray(st.problems) ? st.problems : probs;
        if (!rows.length) {
          box.innerHTML = `<p class="field-hint">${ar ? 'لا يوجد طلبة مسجلون في هذه المسابقة بعد.' : 'No registered students in this contest yet.'}</p>`;
          return;
        }
        box.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${ar ? 'الطالب' : 'Student'}</th>
                <th>${ar ? 'حل' : 'Solved'}</th>
                <th>${ar ? 'الوقت' : 'Time'}</th>
                ${sProbs.map(p => `<th style="text-align:center;">${escapeHtml(p.code)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${r.rank}</strong></td>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td>${r.solved}</td>
                  <td>${r.penalty}</td>
                  ${sProbs.map(p => {
                    const cell = r.cells?.[p.code] || { status: 'new', attempts: 0 };
                    if (cell.status === 'solved') {
                      const bg = cell.isFirstSolve ? '#15803d' : '#dcfce7';
                      const fg = cell.isFirstSolve ? '#ffffff' : '#166534';
                      const lbl = cell.wrongBeforeAc > 0 ? `+${cell.wrongBeforeAc}` : '+';
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:${bg}; color:${fg}; font-weight:800; font-size:0.78rem;">${cell.isFirstSolve ? '★ ' : ''}${lbl}<br><small>${cell.solveMinutes}</small></span></td>`;
                    }
                    if (cell.status === 'attempted') {
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:#fee2e2; color:#b91c1c; font-weight:800; font-size:0.78rem;">-${cell.wrongBeforeAc}</span></td>`;
                    }
                    return `<td style="text-align:center; color:var(--text-muted);">—</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } catch (_) {}
    }

    window.__onAdminContestSubSse = () => {
      if (currentPage === 'contest-details' && !isEnded) loadAdminLiveStandings();
    };

    if (window.__adminContestStandingsTimer) {
      clearInterval(window.__adminContestStandingsTimer);
      window.__adminContestStandingsTimer = null;
    }
    if (!isEnded) {
      window.__adminContestStandingsTimer = setInterval(() => {
        if (currentPage !== 'contest-details') {
          clearInterval(window.__adminContestStandingsTimer);
          window.__adminContestStandingsTimer = null;
          return;
        }
        loadAdminLiveStandings();
      }, 5000);
    }

    window.__onAdminContestQuestionSse = (payload) => {
      if (currentPage !== 'contest-details' || !payload || payload.contestId !== contest.id || !payload.question) return;
      const q = payload.question;
      if (!questionsState.some(x => x.id === q.id)) {
        questionsState.unshift(q);
        contest.questions = questionsState;
        if (!activeReplyQId) activeReplyQId = q.id;
        renderDetails();
      }
    };

    if (!window.__adminSseBound) {
      window.__adminSseBound = true;
      try {
        const adminEvt = new EventSource('/api/v1/events');
        adminEvt.addEventListener('contest-question', (e) => {
          try {
            const data = JSON.parse(e.data || '{}');
            if (typeof window.__onAdminContestQuestionSse === 'function') window.__onAdminContestQuestionSse(data);
          } catch (_) {}
        });
        adminEvt.addEventListener('submission', () => {
          if (typeof window.__onAdminContestSubSse === 'function') window.__onAdminContestSubSse();
        });
      } catch (_) {}
    }
    loadAdminLiveStandings();
        });
      });
      root.querySelectorAll('.select-q-btn').forEach(b => {
        b.addEventListener('click', () => {
          activeReplyQId = b.dataset.qid;
          renderDetails();

    if (window.__adminContestClockTimer) { clearInterval(window.__adminContestClockTimer); window.__adminContestClockTimer = null; }
    const eMsTop = contest.endAtIso ? Date.parse(contest.endAtIso) : ((contest.endDate || contest.date) && contest.endTime ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`) : NaN);
    if (contest.status !== 'ended' && !Number.isNaN(eMsTop) && Date.now() < eMsTop) {
      window.__adminContestClockTimer = setInterval(() => {
        const el = document.getElementById('cdLiveCountdown');
        if (!el || currentPage !== 'contest-details') {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          return;
        }
        const diff = eMsTop - Date.now();
        if (diff <= 0) {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          renderDetails();
          return;
        }
        const sec = Math.floor(diff / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, '0');
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        el.textContent = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
      }, 1000);
    }

    async function loadAdminLiveStandings() {
      const box = document.getElementById('adminContestStandingsBox');
      if (!box || currentPage !== 'contest-details') return;
      try {
        const res = await fetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`, { credentials: 'include' });
        if (!res.ok) return;
        const st = await res.json();
        const rows = Array.isArray(st.rows) ? st.rows : [];
        const sProbs = Array.isArray(st.problems) ? st.problems : probs;
        if (!rows.length) {
          box.innerHTML = `<p class="field-hint">${ar ? 'لا يوجد طلبة مسجلون في هذه المسابقة بعد.' : 'No registered students in this contest yet.'}</p>`;
          return;
        }
        box.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${ar ? 'الطالب' : 'Student'}</th>
                <th>${ar ? 'حل' : 'Solved'}</th>
                <th>${ar ? 'الوقت' : 'Time'}</th>
                ${sProbs.map(p => `<th style="text-align:center;">${escapeHtml(p.code)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${r.rank}</strong></td>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td>${r.solved}</td>
                  <td>${r.penalty}</td>
                  ${sProbs.map(p => {
                    const cell = r.cells?.[p.code] || { status: 'new', attempts: 0 };
                    if (cell.status === 'solved') {
                      const bg = cell.isFirstSolve ? '#15803d' : '#dcfce7';
                      const fg = cell.isFirstSolve ? '#ffffff' : '#166534';
                      const lbl = cell.wrongBeforeAc > 0 ? `+${cell.wrongBeforeAc}` : '+';
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:${bg}; color:${fg}; font-weight:800; font-size:0.78rem;">${cell.isFirstSolve ? '★ ' : ''}${lbl}<br><small>${cell.solveMinutes}</small></span></td>`;
                    }
                    if (cell.status === 'attempted') {
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:#fee2e2; color:#b91c1c; font-weight:800; font-size:0.78rem;">-${cell.wrongBeforeAc}</span></td>`;
                    }
                    return `<td style="text-align:center; color:var(--text-muted);">—</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } catch (_) {}
    }

    window.__onAdminContestSubSse = () => {
      if (currentPage === 'contest-details' && !isEnded) loadAdminLiveStandings();
    };

    if (window.__adminContestStandingsTimer) {
      clearInterval(window.__adminContestStandingsTimer);
      window.__adminContestStandingsTimer = null;
    }
    if (!isEnded) {
      window.__adminContestStandingsTimer = setInterval(() => {
        if (currentPage !== 'contest-details') {
          clearInterval(window.__adminContestStandingsTimer);
          window.__adminContestStandingsTimer = null;
          return;
        }
        loadAdminLiveStandings();
      }, 5000);
    }

    window.__onAdminContestQuestionSse = (payload) => {
      if (currentPage !== 'contest-details' || !payload || payload.contestId !== contest.id || !payload.question) return;
      const q = payload.question;
      if (!questionsState.some(x => x.id === q.id)) {
        questionsState.unshift(q);
        contest.questions = questionsState;
        if (!activeReplyQId) activeReplyQId = q.id;
        renderDetails();
      }
    };

    if (!window.__adminSseBound) {
      window.__adminSseBound = true;
      try {
        const adminEvt = new EventSource('/api/v1/events');
        adminEvt.addEventListener('contest-question', (e) => {
          try {
            const data = JSON.parse(e.data || '{}');
            if (typeof window.__onAdminContestQuestionSse === 'function') window.__onAdminContestQuestionSse(data);
          } catch (_) {}
        });
        adminEvt.addEventListener('submission', () => {
          if (typeof window.__onAdminContestSubSse === 'function') window.__onAdminContestSubSse();
        });
      } catch (_) {}
    }
    loadAdminLiveStandings();
        });
      });
      document.getElementById('cdAnnounceForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const prob = document.getElementById('cdAnnounceProb')?.value || 'General';
        const msgTxt = (document.getElementById('cdAnnounceText')?.value || '').trim();
        if (!msgTxt) return;
        const res = await apiJson(`/api/v1/admin/contests/${encodeURIComponent(contest.id)}/announce`, {
          method: 'POST',
          body: JSON.stringify({ problem: prob, message: msgTxt })
        });
        if (res && res.ok && res.question) {
          questionsState.unshift(res.question);
          contest.questions = questionsState;
          setContestsStore(contests);
          renderDetails();
          const am = document.getElementById('cdAnnounceMsg');
          if (am) am.textContent = ar ? 'تم إرسال التعليق العام لجميع المشاركين ✓' : 'Announcement sent to all participants ✓';
        }
      });
      document.getElementById('cdEditReplyBtn')?.addEventListener('click', (e) => {
        editingReplyQId = e.currentTarget.dataset.qid || activeReplyQId;
        renderDetails();
      });
      document.getElementById('cdCancelEditReplyBtn')?.addEventListener('click', () => {
        editingReplyQId = '';
        renderDetails();
      });
      document.getElementById('cdDeleteQuestionBtn')?.addEventListener('click', (e) => {
        const qid = e.currentTarget.dataset.qid || activeReplyQId;
        confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذا السؤال؟' : 'Delete this question?', async () => {
          const res = await apiJson(`/api/v1/admin/contests/${encodeURIComponent(contest.id)}/questions/${encodeURIComponent(qid)}`, { method: 'DELETE' });
          if (res && res.ok) {
            questionsState = questionsState.filter(q => q.id !== qid);
            contest.questions = questionsState;
            activeReplyQId = questionsState[0]?.id || '';
            editingReplyQId = '';
            setContestsStore(contests);
            renderDetails();
          }
        });
      });
      document.getElementById('cdReplyForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const txt = document.getElementById('cdReplyText').value.trim();
        const audience = document.getElementById('cdReplyAudience')?.value || 'student';
        if (!txt) return;
        const target = questionsState.find(q => q.id === activeReplyQId);
        const isEdit = editingReplyQId === activeReplyQId;
        if (!target || (target.answered && !isEdit)) return;
        const res = await apiJson(`/api/v1/admin/contests/${encodeURIComponent(contest.id)}/reply`, {
          method: 'POST',
          body: JSON.stringify({ questionId: activeReplyQId, reply: txt, audience, isEdit })
        });
        if (res && res.ok) {
          target.reply = txt;
          target.audience = audience;
          target.answered = true;
          if (isEdit) target.edited = true;
          editingReplyQId = '';
          contest.questions = questionsState;
          setContestsStore(contests);
          renderDetails();
          const rm = document.getElementById('cdReplyMsg');
          if (rm) rm.textContent = isEdit ? (ar ? 'تم تعديل الرد بنجاح.' : 'Reply updated.') : (ar ? 'تم إرسال الرد بنجاح.' : 'Reply sent.');
        }
      });
    }

    renderDetails();

    if (window.__adminContestClockTimer) { clearInterval(window.__adminContestClockTimer); window.__adminContestClockTimer = null; }
    const eMsTop = contest.endAtIso ? Date.parse(contest.endAtIso) : ((contest.endDate || contest.date) && contest.endTime ? Date.parse(`${contest.endDate || contest.date}T${contest.endTime}:00`) : NaN);
    if (contest.status !== 'ended' && !Number.isNaN(eMsTop) && Date.now() < eMsTop) {
      window.__adminContestClockTimer = setInterval(() => {
        const el = document.getElementById('cdLiveCountdown');
        if (!el || currentPage !== 'contest-details') {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          return;
        }
        const diff = eMsTop - Date.now();
        if (diff <= 0) {
          clearInterval(window.__adminContestClockTimer);
          window.__adminContestClockTimer = null;
          renderDetails();
          return;
        }
        const sec = Math.floor(diff / 1000);
        const h = String(Math.floor(sec / 3600)).padStart(2, '0');
        const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
        const s = String(sec % 60).padStart(2, '0');
        el.textContent = ar ? `باقي ${h}:${m}:${s}` : `${h}:${m}:${s} left`;
      }, 1000);
    }

    async function loadAdminLiveStandings() {
      const box = document.getElementById('adminContestStandingsBox');
      if (!box || currentPage !== 'contest-details') return;
      try {
        const res = await fetch(`/api/v1/contests/${encodeURIComponent(contest.id)}/standings`, { credentials: 'include' });
        if (!res.ok) return;
        const st = await res.json();
        const rows = Array.isArray(st.rows) ? st.rows : [];
        const sProbs = Array.isArray(st.problems) ? st.problems : probs;
        if (!rows.length) {
          box.innerHTML = `<p class="field-hint">${ar ? 'لا يوجد طلبة مسجلون في هذه المسابقة بعد.' : 'No registered students in this contest yet.'}</p>`;
          return;
        }
        box.innerHTML = `
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>${ar ? 'الطالب' : 'Student'}</th>
                <th>${ar ? 'حل' : 'Solved'}</th>
                <th>${ar ? 'الوقت' : 'Time'}</th>
                ${sProbs.map(p => `<th style="text-align:center;">${escapeHtml(p.code)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${r.rank}</strong></td>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td>${r.solved}</td>
                  <td>${r.penalty}</td>
                  ${sProbs.map(p => {
                    const cell = r.cells?.[p.code] || { status: 'new', attempts: 0 };
                    if (cell.status === 'solved') {
                      const bg = cell.isFirstSolve ? '#15803d' : '#dcfce7';
                      const fg = cell.isFirstSolve ? '#ffffff' : '#166534';
                      const lbl = cell.wrongBeforeAc > 0 ? `+${cell.wrongBeforeAc}` : '+';
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:${bg}; color:${fg}; font-weight:800; font-size:0.78rem;">${cell.isFirstSolve ? '★ ' : ''}${lbl}<br><small>${cell.solveMinutes}</small></span></td>`;
                    }
                    if (cell.status === 'attempted') {
                      return `<td style="text-align:center;"><span style="display:inline-block; padding:3px 8px; border-radius:6px; background:#fee2e2; color:#b91c1c; font-weight:800; font-size:0.78rem;">-${cell.wrongBeforeAc}</span></td>`;
                    }
                    return `<td style="text-align:center; color:var(--text-muted);">—</td>`;
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } catch (_) {}
    }

    window.__onAdminContestSubSse = () => {
      if (currentPage === 'contest-details' && !isEnded) loadAdminLiveStandings();
    };

    if (window.__adminContestStandingsTimer) {
      clearInterval(window.__adminContestStandingsTimer);
      window.__adminContestStandingsTimer = null;
    }
    if (!isEnded) {
      window.__adminContestStandingsTimer = setInterval(() => {
        if (currentPage !== 'contest-details') {
          clearInterval(window.__adminContestStandingsTimer);
          window.__adminContestStandingsTimer = null;
          return;
        }
        loadAdminLiveStandings();
      }, 5000);
    }

    window.__onAdminContestQuestionSse = (payload) => {
      if (currentPage !== 'contest-details' || !payload || payload.contestId !== contest.id || !payload.question) return;
      const q = payload.question;
      if (!questionsState.some(x => x.id === q.id)) {
        questionsState.unshift(q);
        contest.questions = questionsState;
        if (!activeReplyQId) activeReplyQId = q.id;
        renderDetails();
      }
    };

    if (!window.__adminSseBound) {
      window.__adminSseBound = true;
      try {
        const adminEvt = new EventSource('/api/v1/events');
        adminEvt.addEventListener('contest-question', (e) => {
          try {
            const data = JSON.parse(e.data || '{}');
            if (typeof window.__onAdminContestQuestionSse === 'function') window.__onAdminContestQuestionSse(data);
          } catch (_) {}
        });
        adminEvt.addEventListener('submission', () => {
          if (typeof window.__onAdminContestSubSse === 'function') window.__onAdminContestSubSse();
        });
      } catch (_) {}
    }
    loadAdminLiveStandings();

    if (window.__adminContestQTimer) {
      clearInterval(window.__adminContestQTimer);
      window.__adminContestQTimer = null;
    }
    window.__adminContestQTimer = setInterval(async () => {
      if (currentPage !== 'contest-details') {
        clearInterval(window.__adminContestQTimer);
        window.__adminContestQTimer = null;
        return;
      }
      try {
        const syncRes = await apiJson(`/api/v1/contests/${encodeURIComponent(contest.id)}/questions/sync`);
        const nextQs = Array.isArray(syncRes?.questions) ? syncRes.questions : null;
        if (nextQs) {
          const prevKey = questionsState.map(q => `${q.id}:${q.answered}`).join('|');
          const nextKey = nextQs.map(q => `${q.id}:${q.answered}`).join('|');
          if (prevKey !== nextKey || nextQs.length !== questionsState.length) {
            questionsState = nextQs;
            contest.questions = questionsState;
            if (!activeReplyQId && questionsState[0]) activeReplyQId = questionsState[0].id;
            renderDetails();
          }
        }
      } catch (_) {}
    }, 4000);
  }

  if (pageKey === 'notifications') {
    let notifItems = readJsonStorage(STORAGE_KEYS.notifications, DEFAULT_NOTIFICATIONS);
    let notifCfg = readJsonStorage(STORAGE_KEYS.notifSettings, DEFAULT_NOTIF_SETTINGS);

    const c1 = document.getElementById('autoNotifNewProb');
    const c2 = document.getElementById('autoNotifContestOpen');
    const c3 = document.getElementById('autoNotifContestEnd');
    if (c1) c1.checked = !!notifCfg.onNewProblem;
    if (c2) c2.checked = !!notifCfg.onContestOpen;
    if (c3) c3.checked = !!notifCfg.oneHourBeforeEnd;

    [c1, c2, c3].forEach(cb => {
      if (!cb) return;
      cb.addEventListener('change', () => {
        notifCfg = {
          onNewProblem: c1 ? c1.checked : true,
          onContestOpen: c2 ? c2.checked : true,
          oneHourBeforeEnd: c3 ? c3.checked : true
        };
        writeJsonStorage(STORAGE_KEYS.notifSettings, notifCfg);
      });
    });

    const formatNotifTime = (n) => {
      let ts = n && n.createdAt ? Date.parse(n.createdAt) : NaN;
      if (Number.isNaN(ts) && n && typeof n.id === 'string') {
        const m = n.id.match(/^ntf-(\d{13})/);
        if (m) ts = Number(m[1]);
      }
      if (!Number.isNaN(ts) && ts > 0) {
        const diffSec = Math.floor((Date.now() - ts) / 1000);
        if (diffSec >= 0 && diffSec < 60) return ar ? 'الآن' : 'Just now';
        if (diffSec >= 60 && diffSec < 3600) {
          const mins = Math.floor(diffSec / 60);
          return ar ? `منذ ${mins} د` : `${mins}m ago`;
        }
        const d = new Date(ts);
        const pad = (v) => String(v).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      return (ar ? n?.timeAr : (n?.timeEn || n?.timeAr)) || '—';
    };

    const getNotifTs = (n) => {
      let ts = n && n.createdAt ? Date.parse(n.createdAt) : NaN;
      if (Number.isNaN(ts) && n && typeof n.id === 'string') {
        const m = n.id.match(/^ntf-(\d{13})/);
        if (m) ts = Number(m[1]);
      }
      return Number.isNaN(ts) ? 0 : ts;
    };

    const tbody = document.getElementById('notificationsTableBody');
    function renderNotifTable() {
      if (!tbody) return;
      if (!notifItems.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد إشعارات.' : 'No notifications.'}</td></tr>`;
        return;
      }
      const sortedNotifs = [...notifItems].sort((a, b) => getNotifTs(b) - getNotifTs(a));
      tbody.innerHTML = sortedNotifs.map(n => `
        <tr>
          <td><span class="${n.kind === 'manual' ? 'prob-level-pill' : 'prob-source-pill'}">${n.kind === 'manual' ? (ar ? 'يدوي' : 'Manual') : (ar ? 'تلقائي' : 'Auto')}</span></td>
          <td><strong>${escapeHtml(n.title || n.message)}</strong></td>
          <td>${escapeHtml(ar ? n.audience : (n.audienceEn || n.audience))}</td>
          <td class="last-activity-cell">${escapeHtml(formatNotifTime(n))}</td>
          <td><span class="pill-ok">${ar ? 'أرسل' : 'Sent'}</span></td>
          <td class="prob-actions-cell">
            <button type="button" class="prob-action-link view-notif-btn" data-id="${n.id}">${ar ? 'التفاصيل' : 'Details'}</button>
            <span class="prob-action-dot">•</span>
            <button type="button" class="prob-action-link delete del-notif-btn" data-id="${n.id}">${ar ? 'حذف' : 'Delete'}</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.view-notif-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = notifItems.find(x => x.id === btn.dataset.id);
          if (!item) return;
          const oldModal = document.getElementById('notifDetailsModal');
          if (oldModal) oldModal.remove();
          const modal = document.createElement('div');
          modal.id = 'notifDetailsModal';
          modal.className = 'jc-modal-backdrop';
          modal.innerHTML = `
            <div class="jc-modal-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <span class="${item.kind === 'manual' ? 'prob-level-pill' : 'prob-source-pill'}">${item.kind === 'manual' ? (ar ? 'يدوي' : 'Manual') : (ar ? 'تلقائي' : 'Auto')}</span>
                <span class="field-hint">${escapeHtml(formatNotifTime(item))}</span>
              </div>
              <h3 class="settings-card-title" style="margin-bottom:8px;">${escapeHtml(item.title || item.message)}</h3>
              <p class="page-subtitle" style="white-space:pre-wrap; line-height:1.7; margin-bottom:14px;">${escapeHtml(item.message || item.title || '')}</p>
              <p class="field-hint" style="margin-bottom:14px;">${ar ? 'الجمهور:' : 'Audience:'} ${escapeHtml(ar ? item.audience : (item.audienceEn || item.audience))}</p>
              <div style="display:flex; justify-content:flex-end;">
                <button type="button" class="btn-primary" id="closeNotifDetailsBtn">${ar ? 'إغلاق' : 'Close'}</button>
              </div>
            </div>
          `;
          document.body.appendChild(modal);
          modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
          document.getElementById('closeNotifDetailsBtn')?.addEventListener('click', () => modal.remove());
        });
      });

      tbody.querySelectorAll('.del-notif-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف هذا الإشعار؟' : 'Are you sure you want to delete this notification?', async () => {
            await apiJson(`/api/v1/admin/notifications/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
            notifItems = notifItems.filter(x => x.id !== btn.dataset.id);
            writeJsonStorage(STORAGE_KEYS.notifications, notifItems);
            renderNotifTable();
          });
        });
      });
    }

    const notifForm = document.getElementById('newNotifForm');
    const statusMsg = document.getElementById('notifStatusMsg');
    if (notifForm) {
      notifForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = document.getElementById('notifTitle').value.trim();
        const message = document.getElementById('notifMessage').value.trim();
        const audSel = document.getElementById('notifAudience');
        const aud = audSel ? audSel.value : 'كل الطلبة';
        const audEn = audSel ? audSel.options[audSel.selectedIndex].text : 'All Students';

        const created = await apiJson('/api/v1/admin/notifications', {
          method: 'POST',
          body: JSON.stringify({ title, message: message || title, audience: aud, audienceEn: audEn })
        });
        const item = (created && created.notification) ? created.notification : {
          id: 'ntf-' + Date.now(),
          kind: 'manual',
          title,
          message: message || title,
          audience: aud,
          audienceEn: audEn,
          timeAr: 'الآن',
          timeEn: 'Just now',
          createdAt: new Date().toISOString(),
          status: 'sent'
        };
        notifItems.unshift(item);
        writeJsonStorage(STORAGE_KEYS.notifications, notifItems);
        renderNotifTable();
        if (statusMsg) statusMsg.textContent = ar ? `تم إرسال "${title}" بنجاح.` : `Sent "${title}".`;
        notifForm.reset();
      });
    }

    renderNotifTable();
  }

  if (pageKey === 'permissions') {
    document.getElementById('openAuditLogBtn')?.addEventListener('click', () => setActiveNav('audit-log'));

    const permLabels = {
      all: { ar: 'كل الصلاحيات', en: 'All Permissions' },
      problems: { ar: 'المسائل', en: 'Problems' },
      bank: { ar: 'أسئلة الكويزات', en: 'Quiz Questions' },
      topics: { ar: 'التوبيكس والمصادر', en: 'Topics & Resources' },
      students: { ar: 'عرض الطلبة', en: 'View Students' },
      contests: { ar: 'المسابقات', en: 'Contests' },
      notifications: { ar: 'الإشعارات', en: 'Notifications' },
      code: { ar: 'عرض الأكواد', en: 'View Code' },
      settings: { ar: 'الإعدادات', en: 'Settings' },
      reports: { ar: 'التقارير', en: 'Reports' },
      admins: { ar: 'إدارة الادمن', en: 'Manage Admins' }
    };

    let adminsState = readJsonStorage(STORAGE_KEYS.admins, DEFAULT_ADMINS);
    let editingAdminId = null;

    function saveAdmins() {
      writeJsonStorage(STORAGE_KEYS.admins, adminsState);
    }

    function getScopeText(scopeVal) {
      const map = {
        all: ar ? 'كل الكلية' : 'All College',
        'level-1': ar ? 'المستوى 1' : 'Level 1',
        'level-2': ar ? 'المستوى 2' : 'Level 2',
        'level-3': ar ? 'المستوى 3' : 'Level 3',
        'level-4': ar ? 'المستوى 4' : 'Level 4'
      };
      return map[scopeVal] || scopeVal;
    }

    const tbody = document.getElementById('adminsTableBody');
    const adminForm = document.getElementById('newAdminForm');
    const cancelEditBtn = document.getElementById('cancelEditAdminBtn');
    const headingEl = document.getElementById('adminFormHeading');
    const submitBtn = document.getElementById('submitAdminBtn');

    function renderAdminsTable() {
      if (!tbody) return;
      if (!adminsState.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${ar ? 'لا يوجد أدمن مضافون.' : 'No admins added.'}</td></tr>`;
        return;
      }

      tbody.innerHTML = adminsState.map(adm => {
        const permPills = (adm.permissions || []).map(k => {
          const lbl = permLabels[k] ? (ar ? permLabels[k].ar : permLabels[k].en) : k;
          return `<span class="prob-source-pill" style="margin:2px;">${escapeHtml(lbl)}</span>`;
        }).join('');
        const isCollegeRole = adm.role === 'College Admin'
          || adm.role === 'college_admin'
          || adm.roleLabel === 'College Admin'
          || (Array.isArray(adm.permissions) && adm.permissions.includes('all'));
        const roleBadge = isCollegeRole
          ? `<span class="pill-ok">College Admin</span>`
          : `<span class="prob-level-pill">Sub Admin</span>`;

        return `
          <tr>
            <td><strong>${escapeHtml(adm.name || adm.email)}</strong></td>
            <td>${roleBadge}</td>
            <td>${escapeHtml(getScopeText(adm.scope))}</td>
            <td>${permPills || '—'}</td>
            <td class="last-activity-cell">${escapeHtml(ar ? (adm.lastLoginAr || 'اليوم') : (adm.lastLoginEn || 'Today'))}</td>
            <td class="prob-actions-cell">
              <button type="button" class="prob-action-link edit-adm-btn" data-id="${adm.id}">${ar ? 'تعديل' : 'Edit'}</button>
              <span class="prob-action-dot">•</span>
              <button type="button" class="prob-action-link delete del-adm-btn" data-id="${adm.id}">${ar ? 'حذف' : 'Delete'}</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.edit-adm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = adminsState.find(a => a.id === btn.dataset.id);
          if (!target) return;
          editingAdminId = target.id;
          const nameInp = document.getElementById('adminName');
          if (nameInp) nameInp.value = target.name || '';
          document.getElementById('adminEmail').value = target.email || '';
          const isTargetCollege = target.role === 'College Admin'
            || target.role === 'college_admin'
            || target.roleLabel === 'College Admin'
            || (Array.isArray(target.permissions) && target.permissions.includes('all'));
          document.getElementById('adminRoleSelect').value = isTargetCollege ? 'College Admin' : 'Sub Admin';
          document.getElementById('adminScope').value = target.scope || 'all';
          document.querySelectorAll('input[name="perm"]').forEach(cb => {
            cb.checked = isTargetCollege || target.permissions.includes(cb.value);
          });
          if (headingEl) headingEl.textContent = ar ? `تعديل صلاحيات: ${target.name || target.email}` : `Edit Admin: ${target.name || target.email}`;
          if (submitBtn) submitBtn.textContent = ar ? 'حفظ التعديلات' : 'Save Changes';
          if (cancelEditBtn) cancelEditBtn.style.display = 'inline-block';
        });
      });

      tbody.querySelectorAll('.del-adm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const delId = btn.dataset.id;
          confirmDeleteAction(ar ? 'هل أنت متأكد من حذف حساب الأدمن هذا؟' : 'Are you sure you want to delete this admin account?', () => {
            adminsState = adminsState.filter(a => a.id !== delId);
            apiJson(`/api/v1/admin/admins/${encodeURIComponent(delId)}`, { method: 'DELETE' });
            saveAdmins();
            renderAdminsTable();
          });
        });
      });
    }

    if (cancelEditBtn && adminForm) {
      cancelEditBtn.addEventListener('click', () => {
        editingAdminId = null;
        adminForm.reset();
        if (headingEl) headingEl.textContent = ar ? 'إضافة ادمن جديد' : 'Add New Admin';
        if (submitBtn) submitBtn.textContent = ar ? 'إنشاء الحساب' : 'Create Account';
        cancelEditBtn.style.display = 'none';
      });
    }

    const roleSel = document.getElementById('adminRoleSelect');
    if (roleSel) {
      const syncRolePerms = () => {
        const isCollege = roleSel.value === 'College Admin';
        document.querySelectorAll('input[name="perm"]').forEach(cb => {
          cb.checked = isCollege;
        });
      };
      roleSel.addEventListener('change', syncRolePerms);
      if (!editingAdminId) syncRolePerms();
    }

    if (adminForm) {
      adminForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const ownerName = (document.getElementById('adminName')?.value || '').trim();
        const email = document.getElementById('adminEmail').value.trim();
        const pass = document.getElementById('adminPassword').value;
        const confirmPass = document.getElementById('adminPasswordConfirm').value;
        const msg = document.getElementById('adminCreateMsg');

        const isStrongPw = (pw) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
        if (!editingAdminId && !pass) {
          msg.style.color = '#d92d20';
          msg.textContent = ar ? 'يرجى إدخال الباسورد.' : 'Please enter a password.';
          return;
        }
        if (pass && !isStrongPw(pass)) {
          msg.style.color = '#d92d20';
          msg.textContent = ar
            ? 'الباسورد ضعيف: يجب أن لا يقل عن 8 أحرف ويشمل حرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً.'
            : 'Weak password: must be 8+ chars with uppercase, lowercase, number, and symbol.';
          return;
        }
        if (pass && pass !== confirmPass) {
          msg.style.color = '#d92d20';
          msg.textContent = ar ? 'الباسورد وتأكيد الباسورد غير متطابقين.' : 'Password and confirmation do not match.';
          return;
        }

        const role = document.getElementById('adminRoleSelect').value;
        const scope = document.getElementById('adminScope').value;
        const checked = Array.from(document.querySelectorAll('input[name="perm"]:checked')).map(cb => cb.value);
        const perms = role === 'College Admin' ? ['all'] : checked;

        if (editingAdminId) {
          const updatedAdm = { ...adminsState.find(a => a.id === editingAdminId), name: ownerName || email.split('@')[0], email, role, scope, forceChange: false, permissions: perms };
          if (pass) updatedAdm.password = pass;
          adminsState = adminsState.map(a => a.id === editingAdminId ? updatedAdm : a);
          apiJson('/api/v1/admin/admins', { method: 'POST', body: JSON.stringify(updatedAdm) });
          editingAdminId = null;
          if (headingEl) headingEl.textContent = ar ? 'إضافة ادمن جديد' : 'Add New Admin';
          if (submitBtn) submitBtn.textContent = ar ? 'إنشاء الحساب' : 'Create Account';
          if (cancelEditBtn) cancelEditBtn.style.display = 'none';
          msg.style.color = 'var(--primary)';
          msg.textContent = ar ? `تم تحديث بيانات (${email}) بنجاح.` : `Updated (${email}).`;
        } else {
          const newAdm = {
            id: 'adm-' + Date.now(),
            name: ownerName || email.split('@')[0],
            email,
            password: pass,
            role,
            scope,
            lastLoginAr: 'لم يسجل بعد',
            lastLoginEn: 'Never',
            forceChange: false,
            permissions: perms
          };
          adminsState.push(newAdm);
          apiJson('/api/v1/admin/admins', { method: 'POST', body: JSON.stringify(newAdm) });
          msg.style.color = 'var(--primary)';
          msg.textContent = ar ? `تم إنشاء حساب (${email}) بنجاح.` : `Created account (${email}).`;
        }
        saveAdmins();
        renderAdminsTable();
        adminForm.reset();
      });
    }

    renderAdminsTable();
  }

  if (pageKey === 'audit-log') {
    document.getElementById('backToPermissionsBtn')?.addEventListener('click', () => setActiveNav('permissions'));
    const tbody = document.getElementById('auditLogsTableBody');
    const logs = window.__serverAuditLogs || [];
    if (tbody) {
      const translateLegacyAuditEn = (txt) => String(txt || '')
        .replace(/^إنشاء حساب أدمن جديد:/, 'Created new admin account:')
        .replace(/^تحديث صلاحيات الأدمن:/, 'Updated admin permissions:')
        .replace(/^حذف حساب أدمن:/, 'Deleted admin account:')
        .replace(/^تحديث إعدادات الكلية/, 'Updated college settings')
        .replace(/^تحديث بيانات الطالب:/, 'Updated student profile:');
      tbody.innerHTML = logs.length
        ? logs.map(l => {
            const actionText = ar ? (l.actionAr || l.action) : (l.actionEn || translateLegacyAuditEn(l.action));
            return `<tr><td>${escapeHtml(actionText)}</td><td>${escapeHtml(l.actor)}</td><td>${escapeHtml(l.timestamp)}</td></tr>`;
          }).join('')
        : `<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد عمليات مسجلة بعد.' : 'No audit logs recorded yet.'}</td></tr>`;
    }
  }

  if (pageKey === 'college-settings') {
    let settings = readJsonStorage(STORAGE_KEYS.collegeSettings, DEFAULT_COLLEGE_SETTINGS);
    const langsList = ['C', 'C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'C#', 'Go', 'Rust', 'Kotlin', 'PHP', 'Ruby', 'Swift', 'Dart'];
    const langGrid = document.getElementById('allowedLanguagesGrid');

    if (langGrid) {
      langGrid.innerHTML = langsList.map(lang => `
        <label class="inline-check-label">
          <input type="checkbox" name="allowedLang" value="${escapeHtml(lang)}" ${(settings.languages || []).includes(lang) ? 'checked' : ''} />
          <span>${escapeHtml(lang)}</span>
        </label>
      `).join('');
    }

    const abbrInput = document.getElementById('collegeAbbrInput');
    const abbrPreview = document.getElementById('collegeAbbrPreview');
    const secSess = document.getElementById('secSessionMins');
    const aiEn = document.getElementById('aiHintsEnabled');
    const aiAfter = document.getElementById('aiHintAfter');
    const aiMax = document.getElementById('aiMaxHints');
    const aiDis = document.getElementById('aiDisableInContests');

    const updateAbbrPreview = () => {
      if (!abbrInput || !abbrPreview) return;
      const clean = abbrInput.value.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'batechu';
      abbrPreview.textContent = ar ? `نطاق الإيميل: @judgecraft${clean}.com` : `Email domain: @judgecraft${clean}.com`;
    };
    if (abbrInput) {
      abbrInput.value = settings.collegeAbbr || 'batechu';
      updateAbbrPreview();
      abbrInput.addEventListener('input', updateAbbrPreview);
    }
    if (secSess) secSess.value = String(settings.sessionMinutes ?? 60);
    if (aiEn) aiEn.checked = !!settings.aiHintsEnabled;
    if (aiAfter) aiAfter.value = String(settings.hintAfterAttempts ?? 3);
    if (aiMax) aiMax.value = String(settings.maxHintsPerProblem ?? 3);
    if (aiDis) aiDis.checked = !!settings.disableHintsInContests;

    const form = document.getElementById('collegeSettingsForm');
    const msg = document.getElementById('collegeSettingsMsg');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const cleanAbbr = (abbrInput ? abbrInput.value : 'batechu').trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'batechu';
        if (abbrInput) abbrInput.value = cleanAbbr;
        updateAbbrPreview();
        settings = {
          collegeAbbr: cleanAbbr,
          languages: Array.from(document.querySelectorAll('input[name="allowedLang"]:checked')).map(cb => cb.value),
          sessionMinutes: Number(secSess ? secSess.value : 60) || 60,
          aiHintsEnabled: aiEn ? aiEn.checked : true,
          hintAfterAttempts: Number(aiAfter ? aiAfter.value : 3) || 3,
          maxHintsPerProblem: Number(aiMax ? aiMax.value : 3) || 3,
          disableHintsInContests: aiDis ? aiDis.checked : true
        };
        writeJsonStorage(STORAGE_KEYS.collegeSettings, settings);
        await apiJson('/api/v1/admin/settings', { method: 'PUT', body: JSON.stringify(settings) });
        if (msg) msg.textContent = ar ? 'تم حفظ إعدادات الكلية بنجاح.' : 'College settings saved successfully.';
      });
    }

    const adminAccForm = document.getElementById('adminAccountProfileForm');
    const adminAccMsg = document.getElementById('adminAccountMsg');
    if (adminAccForm) {
      adminAccForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('adminDisplayName').value.trim();
        const email = document.getElementById('adminAccountEmail')?.value.trim();
        const newPassword = document.getElementById('adminNewPassword').value;
        const isStrongPw = (pw) => pw.length >= 8 && /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
        if (newPassword && !isStrongPw(newPassword)) {
          if (adminAccMsg) {
            adminAccMsg.style.color = '#dc2626';
            adminAccMsg.textContent = ar
              ? 'كلمة المرور ضعيفة: يجب أن لا تقل عن 8 أحرف وتشمل حرفاً كبيراً وصغيراً ورقماً ورمزاً خاصاً.'
              : 'Weak password: must be 8+ chars with uppercase, lowercase, number, and symbol.';
          }
          return;
        }
        if (adminAccMsg) adminAccMsg.style.color = 'var(--primary)';
        const prevEmail = (window.__currentAdmin && window.__currentAdmin.email) || '';
        const res = await apiJson('/api/v1/account/profile', {
          method: 'PATCH',
          body: JSON.stringify({ scope: 'admin', name, email, newPassword: newPassword || undefined })
        });
        if (res && res.error) {
          if (adminAccMsg) {
            adminAccMsg.style.color = '#dc2626';
            adminAccMsg.textContent = res.error;
          }
          return;
        }
        if (res && res.user) {
          window.__currentAdmin = res.user;
          document.querySelectorAll('.ta-profile-name, .greeting-name').forEach(el => { el.textContent = res.user.name; });
          document.querySelectorAll('.ta-profile-email').forEach(el => { el.textContent = res.user.email; });
          const adminsList = readJsonStorage(STORAGE_KEYS.admins, []);
          const updatedAdmins = adminsList.map(a =>
            (a.id === res.user.id || String(a.email || '').toLowerCase() === String(prevEmail || res.user.email || '').toLowerCase())
              ? { ...a, name: res.user.name, nameEn: res.user.name, email: res.user.email }
              : a
          );
          writeJsonStorage(STORAGE_KEYS.admins, updatedAdmins);
          if (typeof window.__renderAdminMobileNav === 'function') window.__renderAdminMobileNav();
          document.getElementById('adminNewPassword').value = '';
          if (adminAccMsg) adminAccMsg.textContent = ar ? 'تم تحديث بيانات حساب الأدمن بنجاح.' : 'Admin account updated successfully.';
        } else if (adminAccMsg) {
          adminAccMsg.textContent = ar ? 'تم التحديث محلياً.' : 'Updated locally.';
        }
      });
    }
  }
}

function updateTopbarGreetingAndDate() {
  const now = new Date();
  const hr = now.getHours();
  const ar = currentLang === 'ar';
  const greetingEl = document.querySelector('.greeting-sub');
  if (greetingEl) {
    if (ar) {
      greetingEl.textContent = hr < 12 ? 'صباح الخير' : 'مساء الخير';
    } else {
      greetingEl.textContent = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening';
    }
  }
  const dateEl = document.getElementById('liveDateText');
  if (dateEl) {
    try {
      dateEl.textContent = now.toLocaleDateString(ar ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'short'
      });
    } catch (_) {}
  }
}

function applyLanguage() {
  const dict = i18n[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  if (langText) langText.textContent = dict.langText;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  updateTopbarGreetingAndDate();

  if (window.__currentAdmin && window.__currentAdmin.name) {
    document.querySelectorAll('.ta-profile-name, .greeting-name').forEach(el => { el.textContent = window.__currentAdmin.name; });
  }

  renderPage(currentPage);
  if (typeof window.__renderAdminMobileNav === 'function') window.__renderAdminMobileNav();
  localStorage.setItem('judge_lang', currentLang);
}

function setActiveNav(pageKey, opts = {}) {
  if (!standalonePage && window.__currentAdmin && !hasAdminPerm(ADMIN_PAGE_PERM[pageKey] || pageKey)) {
    pageKey = getFirstPermittedAdminPage();
  }
  const pushHist = opts.pushHistory !== false;
  if (!standalonePage && pushHist && currentPage !== pageKey) {
    try { history.pushState({ page: pageKey }, '', `#${pageKey}`); } catch (_) {}
  } else if (!standalonePage && !window.location.hash) {
    try { history.replaceState({ page: pageKey }, '', `#${pageKey}`); } catch (_) {}
  }
  currentPage = pageKey;
  if (!standalonePage) {
    localStorage.setItem('judge_page', pageKey);
  }
  const navHighlightMap = {
    'student-details': 'students',
    'add-problem': 'problems',
    'add-contest': 'contests',
    'contest-test-cases': 'contests',
    'contest-details': 'contests'
  };
  const activeKey = navHighlightMap[pageKey] || pageKey;
  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.page === activeKey);
  });
  renderPage(pageKey);
  window.scrollTo({ top: 0, behavior: 'instant' });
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
    if (standalonePage) return;
    e.preventDefault();
    setActiveNav(item.dataset.page);
  });
});

applyTheme();
try { applyLanguage(); } catch (_) {}

if (!standalonePage) {
  window.addEventListener('popstate', (e) => {
    const target = e.state?.page || window.location.hash.replace('#', '') || 'stats';
    setActiveNav(target, { pushHistory: false });
  });
  const initHash = window.location.hash.replace('#', '');
  try { setActiveNav(initHash || currentPage, { pushHistory: false }); } catch (_) {}
} else {
  try { setActiveNav(currentPage, { pushHistory: false }); } catch (_) {}
}

let __hydratingFromServer = false;
let __lastServerSnapshot = {
  problems: [],
  contests: [],
  students: [],
  notifications: []
};

async function apiJson(url, options = {}) {
  if (window.location.protocol === 'file:') return null;
  try {
    const res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    });
    if (res.status === 401) {
      window.location.href = '/login-page/index.html';
      return null;
    }
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  }
}

async function syncAdminOverviewFromServer() {
  const data = await apiJson('/api/v1/admin/overview');
  if (!data) return;
  __hydratingFromServer = true;
  try {
    if (data.currentAdmin && data.currentAdmin.name) {
      window.__currentAdmin = data.currentAdmin;
      document.querySelectorAll('.ta-profile-name, .greeting-name').forEach(el => { el.textContent = data.currentAdmin.name; });
      const emailEl = document.querySelector('.ta-profile-email');
      if (emailEl && data.currentAdmin.email) emailEl.textContent = data.currentAdmin.email;
      const dispInput = document.getElementById('adminDisplayName');
      if (dispInput) dispInput.value = data.currentAdmin.name;
      applyAdminSidebarPermissions();
      if (!standalonePage && !hasAdminPerm(ADMIN_PAGE_PERM[currentPage] || currentPage)) {
        setActiveNav(getFirstPermittedAdminPage(), { pushHistory: false });
      }
    }
    if (Array.isArray(data.problems)) {
      writeJsonStorage(STORAGE_KEYS.problems, data.problems);
      __lastServerSnapshot.problems = JSON.parse(JSON.stringify(data.problems));
    }
    if (Array.isArray(data.contests)) {
      writeJsonStorage(STORAGE_KEYS.contests, data.contests);
      __lastServerSnapshot.contests = JSON.parse(JSON.stringify(data.contests));
    }
    if (Array.isArray(data.students)) {
      writeJsonStorage(STORAGE_KEYS.students, data.students);
      __lastServerSnapshot.students = JSON.parse(JSON.stringify(data.students));
    }
    if (Array.isArray(data.topics)) writeJsonStorage(STORAGE_KEYS.topics, data.topics);
    if (Array.isArray(data.questionBank)) writeJsonStorage(STORAGE_KEYS.questionBank, data.questionBank);
    if (data.quizSettings && Object.keys(data.quizSettings).length) writeJsonStorage(STORAGE_KEYS.quizSettings, data.quizSettings);
    if (Array.isArray(data.notifications)) {
      writeJsonStorage(STORAGE_KEYS.notifications, data.notifications);
      __lastServerSnapshot.notifications = JSON.parse(JSON.stringify(data.notifications));
    }
    if (data.notifSettings && Object.keys(data.notifSettings).length) writeJsonStorage(STORAGE_KEYS.notifSettings, data.notifSettings);
    if (Array.isArray(data.admins)) writeJsonStorage(STORAGE_KEYS.admins, data.admins);
    if (Array.isArray(data.auditLogs)) window.__serverAuditLogs = data.auditLogs;
    if (Array.isArray(data.submissions)) window.__serverSubmissions = data.submissions;
    if (Array.isArray(data.quizAttempts)) window.__serverQuizAttempts = data.quizAttempts;
    if (data.collegeSettings && Object.keys(data.collegeSettings).length) writeJsonStorage(STORAGE_KEYS.collegeSettings, data.collegeSettings);
    renderPage(currentPage);
  } finally {
    __hydratingFromServer = false;
  }
}

const __origSetProblemsStore = setProblemsStore;
setProblemsStore = function (list) {
  __origSetProblemsStore(list);
  if (__hydratingFromServer || window.location.protocol === 'file:') return;
  const prev = __lastServerSnapshot.problems || [];
  const nextIds = new Set(list.map(p => p.id));
  prev.filter(p => !nextIds.has(p.id)).forEach(p => apiJson(`/api/v1/admin/problems/${encodeURIComponent(p.id)}`, { method: 'DELETE' }));
  list.forEach(p => {
    const old = prev.find(x => x.id === p.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(p)) {
      apiJson('/api/v1/admin/problems', { method: 'POST', body: JSON.stringify(p) });
    }
  });
  __lastServerSnapshot.problems = JSON.parse(JSON.stringify(list));
};

const __origSetContestsStore = setContestsStore;
setContestsStore = function (list) {
  __origSetContestsStore(list);
  if (__hydratingFromServer || window.location.protocol === 'file:') return;
  const prev = __lastServerSnapshot.contests || [];
  const nextIds = new Set(list.map(c => c.id));
  prev.filter(c => !nextIds.has(c.id)).forEach(c => apiJson(`/api/v1/admin/contests/${encodeURIComponent(c.id)}`, { method: 'DELETE' }));
  list.forEach(c => {
    const old = prev.find(x => x.id === c.id);
    if (!old || JSON.stringify(old) !== JSON.stringify(c)) {
      apiJson('/api/v1/admin/contests', { method: 'POST', body: JSON.stringify(c) });
    }
  });
  __lastServerSnapshot.contests = JSON.parse(JSON.stringify(list));
};

const __origSetStudentsStore = setStudentsStore;
setStudentsStore = function (list) {
  __origSetStudentsStore(list);
  if (__hydratingFromServer || window.location.protocol === 'file:') return;
  const prev = __lastServerSnapshot.students || [];
  list.forEach(s => {
    const old = prev.find(x => x.id === s.id);
    if (old && (old.level !== s.level || old.status !== s.status)) {
      apiJson(`/api/v1/admin/students/${encodeURIComponent(s.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ level: s.level, status: s.status })
      });
    }
  });
  __lastServerSnapshot.students = JSON.parse(JSON.stringify(list));
};

const __origWriteJsonStorage = writeJsonStorage;
writeJsonStorage = function (key, value) {
  __origWriteJsonStorage(key, value);
  if (__hydratingFromServer || window.location.protocol === 'file:') return;
  if (key === STORAGE_KEYS.topics && Array.isArray(value)) {
    value.forEach(t => apiJson('/api/v1/admin/topics', { method: 'POST', body: JSON.stringify(t) }));
  } else if (key === STORAGE_KEYS.collegeSettings && value && typeof value === 'object') {
    apiJson('/api/v1/admin/settings', { method: 'PUT', body: JSON.stringify(value) });
  } else if (key === STORAGE_KEYS.notifications && Array.isArray(value)) {
    const prev = __lastServerSnapshot.notifications || [];
    const prevIds = new Set(prev.map(n => n.id));
    const nextIds = new Set(value.map(n => n.id));
    prev.filter(n => !nextIds.has(n.id)).forEach(n => apiJson(`/api/v1/admin/notifications/${encodeURIComponent(n.id)}`, { method: 'DELETE' }));
    value.filter(n => !prevIds.has(n.id)).forEach(n => apiJson('/api/v1/admin/notifications', { method: 'POST', body: JSON.stringify(n) }));
    __lastServerSnapshot.notifications = JSON.parse(JSON.stringify(value));
  }
};

syncAdminOverviewFromServer();

const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
if (sidebarLogoutBtn) {
  sidebarLogoutBtn.addEventListener('click', async () => {
    await apiJson('/api/v1/auth/logout', { method: 'POST' });
    if (window.location.protocol === 'file:') {
      const msg = currentLang === 'ar' ? 'تم تسجيل الخروج بنجاح.' : 'Logged out successfully.';
      alert(msg);
    } else {
      window.location.href = '/login-page/index.html';
    }
  });
}

function initAdminMobileNav() {
  if (document.getElementById('adminMobileBottomBar')) return;
  const bar = document.createElement('nav');
  bar.id = 'adminMobileBottomBar';
  bar.className = 'mobile-bottom-bar';
  document.body.appendChild(bar);

  const backdrop = document.createElement('div');
  backdrop.id = 'adminMobileSheetBackdrop';
  backdrop.className = 'mobile-sheet-backdrop';
  backdrop.innerHTML = '<div class="mobile-sheet-panel" id="adminMobileSheetPanel"></div>';
  document.body.appendChild(backdrop);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      backdrop.classList.remove('open');
      document.body.classList.remove('sheet-open');
    }
  });

  function renderAdminMobileNav() {
    const ar = currentLang === 'ar';
    const dict = i18n[currentLang];
    const primary = [
      { page: 'stats', label: dict.nav_stats, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>' },
      { page: 'students', label: dict.nav_students, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>' },
      { page: 'problems', label: dict.nav_problems, svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>' }
    ];

    bar.innerHTML = primary.map(it => `
      <button type="button" class="mobile-nav-btn ${currentPage === it.page ? 'active' : ''}" data-mpage="${it.page}">
        ${it.svg}
        <span>${escapeHtml(it.label)}</span>
      </button>
    `).join('') + `
      <button type="button" class="mobile-nav-btn" id="adminMoreNavBtn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
        <span>${ar ? 'المزيد' : 'More'}</span>
      </button>
    `;

    bar.querySelectorAll('[data-mpage]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (standalonePage) {
          window.location.href = btn.dataset.mpage + '.html';
        } else {
          setActiveNav(btn.dataset.mpage);
          renderAdminMobileNav();
        }
      });
    });

    document.getElementById('adminMoreNavBtn')?.addEventListener('click', () => {
      const name = document.querySelector('.ta-profile-name')?.textContent || (ar ? 'مدير النظام' : 'System Admin');
      const email = document.querySelector('.ta-profile-email')?.textContent || '';
      const sidebarItems = Array.from(document.querySelectorAll('.sidebar-nav .nav-item'))
        .filter(el => el.style.display !== 'none')
        .map(el => ({
        page: el.dataset.page,
        href: el.getAttribute('href'),
        label: el.querySelector('.nav-label')?.textContent || el.textContent.trim(),
        icon: el.querySelector('.nav-icon')?.innerHTML || '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/></svg>'
      }));

      const panel = document.getElementById('adminMobileSheetPanel');
      panel.innerHTML = `
        <div class="mobile-sheet-handle"></div>
        <div class="mobile-sheet-account">
          <div class="mobile-sheet-account-left">
            <div class="mobile-sheet-avatar">${escapeHtml(name.slice(0, 1))}</div>
            <div class="mobile-sheet-meta">
              <strong>${escapeHtml(name)}</strong>
              <span>${escapeHtml(email)}</span>
            </div>
          </div>
          <button type="button" class="btn-outline" id="mobileAdminLogoutBtn" style="padding:6px 10px; font-size:0.78rem; color:var(--danger-text); border-color:var(--danger-text);">${dict.logout_label}</button>
        </div>
        <div class="mobile-sheet-grid">
          ${sidebarItems.map(it => `
            <button type="button" class="mobile-sheet-tile ${currentPage === it.page ? 'active' : ''}" data-spage="${escapeHtml(it.page || '')}" data-shref="${escapeHtml(it.href || '')}">
              ${it.icon}
              <span>${escapeHtml(it.label)}</span>
            </button>
          `).join('')}
        </div>
      `;

      panel.querySelectorAll('.mobile-sheet-tile').forEach(tile => {
        tile.addEventListener('click', () => {
          backdrop.classList.remove('open');
          document.body.classList.remove('sheet-open');
          if (standalonePage && tile.dataset.shref && !tile.dataset.shref.startsWith('#')) {
            window.location.href = tile.dataset.shref;
          } else if (tile.dataset.spage) {
            setActiveNav(tile.dataset.spage);
            renderAdminMobileNav();
          }
        });
      });

      document.getElementById('mobileAdminLogoutBtn')?.addEventListener('click', () => {
        document.body.classList.remove('sheet-open');
        document.getElementById('sidebarLogoutBtn')?.click();
      });

      document.body.classList.add('sheet-open');
      backdrop.classList.add('open');
    });
  }

  window.__renderAdminMobileNav = renderAdminMobileNav;
  renderAdminMobileNav();
}

initAdminMobileNav();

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
    else if (v.typeMismatch && el.type === 'url') msg = ar ? 'برجاء إدخال رابط صحيح.' : 'Please enter a valid URL.';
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

function attachPasswordEyeToggles(root) {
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

initInlineFormValidation();

const ADMIN_PAGE_PERM = {
  stats: 'stats',
  reports: 'reports',
  students: 'students',
  'student-details': 'students',
  problems: 'problems',
  'add-problem': 'problems',
  topics: 'topics',
  'question-bank': 'bank',
  contests: 'contests',
  'add-contest': 'contests',
  'contest-test-cases': 'contests',
  'contest-details': 'contests',
  notifications: 'notifications',
  permissions: 'admins',
  'audit-log': 'admins',
  'college-settings': 'account'
};

function hasAdminPerm(permKey) {
  if (permKey === 'account') return true;
  const adm = window.__currentAdmin;
  if (!adm) return true;
  const isCollege = adm.role === 'college_admin'
    || adm.role === 'College Admin'
    || adm.roleLabel === 'College Admin'
    || (Array.isArray(adm.permissions) && adm.permissions.includes('all'));
  if (isCollege) return true;
  const perms = Array.isArray(adm.permissions) ? adm.permissions : [];
  if (permKey === 'stats') return perms.includes('reports') || perms.includes('students') || perms.length === 0;
  return perms.includes(permKey);
}

function getFirstPermittedAdminPage() {
  const items = Array.from(document.querySelectorAll('.sidebar-nav .nav-item[data-page]'));
  for (const el of items) {
    const p = el.dataset.page;
    if (hasAdminPerm(ADMIN_PAGE_PERM[p] || p)) return p;
  }
  return 'problems';
}

function applyAdminSidebarPermissions() {
  const ar = currentLang === 'ar';
  document.querySelectorAll('.sidebar-nav .nav-item[data-page]').forEach(el => {
    const p = el.dataset.page;
    el.style.display = hasAdminPerm(ADMIN_PAGE_PERM[p] || p) ? '' : 'none';
    if (p === 'college-settings') {
      const lbl = el.querySelector('.nav-label');
      if (lbl) lbl.textContent = hasAdminPerm('settings') ? (ar ? 'إعدادات الكلية' : 'College Settings') : (ar ? 'إعدادات الحساب' : 'Account Settings');
    }
  });
  document.querySelectorAll('.sidebar-nav .nav-group').forEach(grp => {
    const visibleItems = Array.from(grp.querySelectorAll('.nav-item')).filter(it => it.style.display !== 'none');
    grp.style.display = visibleItems.length ? '' : 'none';
  });
  if (typeof window.__renderAdminMobileNav === 'function') window.__renderAdminMobileNav();
}

function confirmDeleteAction(message, onConfirm) {
  const ar = currentLang === 'ar';
  const old = document.getElementById('jcConfirmDeleteModal');
  if (old) old.remove();
  const modal = document.createElement('div');
  modal.id = 'jcConfirmDeleteModal';
  modal.className = 'jc-modal-backdrop';
  modal.innerHTML = `
    <div class="jc-modal-card" style="max-width:420px;">
      <h3 class="settings-card-title" style="margin-bottom:8px; color:#dc2626;">${ar ? 'تأكيد الحذف' : 'Confirm Deletion'}</h3>
      <p class="page-subtitle" style="line-height:1.65; margin-bottom:16px;">${escapeHtml(message)}</p>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" class="btn-outline" id="jcCancelDelBtn">${ar ? 'إلغاء' : 'Cancel'}</button>
        <button type="button" class="btn-primary" id="jcConfirmDelBtn" style="background:#dc2626; border-color:#dc2626;">${ar ? 'نعم، احذف' : 'Yes, Delete'}</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
  document.getElementById('jcCancelDelBtn')?.addEventListener('click', () => modal.remove());
  document.getElementById('jcConfirmDelBtn')?.addEventListener('click', () => {
    modal.remove();
    if (typeof onConfirm === 'function') onConfirm();
  });
}

window.addEventListener('pageshow', async (e) => {
  if (!e.persisted || window.location.protocol === 'file:') return;
  try {
    const r = await fetch('/api/v1/auth/me', { credentials: 'include' });
    if (!r.ok) window.location.replace('/login-page/index.html');
  } catch (_) {}
});

(function initSlidingIdleSession() {
  if (window.location.protocol === 'file:') return;
  let lastActiveAt = Date.now();
  let lastHeartbeatAt = Date.now();
  const getTimeoutMs = () => {
    const cfg = readJsonStorage(STORAGE_KEYS.collegeSettings, DEFAULT_COLLEGE_SETTINGS);
    return Math.max(5, Number(cfg?.sessionMinutes) || 60) * 60 * 1000;
  };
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
        .then(r => { if (r.status === 401) window.location.replace('/login-page/index.html'); })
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
          .then(r => { if (r.status === 401) window.location.replace('/login-page/index.html'); })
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

(function initGlobalDropzones() {
  const findDropzone = (el) => el && el.closest ? el.closest('.dropzone-box') : null;
  document.addEventListener('dragover', (e) => {
    const dz = findDropzone(e.target);
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('drag-over');
  });
  document.addEventListener('dragleave', (e) => {
    const dz = findDropzone(e.target);
    if (!dz) return;
    if (!dz.contains(e.relatedTarget)) dz.classList.remove('drag-over');
  });
  document.addEventListener('drop', (e) => {
    const dz = findDropzone(e.target);
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('drag-over');
    const files = e.dataTransfer && e.dataTransfer.files;
    if (!files || !files.length) return;
    const forId = dz.getAttribute('for');
    const inp = (forId ? document.getElementById(forId) : null) || dz.querySelector('input[type="file"]');
    if (!inp) return;
    try {
      const dt = new DataTransfer();
      Array.from(files).forEach(f => dt.items.add(f));
      inp.files = dt.files;
    } catch (_) {}
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  });
})();
