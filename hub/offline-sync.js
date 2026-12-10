/**
 * Keeping saved classes in step with the server, shared by the hub page (hub/offline.js imports it as a module)
 * and the service worker (sw.js, importScripts): one plain script, no imports or exports, that sets
 * `self.LearnOffline`.
 *
 * The server lists what it serves in `offline-files.txt`, one per top-level folder and one at the root
 * (`<bytes> <version> <path>` lines; the version changes whenever the file does): offline-files.mjs writes them,
 * the private tutor generates them. A saved folder keeps the list it was saved from in the OFFLINE cache, next to
 * its files. Syncing a folder fetches its current list, downloads only what is new or changed since, deletes what
 * is gone, then stores the new list, stamped with when it was checked.
 *
 *   LearnOffline.sync(dirs, { optional, signal, onTotal, onProgress }) → { fetched, deleted }
 *   LearnOffline.savedDirs(root) → the folders with a saved list (absolute URLs ending in '/')
 *   LearnOffline.savedInfo(dir) → { bytes, checked } from the folder's saved list, or null
 *   LearnOffline.drop(dirs) → forget folders: their files and lists
 */
(() => {
  'use strict';
  const OFFLINE = 'learn-offline';
  const LIST = 'offline-files.txt';
  const CHECKED = 'Learn-Checked-At';
  const HASHED_AUDIO = /\/audio\/[0-9a-f]{8,}\.mp3$/; // named by their content: never changes once saved
  const PARALLEL = 6;

  // The header tells the service worker to leave these requests alone: they are stored here, not in its cache.
  const get = (url, signal) => fetch(url, { cache: 'no-cache', signal, headers: { 'Learn-Save': '1' } });

  /** url -> { bytes, version } for a list's lines; a folder's page is keyed by the folder's URL. */
  function parse(text, dir) {
    const files = new Map();
    for (const line of text.split('\n')) {
      const a = line.indexOf(' ');
      const b = line.indexOf(' ', a + 1);
      if (a < 0 || b < 0) continue;
      const path = line.slice(b + 1).replace(/(^|\/)index\.html$/, '$1');
      files.set(new URL(path, dir).href, { bytes: Number(line.slice(0, a)) || 0, version: line.slice(a + 1, b) });
    }
    return files;
  }

  async function store(cache, url, signal) {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await get(url, signal);
        if (!res.ok) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
        // a redirected response can't answer a navigation, so keep a plain copy of it
        await cache.put(url, res.redirected ? new Response(await res.blob(), res) : res);
        return;
      } catch (err) {
        if (signal?.aborted || attempt === 3) throw err;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  async function sync(dirs, { optional = [], signal, onTotal, onProgress } = {}) {
    const cache = await caches.open(OFFLINE);
    const plans = [];
    for (const dir of dirs) {
      const res = await get(dir + LIST, signal);
      if (res.status === 404 && optional.includes(dir)) continue;
      if (!res.ok) throw new Error(`the server has no file list for ${new URL(dir).pathname}`);
      const text = await res.text();
      const now = parse(text, dir);
      const saved = await cache.match(dir + LIST);
      const before = saved ? parse(await saved.text(), dir) : new Map();
      const wanted = [];
      for (const [url, file] of now) {
        const old = before.get(url);
        if (old?.version === file.version) continue;
        // a first save that was stopped halfway keeps the narration clips it already has
        if (!old && HASHED_AUDIO.test(url) && (await cache.match(url))) continue;
        wanted.push({ url, bytes: file.bytes });
      }
      const gone = [...before.keys()].filter((url) => !now.has(url));
      plans.push({ dir, text, wanted, gone });
    }

    const queue = plans.flatMap((p) => p.wanted);
    await onTotal?.(queue.reduce((sum, f) => sum + f.bytes, 0));
    let next = 0;
    const worker = async () => {
      while (next < queue.length) {
        const f = queue[next++];
        await store(cache, f.url, signal);
        onProgress?.(f.bytes);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));

    // Only now that every file is in: a sync stopped halfway runs again in full next time.
    let deleted = 0;
    for (const plan of plans) {
      for (const url of plan.gone) if (await cache.delete(url)) deleted++;
      const headers = { 'Content-Type': 'text/plain; charset=utf-8', [CHECKED]: String(Date.now()) };
      await cache.put(plan.dir + LIST, new Response(plan.text, { headers }));
    }
    return { fetched: queue.length, deleted };
  }

  async function savedDirs(root) {
    if (!(await caches.has(OFFLINE))) return [];
    const keys = await (await caches.open(OFFLINE)).keys();
    return keys.map((r) => r.url).filter((u) => u.startsWith(root) && u.endsWith(`/${LIST}`)).map((u) => u.slice(0, -LIST.length));
  }

  async function savedInfo(dir) {
    if (!(await caches.has(OFFLINE))) return null;
    const res = await (await caches.open(OFFLINE)).match(dir + LIST);
    if (!res) return null;
    let bytes = 0;
    for (const f of parse(await res.text(), dir).values()) bytes += f.bytes;
    return { bytes, checked: Number(res.headers.get(CHECKED)) || 0 };
  }

  async function drop(dirs) {
    if (!(await caches.has(OFFLINE))) return;
    const cache = await caches.open(OFFLINE);
    const keys = await cache.keys();
    await Promise.all(keys.filter((r) => dirs.some((d) => r.url.startsWith(d))).map((r) => cache.delete(r)));
  }

  self.LearnOffline = { OFFLINE, sync, savedDirs, savedInfo, drop };
})();
