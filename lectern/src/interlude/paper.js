/**
 * Paper: pages to work on by hand in a lecture, on the shared ink library (vendor/ink, github.com/Somebody32x2/ink:
 * the pad, its tools and the file format). The workout card's "Work on paper" (its pages go to the tutor as images
 * with grading and help), scratch paper on a quick question, and the sketch pad behind "Draw" wherever the tutor
 * takes images (src/tutor/attach.js). This module adds where the pages are kept.
 *
 *   const pad = paperPad({ key, label, prompt, material, onFull, history })
 *       key: the card's paper (kept, see below); null: a sketch, not kept
 *       label: the paper's accessible name; prompt: HTML shown above the pages in full screen (the problem)
 *       material: HTML printed at the top of the first page, under the ink (the library's `material`: the question,
 *         its figure, its options; never erased, and in the images only when asked: pad.images({ material: true }),
 *         as the practice view's tutor does). Class `ix-mat` styles it (interlude.css)
 *       onFull, history: as the library's pad (desk/ leaves full screen its own way)
 *   pad.node, pad.hasInk, pad.version, pad.images({ max }), pad.onChange(fn), pad.setFull(on), pad.clear(),
 *   pad.destroy()
 *       as the library's pad; pad.ready resolves once the kept pages are shown
 *
 *   hasPaper(key) → Promise<boolean>   the card's paper has ink (here, or on the tutor in private mode)
 *   clearPaper(key)                    forgets it
 *   penDevice()                        a stylus has drawn on this device (paper opens by itself there)
 *   putOnDesk({ key, label, prompt, material })   private mode, from a device without a stylus: this paper is the
 *                                      one the tablet shows now (desk/), its problem printed on it
 *
 *   const slot = paperSlot({ key, label, prompt, material, openLabel, auto, desk })   a card's paper behind a toggle
 *                         (desk: the card is the one on screen: its paper goes on the desk at once, opened or not)
 *                         (material: as paperPad's, or a function giving it, read when the paper first opens; it goes
 *                         on the desk too, so the tablet's paper shows it)
 *   slot.toggle           'Work on paper' / 'Hide the paper' (quiet button); opening it on the laptop in private mode
 *                         also puts the paper on the desk, so the tablet shows it (desk/, the tutor's _tutor/desk)
 *   slot.box              holds the pad once opened; opened at once when `auto`, or when the paper has ink
 *   slot.pad              the pad, null until first opened
 *   slot.clear()          blank pages
 *   slot.destroy()
 *
 * Where the pages are kept: on the device (IndexedDB 'lectern-paper', key `<course>:wo:<card>` /
 * `<course>:q:<card>`), and in private mode (the tutor live) also on the tutor as ink document
 * `paper/<course>/wo|q/<card>`, synced live: the same problem open on the laptop shows the tablet's ink as it is
 * written. The device copy is the sync cache (sync.js `{ doc, base, version }`), so paper drawn offline is sent
 * later. Records from before the library (`{ pages }`, no ids) are read and, in private mode, sent up once.
 *
 * Device prefs (pen seen, colors, sizes, paper style) live in localStorage `lectern.paper`, never synced.
 */
import { el } from '../core/dom.js';
import { button, setLabel, revealIn } from './common.js';
import { createPad, penSeen } from '../../vendor/ink/pad.js';
import { injectStyles } from '../../vendor/ink/styles.js';
import { parse, toJSON, uid } from '../../vendor/ink/model.js';
import { liveLink } from '../../vendor/ink/sync.js';

const PREFS_KEY = 'lectern.paper';
export const MATERIAL_W = 560;
export const MATERIAL_SHARE = 0.62;
const SAVE_MS = 500;

export const penDevice = () => penSeen(PREFS_KEY);

// ---------------------------------------------------------------- where pages are kept

const DB_NAME = 'lectern-paper';
const STORE = 'papers';
let dbPromise = null;
function db() {
  dbPromise ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}
async function idb(mode, fn) {
  const d = await db();
  if (!d) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = d.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => resolve(undefined);
      tx.onabort = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}
const loadRecord = (key) => idb('readonly', (s) => s.get(key));
const saveRecord = (key, value) => idb('readwrite', (s) => (value ? s.put(value, key) : s.delete(key)));

/** The device record in the sync cache's form; a record from before the library becomes one with no base. */
function upgrade(record) {
  if (!record) return null;
  if (record.doc) return record;
  if (!Array.isArray(record.pages)) return null;
  const pages = record.pages.map((pg) => ({
    id: uid(),
    h: pg.h,
    strokes: (pg.strokes ?? []).map((s) => ({ id: uid(), c: s.c ?? 0, w: s.w, p: s.p, ...(s.k === 1 ? { k: 1 } : {}) })),
  }));
  return { doc: toJSON(pages) };
}

const inkOf = (doc) => (doc?.pages ?? []).some((pg) => pg.strokes?.length);

/** The tutor's root when it is live (private mode, online), else null (src/tutor/detect.js). */
function tutorRoot() {
  const tutor = typeof window !== 'undefined' ? window.__tutor : null;
  return tutor?.live ? (typeof tutor.root === 'string' ? tutor.root : '') : null;
}

/** The ink document id for a card's paper key (`matrix:wo:eigen/q1` → `paper/matrix/wo/eigen/q1`). */
const docId = (key) => `paper/${key.replace(/:/g, '/').replace(/[^A-Za-z0-9._/-]/g, '-')}`;

