/* "Tell me about the next event": keeps an email or a WhatsApp number that somebody asked us to keep. It sends nothing.
     POST   /api/nuevo/contacts                 the form (public/nuevo/notify.js)
     GET    /api/nuevo/contacts/leave/<token>   a page with one button; POST to the same address takes the contact off the list
   Only for Robert, and only with BR_NUEVO_ADMIN=1 (see nuevo-shared.js):
     GET    /api/nuevo/admin/contacts[?before=id]   GET /api/nuevo/admin/contacts.csv   DELETE /api/nuevo/admin/contacts/<id> */
import express from 'express';
import { randomBytes } from 'node:crypto';
import { SITE } from './nuevo-config.js';
import { body, sameSite, safe, limiter, tag, place, admin, adminOn, oops } from './nuevo-shared.js';

/* What people agreed to, word for word. Never edit a version that has been live: add a new one, here and in notify.js */
export const CONSENT = {
  '2026-12-24': {
    en: { email: 'Send me Black Room event news by email: new dates, line-ups and tickets. I can leave at any time.',
      whatsapp: 'Send me Black Room event news by WhatsApp: new dates, line-ups and tickets. I can leave at any time.' },
    es: { email: 'Quiero recibir por email noticias de los eventos de Black Room: fechas nuevas, line-ups y entradas. Puedo salirme cuando quiera.',
      whatsapp: 'Quiero recibir por WhatsApp noticias de los eventos de Black Room: fechas nuevas, line-ups y entradas. Puedo salirme cuando quiera.' }
  }
};

const LOCAL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/, HOST = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
export const mail = s => {
  s = typeof s === 'string' ? s.trim().toLowerCase() : '';
  const [a, b, c] = s.split('@');
  return s.length <= 254 && c === undefined && a.length <= 64 && LOCAL.test(a) && HOST.test(b || '') ? s : '';
};
/* +, country code, number. Fixes the two usual slips: 00 in place of +, and the 0 people dial at home (+58 0412…) */
export const phone = s => {
  s = typeof s === 'string' ? s.trim() : '';
  if (s.length > 40 || !/^(\+|00)[\d\s().-]+$/.test(s)) return '';
  s = '+' + s.replace(/\D/g, '').replace(/^00/, '');
  s = s.replace(/^\+(58|54|57|44|33|49|34)0/, '+$1').replace(/^\+521(\d{10})$/, '+52$1');
  if (s.startsWith('+1')) return /^\+1[2-9]\d{2}[2-9]\d{6}$/.test(s) ? s : '';
  return /^\+[2-9]\d{7,14}$/.test(s) ? s : '';
};
/* a cell that starts with one of these would run as a formula in Excel or Sheets; the quote makes it plain text */
export const cell = v => {
  let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v);
  if (/^\s*[=+\-@|%]|^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};

const leave = t => `${SITE}/api/nuevo/contacts/leave/${t}`;
const sheet = (es, h, p, button) => `<!DOCTYPE html><html lang="${es ? 'es' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${h} | Black Room</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:20px;padding:24px;box-sizing:border-box;background:#030303;color:#f6f3f0;font:18px/1.5 "Helvetica Neue",Arial,sans-serif}h1{margin:0;font-size:clamp(32px,8vw,56px);line-height:1.05;max-width:16ch}p{margin:0;max-width:44ch}button{min-height:52px;padding:0 26px;border:0;background:#f6f3f0;color:#0a0605;font:700 17px Arial,sans-serif;cursor:pointer}:focus-visible{outline:3px solid #ff3b2b;outline-offset:3px}</style></head><body><h1>${h}</h1><p>${p}</p>${button ? `<form method="post"><button>${button}</button></form>` : ''}</body></html>`;
/* [English title, English words, Spanish title, Spanish words, button] */
const SAY = {
  ask: ['Leave the Black Room list?', 'You will stop getting news about our events.', '¿Salir de la lista de Black Room?', 'Dejarás de recibir noticias de nuestros eventos.', ['Leave the list', 'Salir de la lista']],
  left: ['You are off the list', 'We will not write to you again about our events.', 'Ya no estás en la lista', 'No te volveremos a escribir sobre nuestros eventos.'],
  gone: ['That link does not work', 'The link is incomplete, or that contact was already deleted. Write to us from blackroomus.com and we will check.', 'Ese enlace no funciona', 'El enlace está incompleto o ese contacto ya fue borrado. Escríbenos desde blackroomus.com y lo revisamos.'],
  down: ['We could not do that now', 'You are still on the list. Please try again in a few minutes.', 'Ahora no se pudo', 'Sigues en la lista. Inténtalo de nuevo en unos minutos.']
};
const say = (es, k) => sheet(es, SAY[k][es ? 2 : 0], SAY[k][es ? 3 : 1], SAY[k][4]?.[es ? 1 : 0]);

