const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const { ensureLocalDb, writeLocalDb, hashPassword, verifyPassword } = require('./db');
const { detectLanguageFromFilename, judgeSubmission } = require('./judge');

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = path.join(__dirname, '..');
const CHALLENGE_SECRET = process.env.CHALLENGE_SECRET || crypto.randomBytes(32).toString('hex');

function createBotChallenge() {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  const exp = Date.now() + 5 * 60 * 1000;
  const payload = `${a + b}.${exp}`;
  const sig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(payload).digest('hex');
  return {
    question: `${a} + ${b} = ?`,
    token: `${payload}.${sig}`
  };
}

function verifyBotChallenge(token, answer) {
  if (!token || answer === undefined || answer === null || String(answer).trim() === '') return false;
  const parts = String(token).split('.');
  if (parts.length !== 3) return false;
  const [sumStr, expStr, sig] = parts;
  if (Date.now() > Number(expStr)) return false;
  const expectedSig = crypto.createHmac('sha256', CHALLENGE_SECRET).update(`${sumStr}.${expStr}`).digest('hex');
  if (sig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return false;
  return Number(String(answer).trim()) === Number(sumStr);
}

function cookieFlags(req) {
  const isHttps = req.headers['x-forwarded-proto'] === 'https';
  return `Path=/; HttpOnly; SameSite=Lax${isHttps ? '; Secure' : ''}`;
}

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) process.env[key] = val;
    }
  } catch (_) {}
}
loadEnvFile();

async function callAbliteratorAI(messages, { temperature = 0.2, maxTokens = 180 } = {}) {
  const aiKey = process.env.ABLITERATOR_API_KEY || process.env.AI_API_KEY;
  if (!aiKey) return null;
  try {
    const baseUrl = (process.env.AI_BASE_URL || 'https://abliterator.ai/v1').replace(/\/+$/, '');
    const resp = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiKey}`
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'deepseek-v4.1-flash-abliterated',
        messages,
        temperature,
        max_tokens: maxTokens
      })
    });
    if (!resp.ok) return null;
    const json = await resp.json();
    return json.choices?.[0]?.message?.content?.trim() || null;
  } catch (_) {
    return null;
  }
}

function getContestStartMs(contest) {
  if (contest?.startAtIso) {
    const isoMs = Date.parse(contest.startAtIso);
    if (!Number.isNaN(isoMs)) return isoMs;
  }
  const d = contest?.startDate || contest?.date;
  if (!d) return null;
  const t = contest?.startTime || contest?.time || '00:00';
  const ms = Date.parse(`${d}T${t}:00+02:00`);
  return Number.isNaN(ms) ? null : ms;
}

function getContestEndMs(contest) {
  if (contest?.endAtIso) {
    const isoMs = Date.parse(contest.endAtIso);
    if (!Number.isNaN(isoMs)) return isoMs;
  }
  const d = contest?.endDate || contest?.date;
  const t = contest?.endTime || '';
  if (!d || !t) return null;
  const ms = Date.parse(`${d}T${t}:00+02:00`);
  return Number.isNaN(ms) ? null : ms;
}

function getContestFreezeMs(contest) {
  if (contest?.freezeAtIso) {
    const isoMs = Date.parse(contest.freezeAtIso);
    if (!Number.isNaN(isoMs)) return isoMs;
  }
  const d = contest?.endDate || contest?.date || contest?.startDate;
  const t = contest?.freezeTime || '';
  if (!d || !t) return null;
  const ms = Date.parse(`${d}T${t}:00+02:00`);
  return Number.isNaN(ms) ? null : ms;
}

function checkAndNotifyStartedContests(db, tgSender) {
  if (!db || !Array.isArray(db.contests)) return false;
  const now = Date.now();
  let changed = false;
  for (const c of db.contests) {
    if (c.status !== 'open') continue;
    const sMs = getContestStartMs(c);
    const eMs = getContestEndMs(c);
    const fMs = getContestFreezeMs(c);

    if (!c.startNotified && sMs !== null && now >= sMs && (eMs === null || now < eMs)) {
      c.startNotified = true;
      changed = true;
      const startNtf = {
        id: 'ntf-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        kind: 'auto',
        source: 'contests',
        senderName: '',
        title: `بدأت مسابقة: ${c.title}`,
        titleEn: `Contest Started: ${c.title}`,
        message: `بدأت مسابقة "${c.title}" الآن! يمكنك الدخول وحل المسائل.`,
        messageEn: `Contest "${c.title}" has started! You can enter and solve problems now.`,
        audience: c.level || 'كل الطلبة',
        audienceEn: c.level || 'All Students',
        timeAr: 'الآن',
        timeEn: 'Just now',
        createdAt: new Date().toISOString(),
        status: 'sent'
      };
      db.notifications = db.notifications || [];
      db.notifications.unshift(startNtf);
      try { broadcastEvent('notification', startNtf); } catch (_) {}
      try {
        if (typeof tgSender === 'function') {
          Promise.resolve(tgSender(db, startNtf)).catch(() => {});
        } else {
          const token = String(process.env.TELEGRAM_BOT_TOKEN || db?.collegeSettings?.telegramBotToken || '').trim();
          if (token) {
            const text = `🔔 ${startNtf.titleEn || startNtf.title}\n\n${startNtf.messageEn || startNtf.message}`;
            for (const stu of (db.users || [])) {
              if (stu.role === 'student' && stu.telegramLinked && stu.telegramChatId && stu.status !== 'disabled') {
                fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ chat_id: stu.telegramChatId, text })
                }).catch(() => {});
              }
            }
          }
        }
      } catch (_) {}
    }

    if (!c.freezeNotified && fMs !== null && now >= fMs && (eMs === null || now < eMs)) {
      c.freezeNotified = true;
      changed = true;
      try {
        const token = String(process.env.TELEGRAM_BOT_TOKEN || db?.collegeSettings?.telegramBotToken || '').trim();
        const regIds = new Set(c.registeredUserIds || []);
        if (token && regIds.size) {
          const tgText = `🔒 Blind Mode Started\nContest: ${c.title}\n\nThe live scoreboard is now frozen at its last snapshot until the contest ends.`;
          for (const stu of (db.users || [])) {
            if (stu.role === 'student' && regIds.has(stu.id) && stu.telegramLinked && stu.telegramChatId && stu.status !== 'disabled') {
              fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: stu.telegramChatId, text: tgText })
              }).catch(() => {});
            }
          }
        }
      } catch (_) {}
    }
  }
  if (changed) writeLocalDb(db);
  return changed;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8'
};

const sseClients = new Set();
const rateLimitMap = new Map();

function checkRateLimit(key, maxPerMin) {
  const now = Date.now();
  const list = (rateLimitMap.get(key) || []).filter(ts => now - ts < 60000);
  if (list.length >= maxPerMin) {
    rateLimitMap.set(key, list);
    return false;
  }
  list.push(now);
  rateLimitMap.set(key, list);
  return true;
}

function broadcastEvent(eventName, data) {
  const payload = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try { res.write(payload); } catch (_) { sseClients.delete(res); }
  }
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach(pair => {
    const idx = pair.indexOf('=');
    if (idx > -1) {
      out[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
    }
  });
  return out;
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; font-src 'self' https://fonts.gstatic.com https://unpkg.com data:; img-src 'self' data: blob:; connect-src 'self';"
};

setInterval(() => {
  const now = Date.now();
  for (const [k, list] of rateLimitMap.entries()) {
    const fresh = list.filter(ts => now - ts < 60000);
    if (fresh.length) rateLimitMap.set(k, fresh);
    else rateLimitMap.delete(k);
  }
}, 5 * 60 * 1000).unref();

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...SECURITY_HEADERS,
    ...extraHeaders
  });
  res.end(body);
}

function readBody(req, maxBytes = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let aborted = false;
    req.on('data', chunk => {
      if (aborted) return;
      raw += chunk;
      if (raw.length > maxBytes) {
        aborted = true;
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (aborted) return;
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (_) { resolve({}); }
    });
    req.on('error', err => { if (!aborted) reject(err); });
  });
}

function getSessionUser(req, db) {
  const cookies = parseCookies(req);
  const token = cookies.jc_session;
  if (!token) return null;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const session = (db.sessions || []).find(s => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > Date.now());
  if (!session) return null;
  const user = (db.users || []).find(u => u.id === session.userId);
  if (!user || user.status === 'disabled') return null;
  const now = Date.now();
  const sessMins = Math.max(5, Number(db?.collegeSettings?.sessionMinutes) || 60);
  const prevMs = user.lastSeenAt ? Date.parse(user.lastSeenAt) : 0;
  if (!prevMs || (now - prevMs) > 30000) {
    user.lastSeenAt = new Date(now).toISOString();
    session.expiresAt = new Date(now + sessMins * 60 * 1000).toISOString();
    writeLocalDb(db);
  }
  return { user, session };
}

function isAdminUser(user) {
  return user && (user.role === 'college_admin' || user.role === 'sub_admin');
}

function addAudit(db, actorEmail, actionAr, actionEn) {
  db.auditLogs = db.auditLogs || [];
  db.auditLogs.unshift({
    id: 'aud-' + Date.now(),
    action: actionAr,
    actionAr,
    actionEn: actionEn || actionAr,
    actor: actorEmail || 'system',
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' ')
  });
}

function formatLastSeen(db, u) {
  const now = Date.now();
  const activeSession = (db.sessions || []).some(s => s.userId === u.id && new Date(s.expiresAt).getTime() > now);
  const lastMs = u.lastSeenAt ? Date.parse(u.lastSeenAt) : NaN;
  if (activeSession && !Number.isNaN(lastMs) && (now - lastMs) <= 2 * 60 * 1000) {
    return { ar: 'الآن', en: 'Now' };
  }
  const latestSess = (db.sessions || []).filter(s => s.userId === u.id && s.createdAt).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0];
  const refIso = u.lastSeenAt || latestSess?.createdAt;
  if (refIso) {
    const d = new Date(refIso);
    if (!Number.isNaN(d.getTime())) {
      const egyptDate = new Date(d.getTime() + 2 * 60 * 60 * 1000);
      const pad = n => String(n).padStart(2, '0');
      const stamp = `${egyptDate.getUTCFullYear()}-${pad(egyptDate.getUTCMonth() + 1)}-${pad(egyptDate.getUTCDate())} ${pad(egyptDate.getUTCHours())}:${pad(egyptDate.getUTCMinutes())}`;
      return { ar: stamp, en: stamp };
    }
  }
  const fallbackAr = (u.lastLoginAr && u.lastLoginAr !== 'الآن') ? u.lastLoginAr : ((u.lastAr && u.lastAr !== 'الآن') ? u.lastAr : 'لم يسجل بعد');
  const fallbackEn = (u.lastLoginEn && u.lastLoginEn !== 'Now') ? u.lastLoginEn : ((u.lastEn && u.lastEn !== 'Now') ? u.lastEn : 'Never');
  return { ar: fallbackAr, en: fallbackEn };
}

function isStrongPassword(pw) {
  const s = String(pw || '');
  return s.length >= 8 && /[A-Z]/.test(s) && /[a-z]/.test(s) && /[0-9]/.test(s) && /[^A-Za-z0-9]/.test(s);
}

const STRONG_PW_MSG_AR = 'كلمة المرور ضعيفة: يجب أن لا تقل عن 8 أحرف وتحتوي على حرف كبير، حرف صغير، رقم، ورمز خاص (مثل @ أو #).';

function getCollegeAbbr(db) {
  const raw = String(db?.collegeSettings?.collegeAbbr || 'batechu').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return raw || 'batechu';
}

function getStudentDomain(db) {
  return `judgecraft${getCollegeAbbr(db)}.com`;
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    nameEn: u.nameEn || u.name,
    email: u.email,
    academicNumber: u.academicNumber || '',
    preferredLanguage: u.preferredLanguage || 'C++',
    telegramLinked: !!u.telegramLinked,
    telegramUsername: u.telegramUsername || '',
    role: u.role,
    roleLabel: u.roleLabel || (u.role === 'college_admin' ? 'College Admin' : u.role === 'sub_admin' ? 'Sub Admin' : 'Student'),
    scope: u.scope || 'all',
    permissions: u.permissions || [],
    level: u.level ?? 1,
    points: u.points ?? 0,
    status: u.status || 'active',
    lastAr: u.lastAr || 'اليوم',
    lastEn: u.lastEn || 'Today',
    lastLoginAr: u.lastLoginAr || 'اليوم',
    lastLoginEn: u.lastLoginEn || 'Today',
    forceChange: !!u.forceChange,
    solvedProblemIds: u.solvedProblemIds || [],
    pointsHistory: Array.isArray(u.pointsHistory) ? u.pointsHistory : []
  };
}

const WORD_DICT = {
  integer: 'عدد صحيح',
  integers: 'أعداد صحيحة',
  array: 'مصفوفة',
  sum: 'مجموع',
  digits: 'أرقام',
  print: 'اطبع',
  constraints: 'القيود',
  output: 'المخرجات',
  input: 'المدخلات',
  minimum: 'أقل قيمة',
  maximum: 'أكبر قيمة',
  subset: 'مجموعة جزئية',
  subsets: 'مجموعات جزئية',
  graph: 'رسم بياني',
  node: 'عقدة',
  edge: 'وصلة',
  shortest: 'أقصر',
  path: 'مسار',
  balanced: 'متوازن',
  brackets: 'أقواس',
  ways: 'طرق',
  coins: 'عملات',
  complexity: 'التعقيد الزمني',
  recursion: 'الاستدعاء الذاتي',
  sorted: 'مرتبة',
  target: 'الهدف'
};

async function translateWordDirect(word, statement) {
  const clean = String(word || '').trim();
  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length !== 1) {
    return { error: 'يمكنك ترجمة كلمة إنجليزية واحدة فقط في كل مرة.' };
  }
  if (!/^[a-zA-Z'-]+$/.test(clean)) {
    return { error: 'يرجى إدخال كلمة إنجليزية صحيحة.' };
  }

  const aiAns = await callAbliteratorAI(
    [
      { role: 'system', content: 'Translate this single English word into its direct Arabic meaning (1-3 Arabic words only). Do NOT explain the problem, do NOT add examples or hints.' },
      { role: 'user', content: `Word: ${clean}` }
    ],
    { temperature: 0.1, maxTokens: 400 }
  );
  if (aiAns) return { word: clean, translation: aiAns };

  const translated = tokens
    .map(t => WORD_DICT[t.toLowerCase()] || null)
    .filter(Boolean)
    .join(' ');

  return {
    word: clean,
    translation: translated || `ترجمة سياقية: ${clean}`
  };
}

function serveStatic(req, res, pathname) {
  if (pathname === '/favicon.ico') {
    res.writeHead(204, SECURITY_HEADERS);
    return res.end();
  }
  if (pathname === '/' || pathname === '/login' || pathname === '/login/' || pathname === '/login-page' || pathname === '/login-page/' || pathname === '/admin/login-page' || pathname === '/admin/login-page/index.html') {
    const auth = getSessionUser(req, ensureLocalDb());
    if (auth) {
      const dest = isAdminUser(auth.user) ? '/admin/index.html' : '/student/index.html';
      res.writeHead(302, { Location: dest, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
    res.writeHead(302, { Location: '/login-page/index.html', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
    return res.end();
  }

  if (pathname === '/login-page/index.html') {
    const auth = getSessionUser(req, ensureLocalDb());
    if (auth) {
      const dest = isAdminUser(auth.user) ? '/admin/index.html' : '/student/index.html';
      res.writeHead(302, { Location: dest, 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
  }

  const isAdminHtml = pathname === '/admin' || pathname === '/admin/' || pathname === '/admin/index.html' || pathname.startsWith('/admin/pages/');
  const isStudentHtml = pathname === '/student' || pathname === '/student/' || pathname === '/student/index.html';

  if (isAdminHtml) {
    const auth = getSessionUser(req, ensureLocalDb());
    if (!auth || !isAdminUser(auth.user)) {
      res.writeHead(302, { Location: '/login-page/index.html', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
    if (pathname === '/admin' || pathname === '/admin/') {
      res.writeHead(302, { Location: '/admin/index.html', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
  }

  if (isStudentHtml) {
    const auth = getSessionUser(req, ensureLocalDb());
    if (!auth) {
      res.writeHead(302, { Location: '/login-page/index.html', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
    if (pathname === '/student' || pathname === '/student/') {
      res.writeHead(302, { Location: '/student/index.html', 'Cache-Control': 'no-store', ...SECURITY_HEADERS });
      return res.end();
    }
  }

  const relPath = pathname;

  const safePath = path.normalize(decodeURIComponent(relPath)).replace(/^(\.\.[/\\])+/, '');
  const normalizedForward = safePath.replace(/\\/g, '/');
  if (!normalizedForward.startsWith('/admin/') && !normalizedForward.startsWith('/student/') && !normalizedForward.startsWith('/login-page/')) {
    res.writeHead(403, SECURITY_HEADERS);
    return res.end('Forbidden');
  }

  const fullPath = path.join(ROOT_DIR, safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403, SECURITY_HEADERS);
    return res.end('Forbidden');
  }

  fs.stat(fullPath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
      return res.end('Not Found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    const extraCache = ext === '.html' ? { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' } : {};
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      ...extraCache,
      ...SECURITY_HEADERS
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

function problemMatchesTopic(p, t) {
  if (!p || !t) return false;
  if (Number(p.level) === Number(t.level)) {
    if (p.topicEn && t.nameEn && p.topicEn === t.nameEn) return true;
    if (p.topicAr && t.nameAr && p.topicAr === t.nameAr) return true;
    if (p.topicAr && t.nameEn && p.topicAr === t.nameEn) return true;
    if (p.topicEn && t.nameAr && p.topicEn === t.nameAr) return true;
  }
  return p.topicId && p.topicId === t.id && !p.topicEn && !p.topicAr;
}

function isNotifVisibleToStudent(db, n, user) {
  if (!user) return true;
  if (Array.isArray(n.targetUserIds) && !n.targetUserIds.includes(user.id)) return false;
  if (user.role === 'student' && user.createdAt) {
    const userCreatedMs = Date.parse(user.createdAt);
    const ntfMs = n.createdAt ? Date.parse(n.createdAt) : NaN;
    if (!Number.isNaN(userCreatedMs) && !Number.isNaN(ntfMs) && ntfMs < userCreatedMs) {
      if (n.source === 'contests' && n.contestId) {
        const cnt = (db.contests || []).find(c => c.id === n.contestId);
        if (!cnt) return false;
        const endMs = getContestEndMs(cnt);
        if (cnt.status === 'ended' || (endMs !== null && endMs < userCreatedMs)) return false;
        return true;
      }
      return false;
    }
  }
  return true;
}

function buildStudentDashboard(db, user) {
  const levelNames = {
    1: { ar: 'الأساسيات', en: 'Basics' },
    2: { ar: 'الخوارزميات الأساسية', en: 'Core Algorithms' },
    3: { ar: 'المتوسط', en: 'Intermediate' },
    4: { ar: 'المتقدم', en: 'Advanced' }
  };

  const solvedSet = new Set(user.solvedProblemIds || []);
  const publishedProblems = (db.problems || []).filter(p => p.status === 'published');
  const studentSubs = (db.submissions || []).filter(s => s.userId === user.id && !s.contestId);

  const levelCards = [1, 2, 3, 4].map(lv => {
    const lvProbs = publishedProblems.filter(p => Number(p.level) === lv);
    const solvedInLv = lvProbs.filter(p => solvedSet.has(p.id)).length;
    const totalInLv = lvProbs.length;
    const pct = totalInLv ? Math.round((solvedInLv / totalInLv) * 100) : 0;
    const unlocked = lv <= user.level;
    return {
      level: lv,
      titleAr: levelNames[lv].ar,
      titleEn: levelNames[lv].en,
      solved: solvedInLv,
      total: totalInLv,
      pct,
      unlocked,
      current: lv === user.level
    };
  });

  const currentLevelTopics = (db.topics || [])
    .filter(t => Number(t.level) === Number(user.level))
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map(t => {
      const tProbs = publishedProblems.filter(p => problemMatchesTopic(p, t));
      const tSolved = tProbs.filter(p => solvedSet.has(p.id)).length;
      const tSubs = studentSubs.filter(s => tProbs.some(p => p.id === s.problemId));
      const acCount = tSubs.filter(s => s.verdict === 'AC').length;
      const waCount = tSubs.filter(s => s.verdict === 'WA').length;
      const tleCount = tSubs.filter(s => s.verdict === 'TLE').length;
      const subTotal = tSubs.length;
      return {
        id: t.id,
        order: t.order,
        nameAr: t.nameAr,
        nameEn: t.nameEn,
        solved: tSolved,
        total: tProbs.length,
        pct: tProbs.length ? Math.round((tSolved / tProbs.length) * 100) : 0,
        resourcesCount: (t.resources || []).length,
        verdicts: subTotal ? {
          ac: Math.round((acCount / subTotal) * 100),
          wa: Math.round((waCount / subTotal) * 100),
          tle: Math.max(0, 100 - Math.round((acCount / subTotal) * 100) - Math.round((waCount / subTotal) * 100))
        } : { ac: 0, wa: 0, tle: 0 }
      };
    });

  const potd = publishedProblems.find(p => Number(p.level) === Number(user.level) && !solvedSet.has(p.id))
    || publishedProblems[0]
    || null;

  const lastSub = studentSubs[0];
  const lastProb = lastSub
    ? publishedProblems.find(p => p.id === lastSub.problemId)
    : publishedProblems.find(p => Number(p.level) === Number(user.level)) || publishedProblems[0];

  const orderedLvTopics = (db.topics || [])
    .filter(t => Number(t.level) === Number(user.level))
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  let resumeTarget = null;
  if (lastProb && !solvedSet.has(lastProb.id)) {
    resumeTarget = { type: 'problem', problemId: lastProb.id };
  } else {
    const startTopicIdx = lastProb
      ? Math.max(0, orderedLvTopics.findIndex(t => problemMatchesTopic(lastProb, t)))
      : 0;
    for (let i = startTopicIdx; i < orderedLvTopics.length && !resumeTarget; i++) {
      const tProbs = publishedProblems.filter(p => problemMatchesTopic(p, orderedLvTopics[i]));
      const nextUnsolved = tProbs.find(p => p.id !== lastProb?.id && !solvedSet.has(p.id));
      if (nextUnsolved) resumeTarget = { type: 'problem', problemId: nextUnsolved.id };
    }
    if (!resumeTarget) {
      for (let i = 0; i < startTopicIdx && !resumeTarget; i++) {
        const tProbs = publishedProblems.filter(p => problemMatchesTopic(p, orderedLvTopics[i]));
        const nextUnsolved = tProbs.find(p => !solvedSet.has(p.id));
        if (nextUnsolved) resumeTarget = { type: 'problem', problemId: nextUnsolved.id };
      }
    }
    if (!resumeTarget && Number(user.level) < 4) {
      const nextLv = Number(user.level) + 1;
      const nextLvProb = publishedProblems.find(p => Number(p.level) === nextLv && !solvedSet.has(p.id))
        || publishedProblems.find(p => Number(p.level) === nextLv);
      if (nextLvProb || orderedLvTopics.length > 0) {
        resumeTarget = { type: 'quiz', nextLevel: nextLv };
      }
    }
    if (!resumeTarget && lastProb) {
      resumeTarget = { type: 'problem', problemId: lastProb.id };
    }
  }

  const unreadNotifs = (db.notifications || []).filter(n =>
    isNotifVisibleToStudent(db, n, user)
    && !(n.readByUserIds || []).includes(user.id)
  );

  const totalSubs = studentSubs.length;
  const acAll = studentSubs.filter(s => s.verdict === 'AC').length;
  const waAll = studentSubs.filter(s => s.verdict === 'WA').length;
  const overallVerdicts = totalSubs ? {
    ac: Math.round((acAll / totalSubs) * 100),
    wa: Math.round((waAll / totalSubs) * 100),
    tle: Math.max(0, 100 - Math.round((acAll / totalSubs) * 100) - Math.round((waAll / totalSubs) * 100))
  } : { ac: 0, wa: 0, tle: 0 };

  const upcomingContests = (db.contests || [])
    .filter(c => {
      if (c.status !== 'open') return false;
      const eMs = getContestEndMs(c);
      return eMs === null || Date.now() < eMs;
    })
    .map(c => ({ id: c.id, title: c.title }));

  return {
    user: sanitizeUser(user),
    levelCards,
    topicsProgress: currentLevelTopics,
    problemOfTheDay: potd ? { id: potd.id, titleAr: potd.titleAr, titleEn: potd.titleEn, level: potd.level, points: potd.points, streakDays: 0 } : null,
    lastProblem: lastProb ? { id: lastProb.id, titleAr: lastProb.titleAr, titleEn: lastProb.titleEn, lastVerdict: lastSub ? lastSub.verdict : '—' } : null,
    resumeTarget,
    overallVerdicts,
    upcomingContests,
    notifications: unreadNotifs.slice(0, 3),
    unreadCount: unreadNotifs.length
  };
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  if (pathname === '/api/v1/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, mode: process.env.JUDGE_MODE || 'local', time: new Date().toISOString() });
  }

  if (pathname === '/api/v1/events' && req.method === 'GET') {
    if (sseClients.size >= 200) {
      return sendJson(res, 503, { error: 'Too many active event streams' });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...SECURITY_HEADERS
    });
    if (typeof res.flushHeaders === 'function') res.flushHeaders();
    res.write(`: ${' '.repeat(2048)}\n\n`);
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    const keepAlive = setInterval(() => {
      try { res.write(': keepalive\n\n'); } catch (_) {}
    }, 20000);
    sseClients.add(res);
    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
    return;
  }

  if (pathname.startsWith('/api/v1/')) {
    const clientIp = req.socket.remoteAddress || 'local';
    if (!checkRateLimit(`global:${clientIp}`, 120)) {
      return sendJson(res, 429, { error: 'طلبات كثيرة جداً، يرجى الانتظار قليلاً.' });
    }
    const db = ensureLocalDb();

    if (pathname === '/api/v1/auth/csrf' && req.method === 'GET') {
      const token = crypto.randomBytes(24).toString('hex');
      return sendJson(res, 200, { csrfToken: token });
    }

async function getTelegramConfig(db) {
  const token = String(process.env.TELEGRAM_BOT_TOKEN || db?.collegeSettings?.telegramBotToken || '').trim();
  let username = String(process.env.TELEGRAM_BOT_USERNAME || db?.collegeSettings?.telegramBotUsername || '').trim().replace(/^@/, '');
  if (token && !username) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/getMe`);
      if (r.ok) {
        const d = await r.json();
        if (d.ok && d.result?.username) {
          username = d.result.username;
          if (!db.collegeSettings) db.collegeSettings = {};
          db.collegeSettings.telegramBotUsername = username;
          writeLocalDb(db);
        }
      }
    } catch (_) {}
  }
  return { token, username };
}

