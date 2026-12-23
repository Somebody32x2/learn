/**
 * Service worker for the hub. Its scope is the hub's folder, so it also covers every subject below it
 * (dsa/, physics2/, ...): installing the hub installs every subject, and any page you have opened works
 * offline afterwards.
 *
 * Pages (navigations) and everything else not listed below are network-first (nothing has hashed file names, so
 * the network is the source of truth) with the cache as the offline fallback; a navigation uses the navigation
 * preload request, so it doesn't wait for this worker to start. The cached copy is looked up (saved copy first, both
 * caches at once) while the network is asked, and it answers:
 *   - at once when the device says it is offline (navigator.onLine false), or when the network has just failed or
 *     timed out (lie-fi) and no response has come from it since;
 *   - after CACHED_TIMEOUT_MS when the network is slower than that;
 *   - when the network fails.
 * Either way the network keeps going and updates the copy for next time. With no cached copy a page waits up to
 * NETWORK_TIMEOUT_MS before the offline page; anything else waits for the network. A response is written to the cache
 * only when it differs from the copy there (ETag, Last-Modified).
 *
 * Scripts, styles, fonts and images (STATIC) are cache-first while their folder is unchanged. Each top-level folder
 * (and the root) has an `offline-files.txt` that the server writes anew whenever a file in it changes (see
 * hub/offline-sync.js), so its ETag or Last-Modified is the folder's stamp: once per page load the worker asks for
 * the stamp of each folder the page uses (a HEAD request), and a cached copy stored under that same stamp answers
 * without a request. Any change to a folder (a deploy) shows on the next page load. A cached copy whose stamp hasn't
 * come STAMP_TIMEOUT_MS after it was asked (or when offline as above) answers anyway, and is replaced in the background
 * if the stamp then shows it changed; one whose stamp has come and differs is fetched, network-first with the full
 * NETWORK_TIMEOUT_MS. When the server can't be reached a cached copy answers at once. Where the list has no stamp, and
 * on development servers (localhost, whose lists are written once at start), they stay network-first.
 *
 * Google Fonts are stale-while-revalidate; with no cached copy they fail at once when offline (as above), and after
 * NETWORK_TIMEOUT_MS on a hanging network, so a render-blocking font stylesheet can't hold the page. `_tutor/`
 * requests (live endpoints when the site is served by the private tutor, some of them long polls) go straight to the
 * network, except the tutor's copies of each site's files (`_tutor/site/`), which are cached like any page; its
 * scripts and stylesheet (never cached: offline the page must see the tutor as unreachable) fail at once when offline,
 * and give up after NETWORK_TIMEOUT_MS otherwise (CACHED_TIMEOUT_MS when the network was last seen unreachable), so an unreachable tutor can't hold a cached page's parsing (a
 * pending stylesheet holds the scripts after it).
 *
 * Classes saved for offline use (hub/offline.js) live in OFFLINE (their lists in LISTS), which survive new
 * versions; a saved file is refreshed there whenever the network answers for it. The hub's own downloads carry a
 * `Learn-Save` header and bypass this worker: they are stored by hub/offline-sync.js. Every page tells this worker
 * a little after it has loaded online, and when the device comes back online (resume.js posts 'learn:online', unless
 * the device has turned automatic updates off in the hub's Downloads sheet); when
 * the saved classes were last checked CHECK_EVERY_MS ago or more, it brings them up to date in the background (only
 * what changed, a couple of low-priority downloads at a time, paused while any page is loading) and tells the open
 * pages ('learn-offline-synced').
 * Bump VERSION when the shell list changes; old caches are dropped on activate.
 */
importScripts('hub/offline-sync.js');

