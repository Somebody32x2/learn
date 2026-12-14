/**
 * Paper: pages to work on by hand in a lecture, on the shared ink library (vendor/ink, github.com/Somebody32x2/ink:
 * the pad, its tools and the file format). The workout card's "Work on paper" (its pages go to the tutor as images
 * with grading and help), scratch paper on a quick question, and the sketch pad behind "Draw" wherever the tutor
 * takes images (src/tutor/attach.js). This module adds where the pages are kept.
 *
 *   const pad = paperPad({ key, label, prompt, material, wait, onFull, history })
 *       key: the card's paper (kept, see below); null: a sketch, not kept
 *       label: the paper's accessible name; prompt: HTML shown above the pages in full screen (the problem)
 *       material: HTML of the problem (material.js: the question, its figure, its options), printed at the top of the
 *         first page under the ink as ONE picture kept with the document (the library's page `bg`): rendered once, on
 *         the first device that opens the paper without one (materialPicture), then every device draws those pixels,
 *         so ink lines up with the problem everywhere. Never erased; in the images when asked: pad.images({ material:
 *         true }), as the practice view's tutor does. `wait` (ms): how long to wait for another device's picture
 *         before rendering one here (the desk: the laptop sends it)
 *       onFull, history: as the library's pad (desk/ leaves full screen its own way)
 *       fullHost: as the library's pad (full screen fills that element instead of the window)
 *   pad.node, pad.hasInk, pad.version, pad.images({ max }), pad.onChange(fn), pad.setFull(on), pad.clear(),
 *   pad.destroy()
 *       as the library's pad; pad.ready resolves once the kept pages are shown
 *
 *   hasPaper(key) → Promise<boolean>   the card's paper has ink (here, or on the tutor in private mode)
 *   clearPaper(key)                    forgets it
 *   penDevice()                        a stylus has drawn on this device (paper opens by itself there)
 *   putOnDesk({ key, label, prompt, material, ask, reply, onSubmit, live }) → Promise<{ update(reply), close() } | null>
 *                                      private mode, from a device without a stylus: this paper is the one the
 *                                      tablet shows now (desk/); the problem's picture is rendered here and put in
 *                                      the paper's document first, so the tablet draws it from there. With `ask` (the
 *                                      card's answer slots, practice/tutor.js) the desk answers it too: the tablet's
 *                                      submits come to onSubmit(submit), and update(reply) shows the card's state
 *                                      there; a typed answer comes as it is typed ({ draft: slot, value }). The
 *                                      page's Next (desk-next.js, the practice view) shows there on any paper.
 *                                      live() false (the card went meanwhile): nothing is put on the desk. Never from
 *                                      the Learn app (the tablet itself), nor while this page is the desk (deskHere)
 *   const here = deskHere(host)        this page is the desk (the practice view on a tablet): every paper put on the
 *                                      desk (putOnDesk, a paperSlot with `desk`) shows here instead, in full screen
 *                                      filling `host` (its header hidden: the page has its own), never on the tutor's;
 *                                      a paperSlot of that paper uses this pad (slot.pad) and shows none of its own;
 *                                      hasPaper says yes to every paper (it is open here). here.pad, here.key: the
 *                                      paper shown; here.clear(): none for now; here.close(): back to the tutor's desk
 *   materialPicture(html) → Promise<{ src, w, h } | null>   the problem as a page picture (once per HTML here):
 *                                      laid out MATERIAL_W px wide in the print theme (`ix-mat-print`), MATERIAL_UNITS
 *                                      of the page (62 %), 2× pixels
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
import { createPad, penSeen, roomFor } from '../../vendor/ink/pad.js';
import { renderMaterial } from '../../vendor/ink/material.js';
import { injectStyles } from '../../vendor/ink/styles.js';
import { parse, toJSON, uid } from '../../vendor/ink/model.js';
import { liveLink } from '../../vendor/ink/sync.js';
import { deskNext } from './desk-next.js';

const PREFS_KEY = 'lectern.paper';
export const MATERIAL_W = 560;
export const MATERIAL_UNITS = 620;
const ROOM = 480;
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
/** Worth keeping on the device: ink, or the problem's picture (rendered once). */
const keepOf = (doc) => inkOf(doc) || Boolean(doc?.pages?.[0]?.bg);

