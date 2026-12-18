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
    topics: [],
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
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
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