const VERSION = 'v8';
const CACHE = `learn-${VERSION}`;
const FONTS = 'learn-fonts'; // also in hub/offline.js
const { OFFLINE, LISTS } = self.LearnOffline;
const CHECK_EVERY_MS = 15 * 60 * 1000;
// Caches this worker may delete: its own old versions. Other apps on the same origin keep theirs.
const OWN = /^(learn|education)-/;
const SHELL = [
  './',
  'styles.css',
  'main.js',
  'subjects.js',
  'resume.js',
  'manifest.webmanifest',
  'hub/board.js',
  'hub/kit.js',
  'hub/classes.js',
  'hub/list.js',
  'hub/offline.js',
  'hub/offline-sync.js',
  'hub/study.js',
  'hub/scenes/dsa.js',
  'hub/scenes/physics2.js',
  'hub/scenes/matrix.js',
  'hub/scenes/foundations.js',
  'hub/scenes/calc3.js',
  'hub/scenes/os.js',
  'hub/scenes/ldm.js',
  'lectern/vendor/katex/katex.min.css',
  'lectern/vendor/katex/katex.min.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];
// A slow network (not just no network) gives up after this long where there is no cached copy (a page then shows the
// offline page), and a stamp request gives up after it.
const NETWORK_TIMEOUT_MS = 4000;
// Where there is a cached copy it answers after this long: a page opened before shows promptly on a slow or hanging
// network, while a working network's first byte nearly always comes sooner.
const CACHED_TIMEOUT_MS = 1200;
// A cached STATIC file waits at most this long after its folder's stamp was asked (with the page) before answering
// without it; a HEAD of a small file answers well within it on a working network.
const STAMP_TIMEOUT_MS = 700;
const SCOPE = new URL(self.registration.scope);
const LIST = 'offline-files.txt';
const STATIC = /\.(?:js|mjs|css|woff2?|svg|png)$/;
const STAMP = 'Learn-Stamp'; // on a cached copy: its folder's stamp when it was stored
const STAMPED = !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
// A background sync waits until no page has asked for anything for this long (a page loading, narration playing).
const QUIET_MS = 2000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => OWN.test(k) && ![CACHE, FONTS, OFFLINE, LISTS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.registration.navigationPreload?.enable())
      .then(() => self.clients.claim()),
  );
});

// The network has just failed, or taken too long, and nothing has come from it since (lie-fi): cached copies answer
// at once, while the network is still asked (its answer updates them and clears this).
let unreachable = false;
const offline = () => unreachable || self.navigator.onLine === false;
const delay = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));

// This worker's cache, opened once: only a newer worker deletes it. OFFLINE is looked up by name every time, as the
// hub deletes it when everything saved is forgotten, which would leave an opened copy holding the deleted one.
let own = null;
const ownCache = () => (own ??= caches.open(CACHE));

/**
 * The cached copy of a request: the saved one first (it is the one kept up to date), both looked up at once. With
 * `ignoreSearch`, a copy under another query answers only when there is none for the exact URL.
 */
async function cachedCopy(request, ignoreSearch = false) {
  const find = async (options) => {
    const [saved, copy] = await Promise.all([
      caches.match(request, { cacheName: OFFLINE, ...options }),
      ownCache().then((cache) => cache.match(request, options)),
    ]);
    return saved ?? copy;
  };
  return (await find()) ?? (ignoreSearch ? find({ ignoreSearch }) : undefined);
}

let syncing = null;
self.addEventListener('message', (event) => {
  if (event.data !== 'learn:online') return;
  syncing ??= syncSaved().catch(() => {}).finally(() => { syncing = null; });
  event.waitUntil(syncing);
});

let pagesBusyUntil = 0;
async function quiet() {
  for (let wait; (wait = pagesBusyUntil - Date.now()) > 0; ) await new Promise((resolve) => setTimeout(resolve, wait));
}

/** Brings every saved folder up to date when they were last checked CHECK_EVERY_MS ago or more. */
async function syncSaved() {
  // offline there is nothing to bring: the next 'learn:online' message tries again
  if (self.navigator?.onLine === false) return;
  const { saved, sync } = self.LearnOffline;
  const info = await saved(SCOPE.href);
  if (!info.size || Date.now() - Math.min(...[...info.values()].map((d) => d.checked)) < CHECK_EVERY_MS) return;
  const dirs = [...info.keys()];
  // a folder the server no longer has (404) keeps what was saved
  const result = await sync(dirs, { optional: dirs, parallel: 2, priority: 'low', idle: quiet });
  for (const client of await self.clients.matchAll()) client.postMessage({ type: 'learn-offline-synced', ...result });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request, FONTS));
    return;
  }
  // Only our own path: leave the rest of the origin (and other origins) alone.
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  if (request.headers.has('Learn-Save')) return;
  if (url.pathname.includes('/_tutor/') && !url.pathname.includes('/_tutor/site/')) {
    if (request.mode === 'navigate') event.respondWith(tutorPage(request, event));
    else if (request.destination === 'script' || request.destination === 'style') {
      event.respondWith(tutorFile(request));
    }
    return;
  }
  pagesBusyUntil = Date.now() + QUIET_MS;

  if (request.mode === 'navigate') {
    // a new page: every folder's stamp is asked for again (the page's own folder and the root right away)
    stamps.clear();
    if (STAMPED) { stampOf(SCOPE.href); stampOf(folderOf(url)); }
  } else if (STAMPED && STATIC.test(url.pathname) && !url.pathname.startsWith(`${SCOPE.pathname}_tutor/`)) {
    event.respondWith(stampedFirst(request, event, url));
    return;
  }
  event.respondWith(networkFirst(request, event));
});

