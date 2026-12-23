#!/usr/bin/env python3
"""Build light WebP copies of the gallery photos (public/nuevo/gallery.json).

Two uses:

1) Repo copies (first 36 of each album, 640 px). Also refreshes the index in media.js:
     python3 scripts/nuevo/media-build.py --per-album 36 --sync-js

2) Every photo, two sizes, for an external bucket (needs disk space; takes hours):
     python3 scripts/nuevo/media-build.py --per-album 0 --widths 640,1600 --out /data/br-media
   Upload that folder with the bucket's own tool, for example:
     rclone copy /data/br-media remote:bucket/br-media --exclude ".part/**" --exclude "failures.json"
   Serve it publicly, then set before media.js loads:
     <script>window.BR_MEDIA_BASE='https://cdn.example.com/br-media/'</script>
   Set it only once the bucket holds BOTH sizes for all albums.

Layout: <out>/photos/<size>/<name>.webp  and  <out>/photos.json (key -> name, size, bytes).
<name> comes from the photo's own id, so it never changes when albums are reordered.

Resumable: run the same command again; finished files are skipped; failures, and photos that
only came in Zoho's 400 px size ("lowres" in photos.json), are tried again.
Exit code 1 if some photo is still missing (listed in <out>/failures.json).
Reads public URLs only: no account, key or secret. Needs Pillow with WebP.
"""
import argparse, io, json, os, random, re, sys, threading, time
import urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from PIL import Image, ImageCms, ImageOps

ROOT = Path(__file__).resolve().parents[2]
SITE = ROOT / 'public' / 'nuevo'
ID_CHARS = 12  # keep equal to the slice in media.js name()


def name_of(key):
    """'z:rab1k522c…' -> 'z-522c…' (12 characters). media.js name() must match."""
    kind, ident = key[0], key[2:]
    if kind not in 'dz' or key[1] != ':' or not re.fullmatch(r'[\w-]+', ident, re.A):
        raise ValueError(f'unexpected photo key: {key!r}')
    if kind == 'z' and ident.startswith('rab1k'):
        ident = ident[5:]
    return f'{kind}-{ident[:ID_CHARS]}'


def sources(key, size):
    ident = urllib.parse.quote(key[2:], safe='')
    if key[0] == 'd':
        return [f'https://drive.google.com/thumbnail?id={ident}&sz=w{max(1000, size)}']
    host = 'https://previewengine-accl.zohoexternal.com'
    return [f'{host}/image/WD/{ident}?width=1200&height=900',
            f'{host}/thumbnail/WD/{ident}?size=l&version=1.0']  # 400 px, last resort


def download(url, tries, timeout):
    error = None
    for n in range(tries):
        wait = min(60, 2 ** n) + random.random()
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (media-build)'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                img = Image.open(io.BytesIO(r.read()))
                img.load()
                return img
        except urllib.error.HTTPError as e:
            error = f'HTTP {e.code}'
            if e.code in (401, 403, 404, 410) and n:  # confirmed once: retrying will not help
                break
            if (e.headers.get('Retry-After') or '').isdigit():
                wait = min(120, max(wait, int(e.headers['Retry-After'])))
        except Exception as e:  # network trouble, or an HTML error page instead of a picture
            error = f'{type(e).__name__}: {e}'
        if n + 1 < tries:
            time.sleep(wait)
    raise RuntimeError(error)


def normalise(img):
    """Upright sRGB pixels. Metadata (camera, GPS) is not carried over."""
    icc = img.info.get('icc_profile')
    img = ImageOps.exif_transpose(img)
    if icc:
        try:
            img = ImageCms.profileToProfile(img, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                            ImageCms.createProfile('sRGB'), outputMode='RGB')
        except ImageCms.PyCMSError:
            pass
    img = img.convert('RGB')
    img.info = {}
    return img


def is_good(path):
    try:
        with Image.open(path) as im:
            im.load()
            return im.size
    except Exception:
        return None


