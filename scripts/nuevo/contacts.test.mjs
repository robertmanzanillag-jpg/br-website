// Contacts and counts against a real, EMPTY, throwaway PostgreSQL (it deletes rows). Needs express and pg installed.
//   TEST_DATABASE_URL=postgres://localhost/test node scripts/nuevo/contacts.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import pg from 'pg';
const url = process.env.TEST_DATABASE_URL; if (!url || /neon|amazonaws|replit/i.test(url)) throw new Error('set TEST_DATABASE_URL to a throwaway local database');
process.env.BR_NUEVO_ADMIN = '1';
const { database } = await import('../../server/nuevo-shared.js'), C = await import('../../server/nuevo-contacts.js'), track = (await import('../../server/nuevo-track.js')).default, routes = (await import('../../server/nuevo-routes.js')).default;
const { BASE } = await import('../../server/nuevo-config.js'), { today } = await import('../../server/nuevo-pages.js');
const said = []; for (const k of ['log', 'warn', 'error']) { const f = console[k]; console[k] = (...a) => { said.push(a.join(' ')); f(...a); }; }
const db = database({ url }), sql = new pg.Client(url); await sql.connect();
let n = 0; const ok = (c, m) => { n++; assert.ok(c, m); }, eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
const user = { none: undefined, client: { email: 'c@example.com', isAdmin: false }, truthy: { isAdmin: 'true' }, robert: { isAdmin: true } };
/* early: the project's own express.json() already ran before us */
const start = ({ early = false, sessions = true, ...o } = {}) => new Promise(done => { const a = express(); if (early) a.use(express.json()); if (sessions) a.use((q, s, nx) => { q.session = { user: user[q.headers['x-as'] || 'none'] }; nx(); }); a.use(o.mount || C.default({ db, each: 1e4, total: 1e5, ...o }), track({ db, each: 1e4, ...o })); a.use((q, s) => s.status(404).send('OLD')); const s = a.listen(0, () => done({ u: 'http://127.0.0.1:' + s.address().port, close: () => s.close() })); });
const UA = 'Mozilla/5.0 (iPhone) Safari', call = async (x, p, { as, body, ...o } = {}) => { const r = await fetch(x.u + p, { redirect: 'manual', ...o, method: o.method || (body === undefined ? 'GET' : 'POST'), body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json', 'user-agent': UA, ...(as && { 'x-as': as }), ...o.headers } }); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { st: r.status, t, j, h: r.headers }; };
const good = { kind: 'email', contact: ' Ana@Example.com ', city: 'Miami', consent: true, version: '2026-12-24', lang: 'es', place: 'anniversary', page: 'events', source: 'instagram', campaign: 'reel-1' };
const P = '/api/nuevo/contacts', all = async () => (await sql.query('SELECT * FROM nuevo_contacts ORDER BY id')).rows;
await db.query('SELECT 1'); await sql.query('TRUNCATE nuevo_contacts, nuevo_counts');

/* words match between browser and server */
const js = readFileSync(new URL('../../public/nuevo/notify.js', import.meta.url), 'utf8');
for (const [v, L] of Object.entries(C.CONSENT)) { ok(js.includes(`VERSION='${v}'`)); for (const w of Object.values(L).flatMap(Object.values)) ok(js.includes(w), w); }

for (const early of [false, true]) {
  const x = await start({ early }); await sql.query('TRUNCATE nuevo_contacts, nuevo_counts');
  const a = await call(x, P, { body: good }), b = await call(x, P, { body: { ...good, contact: 'ana@example.com', city: 'Other' } });
  eq([a.st, a.t], [200, '{"ok":true}']); eq([b.st, b.t], [a.st, a.t], 'same answer'); let R = await all();
  eq(R.length, 1); eq([R[0].contact, R[0].city, R[0].lang, R[0].place, R[0].page, R[0].source, R[0].campaign, R[0].consent_version, R[0].unsubscribed_at], ['ana@example.com', 'Miami', 'es', 'anniversary', 'events', 'instagram', 'reel-1', '2026-12-24', null]); ok(R[0].consent_at instanceof Date && /^[\w-]{43}$/.test(R[0].token));
  for (const c of ['+58 0412 555-1234', '+584125551234', '0058 (412) 5551234']) eq((await call(x, P, { body: { ...good, kind: 'whatsapp', contact: c } })).st, 200, c); eq((await all()).length, 2, 'one phone');
  for (const [m, e] of [[{ contact: 'nope' }, 'email'], [{ contact: 'a@b' }, 'email'], [{ contact: 'a@b.com, c@d.com' }, 'email'], [{ contact: 'a@b.com\nBcc: x@y.com' }, 'email'], [{ contact: ['a@b.com'] }, 'email'], [{ contact: 'a'.repeat(250) + '@b.com' }, 'email'], [{ kind: 'whatsapp', contact: '305 555 1234' }, 'whatsapp'], [{ kind: 'whatsapp', contact: '+1 305 555' }, 'whatsapp'], [{ kind: 'sms' }, 'bad'], [{ consent: 'true' }, 'consent'], [{ consent: false }, 'consent'], [{ version: 'x' }, 'consent'], [{ version: '__proto__' }, 'consent'], [{ city: 'x'.repeat(81) }, 'city'], [{ hp: 'http://spam' }, 'bad']]) { const r = await call(x, P, { body: { ...good, ...m } }); eq([r.st, r.j?.error], [400, e], JSON.stringify(m).slice(0, 60)); }
  eq((await call(x, P, { body: '{oops' })).st, 400); eq((await call(x, P, { body: '[]' })).st, 400); eq((await call(x, P, { body: { ...good, city: 'x'.repeat(5000) } })).st, 413);
  eq((await call(x, P, { body: good, headers: { 'sec-fetch-site': 'cross-site' } })).st, 403); eq((await call(x, P, { body: good, headers: { origin: 'https://evil.example' } })).st, 403);
  /* injection: stored as plain words or refused, and the table is still there */
  const evil = "x'); DROP TABLE nuevo_contacts;--"; eq((await call(x, P, { body: { ...good, contact: evil } })).st, 400);
  eq((await call(x, P, { body: { ...good, contact: "o'hara@example.com", city: evil, page: evil, place: evil, source: evil, campaign: evil } })).st, 200); R = await all(); eq(R.length, 3); eq([R[2].contact, R[2].city, R[2].page], ["o'hara@example.com", evil, 'other']);
  /* a campaign cannot carry somebody's address or number into the table */
  await call(x, P, { body: { ...good, contact: 'p@example.com', source: 'juan@example.com', campaign: '+1 305 555 12 34' } }); R = await all(); eq([R[3].source, R[3].campaign], ['unknown', '']);
  /* leaving */
  const t = R[0].token, L = P + '/leave/'; let r = await call(x, L + t); ok(r.st === 200 && /Salir de la lista/.test(r.t) && !r.t.includes('ana@') && r.h.get('referrer-policy') === 'no-referrer'); eq((await all())[0].unsubscribed_at, null, 'a visit changes nothing');
  r = await call(x, L + t, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' } }); ok(r.st === 200 && /Ya no estás/.test(r.t)); const when = (await all())[0].unsubscribed_at; ok(when);
  await call(x, L + t, { method: 'POST' }); eq((await all())[0].unsubscribed_at, when); for (const z of ['x', 'A'.repeat(43), "'%20OR%201=1--"]) eq((await call(x, L + z, { method: 'POST' })).st, 404); eq((await all()).filter(q => q.unsubscribed_at).length, 1);
  eq((await call(x, P, { body: { ...good, lang: 'en' } })).t, '{"ok":true}'); R = await all(); ok(!R[0].unsubscribed_at && R[0].lang === 'en' && R[0].consent_at > when && R[0].token === t, 'coming back is a new yes');
  /* admin doors */
  for (const p of ['/api/nuevo/admin/contacts', '/api/nuevo/admin/contacts.csv', '/api/nuevo/admin/report?from=2026-01-01&to=2026-01-02', BASE + 'informe/']) for (const [as, st] of [[undefined, 401], ['client', 403], ['truthy', 403]]) { r = await call(x, p, { as }); eq(r.st, st, p + ' ' + as); ok(!r.t.includes('@example')); }
  eq((await call(x, '/api/nuevo/admin/contacts/' + R[0].id, { method: 'DELETE' })).st, 401); eq((await call(x, '/api/nuevo/admin/contacts/' + R[0].id, { method: 'DELETE', as: 'robert' })).st, 400, 'needs the header'); eq((await all()).length, 4);
  /* csv: formulas are defused */
  await sql.query("UPDATE nuevo_contacts SET city='=HYPERLINK(\"http://x\",\"a\")' WHERE id=$1", [R[0].id]); r = await call(x, '/api/nuevo/admin/contacts.csv', { as: 'robert' });
  ok(r.st === 200 && /text\/csv/.test(r.h.get('content-type')) && r.t.includes('"\'=HYPERLINK(""http://x"",""a"")"') && r.t.includes('"\'+584125551234"') && r.t.includes(L + t) && r.t.includes('Quiero recibir')); for (const line of r.t.split('\r\n').slice(1, -1)) for (const c of line.match(/"(?:[^"]|"")*"/g)) ok(!/^"[=+\-@\t]/.test(c), c);
  r = await call(x, '/api/nuevo/admin/contacts', { as: 'robert' }); ok(r.j.all === 4 && r.j.active === 4 && r.j.contacts.length === 4 && !r.t.includes(t));
  r = await call(x, '/api/nuevo/admin/contacts/' + R[0].id, { method: 'DELETE', as: 'robert', headers: { 'x-nuevo': '1' } }); eq(r.st, 200); eq((await all()).length, 3);
  /* counts */
  const T = '/api/nuevo/track', ev = (e, p = 'home', i) => ({ e, p, i }), send = (b, o) => call(x, T, { body: b, ...o });
  eq((await send({ s: 'instagram', c: 'Reel 1', fs: 'tiktok', fc: '', e: [ev('visit'), ev('page_view'), ev('page_view', 'events'), ev('tickets_open', 'events', 'fest'), ev('hack'), ev('__proto__'), null, ev('map_country', 'videos', '<b>')] })).st, 204);
  await Promise.all([...Array(20)].map(() => send(JSON.stringify({ s: 'direct', e: [ev('visit'), ev('page_view'), ev('page_view')] }), { headers: { 'content-type': 'text/plain' } })));
  await send({ s: 'direct', e: [ev('visit')] }, { as: 'robert' }); await send({ s: 'direct', e: [ev('visit')] }, { headers: { 'user-agent': 'Googlebot/2.1' } }); eq((await send({ e: Array(41).fill(ev('visit')) })).st, 400); eq((await send({ e: 'x' })).st, 400);
  const d = today(); r = await call(x, `/api/nuevo/admin/report?from=${d}&to=${d}`, { as: 'robert' }); eq([r.j.totals.visit, r.j.totals.page_view, r.j.totals.tickets_open], [21, 42, 1]); eq(r.j.sources.map(s => [s.name, s.visit, s.tickets_open]), [['direct', 20, 0], ['instagram', 1, 1]]); eq(r.j.campaigns.map(s => [s.name, s.source]), [['reel-1', 'instagram']]); eq(r.j.tickets.map(s => s.name), ['fest']); eq(r.j.countries.map(s => s.name), ['']);
  r = await call(x, `/api/nuevo/admin/report?from=${d}&to=${d}&by=first`, { as: 'robert' }); eq(r.j.sources.map(s => s.name), ['direct', 'tiktok']);
  for (const q of ['from=x&to=y', `from=2027-01-02&to=2027-01-01`, "from=2026-01-01'--&to=2026-01-02", 'from=2026-02-31&to=2026-03-01']) eq((await call(x, '/api/nuevo/admin/report?' + q, { as: 'robert' })).st, 400, q);
  r = await call(x, BASE + 'informe/', { as: 'robert' }); ok(r.st === 200 && /<h1>Informe/.test(r.t) && !r.t.includes('%BASE%')); x.close();
}
/* limits */
let x = await start({ each: 3, total: 5 }); const from = ip => ({ headers: { 'x-forwarded-for': ip } }); let S = []; for (let i = 0; i < 4; i++) S.push((await call(x, P, { body: { ...good, contact: `l${i}@example.com` }, ...from('203.0.113.7') })).st); eq(S, [200, 200, 200, 429]);
S = []; for (let i = 0; i < 3; i++) S.push((await call(x, P, { body: { ...good, contact: `m${i}@example.com` }, ...from('203.0.113.' + (20 + i)) })).st); eq(S, [200, 200, 429], 'ceiling for everybody'); x.close();
await sql.query('TRUNCATE nuevo_counts'); x = await start({ room: 5 }); for (let i = 0; i < 12; i++) await call(x, '/api/nuevo/track', { body: { s: 'junk' + i, e: [{ e: 'visit', p: 'home' }] } }); const cnt = (await sql.query('SELECT count(*)::int r, sum(n)::int n FROM nuevo_counts')).rows[0]; eq(cnt, { r: 6, n: 12 }, 'table cannot be filled'); x.close();
/* no database, and a dead one */
for (const bad of [database({ url: '' }), database({ url: 'postgres://nobody@127.0.0.1:1/none' })]) { const y = await start({ db: bad }); let r = await call(y, P, { body: good }); eq([r.st, r.j], [503, { ok: false, error: 'off' }]); eq((await call(y, P + '/leave/' + 'A'.repeat(43), { method: 'POST' })).st, 503); eq((await call(y, '/api/nuevo/admin/report?from=2026-01-01&to=2026-01-02', { as: 'robert' })).st, 503); y.close(); }
/* no session in front, and admin off as delivered */
x = await start({ sessions: false }); eq((await call(x, '/api/nuevo/admin/contacts')).j.error, 'session'); ok(/app\.use\(session/.test((await call(x, BASE + 'informe/')).t)); x.close();
delete process.env.BR_NUEVO_ADMIN; x = await start({ mount: routes({ db, fetchImpl: async () => { throw new Error('off'); } }) }); for (const p of ['/api/nuevo/admin/contacts', '/api/nuevo/admin/contacts.csv', BASE + 'informe/']) eq((await call(x, p, { as: 'robert' })).st, 404, p); eq((await call(x, P, { body: { ...good, contact: 'via@example.com' } })).st, 200, 'through the one mount line'); eq((await call(x, BASE + 'events/')).st, 200); eq((await call(x, '/api/other', { body: {} })).t, 'OLD'); x.close();
ok(!said.some(s => /@example|5551234|leave\//.test(s)), 'nothing personal in the logs');
await sql.end(); await db.close(); console.log(n, 'checks passed'); process.exit(0);
