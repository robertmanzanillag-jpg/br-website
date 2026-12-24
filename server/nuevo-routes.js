/* Server side of the new site. Mount it with one line, before express.static and before any catch-all (see README-nuevo.md):
     try { app.use((await import('./server/nuevo-routes.js')).default()); } catch (e) { console.error('new site is off:', e.message); }
   The pages answer only GET and HEAD and keep nothing but an hour of public event data in memory. The contact form and the
   daily counts live in nuevo-contacts.js and nuevo-track.js. Nothing here throws. */
import express from 'express';
import { existsSync, readFileSync } from 'node:fs';
import { BASE, NOINDEX, FINAL, KONG_EVENTS } from './nuevo-config.js';
import { phase } from './nuevo-anniversary.js';
import { database } from './nuevo-shared.js';
import contacts from './nuevo-contacts.js';
import track from './nuevo-track.js';
import { DIR, SH, normalise, byDate, today, page, render, front, source } from './nuevo-pages.js';

const HOUR = 36e5, RETRY = 5 * 6e4, STRIPE = ['success', 'session_id', 'canceled', 'cancelled'];
const saved = () => { try { return JSON.parse(readFileSync(DIR + 'past-events.json', 'utf8')).events; } catch { return []; } };
const residents = new Set(Object.keys(SH.R));
const one = v => String((Array.isArray(v) ? v[0] : v) ?? '');

/* old page -> [new address, query names used up by it]. Everything else in the query (utm…) travels along */
const OLD = {
  'events.html': () => ['events/'], 'videos.html': () => ['videos/'], 'residents.html': () => ['residents/'], 'media.html': () => ['gallery/'], 'gallery.html': () => ['gallery/'],
  'calendar.html': () => ['calendar/'], 'academy.html': () => ['academy/'], 'about.html': () => ['about/'], 'faq.html': () => ['faq/'],
  'dj-for-us.html': () => ['apply/dj/'], 'open-deck.html': () => ['apply/open-decks/'], 'argentina-application.html': () => ['apply/argentina/'], 'brasil-dj-contest.html': () => ['apply/brasil/'],
  'label-application.html': () => ['apply/label/'], 'join.html': () => ['apply/team/'], 'vendors.html': () => ['apply/vendor/'], 'vendor-application.html': () => ['apply/vendor/'],
  'privacy.html': () => ['privacy/'], 'terms.html': () => ['terms/'], 'cookies.html': () => ['cookies/'],
  'shop.html': q => STRIPE.some(k => k in q) ? null : ['shop/'],
  'product.html': q => /^[\w-]{1,60}$/.test(one(q.id)) ? ['shop/', ['id'], { id: one(q.id) }] : ['shop/', ['id']],
  'resident-profile.html': q => residents.has(one(q.id)) ? [`residents/${one(q.id)}/`, ['id']] : ['residents/', ['id']],
  'watch.html': q => { const v = one(q.id) || one(q.v); return /^[\w-]{11}$/.test(v) ? ['videos/', ['id', 'v'], { v }] : ['videos/', ['id', 'v']]; },
  'event-detail.html': (q, events) => { const e = events.find(x => x.id === one(q.id)); return [e ? `events/${SH.eslug(e)}/` : 'events/', ['id']]; }
};

