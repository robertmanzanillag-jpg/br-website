#!/usr/bin/env node
/* Writes one real HTML page per address of the new site, so Google, WhatsApp and Instagram see the right words and picture.

     node scripts/nuevo/build-pages.mjs            rebuild
     node scripts/nuevo/build-pages.mjs --check    change nothing, fail if something is out of date

   Run it after ANY change to index.html, pages.js, gallery.json, legal.json, past-events.json, extras.js pages or apply.js.
   Settings live in server/nuevo-config.js:
     BASE     '/nuevo/' today, '/' when the new site becomes the front page. The only thing to change for the move.
     NOINDEX  true keeps the whole thing out of Google. Set it to false on launch day.
   No dependencies, no network. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { FINAL } from '../../server/nuevo-config.js';
import { DIR, SH, page, render, front, css, source } from '../../server/nuevo-pages.js';

const check = process.argv.includes('--check'), json = f => JSON.parse(readFileSync(DIR + f, 'utf8'));
const events = json('past-events.json').events, albums = json('gallery.json').albums, legal = json('legal.json');

/* pages added by extras.js (BRX.pages), when they can be read without a browser */
const extra = {};
try {
  const box = { console, fetch: () => new Promise(() => {}), setTimeout, clearTimeout, URL, Intl }; box.window = box; box.addEventListener = () => {}; box.dispatchEvent = () => {};
  for (const f of ['extras.js', 'apply.js']) vm.runInNewContext(readFileSync(DIR + f, 'utf8'), box, { timeout: 2000 });
  for (const [k, v] of Object.entries(box.BRX?.pages || {})) {
    if (!/^[a-z0-9-]+$/.test(k)) continue;
    try { for (const id of [undefined, ...(v.ids || [])]) { const r = await (typeof v === 'function' ? v(id) : v); if (r?.[0]) extra[id ? k + '/' + id : k] = [r[0], r[1], r[2], r[4], r[6]].map(x => String(x || '')); } } catch (e) { console.warn(`page "${k}" needs a browser, skipped: ${e.message}`); }
  }
} catch (e) { console.warn('extras.js needs a browser, its pages were skipped:', e.message); }

const data = { events, albums, legal, extra }, slugs = SH.aslugs(albums);
if (new Set(events.map(e => e.id.slice(0, 8))).size !== events.length) throw new Error('two events share the first 8 characters of their id');
const routes = [...['events', 'anniversary', 'calendar', 'videos', 'residents', 'gallery', 'shop', 'academy', 'about', 'faq', 'privacy', 'terms', 'cookies', ...Object.keys(extra)].map(k => [k]),
  ...Object.keys(SH.R).map(id => ['resident', id]), ...slugs.map(s => ['album', s]), ...events.map(e => ['event', e.id])];

const src = source(), out = new Map(), index = front(src, data);
out.set('index.html', index); out.set('site.css', css(src));
const urls = [''];
for (const [k, id] of routes) { const p = page(k, id, data); if (out.has(p.path + 'index.html')) throw new Error('two pages want ' + p.path); out.set(p.path + 'index.html', render(index, p, data)); urls.push(p.path); }
out.set('404.html', render(index, page('nf', null, data), data));
out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SH.esc(FINAL + u)}</loc></url>`).join('\n')}\n</urlset>\n`);

/* pages of an earlier build that no longer exist */
const mine = f => /seo:start \(written by scripts/.test(readFileSync(f, 'utf8')), stale = [];
const walk = d => { for (const n of readdirSync(join(DIR, d))) { const r = d + n; if (statSync(DIR + r).isDirectory()) walk(r + '/'); else if (n === 'index.html' && d && !out.has(r) && mine(DIR + r)) stale.push(r); } };
walk('');

let changed = 0, bytes = 0;
for (const [f, h] of out) {
  bytes += Buffer.byteLength(h);
  if (existsSync(DIR + f) && readFileSync(DIR + f, 'utf8') === h) continue;
  changed++; if (check) { console.log('out of date:', f); continue; }
  mkdirSync(dirname(DIR + f), { recursive: true }); writeFileSync(DIR + f, h);
}
for (const f of stale) { changed++; if (check) console.log('should be gone:', f); else { rmSync(DIR + f); if (!readdirSync(dirname(DIR + f)).length) rmSync(dirname(DIR + f), { recursive: true }); console.log('removed', f); } }
console.log(`${out.size} files, ${(bytes / 1024).toFixed(0)} KB, ${changed} ${check ? 'out of date' : 'written'}`);
if (check && changed) process.exit(1);
