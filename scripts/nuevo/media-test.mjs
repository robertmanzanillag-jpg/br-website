// Checks the light media copies and media.js. Run: node scripts/nuevo/media-test.mjs   (needs ffmpeg/ffprobe)
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, openSync, readFileSync, readSync, closeSync, readdirSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const dir = new URL('../../public/nuevo/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const ORIGIN = 'https://site.test', HOME = `${ORIGIN}/nuevo/media/`;
const load = (extra = {}, page = `${ORIGIN}/nuevo/`) => {
  const window = {...extra};
  vm.runInNewContext(read('media.js'), {window, URL, location: new URL(page), document: {currentScript: {src: `${ORIGIN}/nuevo/media.js?v=2`}, querySelector: () => null}});
  return window.BRM;
};
const file = url => { assert.ok(url.startsWith(HOME), url); return fileURLToPath(new URL('media/' + url.slice(HOME.length), dir)); };
const probe = f => JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]));

const M = load(), index = JSON.parse(read('media/photos.json')), albums = JSON.parse(read('gallery.json')).albums;
const all = albums.flatMap(a => a.p);

// 1. photos: every index entry resolves to a file that decodes at the stated size
let photoBytes = 0; const used = new Set();
for (const [key, v] of Object.entries(index)) {
  const f = file(M.photo(key, 640));
  assert.ok(f.endsWith(`/${v.file}.webp`), key);
  assert.ok(existsSync(f), f);
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', f, '-f', 'null', '-']);
  const s = probe(f).streams[0];
  assert.deepEqual([s.codec_name, s.width, s.height, statSync(f).size], ['webp', ...v['640']], key);
  photoBytes += v['640'][2]; used.add(`${v.file}.webp`);
}
assert.deepEqual(readdirSync(new URL('media/photos/640/', dir)).filter(f => !used.has(f)), [], 'stray files');
assert.deepEqual(new Set(all.filter(k => M.photo(k, 640).startsWith(HOME))), new Set(Object.keys(index)), 'media.js index differs from photos.json');
for (const a of albums) for (const k of a.p.slice(0, 36)) assert.ok(index[k], `${a.t}: ${k} has no copy`);

// 2. clips
let clipBytes = 0;
const clips = ['zamurai/zam-clip-1', 'zamurai/zam-clip-2', 'zamurai/zam-clip-3', 'dadrev/dadrev-promo-1', 'dadrev/dadrev-promo-2', 'dadrev/dadrev-clip-3', 'domnrob/dom-m2miami', 'domnrob/dom-clubspace', 'domnrob/dom-cadzow'];
for (const c of clips) {
  const f = file(M.clip(c)), p = file(M.poster(c)), i = probe(f);
  assert.deepEqual(i.streams.map(s => s.codec_name).sort(), ['aac', 'h264'], c);
  assert.ok(+i.format.duration > 20, c);
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', f, '-f', 'null', '-']);
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', p, '-f', 'null', '-']);
  const b = Buffer.alloc(65536), fd = openSync(f); readSync(fd, b); closeSync(fd);
  assert.ok(b.includes('moov'), `${c}: not faststart`);
  clipBytes += statSync(f).size + statSync(p).size;
}

// 3. media.js contract
const walk = (m, k, w) => { const out = [m.photo(k, w)]; for (let u; (u = m.fallback(k, w, out.at(-1))); out.push(u)) assert.ok(out.length < 9, 'endless chain'); return out; };
const has = all.find(k => k[0] === 'z' && index[k]), miss = all.find(k => k[0] === 'z' && !index[k]), drive = all.find(k => k[0] === 'd' && index[k]);
assert.equal(load({}, `${ORIGIN}/a/b/c/`).photo(has, 400), M.photo(has, 400));
assert.ok(M.photo(has, 1600).includes('/image/WD/') && M.fallback(has, 1600).startsWith(HOME));
assert.ok(M.photo(drive, 1600).endsWith('sz=w1600') && M.fallback(drive, 1600).startsWith(HOME));
assert.ok(M.photo(miss, 640).includes('/thumbnail/WD/'));
assert.equal(M.fallback(miss, 640), '');
assert.equal(M.fallback(has, 640, 'https://other.test/x'), '');
assert.equal(M.clip('x/unknown'), '/videos/x/unknown.mp4'); assert.equal(M.poster('x/unknown'), '');
const B = load({BR_MEDIA_BASE: 'https://cdn.test/br'});
assert.ok(B.photo(miss, 640).startsWith('https://cdn.test/br/photos/640/z-'));
assert.ok(B.photo(has, 1600).startsWith('https://cdn.test/br/photos/1600/z-'));
assert.ok(B.photo(has, 640).startsWith(HOME));
for (const m of [M, B]) for (const k of [has, miss, drive]) for (const w of [400, 800, 1000, 1600]) { const c = walk(m, k, w); assert.equal(new Set(c).size, c.length); }

const mb = n => (n / 1e6).toFixed(1) + ' MB';
console.log(`OK: ${used.size} photos ${mb(photoBytes)}, ${clips.length} clips + posters ${mb(clipBytes)}, total ${mb(photoBytes + clipBytes)}`);
