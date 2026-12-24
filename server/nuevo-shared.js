/* What nuevo-contacts.js and nuevo-track.js share: the database, the limits and the admin check.
   Nothing here logs what a visitor wrote: errors are logged by their code only, never by their message. */
import express from 'express';
import { createHash, randomBytes } from 'node:crypto';

export const oops = (where, e) => console.warn(`nuevo ${where}:`, e?.code || e?.name || 'error');

/* ---- database: the project's PostgreSQL, through its own small pool that opens on first use ----
   Same settings as database/connection.js. Without DATABASE_URL every query fails with code NO_DB. */
const TABLES = `
CREATE TABLE IF NOT EXISTS nuevo_contacts (
  id bigserial PRIMARY KEY,
  contact text NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('email','whatsapp')),
  city text, lang text NOT NULL, page text NOT NULL, place text NOT NULL, source text NOT NULL, campaign text NOT NULL,
  consent_version text NOT NULL, consent_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(), unsubscribed_at timestamptz,
  token text NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS nuevo_counts (
  day date NOT NULL, event text NOT NULL, page text NOT NULL, item text NOT NULL,
  source text NOT NULL, campaign text NOT NULL, first_source text NOT NULL, first_campaign text NOT NULL,
  n integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, page, item, source, campaign, first_source, first_campaign)
);`;
export const database = ({ url = process.env.DATABASE_URL } = {}) => {
  let pool = null, ready = null;
  const open = async () => {
    if (!pool) {
      if (!url) throw Object.assign(new Error('no database'), { code: 'NO_DB' });
      const pg = (await import('pg')).default;
      if (!pool) {
        pool = new pg.Pool({ connectionString: url, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false, max: 4, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000, query_timeout: 8000 });
        pool.on('error', e => oops('database', e));
      }
    }
    /* two servers starting together can both try to create the tables; the loser just tries again */
    ready ??= pool.query(TABLES).catch(() => pool.query(TABLES)).catch(e => { ready = null; throw e; });
    await ready;
    return pool;
  };
  return { query: async (sql, args) => (await open()).query(sql, args), close: () => pool?.end() };
};

/* ---- who is asking, only to count requests: a salted hash that dies with the process. The address itself is never kept ---- */
const salt = randomBytes(16);
const who = req => {
  const trusted = req.app?.get('trust proxy'), via = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  let ip = String((trusted ? req.ip : via || req.socket.remoteAddress) || '');
  if (ip.includes(':') && !ip.includes('.')) ip = ip.split(':').slice(0, 4).join(':'); /* one IPv6 home, one visitor */
  return createHash('sha256').update(salt).update(ip.slice(0, 64)).digest('base64url').slice(0, 16);
};
/* `each` per visitor and `total` for everybody, because a forwarded address can be made up */
export const limiter = ({ each, total, every = 6e5, now = Date.now }) => {
  let from = 0, sum = 0, seen = new Map();
  return req => {
    const t = now();
    if (t - from >= every) { from = t; sum = 0; seen = new Map(); }
    const k = who(req), n = (seen.get(k) || 0) + 1;
    if (n > each || sum >= total) return false;
    seen.set(k, n); sum++;
    return true;
  };
};

/* ---- requests ---- */
/* only our own pages may post */
export const sameSite = (req, res, nx) => {
  const s = req.headers['sec-fetch-site'], o = req.headers.origin;
  let ok = !s || s === 'same-origin';
  if (ok && !s && o) { try { ok = [req.headers['x-forwarded-host'], req.headers.host].includes(new URL(o).host); } catch { ok = false; } }
  return ok ? nx() : res.status(403).json({ ok: false, error: 'origin' });
};
/* works whether or not the server already parsed the body for everyone. Beacons may arrive as text */
export const body = max => {
  const parse = express.json({ limit: max, type: () => true });
  return (req, res, nx) => {
    if (+req.headers['content-length'] > max) return res.status(413).json({ ok: false, error: 'size' });
    parse(req, res, e => {
      if (!e && typeof req.body === 'string') try { req.body = JSON.parse(req.body); } catch { req.body = null; }
      if (e || !req.body || typeof req.body !== 'object' || Array.isArray(req.body)) return res.status(e?.status === 413 ? 413 : 400).json({ ok: false, error: e?.status === 413 ? 'size' : 'bad' });
      nx();
    });
  };
};
export const safe = (where, f) => async (req, res) => {
  try { await f(req, res); } catch (e) { oops(where, e); if (!res.headersSent) res.status(503).json({ ok: false, error: 'off' }); }
};

/* a source or campaign name: short, plain, and never something that looks like a person's address or number */
export const tag = (s, none = '') => {
  s = typeof s === 'string' ? s.slice(0, 200).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() : '';
  if (s.includes('@') || /\d{9,}/.test(s.replace(/[\s().+-]/g, ''))) return none;
  return s.replace(/[^a-z0-9._-]+/g, '-').replace(/^[-.]+|-+$/g, '').slice(0, 50) || none;
};
/* a page of this site, as events/blood-feast-05bd8101 */
export const place = s => typeof s === 'string' && /^[a-z0-9-]{1,40}(\/[a-z0-9-]{1,90})?$/.test(s) ? s : 'other';

/* ---- admin ----
   middleware/auth.js has no admin check: requireAuth lets in ANY signed-in customer. The check the project really uses is
   req.session.user.isAdmin, set by routes/login.js and by GET /admin/check, and tested in routes/admin.js and
   routes/bio-flyers.js, which do not export it. This is the same test. It fails closed: no session, no entry.
   The admin routes do not exist at all unless BR_NUEVO_ADMIN=1. */
export const adminOn = () => process.env.BR_NUEVO_ADMIN === '1';
export const isAdmin = req => req.session?.user?.isAdmin === true;
export const admin = (req, res, nx) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' });
  if (!req.session) return res.status(401).json({ ok: false, error: 'session' });
  if (!req.session.user) return res.status(401).json({ ok: false, error: 'login' });
  if (!isAdmin(req)) return res.status(403).json({ ok: false, error: 'admin' });
  nx();
};
