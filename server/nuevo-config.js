/* Where the new site lives. BASE is the one setting to change when it moves from /nuevo/ to the front page:
   set it to '/', run `node scripts/nuevo/build-pages.mjs`, publish. The browser code reads it from <base href>. */
export const BASE = '/nuevo/';

/* true while the site is a rehearsal: every page says noindex and the server adds X-Robots-Tag.
   Set to false (and rebuild) on the day Google should list it. */
export const NOINDEX = true;

/* Canonical links and the sitemap always point at the final addresses. */
export const SITE = 'https://blackroomus.com';
export const FINAL = SITE + '/';

export const KONG_EVENTS = 'https://kongnightlife.com/api/users/414d4b95-6e98-4e2b-8a88-1d660f8f1e1b/organized-events?includePast=true';