def write_atomic(path, text):
    tmp = path.with_name(path.name + '.tmp')
    tmp.write_text(text, encoding='utf-8')
    os.replace(tmp, path)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--gallery', type=Path, default=SITE / 'gallery.json')
    ap.add_argument('--out', type=Path, default=SITE / 'media', help='output folder (default: the repo copies)')
    ap.add_argument('--per-album', type=int, default=36, help='first N photos of each album, 0 = all (default 36)')
    ap.add_argument('--albums', default='', help='only these album positions, from 0, e.g. 0,3,7')
    ap.add_argument('--widths', default='640', help='long side in px, comma separated (default 640)')
    ap.add_argument('--quality', type=int, default=72)
    ap.add_argument('--concurrency', type=int, default=4, help='simultaneous downloads, 1 to 4')
    ap.add_argument('--retries', type=int, default=5)
    ap.add_argument('--timeout', type=int, default=90)
    ap.add_argument('--sync-js', action='store_true', help='rewrite the index block in public/nuevo/media.js')
    ap.add_argument('--dry-run', action='store_true', help='say what is missing, download nothing')
    a = ap.parse_args()
    if not 1 <= a.concurrency <= 4:
        ap.error('--concurrency must be 1 to 4 (be polite to Drive and Zoho)')
    if a.sync_js and a.out.resolve() != (SITE / 'media').resolve():
        ap.error('--sync-js only goes with the default --out: media.js indexes the repo copies')
    widths = sorted({int(w) for w in a.widths.split(',')}, reverse=True)

    albums = json.loads(a.gallery.read_text(encoding='utf-8'))['albums']
    seen = {}
    for key in dict.fromkeys(k for al in albums for k in al['p']):
        # lower(): names must also stay distinct on disks that ignore case
        other = seen.setdefault(name_of(key).lower(), key)
        if other != key:
            sys.exit(f'name clash: {key} / {other}. Raise ID_CHARS here and in media.js')
    chosen = {int(i) for i in a.albums.split(',')} if a.albums else set(range(len(albums)))
    keys = list(dict.fromkeys(k for i, al in enumerate(albums) if i in chosen
                              for k in al['p'][:a.per_album or None]))

    index_path, part = a.out / 'photos.json', a.out / '.part'
    index = json.loads(index_path.read_text(encoding='utf-8')) if index_path.exists() else {}
    lock, failures = threading.Lock(), {}

    def path_of(key, w):
        return a.out / 'photos' / str(w) / f'{name_of(key)}.webp'

    def done(key):
        return key in index and not index[key].get('lowres') and all(is_good(path_of(key, w)) for w in widths)

    def build(key):
        img = low = None
        errors = []
        for n, url in enumerate(sources(key, widths[0])):
            try:
                img, low = normalise(download(url, a.retries, a.timeout)), n > 0
                break
            except Exception as e:
                errors.append(str(e))
        if img is None:
            raise RuntimeError(' | '.join(errors))
        entry = {'file': name_of(key)}
        for w in widths:
            small = img.copy()
            small.thumbnail((w, w), Image.LANCZOS)  # never enlarges
            tmp = part / f'{w}-{name_of(key)}.webp'
            small.save(tmp, 'WEBP', quality=a.quality, method=6)
            os.replace(tmp, path_of(key, w))
            entry[str(w)] = [*small.size, path_of(key, w).stat().st_size]
        if low:
            entry['lowres'] = True
        return entry

    todo = [k for k in keys if not done(k)]
    print(f'{len(keys)} photos selected, {len(keys) - len(todo)} ready, {len(todo)} to do', flush=True)
    if a.dry_run:
        return 0
    part.mkdir(parents=True, exist_ok=True)
    for w in widths:
        (a.out / 'photos' / str(w)).mkdir(parents=True, exist_ok=True)

    def save_index():
        order = {k: i for i, k in enumerate(k for al in albums for k in al['p'])}
        rows = sorted(((k, v) for k, v in index.items() if k in order), key=lambda r: order[r[0]])
        write_atomic(index_path, '{\n' + ',\n'.join(
            f'{json.dumps(k)}:{json.dumps(v, separators=(",", ":"))}' for k, v in rows) + '\n}\n')

    with ThreadPoolExecutor(a.concurrency) as pool:
        jobs = {pool.submit(build, k): k for k in todo}
        try:
            for n, job in enumerate(as_completed(jobs), 1):
                key = jobs[job]
                try:
                    entry = job.result()
                    index[key] = {**{k: v for k, v in index.get(key, {}).items() if k != 'lowres'}, **entry}
                except Exception as e:
                    failures[key] = str(e)
                    print(f'FAILED {key}: {e}', flush=True)
                if n % 25 == 0 or n == len(jobs):
                    save_index()
                    print(f'{n}/{len(jobs)} ({len(failures)} failed)', flush=True)
        except KeyboardInterrupt:
            pool.shutdown(wait=False, cancel_futures=True)
            save_index()
            sys.exit('stopped; run the same command again to continue')
    save_index()
    try:
        part.rmdir()
    except OSError:
        pass
    fail_path = a.out / 'failures.json'
    if failures:
        write_atomic(fail_path, json.dumps(failures, indent=1))
    else:
        fail_path.unlink(missing_ok=True)

    if a.sync_js:
        js = SITE / 'media.js'
        names = ' '.join(v['file'] for v in json.loads(index_path.read_text()).values() if '640' in v)
        text, n = re.subn(r"/\*photos\*/'[^']*'/\*end\*/", lambda _: f"/*photos*/'{names}'/*end*/",
                          js.read_text(encoding='utf-8'))
        if n != 1:
            sys.exit('index block not found in media.js')
        write_atomic(js, text)
    total = sum(p.stat().st_size for p in (a.out / 'photos').rglob('*.webp'))
    print(f'done: {len(keys) - len(failures)}/{len(keys)} photos, folder {total / 1e6:.1f} MB', flush=True)
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
