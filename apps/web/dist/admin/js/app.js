const i18n = {
  ar: {
    langText: 'EN',
    role_admin: 'إداري',
    ta_platform: 'إداري',
    good_evening: 'مساء الخير',
    short_name: 'امنية عابدين',
    today_date: 'الخميس، ١٧ ديسمبر',
    logout_label: 'تسجيل خروج',
    grp_analytics: 'التحليلات',
    grp_management: 'الإدارة',
    grp_system: 'النظام',
    nav_stats: 'الإحصائيات',
    nav_reports: 'التقارير',
    nav_students: 'الطلبة',
    nav_problems: 'المسائل',
    nav_bank: 'بنك الأسئلة',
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
    short_name: 'Omnia Abdeen',
    today_date: 'Thursday, Dec 17',
    logout_label: 'Log Out',
    grp_analytics: 'Analytics',
    grp_management: 'Management',
    grp_system: 'System',
    nav_stats: 'Statistics',
    nav_reports: 'Reports',
    nav_students: 'Students',
    nav_problems: 'Problems',
    nav_bank: 'Question Bank',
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

let currentLang = localStorage.getItem('judge_lang') || 'ar';
let currentDark = localStorage.getItem('judge_theme') === 'dark';
const standalonePage = typeof window.__STANDALONE_PAGE__ === 'string' && window.__STANDALONE_PAGE__ ? window.__STANDALONE_PAGE__ : null;
let currentPage = standalonePage || localStorage.getItem('judge_page') || 'stats';
if (currentPage === 'overview') currentPage = 'stats';

const pageContainer = document.getElementById('pageContainer');
const themeToggle = document.getElementById('themeToggle');
const langBtn = document.getElementById('langBtn');
const langText = document.getElementById('langText');
const navItems = document.querySelectorAll('.nav-item');

function applyTheme() {
  document.body.classList.toggle('dark-mode', currentDark);
  themeToggle.innerHTML = currentDark ? sunSVG : moonSVG;
  localStorage.setItem('judge_theme', currentDark ? 'dark' : 'light');
}

const STORAGE_KEYS = {
  problems: 'judge_problems_v26',
  contests: 'judge_contests_v26',
  students: 'judge_students_v26',
  levelRates: 'judge_level_rates_v26',
  acceptanceRate: 'judge_acceptance_rate_v26'
};

const DEFAULT_PROBLEMS = [
  { id: 'prob-1', titleAr: 'مجموع الأرقام', titleEn: 'Sum of Numbers', level: 1, topicAr: 'رياضيات ومحاكاة', topicEn: 'Math & Simulation', sourceType: 'topic', sourceAr: 'توبيك', sourceEn: 'Topic', solved: 48, points: 100, status: 'published' },
  { id: 'prob-2', titleAr: 'أكبر عنصر', titleEn: 'Max Element', level: 1, topicAr: 'ترتيب وطمع', topicEn: 'Sorting & Greedy', sourceType: 'topic', sourceAr: 'توبيك', sourceEn: 'Topic', solved: 41, points: 100, status: 'published' },
  { id: 'prob-3', titleAr: 'عدد الطرق', titleEn: 'Number of Ways', level: 2, topicAr: 'DP أساسي', topicEn: 'Basic DP', sourceType: 'topic', sourceAr: 'توبيك', sourceEn: 'Topic', solved: 19, points: 200, status: 'published' },
  { id: 'prob-4', titleAr: 'مسألة A', titleEn: 'Problem A', level: 2, topicAr: '—', topicEn: '—', sourceType: 'contest', sourceAr: 'مسابقة: [الاسم]', sourceEn: 'Contest: [Name]', solved: 11, points: 200, status: 'published' },
  { id: 'prob-5', titleAr: 'أقصر طريق', titleEn: 'Shortest Path', level: 3, topicAr: 'أقصر المسارات', topicEn: 'Shortest Paths', sourceType: 'topic', sourceAr: 'توبيك', sourceEn: 'Topic', solved: 0, points: 300, status: 'draft' }
];

const DEFAULT_CONTESTS = [
  { id: 'cnt-1', title: 'مسابقة أولى', titleEn: 'First Contest', level: 'المستوى 1', date: '[تاريخ]', time: '[وقت]', registered: 0, participants: 0, status: 'active' }
];

const DEFAULT_STUDENTS = [
  { rank: 1, nameAr: 'طالب (1)', nameEn: 'Student (1)', level: 3, points: 2150, lastAr: 'اليوم', lastEn: 'Today', solvedCount: 18, attemptsCount: 24 },
  { rank: 2, nameAr: 'طالب (2)', nameEn: 'Student (2)', level: 2, points: 1640, lastAr: 'اليوم', lastEn: 'Today', solvedCount: 14, attemptsCount: 21 },
  { rank: 3, nameAr: 'طالب (3)', nameEn: 'Student (3)', level: 2, points: 1240, lastAr: 'أمس', lastEn: 'Yesterday', solvedCount: 11, attemptsCount: 18 },
  { rank: 4, nameAr: 'طالب (4)', nameEn: 'Student (4)', level: 1, points: 720, lastAr: 'من 3 أيام', lastEn: '3 days ago', solvedCount: 7, attemptsCount: 12 },
  { rank: 5, nameAr: 'طالب (5)', nameEn: 'Student (5)', level: 1, points: 560, lastAr: 'من 5 أيام', lastEn: '5 days ago', solvedCount: 5, attemptsCount: 9 }
];

const DEFAULT_LEVEL_RATES = {
  1: 92,
  2: 64,
  3: 38,
  4: 15
};

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return JSON.parse(JSON.stringify(fallback));
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : JSON.parse(JSON.stringify(fallback));
  } catch (_) {
    return JSON.parse(JSON.stringify(fallback));
  }
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

if (!localStorage.getItem(STORAGE_KEYS.problems)) {
  writeJsonStorage(STORAGE_KEYS.problems, DEFAULT_PROBLEMS);
}
if (!localStorage.getItem(STORAGE_KEYS.contests)) {
  writeJsonStorage(STORAGE_KEYS.contests, DEFAULT_CONTESTS);
}
if (!localStorage.getItem(STORAGE_KEYS.students)) {
  writeJsonStorage(STORAGE_KEYS.students, DEFAULT_STUDENTS);
}
if (!localStorage.getItem(STORAGE_KEYS.levelRates)) {
  writeJsonStorage(STORAGE_KEYS.levelRates, DEFAULT_LEVEL_RATES);
}

// Live data from the API. Text is escaped once here because the page templates insert it as HTML.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LIVE = { problems: null, students: null, csrf: '' };
async function loadLive() {
  try {
    const get = async (p) => { const r = await fetch('/api/v1' + p, { credentials: 'same-origin' }); if (!r.ok) throw new Error(p); return r.json(); };
    const [me, probs, studs] = await Promise.all([get('/auth/me'), get('/problems'), get('/admin/students')]);
    LIVE.csrf = me.csrfToken;
    LIVE.problems = probs.problems.map((p) => ({ id: 'prob-' + p.id, titleAr: esc(p.title), titleEn: esc(p.title), level: p.level_id, topicAr: '—', topicEn: '—',
      sourceType: 'topic', sourceAr: 'توبيك', sourceEn: 'Topic', solved: 0, points: p.points, status: 'published' }));
    LIVE.students = studs.students.map((x) => ({ rank: x.rank, nameAr: esc(x.full_name), nameEn: esc(x.full_name), level: x.current_level || 1, points: x.points_total,
      lastAr: x.last_active ? new Date(x.last_active).toLocaleDateString('ar-EG') : '—', lastEn: x.last_active ? new Date(x.last_active).toLocaleDateString('en-GB') : '—',
      solvedCount: x.solved, attemptsCount: 0 }));
  } catch (_) { /* keep the sample data if the API is unreachable */ }
}

function getProblemsStore() {
  if (LIVE.problems) return LIVE.problems;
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
  if (LIVE.students) return LIVE.students;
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

  const publishedProblemsCount = problems.filter(p => (p.status || 'published') === 'published').length;
  const activeContestsCount = contests.filter(c => (c.status || 'active') !== 'archived').length;
  const totalStudentsCount = students.length;

  let acceptanceRate = 68;
  const totalSolved = students.reduce((acc, s) => acc + (Number(s.solvedCount) || 0), 0) +
                      problems.reduce((acc, p) => acc + (Number(p.solved) || 0), 0);
  const totalAttempts = students.reduce((acc, s) => acc + (Number(s.attemptsCount) || 0), 0);

  const customAcc = localStorage.getItem(STORAGE_KEYS.acceptanceRate);
  if (customAcc !== null && customAcc !== '' && !Number.isNaN(Number(customAcc))) {
    acceptanceRate = Math.max(0, Math.min(100, Math.round(Number(customAcc))));
  } else if (totalAttempts > 0) {
    acceptanceRate = Math.max(0, Math.min(100, Math.round((Math.min(totalSolved, totalAttempts) / totalAttempts) * 100)));
  }

  const levelRates = { 1: 92, 2: 64, 3: 38, 4: 15 };
  [1, 2, 3, 4].forEach(lv => {
    const base = Number(savedLevelRates?.[lv]);
    const lvProblems = problems.filter(p => Number(p.level) === lv && (p.status || 'published') === 'published');
    const lvSolvedSum = lvProblems.reduce((sum, p) => sum + (Number(p.solved) || 0), 0);
    if (!Number.isNaN(base)) {
      const delta = lvSolvedSum > 0 && totalStudentsCount > 0
        ? Math.min(8, Math.round((lvSolvedSum / (totalStudentsCount * Math.max(1, lvProblems.length))) * 5))
        : 0;
      levelRates[lv] = Math.max(0, Math.min(100, base + (lv === 1 ? 0 : Math.min(delta, 100 - base))));
    }
  });

  return {
    totalStudents: totalStudentsCount,
    publishedProblems: publishedProblemsCount,
    activeContests: activeContestsCount,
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
  if (valContests) valContests.textContent = stats.activeContests.toLocaleString();
  if (valAcceptance) valAcceptance.textContent = `${stats.acceptanceRate}%`;

  const levelMeta = [
    { lv: 1, arLabel: '01 - الأساسيات', enLabel: '01 - Basics' },
    { lv: 2, arLabel: '02 - الخوارزميات الأساسية', enLabel: '02 - Core Algorithms' },
    { lv: 3, arLabel: '03 - المتوسط', enLabel: '03 - Intermediate' },
    { lv: 4, arLabel: '04 - المتقدم', enLabel: '04 - Advanced' }
  ];

  const listContainer = document.getElementById('statsLevelBarsList');
  if (listContainer) {
    listContainer.innerHTML = levelMeta.map(item => {
      const pct = stats.levelRates[item.lv] ?? 0;
      return `
        <div class="bar-row">
          <div class="bar-top">
            <span>${ar ? item.arLabel : item.enLabel}</span>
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
      currentLang = localStorage.getItem('judge_lang') || 'ar';
      applyLanguage();
      return;
    }
    if (event.key === 'judge_theme') {
      currentDark = localStorage.getItem('judge_theme') === 'dark';
      applyTheme();
      return;
    }
    updateStatsDOM();
    if (currentPage === 'problems' || currentPage === 'contests' || currentPage === 'students') {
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
          <h1 class="page-title">${ar ? 'الإحصائيات' : 'Statistics'}</h1>
          <p class="page-subtitle">${ar ? 'معدلات حل المسائل ونشاط الطلبة حسب كل مستوى (تتحدث تلقائياً مع تغييرات الموقع).' : 'Problem solve rates and student activity across levels (auto-updates with site changes).'}</p>
        </div>
      </div>
      <div class="stats-grid">
        <div class="stat-card"><span>${ar ? 'إجمالي الطلبة' : 'Total Students'}</span><strong id="statTotalStudentsVal">0</strong></div>
        <div class="stat-card"><span>${ar ? 'المسائل المنشورة' : 'Published Problems'}</span><strong id="statPublishedProblemsVal">0</strong></div>
        <div class="stat-card"><span>${ar ? 'المسابقات النشطة' : 'Active Contests'}</span><strong id="statActiveContestsVal">0</strong></div>
        <div class="stat-card"><span>${ar ? 'نسبة القبول' : 'Acceptance Rate'}</span><strong id="statAcceptanceRateVal">0%</strong></div>
      </div>
      <div class="panel">
        <h3 style="margin-bottom:14px;">${ar ? 'نسبة إتمام المستويات' : 'Level Completion Rates'}</h3>
        <div id="statsLevelBarsList"></div>
      </div>
    `,
    reports: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'التحليلات' : 'Analytics'}</span>
          <h1 class="page-title">${ar ? 'التقارير' : 'Reports'}</h1>
          <p class="page-subtitle">${ar ? 'تحليلات اللغات، نتائج المحاولات، النشاط اليومي، التوبيكس، وأصعب المسائل.' : 'Languages, submission verdicts, daily activity, error-prone topics, and hardest problems.'}</p>
        </div>
      </div>

      <div class="rep-top-grid">
        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'اللغات المستخدمة' : 'Languages Used'}</h3>
          <div class="rep-lang-list">
            <div class="rep-lang-row">
              <div class="rep-lang-meta"><span>C++</span><strong>68%</strong></div>
              <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:68%;"></div></div>
            </div>
            <div class="rep-lang-row">
              <div class="rep-lang-meta"><span>Python</span><strong>52%</strong></div>
              <div class="rep-lang-track"><div class="rep-lang-fill solid" style="width:52%;"></div></div>
            </div>
            <div class="rep-lang-row">
              <div class="rep-lang-meta"><span>Java</span><strong>24%</strong></div>
              <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:24%;"></div></div>
            </div>
          </div>
        </div>

        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'نتائج المحاولات' : 'Submission Results'}</h3>
          <div class="rep-verdict-bar">
            <div class="rep-seg seg-tle" style="flex:22;"></div>
            <div class="rep-seg seg-wa" style="flex:17;"></div>
            <div class="rep-seg seg-ac" style="flex:61;"></div>
          </div>
          <div class="rep-verdict-legend">
            <span>TLE 22%</span>
            <span>WA 17%</span>
            <span>AC 61%</span>
          </div>
        </div>

        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'النشاط اليومي' : 'Daily Activity'}</h3>
          <svg class="rep-sparkline" viewBox="0 0 260 95" preserveAspectRatio="none">
            <polyline fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="10,72 62,56 108,63 158,34 202,44 250,18" />
          </svg>
        </div>
      </div>

      <div class="rep-mid-grid">
        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'طلبة غابوا أكثر من 7 أيام' : 'Students Absent > 7 Days'}</h3>
          <div class="rep-list-rows">
            <div class="rep-kv-row">
              <strong>${ar ? 'طالب (8)' : 'Student (8)'}</strong>
              <span class="rep-muted">${ar ? 'من 9 أيام' : '9 days ago'}</span>
            </div>
            <div class="rep-kv-row">
              <strong>${ar ? 'طالب (9)' : 'Student (9)'}</strong>
              <span class="rep-muted">${ar ? 'من 12 يوم' : '12 days ago'}</span>
            </div>
          </div>
        </div>

        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'أنشط 5 طلبة في الفترة' : 'Top 5 Active Students in Period'}</h3>
          <div class="rep-list-rows">
            <div class="rep-kv-row">
              <strong>${ar ? 'طالب (1)' : 'Student (1)'}</strong>
              <span class="rep-pts">${ar ? '320 نقطة' : '320 pts'}</span>
            </div>
            <div class="rep-kv-row">
              <strong>${ar ? 'طالب (2)' : 'Student (2)'}</strong>
              <span class="rep-pts">${ar ? '280 نقطة' : '280 pts'}</span>
            </div>
            <div class="rep-kv-row">
              <strong>${ar ? 'طالب (3)' : 'Student (3)'}</strong>
              <span class="rep-pts">${ar ? '240 نقطة' : '240 pts'}</span>
            </div>
          </div>
        </div>

        <div class="panel rep-card">
          <h3 class="rep-card-title">${ar ? 'توبيكس فيها أعلى نسبة غلط' : 'Highest Error-Rate Topics'}</h3>
          <div class="rep-list-rows">
            <div class="rep-kv-row">
              <strong>${ar ? 'DP أساسي' : 'Basic DP'}</strong>
              <span class="rep-err">${ar ? 'غلط 54%' : '54% Error'}</span>
            </div>
            <div class="rep-kv-row">
              <strong>${ar ? 'رسوم أساسية' : 'Basic Graphs'}</strong>
              <span class="rep-err">${ar ? 'غلط 41%' : '41% Error'}</span>
            </div>
            <div class="rep-kv-row">
              <strong>${ar ? 'هياكل بيانات' : 'Data Structures'}</strong>
              <span class="rep-err">${ar ? 'غلط 33%' : '33% Error'}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="panel rep-card">
        <h3 class="rep-card-title">${ar ? 'أصعب المسائل (لا تتأثر بالفترة)' : 'Hardest Problems (Unaffected by Period)'}</h3>
        <div class="rep-list-rows">
          <div class="rep-kv-row">
            <strong>${ar ? 'مسألة (1)' : 'Problem (1)'}</strong>
            <span class="rep-muted">${ar ? 'نسبة الحل 12%' : 'Solve Rate 12%'}</span>
          </div>
          <div class="rep-kv-row">
            <strong>${ar ? 'مسألة (2)' : 'Problem (2)'}</strong>
            <span class="rep-muted">${ar ? 'نسبة الحل 18%' : 'Solve Rate 18%'}</span>
          </div>
          <div class="rep-kv-row">
            <strong>${ar ? 'مسألة (3)' : 'Problem (3)'}</strong>
            <span class="rep-muted">${ar ? 'نسبة الحل 24%' : 'Solve Rate 24%'}</span>
          </div>
        </div>
      </div>
    `,
    students: `
      <div class="page-header students-header">
        <div>
          <h1 class="page-title">${ar ? 'الطلبة' : 'Students'}</h1>
          <p class="page-subtitle">${ar ? 'ترتيب الطلبة، مستواهم الحالي، وآخر نشاط في الكلية.' : 'Student rankings, current level, and latest activity in the college.'}</p>
        </div>
        <div class="student-search-wrap">
          <input type="text" id="studentSearchInput" class="student-search-input" placeholder="${ar ? 'ابحث عن طالب...' : 'Search for a student...'}" />
          <span class="student-search-icon">🔍</span>
        </div>
      </div>

      <div class="student-kpis-grid">
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'عدد الطلبة' : 'Students Count'}</span>
          <strong class="student-kpi-val" id="studentsCountVal">5</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" style="width: 72%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'متوسط النقاط' : 'Average Points'}</span>
          <strong class="student-kpi-val" id="studentsAvgVal">1,262</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill green" style="width: 58%;"></div></div>
        </div>
        <div class="student-kpi-card">
          <span class="student-kpi-label">${ar ? 'مسائل حُلّت اليوم' : 'Solved Today'}</span>
          <strong class="student-kpi-val">0</strong>
          <div class="student-kpi-bar"><div class="student-kpi-fill gold" style="width: 34%;"></div></div>
        </div>
      </div>

      <div class="panel students-table-panel">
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
        <div class="demo-data-note">${ar ? 'بيانات تجريبية' : 'Demo data'}</div>
      </div>

      <div class="level-filters-bar" id="levelFiltersBar">
        <button type="button" class="level-filter-btn active" data-level="all">${ar ? 'كل المستويات' : 'All Levels'}</button>
        <button type="button" class="level-filter-btn" data-level="1">${ar ? 'المستوى 1' : 'Level 1'}</button>
        <button type="button" class="level-filter-btn" data-level="2">${ar ? 'المستوى 2' : 'Level 2'}</button>
        <button type="button" class="level-filter-btn" data-level="3">${ar ? 'المستوى 3' : 'Level 3'}</button>
        <button type="button" class="level-filter-btn" data-level="4">${ar ? 'المستوى 4' : 'Level 4'}</button>
      </div>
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
        </select>

        <select id="probSourceFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المصادر' : 'All Sources'}</option>
          <option value="topic">${ar ? 'توبيك' : 'Topic'}</option>
          <option value="contest">${ar ? 'مسابقة' : 'Contest'}</option>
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
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'إضافة مسألة جديدة' : 'Add New Problem'}</h1>
          <p class="page-subtitle">${ar ? 'أدخل بيانات المسألة والمادة والدرجة وارفع الملف المطلوب.' : 'Enter problem details, subject, score, and upload file.'}</p>
        </div>
        <button type="button" class="btn-outline" id="backToProblemsBtn">${ar ? '← العودة إلى المسائل' : '← Back to Problems'}</button>
      </div>
      <div class="panel">
        <form class="form-grid" id="addProblemForm">
          <div class="form-group">
            <label for="problemTitle">${ar ? 'عنوان المسألة' : 'Problem Title'}</label>
            <input id="problemTitle" type="text" required placeholder="${ar ? 'مثال: مجموع الأرقام' : 'e.g., Sum of Numbers'}" />
          </div>

          <div class="form-group">
            <label for="problemSubject">${ar ? 'المستوى والتوبيك' : 'Level & Topic'}</label>
            <select id="problemSubject"><optgroup label="المستوى 1"><option value="1">المستوى 1 - رياضيات ومحاكاة</option><option value="1">المستوى 1 - نصوص وبت وتكرار ذاتي</option><option value="1">المستوى 1 - ترتيب وطمع</option><option value="1">المستوى 1 - بحث ومجاميع تراكمية</option></optgroup><optgroup label="المستوى 2"><option value="2">المستوى 2 - Backtracking وبناء</option><option value="2">المستوى 2 - هياكل بيانات</option><option value="2">المستوى 2 - DP أساسي</option><option value="2">المستوى 2 - رسوم أساسية (BFS وDFS)</option></optgroup><optgroup label="المستوى 3"><option value="3">المستوى 3 - DP متقدم</option><option value="3">المستوى 3 - أقصر المسارات</option><option value="3">المستوى 3 - الأشجار</option><option value="3">المستوى 3 - استعلامات النطاقات</option><option value="3">المستوى 3 - الرياضيات</option></optgroup><optgroup label="المستوى 4"><option value="4">المستوى 4 - رسوم متقدمة</option><option value="4">المستوى 4 - النصوص</option><option value="4">المستوى 4 - الهندسة</option><option value="4">المستوى 4 - تقنيات متقدمة</option><option value="4">المستوى 4 - تحدي نهائي</option></optgroup></select>
          </div>

          <div class="form-group">
            <label for="problemScore">${ar ? 'النقاط (100 لكل مسألة في كل المستويات)' : 'Points (100 per problem, all levels)'}</label>
            <input id="problemScore" readonly type="number" min="1" max="1000" value="100" required />
          </div>

          <div class="form-group">
            <label for="problemFile">${ar ? 'رفع ملف الحل (لمطابقة حل الطلبة)' : 'Upload Solution File (to match student solutions)'}</label>
            <input id="problemFile" type="file" accept=".cpp,.py,.java,.c,.js,.txt,.out" />
            <small class="field-hint">${ar ? 'الملف المرجعي الذي سيُستخدم لمطابقة مخرجات/حلول الطلبة تلقائياً.' : 'Reference file used to match student submissions/outputs automatically.'}</small>
          </div>

          <div class="form-group full">
            <label for="problemStatement">${ar ? 'كتابة المسألة' : 'Problem Statement'}</label>
            <textarea id="problemStatement" rows="6" required placeholder="${ar ? 'اكتب نص المسألة والمدخلات والمخرجات المطلوبة...' : 'Write problem statement, input, and expected output...'}"></textarea>
          </div><div class="form-group">
            <label for="problemTimeLimit">${ar ? 'حد الوقت (ثواني)' : 'Time limit (seconds)'}</label>
            <input id="problemTimeLimit" type="number" min="1" max="10" value="1" required />
          </div><div class="form-group">
            <label for="problemMemLimit">${ar ? 'حد الذاكرة (ميجا)' : 'Memory limit (MB)'}</label>
            <input id="problemMemLimit" type="number" min="16" max="1024" value="256" required />
          </div><div class="form-group full">
            <label for="problemHintNotes">${ar ? 'ملاحظات الحل (يعتمد عليها تلميح الذكاء الاصطناعي)' : 'Solution notes (used for AI hints)'}</label>
            <textarea id="problemHintNotes" rows="3" required placeholder="${ar ? 'فكرة الحل بدون كود' : 'Solution idea, no code'}"></textarea>
          </div>

          <div class="form-group full solution-matcher-box">
            <div class="solution-matcher-head">
              <div>
                <strong>${ar ? 'ملف الحل المرجعي ومطابقة حل الطلبة' : 'Reference Solution File & Student Matching'}</strong>
                <p id="solutionFileStatus" class="field-hint">${ar ? 'لم يتم اختيار ملف حل بعد.' : 'No solution file selected yet.'}</p>
              </div>
              <div class="matcher-controls">
                <select id="matchModeSelect">
                  <option value="strict">${ar ? 'مطابقة دقيقة (حرف بحرف)' : 'Strict Match (Exact)'}</option>
                  <option value="trim" selected>${ar ? 'تجاهل المسافات والأسطر الفارغة' : 'Ignore Whitespace & Blank Lines'}</option>
                  <option value="float">${ar ? 'أرقام عشرية بفارق مسموح' : 'Floats with tolerance'}</option>
                  <option value="checker">${ar ? 'Checker مخصص' : 'Custom checker'}</option>
                  <option value="case-insensitive">${ar ? 'تجاهل حالة الأحرف والمسافات' : 'Case-Insensitive & Whitespace'}</option>
                </select>
                <button type="button" class="btn-outline" id="testMatchBtn">${ar ? 'اختبار المطابقة مع حل طالب تجريبي' : 'Test Match vs Sample Student'}</button>
              </div>
            </div>

            <div class="matcher-two-col">
              <div class="form-group">
                <label for="referenceSolutionPreview">${ar ? 'محتوى ملف الحل المرجعي' : 'Reference Solution Content'}</label>
                <textarea id="referenceSolutionPreview" rows="4" placeholder="${ar ? 'سيظهر محتوى ملف الحل هنا تلقائياً عند رفعه، أو يمكنك لصقه هنا...' : 'Uploaded solution file content appears here automatically, or paste it here...'}" ></textarea>
              </div>
              <div class="form-group">
                <label for="sampleStudentOutput">${ar ? 'مخرج / حل طالب للاختبار' : 'Sample Student Output to Compare'}</label>
                <textarea id="sampleStudentOutput" rows="4" placeholder="${ar ? 'اكتب مخرج طالب لتجربة المطابقة فوراً...' : 'Enter sample student output to test matching...'}" ></textarea>
              </div>
            </div>
            <div id="matchResultBanner" class="match-result-banner" style="display:none;"></div>
          </div>

          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ المسألة' : 'Save Problem'}</button>
            <span id="problemSavedMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>
    `,
    'question-bank': `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'بنك الأسئلة' : 'Question Bank'}</h1>
          <p class="page-subtitle">${ar ? 'أسئلة ومسائل مختارة من منصات البرمجة والتدريب (Codeforces، LeetCode، CSES، GeeksforGeeks، HackerRank) لكويزات تحديد المستوى والتدريبات.' : 'Curated questions and problems inspired by Codeforces, LeetCode, CSES, GeeksforGeeks, and HackerRank for placement quizzes and practice.'}</p>
        </div>
        <button type="button" class="btn-primary" id="toggleAddBankQBtn">${ar ? '+ إضافة سؤال للبنك' : '+ Add Question to Bank'}</button>
      </div>

      <div class="stats-grid">
        <div class="stat-card"><span>${ar ? 'إجمالي الأسئلة' : 'Total Questions'}</span><strong id="qbTotalCount">10</strong></div>
        <div class="stat-card"><span>${ar ? 'اختيار من متعدد' : 'MCQ'}</span><strong id="qbMcqCount">3</strong></div>
        <div class="stat-card"><span>${ar ? 'كويز تحديد المستوى' : 'Placement Quiz'}</span><strong id="qbPlacementCount">3</strong></div>
      </div>

      <div class="panel" id="addBankQuestionPanel" style="display:none;">
        <h3 class="settings-card-title">${ar ? 'إضافة سؤال جديد إلى بنك الأسئلة' : 'Add New Question to Bank'}</h3>
        <form class="form-grid" id="addBankQuestionForm">
          <div class="form-group">
            <label for="qbTitleInput">${ar ? 'عنوان / نص السؤال' : 'Question Title / Prompt'}</label>
            <input id="qbTitleInput" type="text" required placeholder="${ar ? 'مثال: Two Sum — إيجاد رقمين مجموعهما يساوي الهدف' : 'e.g., Two Sum — Find two indices matching target'}" />
          </div>
          <div class="form-group">
            <label for="qbPlatformSelect">${ar ? 'المنصة المرجعية' : 'Source Platform'}</label>
            <select id="qbPlatformSelect">
              <option value="Codeforces">Codeforces</option>
              <option value="LeetCode">LeetCode</option>
              <option value="CSES">CSES</option>
              <option value="GeeksforGeeks">GeeksforGeeks</option>
              <option value="HackerRank">HackerRank</option>
            </select>
          </div>
          <div class="form-group">
            <label for="qbTypeSelect">${ar ? 'نوع السؤال' : 'Question Type'}</label>
            <select id="qbTypeSelect">
              <option value="mcq">${ar ? 'اختيار من متعدد' : 'MCQ'}</option>
              <option value="placement">${ar ? 'كويز تحديد المستوى' : 'Placement Quiz'}</option>
            </select>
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
          <div class="form-group full">
            <label for="qbDetailsInput">${ar ? 'التفاصيل / الخيارات / الإجابة النموذجية' : 'Details / Options / Expected Answer'}</label>
            <input id="qbDetailsInput" type="text" required placeholder="${ar ? 'مثال: التعقيد الزمني O(n) باستخدام Hash Map أو الخيارات المتاحة' : 'e.g., Time complexity O(n) using Hash Map or MCQ options'}" />
          </div>
          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ السؤال' : 'Save Question'}</button>
            <span id="qbSavedMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="panel prob-filters-panel">
        <select id="qbPlatformFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المنصات' : 'All Platforms'}</option>
          <option value="Codeforces">Codeforces</option>
          <option value="LeetCode">LeetCode</option>
          <option value="CSES">CSES</option>
          <option value="GeeksforGeeks">GeeksforGeeks</option>
          <option value="HackerRank">HackerRank</option>
        </select>

        <select id="qbTypeFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل الأنواع' : 'All Types'}</option>
          <option value="mcq">${ar ? 'اختيار من متعدد' : 'MCQ'}</option>
          <option value="placement">${ar ? 'كويز تحديد المستوى' : 'Placement Quiz'}</option>
        </select>

        <select id="qbLevelFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المستويات' : 'All Levels'}</option>
          <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
          <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
          <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
          <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
        </select>

        <input type="text" id="qbSearchInput" class="prob-filter-control" placeholder="${ar ? 'ابحث في الأسئلة أو التوبيك أو المنصة...' : 'Search questions, topic, or platform...'}" />
      </div>

      <div class="panel" style="overflow-x:auto;">
        <table class="data-table prob-table">
          <thead>
            <tr>
              <th>${ar ? 'السؤال / المسألة' : 'Question / Problem'}</th>
              <th>${ar ? 'المنصة' : 'Platform'}</th>
              <th>${ar ? 'النوع' : 'Type'}</th>
              <th>${ar ? 'المستوى' : 'Level'}</th>
              <th>${ar ? 'الملخص / الإجابة' : 'Summary / Answer'}</th>
              <th>${ar ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody id="questionBankTableBody"></tbody>
        </table>
      </div>
    `,
    contests: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'الإدارة' : 'Management'}</span>
          <h1 class="page-title">${ar ? 'المسابقات' : 'Contests'}</h1>
          <p class="page-subtitle">${ar ? 'جدولة المسابقات البرمجية ومتابعة أعداد الطلبة المسجلين والمشاركين ومسائل كل مسابقة.' : 'Schedule programming contests, track registered and participating students, and manage contest problems.'}</p>
        </div>
        <button type="button" class="btn-primary" id="toggleCreateContestBtn">${ar ? '+ مسابقة جديدة' : '+ New Contest'}</button>
      </div>

      <div class="panel" id="createContestPanel" style="display:none;">
        <h3 class="settings-card-title">${ar ? 'إضافة مسابقة جديدة' : 'Add New Contest'}</h3>
        <form class="form-grid" id="newContestForm">
          <div class="form-group">
            <label for="contestTitle">${ar ? 'اسم المسابقة' : 'Contest Name'}</label>
            <input id="contestTitle" type="text" required placeholder="${ar ? 'مثال: مسابقة أولى' : 'e.g., First Contest'}" />
          </div>
          <div class="form-group">
            <label for="contestLevel">${ar ? 'المستوى' : 'Level'}</label>
            <select id="contestLevel">
              <option value="المستوى 1" selected>${ar ? 'المستوى 1' : 'Level 1'}</option>
              <option value="المستوى 2">${ar ? 'المستوى 2' : 'Level 2'}</option>
              <option value="المستوى 3">${ar ? 'المستوى 3' : 'Level 3'}</option>
              <option value="المستوى 4">${ar ? 'المستوى 4' : 'Level 4'}</option>
              <option value="كل المستويات">${ar ? 'كل المستويات' : 'All Levels'}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="contestDate">${ar ? 'التاريخ' : 'Date'}</label>
            <input id="contestDate" type="date" value="2026-12-25" required />
          </div>
          <div class="form-group">
            <label for="contestTime">${ar ? 'الوقت' : 'Time'}</label>
            <input id="contestTime" type="time" value="18:00" required />
          </div>
          <div class="form-group">
            <label for="contestRegistered">${ar ? 'الطلبة المسجلون' : 'Registered Students'}</label>
            <input id="contestRegistered" type="number" min="0" value="0" required />
          </div>
          <div class="form-group">
            <label for="contestParticipants">${ar ? 'المشاركون' : 'Participants'}</label>
            <input id="contestParticipants" type="number" min="0" value="0" required />
          </div>
          <div class="form-group full" style="flex-direction:row; gap:10px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ المسابقة' : 'Save Contest'}</button>
            <span id="contestSavedMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div id="contestsCardsList" class="contests-cards-wrap">
        <article class="panel contest-hero-card">
          <div class="contest-hero-top">
            <div>
              <h3 class="contest-hero-title">${ar ? 'مسابقة أولى' : 'First Contest'}</h3>
              <p class="contest-hero-meta">${ar ? '[تاريخ] • [وقت] • المستوى 1' : '[Date] • [Time] • Level 1'}</p>
            </div>
            <span class="pill-ok">${ar ? 'نشطة' : 'Active'}</span>
          </div>

          <div class="contest-metrics-grid">
            <div class="contest-metric-box">
              <span class="contest-metric-label">${ar ? 'المشاركون' : 'Participants'}</span>
              <strong class="contest-metric-val">[0]</strong>
              <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:45%;"></div></div>
            </div>
            <div class="contest-metric-box">
              <span class="contest-metric-label">${ar ? 'الطلبة المسجلون' : 'Registered Students'}</span>
              <strong class="contest-metric-val">[0]</strong>
              <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:65%;"></div></div>
            </div>
          </div>
        </article>
      </div>

      <div class="page-header" style="margin-top:24px;">
        <div>
          <h2 class="settings-card-title" style="margin:0;">${ar ? 'مسائل المسابقات' : 'Contest Problems'}</h2>
          <p class="page-subtitle">${ar ? 'يمكنك تصفية المسائل حسب المستوى والمصدر والحالة أو إضافة مسألة جديدة للمسابقة.' : 'Filter contest problems by level, source, and status, or add a new problem.'}</p>
        </div>
        <button type="button" class="btn-primary" id="openAddContestProblemBtn">${ar ? 'مسألة جديدة' : 'New Problem'}</button>
      </div>

      <div class="panel prob-filters-panel">
        <select id="contestProbLevelFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المستويات' : 'All Levels'}</option>
          <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
          <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
          <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
        </select>

        <select id="contestProbSourceFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل المصادر' : 'All Sources'}</option>
          <option value="contest">${ar ? 'مسابقة' : 'Contest'}</option>
          <option value="topic">${ar ? 'توبيك' : 'Topic'}</option>
        </select>

        <select id="contestProbStatusFilter" class="prob-filter-control">
          <option value="all">${ar ? 'كل الحالات' : 'All Statuses'}</option>
          <option value="published">${ar ? 'منشورة' : 'Published'}</option>
          <option value="draft">${ar ? 'مسودة' : 'Draft'}</option>
        </select>

        <input type="text" id="contestProbSearchInput" class="prob-filter-control" placeholder="${ar ? 'ابحث عن مسألة' : 'Search for a problem'}" />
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
          <tbody id="contestProblemsTableBody"></tbody>
        </table>
      </div>
    `,
    notifications: `
      <div class="page-header">
        <div>
          <h1 class="page-title">${ar ? 'الإشعارات' : 'Notifications'}</h1>
          <p class="page-subtitle">${ar ? 'إرسال تنبيهات للطلبة ومراجعة سجل الإرسال.' : 'Send alerts to students and review delivery history.'}</p>
        </div>
      </div>

      <div class="panel">
        <h3 style="margin-bottom:14px;">${ar ? 'إشعار جديد' : 'New Notification'}</h3>
        <form class="notif-form" id="newNotifForm">
          <div class="form-group full">
            <label for="notifAudience">${ar ? 'الجمهور' : 'Audience'}</label>
            <select id="notifAudience">
              <option value="all">${ar ? 'كل الطلبة' : 'All Students'}</option>
              <option value="level-1">${ar ? 'طلبة المستوى 1 فقط' : 'Level 1 Students Only'}</option>
              <option value="level-2" selected>${ar ? 'طلبة المستوى 2 فقط' : 'Level 2 Students Only'}</option>
              <option value="level-3">${ar ? 'طلبة المستوى 3 فقط' : 'Level 3 Students Only'}</option>
              <option value="level-4">${ar ? 'طلبة المستوى 4 فقط' : 'Level 4 Students Only'}</option>
            </select>
          </div>

          <div class="form-group full">
            <label for="notifTitle">${ar ? 'عنوان الإشعار' : 'Notification Title'}</label>
            <input id="notifTitle" type="text" required placeholder="${ar ? 'مسألة جديدة في مستواك' : 'New problem in your level'}" />
          </div>

          <div class="form-group full">
            <label for="notifMessage">${ar ? 'الرسالة / الإشعار' : 'Message'}</label>
            <input id="notifMessage" type="text" required placeholder="${ar ? 'تم نشر «ممرات الحرم» لطلبة المستوى 2.' : 'Campus Corridors published for Level 2 students.'}" />
          </div>

          <div class="form-group full">
            <label for="notifLink">${ar ? 'الرابط داخل المنصة (اختياري)' : 'In-Platform Link (Optional)'}</label>
            <input id="notifLink" type="text" placeholder="${ar ? 'المسائل / ممرات الحرم' : 'Problems / Campus Corridors'}" />
          </div>

          <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
            <button type="submit" class="btn-primary">${ar ? 'إرسال الإشعار' : 'Send Notification'}</button>
            <span id="notifStatusMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="panel notif-history-panel">
        <div class="notif-history-head">
          <h3>${ar ? 'آخر الإشعارات' : 'Recent Notifications'}</h3>
        </div>
        <div id="notifHistoryList">
          <div class="notif-history-row">
            <div>
              <strong>${ar ? 'فتح حجز تحدي ديسمبر' : 'December Challenge Registration Open'}</strong>
              <div class="notif-meta">${ar ? 'كل الطلبة • الآن' : 'All Students • Just now'}</div>
            </div>
            <span class="pill-ok">${ar ? 'كل الطلبة' : 'All Students'}</span>
          </div>
          <div class="notif-history-row">
            <div>
              <strong>${ar ? 'مسألة جديدة في مستواك' : 'New problem in your level'}</strong>
              <div class="notif-meta">${ar ? 'تم نشر «ممرات الحرم» لطلبة المستوى 2.' : 'Campus Corridors published for Level 2 students.'}</div>
            </div>
            <span class="pill-warn">${ar ? 'المستوى 2' : 'Level 2'}</span>
          </div>
        </div>
      </div>
    `,
    permissions: `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'النظام' : 'System'}</span>
          <h1 class="page-title">${ar ? 'الصلاحيات' : 'Permissions'}</h1>
          <p class="page-subtitle">${ar ? 'إضافة أدمن جديد وتحديد الدور والنطاق والصلاحيات الممنوحة له.' : 'Add a new admin and configure role, scope, and permissions.'}</p>
        </div>
      </div>

      <div class="panel">
        <h3 style="margin-bottom:14px;">${ar ? 'إضافة ادمن جديد' : 'Add New Admin'}</h3>
        <form class="form-grid" id="newAdminForm">
          <div class="form-group">
            <label for="adminEmail">${ar ? 'الإيميل' : 'Email'}</label>
            <input id="adminEmail" type="email" placeholder="name@example.com" required />
          </div>

          


          <div class="form-group">
            <label for="adminAcademicRank">${ar ? 'الصفة الوظيفية (معيد / دكتور / إداري)' : 'Academic / Staff Title'}</label>
            <select id="adminAcademicRank">
              <option value="معيد" selected>${ar ? 'معيد' : 'Teaching Assistant (TA)'}</option>
              <option value="دكتور">${ar ? 'دكتور' : 'Doctor / Professor'}</option>
              <option value="إداري">${ar ? 'إداري' : 'Admin'}</option>
            </select>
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
                  <strong>${ar ? 'بنك الأسئلة' : 'Question Bank'}</strong>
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
                <input type="checkbox" name="perm" value="students" />
                <div>
                  <strong>${ar ? 'عرض الطلبة' : 'View Students'}</strong>
                  <p>${ar ? 'رؤية بيانات الطلبة ومستواهم ونقاطهم وترتيبهم، بدون أكوادهم.' : 'View student data, level, points, and rank, without their code.'}</p>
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
                <input type="checkbox" name="perm" value="notifications" />
                <div>
                  <strong>${ar ? 'الإشعارات' : 'Notifications'}</strong>
                  <p>${ar ? 'إرسال الإعلانات وحذف الإشعارات.' : 'Send announcements and delete notifications.'}</p>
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
                <input type="checkbox" name="perm" value="settings" />
                <div>
                  <strong>${ar ? 'الإعدادات' : 'Settings'}</strong>
                  <p>${ar ? 'تعديل إعدادات الكلية، اللغات والأمان والتلميحات.' : 'Edit college settings, languages, security, and hints.'}</p>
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
                <input type="checkbox" name="perm" value="admins" />
                <div>
                  <strong>${ar ? 'إدارة الادمن' : 'Manage Admins'}</strong>
                  <p>${ar ? 'إضافة ادمن جديد وتعديل صلاحيات غيره، من غير ما يدي صلاحية أكبر من صلاحياته.' : 'Add new admins and edit others’ permissions without granting higher privileges than their own.'}</p>
                </div>
              </label>
            </div>
          </div>

          <div class="form-group full">
            <label class="force-pass-row">
              <input type="checkbox" id="forcePassChange" checked />
              <span>${ar ? 'إجبار الادمن على تغيير الباسورد عند أول دخول' : 'Force admin to change password on first login'}</span>
            </label>
          </div>

          <div class="form-group full" style="flex-direction:row; gap:12px; align-items:center;">
            <button type="submit" class="btn-primary">${ar ? 'إرسال الدعوة' : 'Send Invite'}</button>
            <span id="adminCreateMsg" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>
      </div>

      <div class="panel admins-list-panel">
        <div class="admins-list-head">
          <div>
            <h3 style="margin-bottom:2px;">${ar ? 'قائمة الأدمن والصلاحيات' : 'Admins & Assigned Permissions'}</h3>
            <p class="page-subtitle">${ar ? 'أي أدمن جديد يظهر هنا مباشرة، ويمكنك إزالة أي صلاحية من أي شخص بضغطة واحدة.' : 'Newly added admins appear here immediately, and you can remove any permission from anyone with one click.'}</p>
          </div>
          <span class="pill-ok" id="adminsCountBadge">0</span>
        </div>
        <div id="adminsPermissionsList"></div>
      </div>
    `,
    'audit-log': `
      <div class="page-header">
        <div>
          <span class="section-chip">${ar ? 'النظام' : 'System'}</span>
          <h1 class="page-title">${ar ? 'سجل التدقيق' : 'Audit Log'}</h1>
          <p class="page-subtitle">${ar ? 'سجل العمليات الإدارية والتعديلات الأخيرة.' : 'Log of recent admin actions and changes.'}</p>
        </div>
      </div>
      <div class="panel">
        <table class="data-table">
          <thead><tr><th>${ar ? 'العملية' : 'Action'}</th><th>${ar ? 'المنفّذ' : 'Actor'}</th><th>${ar ? 'الوقت' : 'Timestamp'}</th></tr></thead>
          <tbody>
            <tr><td>${ar ? 'تحديث صلاحيات مشرف' : 'Updated moderator permissions'}</td><td>admin@college.example</td><td>2026-12-17 14:20</td></tr>
            <tr><td>${ar ? 'نشر مسألة جديدة' : 'Published new problem'}</td><td>admin@college.example</td><td>2026-12-16 19:05</td></tr>
          </tbody>
        </table>
      </div>
    `,
    'college-settings': `
      <div class="page-header">
        <div>
          <h1 class="page-title">${ar ? 'إعدادات الكلية' : 'College Settings'}</h1>
          <p class="page-subtitle">${ar ? 'القواعد الافتراضية للتعلّم، التقييم، النقاط، وإنشاء الكويزات داخل الكلية.' : 'Default rules for learning, assessment, points, and creating college quizzes.'}</p>
        </div>
        <button type="button" class="btn-primary" id="topSaveSettingsBtn">${ar ? 'حفظ الإعدادات' : 'Save Settings'}</button>
      </div>

      <div class="settings-two-col">
        <div class="panel">
          <h3 class="settings-card-title">${ar ? 'قواعد كويز تحديد المستوى' : 'Placement Quiz Rules'}</h3>
          <div class="settings-stack">
            <div class="form-group">
              <label>${ar ? 'نسبة أسئلة المستوى المختار' : 'Selected Level Questions %'}</label>
              <input type="text" value="70%" />
            </div>
            <div class="form-group">
              <label>${ar ? 'نسبة أسئلة المستوى السابق' : 'Previous Level Questions %'}</label>
              <input type="text" value="30%" />
            </div>
            <div class="form-group">
              <label>${ar ? 'حد التوصية بالرجوع' : 'Downgrade Recommendation Threshold'}</label>
              <input type="text" value="${ar ? 'أقل من 50% حسب المستوى الأكثر أخطاء' : 'Below 50% based on highest-error level'}" />
            </div>
            <div class="form-group">
              <label>${ar ? 'حد الانتقال للأعلى' : 'Level-Up Threshold'}</label>
              <input type="text" value="${ar ? '100% إذا كان فيه مستوى أعلى' : '100% if a higher level exists'}" />
            </div>
            <div class="form-group">
              <label>${ar ? 'قرار تحديد المستوى' : 'Placement Decision Rule'}</label>
              <input type="text" value="${ar ? 'حسب القواعد: الذكاء الاصطناعي يحلل الأخطاء فقط' : 'Rule-based: AI analyzes mistakes only'}" />
            </div>
          </div>
        </div>

        <div class="panel">
          <h3 class="settings-card-title">${ar ? 'قواعد النقاط والتلميح' : 'Points & Hints Rules'}</h3>
          <div class="settings-stack">
            <div class="form-group">
              <label>${ar ? 'نقاط كل مسألة' : 'Points per problem'}</label>
              <input type="text" value="${ar ? '100 في كل المستويات' : '100 at every level'}" />
            </div>
            <div class="form-group">
              <label>${ar ? 'احتساب النقاط' : 'Points Calculation'}</label>
              <input type="text" value="${ar ? 'مرة واحدة للأول AC فقط' : 'Once for first AC only'}" />
            </div>
            <div class="form-group">
              <label>${ar ? 'بونص أول محاولة' : 'First Attempt Bonus'}</label>
              <input type="text" value="20%" />
            </div>
            <div class="form-group">
              <label>${ar ? 'بونص ثاني محاولة' : 'Second Attempt Bonus'}</label>
              <input type="text" value="10%" />
            </div>
            <div class="form-group">
              <label>${ar ? 'التلميح في التدريب' : 'Practice Hints'}</label>
              <input type="text" value="${ar ? 'متاح بالطلب بعد 3 محاولات فاشلة' : 'Available on request after 3 failed attempts'}" />
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="quiz-builder-header">
          <div>
            <span class="section-chip">${ar ? 'الكويزات' : 'Quizzes'}</span>
            <h3 class="settings-card-title" style="margin-bottom:4px;">${ar ? 'إعداد وإنشاء كويز (لمستوى معين أو للكل)' : 'Create & Configure Quiz (Specific Level or All)'}</h3>
            <p class="page-subtitle">${ar ? 'حدد المستوى، الدرجة الكلية، نسبة النجاح، نوع الحل، ودرجة كل سؤال مع رفع ملف الأسئلة وملف الحل.' : 'Choose level, total grade, pass percentage, answer type, per-question score, and upload question & solution files.'}</p>
          </div>
        </div>

        <form class="form-grid" id="collegeQuizForm">
          <div class="form-group">
            <label for="quizTitle">${ar ? 'عنوان الكويز' : 'Quiz Title'}</label>
            <input id="quizTitle" type="text" required placeholder="${ar ? 'مثال: كويز الخوارزميات - منتصف الفصل' : 'e.g., Algorithms Midterm Quiz'}" />
          </div>

          <div class="form-group">
            <label for="quizTargetLevel">${ar ? 'المستوى المستهدف' : 'Target Level'}</label>
            <select id="quizTargetLevel">
              <option value="all">${ar ? 'كل المستويات (الكل)' : 'All Levels (Everyone)'}</option>
              <option value="1">${ar ? 'المستوى 1' : 'Level 1'}</option>
              <option value="2">${ar ? 'المستوى 2' : 'Level 2'}</option>
              <option value="3">${ar ? 'المستوى 3' : 'Level 3'}</option>
              <option value="4">${ar ? 'المستوى 4' : 'Level 4'}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="quizTotalGrade">${ar ? 'درجة الكويز الكلية' : 'Total Quiz Grade'}</label>
            <input id="quizTotalGrade" type="number" min="1" max="10000" value="100" required />
          </div>

          <div class="form-group">
            <label for="quizPassPercent">${ar ? 'نسبة النجاح (%)' : 'Pass Percentage (%)'}</label>
            <input id="quizPassPercent" type="number" min="1" max="100" value="60" required />
          </div>

          <div class="form-group">
            <label for="quizQuestionScore">${ar ? 'درجة كل سؤال' : 'Score Per Question'}</label>
            <input id="quizQuestionScore" type="number" min="1" max="1000" value="20" required />
          </div>

          <div class="form-group">
            <label for="quizAnswerType">${ar ? 'نوع حل الكويز' : 'Quiz Answer Type'}</label>
            <select id="quizAnswerType">
              <option value="mcq">${ar ? 'اختيارات (Multiple Choice)' : 'Multiple Choice (MCQ)'}</option>
              <option value="short">${ar ? 'إجابة قصيرة (Short Answer)' : 'Short Answer'}</option>
              <option value="long">${ar ? 'إجابة طويلة (Long Answer / Essay)' : 'Long Answer'}</option>
              <option value="code-file">${ar ? 'رفع ملف كود (Code File Upload)' : 'Code File Upload'}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="quizQuestionsFile">${ar ? 'رفع ملف الأسئلة' : 'Upload Questions File'}</label>
            <input id="quizQuestionsFile" type="file" accept=".pdf,.doc,.docx,.xlsx,.csv,.txt,.json" />
            <small id="quizQuestionsFileInfo" class="field-hint">${ar ? 'لم يتم اختيار ملف أسئلة بعد.' : 'No questions file selected yet.'}</small>
          </div>

          <div class="form-group">
            <label for="quizSolutionFile">${ar ? 'رفع ملف الحل' : 'Upload Solution File'}</label>
            <input id="quizSolutionFile" type="file" accept=".pdf,.doc,.docx,.xlsx,.csv,.txt,.cpp,.py,.java,.c,.js" />
            <small id="quizSolutionFileInfo" class="field-hint">${ar ? 'لم يتم اختيار ملف حل بعد.' : 'No solution file selected yet.'}</small>
          </div>

          <div class="form-group full" style="flex-direction:row; align-items:center; gap:12px;">
            <button type="submit" class="btn-primary">${ar ? 'حفظ إعدادات الكويز' : 'Save Quiz Settings'}</button>
            <span id="quizSavedBanner" style="font-size:0.85rem; font-weight:700; color:var(--primary);"></span>
          </div>
        </form>

        <div class="quiz-created-list" id="quizCreatedList">
          <div class="quiz-created-head">${ar ? 'الكويزات المضافة' : 'Configured Quizzes'}</div>
          <div class="quiz-created-item" id="defaultQuizSample">
            <div>
              <strong>${ar ? 'كويز أساسيات المستوى 1' : 'Level 1 Basics Quiz'}</strong>
              <div class="notif-meta">${ar ? 'المستوى 1 • الدرجة: 100 • درجة السؤال: 20 • نسبة النجاح: 60% • النوع: اختيارات' : 'Level 1 • Grade: 100 • Per Question: 20 • Pass: 60% • Type: Multiple Choice'}</div>
            </div>
            <span class="pill-ok">${ar ? 'المستوى 1' : 'Level 1'}</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <span class="section-chip">${ar ? 'نطاق التغييرات' : 'Scope of Changes'}</span>
        <h3 class="settings-card-title" style="margin-top:4px;">${ar ? 'إعدادات خاصة بالكلية' : 'College-Specific Settings'}</h3>
        <p class="page-subtitle">${ar ? 'القواعد دي تخص كلية الحاسبات ومش بتغيّر إعدادات أي كلية تانية. لا يوجد خصم على المحاولات الخاطئة في التدريب.' : 'These rules apply only to the Computing college and do not affect other colleges. No penalty for wrong attempts in practice.'}</p>
      </div>
    `
  };

  pageContainer.innerHTML = views[pageKey] || views.stats;
  bindPageEvents(pageKey);
  if (pageKey === 'stats') {
    updateStatsDOM();
  }
}

