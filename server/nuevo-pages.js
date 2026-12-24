/* Turns public/nuevo/index.html into the page of any route, with its words, title, description, canonical, share picture
   and JSON-LD already in the HTML. Used by scripts/nuevo/build-pages.mjs and, for fresh events, by nuevo-routes.js.
   The words and page bodies come from the shared block in pages.js, so the browser draws the same thing. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { BASE, NOINDEX, SITE, FINAL } from './nuevo-config.js';
import { anniversary, special } from './nuevo-anniversary.js';

export const DIR = fileURLToPath(new URL('../public/nuevo/', import.meta.url));
const read = f => readFileSync(DIR + f, 'utf8');
const js = read('pages.js');
const from = js.indexOf('/* shared:start'), to = js.indexOf('/* shared:end');
if (from < 0 || to < 0) throw new Error('pages.js has lost its shared block');
export const SH = vm.runInNewContext(js.slice(from, to) + ';SH', {}, { timeout: 2000 });
const { R, T, DT, V, esc, iso } = SH;

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
const NYC = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true });
/* Kong's UTC instant as Miami date and clock time */
export const local = when => {
  const d = new Date(when);
  if (!when || isNaN(d)) return { date: '', time: '' };
  const p = Object.fromEntries(NYC.formatToParts(d).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute} ${p.dayPeriod}` };
};
/* '2027-01-22' + '7:00 PM' in Miami, as ISO with its real offset. '' when the time is unknown */
export const startISO = e => {
  const m = /^(\d{1,2}):(\d{2}) ([AP])M$/i.exec(e.time || ''), date = iso(e);
  if (!m || !date) return date;
  const hm = String(+m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0)).padStart(2, '0') + ':' + m[2];
  for (const off of ['-05:00', '-04:00']) {
    const l = local(`${date}T${hm}:00${off}`);
    if (l.date === date && l.time.toUpperCase() === e.time.toUpperCase()) return `${date}T${hm}:00${off}`;
  }
  return date;
};
const https = (u, host = 'https://kongnightlife.com') => { u = String(u || '').replace(/^https:\/\/kong--app\.replit\.app\//, host + '/'); return /^https:\/\//.test(u) ? u : /^\/(?!\/)/.test(u) ? host + u : ''; };
/* Kong organizer event -> the shape of past-events.json. null when it should not be shown */
export const normalise = e => {
  if (!e || !/^[\w-]{8,64}$/.test(e.id || '') || !e.title) return null;
  if (e.manuallyHidden || e.mergedInto || /cancel|draft|delete|reject/i.test(e.status || '')) return null;
  const { date, time } = local(e.startDate);
  if (!date) return null;
  return { id: e.id, title: String(e.title).trim(), date, time, venue: e.venueName || '', address: e.venueAddress || '', description: e.description || '',
    price: +e.minPrice ? '$' + String(e.minPrice).replace('.00', '') : '', minPrice: e.minPrice ?? null, maxPrice: e.maxPrice ?? null, minAge: e.minAge ?? null,
    image: https(e.coverImage), ticketUrl: 'https://kongnightlife.com/event/' + encodeURIComponent(e.id) };
};
export const byDate = L => L.sort((a, b) => b.date.localeCompare(a.date));

const cut = (s, n = 158) => { s = String(s || '').replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F]/gu, '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '').replace(/[\s,;:–—-]+$/, '') + '…'; };
const home = 'Black Room is an independent underground techno community in Miami: live events, Black Room Radio, resident DJs and merch since 2023.';
const share = SITE + '/images/black-room-share.jpg';
const org = { '@type': 'Organization', '@id': FINAL + '#organization', name: 'Black Room', url: FINAL, logo: SITE + BASE + 'logo.png', email: 'info@blackroom.miami', foundingDate: '2023',
  sameAs: ['https://instagram.com/blackroom.us', 'https://soundcloud.com/the-black-room-764777553', 'https://tiktok.com/@blackroom.us', 'https://www.youtube.com/@blackroom_us'] };
const addr = a => { const m = /^(.+), ([^,]+), ([A-Z]{2}) (\d{5}), USA$/.exec(a || ''); return m ? { '@type': 'PostalAddress', streetAddress: m[1], addressLocality: m[2], addressRegion: m[3], postalCode: m[4], addressCountry: 'US' } : a || undefined; };
/* only what Kong tells us: no invented end time, line-up or stock */
export const eventLD = (e, url) => {
  const lo = +e.minPrice, hi = +e.maxPrice, off = { url: e.ticketUrl || undefined, priceCurrency: 'USD' };
  return { '@type': 'MusicEvent', '@id': url + '#event', name: e.title, startDate: startISO(e), url, image: e.image ? [e.image] : undefined, description: cut(e.description, 500) || undefined,
    location: e.venue ? { '@type': 'Place', name: SH.place(e), address: addr(e.address) } : undefined, organizer: { '@id': org['@id'] },
    typicalAgeRange: e.minAge ? e.minAge + '-' : undefined,
    offers: !(lo > 0) ? undefined : hi > lo ? { '@type': 'AggregateOffer', lowPrice: lo.toFixed(2), highPrice: hi.toFixed(2), ...off } : { '@type': 'Offer', price: lo.toFixed(2), ...off } };
};

/* what each route says. data = { events, albums, legal, extra } */
export const page = (k, id, data = {}) => {
  const ev = data.events || [], now = today(), old = e => iso(e) < now;
  const crumbs = (...x) => [['Black Room', ''], ...x];
  const make = o => ({ k, id, desc: o.lead, crumbs: null, ld: [], body: '', image: share, w: 1200, h: 630, ...o });
  if (k === 'home') return make({ path: '', title: T.home[0], lead: T.home[1], doc: DT.home, desc: home, ld: ev.filter(e => !old(e)).map(e => eventLD(e, FINAL + `events/${SH.eslug(e)}/`)) });
  if (k === 'event') {
    const e = ev.find(x => x.id === id), path = `events/${SH.eslug(e)}/`, img = e.image ? `<img src="${esc(e.image)}" alt="${esc('Flyer for ' + e.title)}">` : '';
    return make({ path, title: e.title, lead: SH.when(e), doc: SH.title.event(e), desc: cut(`${SH.when(e)}${e.time ? ', ' + e.time.replace(':00', '') : ''}${e.venue ? ' at ' + SH.place(e) : ''}. ${e.description}`),
      body: V.event(e, img, { old: old(e) }), image: e.image || share, w: e.image ? 0 : 1200, h: 630, crumbs: crumbs(['Events', 'events/'], [e.title, path]), ld: old(e) ? [] : [eventLD(e, FINAL + path)] });
  }
  if (k === 'anniversary') { const a = anniversary(ev, { SITE, BASE, FINAL, eventLD, eventPath: e => `events/${SH.eslug(e)}/` }); return make({ ...a, crumbs: crumbs(['Events', 'events/'], [a.title, a.path]) }); }
  if (k === 'resident') {
    const r = R[id], path = `residents/${id}/`;
    return make({ path, title: r.n, lead: r.t, doc: SH.title.resident(r), desc: cut(r.b[0]), body: V.bio(id, r), image: SITE + BASE + r.h, w: 0, crumbs: crumbs(['Residents', 'residents/'], [r.n, path]) });
  }
  if (k === 'album') {
    const i = SH.aslugs(data.albums).indexOf(id), a = data.albums[i], path = `gallery/${id}/`, n = SH.num(a.p.length);
    return make({ path, title: a.t, lead: `${n} photos`, doc: SH.title.album(a), desc: `${n} photos from ${a.t}, a Black Room night. See the whole album.`, crumbs: crumbs(['Gallery', 'gallery/'], [a.t, path]),
      body: `<section class="bandp"><div class="in">${SH.back('gallery/', 'all albums')}<p>${n} photos from ${esc(a.t)}, by Black Room.</p></div></section>` });
  }
  if (k === 'nf') { const [t, l, h] = ['Lost?', 'That page is not here.', V.nf()]; return make({ path: null, title: t, lead: l, doc: t + ' | Black Room', body: h }); }
  const X = data.extra?.[k], [t, l] = X || T[k];
  const body = X ? String(X[2] || '') : k === 'gallery' ? V.albums(data.albums, () => '') : ['academy', 'about', 'faq'].includes(k) ? V[k]() : data.legal?.[k] ? V.legal(data.legal[k]) : '';
  const o = make({ path: k + '/', title: t, lead: l, doc: X?.[3] || DT[k] || t + ' | Black Room', body, crumbs: crumbs(...(/\//.test(k) ? [[data.extra[k.split('/')[0]][0], k.split('/')[0] + '/']] : []), [t, k + '/']), ...(X?.[4] && { desc: X[4] }) });
  if (k === 'events') o.ld = ev.filter(e => !old(e)).map(e => eventLD(e, FINAL + `events/${SH.eslug(e)}/`));
  if (k === 'about') o.desc = cut(`About Black Room, Miami: ${l} Live events, a radio station, resident DJs and an academy.`);
  if (k === 'residents') o.desc = `${l} Meet ${Object.values(R).map(r => r.n).join(', ')}.`;
  return o;
};

const clean = o => JSON.parse(JSON.stringify(o));
const headOf = p => {
  const ld = [{ ...org }, ...p.ld];
  if (p.crumbs) ld.push({ '@type': 'BreadcrumbList', itemListElement: p.crumbs.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: FINAL + u })) });
  const m = (a, n, c) => `<meta ${a}="${n}" content="${esc(c)}">`, lost = p.path === null;
  return [`<title>${esc(p.doc)}</title>`, m('name', 'description', p.desc), NOINDEX || lost ? m('name', 'robots', 'noindex') : m('name', 'robots', 'max-image-preview:large'),
    ...(lost ? [] : [`<link rel="canonical" href="${esc(FINAL + p.path)}" data-root="${esc(FINAL)}">`,
      m('property', 'og:type', p.k === 'resident' ? 'profile' : 'website'), m('property', 'og:site_name', 'Black Room'), m('property', 'og:title', p.doc.replace(/ \| Black Room$/, '')), m('property', 'og:description', p.desc),
      m('property', 'og:url', SITE + BASE + p.path), m('property', 'og:image', p.image), ...(p.w ? [m('property', 'og:image:width', p.w), m('property', 'og:image:height', p.h)] : []), m('name', 'twitter:card', 'summary_large_image'),
      `<script type="application/ld+json">${JSON.stringify(clean({ '@context': 'https://schema.org', '@graph': ld })).replace(/</g, '\\u003c')}</script>`])].join('\n');
};
const fill = (s, re, by) => { let n = 0; s = s.replace(re, (...a) => { n++; return by(...a); }); if (!n) throw new Error('index.html changed: cannot find ' + re); return s; };
const seo = /<!-- seo:start[^\n]*-->\n[\s\S]*?<!-- seo:end -->/, baseTag = /<base href="[^"]*">/;
const top = (s, p) => fill(fill(s, baseTag, () => `<base href="${BASE}">`), seo, () => `<!-- seo:start (written by scripts/nuevo/build-pages.mjs) -->\n${headOf(p)}\n<!-- seo:end -->`);

/* index.html is both the front page and the mould. Its CSS stays inside it; the other pages share site.css, same rules in the same order */
export const css = src => '/* Generated from index.html by scripts/nuevo/build-pages.mjs. Edit index.html, then rebuild. */\n' + [...src.matchAll(/<style>\n?([\s\S]*?)<\/style>/g)].map(m => m[1]).join('');
export const source = () => read('index.html');
export const front = (src, data) => top(src, page('home', null, data));
export const render = (src, p, data = {}) => {
  const show = p.k === 'calendar' ? 'events' : p.k, len = [...p.title].length, active = { event: 'events', calendar: 'events', resident: 'residents', album: 'gallery' }[p.k] || p.k;
  let first = true;
  let s = src.replace(/<style>[\s\S]*?<\/style>\n?/g, () => first ? (first = false, '<link rel="stylesheet" href="site.css">\n' + (len > 10 ? `<style>#eq{font-size:min(${(200 / len).toFixed(2)}vw,20vh)}@media(min-width:1000px){#eq{font-size:min(${(150 / len).toFixed(2)}vw,26vh)}}</style>\n` : '')) : '');
  s = top(s, p);
  s = fill(s, /<body>/, () => `<body class="inner${p.k === 'anniversary' ? ' anni' + (p.sell ? ' sell' : '') : ''}">`);
  if (p.k === 'anniversary') s = s.replace('</head>', '<link rel="stylesheet" href="anniversary.css">\n</head>');
  s = fill(s, /(<h1 id="eq"[^>]*aria-label=")[^"]*("[^>]*>)[\s\S]*?<\/h1>/, (_, a, b) => a + esc(p.title) + b + SH.letters(p.title) + '</h1>');
  s = fill(s, /(<p id="lead">)[\s\S]*?<\/p>/, (_, a) => a + esc(p.lead) + '</p>');
  s = fill(s, /<(section|div) ([^>]*?)data-p="([^"]*)"([^>]*)>/g, (m, tag, a, ps, b) => (/id="pg"/.test(a) ? p.body : ps.split(' ').includes(show)) ? m : `<${tag} ${a}data-p="${ps}"${b} hidden>`);
  s = s.replace(/class="dup"/g, 'class="dup" hidden');
  s = s.replace(new RegExp(`(<nav id="nav"[\\s\\S]*?<a href="${active}/")`), '$1 aria-current="page"');
  if (show === 'shop') s = s.replace(/ id="sa"/, ' id="sa" hidden');
  const put = (id, h) => { s = fill(s, new RegExp(`(<(?:div|ul)[^>]* id="${id}"[^>]*>|<(?:div|ul) id="${id}"[^>]*>)(</(?:div|ul)>)`), (_, a, b) => a + h + b); };
  if (p.body) put('pg', p.body);
  if (p.k === 'about') { const m = /<div id="pg"[^>]*>[\s\S]*?<\/div>\n<\/main>/.exec(s)[0].replace(/\n<\/main>$/, ''); s = s.replace(m, '').replace('<section id="net"', () => m + '\n<section id="net"'); }
  if (show === 'events') {
    const ev = data.events || [], now = today();
    put('pn', ev.filter(e => iso(e) < now).map(e => V.evCard(e, '')).join(''));
    /* the same panel events.js draws, minus the parts that move */
    put('evs', ev.filter(e => iso(e) >= now).reverse().map(e => `<article class="ev"><div class="in"><a class="tilt" href="${special(e) || `events/${SH.eslug(e)}/`}" tabindex="-1" aria-hidden="true"><div class="slab"><b></b><i class="sh"></i><i></i>${e.image ? `<img src="${esc(e.image)}" alt="">` : ''}<u></u></div></a><div class="tx"><h3 class="big" style="--n:${Math.min(1, Math.max(.7, 20 / Math.max(20, e.title.length)))}"><a href="${special(e) || `events/${SH.eslug(e)}/`}">${esc(e.title)}</a></h3><dl class="facts"><div><dt>Date</dt><dd>${SH.nice(iso(e))}</dd></div>${e.time ? `<div><dt>Starts</dt><dd>${esc(e.time.replace(':00', ''))}</dd></div>` : ''}<div><dt>Venue</dt><dd>${esc(SH.place(e) || 'Miami')}</dd></div></dl><p>${esc(cut(e.description, 230))}</p></div></div></article>`).join(''));
  }
  return s;
};
