/**
 * Service worker for the hub. Its scope is the hub's folder, so it also covers every subject below it
 * (dsa/, physics2/, ...): installing the hub installs every subject, and any page you have opened works
 * offline afterwards.
 *
 * Same-origin requests are network-first (nothing has hashed file names, so the network is the source of
 * truth) with the cache as the offline fallback. Google Fonts are stale-while-revalidate. `_tutor/` requests
 * (live endpoints when the site is served by the private tutor, some of them long polls) go straight to the
 * network, except the tutor's copies of each site's files (`_tutor/site/`), which are cached like any page; its
 * scripts give up after NETWORK_TIMEOUT_MS so an unreachable tutor can't hold a cached page's parsing.
 *
 * Classes saved for offline use (hub/offline.js) live in OFFLINE, which survives new versions; a saved file is
 * refreshed there whenever the network answers for it. The hub's own downloads carry a `Learn-Save` header and
 * bypass this worker: they are stored by hub/offline-sync.js. Every page tells this worker when it loads online
 * and when the device comes back online (resume.js posts 'learn:online'); when the saved classes were last checked
 * CHECK_EVERY_MS ago or more, it brings them up to date (only what changed, hub/offline-sync.js) and tells the
 * open pages ('learn-offline-synced').
 * Bump VERSION when the shell list changes; old caches are dropped on activate.
 */
importScripts('hub/offline-sync.js');

const VERSION = 'v7';
const CACHE = `learn-${VERSION}`;
const FONTS = 'learn-fonts'; // also in hub/offline.js
const OFFLINE = self.LearnOffline.OFFLINE;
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
// A slow network (not just no network) falls back to the cache after this long, if there is a cached copy.
const NETWORK_TIMEOUT_MS = 4000;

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
      .then((keys) => Promise.all(keys.filter((k) => OWN.test(k) && ![CACHE, FONTS, OFFLINE].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

let syncing = null;
self.addEventListener('message', (event) => {
  if (event.data !== 'learn:online') return;
  syncing ??= syncSaved().catch(() => {}).finally(() => { syncing = null; });
  event.waitUntil(syncing);
});

/** Brings every saved folder up to date when they were last checked CHECK_EVERY_MS ago or more. */
async function syncSaved() {
  const { savedDirs, savedInfo, sync } = self.LearnOffline;
  const dirs = await savedDirs(self.registration.scope);
  if (!dirs.length) return;
  const checked = await Promise.all(dirs.map(async (dir) => (await savedInfo(dir))?.checked ?? 0));
  if (Date.now() - Math.min(...checked) < CHECK_EVERY_MS) return;
  // a folder the server no longer has (404) keeps what was saved
  const result = await sync(dirs, { optional: dirs });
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
  if (url.origin !== location.origin || !url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (request.headers.has('Learn-Save')) return;
  if (url.pathname.includes('/_tutor/') && !url.pathname.includes('/_tutor/site/')) {
    if (request.destination === 'script') event.respondWith(withTimeout(request));
    return;
  }

  event.respondWith(networkFirst(request, event));
});

async function networkFirst(request, event) {
  const [cache, saved] = await Promise.all([caches.open(CACHE), caches.open(OFFLINE)]);
  const network = fetch(request).then((response) => {
    // 200 only: a ranged 206 (audio) can't be stored
    if (response.status === 200 && response.type === 'basic') {
      const copy = response.clone();
      event.waitUntil(saved.match(request).then((hit) => (hit ? saved : cache).put(request, copy)));
    }
    return response;
  });
  network.catch(() => {}); // a failure after the cache has already answered is not an error

  const options = { ignoreSearch: request.mode === 'navigate' };
  const cached = async () => (await cache.match(request, options)) ?? saved.match(request, options);
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS));
  try {
    // Whichever comes first: the network, or (after the timeout) a cached copy if there is one.
    return await Promise.race([network, timeout.then(cached).then((hit) => hit ?? network)]);
  } catch {
    const hit = await cached();
    if (hit) return hit;
    if (request.mode === 'navigate') return offlinePage();
    return Response.error();
  }
}

/** The network, or a network error once it has taken NETWORK_TIMEOUT_MS to answer. */
function withTimeout(request) {
  const timeout = new Promise((_, reject) => setTimeout(reject, NETWORK_TIMEOUT_MS));
  return Promise.race([fetch(request), timeout]).catch(() => Response.error());
}

async function staleWhileRevalidate(request, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    })
    .catch(() => hit ?? Response.error());
  return hit ?? network;
}

function offlinePage() {
  const home = new URL('./', self.registration.scope).href;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>Offline</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#1e1f20;color:#ecebe5}main{max-width:28rem;padding:2rem}a{color:inherit}</style></head>
<body><main><h1>You're offline</h1><p>This page hasn't been saved on this device yet. Lessons you've opened before still work offline, and so does every class you've saved with Save offline on the home page.</p><p><a href="${home}">Back to Learn</a></p></main></body></html>`;
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
