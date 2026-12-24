/* Where visitors come from and how many press Tickets. Only daily totals are kept: no visitor rows, ids, addresses or cookies.
     POST /api/nuevo/track     batches from public/nuevo/track.js
   Only for Robert, and only with BR_NUEVO_ADMIN=1 (see nuevo-shared.js):
     GET  <BASE>informe/       the report page        GET /api/nuevo/admin/report?from=&to=&by=last|first */
import express from 'express';
import { readFileSync } from 'node:fs';
import { BASE } from './nuevo-config.js';
import { today } from './nuevo-pages.js';
import { body, sameSite, safe, limiter, tag, place, admin, adminOn, isAdmin } from './nuevo-shared.js';

/* the only events that count, and what each may say about itself */
const NAME = /^[a-z0-9-]{1,70}$/;
export const EVENTS = { visit: null, page_view: null, tickets_open: NAME, set_play: null, map_country: /^[a-z-]{2,20}$/, form_sent: NAME, contact_saved: NAME, checkout_start: null };
const BOT = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp\/|lighthouse|python|curl|wget/i;
const FIELDS = ['day', 'event', 'page', 'item', 'source', 'campaign', 'first_source', 'first_campaign'];
const isDay = s => typeof s === 'string' && /^20\d\d-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export default function nuevoTrack({ db, each = 200, total = 20000, room = 4000, admins = adminOn() }) {
  const r = express.Router(), may = limiter({ each, total });
  let day = '', known = new Set();

  r.post('/api/nuevo/track', sameSite, body(8192), safe('track', async (req, res) => {
    if (!may(req)) return res.status(429).json({ ok: false, error: 'slow' });
    const b = req.body, ua = req.headers['user-agent'] || '';
    if (!Array.isArray(b.e) || b.e.length > 40) return res.status(400).json({ ok: false, error: 'bad' });
    if (!ua || BOT.test(ua) || isAdmin(req)) return res.status(204).end(); /* robots and Robert himself do not count */
    const d = today(); if (d !== day) { day = d; known = new Set(); }
    const src = tag(b.s, 'other'), camp = tag(b.c), fs = tag(b.fs, src), fc = tag(b.fc), sum = new Map();
    for (const x of b.e) {
      if (!x || !Object.hasOwn(EVENTS, String(x.e))) continue;
      const item = typeof x.i === 'string' && EVENTS[x.e]?.test(x.i) ? x.i : '';
      let row = [d, x.e, place(x.p), item, src, camp, fs, fc], k = row.join('|');
      /* made-up names cannot fill the table: past this many combinations in a day, the rest is counted as "other" */
      if (!known.has(k)) { if (known.size >= room) { row = [d, x.e, 'other', '', 'other', '', 'other', '']; k = row.join('|'); } else known.add(k); }
      const o = sum.get(k); o ? o.n++ : sum.set(k, { row, n: 1 });
    }
    if (sum.size) {
      const L = [...sum].sort((a, z) => a[0] < z[0] ? -1 : 1).map(x => x[1]); /* always in the same order, so two batches never lock each other */
      await db.query(`INSERT INTO nuevo_counts AS c (${FIELDS},n) SELECT * FROM unnest($1::date[],$2::text[],$3::text[],$4::text[],$5::text[],$6::text[],$7::text[],$8::text[],$9::int[])
        ON CONFLICT (${FIELDS}) DO UPDATE SET n = c.n + EXCLUDED.n`, [...FIELDS.map((_, i) => L.map(x => x.row[i])), L.map(x => x.n)]);
    }
    res.status(204).end();
  }));

  if (admins) {
    r.get('/api/nuevo/admin/report', admin, safe('report', async (req, res) => {
      const { from, to } = req.query, by = req.query.by === 'first' ? 'first_' : '';
      if (!isDay(from) || !isDay(to) || from > to) return res.status(400).json({ ok: false, error: 'dates' });
      const S = ['visit', 'page_view', 'tickets_open', 'set_play', 'map_country', 'form_sent', 'contact_saved', 'checkout_start'].map(e => `COALESCE(sum(n) FILTER (WHERE event = '${e}'),0)::int AS ${e}`).join(', ');
      const q = async (cols, more = '') => (await db.query(`SELECT ${cols}${cols ? ', ' : ''}${S} FROM nuevo_counts WHERE day BETWEEN $1 AND $2 ${more}`, [from, to])).rows;
      const [[totals], days, sources, campaigns, pages, tickets, countries] = await Promise.all([q(''),
        q("to_char(day,'YYYY-MM-DD') AS name", 'GROUP BY day ORDER BY day'),
        q(`${by}source AS name`, 'GROUP BY 1 ORDER BY visit DESC, tickets_open DESC LIMIT 50'),
        q(`${by}campaign AS name, ${by}source AS source`, `AND ${by}campaign <> '' GROUP BY 1,2 ORDER BY visit DESC, tickets_open DESC LIMIT 50`),
        q('page AS name', 'GROUP BY 1 ORDER BY page_view DESC LIMIT 25'),
        q('item AS name', "AND event = 'tickets_open' GROUP BY 1 ORDER BY tickets_open DESC LIMIT 25"),
        q('item AS name', "AND event = 'map_country' GROUP BY 1 ORDER BY map_country DESC LIMIT 25")]);
      res.json({ ok: true, today: today(), totals, days, sources, campaigns, pages, tickets, countries });
    }));
    r.get(BASE + 'informe/', (req, res) => {
      if (!req.path.endsWith('/')) return res.redirect(302, BASE + 'informe/');
      res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'same-origin' }).type('html');
      if (isAdmin(req)) return res.send(readFileSync(new URL('./nuevo-informe.html', import.meta.url), 'utf8').replaceAll('%BASE%', BASE));
      res.status(req.session?.user ? 403 : 401).send(door(!req.session));
    });
  }
  return r;
}
/* Robert's session gets its admin mark from /admin/check, the same call the old admin page makes. Ask for it once, then try again */
const door = noSession => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Informe | Black Room</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:18px;padding:24px;box-sizing:border-box;background:#030303;color:#f6f3f0;font:18px/1.5 "Helvetica Neue",Arial,sans-serif}h1{margin:0;font-size:clamp(30px,8vw,48px);line-height:1.1}p{margin:0;max-width:44ch}a{color:inherit;display:inline-block;padding:10px 0}</style></head><body><h1>Solo para Robert</h1><p id="p">${noSession ? 'El servidor todavía no reconoce sesiones en este punto. La línea que monta el sitio nuevo debe ir debajo de app.use(session(...)).' : 'Entra con tu cuenta de administrador y vuelve a esta página.'}</p>${noSession ? '' : `<a href="/login.html">Entrar</a><script>if(!/again/.test(location.hash))fetch('/admin/check').then(r=>r.json()).then(d=>{if(d.isAdmin===true){location.hash='again';location.reload()}}).catch(()=>{})</script>`}</body></html>`;