const pictures = new Map(); // material HTML → Promise<bg | null>
export function materialPicture(html) {
  if (!html) return Promise.resolve(null);
  if (!pictures.has(html)) {
    pictures.set(html, renderMaterial(html, { width: MATERIAL_W, units: MATERIAL_UNITS, className: 'ix-mat-print' }).catch((err) => {
      console.error('lectern: the problem could not be drawn for the paper', err);
      pictures.delete(html);
      return null;
    }));
  }
  return pictures.get(html);
}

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
/** The paper's document on the tutor gets the problem's picture, unless it has one (another device drew it first). */
async function pictureInDoc(key, bg) {
  const url = docUrl(key);
  if (!url || !bg) return;
  try {
    const { doc } = await (await fetch(url, { cache: 'no-store' })).json();
    const first = doc?.pages?.[0];
    if (first?.bg) return;
    const id = first?.id ?? 'p1';
    const need = roomFor(bg.h, ROOM);
    const ops = [];
    if (!doc) ops.push({ t: 'pages', pages: [{ id, h: need }] });
    else if (first.h < need) ops.push({ t: 'pages', pages: doc.pages.map((pg, i) => ({ id: pg.id, h: i === 0 ? need : pg.h })) });
    ops.push({ t: 'bg', page: id, bg });
    await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client: `material-${uid()}`, ops }) });
  } catch {}
}

export async function putOnDesk({ key, label, prompt, material = null, ask = null, reply = null, onSubmit = null, live = () => true }) {
  if (here) {
    if (live()) showHere({ key, label, material });
    return null;
  }
  const root = tutorRoot();
  if (root === null || penDevice() || /LearnApp\//.test(navigator.userAgent)) return null;
  if (material) await pictureInDoc(key, await materialPicture(material));
  if (!live()) return null;
  const endpoint = new URL(`${root}_tutor/desk`, location.href).href;
  const desk = {
    id: uid(), paper: docId(key), key, label, prompt, ...(material ? { material } : {}), href: location.href, title: document.title, at: Date.now(),
    next: Boolean(deskNext()),
    ...(ask ? { ask, reply: reply ?? {} } : {}),
  };
  const me = { endpoint, desk, onSubmit: ask ? onSubmit : null, done: [], closed: false };
  deskOwner = me;
  postDesk(me);
  if (following(me)) followDesk(endpoint);
  return {
    /** The answer's state now (the card's feedback, the tutor's reply): the desk shows it. */
    update(next) {
      if (me.closed || deskOwner !== me) return;
      me.desk = { ...me.desk, reply: next ?? {} };
      postDesk(me);
    },
    close() {
      me.closed = true;
      if (deskOwner === me) deskOwner = null;
    },
  };
}

// The desk's answers (desk/ on the tablet): the desk value (one `id` each time a paper is put there) carries the
// card's `ask` (its answer slots), `reply` (its state) and `next` (a Next button); the tablet posts the same value
// back with `submits: [{ id, desk, slot | draft | action, value }]` (every one not yet acknowledged, in order: the
// desk is one value, so a reply posted meanwhile may overwrite them), the laptop (following the desk while a card of
// its own is on it) hands each to the card once (Next to the page's), and its next post lists their ids in
// `reply.done`, which tells the tablet they arrived (it sends them again otherwise). A tablet's post of an older
// value (it hadn't seen the new problem yet) is replaced by this page's again.
let deskOwner = null; // { endpoint, desk, onSubmit, done, closed }
let deskPosts = Promise.resolve();
let deskFollowing = false;

/** The page has something to hear from the desk: its card's answers, or its Next. */
const following = (me) => Boolean(me && !me.closed && (me.onSubmit || me.desk.next));

/** Posts the owner's desk value (in order: one at a time). */
function postDesk(me) {
  deskPosts = deskPosts.then(() => {
    if (me.closed || deskOwner !== me) return;
    const desk = following(me) ? { ...me.desk, reply: { ...me.desk.reply, done: me.done.slice(-24) } } : me.desk;
    return fetch(me.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ desk }) }).catch(() => {});
  });
}