/* ---------- folder stamps ---------- */

// folder URL -> { stamp, soon }, until the next navigation: a promise of its stamp (null: the folder has none; false:
// the server didn't answer), and one of the stamp or, if it hasn't come STAMP_TIMEOUT_MS after it was asked, undefined
const stamps = new Map();
/** The top-level folder a URL is in ('' the root), as an absolute URL ending in '/'. */
function folderOf(url) {
  const rest = url.pathname.slice(SCOPE.pathname.length);
  const slash = rest.indexOf('/');
  return SCOPE.href + (slash < 0 ? '' : rest.slice(0, slash + 1));
}
function stampOf(dir) {
  let entry = stamps.get(dir);
  if (!entry) {
    const stamp = withTimeout(new Request(dir + LIST, { method: 'HEAD', cache: 'no-cache' })).then((res) =>
      res.type === 'error' ? false : res.ok ? res.headers.get('ETag') ?? res.headers.get('Last-Modified') : null,
    );
    entry = { stamp, soon: Promise.race([stamp, delay(STAMP_TIMEOUT_MS)]) };
    stamps.set(dir, entry);
  }
  return entry;
}

async function stampedFirst(request, event, url) {
  const { stamp, soon } = stampOf(folderOf(url));
  const hit = await cachedCopy(request);
  // with nothing cached there is nothing to wait for: the network answers, and the copy is stored with the stamp
  if (!hit) return networkFirst(request, event, stamp);
  // stored under the folder's stamp, or the server didn't answer it (offline): the copy there is, without waiting on
  // the network a second time
  const current = (now) => now === false || (now && hit.headers.get(STAMP) === now);
  // offline: a stamp already in still counts, but none is waited for
  const now = await (offline() ? Promise.race([stamp, undefined]) : soon);
  if (now === undefined) {
    // the stamp is slow to come: the copy answers now, and is replaced in the background if the stamp shows it changed
    event.waitUntil(stamp.then((now) => current(now) || fromNetwork(request, event, stamp)).catch(() => {}));
    return hit;
  }
  if (current(now)) return hit;
  // known to have changed: the network has its full time before the old copy answers (a folder without a stamp is
  // merely network-first)
  return networkFirst(request, event, stamp, now === null ? CACHED_TIMEOUT_MS : NETWORK_TIMEOUT_MS);
}

/* ---------- network first ---------- */

/** The same file: the validator the server sent for each copy matches, and so does the folder stamp. */
function same(a, b) {
  if (a.headers.get(STAMP) !== b.headers.get(STAMP)) return false;
  const etag = a.headers.get('ETag');
  if (etag) return etag === b.headers.get('ETag');
  const modified = a.headers.get('Last-Modified');
  return !!modified && modified === b.headers.get('Last-Modified');
}