function bindPageEvents(pageKey) {
  const ar = currentLang === 'ar';

  if (pageKey === 'problems') {
    const openBtn = document.getElementById('openAddProblemBtn');
    if (openBtn) {
      openBtn.addEventListener('click', () => setActiveNav('add-problem'));
    }

    let problemsData = getProblemsStore();

    const levelSel = document.getElementById('probLevelFilter');
    const sourceSel = document.getElementById('probSourceFilter');
    const statusSel = document.getElementById('probStatusFilter');
    const searchInput = document.getElementById('probSearchInput');
    const tbody = document.getElementById('problemsTableBody');

    function renderProblemsRows() {
      const lv = levelSel ? levelSel.value : 'all';
      const src = sourceSel ? sourceSel.value : 'all';
      const st = statusSel ? statusSel.value : 'all';
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();

      const filtered = problemsData.filter(p => {
        const okLv = lv === 'all' || String(p.level) === lv;
        const okSrc = src === 'all' || p.sourceType === src;
        const okSt = st === 'all' || p.status === st;
        const t = (ar ? p.titleAr : p.titleEn).toLowerCase();
        const tp = (ar ? p.topicAr : p.topicEn).toLowerCase();
        const okQ = !q || t.includes(q) || tp.includes(q);
        return okLv && okSrc && okSt && okQ;
      });

      if (!tbody) return;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد مسائل مطابقة' : 'No matching problems'}</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map((p, idx) => `
        <tr>
          <td><strong>${ar ? p.titleAr : p.titleEn}</strong></td>
          <td><span class="prob-level-pill">${ar ? `المستوى ${p.level}` : `Level ${p.level}`}</span></td>
          <td>${ar ? p.topicAr : p.topicEn}</td>
          <td><span class="prob-source-pill">${ar ? p.sourceAr : p.sourceEn}</span></td>
          <td>${ar ? `${p.solved} طالب` : `${p.solved} students`}</td>
          <td><strong>${p.points}</strong></td>
          <td><span class="${p.status === 'published' ? 'pill-ok' : 'pill-warn'}">${p.status === 'published' ? (ar ? 'منشورة' : 'Published') : (ar ? 'مسودة' : 'Draft')}</span></td>
          <td class="prob-actions-cell">
            <button type="button" class="prob-action-link edit-prob-btn" data-idx="${idx}">${ar ? 'تعديل' : 'Edit'}</button>
            <span class="prob-action-dot">•</span>
            <button type="button" class="prob-action-link delete del-prob-btn" data-title="${ar ? p.titleAr : p.titleEn}">${ar ? 'حذف' : 'Delete'}</button>
          </td>
        </tr>
      `).join('');

      tbody.querySelectorAll('.edit-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => setActiveNav('add-problem'));
      });
      tbody.querySelectorAll('.del-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const title = btn.dataset.title;
          const pos = problemsData.findIndex(item => (ar ? item.titleAr : item.titleEn) === title);
          if (pos !== -1) {
            problemsData.splice(pos, 1);
            setProblemsStore(problemsData);
            renderProblemsRows();
          }
        });
      });
    }

    [levelSel, sourceSel, statusSel].forEach(el => {
      if (el) el.addEventListener('change', renderProblemsRows);
    });
    if (searchInput) searchInput.addEventListener('input', renderProblemsRows);

    renderProblemsRows();
  }

  if (pageKey === 'add-problem') {
    const backBtn = document.getElementById('backToProblemsBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => setActiveNav('problems'));
    }
    const fileInput = document.getElementById('problemFile');
    const solStatus = document.getElementById('solutionFileStatus');
    const refPreview = document.getElementById('referenceSolutionPreview');
    const studentOut = document.getElementById('sampleStudentOutput');
    const matchMode = document.getElementById('matchModeSelect');
    const testMatchBtn = document.getElementById('testMatchBtn');
    const matchBanner = document.getElementById('matchResultBanner');

    function normalizeText(str, mode) {
      let out = (str || '').replace(/\r\n/g, '\n');
      if (mode === 'trim') {
        out = out.split('\n').map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n').trim();
      } else if (mode === 'case-insensitive') {
        out = out.toLowerCase().split('\n').map(line => line.trim().replace(/\s+/g, ' ')).filter(Boolean).join('\n').trim();
      }
      return out;
    }

    if (fileInput) {
      fileInput.addEventListener('change', () => {
        if (!fileInput.files.length) return;
        const f = fileInput.files[0];
        if (solStatus) {
          solStatus.textContent = ar
            ? `ملف الحل المرفوع: ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB) — جاهز لمطابقة حل الطلبة`
            : `Uploaded solution file: ${f.name} (${Math.max(1, Math.round(f.size / 1024))} KB) — Ready to match student solutions`;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (refPreview && typeof reader.result === 'string') {
            refPreview.value = reader.result;
          }
        };
        reader.readAsText(f);
      });
    }

    if (testMatchBtn) {
      testMatchBtn.addEventListener('click', () => {
        if (!matchBanner) return;
        const mode = matchMode ? matchMode.value : 'trim';
        const refNorm = normalizeText(refPreview ? refPreview.value : '', mode);
        const stuNorm = normalizeText(studentOut ? studentOut.value : '', mode);
        matchBanner.style.display = 'block';
        if (!refNorm) {
          matchBanner.className = 'match-result-banner warn';
          matchBanner.textContent = ar ? 'يرجى رفع ملف الحل المرجعي أو إدخال محتواه أولاً.' : 'Please upload a reference solution file or enter its content first.';
          return;
        }
        if (refNorm === stuNorm) {
          matchBanner.className = 'match-result-banner ok';
          matchBanner.textContent = ar ? '✓ تطابق كامل (Accepted): حل الطالب مطابق لملف الحل المرجعي.' : '✓ Full Match (Accepted): Student output matches the reference solution file.';
        } else {
          matchBanner.className = 'match-result-banner err';
          matchBanner.textContent = ar ? '✕ عدم تطابق (Wrong Answer): حل الطالب مختلف عن ملف الحل المرجعي.' : '✕ Mismatch (Wrong Answer): Student output differs from the reference solution file.';
        }
      });
    }

    const form = document.getElementById('addProblemForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('problemTitle').value.trim();
        const subjectSelect = document.getElementById('problemSubject');
        const subjectVal = subjectSelect ? subjectSelect.value : 'programming-1';
        const subjectText = subjectSelect.options[subjectSelect.selectedIndex].text;
        const score = Number(document.getElementById('problemScore').value) || 100;
        const levelFromSubject = Number(subjectVal) || 1;
        const fileName = fileInput && fileInput.files.length ? fileInput.files[0].name : (ar ? 'بدون ملف حل' : 'No solution file');

        const currentProbs = getProblemsStore();
        currentProbs.unshift({
          id: 'prob-' + Date.now(),
          titleAr: title,
          titleEn: title,
          level: levelFromSubject,
          topicAr: subjectText,
          topicEn: subjectText,
          sourceType: 'topic',
          sourceAr: 'توبيك',
          sourceEn: 'Topic',
          solved: 0,
          points: score,
          status: 'published'
        });
        setProblemsStore(currentProbs);

        const msg = document.getElementById('problemSavedMsg');
        msg.textContent = ar
          ? `تم حفظ المسألة "${title}" في مادة (${subjectText}) بدرجة (${score}) — ملف الحل للمطابقة: ${fileName}`
          : `Saved problem "${title}" under (${subjectText}) with score (${score}) — Solution matcher file: ${fileName}`;
      });
    }
  }

  if (pageKey === 'permissions') {
    const permLabels = {
      problems: { ar: 'إدارة المسائل', en: 'Manage Problems' },
      bank: { ar: 'بنك الأسئلة', en: 'Question Bank' },
      topics: { ar: 'التوبيكس والمصادر', en: 'Topics & Resources' },
      students: { ar: 'عرض الطلبة', en: 'View Students' },
      contests: { ar: 'المسابقات', en: 'Contests' },
      notifications: { ar: 'الإشعارات', en: 'Notifications' },
      code: { ar: 'عرض الأكواد', en: 'View Code' },
      settings: { ar: 'الإعدادات', en: 'Settings' },
      reports: { ar: 'التقارير', en: 'Reports' },
      admins: { ar: 'إدارة الادمن', en: 'Manage Admins' }
    };

    const defaultAdmins = [
      {
        id: 'adm-1',
        email: 'omniaabden447@gmail.com',
        rank: 'معيد',
        scope: 'all',
        forceChange: false,
        permissions: ['problems', 'bank', 'students', 'contests', 'notifications', 'reports']
      },
      {
        id: 'adm-2',
        email: 'ta.cs2@batu.edu.eg',
        rank: 'معيد',
        scope: 'level-2',
        forceChange: true,
        permissions: ['problems', 'students', 'code']
      }
    ];

    function loadAdmins() {
      try {
        const raw = localStorage.getItem('judge_admins_list');
        if (!raw) return defaultAdmins.map(a => ({ ...a, permissions: [...a.permissions] }));
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : defaultAdmins.map(a => ({ ...a, permissions: [...a.permissions] }));
      } catch (_) {
        return defaultAdmins.map(a => ({ ...a, permissions: [...a.permissions] }));
      }
    }

    let adminsState = loadAdmins();

    function saveAdmins() {
      try {
        localStorage.setItem('judge_admins_list', JSON.stringify(adminsState));
      } catch (_) {}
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

    function renderAdminsList() {
      const listEl = document.getElementById('adminsPermissionsList');
      const countBadge = document.getElementById('adminsCountBadge');
      if (countBadge) {
        countBadge.textContent = ar ? `${adminsState.length} أدمن` : `${adminsState.length} Admins`;
      }
      if (!listEl) return;

      if (!adminsState.length) {
        listEl.innerHTML = `<p class="page-subtitle">${ar ? 'لا يوجد أدمن مضافون حالياً.' : 'No admins added yet.'}</p>`;
        return;
      }

      listEl.innerHTML = adminsState.map(adm => {
        const chipsHtml = adm.permissions.length
          ? adm.permissions.map(pKey => {
              const pName = (permLabels[pKey] && (ar ? permLabels[pKey].ar : permLabels[pKey].en)) || pKey;
              return `
                <span class="perm-chip">
                  <span>${pName}</span>
                  <button
                    type="button"
                    class="perm-remove-btn remove-perm-btn"
                    data-admin-id="${adm.id}"
                    data-perm-key="${pKey}"
                    title="${ar ? `إزالة صلاحية ${pName}` : `Remove ${pName}`}"
                    aria-label="${ar ? `إزالة صلاحية ${pName}` : `Remove ${pName}`}"
                  >×</button>
                </span>
              `;
            }).join('')
          : `<span class="field-hint">${ar ? 'لا توجد صلاحيات مفعّلة حالياً لهذا الحساب.' : 'No active permissions for this account.'}</span>`;

        return `
          <div class="admin-account-card" data-admin-id="${adm.id}">
            <div class="admin-account-top">
              <div>
                <strong>${adm.email}</strong>
                <div class="admin-account-meta">
                  ${ar ? `الصفة: ${adm.rank} • النطاق: ${getScopeText(adm.scope)} • الصلاحيات: ${adm.permissions.length}` : `Title: ${adm.rank} • Scope: ${getScopeText(adm.scope)} • Permissions: ${adm.permissions.length}`}
                </div>
              </div>
              <button type="button" class="btn-outline delete-admin-btn" data-admin-id="${adm.id}" style="color:var(--danger-text); border-color:var(--danger-text);">
                ${ar ? 'حذف الحساب' : 'Remove Admin'}
              </button>
            </div>
            <div class="admin-perms-wrap">${chipsHtml}</div>
          </div>
        `;
      }).join('');

      listEl.querySelectorAll('.remove-perm-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const adminId = btn.dataset.adminId;
          const permKey = btn.dataset.permKey;
          adminsState = adminsState.map(a => {
            if (a.id !== adminId) return a;
            return { ...a, permissions: a.permissions.filter(k => k !== permKey) };
          });
          saveAdmins();
          renderAdminsList();
          const msg = document.getElementById('adminCreateMsg');
          if (msg) {
            const pLabel = (permLabels[permKey] && (ar ? permLabels[permKey].ar : permLabels[permKey].en)) || permKey;
            msg.style.color = 'var(--primary)';
            msg.textContent = ar ? `تمت إزالة صلاحية (${pLabel}) بنجاح.` : `Removed permission (${pLabel}).`;
          }
        });
      });

      listEl.querySelectorAll('.delete-admin-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const adminId = btn.dataset.adminId;
          adminsState = adminsState.filter(a => a.id !== adminId);
          saveAdmins();
          renderAdminsList();
        });
      });
    }

    renderAdminsList();

    const adminForm = document.getElementById('newAdminForm');
    if (adminForm) {
      adminForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('adminEmail').value.trim();
        const msg = document.getElementById('adminCreateMsg');
        const rankSelect = document.getElementById('adminAcademicRank');
        const rankLabel = rankSelect ? rankSelect.options[rankSelect.selectedIndex].text : '';
        const scopeVal = document.getElementById('adminScope') ? document.getElementById('adminScope').value : 'all';
        const checked = Array.from(document.querySelectorAll('input[name="perm"]:checked')).map(cb => cb.value);
        const forceChange = document.getElementById('forcePassChange').checked;

        const newAdmin = {
          id: 'adm-' + Date.now(),
          email,
          rank: rankLabel,
          scope: scopeVal,
          forceChange,
          permissions: checked
        };

        adminsState.unshift(newAdmin);
        saveAdmins();
        renderAdminsList();

        msg.style.color = 'var(--primary)';
        msg.textContent = ar
          ? `تم تجهيز دعوة (${email}) بعدد (${checked.length}) صلاحيات. الشخص هيحط الباسورد بنفسه من رابط الدعوة.`
          : `Added admin (${email}) to the list with (${checked.length}) permissions.`;

        adminForm.reset();
      });
    }
  }

  if (pageKey === 'students') {
    const studentsData = [
      { rank: 1, nameAr: 'طالب (1)', nameEn: 'Student (1)', level: 3, points: 2150, lastAr: 'اليوم', lastEn: 'Today' },
      { rank: 2, nameAr: 'طالب (2)', nameEn: 'Student (2)', level: 2, points: 1640, lastAr: 'اليوم', lastEn: 'Today' },
      { rank: 3, nameAr: 'طالب (3)', nameEn: 'Student (3)', level: 2, points: 1240, lastAr: 'أمس', lastEn: 'Yesterday' },
      { rank: 4, nameAr: 'طالب (4)', nameEn: 'Student (4)', level: 1, points: 720, lastAr: 'من 3 أيام', lastEn: '3 days ago' },
      { rank: 5, nameAr: 'طالب (5)', nameEn: 'Student (5)', level: 1, points: 560, lastAr: 'من 5 أيام', lastEn: '5 days ago' }
    ];

    let selectedLevel = 'all';
    const searchInput = document.getElementById('studentSearchInput');
    const tbody = document.getElementById('studentsTableBody');
    const countVal = document.getElementById('studentsCountVal');
    const avgVal = document.getElementById('studentsAvgVal');
    const filterBtns = document.querySelectorAll('.level-filter-btn');

    function renderStudentsRows() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const filtered = studentsData.filter(s => {
        const levelOk = selectedLevel === 'all' || String(s.level) === selectedLevel;
        const label = (ar ? s.nameAr : s.nameEn).toLowerCase();
        const searchOk = !q || label.includes(q) || String(s.rank).includes(q);
        return levelOk && searchOk;
      });

      if (countVal) countVal.textContent = String(filtered.length);
      if (avgVal) {
        if (!filtered.length) {
          avgVal.textContent = '0';
        } else {
          const sum = filtered.reduce((acc, item) => acc + item.points, 0);
          avgVal.textContent = Math.round(sum / filtered.length).toLocaleString();
        }
      }

      if (!tbody) return;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد نتائج مطابقة' : 'No matching students'}</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(s => `
        <tr>
          <td>${s.rank}</td>
          <td><strong>${ar ? s.nameAr : s.nameEn}</strong></td>
          <td><span class="level-circle-badge">${s.level}</span></td>
          <td>${s.points.toLocaleString()}</td>
          <td class="last-activity-cell">${ar ? s.lastAr : s.lastEn}</td>
        </tr>
      `).join('');
    }

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        selectedLevel = btn.dataset.level;
        filterBtns.forEach(b => b.classList.toggle('active', b === btn));
        renderStudentsRows();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', renderStudentsRows);
    }

    renderStudentsRows();
  }

  if (pageKey === 'notifications') {
    const notifForm = document.getElementById('newNotifForm');
    const notifList = document.getElementById('notifHistoryList');
    const statusMsg = document.getElementById('notifStatusMsg');

    if (notifForm && notifList) {
      notifForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const audSelect = document.getElementById('notifAudience');
        const audLabel = audSelect ? audSelect.options[audSelect.selectedIndex].text : '';
        const audVal = audSelect ? audSelect.value : 'all';
        const title = document.getElementById('notifTitle').value.trim();
        const message = document.getElementById('notifMessage').value.trim();
        const link = (document.getElementById('notifLink').value || '').trim();

        const badgeClass = audVal === 'all' ? 'pill-ok' : 'pill-warn';
        const row = document.createElement('div');
        row.className = 'notif-history-row';
        row.innerHTML = `
          <div>
            <strong>${title}</strong>
            <div class="notif-meta">${message}${link ? ` • ${link}` : ''}</div>
          </div>
          <span class="${badgeClass}">${audLabel}</span>
        `;
        notifList.prepend(row);
        if (statusMsg) {
          statusMsg.textContent = ar
            ? `تم إرسال الإشعار "${title}" إلى (${audLabel}).`
            : `Sent notification "${title}" to (${audLabel}).`;
        }
        notifForm.reset();
      });
    }
  }

  if (pageKey === 'question-bank') {
    const defaultBankQuestions = [
      {
        id: 'qb-1',
        titleAr: 'Watermelon — تقسيم البطيخة إلى جزأين زوجيين (CF 4A)',
        titleEn: 'Watermelon — Split into two even parts (CF 4A)',
        platform: 'Codeforces',
        type: 'placement',
        level: 1,
        summaryAr: 'شرط الإجابة YES: أن يكون الوزن عدداً زوجياً أكبر من 2 (w > 2 && w % 2 == 0).',
        summaryEn: 'Answer is YES iff weight is even and strictly greater than 2.'
      },
      {
        id: 'qb-2',
        titleAr: 'Way Too Long Words — اختصار الكلمات الطويلة (CF 71A)',
        titleEn: 'Way Too Long Words — Abbreviation rule (CF 71A)',
        platform: 'Codeforces',
        type: 'mcq',
        level: 1,
        summaryAr: 'إذا زاد الطول عن 10 نطبع أول حرف + (الطول - 2) + آخر حرف.',
        summaryEn: 'If length > 10, output first char + (len - 2) + last char.'
      },
      {
        id: 'qb-3',
        titleAr: 'Two Sum — إيجاد زوج عناصر مجموعهما يساوي Target (LC #1)',
        titleEn: 'Two Sum — Find pair summing to target (LC #1)',
        platform: 'LeetCode',
        type: 'mcq',
        level: 1,
        summaryAr: 'استخدام Hash Map يحقق تعقيداً زمنياً O(n) بدلاً من O(n²).',
        summaryEn: 'Hash Map lookup achieves O(n) time instead of O(n²).'
      },
      {
        id: 'qb-4',
        titleAr: 'Valid Parentheses — التحقق من توازن الأقواس (LC #20)',
        titleEn: 'Valid Parentheses — Balanced brackets check (LC #20)',
        platform: 'LeetCode',
        type: 'mcq',
        level: 1,
        summaryAr: 'بنية البيانات الأنسب للتحقق من توازن الأقواس المتداخلة هي Stack.',
        summaryEn: 'Best data structure for matching nested brackets: Stack.'
      },
      {
        id: 'qb-5',
        titleAr: 'Missing Number — إيجاد الرقم المفقود من 1 إلى n (CSES)',
        titleEn: 'Missing Number — Find missing integer in 1..n (CSES)',
        platform: 'CSES',
        type: 'placement',
        level: 1,
        summaryAr: 'المجموع الحسابي n*(n+1)/2 ناقص مجموع العناصر، أو XOR لكل الأرقام.',
        summaryEn: 'Use arithmetic sum n*(n+1)/2 minus array sum, or XOR.'
      },
      {
        id: 'qb-6',
        titleAr: 'Binary Search — ما هو التعقيد الزمني للبحث الثنائي في مصفوفة مرتبة؟',
        titleEn: 'Binary Search — Worst-case time complexity on sorted array?',
        platform: 'GeeksforGeeks',
        type: 'mcq',
        level: 2,
        summaryAr: 'O(log n) لأن مساحة البحث تُقسم إلى النصف في كل خطوة.',
        summaryEn: 'O(log n) because the search interval halves at each step.'
      },
      {
        id: 'qb-7',
        titleAr: 'Coin Combinations I — عدد طرق تكوين المجموع بالبرمجة الديناميكية (CSES)',
        titleEn: 'Coin Combinations I — Count ways to make sum via DP (CSES)',
        platform: 'CSES',
        type: 'mcq',
        level: 2,
        summaryAr: 'dp[x] = مجموع dp[x - c] لجميع العملات c بحيث x >= c (mod 10⁹+7).',
        summaryEn: 'dp[x] = sum of dp[x - c] over coins c with x >= c (mod 10⁹+7).'
      },
      {
        id: 'qb-8',
        titleAr: 'Maximum Subarray — خوارزمية Kadane لأكبر مجموع جزئي (LC #53)',
        titleEn: 'Maximum Subarray — Kadane algorithm (LC #53)',
        platform: 'LeetCode',
        type: 'placement',
        level: 2,
        summaryAr: 'نحدّث currSum = max(x, currSum + x) وbestSum = max(bestSum, currSum) في O(n).',
        summaryEn: 'Update currSum = max(x, currSum + x) and bestSum in O(n) time.'
      },
      {
        id: 'qb-9',
        titleAr: 'BFS vs DFS — متى يضمن BFS أقصر مسار في الرسم البياني؟',
        titleEn: 'BFS vs DFS — When does BFS guarantee shortest path?',
        platform: 'HackerRank',
        type: 'mcq',
        level: 3,
        summaryAr: 'في الرسوم غير الموزونة (Unweighted Graphs) أو ذات الأوزان المتساوية.',
        summaryEn: 'In unweighted graphs (or equal positive edge weights).'
      },
      {
        id: 'qb-10',
        titleAr: 'Shortest Routes I — أقصر مسار من مصدر واحد بأوزان موجبة (CSES / Dijkstra)',
        titleEn: 'Shortest Routes I — Single-source shortest path with positive weights',
        platform: 'GeeksforGeeks',
        type: 'mcq',
        level: 3,
        summaryAr: 'خوارزمية Dijkstra باستخدام Min-Heap في O((V + E) log V).',
        summaryEn: 'Dijkstra algorithm with a Min-Heap runs in O((V + E) log V).'
      }
    ];

    function loadBankStore() {
      return readJsonStorage('judge_question_bank_v26', defaultBankQuestions);
    }

    function saveBankStore(list) {
      writeJsonStorage('judge_question_bank_v26', list);
    }

    let bankItems = loadBankStore();

    const toggleAddBtn = document.getElementById('toggleAddBankQBtn');
    const addPanel = document.getElementById('addBankQuestionPanel');
    const addForm = document.getElementById('addBankQuestionForm');
    const savedMsg = document.getElementById('qbSavedMsg');
    const platSel = document.getElementById('qbPlatformFilter');
    const typeSel = document.getElementById('qbTypeFilter');
    const lvlSel = document.getElementById('qbLevelFilter');
    const searchInp = document.getElementById('qbSearchInput');
    const tbody = document.getElementById('questionBankTableBody');

    if (toggleAddBtn && addPanel) {
      toggleAddBtn.addEventListener('click', () => {
        addPanel.style.display = addPanel.style.display === 'none' ? 'block' : 'none';
      });
    }

    function typeLabel(t) {
      if (t === 'mcq') return ar ? 'اختيار من متعدد' : 'MCQ';
      if (t === 'placement') return ar ? 'كويز تحديد المستوى' : 'Placement Quiz';
      return ar ? 'مسألة برمجية' : 'Coding';
    }

    function updateBankStats() {
      const totalEl = document.getElementById('qbTotalCount');
      const mcqEl = document.getElementById('qbMcqCount');
      const placementEl = document.getElementById('qbPlacementCount');

      const total = bankItems.length;
      const mcq = bankItems.filter(x => x.type === 'mcq').length;
      const placement = bankItems.filter(x => x.type === 'placement').length;

      if (totalEl) totalEl.textContent = String(total);
      if (mcqEl) mcqEl.textContent = String(mcq);
      if (placementEl) placementEl.textContent = String(placement);
    }

    function renderBankTable() {
      updateBankStats();
      const pVal = platSel ? platSel.value : 'all';
      const tVal = typeSel ? typeSel.value : 'all';
      const lVal = lvlSel ? lvlSel.value : 'all';
      const q = (searchInp ? searchInp.value : '').trim().toLowerCase();

      const filtered = bankItems.filter(item => {
        const okP = pVal === 'all' || item.platform === pVal;
        const okT = tVal === 'all' || item.type === tVal;
        const okL = lVal === 'all' || String(item.level) === lVal;
        const title = (ar ? (item.titleAr || item.titleEn) : (item.titleEn || item.titleAr)).toLowerCase();
        const summ = (ar ? (item.summaryAr || item.summaryEn) : (item.summaryEn || item.summaryAr)).toLowerCase();
        const plat = (item.platform || '').toLowerCase();
        const okQ = !q || title.includes(q) || summ.includes(q) || plat.includes(q);
        return okP && okT && okL && okQ;
      });

      if (!tbody) return;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد أسئلة مطابقة للفلتر الحالي.' : 'No questions match the current filter.'}</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(item => {
        const title = ar ? (item.titleAr || item.titleEn) : (item.titleEn || item.titleAr);
        const summ = ar ? (item.summaryAr || item.summaryEn) : (item.summaryEn || item.summaryAr);
        return `
          <tr>
            <td><strong>${title}</strong></td>
            <td><span class="prob-source-pill">${item.platform}</span></td>
            <td><span class="${item.type === 'placement' ? 'pill-ok' : 'pill-warn'}">${typeLabel(item.type)}</span></td>
            <td><span class="prob-level-pill">${ar ? `المستوى ${item.level}` : `Level ${item.level}`}</span></td>
            <td style="max-width:340px;">${summ}</td>
            <td class="prob-actions-cell">
              <button type="button" class="prob-action-link delete qb-del-btn" data-id="${item.id}">${ar ? 'حذف' : 'Delete'}</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('.qb-del-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.id;
          bankItems = bankItems.filter(x => x.id !== targetId);
          saveBankStore(bankItems);
          renderBankTable();
        });
      });
    }

    if (addForm) {
      addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('qbTitleInput').value.trim();
        const platform = document.getElementById('qbPlatformSelect').value;
        const type = document.getElementById('qbTypeSelect').value;
        const level = Number(document.getElementById('qbLevelSelect').value) || 1;
        const details = document.getElementById('qbDetailsInput').value.trim();

        bankItems.unshift({
          id: 'qb-' + Date.now(),
          titleAr: title,
          titleEn: title,
          platform,
          type,
          level,
          summaryAr: details,
          summaryEn: details
        });
        saveBankStore(bankItems);
        renderBankTable();
        if (savedMsg) {
          savedMsg.textContent = ar ? `تمت إضافة السؤال من (${platform}) إلى بنك الأسئلة.` : `Added question from (${platform}) to Question Bank.`;
        }
        addForm.reset();
      });
    }

    [platSel, typeSel, lvlSel].forEach(el => {
      if (el) el.addEventListener('change', renderBankTable);
    });
    if (searchInp) searchInp.addEventListener('input', renderBankTable);

    renderBankTable();
  }

  if (pageKey === 'contests') {
    const toggleBtn = document.getElementById('toggleCreateContestBtn');
    const createPanel = document.getElementById('createContestPanel');
    const contestForm = document.getElementById('newContestForm');
    const cardsList = document.getElementById('contestsCardsList');
    const savedMsg = document.getElementById('contestSavedMsg');

    if (toggleBtn && createPanel) {
      toggleBtn.addEventListener('click', () => {
        createPanel.style.display = createPanel.style.display === 'none' ? 'block' : 'none';
      });
    }

    let editingContestId = null;

    function renderContestsCards() {
      if (!cardsList) return;
      const list = getContestsStore();
      if (!list.length) {
        cardsList.innerHTML = `<div class="panel"><p class="page-subtitle" style="margin:0;">${ar ? 'لا توجد مسابقات مضافة حالياً. اضغط على «+ مسابقة جديدة» لإضافة مسابقة.' : 'No contests added yet. Click "+ New Contest" to create one.'}</p></div>`;
        return;
      }

      cardsList.innerHTML = list.map((c, idx) => {
        const displayTitle = ar ? (c.title || c.titleEn) : (c.titleEn || c.title);
        const isActive = c.status === 'active' || (idx === 0 && !c.status);
        const badgeText = isActive ? (ar ? 'نشطة' : 'Active') : (ar ? 'قادمة' : 'Upcoming');
        const regNum = Number(c.registered) || 0;
        const partNum = Number(c.participants) || 0;
        const maxRef = Math.max(10, regNum, partNum);
        const partPct = Math.min(100, Math.max(8, Math.round((partNum / maxRef) * 100)));
        const regPct = Math.min(100, Math.max(8, Math.round((regNum / maxRef) * 100)));

        const isEditing = editingContestId === c.id;

        return `
          <article class="panel contest-hero-card" data-contest-id="${c.id}">
            <div class="contest-hero-top">
              <div>
                <h3 class="contest-hero-title">${displayTitle}</h3>
                <p class="contest-hero-meta">${c.date} • ${c.time} • ${c.level}</p>
              </div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="${isActive ? 'pill-ok' : 'pill-warn'}">${badgeText}</span>
                <button type="button" class="btn-outline edit-contest-btn" data-id="${c.id}">${ar ? 'تعديل المسابقة' : 'Edit Contest'}</button>
                <button type="button" class="btn-outline delete-contest-btn" data-id="${c.id}" style="color:var(--danger-text); border-color:var(--danger-text);">${ar ? 'حذف' : 'Delete'}</button>
              </div>
            </div>
            <div class="contest-metrics-grid">
              <div class="contest-metric-box">
                <span class="contest-metric-label">${ar ? 'المشاركون' : 'Participants'}</span>
                <strong class="contest-metric-val">[${partNum}]</strong>
                <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:${partPct}%;"></div></div>
              </div>
              <div class="contest-metric-box">
                <span class="contest-metric-label">${ar ? 'الطلبة المسجلون' : 'Registered Students'}</span>
                <strong class="contest-metric-val">[${regNum}]</strong>
                <div class="rep-lang-track"><div class="rep-lang-fill striped" style="width:${regPct}%;"></div></div>
              </div>
            </div>

            ${isEditing ? `
              <form class="form-grid inline-edit-contest-form" data-id="${c.id}" style="margin-top:14px; padding-top:14px; border-top:1px solid var(--border);">
                <div class="form-group">
                  <label>${ar ? 'اسم المسابقة' : 'Contest Name'}</label>
                  <input type="text" class="edit-cnt-title" value="${displayTitle.replace(/"/g, '&quot;')}" required />
                </div>
                <div class="form-group">
                  <label>${ar ? 'المستوى' : 'Level'}</label>
                  <select class="edit-cnt-level">
                    <option value="المستوى 1" ${c.level === 'المستوى 1' ? 'selected' : ''}>${ar ? 'المستوى 1' : 'Level 1'}</option>
                    <option value="المستوى 2" ${c.level === 'المستوى 2' ? 'selected' : ''}>${ar ? 'المستوى 2' : 'Level 2'}</option>
                    <option value="المستوى 3" ${c.level === 'المستوى 3' ? 'selected' : ''}>${ar ? 'المستوى 3' : 'Level 3'}</option>
                    <option value="المستوى 4" ${c.level === 'المستوى 4' ? 'selected' : ''}>${ar ? 'المستوى 4' : 'Level 4'}</option>
                    <option value="كل المستويات" ${c.level === 'كل المستويات' ? 'selected' : ''}>${ar ? 'كل المستويات' : 'All Levels'}</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>${ar ? 'الطلبة المسجلون' : 'Registered Students'}</label>
                  <input type="number" min="0" class="edit-cnt-reg" value="${regNum}" required />
                </div>
                <div class="form-group">
                  <label>${ar ? 'المشاركون' : 'Participants'}</label>
                  <input type="number" min="0" class="edit-cnt-part" value="${partNum}" required />
                </div>
                <div class="form-group">
                  <label>${ar ? 'التاريخ' : 'Date'}</label>
                  <input type="text" class="edit-cnt-date" value="${String(c.date || '').replace(/"/g, '&quot;')}" required />
                </div>
                <div class="form-group">
                  <label>${ar ? 'الوقت والمدة' : 'Time'}</label>
                  <input type="text" class="edit-cnt-time" value="${String(c.time || '').replace(/"/g, '&quot;')}" required />
                </div>
                <div class="form-group">
                  <label>${ar ? 'الحالة' : 'Status'}</label>
                  <select class="edit-cnt-status">
                    <option value="active" ${isActive ? 'selected' : ''}>${ar ? 'نشطة' : 'Active'}</option>
                    <option value="upcoming" ${!isActive ? 'selected' : ''}>${ar ? 'قادمة' : 'Upcoming'}</option>
                  </select>
                </div>
                <div class="form-group" style="justify-content:flex-end; flex-direction:row; align-items:flex-end; gap:8px;">
                  <button type="submit" class="btn-primary">${ar ? 'حفظ التعديلات' : 'Save Changes'}</button>
                  <button type="button" class="btn-outline cancel-edit-contest-btn">${ar ? 'إلغاء' : 'Cancel'}</button>
                </div>
              </form>
            ` : ''}
          </article>
        `;
      }).join('');

      cardsList.querySelectorAll('.edit-contest-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          editingContestId = editingContestId === btn.dataset.id ? null : btn.dataset.id;
          renderContestsCards();
        });
      });

      cardsList.querySelectorAll('.cancel-edit-contest-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          editingContestId = null;
          renderContestsCards();
        });
      });

      cardsList.querySelectorAll('.delete-contest-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const targetId = btn.dataset.id;
          const updated = getContestsStore().filter(item => item.id !== targetId);
          setContestsStore(updated);
          if (editingContestId === targetId) editingContestId = null;
          renderContestsCards();
          if (savedMsg) {
            savedMsg.textContent = ar ? 'تم حذف المسابقة وتحديث الإحصائيات.' : 'Contest deleted and statistics updated.';
          }
        });
      });

      cardsList.querySelectorAll('.inline-edit-contest-form').forEach(formEl => {
        formEl.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const targetId = formEl.dataset.id;
          const newTitle = formEl.querySelector('.edit-cnt-title').value.trim();
          const newLevel = formEl.querySelector('.edit-cnt-level').value;
          const newReg = Number(formEl.querySelector('.edit-cnt-reg').value) || 0;
          const newPart = Number(formEl.querySelector('.edit-cnt-part').value) || 0;
          const newDate = formEl.querySelector('.edit-cnt-date').value.trim();
          const newTime = formEl.querySelector('.edit-cnt-time').value.trim();
          const newStatus = formEl.querySelector('.edit-cnt-status').value;

          const updatedList = getContestsStore().map(item => {
            if (item.id !== targetId) return item;
            return {
              ...item,
              title: newTitle,
              titleEn: newTitle,
              level: newLevel,
              registered: newReg,
              participants: newPart,
              date: newDate,
              time: newTime,
              status: newStatus
            };
          });

          setContestsStore(updatedList);
          editingContestId = null;
          renderContestsCards();
          if (savedMsg) {
            savedMsg.textContent = ar
              ? `تم تحديث "${newTitle}" (المسجلون: ${newReg}، المشاركون: ${newPart}).`
              : `Updated "${newTitle}" (Registered: ${newReg}, Participants: ${newPart}).`;
          }
        });
      });
    }

    renderContestsCards();

    if (contestForm && cardsList) {
      contestForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('contestTitle').value.trim();
        const level = document.getElementById('contestLevel').value;
        const date = document.getElementById('contestDate').value;
        const time = document.getElementById('contestTime').value;
        const reg = Number(document.getElementById('contestRegistered').value) || 0;
        const part = Number(document.getElementById('contestParticipants').value) || 0;

        const currentContests = getContestsStore();
        currentContests.unshift({
          id: 'cnt-' + Date.now(),
          title,
          titleEn: title,
          level,
          date,
          time,
          registered: reg,
          participants: part,
          status: 'active'
        });
        setContestsStore(currentContests);
        renderContestsCards();

        if (savedMsg) {
          savedMsg.textContent = ar ? `تمت إضافة المسابقة "${title}".` : `Added contest "${title}".`;
        }
        contestForm.reset();
      });
    }

    const openContestProbBtn = document.getElementById('openAddContestProblemBtn');
    if (openContestProbBtn) {
      openContestProbBtn.addEventListener('click', () => setActiveNav('add-problem'));
    }

    let contestProblemsData = getProblemsStore();

    const cLevelSel = document.getElementById('contestProbLevelFilter');
    const cSourceSel = document.getElementById('contestProbSourceFilter');
    const cStatusSel = document.getElementById('contestProbStatusFilter');
    const cSearchInput = document.getElementById('contestProbSearchInput');
    const cTbody = document.getElementById('contestProblemsTableBody');

    function renderContestProblemsRows() {
      const lv = cLevelSel ? cLevelSel.value : 'all';
      const src = cSourceSel ? cSourceSel.value : 'all';
      const st = cStatusSel ? cStatusSel.value : 'all';
      const q = (cSearchInput ? cSearchInput.value : '').trim().toLowerCase();

      const filtered = contestProblemsData.filter(p => {
        const okLv = lv === 'all' || String(p.level) === lv;
        const okSrc = src === 'all' || p.sourceType === src;
        const okSt = st === 'all' || p.status === st;
        const t = (ar ? p.titleAr : p.titleEn).toLowerCase();
        const tp = (ar ? p.topicAr : p.topicEn).toLowerCase();
        const okQ = !q || t.includes(q) || tp.includes(q);
        return okLv && okSrc && okSt && okQ;
      });

      if (!cTbody) return;
      if (!filtered.length) {
        cTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">${ar ? 'لا توجد مسائل مطابقة' : 'No matching problems'}</td></tr>`;
        return;
      }

      cTbody.innerHTML = filtered.map((p, idx) => `
        <tr>
          <td><strong>${ar ? p.titleAr : p.titleEn}</strong></td>
          <td><span class="prob-level-pill">${ar ? `المستوى ${p.level}` : `Level ${p.level}`}</span></td>
          <td>${ar ? p.topicAr : p.topicEn}</td>
          <td><span class="prob-source-pill">${ar ? p.sourceAr : p.sourceEn}</span></td>
          <td>${ar ? `${p.solved} طالب` : `${p.solved} students`}</td>
          <td><strong>${p.points}</strong></td>
          <td><span class="${p.status === 'published' ? 'pill-ok' : 'pill-warn'}">${p.status === 'published' ? (ar ? 'منشورة' : 'Published') : (ar ? 'مسودة' : 'Draft')}</span></td>
          <td class="prob-actions-cell">
            <button type="button" class="prob-action-link c-edit-prob-btn" data-title="${ar ? p.titleAr : p.titleEn}">${ar ? 'تعديل' : 'Edit'}</button>
            <span class="prob-action-dot">•</span>
            <button type="button" class="prob-action-link delete c-del-prob-btn" data-title="${ar ? p.titleAr : p.titleEn}">${ar ? 'حذف' : 'Delete'}</button>
          </td>
        </tr>
      `).join('');

      cTbody.querySelectorAll('.c-edit-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const title = btn.dataset.title;
          const target = contestProblemsData.find(item => (ar ? item.titleAr : item.titleEn) === title);
          if (!target) return;
          const nextSolved = prompt(ar ? `عدد الطلبة الذين حلّوا "${title}":` : `Solved count for "${title}":`, String(target.solved ?? 0));
          if (nextSolved === null) return;
          const nextPoints = prompt(ar ? `النقاط لـ "${title}":` : `Points for "${title}":`, String(target.points ?? 100));
          if (nextPoints === null) return;
          target.solved = Math.max(0, Number(nextSolved) || 0);
          target.points = Math.max(0, Number(nextPoints) || 0);
          setProblemsStore(contestProblemsData);
          renderContestProblemsRows();
        });
      });
      cTbody.querySelectorAll('.c-del-prob-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const title = btn.dataset.title;
          const pos = contestProblemsData.findIndex(item => (ar ? item.titleAr : item.titleEn) === title);
          if (pos !== -1) {
            contestProblemsData.splice(pos, 1);
            setProblemsStore(contestProblemsData);
            renderContestProblemsRows();
          }
        });
      });
    }

    [cLevelSel, cSourceSel, cStatusSel].forEach(el => {
      if (el) el.addEventListener('change', renderContestProblemsRows);
    });
    if (cSearchInput) cSearchInput.addEventListener('input', renderContestProblemsRows);

    renderContestProblemsRows();
  }

  if (pageKey === 'college-settings') {
    const topSaveBtn = document.getElementById('topSaveSettingsBtn');
    if (topSaveBtn) {
      topSaveBtn.addEventListener('click', () => {
        alert(ar ? 'تم حفظ إعدادات الكلية بنجاح.' : 'College settings saved successfully.');
      });
    }

    const qFile = document.getElementById('quizQuestionsFile');
    const qFileInfo = document.getElementById('quizQuestionsFileInfo');
    const sFile = document.getElementById('quizSolutionFile');
    const sFileInfo = document.getElementById('quizSolutionFileInfo');

    if (qFile && qFileInfo) {
      qFile.addEventListener('change', () => {
        qFileInfo.textContent = qFile.files.length
          ? (ar ? `ملف الأسئلة: ${qFile.files[0].name}` : `Questions file: ${qFile.files[0].name}`)
          : (ar ? 'لم يتم اختيار ملف أسئلة بعد.' : 'No questions file selected yet.');
      });
    }

    if (sFile && sFileInfo) {
      sFile.addEventListener('change', () => {
        sFileInfo.textContent = sFile.files.length
          ? (ar ? `ملف الحل: ${sFile.files[0].name}` : `Solution file: ${sFile.files[0].name}`)
          : (ar ? 'لم يتم اختيار ملف حل بعد.' : 'No solution file selected yet.');
      });
    }

    const quizForm = document.getElementById('collegeQuizForm');
    const quizList = document.getElementById('quizCreatedList');
    const quizBanner = document.getElementById('quizSavedBanner');

    if (quizForm && quizList) {
      quizForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('quizTitle').value.trim();
        const levelSel = document.getElementById('quizTargetLevel');
        const levelVal = levelSel.value;
        const levelLabel = levelSel.options[levelSel.selectedIndex].text;
        const totalGrade = document.getElementById('quizTotalGrade').value;
        const passPercent = document.getElementById('quizPassPercent').value;
        const qScore = document.getElementById('quizQuestionScore').value;
        const ansSel = document.getElementById('quizAnswerType');
        const ansLabel = ansSel.options[ansSel.selectedIndex].text;

        const qName = qFile && qFile.files.length ? qFile.files[0].name : (ar ? 'بدون ملف أسئلة' : 'No questions file');
        const sName = sFile && sFile.files.length ? sFile.files[0].name : (ar ? 'بدون ملف حل' : 'No solution file');

        const item = document.createElement('div');
        item.className = 'quiz-created-item';
        item.innerHTML = `
          <div>
            <strong>${title}</strong>
            <div class="notif-meta">${ar
              ? `${levelLabel} • الدرجة: ${totalGrade} • درجة السؤال: ${qScore} • نسبة النجاح: ${passPercent}% • النوع: ${ansLabel} • الأسئلة: ${qName} • الحل: ${sName}`
              : `${levelLabel} • Grade: ${totalGrade} • Per Question: ${qScore} • Pass: ${passPercent}% • Type: ${ansLabel} • Questions: ${qName} • Solution: ${sName}`
            }</div>
          </div>
          <span class="${levelVal === 'all' ? 'pill-ok' : 'pill-warn'}">${levelLabel}</span>
        `;
        quizList.appendChild(item);
        if (quizBanner) {
          quizBanner.textContent = ar
            ? `تم حفظ الكويز "${title}" (${levelLabel}) بنجاح.`
            : `Saved quiz "${title}" (${levelLabel}).`;
        }
        quizForm.reset();
        if (qFileInfo) qFileInfo.textContent = ar ? 'لم يتم اختيار ملف أسئلة بعد.' : 'No questions file selected yet.';
        if (sFileInfo) sFileInfo.textContent = ar ? 'لم يتم اختيار ملف حل بعد.' : 'No solution file selected yet.';
      });
    }
  }
}

