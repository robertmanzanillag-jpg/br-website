# Server side of the new site

## Mounting it

One line in the server entry file, **after** `const app = express()` and `compression()`, and **before** the first
`express.static(...)`, before any other page route and before the catch-all that answers unknown addresses:

```js
try { app.use((await import('./server/nuevo-routes.js')).default()); } catch (e) { console.error('new site is off:', e.message); }
```

Needs Node 18 or newer. The pages only answer GET and HEAD; everything it does not know passes on to the old site.
Without this line the static pages still work if the server serves folder indexes, but newly published events
have no page of their own, unknown addresses show the old front page, and `/api/past-events` does not exist
(the browser then uses `past-events.json`).

## What it gives

- `GET /api/past-events`: every Kong event of Black Room, Miami dates, kept for 1 hour. Kong down: last copy, or the saved file.
- `/nuevo/events/<name>-<id>/`: drawn from the live list, so new events need no rebuild. A changed name redirects to the new address.
- `/nuevo/*`: the static files, and a real 404.
- Old pages to new ones (301), **off** unless `BR_NEW_SITE=1`. `shop.html` with `success`, `session_id`, `canceled`
  or `cancelled` is never redirected, so the return from Stripe keeps working.

## Settings: `server/nuevo-config.js`

- `BASE`: `/nuevo/` today. Set it to `/` to make the new site the front page. Nothing else has to change:
  files stay in `public/nuevo/`, and links shared as `/nuevo/...` redirect to the new address.
- `NOINDEX`: `true` keeps it out of Google.

After changing either, or after any change to `index.html`, `pages.js`, `gallery.json`, `legal.json`,
`past-events.json` or `extras.js`:

```
node scripts/nuevo/build-pages.mjs          # --check only tells whether something is out of date
```

## Contacts and counts

The same mount line also brings:

- `POST /api/nuevo/contacts`: the "Tell me about the next event" form (`public/nuevo/notify.js` fills every `[data-notify]`).
  Kept in the table `nuevo_contacts` of `DATABASE_URL`. No database: the form says it could not save. It sends no messages.
- `/api/nuevo/contacts/leave/<token>`: the personal link to leave the list. Put it in every message; it comes in the CSV.
- `POST /api/nuevo/track`: daily totals in `nuevo_counts` (`public/nuevo/track.js`), nothing about any one person.
- `<BASE>informe/`, `/api/nuevo/admin/*`: report, contact list, CSV, delete. **These do not exist unless `BR_NUEVO_ADMIN=1`**,
  and then need `req.session.user.isAdmin === true`, so the mount line must also be **below** `app.use(session(...))`.
  Before turning it on: `routes/register.js` accepts any email without checking it, and other routes make one fixed email
  an admin. Make sure that account already exists and nobody else can register it.

Tables are created on first use. `CONSENT` in `nuevo-contacts.js` and `notify.js` holds the words people agree to: never edit
a version that was live, add a new one in both. Other scripts report through
`dispatchEvent(new CustomEvent('br:track',{detail:{event:'form_sent',item:'booking'}}))`. Advertising ids go in `PIXELS`, at the
top of `track.js`; empty means nothing loads.

Tests, on a throwaway local database: `TEST_DATABASE_URL=postgres://localhost/test node scripts/nuevo/contacts.test.mjs`

## Launch day

1. `BASE = '/'` and `NOINDEX = false`, rebuild, publish.
2. Set `BR_NEW_SITE=1`. Browsers remember a 301 for a long time, so do this only after `BASE` is final.
3. `/sitemap.xml` now comes from `public/nuevo/sitemap.xml`; submit it in Search Console.
