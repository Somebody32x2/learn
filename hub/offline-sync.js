/**
 * Keeping saved classes in step with the server, shared by the hub page (hub/offline.js imports it as a module)
 * and the service worker (sw.js, importScripts): one plain script, no imports or exports, that sets
 * `self.LearnOffline`.
 *
 * The server lists what it serves in `offline-files.txt`, one per top-level folder and one at the root
 * (`<bytes> <version> <path>` lines; the version changes whenever the file does): offline-files.mjs writes them,
 * the private tutor generates them. A saved folder's files live in OFFLINE; the list it was saved from lives in
 * LISTS, stamped with its total size and when it was checked, so finding out what is saved reads a handful of small
 * entries instead of every saved file. Syncing fetches the folders' current lists (all at once: each is a round
 * trip), then downloads only what is new or changed since (by version), folder by folder; as soon as a folder's
 * files are all in, its gone files are deleted and its new list stored, so a sync stopped later still leaves the
 * folders it finished current. Each saved file carries the version it was saved at, so a sync stopped halfway (the
 * worker ended, the page closed, the network went) doesn't download again what it got.
 *
 *   LearnOffline.sync(dirs, { optional, signal, onTotal, onProgress, parallel, priority, idle }) → { fetched, deleted }
 *     idle: awaited before the lists are asked for and before each download, so a background sync can wait for
 *     pages to finish loading. Rejects at the first failure (no retries once the device says it is offline).
 *   LearnOffline.pending(dir, text) → what syncing a saved folder to the list `text` would change, { files, bytes }
 *     (files to download or delete, bytes to download); null when the folder isn't saved
 *   LearnOffline.changes(before, now, dir) → { wanted: [{ url, bytes, version }], gone: [url], bytes } between two
 *     lists' texts (before null: nothing saved); bytes: the size of everything `now` lists
 *   LearnOffline.saved(root) → Map of the saved folders below root (absolute URLs ending in '/') → { bytes, checked }
 *   LearnOffline.drop(dirs) → forget folders: their files and lists
 *   LearnOffline.clear() → forget everything saved
 */
