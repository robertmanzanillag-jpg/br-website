/* The anniversary page for the server and for build-pages.mjs. It runs the shared block of public/nuevo/anniversary.js,
   so the HTML that Google and WhatsApp read is the one the browser draws. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const js = readFileSync(fileURLToPath(new URL('../public/nuevo/anniversary.js', import.meta.url)), 'utf8');
const from = js.indexOf('/* shared:start'), to = js.indexOf('/* shared:end');
if (from < 0 || to < 0) throw new Error('anniversary.js has lost its shared block');
export const AN = vm.runInNewContext(js.slice(from, to) + ';AN', {}, { timeout: 2000 });

export const pick = events => { const e = (events || []).find(x => x.id === AN.ID); return e ? { ...e, image: e.image || AN.SAVED.image } : { ...AN.SAVED }; };
/* changes when the page has to be drawn again although the event is the same: the night comes, starts, ends */
export const phase = events => AN.phase(pick(events), Date.now());
/* where the events page sends people for this event */
export const special = e => e.id === AN.ID && AN.phase(e, Date.now()) !== 'over' ? 'anniversary/' : '';

/* what server/nuevo-pages.js needs to make the page. eventLD is its own function */
export const anniversary = (events, { SITE, BASE, FINAL, eventLD, eventPath }) => {
  const e = pick(events), p = phase(events), over = p === 'over', url = FINAL + 'anniversary/', when = AN.lead(e, 'before');
  const ld = over ? [] : [{ ...eventLD(e, url), '@id': FINAL + eventPath(e) + '#event', image: [SITE + BASE + 'anni-share.jpg', e.image],
    performer: AN.HEAD.map(name => ({ '@type': 'MusicGroup', name })) }];
  return { path: 'anniversary/', title: 'Third Anniversary Fest', lead: AN.lead(e, p), doc: AN.doc(e), body: AN.view(e, p), ld, image: SITE + BASE + 'anni-share.jpg', w: 1200, h: 630,
    desc: over ? AN.lead(e, p) : `${when} Arweenn and Caravel, four stages, eight hours of music and an outdoor marketplace. 18+.`, sell: !over };
};
