/**
 * Tutor detection. The public site has no tutor; when the page is served by the private learn tutor,
 * `window.__tutor = { root }` is set and the bridge module lives at `<root>lectern-tutor/bridge.js`.
 * A page the service worker answered from its cache (offline, or the tutor unreachable) still has
 * `window.__tutor`, but not `window.__tutor.live`, which the tutor's own state shim sets when it loads:
 * then there is no bridge and the page runs as the public site (no Ask, no grading, explain beats open).
 *
 *   const bridge = await getBridge();   // null on the public site or when the module fails to load
 *
 * The bridge module exports `bridge` (a default export or a namespace with the API functions also work).
 * The promise is cached: every caller shares one import.
 */
let pending = null;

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