/** Follows the desk while this page has a card on it, for the tablet's submits. */
async function followDesk(endpoint) {
  if (deskFollowing) return;
  deskFollowing = true;
  let version = -1;
  try {
    while (following(deskOwner)) {
      try {
        const res = await fetch(version < 0 ? endpoint : `${endpoint}?since=${version}`, { cache: 'no-store' });
        if (res.status === 204) continue;
        if (!res.ok) throw new Error(String(res.status));
        const body = await res.json();
        version = body.version;
        const me = deskOwner;
        const d = body.desk;
        if (!me || !d) continue;
        if (d.id !== me.desk.id) {
          // an older value came back over this one (a tablet still on the last problem): this page's problem again
          if ((d.at ?? 0) <= me.desk.at) postDesk(me);
          continue;
        }
        const fresh = (Array.isArray(d.submits) ? d.submits : []).filter((sub) => sub && typeof sub.id === 'string' && sub.desk === me.desk.id && !me.done.includes(sub.id));
        if (!fresh.length) continue;
        globalThis.learnStudy?.input(); // typing and tapping on the desk is study on this page (resume.js)
        for (const sub of fresh) {
          me.done.push(sub.id);
          try {
            if (sub.action === 'next') {
              if (me.desk.next) await deskNext()?.();
            } else await me.onSubmit?.(sub);
          } catch (err) {
            console.error('lectern: the desk\u2019s answer did not go through', err);
          }
        }
        postDesk(me);
      } catch {
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  } finally {
    deskFollowing = false;
  }
}

// ---------------------------------------------------------------- this page as the desk

let here = null; // { host, key, pad }

export function deskHere(host) {
  const me = { host, key: null, pad: null };
  here = me;
  return {
    get key() {
      return me.key;
    },
    get pad() {
      return me.pad;
    },
    clear: () => dropHere(me),
    close() {
      dropHere(me);
      if (here === me) here = null;
    },
  };
}

function dropHere(me) {
  const pad = me.pad;
  me.pad = null;
  me.key = null;
  pad?.destroy();
}

/** The paper `key` in full screen in the host (the one already there stays). */
function showHere({ key, label, material }) {
  const me = here;
  if (me.key === key && me.pad) return;
  dropHere(me);
  const pad = paperPad({
    key,
    label,
    material,
    history: false,
    fullHost: me.host,
    // Escape leaves full screen: the paper is the page here, so it goes straight back
    onFull: (on) => !on && me.pad === pad && queueMicrotask(() => me.pad === pad && pad.setFull(true)),
  });
  me.key = key;
  me.pad = pad;
  pad.setFull(true);
}

export async function hasPaper(key) {
  if (here) return true;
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

export function paperPad({ key = null, label = 'Paper', prompt = null, material = null, wait = 0, onFull = null, history = true, fullHost = null } = {}) {
  injectStyles();
  const pad = createPad({ label, header: prompt, room: ROOM, prefsKey: PREFS_KEY, onFull, history, fullHost });
  let gone = false;
  let link = null;
  let saveTimer = 0;
  let record = null;
  let ready = Promise.resolve();
  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveRecord(key, keepOf(record?.doc) || record?.base ? record : null);
  };
  const onHide = () => saveTimer && save();

  if (key) {
    const url = docUrl(key);
    if (url) {
      // private mode: live through the tutor; the device record is the link's cache
      // ink arriving from another device (the tablet writing this paper on the desk) is study here (resume.js)
      pad.onChange(({ remote }) => remote && globalThis.learnStudy?.input());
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
  // the problem's picture: the document's, or rendered here once (and then the document's, for every device)
  if (material) {
    ready.then(async () => {
      if (pad.background || gone) return;
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (pad.background || gone) return;
      const bg = await materialPicture(material);
      if (bg && !pad.background && !gone) pad.setBackground(bg);
    });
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
      gone = true;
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
  // this page is the desk: the paper is the one shown there (it shows none of its own)
  const padNow = () => pad ?? (here?.key === key ? here.pad : null);
  function set(open, live = false) {
    if (open && !pad && !here) {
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
      return padNow();
    },
    clear() {
      const p = padNow();
      if (p) p.clear();
      else clearPaper(key);
    },
    destroy() {
      gone = true;
      pad?.destroy();
    },
  };
}