function applyLanguage() {
  const dict = i18n[currentLang];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  langText.textContent = dict.langText;

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });

  renderPage(currentPage);
  localStorage.setItem('judge_lang', currentLang);
}

function setActiveNav(pageKey) {
  currentPage = pageKey;
  if (!standalonePage) {
    localStorage.setItem('judge_page', pageKey);
  }
  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.page === pageKey);
  });
  renderPage(pageKey);
}

themeToggle.addEventListener('click', () => {
  currentDark = !currentDark;
  applyTheme();
});

langBtn.addEventListener('click', () => {
  currentLang = currentLang === 'ar' ? 'en' : 'ar';
  applyLanguage();
});

navItems.forEach(item => {
  item.addEventListener('click', (e) => {
    if (standalonePage) return;
    e.preventDefault();
    setActiveNav(item.dataset.page);
  });
});

loadLive().finally(() => {
  applyTheme();
  applyLanguage();
  setActiveNav(currentPage);
});

const sidebarLogoutBtn = document.getElementById('sidebarLogoutBtn');
if (sidebarLogoutBtn) {
  sidebarLogoutBtn.addEventListener('click', () => {
    fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'same-origin', headers: { 'x-csrf-token': LIVE.csrf } })
      .finally(() => location.replace('/admin/login-page/'));
  });
}