export default function nuevoRoutes({ fetchImpl = globalThis.fetch, newSite = process.env.BR_NEW_SITE === '1', kongUrl = KONG_EVENTS, timeout = 8000, db = database() } = {}) {
  const r = express.Router();
  r.use(contacts({ db }), track({ db })); /* these two take POST, so they go before the GET-only line below */
  let cache = null, next = 0, asking = null;

  const ask = () => asking ??= (async () => {
    try {
      const res = await fetchImpl(kongUrl, { signal: AbortSignal.timeout(timeout), headers: { accept: 'application/json' } });
      if (!res.ok || !/json/.test(res.headers.get('content-type') || '')) throw new Error('Kong answered ' + res.status);
      const d = await res.json(), raw = Array.isArray(d) ? d : d?.events;
      if (!Array.isArray(raw)) throw new Error('unexpected shape');
      const list = byDate(raw.map(e => { try { return normalise(e); } catch { return null; } }).filter(Boolean));
      if (!list.length) throw new Error('empty list');
      cache = { list, at: new Date().toISOString() }; next = Date.now() + HOUR;
    } catch (e) { next = Date.now() + RETRY; console.warn('nuevo: Kong events', e?.message || e); }
    finally { asking = null; }
  })();
  /* fresh when possible; an old copy at once while a new one is fetched; the saved file when there is nothing else */
  const events = async () => {
    if (Date.now() >= next) { const p = ask(); if (!cache) await p; }
    return cache ? { events: cache.list, source: 'kong', updated: cache.at } : { events: saved(), source: 'saved' };
  };
  const safe = f => (req, res, nx) => Promise.resolve().then(() => f(req, res, nx)).catch(e => { console.warn('nuevo:', e?.message || e); if (!res.headersSent) nx(); });
  const html = (res, status, body) => res.status(status).set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }).send(body);
  const mark = res => NOINDEX && res.set('X-Robots-Tag', 'noindex');
  const query = (q, used = [], add = {}) => { const s = new URLSearchParams(add); for (const [k, v] of Object.entries(q)) if (!used.includes(k)) for (const x of [].concat(v)) if (typeof x === 'string') s.append(k, x); const t = s.toString(); return t ? '?' + t : ''; };

  r.use((req, res, nx) => req.method === 'GET' || req.method === 'HEAD' ? nx() : nx('router'));
  r.get('/api/past-events', safe(async (req, res) => { const d = await events(); res.set('Cache-Control', 'public, max-age=300').json(d); }));

  /* old pages, only with BR_NEW_SITE=1 */
  if (newSite) r.get(/^\/([a-z-]+\.html)$/, safe(async (req, res, nx) => {
    const name = req.params[0], f = Object.hasOwn(OLD, name) && OLD[name];
    const to = f && f(req.query, name === 'event-detail.html' ? (await events()).events : []);
    if (!to) return nx();
    res.redirect(301, BASE + to[0] + query(req.query, to[1], to[2]));
  }));
  /* after the move, links shared from the rehearsal address keep working */
  if (BASE !== '/nuevo/') r.get(/^\/nuevo(?:\/(.*))?$/, (req, res) => res.redirect(301, BASE + String(req.params[0] || '').replace(/^[/\\]+/, '') + query(req.query)));

  const at = p => BASE + p, base = BASE.slice(0, -1);
  /* events: drawn from the live list, so a new or corrected event is right without a rebuild */
  let mould = null;
  const src = () => mould ??= front(source(), { events: [] });
  r.get(at('events/:slug'), safe(async (req, res, nx) => {
    const slug = req.params.slug, id = (/([0-9a-f]{8})(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.exec(slug) || /(?:^|-)([0-9a-f]{8})$/i.exec(slug) || [])[1]?.toLowerCase();
    const d = await events(), e = id && d.events.find(x => x.id.toLowerCase().startsWith(id));
    if (!e) {
      const kept = id && saved().find(x => x.id.startsWith(id));
      if (kept && (d.source !== 'kong' || kept.date < today())) return nx(); /* the saved page, if there is one */
      return d.source === 'kong' ? lost(req, res) : (mark(res), res.set('Retry-After', '300'), html(res, 503, notFound()));
    }
    const right = at(`events/${SH.eslug(e)}/`);
    if (req.path !== right) return res.redirect(301, right + query(req.query));
    mark(res); html(res, 200, render(src(), page('event', e.id, { events: d.events }), { events: d.events }));
  }));

  /* the front page, the events page and the sitemap follow the live list too, so nothing is announced after its night */
  const fresh = (path, type, draw) => { let kept = '', made = ''; r.get(at(path), safe(async (req, res, nx) => {
    if (req.path !== at(path)) return nx();
    const d = await events(), k = (d.updated || 'saved') + today() + phase(d.events);
    if (k !== kept) { made = draw(d.events); kept = k; }
    mark(res); res.set({ 'Content-Type': type, 'Cache-Control': 'no-cache' }).send(made);
  })); };
  const text = 'text/html; charset=utf-8';
  fresh('', text, ev => front(source(), { events: ev }));
  fresh('events/', text, ev => render(src(), page('events', null, { events: ev }), { events: ev }));
  fresh('anniversary/', text, ev => render(src(), page('anniversary', null, { events: ev }), { events: ev }));
  fresh('sitemap.xml', 'application/xml; charset=utf-8', ev => { const s = readFileSync(DIR + 'sitemap.xml', 'utf8');
    const more = ev.map(e => `${FINAL}events/${SH.eslug(e)}/`).filter(u => !s.includes(`<loc>${SH.esc(u)}</loc>`));
    return s.replace('</urlset>', more.map(u => `  <url><loc>${SH.esc(u)}</loc></url>\n`).join('') + '</urlset>'); });

  const notFound = () => { try { return readFileSync(DIR + '404.html', 'utf8'); } catch { return 'Not found'; } };
  const lost = (req, res) => { mark(res); html(res, 404, notFound()); };
  const files = express.static(DIR, { index: 'index.html', redirect: true, setHeaders: (res, f) => { if (NOINDEX) res.set('X-Robots-Tag', 'noindex'); res.set('Cache-Control', /\.(html|json|xml)$/.test(f) ? 'no-cache' : 'public, max-age=3600'); } });
  r.use(base || '/', files);
  /* what is left under our own addresses is a real 404, not the old front page with a 200 */
  const own = /^(events|anniversary|calendar|videos|residents|gallery|shop|academy|about|faq|privacy|terms|cookies|apply|partners)(\/|$)/;
  r.use((req, res, nx) => {
    if (!req.path.startsWith(BASE)) return nx();
    const p = req.path.slice(BASE.length);
    if (/\.\w{2,5}$/.test(p) && !/\.html$/.test(p)) return BASE === '/' ? nx() : res.status(404).type('text').send('Not found');
    return BASE === '/' && !own.test(p) ? nx() : lost(req, res);
  });
  return r;
}
if (!existsSync(DIR + '404.html')) console.warn('nuevo: run node scripts/nuevo/build-pages.mjs');