/** A copy of a response to store, marked with its folder's stamp (if it has one). */
function withStamp(response, stamp) {
  if (!stamp) return response;
  const headers = new Headers(response.headers);
  headers.set(STAMP, stamp);
  // the body is stored decoded
  headers.delete('Content-Encoding');
  headers.delete('Content-Length');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** The navigation preload response (or a plain request when there is none). */
const preloaded = (event) => Promise.resolve(event.preloadResponse).then((res) => res ?? fetch(event.request));

/**
 * A tutor page (chat, progress: never cached), or the offline page once the network has failed or taken
 * NETWORK_TIMEOUT_MS: a failed navigation would leave the browser's own error page (the app only catches failures
 * of navigations its worker doesn't answer).
 */
const tutorPage = (request, event) =>
  withTimeout(request, preloaded(event)).then((res) => (res.type === 'error' ? offlinePage() : res));

/**
 * A tutor script or stylesheet, never cached. When the network was last seen unreachable it is still asked (it may be
 * back, and a page without these runs without its tutor), but holds the page only CACHED_TIMEOUT_MS.
 */
async function tutorFile(request) {
  if (self.navigator.onLine === false) return Response.error();
  const answer = withTimeout(request);
  if (!unreachable) return answer;
  return (await Promise.race([answer, delay(CACHED_TIMEOUT_MS)])) ?? Response.error();
}

/**
 * The network's answer, stored when it is a whole file that differs from the cached copy. `stamp`: a promise of the
 * folder stamp to store the copy with (STATIC files only). Such a copy is asked of the server, not of the HTTP cache,
 * which may still hold the file from before the folder changed.
 */
function fromNetwork(request, event, stamp = null) {
  const asked = request.mode === 'navigate' ? preloaded(event) : stamp ? fetch(request, { cache: 'no-cache' }) : fetch(request);
  const network = asked.then(
    (response) => {
      unreachable = false;
      // 200 only: a ranged 206 (audio) can't be stored
      if (response.status === 200 && response.type === 'basic') {
        const clone = response.clone();
        event.waitUntil(
          (async () => {
            const copy = withStamp(clone, (await stamp) || null);
            const savedCopy = await caches.match(request, { cacheName: OFFLINE });
            const cache = await ownCache();
            const old = savedCopy ?? (await cache.match(request));
            if (!old || !same(old, copy)) await (savedCopy ? await caches.open(OFFLINE) : cache).put(request, copy);
          })(),
        );
      }
      return response;
    },
    (err) => {
      unreachable = true;
      throw err;
    },
  );
  // a failure after the cache has already answered is not an error; and the worker stays up until the network has
  // answered, so a late answer still updates the copy
  event.waitUntil(network.catch(() => {}));
  return network;
}

/**
 * The network, or the cached copy: at once when offline, or once the network has taken `wait` (with no copy a page
 * waits NETWORK_TIMEOUT_MS for the offline page, anything else waits for the network).
 */
async function networkFirst(request, event, stamp = null, wait = CACHED_TIMEOUT_MS) {
  const navigate = request.mode === 'navigate';
  const network = fromNetwork(request, event, stamp);
  const cached = cachedCopy(request, navigate);
  try {
    const hit = offline() && (await cached);
    if (hit) return hit;
    // Whichever comes first: the network, or the timeout (null).
    const first = await Promise.race([network, cached.then((hit) => delay(hit ? wait : NETWORK_TIMEOUT_MS, null))]);
    if (first) return first;
    unreachable = true;
    return (await cached) ?? (navigate ? offlinePage() : await network);
  } catch {
    return (await cached) ?? (navigate ? offlinePage() : Response.error());
  }
}

/**
 * The network (`network`, by default asked for `request`), or a network error once it has failed or taken
 * NETWORK_TIMEOUT_MS to answer. A failure or timeout marks the network unreachable; any answer, even a late one,
 * clears that.
 */
function withTimeout(request, network = fetch(request)) {
  const answered = network.then(
    (response) => {
      unreachable = false;
      return response;
    },
    (err) => {
      unreachable = true;
      throw err;
    },
  );
  return Promise.race([answered, delay(NETWORK_TIMEOUT_MS, null)]).then(
    (response) => {
      if (response) return response;
      unreachable = true;
      return Response.error();
    },
    () => Response.error(),
  );
}

/** The cached copy at once, refreshed in the background; with none, the network (failing at once when offline). */
async function staleWhileRevalidate(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (!hit && offline()) return Response.error();
  const network = fetch(request).then((response) => {
    if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
    return response;
  });
  if (!hit) {
    // not withTimeout: a blocked or slow font host says nothing about whether this site can be reached
    return Promise.race([network, delay(NETWORK_TIMEOUT_MS)]).then((res) => res ?? Response.error(), () => Response.error());
  }
  network.catch(() => {});
  return hit;
}

function offlinePage() {
  const home = new URL('./', self.registration.scope).href;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>Offline</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#1e1f20;color:#ecebe5}main{max-width:28rem;padding:2rem}a{color:inherit}</style></head>
<body><main><h1>You're offline</h1><p>This page hasn't been saved on this device yet. Lessons you've opened before still work offline, and so does every class you've saved with Save offline on the home page.</p><p><a href="${home}">Back to Learn</a></p></main></body></html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
