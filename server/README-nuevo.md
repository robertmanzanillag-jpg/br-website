# Server side of the new site

## Mounting it

One line in the server entry file, **after** `const app = express()` and `compression()`, and **before** the first
`express.static(...)`, before any other page route and before the catch-all that answers unknown addresses:

```js
try { app.use((await import('./server/nuevo-routes.js')).default()); } catch (e) { console.error('new site is off:', e.message); }
```

Needs Node 18 or newer. It only answers GET and HEAD; everything it does not know passes on to the old site.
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

## Launch day

1. `BASE = '/'` and `NOINDEX = false`, rebuild, publish.
2. Set `BR_NEW_SITE=1`. Browsers remember a 301 for a long time, so do this only after `BASE` is final.
3. `/sitemap.xml` now comes from `public/nuevo/sitemap.xml`; submit it in Search Console.