(() => {
  'use strict';
  const OFFLINE = 'learn-offline';
  const LISTS = 'learn-offline-lists';
  const LIST = 'offline-files.txt';
  const CHECKED = 'Learn-Checked-At';
  const BYTES = 'Learn-Bytes';
  const VERSION = 'Learn-Version'; // on a saved file: the version its list gave it when it was saved
  const HASHED_AUDIO = /\/audio\/[0-9a-f]{8,}\.mp3$/; // named by their content: never changes once saved

  // The header tells the service worker to leave these requests alone: they are stored here, not in its cache.
  const get = (url, signal, priority = 'auto') => fetch(url, { cache: 'no-cache', signal, priority, headers: { 'Learn-Save': '1' } });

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
  const total = (files) => {
    let bytes = 0;
    for (const f of files.values()) bytes += f.bytes;
    return bytes;
  };
  /** What bringing a folder from the list `before` (null: never saved) to the list `now` downloads and deletes. */
  function changes(before, now, dir) {
    const was = before === null ? new Map() : parse(before, dir);
    const is = parse(now, dir);
    const wanted = [];
    for (const [url, file] of is) if (was.get(url)?.version !== file.version) wanted.push({ url, ...file });
    const gone = [...was.keys()].filter((url) => !is.has(url));
    return { wanted, gone, bytes: total(is) };
  }
  const stamped = (text, bytes, checked) =>
    new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', [BYTES]: String(bytes), [CHECKED]: String(checked) } });

  /**
   * Lists saved before LISTS existed sit in OFFLINE beside their files: they move over once, before anything here
   * reads or writes a list (under a lock, so the hub page and the worker can't both move them).
   */
  let moved = null;
  function ready() {
    const move = async () => {
      if ((await caches.has(LISTS)) || !(await caches.has(OFFLINE))) return;
      const files = await caches.open(OFFLINE);
      const old = (await files.keys()).filter((r) => r.url.endsWith(`/${LIST}`));
      const entries = await Promise.all(old.map(async (r) => {
        const res = await files.match(r);
        const text = await res.text();
        return [r.url, stamped(text, total(parse(text, r.url.slice(0, -LIST.length))), Number(res.headers.get(CHECKED)) || 0)];
      }));
      const lists = await caches.open(LISTS);
      await Promise.all(entries.map(([url, res]) => lists.put(url, res)));
      await Promise.all(old.map((r) => files.delete(r)));
    };
    return (moved ??= self.navigator?.locks ? navigator.locks.request('learn-offline-lists', move) : move());
  }

  async function store(cache, { url, version }, signal, priority) {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await get(url, signal, priority);
        if (!res.ok) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
        // A copy marked with its version. It is also a plain response, as a redirected one can't answer a
        // navigation; its body is stored decoded.
        const headers = new Headers(res.headers);
        headers.set(VERSION, version);
        headers.delete('Content-Encoding');
        headers.delete('Content-Length');
        await cache.put(url, new Response(res.body, { status: 200, statusText: res.statusText, headers }));
        return;
      } catch (err) {
        // offline, every other file would fail too: stop the whole sync now rather than retry each one
        if (signal?.aborted || attempt === 3 || self.navigator?.onLine === false) throw err;
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  async function sync(dirs, { optional = [], signal, onTotal, onProgress, parallel = 6, priority, idle } = {}) {
    await ready();
    const [cache, lists] = await Promise.all([caches.open(OFFLINE), caches.open(LISTS)]);
    await idle?.();
    const texts = await Promise.all(dirs.map(async (dir) => {
      const res = await get(dir + LIST, signal, priority);
      if (res.status === 404 && optional.includes(dir)) return null;
      if (!res.ok) throw new Error(`the server has no file list for ${new URL(dir).pathname}`);
      return res.text();
    }));
    const plans = [];
    for (const [i, dir] of dirs.entries()) {
      const text = texts[i];
      if (text === null) continue;
      const saved = await lists.match(dir + LIST);
      const before = saved ? await saved.text() : null;
      // unchanged since the last check (the usual case): nothing to parse or look up, only the check time moves
      if (before === text) {
        plans.push({ dir, text, bytes: Number(saved.headers.get(BYTES)) || 0, wanted: [], gone: [], left: 0 });
        continue;
      }
      const { wanted: changed, gone, bytes } = changes(before, text, dir);
      const wanted = [];
      for (const f of changed) {
        // already saved at this version by a sync that was stopped halfway (narration clips: under this name)
        const have = await cache.match(f.url);
        if (have && (have.headers.get(VERSION) === f.version || HASHED_AUDIO.test(f.url))) continue;
        wanted.push(f);
      }
      plans.push({ dir, text, bytes, wanted, gone, left: wanted.length });
    }

    // Only once every file of a folder is in does it lose its gone files and get its new list: a folder stopped
    // halfway is planned again next time (from its old list), one that finished is current.
    let deleted = 0;
    const commit = async (plan) => {
      for (const url of plan.gone) if (await cache.delete(url)) deleted++;
      await lists.put(plan.dir + LIST, stamped(plan.text, plan.bytes, Date.now()));
    };
    await onTotal?.(plans.reduce((sum, p) => p.wanted.reduce((s, f) => s + f.bytes, sum), 0));
    for (const plan of plans) if (!plan.left) await commit(plan);

    // folder by folder, so the first folders finish (and are committed) early
    const queue = plans.flatMap((plan) => plan.wanted.map((file) => ({ plan, file })));
    let next = 0, failed = false;
    const worker = async () => {
      while (next < queue.length && !failed) {
        await idle?.();
        if (next >= queue.length || failed) return;
        const { plan, file } = queue[next++];
        try {
          await store(cache, file, signal, priority);
        } catch (err) {
          failed = true; // the other workers take nothing new
          throw err;
        }
        onProgress?.(file.bytes);
        if (!--plan.left) await commit(plan);
      }
    };
    await Promise.all(Array.from({ length: parallel }, worker));
    return { fetched: queue.length, deleted };
  }

  async function pending(dir, text) {
    await ready();
    if (!(await caches.has(LISTS))) return null;
    const saved = await (await caches.open(LISTS)).match(dir + LIST);
    if (!saved) return null;
    const { wanted, gone } = changes(await saved.text(), text, dir);
    return { files: wanted.length + gone.length, bytes: wanted.reduce((sum, f) => sum + f.bytes, 0) };
  }

  async function saved(root) {
    await ready();
    const out = new Map();
    if (!(await caches.has(LISTS))) return out;
    const lists = await caches.open(LISTS);
    for (const req of await lists.keys()) {
      if (!req.url.startsWith(root)) continue;
      const { headers } = await lists.match(req);
      out.set(req.url.slice(0, -LIST.length), { bytes: Number(headers.get(BYTES)) || 0, checked: Number(headers.get(CHECKED)) || 0 });
    }
    return out;
  }

  async function drop(dirs) {
    await ready();
    if (await caches.has(LISTS)) {
      const lists = await caches.open(LISTS);
      await Promise.all(dirs.map((d) => lists.delete(d + LIST)));
    }
    if (!(await caches.has(OFFLINE))) return;
    const cache = await caches.open(OFFLINE);
    const keys = await cache.keys();
    await Promise.all(keys.filter((r) => dirs.some((d) => r.url.startsWith(d))).map((r) => cache.delete(r)));
  }

  async function clear() {
    await ready();
    await Promise.all([caches.delete(OFFLINE), caches.delete(LISTS)]);
  }

  self.LearnOffline = { OFFLINE, LISTS, sync, pending, changes, saved, drop, clear };
})();
