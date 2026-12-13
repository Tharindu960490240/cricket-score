// Shared helpers. Files starting with "_" are not turned into API routes by Vercel.
const crypto = require('crypto');
const { MongoClient } = require('mongodb');

const URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || 'cricket';

// Re-use one connection across requests (Vercel keeps warm functions alive).
let clientPromise = global._cricketMongo;
function tournaments() {
  if (!URI) return null;
  if (!clientPromise) {
    clientPromise = global._cricketMongo = new MongoClient(URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 }).connect();
  }
  return clientPromise.then((c) => c.db(DB_NAME).collection('tournaments'));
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
module.exports = { tournaments, configured: () => !!URI, secret, makeToken, checkToken, body };