async function pollTelegramUpdates(db) {
  const { token, username } = await getTelegramConfig(db);
  if (!token) return { configured: false, username };
  try {
    const offset = Number(db.telegramUpdateOffset || 0);
    const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates?offset=${offset}&timeout=0&allowed_updates=${encodeURIComponent('["message"]')}`);
    if (!r.ok) return { configured: Boolean(token && username), username };
    const data = await r.json();
    if (!data.ok || !Array.isArray(data.result)) return { configured: Boolean(token && username), username };

    let maxId = offset;
    let changed = false;
    for (const upd of data.result) {
      if (upd.update_id >= maxId) maxId = upd.update_id + 1;
      const msg = upd.message;
      if (!msg || !msg.text || !msg.chat) continue;
      const txt = String(msg.text).trim();
      const m = txt.match(/^\/start(?:\s+([A-Za-z0-9_-]+))?/i);
      if (!m || !m[1]) continue;
      const code = m[1].trim().toUpperCase();
      const targetUser = (db.users || []).find(u => u.role === 'student' && !u.telegramLinked && String(u.telegramLinkCode || '').toUpperCase() === code);
      if (!targetUser) continue;

      targetUser.telegramLinked = true;
      targetUser.telegramChatId = String(msg.chat.id);
      targetUser.telegramUsername = msg.from?.username ? `@${msg.from.username}` : (msg.from?.first_name || 'Telegram User');
      targetUser.telegramLinkCode = '';
      changed = true;

      try {
        await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: msg.chat.id,
            text: `✅ Your JudgeCraft account has been linked successfully!\nName: ${targetUser.nameEn || targetUser.name}\nAcademic ID: ${targetUser.academicNumber || '—'}\nEmail: ${targetUser.email}\n\nYou can now return to the portal and get started.`
          })
        });
      } catch (_) {}
    }

    if (maxId > offset) {
      db.telegramUpdateOffset = maxId;
      changed = true;
    }
    if (changed) writeLocalDb(db);
    return { configured: Boolean(token && username), username };
  } catch (_) {
    return { configured: Boolean(token && username), username };
  }
}

async function sendTelegramNotification(db, ntf) {
  const { token } = await getTelegramConfig(db);
  if (!token || !ntf) return;
  const aud = String(ntf.audience || ntf.audienceEn || '').toLowerCase();
  const levelMatch = aud.match(/(\d+)/);
  const targetLevel = levelMatch ? Number(levelMatch[1]) : null;
  const recipients = (db.users || []).filter(u =>
    u.role === 'student'
    && u.telegramLinked
    && u.telegramChatId
    && u.status !== 'disabled'
    && (!targetLevel || Number(u.level) === targetLevel)
  );
  if (!recipients.length) return;
  const tgTitle = ntf.titleEn || ntf.title || 'New Notification';
  const tgBody = ntf.telegramText || ntf.messageEn || ntf.message || '';
  const text = ntf.telegramText ? tgBody.trim() : `🔔 ${tgTitle}\n\n${tgBody}`.trim();
  for (const stu of recipients) {
    fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: stu.telegramChatId, text })
    }).catch(() => {});
  }
}

    if (pathname === '/api/v1/public/config' && req.method === 'GET') {
      return sendJson(res, 200, {
        collegeAbbr: getCollegeAbbr(db),
        studentEmailDomain: getStudentDomain(db)
      });
    }

    if (pathname === '/api/v1/auth/challenge' && req.method === 'GET') {
      return sendJson(res, 200, createBotChallenge());
    }

    if (pathname === '/api/v1/auth/login' && req.method === 'POST') {
      const ip = req.socket.remoteAddress || 'local';
      if (!checkRateLimit(`login:${ip}`, 20)) {
        return sendJson(res, 429, { error: 'محاولات تسجيل دخول كثيرة، حاول بعد دقيقة.' });
      }
      const body = await readBody(req);
      if (!verifyBotChallenge(body.challengeToken, body.challengeAnswer)) {
        return sendJson(res, 400, { field: 'challenge', error: 'إجابة التحقق البشري غير صحيحة.' });
      }
      const identifier = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const roleHint = String(body.role || 'student');
      const studentDomain = getStudentDomain(db);

      const user = (db.users || []).find(u => {
        if (roleHint === 'members' && !isAdminUser(u)) return false;
        if (roleHint !== 'members' && isAdminUser(u)) return false;
        const uEmail = String(u.email || '').toLowerCase();
        const uName = String(u.name || '').toLowerCase();
        const uAcad = String(u.academicNumber || '').toLowerCase();
        return uEmail === identifier
          || uName === identifier
          || (uAcad && uAcad === identifier)
          || (uAcad && `${uAcad}@${studentDomain}` === identifier);
      });

      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'الحساب غير موجود أو بيانات الدخول غير صحيحة.' });
      }
      if (user.status === 'disabled') {
        return sendJson(res, 403, { error: 'تم تعطيل هذا الحساب. تواصل مع إدارة الكلية.' });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const csrfToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + (db.collegeSettings?.sessionMinutes || 60) * 60 * 1000).toISOString();

      db.sessions = (db.sessions || []).filter(s => new Date(s.expiresAt).getTime() > Date.now());
      db.sessions.push({ userId: user.id, tokenHash, csrfToken, expiresAt });
      user.lastSeenAt = new Date().toISOString();
      user.lastLoginAr = 'الآن';
      user.lastLoginEn = 'Now';
      writeLocalDb(db);

      return sendJson(
        res,
        200,
        {
          user: sanitizeUser(user),
          csrfToken,
          redirectTo: isAdminUser(user) ? '/admin/index.html' : '/student/index.html'
        },
        { 'Set-Cookie': `jc_session=${encodeURIComponent(rawToken)}; ${cookieFlags(req)}` }
      );
    }

    if (pathname === '/api/v1/auth/register' && req.method === 'POST') {
      const ip = req.socket.remoteAddress || 'local';
      if (!checkRateLimit(`reg:${ip}`, 15)) {
        return sendJson(res, 429, { error: 'محاولات تسجيل كثيرة، حاول بعد دقيقة.' });
      }
      const body = await readBody(req);
      if (!verifyBotChallenge(body.challengeToken, body.challengeAnswer)) {
        return sendJson(res, 400, { field: 'challenge', error: 'إجابة التحقق البشري غير صحيحة.' });
      }
      const name = String(body.name || '').trim();
      const academicNumber = String(body.academicNumber || '').trim();
      const studentDomain = getStudentDomain(db);
      const email = academicNumber
        ? `${academicNumber.toLowerCase()}@${studentDomain}`
        : String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const requestedLevel = Math.max(1, Math.min(4, Number(body.level) || 1));
      const preferredLanguage = ['C++', 'Python', 'Java', 'C'].includes(body.preferredLanguage) ? body.preferredLanguage : 'C++';
      const initialLevel = 1;

      if (!name || !academicNumber || !password) {
        return sendJson(res, 400, { error: 'يرجى إدخال الاسم والرقم الأكاديمي وكلمة المرور.' });
      }
      if (!isStrongPassword(password)) {
        return sendJson(res, 400, { field: 'password', error: STRONG_PW_MSG_AR });
      }
      if (!/^[A-Za-z\s.'-]+$/.test(name)) {
        return sendJson(res, 400, { field: 'name', error: 'يرجى كتابة الاسم بالإنجليزية فقط.' });
      }
      if (!/^[A-Za-z0-9_-]{3,32}$/.test(academicNumber)) {
        return sendJson(res, 400, { field: 'academicNumber', error: 'الرقم الأكاديمي غير صالح.' });
      }
      if ((db.users || []).some(u =>
        !isAdminUser(u) && (
          u.email.toLowerCase() === email
          || (u.academicNumber && u.academicNumber.toLowerCase() === academicNumber.toLowerCase())
        )
      )) {
        return sendJson(res, 409, { field: 'academicNumber', error: 'الرقم الأكاديمي مسجل بالفعل.' });
      }

      const telegramLinkCode = 'JC' + crypto.randomBytes(4).toString('hex').toUpperCase();
      const newUser = {
        id: 'usr-stu-' + Date.now(),
        name,
        nameEn: name,
        email,
        academicNumber,
        preferredLanguage,
        telegramLinked: false,
        telegramChatId: '',
        telegramUsername: '',
        telegramLinkCode,
        university: String(body.university || getCollegeAbbr(db)).trim(),
        passwordHash: hashPassword(password),
        role: 'student',
        level: initialLevel,
        requestedLevel,
        points: 0,
        status: 'active',
        createdAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
        lastAr: 'الآن',
        lastEn: 'Now',
        solvedProblemIds: []
      };
      db.users.push(newUser);

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const csrfToken = crypto.randomBytes(24).toString('hex');
      const sessionMs = (db.collegeSettings?.sessionMinutes || 60) * 60 * 1000;
      db.sessions = (db.sessions || []).filter(s => new Date(s.expiresAt).getTime() > Date.now());
      db.sessions.push({
        userId: newUser.id,
        tokenHash,
        csrfToken,
        expiresAt: new Date(Date.now() + sessionMs).toISOString()
      });
      writeLocalDb(db);

      const redirectUrl = requestedLevel > 1
        ? `/student/index.html#placement-quiz-${requestedLevel}`
        : '/student/index.html';

      return sendJson(
        res,
        201,
        {
          user: sanitizeUser(newUser),
          csrfToken,
          placementQuizLevel: requestedLevel > 1 ? requestedLevel : null,
          redirectTo: redirectUrl
        },
        { 'Set-Cookie': `jc_session=${encodeURIComponent(rawToken)}; ${cookieFlags(req)}` }
      );
    }

    if (pathname === '/api/v1/auth/logout' && req.method === 'POST') {
      const cookies = parseCookies(req);
      if (cookies.jc_session) {
        const tokenHash = crypto.createHash('sha256').update(cookies.jc_session).digest('hex');
        const sess = (db.sessions || []).find(s => s.tokenHash === tokenHash);
        if (sess) {
          const u = (db.users || []).find(x => x.id === sess.userId);
          if (u) u.lastSeenAt = new Date().toISOString();
        }
        db.sessions = (db.sessions || []).filter(s => s.tokenHash !== tokenHash);
        writeLocalDb(db);
      }
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': `jc_session=; Max-Age=0; ${cookieFlags(req)}` });
    }

    if (pathname === '/api/v1/auth/me' && req.method === 'GET') {
      const auth = getSessionUser(req, db);
      if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
      return sendJson(res, 200, { user: sanitizeUser(auth.user), sessionMinutes: Number(db?.collegeSettings?.sessionMinutes) || 60 });
    }

    if (pathname === '/api/v1/auth/forgot-password' && req.method === 'POST') {
      const ip = req.socket.remoteAddress || 'local';
      if (!checkRateLimit(`forgot:${ip}`, 10)) {
        return sendJson(res, 429, { error: 'محاولات كثيرة، حاول بعد دقيقة.' });
      }
      const body = await readBody(req);
      const academicNumber = String(body.academicNumber || '').trim().toLowerCase();
      if (!academicNumber) {
        return sendJson(res, 400, { error: 'يرجى إدخال الرقم الأكاديمي.' });
      }
      const stu = (db.users || []).find(u =>
        u.role === 'student'
        && (String(u.academicNumber || '').toLowerCase() === academicNumber || String(u.email || '').toLowerCase() === academicNumber)
      );
      if (!stu) {
        return sendJson(res, 404, { error: 'لم يتم العثور على حساب طالب بهذا الرقم الأكاديمي.' });
      }
      if (!stu.telegramLinked || !stu.telegramChatId) {
        return sendJson(res, 400, { error: 'هذا الحساب غير مربوط بتيليجرام، يرجى التواصل مع الإدارة.' });
      }
      const { token: tgToken } = await getTelegramConfig(db);
      if (!tgToken) {
        return sendJson(res, 500, { error: 'بوت تيليجرام غير مفعل حالياً.' });
      }
      const resetToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.passwordResets = (db.passwordResets || []).filter(r => new Date(r.expiresAt).getTime() > Date.now() && r.userId !== stu.id);
      db.passwordResets.push({ token: resetToken, userId: stu.id, email: stu.email, expiresAt });
      writeLocalDb(db);

      const proto = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
      const resetUrl = `${proto}://${host}/login-page/index.html?reset=${resetToken}`;
      try {
        await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: stu.telegramChatId,
            text: `🔐 JudgeCraft Password Reset\n\nHi ${stu.nameEn || stu.name},\nClick the link below to reset your password (valid for 15 minutes):\n\n${resetUrl}`
          })
        });
      } catch (_) {}
      return sendJson(res, 200, { ok: true, message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى حسابك على تيليجرام.' });
    }

    if (pathname === '/api/v1/auth/reset-info' && req.method === 'GET') {
      const token = String(urlObj.searchParams.get('token') || '').trim();
      const rec = (db.passwordResets || []).find(r => r.token === token && new Date(r.expiresAt).getTime() > Date.now());
      if (!rec) return sendJson(res, 404, { error: 'رابط إعادة التعيين غير صالح أو منتهي الصلاحية.' });
      return sendJson(res, 200, { email: rec.email });
    }

    if (pathname === '/api/v1/auth/reset-password' && req.method === 'POST') {
      const body = await readBody(req);
      const token = String(body.token || '').trim();
      const password = String(body.password || '');
      const confirmPassword = String(body.confirmPassword || '');
      const rec = (db.passwordResets || []).find(r => r.token === token && new Date(r.expiresAt).getTime() > Date.now());
      if (!rec) return sendJson(res, 404, { error: 'رابط إعادة التعيين غير صالح أو منتهي الصلاحية.' });
      if (!isStrongPassword(password)) return sendJson(res, 400, { error: STRONG_PW_MSG_AR });
      if (password !== confirmPassword) return sendJson(res, 400, { error: 'كلمتا المرور غير متطابقتين.' });
      const stu = (db.users || []).find(u => u.id === rec.userId && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'الحساب غير موجود.' });
      stu.passwordHash = hashPassword(password);
      db.passwordResets = (db.passwordResets || []).filter(r => r.token !== token);

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      const csrfToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + (db.collegeSettings?.sessionMinutes || 60) * 60 * 1000).toISOString();
      db.sessions = (db.sessions || []).filter(s => new Date(s.expiresAt).getTime() > Date.now());
      db.sessions.push({ userId: stu.id, tokenHash, csrfToken, expiresAt });
      stu.lastSeenAt = new Date().toISOString();
      stu.lastAr = 'الآن';
      stu.lastEn = 'Now';
      writeLocalDb(db);

      return sendJson(
        res,
        200,
        { ok: true, user: sanitizeUser(stu), redirectTo: '/student/index.html' },
        { 'Set-Cookie': `jc_session=${encodeURIComponent(rawToken)}; ${cookieFlags(req)}` }
      );
    }

    // Strict authentication for all protected APIs
    const auth = getSessionUser(req, db);
    if (!auth) {
      return sendJson(res, 401, { error: 'يجب تسجيل الدخول أولاً.' });
    }
    if (pathname.startsWith('/api/v1/admin/') && !isAdminUser(auth.user)) {
      return sendJson(res, 403, { error: 'غير مصرح لك بالوصول إلى لوحة الإدارة.' });
    }
    const activeStudent = auth.user;
    const activeAdmin = isAdminUser(auth.user) ? auth.user : null;

    if (pathname === '/api/v1/translate-word' && req.method === 'POST') {
      const ip = req.socket.remoteAddress || 'local';
      if (!checkRateLimit(`translate:${ip}`, 15)) {
        return sendJson(res, 429, { error: 'تجاوزت الحد الأقصى للترجمة (15 طلب في الدقيقة).' });
      }
      const body = await readBody(req);
      if (body.contestId) {
        return sendJson(res, 403, { error: 'الترجمة معطلة أثناء المسابقات.' });
      }
      const wordClean = String(body.word || '').trim();
      const probObj = body.problemId ? (db.problems || []).find(p => p.id === body.problemId) : null;
      const problemText = probObj
        ? [probObj.titleEn, probObj.description, probObj.inputSpec, probObj.outputSpec, probObj.constraints].filter(Boolean).join(' ')
        : String(body.statement || '');
      const escapedWord = wordClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!wordClean || !new RegExp(`\\b${escapedWord}\\b`, 'i').test(problemText)) {
        return sendJson(res, 400, { error: 'هذه الكلمة غير موجودة في نص المسألة الحالية.' });
      }
      const out = await translateWordDirect(wordClean, problemText);
      if (out.error) return sendJson(res, 400, out);
      return sendJson(res, 200, out);
    }

    if (pathname === '/api/v1/account/profile' && req.method === 'PATCH') {
      const body = await readBody(req);
      const targetUser = (body.scope === 'admin' ? activeAdmin : activeStudent) || activeStudent || activeAdmin;
      if (!targetUser) return sendJson(res, 401, { error: 'Not authenticated' });
      const newName = String(body.name || '').trim();
      if (newName) {
        targetUser.name = newName;
        targetUser.nameEn = newName;
      }
      if (body.email !== undefined && targetUser.role !== 'student') {
        const newEmail = String(body.email || '').trim().toLowerCase();
        if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
          return sendJson(res, 400, { error: 'البريد الإلكتروني غير صالح.' });
        }
        const conflict = (db.users || []).find(u => u.id !== targetUser.id && String(u.email || '').toLowerCase() === newEmail);
        if (conflict) {
          return sendJson(res, 409, { error: 'هذا البريد الإلكتروني مستخدم بالفعل.' });
        }
        targetUser.email = newEmail;
      }
      if (body.preferredLanguage && ['C++', 'Python', 'Java', 'C'].includes(body.preferredLanguage)) {
        targetUser.preferredLanguage = body.preferredLanguage;
      }
      if (body.phone !== undefined) {
        const newPhone = String(body.phone || '').trim();
        if (newPhone && !/^[0-9+\-\s]{7,20}$/.test(newPhone)) {
          return sendJson(res, 400, { error: 'رقم التليفون غير صالح.' });
        }
        targetUser.phone = newPhone;
      }
      if (body.newPassword) {
        const newPass = String(body.newPassword);
        if (!isStrongPassword(newPass)) {
          return sendJson(res, 400, { error: STRONG_PW_MSG_AR });
        }
        if (body.currentPassword && !verifyPassword(String(body.currentPassword), targetUser.passwordHash)) {
          return sendJson(res, 400, { error: 'كلمة المرور الحالية غير صحيحة.' });
        }
        targetUser.passwordHash = hashPassword(newPass);
      }
      writeLocalDb(db);
      return sendJson(res, 200, { user: sanitizeUser(targetUser) });
    }

    if (pathname === '/api/v1/student/telegram/status' && req.method === 'GET') {
      if (!activeStudent) return sendJson(res, 404, { error: 'No student profile' });
      if (!activeStudent.telegramLinked && !activeStudent.telegramLinkCode) {
        activeStudent.telegramLinkCode = 'JC' + crypto.randomBytes(4).toString('hex').toUpperCase();
        writeLocalDb(db);
      }
      let tgInfo = { configured: false, username: '' };
      if (!activeStudent.telegramLinked) {
        tgInfo = await pollTelegramUpdates(db);
      } else {
        tgInfo = await getTelegramConfig(db);
        tgInfo = { configured: Boolean(tgInfo.token && tgInfo.username), username: tgInfo.username };
      }
      return sendJson(res, 200, {
        configured: tgInfo.configured,
        botUsername: tgInfo.username,
        linked: !!activeStudent.telegramLinked,
        telegramUsername: activeStudent.telegramUsername || '',
        linkCode: activeStudent.telegramLinkCode || '',
        deepLink: (tgInfo.username && activeStudent.telegramLinkCode)
          ? `https://t.me/${tgInfo.username}?start=${activeStudent.telegramLinkCode}`
          : '',
        user: sanitizeUser(activeStudent)
      });
    }

    if (pathname === '/api/v1/student/telegram/unlink' && req.method === 'POST') {
      if (!activeStudent) return sendJson(res, 404, { error: 'No student profile' });
      activeStudent.telegramLinked = false;
      activeStudent.telegramChatId = '';
      activeStudent.telegramUsername = '';
      activeStudent.telegramLinkCode = 'JC' + crypto.randomBytes(4).toString('hex').toUpperCase();
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true, user: sanitizeUser(activeStudent) });
    }

    if (
      auth.user.role === 'student'
      && !auth.user.telegramLinked
      && pathname.startsWith('/api/v1/')
      && !pathname.startsWith('/api/v1/student/telegram/')
      && pathname !== '/api/v1/student/dashboard'
      && pathname !== '/api/v1/auth/me'
      && pathname !== '/api/v1/auth/logout'
    ) {
      return sendJson(res, 403, { error: 'يرجى ربط حساب تيليجرام أولاً.', code: 'TELEGRAM_REQUIRED' });
    }

    // ============ STUDENT ENDPOINTS ============
    if (pathname === '/api/v1/student/dashboard' && req.method === 'GET') {
      if (!activeStudent) return sendJson(res, 404, { error: 'No student profile' });
      return sendJson(res, 200, buildStudentDashboard(db, activeStudent));
    }

    const levelMatch = pathname.match(/^\/api\/v1\/student\/levels\/(\d+)$/);
    if (levelMatch && req.method === 'GET') {
      const lv = Number(levelMatch[1]);
      const levelTitles = {
        1: { ar: 'الأساسيات', en: 'Basics' },
        2: { ar: 'الخوارزميات الأساسية', en: 'Core Algorithms' },
        3: { ar: 'المتوسط', en: 'Intermediate' },
        4: { ar: 'المتقدم', en: 'Advanced' }
      };
      const solvedSet = new Set(activeStudent?.solvedProblemIds || []);
      const topics = (db.topics || [])
        .filter(t => Number(t.level) === lv)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map(t => {
          const probs = (db.problems || []).filter(p => p.status === 'published' && problemMatchesTopic(p, t));
          const solved = probs.filter(p => solvedSet.has(p.id)).length;
          return {
            id: t.id,
            order: t.order,
            nameAr: t.nameAr,
            nameEn: t.nameEn,
            outcomeAr: t.outcomeAr || '',
            outcomeEn: t.outcomeEn || '',
            solved,
            total: probs.length,
            pct: probs.length ? Math.round((solved / probs.length) * 100) : 0,
            resourcesCount: (t.resources || []).length
          };
        });
      const totalSolved = topics.reduce((s, t) => s + t.solved, 0);
      const totalProblems = topics.reduce((s, t) => s + t.total, 0);
      const allTopicsCompleted = totalProblems > 0 && totalSolved === totalProblems;
      return sendJson(res, 200, {
        level: lv,
        titleAr: levelTitles[lv]?.ar || `المستوى ${lv}`,
        titleEn: levelTitles[lv]?.en || `Level ${lv}`,
        totalSolved,
        totalProblems,
        endChallengeUnlocked: allTopicsCompleted,
        topics
      });
    }

    const topicMatch = pathname.match(/^\/api\/v1\/student\/topics\/([^/]+)$/);
    if (topicMatch && req.method === 'GET') {
      const tid = topicMatch[1];
      const topic = (db.topics || []).find(t => t.id === tid);
      if (!topic) return sendJson(res, 404, { error: 'Topic not found' });
      const solvedSet = new Set(activeStudent?.solvedProblemIds || []);
      const studentSubs = (db.submissions || []).filter(s => s.userId === activeStudent?.id && !s.contestId);
      const probs = (db.problems || [])
        .filter(p => p.status === 'published' && problemMatchesTopic(p, topic))
        .map(p => {
          const isSolved = solvedSet.has(p.id);
          const hasAttempt = studentSubs.some(s => s.problemId === p.id);
          return {
            id: p.id,
            titleAr: p.titleAr,
            titleEn: p.titleEn,
            points: p.points,
            status: isSolved ? 'solved' : (hasAttempt ? 'attempted' : 'new')
          };
        });

      const prereqs = (db.topics || [])
        .filter(t => Number(t.level) === Number(topic.level) && t.id !== topic.id)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map(t => {
          const tProbs = (db.problems || []).filter(p => p.status === 'published' && problemMatchesTopic(p, t));
          const tSolved = tProbs.filter(p => solvedSet.has(p.id)).length;
          const tTotal = tProbs.length;
          const pct = tTotal ? Math.round((tSolved / tTotal) * 100) : 0;
          return {
            id: t.id,
            nameAr: t.nameAr,
            nameEn: t.nameEn,
            solved: tSolved,
            total: tTotal,
            pct,
            done: tTotal > 0 && tSolved === tTotal
          };
        });

      return sendJson(res, 200, {
        topic,
        solvedCount: probs.filter(p => p.status === 'solved').length,
        totalCount: probs.length,
        problems: probs,
        prerequisites: prereqs
      });
    }

    const probMatch = pathname.match(/^\/api\/v1\/student\/problems\/([^/]+)$/);
    if (probMatch && req.method === 'GET') {
      const pid = probMatch[1];
      const problem = (db.problems || []).find(p => p.id === pid);
      if (!problem) return sendJson(res, 404, { error: 'Problem not found' });
      const subs = (db.submissions || [])
        .filter(s => s.userId === activeStudent?.id && s.problemId === pid)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const failedCount = subs.filter(s => s.verdict !== 'AC').length;
      const cs = db.collegeSettings || {};
      const hintAfter = cs.hintAfterAttempts || 3;
      const perBatch = cs.maxHintsPerProblem || 3;
      const unlockedBatches = Math.floor(failedCount / hintAfter);
      const maxAllowedHints = unlockedBatches * perBatch;
      const nextUnlockAt = (unlockedBatches + 1) * hintAfter;
      const hintEligible = cs.aiHintsEnabled !== false && unlockedBatches >= 1;

      return sendJson(res, 200, {
        problem: {
          ...problem,
          testCases: undefined,
          solutionNotes: undefined,
          visibleCases: (problem.testCases || []).filter(tc => tc.visible)
        },
        submissions: subs,
        failedCount,
        hintEligible,
        maxAllowedHints,
        nextUnlockAt,
        hintSettings: {
          hintAfterAttempts: hintAfter,
          maxHintsPerProblem: perBatch,
          disableHintsInContests: cs.disableHintsInContests !== false
        },
        allowedLanguages: cs.languages || ['C', 'C++', 'Java', 'Python']
      });
    }

    if (pathname === '/api/v1/student/hints' && req.method === 'POST') {
      const body = await readBody(req);
      const problem = (db.problems || []).find(p => p.id === body.problemId);
      if (!problem) return sendJson(res, 404, { error: 'Problem not found' });
      const cs = db.collegeSettings || {};
      if (body.contestId && cs.disableHintsInContests !== false) {
        return sendJson(res, 403, { error: 'التلميحات معطلة أثناء المسابقات.' });
      }
      const subs = (db.submissions || []).filter(s => s.userId === activeStudent?.id && s.problemId === problem.id && !s.contestId);
      const failedCount = subs.filter(s => s.verdict !== 'AC').length;
      const hintAfter = cs.hintAfterAttempts || 3;
      const perBatch = cs.maxHintsPerProblem || 3;
      const unlockedBatches = Math.floor(failedCount / hintAfter);
      const maxAllowedHints = Math.max(perBatch, unlockedBatches * perBatch);
      const nextUnlockAt = (unlockedBatches + 1) * hintAfter;
      const step = Math.max(1, Number(body.step) || 1);
      if (unlockedBatches < 1 || step > unlockedBatches * perBatch) {
        const rem = Math.max(1, nextUnlockAt - failedCount);
        return sendJson(res, 400, {
          errorAr: `استنفدت تلميحات هذه المرحلة. حاول ${rem} محاولة إضافية لفتح دفعة تلميحات جديدة.`,
          errorEn: `You used all hints for this stage. Make ${rem} more attempt(s) to unlock a new hint batch.`,
          nextUnlockAt,
          maxSteps: unlockedBatches * perBatch
        });
      }
      const fallbackHintsAr = [
        'تلميح تفكيري: اقرأ المطلوب في المسألة وحدد العلاقة المنطقية بين المدخلات والمخرجات على مثال بسيط.',
        'تلميح للتفكير: جرّب تقسيم المشكلة لخطوات أصغر وفكّر كيف تتغير الإجابة عندما يكبر حجم المدخلات.',
        'تلميح أخير: راجع الحالات الخاصة مثل القيم الصغرى أو الحدود القصوى المسموحة في المسألة.',
        'تلميح إضافي: تتبّع الكود يدوياً على أصغر حالة اختبار خاطئة وقارن كل خطوة بالمتوقع.',
        'تلميح إضافي: تأكد من حدود الأنواع الرقمية ومن معالجة الحالات الحدية (Edge Cases) بشكل صحيح.',
        'تلميح إضافي: فكّر في ترتيب العمليات وهل هناك شرط يتوقف مبكراً أو حالة مفقودة.'
      ];
      const fallbackHintsEn = [
        'Thinking Hint: Re-read the problem statement and trace the logical relation between input and output on a small example.',
        'Thinking Hint: Try breaking the problem into smaller steps and observe how the answer changes as input size grows.',
        'Final Hint: Check edge cases such as minimum values, negative numbers, or maximum constraints.',
        'Extra Hint: Dry-run your logic step by step on the smallest failing test case and compare with the expected result.',
        'Extra Hint: Double-check integer overflow limits and boundary conditions.',
        'Extra Hint: Review your loop/condition order for early-exit or missing edge-case branches.'
      ];
      const prevHints = Array.isArray(body.previousHints) ? body.previousHints.slice(-5).join(' | ') : '';
      const aiRaw = await callAbliteratorAI(
        [
          {
            role: 'system',
            content: 'You are a programming mentor. Return a JSON object ONLY with keys "ar" and "en", each containing ONE short conceptual thinking hint (step ' + step + '). Help the student think about the idea ONLY. NEVER mention variable names, function names, data structures, or write any code. Do NOT repeat previous hints.'
          },
          {
            role: 'user',
            content: `Problem: ${problem.titleEn || problem.titleAr}\nDescription: ${String(problem.description || '').slice(0, 500)}\nConstraints: ${problem.constraints || ''}\nStep: ${step}\nPrevious hints: ${prevHints || 'None'}`
          }
        ],
        { temperature: 0.4, maxTokens: 500 }
      );
      let hintAr = '';
      let hintEn = '';
      if (aiRaw) {
        try {
          const jsonStr = aiRaw.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
          const parsed = JSON.parse(jsonStr);
          if (parsed && typeof parsed === 'object') {
            hintAr = String(parsed.ar || '').trim();
            hintEn = String(parsed.en || '').trim();
          }
        } catch (_) {}
      }
      const fbIdx = (step - 1) % fallbackHintsAr.length;
      if (!hintAr) hintAr = fallbackHintsAr[fbIdx];
      if (!hintEn) hintEn = fallbackHintsEn[fbIdx];
      return sendJson(res, 200, {
        hint: hintEn,
        hintAr,
        hintEn,
        step,
        maxSteps: unlockedBatches * perBatch,
        nextUnlockAt
      });
    }

