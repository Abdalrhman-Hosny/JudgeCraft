const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'judgecraft-db.json');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('scrypt$')) return false;
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

const DEFAULT_CSES_TOPICS = [
  { id: 'top-1-1', level: 1, order: 1, nameAr: 'Introductory Problems', nameEn: 'Introductory Problems', dependsOnAr: '—', dependsOnEn: '—', resources: [] },
  { id: 'top-1-2', level: 1, order: 2, nameAr: 'Sorting and Searching', nameEn: 'Sorting and Searching', dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems', resources: [] },
  { id: 'top-1-3', level: 1, order: 3, nameAr: 'Sliding Window Problems', nameEn: 'Sliding Window Problems', dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching', resources: [] },
  { id: 'top-1-4', level: 1, order: 4, nameAr: 'Bitwise Operations', nameEn: 'Bitwise Operations', dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems', resources: [] },

  { id: 'top-2-1', level: 2, order: 1, nameAr: 'Mathematics', nameEn: 'Mathematics', dependsOnAr: 'Introductory Problems', dependsOnEn: 'Introductory Problems', resources: [] },
  { id: 'top-2-2', level: 2, order: 2, nameAr: 'Dynamic Programming', nameEn: 'Dynamic Programming', dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching', resources: [] },
  { id: 'top-2-3', level: 2, order: 3, nameAr: 'Graph Algorithms', nameEn: 'Graph Algorithms', dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming', resources: [] },
  { id: 'top-2-4', level: 2, order: 4, nameAr: 'Construction Problems', nameEn: 'Construction Problems', dependsOnAr: 'Sorting and Searching', dependsOnEn: 'Sorting and Searching', resources: [] },

  { id: 'top-3-1', level: 3, order: 1, nameAr: 'Range Queries', nameEn: 'Range Queries', dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming', resources: [] },
  { id: 'top-3-2', level: 3, order: 2, nameAr: 'Tree Algorithms', nameEn: 'Tree Algorithms', dependsOnAr: 'Graph Algorithms', dependsOnEn: 'Graph Algorithms', resources: [] },
  { id: 'top-3-3', level: 3, order: 3, nameAr: 'String Algorithms', nameEn: 'String Algorithms', dependsOnAr: 'Dynamic Programming', dependsOnEn: 'Dynamic Programming', resources: [] },
  { id: 'top-3-4', level: 3, order: 4, nameAr: 'Counting Problems', nameEn: 'Counting Problems', dependsOnAr: 'Mathematics', dependsOnEn: 'Mathematics', resources: [] },
  { id: 'top-3-5', level: 3, order: 5, nameAr: 'Additional Problems I', nameEn: 'Additional Problems I', dependsOnAr: 'Tree Algorithms', dependsOnEn: 'Tree Algorithms', resources: [] },

  { id: 'top-4-1', level: 4, order: 1, nameAr: 'Geometry', nameEn: 'Geometry', dependsOnAr: 'Mathematics', dependsOnEn: 'Mathematics', resources: [] },
  { id: 'top-4-2', level: 4, order: 2, nameAr: 'Advanced Graph Problems', nameEn: 'Advanced Graph Problems', dependsOnAr: 'Graph Algorithms', dependsOnEn: 'Graph Algorithms', resources: [] },
  { id: 'top-4-3', level: 4, order: 3, nameAr: 'Interactive Problems', nameEn: 'Interactive Problems', dependsOnAr: 'Construction Problems', dependsOnEn: 'Construction Problems', resources: [] },
  { id: 'top-4-4', level: 4, order: 4, nameAr: 'Advanced Techniques', nameEn: 'Advanced Techniques', dependsOnAr: 'Range Queries', dependsOnEn: 'Range Queries', resources: [] },
  { id: 'top-4-5', level: 4, order: 5, nameAr: 'Additional Problems II', nameEn: 'Additional Problems II', dependsOnAr: 'Advanced Techniques', dependsOnEn: 'Advanced Techniques', resources: [] }
];

function createInitialSeed() {
  const adminPass = hashPassword('Bhsnyb27621@@@');

  return {
    school: {
      id: '11111111-1111-1111-1111-111111111111',
      code: 'batu',
      nameAr: 'جامعة برج العرب التكنولوجية',
      nameEn: 'Borg Al Arab Technological University',
      plan: 'paid'
    },
    users: [
      {
        id: 'usr-admin-1',
        name: 'مدير النظام',
        nameEn: 'System Admin',
        email: 'hsnyb2762@gmail.com',
        passwordHash: adminPass,
        role: 'college_admin',
        roleLabel: 'College Admin',
        scope: 'all',
        permissions: ['all'],
        level: 4,
        points: 0,
        status: 'active',
        forceChange: false,
        lastLoginAr: '—',
        lastLoginEn: '—'
      }
    ],
    sessions: [],
    topics: JSON.parse(JSON.stringify(DEFAULT_CSES_TOPICS)),
    problems: [],
    questionBank: [],
    quizSettings: {
      count: 12,
      promotePct: 100,
      stayPct: 50,
      lowerLevelPct: 30,
      cooldownHours: 24
    },
    quizAttempts: [],
    submissions: [],
    contests: [],
    notifications: [],
    notifSettings: {
      onNewProblem: true,
      onContestOpen: true,
      oneHourBeforeEnd: true
    },
    collegeSettings: {
      languages: ['C', 'C++', 'Java', 'Python'],
      sessionMinutes: 60,
      verifyEmailOnSignup: true,
      aiHintsEnabled: true,
      hintAfterAttempts: 3,
      maxHintsPerProblem: 3,
      disableHintsInContests: true
    },
    auditLogs: []
  };
}

function ensureLocalDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    if (!Array.isArray(db.topics) || !db.topics.length) {
      db.topics = JSON.parse(JSON.stringify(DEFAULT_CSES_TOPICS));
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
    }
    return db;
  } catch (_) {
    const seed = createInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeLocalDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

let pgPool = null;
async function getPgPool() {
  if (pgPool) return pgPool;
  if (!process.env.DATABASE_URL) return null;
  try {
    const { Pool } = require('pg');
    pgPool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pgPool.query('SELECT 1');
    return pgPool;
  } catch (_) {
    pgPool = null;
    return null;
  }
}

module.exports = {
  hashPassword,
  verifyPassword,
  ensureLocalDb,
  writeLocalDb,
  createInitialSeed,
  getPgPool,
  DB_FILE
};
