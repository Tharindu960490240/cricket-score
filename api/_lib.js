// Shared helpers. Files starting with "_" are not turned into API routes by Vercel.
const crypto = require('crypto');
const { Pool } = require('pg');

// Neon (Vercel Marketplace) sets DATABASE_URL / POSTGRES_URL automatically. Any Postgres URL works.
const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(URL_ || '');

// Re-use one pool across requests (Vercel keeps warm functions alive).
let ready = global._cricketPg;
function db() {
  if (!URL_) return null;
  if (!ready) {
    const pool = new Pool({ connectionString: URL_, max: 3, ssl: local ? false : { rejectUnauthorized: false } });
    ready = global._cricketPg = pool
      .query(`CREATE TABLE IF NOT EXISTS tournaments (
        id      TEXT PRIMARY KEY,
        name    TEXT NOT NULL,
        data    JSONB NOT NULL,
        updated BIGINT NOT NULL,
        created BIGINT NOT NULL
      )`)
      .then(() => pool)
      .catch((e) => { global._cricketPg = ready = null; throw e; });
  }
  return ready;
}

const secret = () => process.env.ADMIN_PASSWORD || '';
const sign = (exp) => crypto.createHmac('sha256', secret()).update('cricket-admin:' + exp).digest('hex');
function makeToken(days = 30) { const exp = Date.now() + days * 864e5; return exp + '.' + sign(exp); }
function checkToken(req) {
  if (!secret()) return false;
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [exp, sig] = t.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = sign(exp);
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
const body = (req) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {});
module.exports = { db, configured: () => !!URL_, secret, makeToken, checkToken, body };
