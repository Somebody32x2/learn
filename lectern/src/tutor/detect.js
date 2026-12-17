/**
 * Tutor detection. The public site has no tutor; when the page is served by the private learn tutor,
 * `window.__tutor = { root }` is set and the bridge module lives at `<root>lectern-tutor/bridge.js`.
 * A page the service worker answered from its cache (offline, or the tutor unreachable) still has
 * `window.__tutor`, but not `window.__tutor.live`, which the tutor's own state shim sets when it loads:
 * then there is no bridge. Such a page runs as the public site, except that AI checks can be queued
 * (tutor/queue.js: grading, explain-back, the practice view's checks) and go out from the next live page.
 *
 *   const bridge = await getBridge();   // null on the public site, offline, or when the module fails to load
 *   tutorMode() → 'public' | 'offline' | 'live'
 *
 * The bridge module exports `bridge` (a default export or a namespace with the API functions also work).
 * The promise is cached: every caller shares one import.
 *
 * Offline, the state shim is not there to sync what the page writes: the synced keys this page changes
 * (`window.__tutor.keys`) are added to the shim's `_tutor.pending` list, so the next live page pushes them (merged by
 * the tutor with the other devices) instead of overwriting them with the server's older copy.
 */
let pending = null;

export function tutorMode() {
  const tutor = typeof window !== 'undefined' ? window.__tutor : null;
  if (!tutor || typeof tutor !== 'object') return 'public';
  return tutor.live ? 'live' : 'offline';
}

export async function getBridge() {
  if (!pending) pending = load();
  return pending;
}

async function load() {
  const tutor = typeof window !== 'undefined' ? window.__tutor : null;
  if (!tutor?.live) return null;
  try {
    const root = typeof tutor === 'object' && typeof tutor.root === 'string' ? tutor.root : '';
    const mod = await import(new URL(`${root}lectern-tutor/bridge.js`, location.href).href);
    const bridge = mod.bridge ?? (mod.default && typeof mod.default === 'object' ? mod.default : mod);
    return bridge && typeof bridge.open === 'function' ? bridge : null;
  } catch (err) {
    console.warn('lectern: tutor bridge unavailable', err);
    return null;
  }
}

/** Offline: remembers every synced key written here in the shim's pending list (see above). Once per page. */
function keepOfflineWrites() {
  let keys;
  let storage;
  try {
    keys = new RegExp(window.__tutor.keys);
    storage = window.localStorage;
  } catch {
    return;
  }
  if (!storage || typeof window.__tutor.keys !== 'string') return;
  const proto = Storage.prototype;
  const setItem = proto.setItem;
  const getItem = proto.getItem;
  const PENDING = '_tutor.pending';
  const note = (key) => {
    try {
      const list = JSON.parse(getItem.call(storage, PENDING) ?? '[]');
      const out = Array.isArray(list) ? list : [];
      if (out.includes(key)) return;
      out.push(key);
      setItem.call(storage, PENDING, JSON.stringify(out));
    } catch {
      // quota or a broken list: the key is not pushed next time (as before)
    }
  };
  proto.setItem = function (key, value) {
    setItem.call(this, key, value);
    if (this === storage && keys.test(String(key))) note(String(key));
  };
}

if (tutorMode() === 'offline') keepOfflineWrites();