function buildContestStandings(db, contest, opts = {}) {
  const probs = contest.problems || [];
  const freezeMs = getContestFreezeMs(contest);
  const endMs = getContestEndMs(contest);
  const now = Date.now();
  const isEnded = contest.status === 'ended' || (endMs !== null && now >= endMs);
  const isFrozen = !isEnded && freezeMs !== null && now >= freezeMs;
  const viewerUserId = opts.viewerUserId || null;
  const forAdmin = !!opts.forAdmin;

  const subs = (db.submissions || [])
    .filter(s => {
      if (s.contestId !== contest.id) return false;
      if (isFrozen && !forAdmin) {
        const subMs = Date.parse(s.createdAt || '');
        if (!Number.isNaN(subMs) && subMs >= freezeMs) {
          if (!viewerUserId || s.userId !== viewerUserId) return false;
        }
      }
      return true;
    })
    .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
  const startMs = getContestStartMs(contest) || now;
  const penaltyPerWrong = Number(contest.penalty) || 20;

  const participantIds = new Set(contest.registeredUserIds || []);
  for (const s of subs) {
    if (s.userId) participantIds.add(s.userId);
  }

  const firstSolveByCode = {};
  const byUser = {};
  for (const uid of participantIds) {
    const u = (db.users || []).find(x => x.id === uid);
    byUser[uid] = {
      userId: uid,
      name: u ? u.name : uid,
      solved: 0,
      penalty: 0,
      cells: {}
    };
    for (const p of probs) {
      byUser[uid].cells[p.code] = { status: 'new', attempts: 0, wrongBeforeAc: 0, solveMinutes: 0, isFirstSolve: false };
    }
  }

  for (const s of subs) {
    const uid = s.userId;
    if (!uid || !byUser[uid]) continue;
    const code = s.problemCode || (probs.find(p => p.problemId === s.problemId || p.title === s.problemTitle)?.code);
    if (!code) continue;
    const cell = byUser[uid].cells[code] || (byUser[uid].cells[code] = { status: 'new', attempts: 0, wrongBeforeAc: 0, solveMinutes: 0, isFirstSolve: false });
    if (cell.status === 'solved') continue;
    cell.attempts++;
    if (s.verdict === 'AC') {
      cell.status = 'solved';
      const subMs = Date.parse(s.createdAt || '') || Date.now();
      cell.solveMinutes = Math.max(1, Math.round((subMs - startMs) / 60000));
      if (!firstSolveByCode[code]) {
        firstSolveByCode[code] = uid;
        cell.isFirstSolve = true;
      }
    } else {
      cell.status = 'attempted';
      cell.wrongBeforeAc++;
    }
  }

  const rows = Object.values(byUser).map(r => {
    let solved = 0;
    let penalty = 0;
    for (const p of probs) {
      const c = r.cells[p.code];
      if (c && c.status === 'solved') {
        solved++;
        penalty += c.solveMinutes + (c.wrongBeforeAc * penaltyPerWrong);
      }
    }
    return { ...r, solved, penalty };
  }).sort((a, b) => (b.solved - a.solved) || (a.penalty - b.penalty) || a.name.localeCompare(b.name));

  rows.forEach((r, idx) => { r.rank = idx + 1; });

  return {
    contestId: contest.id,
    title: contest.title,
    penaltyPerWrong,
    frozen: isFrozen,
    freezeTime: contest.freezeTime || '',
    problems: probs.map(p => ({ code: p.code, title: p.title })),
    firstSolveByCode,
    rows
  };
}

    if (pathname === '/api/v1/submissions' && req.method === 'POST') {
      if (!checkRateLimit(`sub:${clientIp}`, 15)) {
        return sendJson(res, 429, { error: 'محاولات تسليم كثيرة، انتظر دقيقة ثم حاول مجدداً.' });
      }
      const body = await readBody(req, 256 * 1024);
      let problem = (db.problems || []).find(p => p.id === body.problemId);
      let activeContest = null;
      let contestProb = null;
      if (body.contestId) {
        activeContest = (db.contests || []).find(c => c.id === body.contestId);
        if (activeContest) {
          const endStr = (activeContest.endDate || activeContest.date) && activeContest.endTime
            ? `${activeContest.endDate || activeContest.date}T${activeContest.endTime}:00`
            : '';
          const endMs = endStr ? Date.parse(endStr) : NaN;
          if (activeContest.status === 'ended' || (!Number.isNaN(endMs) && Date.now() >= endMs)) {
            return sendJson(res, 400, { error: 'انتهت المسابقة، لا يمكن إرسال حلول جديدة.' });
          }
          contestProb = (activeContest.problems || []).find(p =>
            (body.problemCode && p.code === body.problemCode) || (body.problemId && p.problemId === body.problemId)
          );
          if (!problem && contestProb) {
            problem = {
              id: contestProb.problemId || `${activeContest.id}-${contestProb.code}`,
              titleAr: contestProb.title,
              titleEn: contestProb.title,
              points: 100,
              compareMode: contestProb.compareMode || 'trim',
              checkerCode: contestProb.checkerCode || '',
              timeLimit: contestProb.timeLimit || 1000,
              memoryLimit: contestProb.memoryLimit || 256,
              testCases: contestProb.testCases || []
            };
          }
        }
      }
      if (!problem) return sendJson(res, 404, { error: 'Problem not found' });

      const sourceCode = String(body.sourceCode || '');
      if (!sourceCode.trim()) {
        return sendJson(res, 400, { error: 'يرجى كتابة كود الحل أو إرفاق ملف قبل الإرسال.' });
      }
      if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(sourceCode)) {
        return sendJson(res, 400, { error: 'غير مسموح بكتابة أي حروف عربية داخل كود الحل أو الملف المرفوع.' });
      }
      if (/\b(system|popen|execve|execl|execvp|fork|vfork|os\.system|subprocess|__import__|Runtime\.getRuntime|ProcessBuilder|ctypes|syscall)\s*\(|\/etc\/passwd|\/proc\/self/i.test(sourceCode)) {
        return sendJson(res, 400, { error: 'تم رفض الكود لأسباب أمنية (استخدام دوال نظام غير مسموحة).' });
      }

      const filename = String(body.filename || '');
      const explicitLang = String(body.language || '');
      if (filename && explicitLang) {
        const extLang = detectLanguageFromFilename(filename, '');
        const ext = path.extname(filename).toLowerCase();
        if (['.c', '.cpp', '.cc', '.cxx', '.py', '.java'].includes(ext) && extLang !== explicitLang) {
          return sendJson(res, 400, { error: `امتداد الملف (${ext}) لا يتطابق مع الكومبايلر المختار (${explicitLang}).` });
        }
      }

      let detectedCodeLang = '';
      if (/\bpublic\s+class\b|System\.out\.print|public\s+static\s+void\s+main/.test(sourceCode)) detectedCodeLang = 'Java';
      else if (/#include\s*<\s*(iostream|bits\/stdc\+\+\.h|vector|string|algorithm|map|set|queue|stack|cmath|cstring|iomanip|numeric|unordered_map|unordered_set|utility|tuple|array)\s*>|using\s+namespace\s+std\b|\bstd::|\bcin\s*>>|\bcout\s*<</.test(sourceCode)) detectedCodeLang = 'C++';
      else if (/(^|\n)\s*(def\s+\w+\s*\(|from\s+\w+\s+import\b|import\s+(sys|math|collections|itertools|heapq|bisect)\b|print\s*\(|input\s*\()/m.test(sourceCode) && !/#include/.test(sourceCode) && !/;/.test(sourceCode)) detectedCodeLang = 'Python';
      else if (/#include\s*<\s*stdio\.h\s*>/.test(sourceCode) && !/#include\s*<\s*(iostream|bits\/stdc\+\+\.h|vector|string)\s*>|using\s+namespace\s+std/.test(sourceCode)) detectedCodeLang = 'C';
      if (detectedCodeLang && explicitLang && detectedCodeLang !== explicitLang) {
        return sendJson(res, 400, { error: `الكود المكتوب بلغة ${detectedCodeLang}، برجاء اختيار كومبايلر ${detectedCodeLang}.` });
      }

      const language = detectLanguageFromFilename(filename, explicitLang);
      const allowed = db.collegeSettings?.languages || ['C', 'C++', 'Java', 'Python'];
      if (!allowed.includes(language)) {
        return sendJson(res, 400, { error: `اللغة ${language} غير مسموحة في إعدادات الكلية.` });
      }

      const result = judgeSubmission(problem, language, sourceCode);
      const sub = {
        id: 'sub-' + Date.now(),
        userId: activeStudent.id,
        userEmail: activeStudent.email || '',
        userName: activeStudent.name || '',
        problemId: problem.id,
        problemCode: body.problemCode || contestProb?.code || '',
        problemTitle: problem.titleEn || problem.titleAr || '',
        contestId: body.contestId || null,
        language,
        verdict: result.verdict,
        runtimeMs: result.runtimeMs,
        memoryMb: result.memoryMb,
        failedTest: result.failedTest,
        failedLabel: result.failedLabel,
        actualOutput: result.actualOutput,
        expectedOutput: result.expectedOutput,
        failedInput: result.failedInput || '',
        sourceCode: String(body.sourceCode || '').slice(0, 10000),
        createdAt: new Date().toISOString()
      };
      db.submissions.unshift(sub);

      if (result.verdict === 'AC' && !body.contestId) {
        activeStudent.solvedProblemIds = activeStudent.solvedProblemIds || [];
        if (!activeStudent.solvedProblemIds.includes(problem.id)) {
          const earnedPts = Number(problem.points) || 100;
          activeStudent.solvedProblemIds.push(problem.id);
          activeStudent.points = (Number(activeStudent.points) || 0) + earnedPts;
          sub.points = earnedPts;
          activeStudent.pointsHistory = Array.isArray(activeStudent.pointsHistory) ? activeStudent.pointsHistory : [];
          activeStudent.pointsHistory.unshift({
            id: 'pt-' + Date.now(),
            reasonAr: problem.titleAr || problem.titleEn || 'حل مسألة',
            reasonEn: problem.titleEn || problem.titleAr || 'Problem Solved',
            delta: earnedPts,
            createdAt: new Date().toISOString()
          });
          problem.solved = (Number(problem.solved) || 0) + 1;
        }
      }
      if (result.verdict === 'AC' && activeContest) {
        const freezeMs = getContestFreezeMs(activeContest);
        const endMs = getContestEndMs(activeContest);
        const nowMs = Date.now();
        const isBlindNow = freezeMs !== null && nowMs >= freezeMs && !(activeContest.status === 'ended' || (endMs !== null && nowMs >= endMs));
        if (!isBlindNow) {
          const pCode = sub.problemCode;
          const prevAc = (db.submissions || []).some(s =>
            s.id !== sub.id
            && s.contestId === activeContest.id
            && s.verdict === 'AC'
            && (s.problemCode === pCode || s.problemId === sub.problemId)
          );
          if (!prevAc && activeStudent.telegramLinked && activeStudent.telegramChatId) {
            const { token } = await getTelegramConfig(db);
            if (token) {
              const pName = contestProb?.title || problem.titleEn || problem.titleAr || pCode;
              const fsText = `🏆 First Solve!\n\nCongratulations ${activeStudent.nameEn || activeStudent.name}!\nYou are the FIRST contestant to solve Problem ${pCode}: ${pName} in "${activeContest.title}".`;
              fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: activeStudent.telegramChatId, text: fsText })
              }).catch(() => {});
            }
          }
        }
      }
      activeStudent.lastAr = 'الآن';
      activeStudent.lastEn = 'Just now';
      writeLocalDb(db);
      broadcastEvent('submission', { userId: activeStudent.id, problemId: problem.id, contestId: body.contestId || null, problemCode: body.problemCode || '', verdict: sub.verdict });

      return sendJson(res, 201, { submission: sub, studentPoints: activeStudent.points });
    }

    if (pathname === '/api/v1/quiz/start' && req.method === 'GET') {
      const targetLevel = Math.max(1, Math.min(4, Number(urlObj.searchParams.get('level')) || 2));
      const quizType = urlObj.searchParams.get('type') === 'level_up' ? 'level_up' : 'placement';
      const cfg = db.quizSettings || { count: 12 };
      const allQs = db.questionBank || [];
      if (!allQs.length) {
        return sendJson(res, 200, { targetLevel, quizType, total: 0, questions: [], empty: true });
      }

      let pool = allQs.filter(q => {
        const qLv = Number(q.level) || 1;
        const lvMatch = quizType === 'placement' ? (qLv >= 1 && qLv <= targetLevel) : (qLv === targetLevel);
        const typeMatch = !q.quizType || q.quizType === 'both' || q.quizType === quizType;
        return lvMatch && typeMatch;
      });
      if (!pool.length) {
        pool = allQs.filter(q => quizType === 'placement' ? (Number(q.level) || 1) <= targetLevel : (Number(q.level) || 1) === targetLevel);
      }
      if (!pool.length) pool = allQs;

      // Shuffle randomly so each quiz attempt gets random questions from the bank
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      const count = Math.min(cfg.count || 12, Math.max(1, shuffled.length));
      const selected = [];
      for (let i = 0; i < count; i++) {
        const q = shuffled[i % shuffled.length];
        selected.push({
          id: q.id,
          level: Number(q.level) || 1,
          quizType: q.quizType || quizType,
          titleAr: q.titleAr,
          titleEn: q.titleEn,
          topicAr: q.topicAr,
          type: q.type,
          codeSnippet: q.codeSnippet || '',
          options: q.options || ['4', '10', '15', '24']
        });
      }
      return sendJson(res, 200, { targetLevel, quizType, total: selected.length, questions: selected });
    }

    if (pathname === '/api/v1/quiz/submit' && req.method === 'POST') {
      const body = await readBody(req);
      const targetLevel = Math.max(1, Math.min(4, Number(body.targetLevel) || 2));
      const quizType = body.quizType === 'level_up' ? 'level_up' : 'placement';
      const answers = body.answers || {};
      const qs = db.questionBank || [];
      const cfg = db.quizSettings || { promotePct: 100, stayPct: 50 };

      let correct = 0;
      let total = 0;
      const topicErrors = {};
      const levelBuckets = {};
      Object.entries(answers).forEach(([qId, ans]) => {
        const q = qs.find(x => x.id === qId);
        if (!q) return;
        const qLv = Number(q.level) || 1;
        total++;
        q.shownTo = (q.shownTo || 0) + 1;
        if (!topicErrors[q.topicAr]) topicErrors[q.topicAr] = { wrong: 0, total: 0 };
        if (!levelBuckets[qLv]) levelBuckets[qLv] = { correct: 0, total: 0 };
        topicErrors[q.topicAr].total++;
        levelBuckets[qLv].total++;
        if (String(ans) === String(q.correctAnswer)) {
          correct++;
          levelBuckets[qLv].correct++;
          q.correctCount = (q.correctCount || 0) + 1;
        } else {
          topicErrors[q.topicAr].wrong++;
          q.wrongCount = (q.wrongCount || 0) + 1;
        }
      });

      const levelBreakdown = Object.entries(levelBuckets)
        .map(([lv, st]) => ({
          level: Number(lv),
          correct: st.correct,
          total: st.total,
          pct: st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0
        }))
        .sort((a, b) => a.level - b.level);

      const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
      let passed = false;
      let unlockedLevel = activeStudent?.level || 1;

      if (quizType === 'level_up') {
        passed = scorePct >= (cfg.stayPct || 50);
        if (passed) unlockedLevel = Math.max(unlockedLevel, targetLevel);
      } else {
        if (scorePct >= (cfg.promotePct || 100)) {
          passed = true;
          unlockedLevel = Math.min(4, targetLevel + 1);
        } else {
          let highestConsecutive = 1;
          for (let lv = 1; lv <= targetLevel; lv++) {
            const b = levelBreakdown.find(x => x.level === lv);
            if (!b || b.pct >= (cfg.stayPct || 50)) {
              highestConsecutive = lv;
            } else {
              break;
            }
          }
          unlockedLevel = highestConsecutive;
          passed = unlockedLevel >= targetLevel;
        }
      }

      if (activeStudent && unlockedLevel > activeStudent.level) {
        activeStudent.level = unlockedLevel;
      }

      const weakTopics = Object.entries(topicErrors).map(([topic, stat]) => ({
        topic,
        errorPct: Math.round((stat.wrong / Math.max(1, stat.total)) * 100)
      })).sort((a, b) => b.errorPct - a.errorPct);

      const fallbackWeak = weakTopics.length ? weakTopics : [
        { topic: 'DP أساسي', errorPct: 60 },
        { topic: 'رسوم أساسية', errorPct: 40 }
      ];

      const weakest = fallbackWeak[0]?.topic || 'DP أساسي';
      const levelSummaryAr = levelBreakdown.map(b => `المستوى ${b.level}: ${b.pct}%`).join('، ');
      const levelSummaryEn = levelBreakdown.map(b => `Level ${b.level}: ${b.pct}%`).join(', ');
      const fallbackReportAr = quizType === 'placement'
        ? `نتيجتك الإجمالية ${scorePct}% (${levelSummaryAr}). تم فتح المستوى ${unlockedLevel} لك، وننصحك بمراجعة (${weakest}) أولاً لتقوية أساسك.`
        : (passed
          ? `مبروك! حققت ${scorePct}% ونجحت في اجتياز اختبار الانتقال إلى المستوى ${unlockedLevel}.`
          : `حصلت على ${scorePct}% (المطلوب ${cfg.stayPct || 50}% للانتقال). ركّز على مراجعة (${weakest}) ثم أعد المحاولة.`);
      const fallbackReportEn = quizType === 'placement'
        ? `Your overall score is ${scorePct}% (${levelSummaryEn}). Level ${unlockedLevel} is unlocked for you; focus on reviewing (${weakest}) first.`
        : (passed
          ? `Congratulations! You scored ${scorePct}% and passed the promotion quiz to Level ${unlockedLevel}.`
          : `You scored ${scorePct}% (${cfg.stayPct || 50}% required to advance). Focus on reviewing (${weakest}) and try again.`);

      const aiQuizReportAr = await callAbliteratorAI(
        [
          {
            role: 'system',
            content: 'Write a concise 2-3 sentence Arabic assessment for a student quiz. Mention their per-level percentages if placement quiz, which level is opened for them, and specific topics to review. Do not mention grading rules.'
          },
          {
            role: 'user',
            content: `Quiz Type: ${quizType}\nTarget Level: ${targetLevel}\nUnlocked Level: ${unlockedLevel}\nTotal Score: ${scorePct}%\nPer-Level Breakdown: ${levelSummaryEn || 'N/A'}\nTopic Error Rates: ${fallbackWeak.map(w => `${w.topic}: ${w.errorPct}%`).join(', ')}`
          }
        ],
        { temperature: 0.3, maxTokens: 500 }
      );
      const aiQuizReportEn = await callAbliteratorAI(
        [
          {
            role: 'system',
            content: 'Write a concise 2-3 sentence English assessment for a student quiz. Mention their per-level percentages if placement quiz, which level is unlocked for them, and specific topics to review. Do not mention grading rules.'
          },
          {
            role: 'user',
            content: `Quiz Type: ${quizType}\nTarget Level: ${targetLevel}\nUnlocked Level: ${unlockedLevel}\nTotal Score: ${scorePct}%\nPer-Level Breakdown: ${levelSummaryEn || 'N/A'}\nTopic Error Rates: ${fallbackWeak.map(w => `${w.topic}: ${w.errorPct}%`).join(', ')}`
          }
        ],
        { temperature: 0.3, maxTokens: 500 }
      );
      const aiReportAr = aiQuizReportAr || fallbackReportAr;
      const aiReportEn = aiQuizReportEn || fallbackReportEn;

      const attempt = {
        id: 'qa-' + Date.now(),
        userId: activeStudent?.id || 'usr-stu-3',
        userEmail: activeStudent?.email || '',
        quizType,
        targetLevel,
        unlockedLevel,
        scorePct,
        passed,
        levelBreakdown,
        weakTopics: fallbackWeak,
        aiReport: aiReportAr,
        aiReportAr,
        aiReportEn,
        createdAt: new Date().toISOString()
      };
      db.quizAttempts = db.quizAttempts || [];
      db.quizAttempts.unshift(attempt);
      writeLocalDb(db);

      return sendJson(res, 200, attempt);
    }

    if (pathname === '/api/v1/leaderboard' && req.method === 'GET') {
      const scope = urlObj.searchParams.get('scope') || 'level';
      const students = (db.users || [])
        .filter(u => u.role === 'student' && u.status !== 'disabled')
        .filter(u => scope === 'all' || Number(u.level) === Number(activeStudent?.level || 2))
        .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0))
        .map((u, idx) => ({
          rank: idx + 1,
          id: u.id,
          name: u.name,
          nameEn: u.nameEn || u.name,
          level: u.level,
          points: Number(u.points) || 0,
          isMe: activeStudent && u.id === activeStudent.id
        }));

      const myRow = students.find(s => s.isMe);
      const aboveRow = myRow && myRow.rank > 1 ? students[myRow.rank - 2] : null;
      const pointsNeeded = aboveRow ? Math.max(10, aboveRow.points - myRow.points) : 0;

      return sendJson(res, 200, {
        myLevel: activeStudent?.level || 2,
        myRank: myRow ? myRow.rank : students.length,
        totalStudents: students.length,
        pointsNeeded,
        podium: students.slice(0, 3),
        rows: students
      });
    }

    if (pathname === '/api/v1/contests' && req.method === 'GET') {
      try { checkAndNotifyStartedContests(db, sendTelegramNotification); } catch (_) {}
      const now = Date.now();
      const userCreatedMs = (activeStudent?.role === 'student' && activeStudent?.createdAt) ? Date.parse(activeStudent.createdAt) : NaN;
      const contests = (db.contests || []).filter(c => {
        if (Number.isNaN(userCreatedMs)) return true;
        const endMs = getContestEndMs(c);
        const isEndedBeforeJoin = (c.status === 'ended' || (endMs !== null && endMs < userCreatedMs));
        if (!isEndedBeforeJoin) return true;
        const isReg = (c.registeredUserIds || []).includes(activeStudent.id);
        const hasSubs = (db.submissions || []).some(s => s.userId === activeStudent.id && s.contestId === c.id);
        return isReg || hasSubs;
      }).map(c => {
        const startMs = getContestStartMs(c);
        const endMs = getContestEndMs(c);
        const effectiveStatus = (c.status !== 'draft' && endMs !== null && now >= endMs) ? 'ended' : c.status;
        const canCancel = startMs === null ? true : (startMs - now > 24 * 60 * 60 * 1000);
        const stuSubs = activeStudent
          ? (db.submissions || [])
              .filter(s => s.userId === activeStudent.id && s.contestId === c.id)
              .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
          : [];
        const myProblemStatus = {};
        for (const pr of (c.problems || [])) {
          const pSubs = stuSubs.filter(s => s.problemId === pr.problemId || s.problemCode === pr.code || s.problemTitle === pr.title);
          if (pSubs.some(s => s.verdict === 'AC')) myProblemStatus[pr.code] = 'solved';
          else if (pSubs.length) myProblemStatus[pr.code] = 'attempted';
          else myProblemStatus[pr.code] = 'new';
        }
        const mySolved = Object.values(myProblemStatus).filter(v => v === 'solved').length;
        const isReg = (c.registeredUserIds || []).includes(activeStudent?.id);
        const didParticipate = isReg || stuSubs.length > 0;
        let myRank = c.myRank || null;
        let myTime = c.myTime || null;
        let participantsCount = (c.registeredUserIds || []).length || c.participants || 0;
        if (effectiveStatus === 'ended' || didParticipate) {
          const st = buildContestStandings(db, c, { viewerUserId: activeStudent?.id || null });
          participantsCount = st.rows.length;
          const myStRow = activeStudent ? st.rows.find(r => r.userId === activeStudent.id) : null;
          if (myStRow && (stuSubs.length > 0 || isReg)) {
            myRank = myStRow.rank;
            myTime = myStRow.penalty;
          }
        }
        const visibleQuestions = isReg
          ? (c.questions || []).filter(q => q.audience === 'all' || (activeStudent && q.userId === activeStudent.id))
          : [];
        return {
          ...c,
          questions: visibleQuestions,
          status: effectiveStatus,
          isRegistered: isReg,
          didParticipate,
          myRank,
          myTime,
          participants: participantsCount,
          canCancel,
          myProblemStatus,
          mySolved,
          mySubmissions: stuSubs.map(s => ({
            id: s.id,
            problemId: s.problemId,
            problemCode: s.problemCode || '',
            problemTitle: s.problemTitle || '',
            language: s.language,
            verdict: s.verdict,
            runtimeMs: s.runtimeMs,
            createdAt: s.createdAt
          }))
        };
      });
      return sendJson(res, 200, { contests });
    }

    const cntStandingsMatch = pathname.match(/^\/api\/v1\/contests\/([^/]+)\/standings$/);
    if (cntStandingsMatch && req.method === 'GET') {
      const cid = decodeURIComponent(cntStandingsMatch[1]);
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      const opts = isAdminUser(activeStudent) ? { forAdmin: true } : { viewerUserId: activeStudent?.id || null };
      return sendJson(res, 200, buildContestStandings(db, contest, opts));
    }

    const cntTabMatch = pathname.match(/^\/api\/v1\/contests\/([^/]+)\/tab-switch$/);
    if (cntTabMatch && req.method === 'POST') {
      const cid = decodeURIComponent(cntTabMatch[1]);
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      contest.tabViolations = Array.isArray(contest.tabViolations) ? contest.tabViolations : [];
      contest.tabViolations.unshift({
        userId: activeStudent?.id || '',
        userName: activeStudent?.name || '',
        at: new Date().toISOString()
      });
      if (contest.tabViolations.length > 200) contest.tabViolations.length = 200;
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    const cntRegMatch = pathname.match(/^\/api\/v1\/contests\/([^/]+)\/register$/);
    if (cntRegMatch && req.method === 'POST') {
      const cid = cntRegMatch[1];
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      const startMs = getContestStartMs(contest);
      if (startMs !== null && Date.now() >= startMs) {
        return sendJson(res, 400, { error: 'عذراً، بدأت المسابقة بالفعل ولا يمكن التسجيل بعد بدايتها.' });
      }
      contest.registeredUserIds = contest.registeredUserIds || [];
      if (!contest.registeredUserIds.includes(activeStudent.id)) {
        const cap = Math.max(1, Number(contest.capacity) || 40);
        if (contest.registeredUserIds.length >= cap) {
          return sendJson(res, 400, { error: 'عذراً، اكتملت المقاعد.' });
        }
        contest.registeredUserIds.push(activeStudent.id);
        contest.registered = contest.registeredUserIds.length;
        contest.capacity = cap;
        writeLocalDb(db);
      }
      return sendJson(res, 200, { ok: true, registered: contest.registeredUserIds.length, capacity: Number(contest.capacity) || 40 });
    }

    if (cntRegMatch && req.method === 'DELETE') {
      const cid = cntRegMatch[1];
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      const startMs = getContestStartMs(contest);
      if (startMs !== null && startMs - Date.now() <= 24 * 60 * 60 * 1000) {
        return sendJson(res, 400, { error: 'عذراً، لا يمكن إلغاء الحجز قبل بداية الهاكاثون بأقل من 24 ساعة.' });
      }
      contest.registeredUserIds = contest.registeredUserIds || [];
      if (contest.registeredUserIds.includes(activeStudent.id)) {
        contest.registeredUserIds = contest.registeredUserIds.filter(id => id !== activeStudent.id);
        contest.registered = contest.registeredUserIds.length;
        writeLocalDb(db);
      }
      return sendJson(res, 200, { ok: true, registered: contest.registeredUserIds.length, capacity: Number(contest.capacity) || 40 });
    }

    const cntQSyncMatch = pathname.match(/^\/api\/v1\/contests\/([^/]+)\/questions\/sync$/);
    if (cntQSyncMatch && req.method === 'GET') {
      const cid = decodeURIComponent(cntQSyncMatch[1]);
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      if (!activeAdmin && (!activeStudent || !(contest.registeredUserIds || []).includes(activeStudent.id))) {
        return sendJson(res, 200, { questions: [] });
      }
      const list = activeAdmin
        ? (contest.questions || [])
        : (contest.questions || []).filter(q => q.audience === 'all' || (activeStudent && q.userId === activeStudent.id));
      return sendJson(res, 200, { questions: list });
    }

    const cntQMatch = pathname.match(/^\/api\/v1\/contests\/([^/]+)\/questions$/);
    if (cntQMatch && req.method === 'POST') {
      const cid = cntQMatch[1];
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      const body = await readBody(req);
      const probCode = String(body.problem || 'A');
      const probObj = (contest.problems || []).find(p => p.code === probCode);
      const q = {
        id: 'cq-' + Date.now(),
        userId: activeStudent.id,
        student: activeStudent.name,
        problem: probCode,
        problemTitle: probObj ? probObj.title : '',
        question: String(body.question || '').trim(),
        answered: false,
        reply: '',
        audience: 'student',
        createdAt: new Date().toISOString()
      };
      if (!q.question) return sendJson(res, 400, { error: 'يرجى كتابة السؤال.' });
      contest.questions = contest.questions || [];
      contest.questions.unshift(q);
      writeLocalDb(db);
      broadcastEvent('contest-question', { contestId: cid, question: q });
      return sendJson(res, 201, { question: q });
    }

    if (pathname === '/api/v1/notifications' && req.method === 'GET') {
      const source = urlObj.searchParams.get('source') || 'all';
      const uid = activeStudent?.id;
      const allList = (db.notifications || [])
        .filter(n => isNotifVisibleToStudent(db, n, activeStudent))
        .map(n => ({
          ...n,
          isRead: uid ? (n.readByUserIds || []).includes(uid) : false
        }));
      const list = allList.filter(n => {
        if (source === 'read') return n.isRead;
        if (source === 'all') return !n.isRead;
        return !n.isRead && (n.source || 'college') === source;
      });
      const unreadCount = allList.filter(n => !n.isRead).length;
      return sendJson(res, 200, { notifications: list, unreadCount });
    }

    const ntfReadMatch = pathname.match(/^\/api\/v1\/notifications\/([^/]+)\/read$/);
    if (ntfReadMatch && req.method === 'POST') {
      const nid = ntfReadMatch[1];
      const ntf = (db.notifications || []).find(n => n.id === nid);
      if (!ntf) return sendJson(res, 404, { error: 'Notification not found' });
      ntf.readByUserIds = ntf.readByUserIds || [];
      if (activeStudent?.id && !ntf.readByUserIds.includes(activeStudent.id)) {
        ntf.readByUserIds.push(activeStudent.id);
        writeLocalDb(db);
      }
      const uid = activeStudent?.id;
      const unreadCount = (db.notifications || []).filter(n =>
        isNotifVisibleToStudent(db, n, activeStudent)
        && !(n.readByUserIds || []).includes(uid)
      ).length;
      return sendJson(res, 200, { ok: true, unreadCount });
    }

    if (pathname === '/api/v1/admin/question-bank' && req.method === 'DELETE') {
      db.questionBank = [];
      addAudit(db, activeAdmin?.email, 'مسح جميع أسئلة الكويزات', 'Cleared all quiz questions');
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true, count: 0 });
    }

    if (pathname === '/api/v1/admin/question-bank' && req.method === 'POST') {
      const body = await readBody(req);
      const incoming = Array.isArray(body.questions) ? body.questions : [];
      if (!incoming.length) return sendJson(res, 400, { error: 'لا توجد أسئلة صالحة.' });
      db.questionBank = body.replace ? incoming : [...incoming, ...(db.questionBank || [])];
      addAudit(db, activeAdmin?.email, `رفع ${incoming.length} سؤال إلى بنك الأسئلة`);
      writeLocalDb(db);
      return sendJson(res, 200, { count: db.questionBank.length, questionBank: db.questionBank });
    }

    // ============ ADMIN ENDPOINTS ============
    if (pathname === '/api/v1/admin/overview' && req.method === 'GET') {
      const students = (db.users || [])
        .filter(u => u.role === 'student')
        .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0))
        .map((u, idx) => {
          const ls = formatLastSeen(db, u);
          return { ...sanitizeUser(u), lastAr: ls.ar, lastEn: ls.en, rank: idx + 1 };
        });
      const admins = (db.users || []).filter(u => isAdminUser(u)).map(u => {
        const ls = formatLastSeen(db, u);
        return { ...sanitizeUser(u), lastLoginAr: ls.ar, lastLoginEn: ls.en };
      });

      return sendJson(res, 200, {
        currentAdmin: activeAdmin ? sanitizeUser(activeAdmin) : null,
        students,
        admins,
        topics: db.topics || [],
        problems: db.problems || [],
        questionBank: db.questionBank || [],
        quizSettings: db.quizSettings || {},
        contests: db.contests || [],
        notifications: db.notifications || [],
        notifSettings: db.notifSettings || {},
        collegeSettings: db.collegeSettings || {},
        auditLogs: db.auditLogs || [],
        quizAttempts: db.quizAttempts || [],
        submissions: (db.submissions || []).slice(0, 100)
      });
    }

    const adminStuMatch = pathname.match(/^\/api\/v1\/admin\/students\/([^/]+)$/);
    if (adminStuMatch && req.method === 'PATCH') {
      const sid = decodeURIComponent(adminStuMatch[1]);
      const stu = (db.users || []).find(u => u.id === sid && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'Student not found' });
      const body = await readBody(req);
      if (body.email !== undefined) {
        const nextEmail = String(body.email || '').trim().toLowerCase();
        if (!nextEmail || !nextEmail.includes('@')) return sendJson(res, 400, { error: 'Invalid email address' });
        const conflict = (db.users || []).find(u => u.id !== stu.id && String(u.email || '').toLowerCase() === nextEmail);
        if (conflict) return sendJson(res, 409, { error: 'Email already in use' });
        stu.email = nextEmail;
      }
      if (body.academicNumber !== undefined) {
        stu.academicNumber = String(body.academicNumber || '').trim();
      }
      if (body.points !== undefined && body.points !== '' && !Number.isNaN(Number(body.points))) {
        const oldPoints = Number(stu.points) || 0;
        const nextPoints = Math.max(0, Math.round(Number(body.points)));
        const delta = nextPoints - oldPoints;
        stu.points = nextPoints;
        if (delta !== 0) {
          stu.pointsHistory = Array.isArray(stu.pointsHistory) ? stu.pointsHistory : [];
          stu.pointsHistory.unshift({
            id: 'pt-' + Date.now(),
            reasonAr: 'تعديل من الإدارة',
            reasonEn: 'Admin adjustment',
            delta,
            createdAt: new Date().toISOString()
          });
        }
      }
      if (body.level !== undefined) stu.level = Math.max(1, Math.min(4, Number(body.level) || 1));
      if (body.status !== undefined) stu.status = body.status === 'disabled' ? 'disabled' : 'active';
      addAudit(db, activeAdmin?.email, `Updated student ${stu.name} (${stu.email})`, `تحديث بيانات الطالب ${stu.name}`);
      writeLocalDb(db);
      return sendJson(res, 200, { student: sanitizeUser(stu) });
    }

    if (adminStuMatch && req.method === 'DELETE') {
      const sid = decodeURIComponent(adminStuMatch[1]);
      const stu = (db.users || []).find(u => u.id === sid && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'Student not found' });
      db.users = (db.users || []).filter(u => u.id !== sid);
      db.sessions = (db.sessions || []).filter(s => s.userId !== sid);
      if (Array.isArray(db.contestRegistrations)) {
        db.contestRegistrations = db.contestRegistrations.filter(r => r.userId !== sid);
      }
      addAudit(db, activeAdmin?.email, `Deleted student account ${stu.name} (${stu.email})`, `حذف حساب الطالب ${stu.name}`);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true, deletedId: sid });
    }

    if (pathname === '/api/v1/admin/problems' && req.method === 'POST') {
      const body = await readBody(req);
      const lvNum = Number(body.level) || 1;
      const matchedTopic = (db.topics || []).find(t =>
        (body.topicId && t.id === body.topicId)
        || (Number(t.level) === lvNum && (t.nameEn === body.topicEn || t.nameAr === body.topicAr || t.nameEn === body.topicAr || t.nameAr === body.topicEn))
      );
      const prob = {
        id: body.id || 'prob-' + Date.now(),
        topicId: matchedTopic ? matchedTopic.id : (body.topicId || ''),
        titleAr: body.titleAr || 'مسألة جديدة',
        titleEn: body.titleEn || body.titleAr || 'New Problem',
        level: lvNum,
        topicAr: matchedTopic ? matchedTopic.nameAr : (body.topicAr || ''),
        topicEn: matchedTopic ? matchedTopic.nameEn : (body.topicEn || body.topicAr || ''),
        sourceType: body.sourceType || 'topic',
        sourceAr: body.sourceType === 'contest' ? 'مسابقة' : 'توبيك',
        sourceEn: body.sourceType === 'contest' ? 'Contest' : 'Topic',
        solved: Number(body.solved) || 0,
        points: Number(body.points) || 100,
        status: body.status || 'published',
        description: body.description || '',
        inputSpec: body.inputSpec || '',
        outputSpec: body.outputSpec || '',
        constraints: body.constraints || '',
        examples: body.examples || [],
        timeLimit: Number(body.timeLimit) || 1000,
        memoryLimit: Number(body.memoryLimit) || 256,
        compareMode: body.compareMode || 'trim',
        checkerCode: body.checkerCode || '',
        solutionNotes: body.solutionNotes || '',
        testCases: body.testCases || [{ index: 1, input: body.examples?.[0]?.input || '1', expected: body.examples?.[0]?.output || '1', visible: true, label: 'مثال المسألة' }]
      };
      const idx = (db.problems || []).findIndex(p => p.id === prob.id);
      if (idx > -1) db.problems[idx] = { ...db.problems[idx], ...prob };
      else db.problems.unshift(prob);
      addAudit(db, activeAdmin?.email, `حفظ/نشر المسألة: ${prob.titleAr}`);
      if (prob.status === 'published' && db.notifSettings?.onNewProblem !== false) {
        const probName = prob.titleEn || prob.titleAr || 'New Problem';
        const topicEn = prob.topicEn || prob.topicAr || 'General';
        const autoNtf = {
          id: 'ntf-' + Date.now(),
          kind: 'auto',
          source: 'college',
          problemId: prob.id,
          senderName: activeAdmin?.name || '',
          title: 'مسألة جديدة',
          titleEn: 'New Problem',
          message: `تمت إضافة مسألة جديدة في المستوى ${prob.level} (${topicEn}): ${probName}`,
          messageEn: `New problem added:\nProblem: ${probName}\nLevel: Level ${prob.level}\nTopic: ${topicEn}`,
          telegramText: `📌 New Problem Published\n\nProblem: ${probName}\nLevel: Level ${prob.level}\nTopic: ${topicEn}`,
          audience: `المستوى ${prob.level}`,
          audienceEn: `Level ${prob.level}`,
          timeAr: 'الآن',
          timeEn: 'Just now',
          createdAt: new Date().toISOString(),
          status: 'sent'
        };
        db.notifications.unshift(autoNtf);
        sendTelegramNotification(db, autoNtf);
      }
      writeLocalDb(db);
      return sendJson(res, 200, { problem: prob });
    }

    const adminProbDel = pathname.match(/^\/api\/v1\/admin\/problems\/([^/]+)$/);
    if (adminProbDel && req.method === 'DELETE') {
      db.problems = (db.problems || []).filter(p => p.id !== adminProbDel[1]);
      addAudit(db, activeAdmin?.email, `حذف مسألة ${adminProbDel[1]}`);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/v1/admin/topics' && req.method === 'POST') {
      const body = await readBody(req);
      const topic = {
        id: body.id || 'top-' + Date.now(),
        level: Number(body.level) || 2,
        order: Number(body.order) || 1,
        nameAr: body.nameAr || 'توبيك جديد',
        nameEn: body.nameEn || body.nameAr || 'New Topic',
        dependsOnAr: body.dependsOnAr || '—',
        dependsOnEn: body.dependsOnEn || body.dependsOnAr || '—',
        outcomeAr: body.outcomeAr || '',
        outcomeEn: body.outcomeEn || body.outcomeAr || '',
        resources: body.resources || []
      };
      const idx = (db.topics || []).findIndex(t => t.id === topic.id);
      if (idx > -1) db.topics[idx] = { ...db.topics[idx], ...topic };
      else db.topics.push(topic);
      writeLocalDb(db);
      return sendJson(res, 200, { topic });
    }

    if (pathname === '/api/v1/admin/contests' && req.method === 'POST') {
      const body = await readBody(req);
      const idx = (db.contests || []).findIndex(c => c.id === (body.id || ''));
      const existingCnt = idx > -1 ? db.contests[idx] : null;
      const cnt = {
        ...body,
        id: body.id || 'cnt-' + Date.now(),
        locationMode: body.locationMode === 'online' ? 'online' : 'in_person',
        registeredUserIds: body.registeredUserIds || existingCnt?.registeredUserIds || [],
        questions: body.questions || existingCnt?.questions || [],
        tabViolations: existingCnt?.tabViolations || []
      };
      const prevStatus = existingCnt ? existingCnt.status : null;
      if (existingCnt) {
        const prevStart = getContestStartMs(existingCnt);
        const nextStart = getContestStartMs(cnt);
        if (prevStart !== nextStart) cnt.startNotified = false;
        const prevFreeze = getContestFreezeMs(existingCnt);
        const nextFreeze = getContestFreezeMs(cnt);
        if (prevFreeze !== nextFreeze) cnt.freezeNotified = false;
        db.contests[idx] = { ...existingCnt, ...cnt };
      } else {
        db.contests.unshift(cnt);
      }
      if (cnt.status === 'open' && prevStatus !== 'open' && (db.notifSettings?.onContestOpen !== false)) {
        const cntNtf = {
          id: 'ntf-' + Date.now(),
          kind: 'auto',
          source: 'contests',
          contestId: cnt.id,
          senderName: activeAdmin?.name || '',
          title: `مسابقة جديدة: ${cnt.title}`,
          titleEn: `New Contest: ${cnt.title}`,
          message: `تم نشر مسابقة "${cnt.title}" (${cnt.startDate || cnt.date || ''} ${cnt.startTime || cnt.time || ''}). يمكنك حجز مقعدك الآن!`,
          messageEn: `Contest "${cnt.title}" has been published (${cnt.startDate || cnt.date || ''} ${cnt.startTime || cnt.time || ''}). Reserve your seat now!`,
          audience: cnt.level || 'كل الطلبة',
          audienceEn: cnt.level || 'All Students',
          timeAr: 'الآن',
          timeEn: 'Just now',
          createdAt: new Date().toISOString(),
          status: 'sent'
        };
        db.notifications = db.notifications || [];
        db.notifications.unshift(cntNtf);
        broadcastEvent('notification', cntNtf);
        sendTelegramNotification(db, cntNtf);
      }
      addAudit(db, activeAdmin?.email, `تحديث المسابقة: ${cnt.title}`);
      writeLocalDb(db);
      return sendJson(res, 200, { contest: cnt });
    }

    const adminCntNotifyStandings = pathname.match(/^\/api\/v1\/admin\/contests\/([^/]+)\/notify-standings$/);
    if (adminCntNotifyStandings && req.method === 'POST') {
      const cid = decodeURIComponent(adminCntNotifyStandings[1]);
      const contest = (db.contests || []).find(c => c.id === cid);
      if (!contest) return sendJson(res, 404, { error: 'Contest not found' });
      const standings = buildContestStandings(db, contest);
      const participantIds = Array.from(new Set([
        ...((contest.registeredUserIds || []).filter(Boolean)),
        ...standings.rows.map(r => r.userId).filter(Boolean)
      ]));
      const topLines = standings.rows.slice(0, 10).map(r => `#${r.rank} ${r.name} — ${r.solved} solved (${r.penalty}m)`).join('\n');
      const ntf = {
        id: 'ntf-' + Date.now(),
        kind: 'auto',
        source: 'contests',
        senderName: activeAdmin?.name || '',
        title: `نتائج مسابقة: ${contest.title}`,
        titleEn: `Contest Results: ${contest.title}`,
        message: topLines ? `الترتيب النهائي لمسابقة "${contest.title}":\n${topLines}` : `تم اعتماد نتائج مسابقة "${contest.title}".`,
        messageEn: topLines ? `Final standings for "${contest.title}":\n${topLines}` : `Results for "${contest.title}" have been finalized.`,
        audience: contest.level || 'المشاركون في المسابقة',
        audienceEn: contest.level || 'Contest Participants',
        targetUserIds: participantIds,
        timeAr: 'الآن',
        timeEn: 'Just now',
        createdAt: new Date().toISOString(),
        status: 'sent'
      };
      db.notifications = db.notifications || [];
      db.notifications.unshift(ntf);
      broadcastEvent('notification', ntf);

      const { token } = await getTelegramConfig(db);
      if (token) {
        const rowByUid = new Map(standings.rows.map(r => [r.userId, r]));
        for (const uid of participantIds) {
          const u = (db.users || []).find(x => x.id === uid);
          if (!u || !u.telegramLinked || !u.telegramChatId) continue;
          const r = rowByUid.get(uid);
          const tgText = r
            ? `🏆 Contest Results: ${contest.title}\n\nYour Rank: #${r.rank}\nSolved: ${r.solved}\nTime / Penalty: ${r.penalty} min\n\n${topLines}`
            : `🏆 Contest Results: ${contest.title}\n\n${topLines || 'Final contest results have been published.'}`;
          fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: u.telegramChatId, text: tgText })
          }).catch(() => {});
        }
      }
      addAudit(db, activeAdmin?.email, `إرسال إشعار نتائج المسابقة: ${contest.title}`, `Sent contest standings notification: ${contest.title}`);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true, sentCount: participantIds.length });
    }

    const adminCntDel = pathname.match(/^\/api\/v1\/admin\/contests\/([^/]+)$/);
    if (adminCntDel && req.method === 'DELETE') {
      db.contests = (db.contests || []).filter(c => c.id !== adminCntDel[1]);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    const adminCntReply = pathname.match(/^\/api\/v1\/admin\/contests\/([^/]+)\/reply$/);
    if (adminCntReply && req.method === 'POST') {
      const body = await readBody(req);
      const cnt = (db.contests || []).find(c => c.id === adminCntReply[1]);
      if (!cnt) return sendJson(res, 404, { error: 'Contest not found' });
      const q = (cnt.questions || []).find(x => x.id === body.questionId);
      if (q) {
        if (q.answered && !body.isEdit) {
          return sendJson(res, 400, { error: 'تم إرسال الرد على هذا السؤال بالفعل.' });
        }
        const probObj = (cnt.problems || []).find(p => p.code === q.problem);
        q.problemTitle = q.problemTitle || (probObj ? probObj.title : '');
        if (q.answered && body.isEdit) q.edited = true;
        q.reply = String(body.reply || '').trim();
        q.audience = body.audience || q.audience || 'student';
        q.answered = true;
        q.repliedAt = new Date().toISOString();
        writeLocalDb(db);
        broadcastEvent('contest-reply', { contestId: cnt.id, registeredUserIds: cnt.registeredUserIds || [], question: q });
      }
      return sendJson(res, 200, { ok: true, question: q });
    }

    const adminCntQDel = pathname.match(/^\/api\/v1\/admin\/contests\/([^/]+)\/questions\/([^/]+)$/);
    if (adminCntQDel && req.method === 'DELETE') {
      const cnt = (db.contests || []).find(c => c.id === decodeURIComponent(adminCntQDel[1]));
      if (!cnt) return sendJson(res, 404, { error: 'Contest not found' });
      const qid = decodeURIComponent(adminCntQDel[2]);
      cnt.questions = (cnt.questions || []).filter(x => x.id !== qid);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    const adminCntAnnounce = pathname.match(/^\/api\/v1\/admin\/contests\/([^/]+)\/announce$/);
    if (adminCntAnnounce && req.method === 'POST') {
      const body = await readBody(req);
      const cnt = (db.contests || []).find(c => c.id === adminCntAnnounce[1]);
      if (!cnt) return sendJson(res, 404, { error: 'Contest not found' });
      const msg = String(body.message || '').trim();
      if (!msg) return sendJson(res, 400, { error: 'يرجى كتابة التعليق.' });
      const probCode = String(body.problem || 'General');
      const probObj = (cnt.problems || []).find(p => p.code === probCode);
      const q = {
        id: 'cq-' + Date.now(),
        userId: null,
        student: 'إدارة المسابقة',
        problem: probCode,
        problemTitle: probObj ? probObj.title : '',
        question: '',
        isAnnouncement: true,
        answered: true,
        reply: msg,
        audience: 'all',
        createdAt: new Date().toISOString(),
        repliedAt: new Date().toISOString()
      };
      cnt.questions = cnt.questions || [];
      cnt.questions.unshift(q);
      writeLocalDb(db);
      broadcastEvent('contest-reply', { contestId: cnt.id, registeredUserIds: cnt.registeredUserIds || [], question: q });
      return sendJson(res, 201, { ok: true, question: q });
    }

    if (pathname === '/api/v1/admin/notifications' && req.method === 'POST') {
      const body = await readBody(req);
      const ntf = {
        id: 'ntf-' + Date.now(),
        kind: 'manual',
        source: 'college',
        senderName: activeAdmin?.name || '',
        title: body.title || 'إعلان',
        message: body.message || body.title || '',
        audience: body.audience || 'كل الطلبة',
        audienceEn: body.audienceEn || body.audience || 'All Students',
        timeAr: 'الآن',
        timeEn: 'Just now',
        createdAt: new Date().toISOString(),
        status: 'sent'
      };
      db.notifications.unshift(ntf);
      writeLocalDb(db);
      broadcastEvent('notification', ntf);
      sendTelegramNotification(db, ntf);
      return sendJson(res, 201, { notification: ntf });
    }

    const adminNtfDel = pathname.match(/^\/api\/v1\/admin\/notifications\/([^/]+)$/);
    if (adminNtfDel && req.method === 'DELETE') {
      db.notifications = (db.notifications || []).filter(n => n.id !== adminNtfDel[1]);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/v1/admin/settings' && req.method === 'PUT') {
      const body = await readBody(req);
      if (body.collegeAbbr !== undefined) {
        body.collegeAbbr = String(body.collegeAbbr || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'batechu';
      }
      db.collegeSettings = { ...(db.collegeSettings || {}), ...body };
      addAudit(db, activeAdmin?.email, 'تحديث إعدادات الكلية', 'Updated college settings');
      writeLocalDb(db);
      return sendJson(res, 200, { collegeSettings: db.collegeSettings });
    }

    const adminStuResetMatch = pathname.match(/^\/api\/v1\/admin\/students\/([^/]+)\/reset-password-link$/);
    if (adminStuResetMatch && req.method === 'POST') {
      const stuId = decodeURIComponent(adminStuResetMatch[1]);
      const stu = (db.users || []).find(u => u.id === stuId && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'Student not found' });
      const resetToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      db.passwordResets = (db.passwordResets || []).filter(r => new Date(r.expiresAt).getTime() > Date.now() && r.userId !== stu.id);
      db.passwordResets.push({ token: resetToken, userId: stu.id, email: stu.email, expiresAt });
      writeLocalDb(db);

      const proto = req.headers['x-forwarded-proto'] || 'https';
      const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
      const resetUrl = `${proto}://${host}/login-page/index.html?reset=${resetToken}`;
      let sentTelegram = false;
      if (stu.telegramLinked && stu.telegramChatId) {
        const { token: tgToken } = await getTelegramConfig(db);
        if (tgToken) {
          try {
            const tgRes = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: stu.telegramChatId,
                text: `🔐 JudgeCraft Password Reset\n\nHi ${stu.nameEn || stu.name},\nAdmin sent you a password reset link (valid for 15 minutes):\n\n${resetUrl}`
              })
            });
            if (tgRes.ok) sentTelegram = true;
          } catch (_) {}
        }
      }
      addAudit(db, activeAdmin?.email, `إرسال رابط إعادة تعيين الباسورد إلى ${stu.email}`, `Sent password reset link to ${stu.email}`);
      return sendJson(res, 200, { ok: true, sentTelegram, resetUrl });
    }

    const adminStuTgMatch = pathname.match(/^\/api\/v1\/admin\/students\/([^/]+)\/telegram$/);
    if (adminStuTgMatch && req.method === 'POST') {
      const stuId = decodeURIComponent(adminStuTgMatch[1]);
      const stu = (db.users || []).find(u => u.id === stuId && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'Student not found' });
      if (!stu.telegramLinked || !stu.telegramChatId) {
        return sendJson(res, 400, { error: 'الطالب لم يربط حساب تيليجرام بعد.' });
      }
      const { token } = await getTelegramConfig(db);
      if (!token) return sendJson(res, 400, { error: 'بوت تيليجرام غير مفعّل على السيرفر.' });
      const body = await readBody(req);
      const title = String(body.title || '').trim();
      const message = String(body.message || '').trim();
      if (!message && !title) return sendJson(res, 400, { error: 'يرجى كتابة نص الإشعار.' });
      const text = `📩 ${title || 'رسالة من الإدارة'}\n\n${message}`.trim();
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id: stu.telegramChatId, text })
        });
        if (!tgRes.ok) return sendJson(res, 502, { error: 'تعذر إرسال الرسالة عبر تيليجرام.' });
      } catch (_) {
        return sendJson(res, 502, { error: 'تعذر الاتصال بتيليجرام.' });
      }
      addAudit(db, activeAdmin?.email, `إرسال إشعار تيليجرام خاص إلى ${stu.email}`, `Sent direct Telegram message to ${stu.email}`);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    const adminStuPatchMatch = pathname.match(/^\/api\/v1\/admin\/students\/([^/]+)$/);
    if (adminStuPatchMatch && req.method === 'PATCH') {
      const stuId = decodeURIComponent(adminStuPatchMatch[1]);
      const stu = (db.users || []).find(u => u.id === stuId && u.role === 'student');
      if (!stu) return sendJson(res, 404, { error: 'Student not found' });
      const body = await readBody(req);
      if (body.email !== undefined) {
        const nextEmail = String(body.email || '').trim().toLowerCase();
        if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
          return sendJson(res, 400, { error: 'البريد الإلكتروني غير صالح.' });
        }
        if ((db.users || []).some(u => u.id !== stu.id && u.email.toLowerCase() === nextEmail)) {
          return sendJson(res, 409, { error: 'هذا البريد مسجل بالفعل لحساب آخر.' });
        }
        stu.email = nextEmail;
      }
      if (body.academicNumber !== undefined) {
        const nextAcad = String(body.academicNumber || '').trim();
        if (nextAcad && (db.users || []).some(u => u.id !== stu.id && u.academicNumber && u.academicNumber.toLowerCase() === nextAcad.toLowerCase())) {
          return sendJson(res, 409, { error: 'الرقم الأكاديمي مسجل بالفعل لحساب آخر.' });
        }
        stu.academicNumber = nextAcad;
      }
      if (body.phone !== undefined) stu.phone = String(body.phone || '').trim();
      if (body.level !== undefined) stu.level = Math.max(1, Math.min(4, Number(body.level) || 1));
      if (body.status === 'active' || body.status === 'disabled') stu.status = body.status;
      addAudit(db, activeAdmin?.email, `تحديث بيانات الطالب: ${stu.email}`, `Updated student profile: ${stu.email}`);
      writeLocalDb(db);
      return sendJson(res, 200, { student: sanitizeUser(stu) });
    }

    if (pathname === '/api/v1/admin/admins' && req.method === 'POST') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!email) return sendJson(res, 400, { error: 'يرجى إدخال الإيميل.' });
      const isCollege = body.role === 'College Admin'
        || body.role === 'college_admin'
        || (Array.isArray(body.permissions) && body.permissions.includes('all'));
      const role = isCollege ? 'college_admin' : 'sub_admin';
      const roleLabel = isCollege ? 'College Admin' : 'Sub Admin';
      const existing = (db.users || []).find(u => isAdminUser(u) && (u.id === body.id || u.email.toLowerCase() === email));
      if (existing) {
        existing.email = email;
        existing.name = body.name || existing.name;
        existing.role = role;
        existing.roleLabel = roleLabel;
        existing.scope = body.scope || 'all';
        existing.permissions = Array.isArray(body.permissions) ? body.permissions : [];
        existing.forceChange = !!body.forceChange;
        if (body.password) {
          if (!isStrongPassword(body.password)) return sendJson(res, 400, { error: STRONG_PW_MSG_AR });
          existing.passwordHash = hashPassword(body.password);
        }
        addAudit(db, activeAdmin?.email, `تحديث صلاحيات الأدمن: ${email}`, `Updated admin permissions: ${email}`);
        writeLocalDb(db);
        return sendJson(res, 200, { admin: sanitizeUser(existing) });
      }
      if (!body.password) return sendJson(res, 400, { error: 'يرجى إدخال كلمة المرور.' });
      if (!isStrongPassword(body.password)) return sendJson(res, 400, { error: STRONG_PW_MSG_AR });
      const newAdm = {
        id: body.id || 'adm-' + Date.now(),
        name: body.name || email.split('@')[0],
        nameEn: body.name || email.split('@')[0],
        email,
        passwordHash: hashPassword(body.password),
        role,
        roleLabel,
        scope: body.scope || 'all',
        permissions: Array.isArray(body.permissions) ? body.permissions : [],
        level: 4,
        points: 0,
        status: 'active',
        forceChange: !!body.forceChange,
        lastLoginAr: 'لم يسجل بعد',
        lastLoginEn: 'Never'
      };
      db.users.push(newAdm);
      addAudit(db, activeAdmin?.email, `إنشاء حساب أدمن جديد: ${email}`, `Created new admin account: ${email}`);
      writeLocalDb(db);
      return sendJson(res, 201, { admin: sanitizeUser(newAdm) });
    }

    const adminDelMatch = pathname.match(/^\/api\/v1\/admin\/admins\/([^/]+)$/);
    if (adminDelMatch && req.method === 'DELETE') {
      const aid = adminDelMatch[1];
      if (activeAdmin && activeAdmin.id === aid) {
        return sendJson(res, 400, { error: 'لا يمكنك حذف حسابك الحالي.' });
      }
      db.users = (db.users || []).filter(u => u.id !== aid);
      addAudit(db, activeAdmin?.email, `حذف حساب أدمن ${aid}`, `Deleted admin account ${aid}`);
      writeLocalDb(db);
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  }

  return serveStatic(req, res, pathname);
});

ensureLocalDb();
setInterval(() => {
  try {
    const db = ensureLocalDb();
    checkAndNotifyStartedContests(db);
  } catch (_) {}
}, 15000);

server.listen(PORT, () => {
  console.log(`JudgeCraft Server running on http://localhost:${PORT}`);
  console.log(`- Login:   http://localhost:${PORT}/login-page/index.html`);
  console.log(`- Student: http://localhost:${PORT}/student/index.html`);
  console.log(`- Admin:   http://localhost:${PORT}/admin/index.html`);
});