/** The ink document on the tutor for a card's paper key; null outside private mode. */
function docUrl(key) {
  const root = tutorRoot();
  if (root === null) return null;
  return new URL(`${root}_tutor/ink/${docId(key)}`, location.href).href;
}

/**
 * Puts this paper on the desk (the tutor's `_tutor/desk`): the tablet, wherever it is in Learn, switches to `desk/`
 * and shows it live, so a problem opened on the laptop is written on the tablet. Only from a device without a stylus
 * (the laptop), only in private mode.
 */
export function putOnDesk({ key, label, prompt, material = null }) {
  const root = tutorRoot();
  if (root === null || penDevice()) return;
  const desk = { paper: docId(key), key, label, prompt, ...(material ? { material } : {}), href: location.href, title: document.title, at: Date.now() };
  fetch(new URL(`${root}_tutor/desk`, location.href).href, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ desk }),
  }).catch(() => {});
}

export async function hasPaper(key) {
  if (inkOf(upgrade(await loadRecord(key))?.doc)) return true;
  const url = docUrl(key);
  if (!url) return false;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    return res.ok && inkOf((await res.json()).doc);
  } catch {
    return false;
  }
}

export async function clearPaper(key) {
  await saveRecord(key, null);
  const url = docUrl(key);
  if (url) await fetch(url, { method: 'DELETE' }).catch(() => {});
}

// ---------------------------------------------------------------- the pad

export function paperPad({ key = null, label = 'Paper', prompt = null, material = null, onFull = null, history = true } = {}) {
  injectStyles();
  // the problem takes the left 62 % of the page, laid out 560 px wide: room to write beside and under it, the same on
  // every device, so ink lines up with it on the laptop and the tablet
  const pad = createPad({ label, header: prompt, material, materialWidth: MATERIAL_W, materialSize: MATERIAL_SHARE, prefsKey: PREFS_KEY, onFull, history });
  let link = null;
  let saveTimer = 0;
  let record = null;
  let ready = Promise.resolve();
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveRecord(key, inkOf(record?.doc) || record?.base ? record : null);
  };
  const onHide = () => saveTimer && save();

  if (key) {
    const url = docUrl(key);
    if (url) {
      // private mode: live through the tutor; the device record is the link's cache
      link = liveLink(pad, {
        url,
        cache: {
          load: async () => upgrade(await loadRecord(key)),
          save: (r) => {
            record = r;
            if (!saveTimer) saveTimer = setTimeout(save, SAVE_MS);
          },
        },
      });
      ready = link.ready;
    } else {
      ready = loadRecord(key).then((raw) => {
        record = upgrade(raw);
        if (record?.doc) pad.setPages(parse(record.doc));
        // edits here keep the record's base, so the tutor gets them next time it is reachable
        pad.onChange(({ remote }) => {
          if (remote) return;
          record = { ...record, doc: toJSON(pad.pages) };
          if (!saveTimer) saveTimer = setTimeout(save, SAVE_MS);
        });
      });
    }
    addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
  }

  return {
    node: pad.node,
    ready,
    get hasInk() {
      return pad.hasInk;
    },
    get version() {
      return pad.version;
    },
    images: (opts) => pad.images(opts),
    onChange: (fn) => pad.onChange(fn),
    setFull: (on) => pad.setFull(on),
    clear: () => pad.clear(),
    destroy() {
      link?.close();
      if (saveTimer) save();
      removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      pad.destroy();
    },
  };
}

export function paperSlot({ key, label = 'Your paper', prompt = null, material = null, openLabel = 'Work on paper', auto = false, desk: current = false }) {
  let pad = null;
  let gone = false;
  let mat;
  const materialNow = () => (mat ??= (typeof material === 'function' ? material() : material) ?? null);
  // on the desk since it was last opened: opening it (or, when it opened by itself, first touching it) puts it there
  let onDesk = false;
  const desk = () => {
    if (onDesk) return;
    onDesk = true;
    putOnDesk({ key, label, prompt, material: materialNow() });
  };
  const box = el('div', { class: 'ix-paperbox', hidden: true, onpointerdown: desk });
  const toggle = button(openLabel, {
    variant: 'quiet',
    icon: 'pen',
    class: 'ix-worktoggle',
    'aria-expanded': 'false',
    onclick: () => {
      const opening = box.hidden;
      set(opening, true);
      if (opening) desk();
      else onDesk = false;
    },
  });
  function set(open, live = false) {
    if (open && !pad) {
      pad = paperPad({ key, label, prompt, material: materialNow() });
      box.append(pad.node);
    }
    box.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    setLabel(toggle, open ? 'Hide the paper' : openLabel);
    if (open && live) revealIn(box);
  }
  // the card on screen now: its paper goes on the desk at once (a frame or two later, once the figure is laid out)
  if (current) requestAnimationFrame(() => requestAnimationFrame(() => !gone && desk()));
  // a frame or two later: the card (and its figure, which the material copies) is laid out by then
  if (auto) requestAnimationFrame(() => requestAnimationFrame(() => !gone && box.hidden && !pad && set(true)));
  else {
    hasPaper(key).then((has) => {
      if (has && !gone && box.hidden) set(true);
    });
  }
  return {
    toggle,
    box,
    get pad() {
      return pad;
    },
    clear() {
      if (pad) pad.clear();
      else clearPaper(key);
    },
    destroy() {
      gone = true;
      pad?.destroy();
    },
  };
}