export default function nuevoContacts({ db, each = 8, total = 500, admins = adminOn() }) {
  const r = express.Router(), may = limiter({ each, total }), mayLeave = limiter({ each: 40, total: 5000 });

  r.post('/api/nuevo/contacts', sameSite, body(4096), safe('contacts', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const b = req.body, no = (error, s = 400) => res.status(s).json({ ok: false, error });
    if (!may(req)) return no('slow', 429);
    if (b.hp) return no('bad'); /* a box people cannot see. Refused openly, in case a browser filled it in by itself */
    const kind = b.kind === 'whatsapp' || b.kind === 'email' ? b.kind : '';
    if (!kind) return no('bad');
    const contact = kind === 'email' ? mail(b.contact) : phone(b.contact);
    if (!contact) return no(kind);
    const city = typeof b.city === 'string' ? b.city.replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim() : '';
    if (city.length > 80) return no('city');
    if (b.consent !== true || !Object.hasOwn(CONSENT, String(b.version))) return no('consent');
    /* one statement and one answer, whether the contact is new, known, or coming back after leaving */
    await db.query(`INSERT INTO nuevo_contacts AS c (contact,kind,city,lang,page,place,source,campaign,consent_version,token)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      ON CONFLICT (contact) DO UPDATE SET
        city = COALESCE(c.city, EXCLUDED.city),
        lang = CASE WHEN c.unsubscribed_at IS NULL THEN c.lang ELSE EXCLUDED.lang END,
        consent_version = CASE WHEN c.unsubscribed_at IS NULL THEN c.consent_version ELSE EXCLUDED.consent_version END,
        consent_at = CASE WHEN c.unsubscribed_at IS NULL THEN c.consent_at ELSE now() END,
        unsubscribed_at = NULL`,
    [contact, kind, city || null, b.lang === 'es' ? 'es' : 'en', place(b.page), tag(b.place, 'form'), tag(b.source, 'unknown'), tag(b.campaign), String(b.version), randomBytes(32).toString('base64url')]);
    res.json({ ok: true });
  }));

  /* A page with a button first, because mail scanners open every link in a message */
  r.all('/api/nuevo/contacts/leave/:token', async (req, res, nx) => {
    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return nx();
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' }).type('html');
    const t = req.params.token, guess = /^es\b/i.test(req.headers['accept-language'] || '');
    if (!mayLeave(req)) return res.status(429).send(say(guess, 'down'));
    try {
      const { rows: [c] } = !/^[\w-]{43}$/.test(t) ? { rows: [] } : await db.query(req.method === 'POST'
        ? 'UPDATE nuevo_contacts SET unsubscribed_at = COALESCE(unsubscribed_at, now()) WHERE token = $1 RETURNING lang, unsubscribed_at'
        : 'SELECT lang, unsubscribed_at FROM nuevo_contacts WHERE token = $1', [t]);
      if (!c) return res.status(404).send(say(guess, 'gone'));
      res.send(say(c.lang === 'es', c.unsubscribed_at ? 'left' : 'ask'));
    } catch (e) { oops('leave', e); res.status(503).send(say(guess, 'down')); }
  });

  if (admins) {
    r.get('/api/nuevo/admin/contacts', admin, safe('contacts', async (req, res) => {
      const before = /^\d{1,18}$/.test(req.query.before || '') ? req.query.before : null;
      const { rows } = await db.query('SELECT id, contact, kind, city, lang, page, place, source, campaign, consent_at, unsubscribed_at FROM nuevo_contacts WHERE ($1::bigint IS NULL OR id < $1) ORDER BY id DESC LIMIT 101', [before]);
      const { rows: [t] } = await db.query('SELECT count(*)::int AS all, count(*) FILTER (WHERE unsubscribed_at IS NULL)::int AS active FROM nuevo_contacts');
      res.json({ ok: true, ...t, more: rows.length > 100, contacts: rows.slice(0, 100) });
    }));
    r.get('/api/nuevo/admin/contacts.csv', admin, safe('contacts', async (req, res) => {
      const { rows } = await db.query('SELECT * FROM nuevo_contacts ORDER BY id');
      const C = [['contacto', 'contact'], ['tipo', 'kind'], ['ciudad', 'city'], ['idioma', 'lang'], ['pagina', 'page'], ['formulario', 'place'], ['fuente', 'source'], ['campana', 'campaign'], ['fecha_consentimiento', 'consent_at'], ['version_consentimiento', 'consent_version'], ['salio_el', 'unsubscribed_at']];
      const lines = [[...C.map(c => c[0]), 'texto_aceptado', 'enlace_para_salir'].map(cell).join(','),
        ...rows.map(x => [...C.map(c => cell(x[c[1]])), cell(CONSENT[x.consent_version]?.[x.lang]?.[x.kind]), cell(leave(x.token))].join(','))];
      res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="contactos-black-room.csv"', 'X-Content-Type-Options': 'nosniff' }).send('\ufeff' + lines.join('\r\n') + '\r\n');
    }));
    /* the extra header cannot be sent by another site's form */
    r.delete('/api/nuevo/admin/contacts/:id', admin, sameSite, safe('contacts', async (req, res) => {
      if (req.headers['x-nuevo'] !== '1' || !/^\d{1,18}$/.test(req.params.id)) return res.status(400).json({ ok: false, error: 'bad' });
      const { rowCount } = await db.query('DELETE FROM nuevo_contacts WHERE id = $1', [req.params.id]);
      res.status(rowCount ? 200 : 404).json({ ok: !!rowCount });
    }));
  }
  return r;
}
