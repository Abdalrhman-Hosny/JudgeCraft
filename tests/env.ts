// imported first: config.ts validates env at import time; the real URL is set once the test DB exists
process.env.DATABASE_URL ??= 'postgres://placeholder';
process.env.COOKIE_SECURE = 'false';
process.env.NODE_ENV = 'test';
