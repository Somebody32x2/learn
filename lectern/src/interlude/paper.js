/**
 * Paper: pages to work on by hand, with a stylus (S Pen, Apple Pencil), a finger or a mouse. The workout card's
 * "Work on paper" (its pages go to the tutor as images with grading and help), scratch paper on a quick question,
 * and the sketch pad behind "Draw" wherever the tutor takes images (src/tutor/attach.js).
 *
 *   const pad = paperPad({ key, label, prompt })
 *       key: where the pages are kept on this device (IndexedDB 'lectern-paper'); null: not kept (a sketch)
 *       label: the paper's accessible name; prompt: HTML shown above the pages in full screen (the problem)
 *   pad.node              toolbar + pages + 'Add a page'
 *   pad.ready             resolves once the kept pages are loaded
 *   pad.hasInk            any stroke on any page
 *   pad.version           bumped on every change (the workout sends pages again only when it moved)
 *   pad.images({ max }) → Promise<{ blobs, dropped }>   the pages with ink as PNGs on white, cropped to the ink, tall
 *                         ones cut between lines of writing; at most `max` (core/ink.js imagePlan)
 *   pad.clear()           every page blank, not undoable (new numbers: a new problem)
 *   pad.onChange(fn) → unsubscribe
 *   pad.destroy()         saves what is pending
 *
 *   hasPaper(key) → Promise<boolean>   kept pages with ink exist
 *   clearPaper(key)                    forgets kept pages
 *   penDevice()                        a stylus has drawn on this device (paper opens by itself there)
 *
 *   const slot = paperSlot({ key, label, prompt, openLabel, auto })   a card's paper behind a toggle
 *   slot.toggle           'Work on paper' / 'Hide the paper' (quiet button)
 *   slot.box              holds the pad once opened; opened at once when `auto`, or when kept pages have ink
 *   slot.pad              the pad, null until first opened
 *   slot.clear()          blank pages (kept ones forgotten)
 *   slot.destroy()
 *
 * Input: a stylus always draws; its side button (or eraser end, or the right mouse button) erases while held. A
 * finger draws until a stylus has been seen on the device, then it scrolls (the hand button switches it); while
 * the stylus is near, touches are taken for the palm and ignored. Strokes are erased whole. Undo / redo
 * (Ctrl+Z, Ctrl+Shift+Z) cover strokes, erasing, clearing and pages. A page grows as the writing nears its bottom.
 * Full screen (the expand button) shows the problem above the pages; Escape, Back or Done leave it.
 *
 * Device-only prefs in localStorage `lectern.paper` (never synced): { pen, finger, color, size }.
 */
import { el, svg } from '../core/dom.js';
import { button, setLabel, revealIn } from './common.js';
import { PAGE_W, PAGE_H, GROW_H, MAX_H, SIZES, COLORS, addPoint, strokeBox, hitStroke, traceStroke, imagePlan, serialize, deserialize } from '../core/ink.js';

const PATHS = {
  pen: 'M4.5 19.5l1-4L16 5l3 3L8.5 18.5l-4 1zM13.5 7.5l3 3',
  eraser: 'M9 19.5h10.5M5.6 14.4l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18a3.5 3.5 0 0 1-2.5 1.1H8.6a2 2 0 0 1-1.4-.6l-1.6-1.6a1.8 1.8 0 0 1 0-2.5zM9.5 10.5l5 5',
  undo: 'M9 6.5L5 10.5l4 4M5 10.5h9.5a4.5 4.5 0 0 1 0 9H12',
  redo: 'M15 6.5l4 4-4 4M19 10.5H9.5a4.5 4.5 0 0 0 0 9H12',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7',
  expand: 'M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5l-6 6M4.5 19.5l6-6',
  collapse: 'M19.5 10H14V4.5M4.5 14H10v5.5M14 10l5.5-5.5M10 14l-5.5 5.5',
  hand: 'M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-1.5v-5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14a1.5 1.5 0 0 1 2.4-1.8L8 14.5',
  plus: 'M12 5v14M5 12h14',
  cross: 'M7 7l10 10M17 7L7 17',
};
const icon = (name) => svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: PATHS[name] }));

const PREFS_KEY = 'lectern.paper';
const PALM_MS = 700; // touches this soon after the stylus was near are the palm
const ERASER_R = 14; // units
const GROW_AT = 150; // a stroke ending this close to the bottom grows the page
const SAVE_MS = 600;
const MAX_PX = 8e6; // canvas pixels per page (tall pages draw at a lower density)
const SIZE_NAMES = ['Fine', 'Medium', 'Bold'];

// ---------------------------------------------------------------- prefs

function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}
function writePrefs(patch) {
  const next = { ...readPrefs(), ...patch };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
export const penDevice = () => readPrefs().pen === true;

// ---------------------------------------------------------------- storage (IndexedDB, this device only)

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
const loadPages = (key) => idb('readonly', (s) => s.get(key));
const savePages = (key, value) => idb('readwrite', (s) => (value ? s.put(value, key) : s.delete(key)));

export async function hasPaper(key) {
  const data = await loadPages(key);
  return deserialize(data).some((pg) => pg.strokes.length > 0);
}
export const clearPaper = (key) => savePages(key, null);

export function paperSlot({ key, label = 'Your paper', prompt = null, openLabel = 'Work on paper', auto = false }) {
  let pad = null;
  let gone = false;
  const box = el('div', { class: 'ix-paperbox', hidden: true });
  const toggle = button(openLabel, { variant: 'quiet', icon: 'pen', class: 'ix-worktoggle', 'aria-expanded': 'false', onclick: () => set(box.hidden, true) });
  function set(open, live = false) {
    if (open && !pad) {
      pad = paperPad({ key, label, prompt });
      box.append(pad.node);
    }
    box.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    setLabel(toggle, open ? 'Hide the paper' : openLabel);
    if (open && live) revealIn(box);
  }
  if (auto) set(true);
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

// ---------------------------------------------------------------- the pad

const blankPage = () => ({ h: PAGE_H, strokes: [] });
const isTouchDevice = () => typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;

export function paperPad({ key = null, label = 'Paper', prompt = null } = {}) {
  let prefs = readPrefs();
  let pages = [blankPage()];
  const undos = [];
  const redos = [];
  const listeners = new Set();
  let version = 0;
  let tool = 'pen';
  let loaded = !key;
  let destroyed = false;
  let full = false;
  let saveTimer = 0;
  let frameId = 0;
  let scale = 0; // css px per unit
  let penAt = -Infinity; // last time the stylus was near the paper
  /** the stroke or erasing in progress: { id, type, page, view, rect, stroke, erase, erased, at, predicted } */
  let active = null;
  /** page object → { node, canvas, g, ratio } */
  const views = new Map();
  const dirty = new Set(); // pages whose canvas needs a full redraw

  const fingerDraws = () => prefs.finger ?? !prefs.pen;

  // ---- toolbar ----
  const tb = (name, labelText, onclick, extra = {}) =>
    el('button', { type: 'button', class: ['ix-btn', 'ix-btn-icon', 'px-tool', extra.class], 'aria-label': labelText, title: labelText, onclick, ...extra.attrs }, icon(name));
  const penBtn = tb('pen', 'Pen', () => setTool('pen'), { attrs: { 'aria-pressed': 'true' } });
  const sizeBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-icon px-tool px-size', onclick: () => setSize(((prefs.size ?? 1) + 1) % SIZES.length) }, el('i', { class: 'px-size-dot' }));
  const swatches = COLORS.map((c, i) =>
    el('button', { type: 'button', class: 'px-swatch', style: { '--px-c': `var(${c.css})` }, 'aria-label': `${c.name} ink`, title: c.name, 'aria-pressed': 'false', onclick: () => setColor(i) }));
  const eraserBtn = tb('eraser', 'Eraser (or hold the pen\u2019s side button)', () => setTool(tool === 'eraser' ? 'pen' : 'eraser'), { attrs: { 'aria-pressed': 'false' } });
  const undoBtn = tb('undo', 'Undo (Ctrl+Z)', () => undo());
  const redoBtn = tb('redo', 'Redo (Ctrl+Shift+Z)', () => redo());
  const fingerBtn = isTouchDevice() ? tb('hand', 'Draw with a finger', () => setFinger(!fingerDraws()), { class: 'px-finger', attrs: { 'aria-pressed': 'false' } }) : null;
  const clearBtn = tb('trash', 'Clear the paper', () => clearAll());
  const fullBtn = tb('expand', 'Full screen', () => setFull(!full), { class: 'px-full' });
  const bar = el('div', { class: 'px-bar', role: 'toolbar', 'aria-label': `${label} tools` },
    el('div', { class: 'px-group' }, penBtn, sizeBtn, el('div', { class: 'px-swatches' }, swatches), eraserBtn),
    el('div', { class: 'px-group' }, undoBtn, redoBtn),
    el('div', { class: 'px-group px-end' }, fingerBtn, clearBtn, fullBtn));

  const doneBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-primary px-done', onclick: () => setFull(false) }, el('span', { text: 'Done' }));
  const head = el('div', { class: 'px-head', hidden: true },
    prompt ? el('div', { class: 'px-prompt ix-md', html: prompt }) : el('div', { class: 'px-prompt-empty' }),
    doneBtn);

  const live = el('canvas', { class: 'px-live', 'aria-hidden': 'true' });
  const liveG = live.getContext('2d', { desynchronized: true }) ?? live.getContext('2d');
  const sheets = el('div', { class: 'px-sheets' });
  const addBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet px-add', onclick: () => addPage() }, icon('plus'), el('span', { text: 'Add a page' }));
  const scroller = el('div', { class: 'px-scroll' }, sheets, addBtn);
  const node = el('section', { class: 'px', 'aria-label': label, tabindex: '-1' }, head, bar, scroller);
  const marker = document.createComment('paper');

  // ---- state painting ----
  function paintTools() {
    penBtn.setAttribute('aria-pressed', String(tool === 'pen'));
    eraserBtn.setAttribute('aria-pressed', String(tool === 'eraser'));
    const color = prefs.color ?? 0;
    swatches.forEach((s, i) => s.setAttribute('aria-pressed', String(tool === 'pen' && i === color)));
    const size = prefs.size ?? 1;
    sizeBtn.style.setProperty('--px-dot', `${4 + size * 3}px`);
    sizeBtn.setAttribute('aria-label', `Pen size: ${SIZE_NAMES[size]}`);
    sizeBtn.title = `Pen size: ${SIZE_NAMES[size]}`;
    undoBtn.disabled = !undos.length;
    redoBtn.disabled = !redos.length;
    clearBtn.disabled = !hasInk() && pages.length < 2;
    if (fingerBtn) {
      fingerBtn.setAttribute('aria-pressed', String(fingerDraws()));
      fingerBtn.title = fingerDraws() ? 'A finger draws (tap: a finger scrolls)' : 'A finger scrolls (tap: a finger draws)';
    }
    node.classList.toggle('is-erasing', tool === 'eraser');
    node.classList.toggle('finger-draws', fingerDraws());
  }
  const setTool = (t) => {
    tool = t;
    paintTools();
  };
  const setColor = (i) => {
    prefs = writePrefs({ color: i });
    setTool('pen');
  };
  const setSize = (i) => {
    prefs = writePrefs({ size: i });
    setTool('pen');
  };
  const setFinger = (on) => {
    prefs = writePrefs({ finger: on });
    paintTools();
  };
  /** The stylus is near: touches on the pages neither scroll nor draw until it has been gone PALM_MS. */
  let nearTimer = 0;
  function notePen() {
    const now = performance.now();
    if (now - penAt > 100 || !nearTimer) {
      node.classList.add('pen-near');
      clearTimeout(nearTimer);
      nearTimer = setTimeout(() => {
        nearTimer = 0;
        node.classList.remove('pen-near');
      }, PALM_MS);
    }
    penAt = now;
    if (!prefs.pen) {
      // the first stylus on this device: from now on a finger scrolls (unless chosen otherwise)
      prefs = writePrefs({ pen: true });
      paintTools();
    }
  }

  // ---- pages ----
  function hasInk() {
    return pages.some((pg) => pg.strokes.length > 0);
  }

  function renderPages() {
    const keep = new Set(pages);
    for (const [pg, v] of views) {
      if (!keep.has(pg)) {
        v.node.remove();
        views.delete(pg);
      }
    }
    pages.forEach((pg, i) => {
      let v = views.get(pg);
      if (!v) {
        const canvas = el('canvas', { class: 'px-ink', 'aria-hidden': 'true' });
        const remove = el('button', { type: 'button', class: 'ix-btn ix-btn-icon px-remove', 'aria-label': 'Remove this page', title: 'Remove this page' }, icon('cross'));
        const tag = el('span', { class: 'px-tag' });
        const pageNode = el('div', { class: 'px-page' }, canvas, tag, remove);
        v = { node: pageNode, canvas, g: canvas.getContext('2d'), ratio: 1, tag, remove, page: pg };
        remove.addEventListener('click', () => removePage(v.page));
        pageNode.addEventListener('pointerdown', (e) => onDown(e, v));
        views.set(pg, v);
        dirty.add(pg);
      }
      v.tag.textContent = pages.length > 1 ? `${i + 1} / ${pages.length}` : '';
      v.remove.hidden = pages.length < 2;
      sheets.append(v.node); // in order
    });
    layout();
    paintTools();
  }

  function sizePage(pg) {
    const v = views.get(pg);
    if (!v || !scale) return;
    const cssW = PAGE_W * scale;
    const cssH = pg.h * scale;
    v.node.style.height = `${cssH}px`;
    const dpr = window.devicePixelRatio || 1;
    const ratio = Math.min(dpr, Math.sqrt(MAX_PX / Math.max(1, cssW * cssH)));
    const w = Math.max(1, Math.round(cssW * ratio));
    const h = Math.max(1, Math.round(cssH * ratio));
    if (v.canvas.width !== w || v.canvas.height !== h) {
      v.canvas.width = w;
      v.canvas.height = h;
      v.ratio = ratio;
      dirty.add(pg);
    }
  }

  function layout() {
    const width = sheets.clientWidth;
    if (!width) return;
    const next = width / PAGE_W;
    const changed = Math.abs(next - scale) > 1e-4;
    scale = next;
    node.style.setProperty('--px-unit', `${scale}px`);
    for (const pg of pages) {
      if (changed) dirty.add(pg);
      sizePage(pg);
    }
    flushDirty();
  }

  let colorCache = null;
  function colorOf(c) {
    if (!colorCache) {
      const cs = getComputedStyle(node);
      colorCache = COLORS.map((col) => cs.getPropertyValue(col.css).trim() || col.print);
    }
    return colorCache[c] ?? colorCache[0];
  }

  function drawPage(pg) {
    const v = views.get(pg);
    if (!v || !scale) return;
    const { g, canvas, ratio } = v;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    const s = scale * ratio;
    for (const stroke of pg.strokes) traceStroke(g, stroke, { scale: s, color: colorOf(stroke.c) });
  }

  function flushDirty() {
    for (const pg of dirty) drawPage(pg);
    dirty.clear();
  }

  // ---- input ----
  const pressureOf = (e) => (e.pointerType === 'pen' ? Math.max(0.05, e.pressure || 0.5) : 0.5);
  const isEraseButton = (e) => e.button === 2 || e.button === 5 || (e.buttons & 2) !== 0 || (e.buttons & 32) !== 0;

  function onDown(e, v) {
    if (!loaded || destroyed) return;
    if (e.target.closest('button')) return;
    const type = e.pointerType;
    if (active) {
      // a second finger while a finger draws: it was a gesture, not writing
      if (type === 'touch' && active.type === 'touch') cancelActive();
      return;
    }
    if (type === 'pen') notePen();
    if (type === 'touch' && (!fingerDraws() || performance.now() - penAt < PALM_MS)) return;
    if (type === 'mouse' && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    // keys (undo, Escape) go to the paper; a text box loses focus, so the keyboard steps aside
    node.focus({ preventScroll: true });
    try {
      v.node.setPointerCapture(e.pointerId);
    } catch {}
    const erase = tool === 'eraser' || isEraseButton(e);
    const rect = v.node.getBoundingClientRect();
    active = { id: e.pointerId, type, page: v.page, view: v, rect, erase, erased: [], stroke: null, predicted: [], at: null, pressure: pressureOf(e) };
    if (!erase) active.stroke = { c: prefs.color ?? 0, w: SIZES[prefs.size ?? 1], p: [] };
    if (live.parentNode !== v.node) v.node.append(live);
    sizeLive(v);
    take(e);
    schedule();
  }

  function sizeLive(v) {
    if (live.width !== v.canvas.width || live.height !== v.canvas.height) {
      live.width = v.canvas.width;
      live.height = v.canvas.height;
    }
  }

  function take(e) {
    const a = active;
    const list = (typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents()) || [];
    for (const ev of list.length ? list : [e]) {
      const x = (ev.clientX - a.rect.left) / scale;
      const y = (ev.clientY - a.rect.top) / scale;
      a.at = [x, y];
      if (a.erase) eraseAt(x, y);
      else {
        // a light low-pass on pressure: the line swells and thins smoothly
        a.pressure += (pressureOf(ev) - a.pressure) * 0.6;
        addPoint(a.stroke, x, y, a.pressure);
      }
    }
    const predicted = (typeof e.getPredictedEvents === 'function' && e.getPredictedEvents()) || [];
    a.predicted = predicted.slice(0, 3).map((ev) => [(ev.clientX - a.rect.left) / scale, (ev.clientY - a.rect.top) / scale]);
  }

  function eraseAt(x, y) {
    const a = active;
    const strokes = a.page.strokes;
    const r = ERASER_R / Math.max(0.5, scale);
    for (let i = strokes.length - 1; i >= 0; i--) {
      if (hitStroke(strokes[i], x, y, Math.min(r, 28))) {
        a.erased.push([i, strokes[i]]);
        strokes.splice(i, 1);
        dirty.add(a.page);
      }
    }
  }

  function onMove(e) {
    if (e.pointerType === 'pen') notePen();
    if (!active || e.pointerId !== active.id) return;
    take(e);
    schedule();
  }

  function onUp(e) {
    if (!active || e.pointerId !== active.id) return;
    if (e.type === 'pointerup') take(e);
    commit();
  }

  function cancelActive() {
    const a = active;
    if (!a) return;
    active = null;
    // put back anything erased by the abandoned gesture
    for (const [i, s] of a.erased.reverse()) a.page.strokes.splice(i, 0, s);
    if (a.erased.length) dirty.add(a.page);
    clearLive();
    schedule();
  }

  function commit() {
    const a = active;
    active = null;
    if (!a) return;
    if (a.erase) {
      if (a.erased.length) record({ t: 'erase', page: a.page, items: a.erased });
    } else if (a.stroke.p.length) {
      a.page.strokes.push(a.stroke);
      drawStrokeOn(a.page, a.stroke);
      record({ t: 'add', page: a.page, stroke: a.stroke });
      if (strokeBox(a.stroke)[3] > a.page.h - GROW_AT && a.page.h < MAX_H) {
        a.page.h = Math.min(MAX_H, a.page.h + GROW_H);
        sizePage(a.page);
      }
    }
    if (a.type === 'pen') notePen();
    clearLive();
    schedule();
  }

  function drawStrokeOn(pg, stroke) {
    const v = views.get(pg);
    if (!v || dirty.has(pg)) return;
    v.g.setTransform(1, 0, 0, 1, 0, 0);
    traceStroke(v.g, stroke, { scale: scale * v.ratio, color: colorOf(stroke.c) });
  }

  function clearLive() {
    liveG.setTransform(1, 0, 0, 1, 0, 0);
    liveG.clearRect(0, 0, live.width, live.height);
  }

  function schedule() {
    if (!frameId) frameId = requestAnimationFrame(frame);
  }

  function frame() {
    frameId = 0;
    flushDirty();
    const a = active;
    if (!a) return;
    clearLive();
    const s = scale * a.view.ratio;
    if (a.erase) {
      if (!a.at) return;
      liveG.strokeStyle = colorOf(0);
      liveG.globalAlpha = 0.45;
      liveG.lineWidth = 1.5;
      liveG.beginPath();
      liveG.arc(a.at[0] * s, a.at[1] * s, Math.min(ERASER_R / Math.max(0.5, scale), 28) * s, 0, Math.PI * 2);
      liveG.stroke();
      liveG.globalAlpha = 1;
      return;
    }
    const color = colorOf(a.stroke.c);
    traceStroke(liveG, a.stroke, { scale: s, color });
    const p = a.stroke.p;
    if (a.predicted.length && p.length) {
      const tail = { w: a.stroke.w, p: [p[p.length - 3], p[p.length - 2], p[p.length - 1]] };
      for (const [x, y] of a.predicted) tail.p.push(x, y, p[p.length - 1]);
      traceStroke(liveG, tail, { scale: s, color });
    }
  }

  // ---- history ----
  function record(op) {
    undos.push(op);
    if (undos.length > 200) undos.shift();
    redos.length = 0;
    changed();
  }

  function apply(op, back) {
    switch (op.t) {
      case 'add':
        if (back) op.page.strokes.splice(op.page.strokes.lastIndexOf(op.stroke), 1);
        else op.page.strokes.push(op.stroke);
        dirty.add(op.page);
        break;
      case 'erase':
        if (back) for (const [i, s] of [...op.items].reverse()) op.page.strokes.splice(i, 0, s);
        else for (const [i] of op.items) op.page.strokes.splice(i, 1);
        dirty.add(op.page);
        break;
      case 'clear':
        pages = back ? op.before : op.after;
        pages.forEach((pg) => dirty.add(pg));
        renderPages();
        break;
      case 'addPage':
        if (back) pages.splice(op.index, 1);
        else pages.splice(op.index, 0, op.page);
        renderPages();
        break;
      case 'removePage':
        if (back) pages.splice(op.index, 0, op.page);
        else pages.splice(op.index, 1);
        renderPages();
        break;
    }
  }

  function undo() {
    if (active) return;
    const op = undos.pop();
    if (!op) return;
    apply(op, true);
    redos.push(op);
    changed();
  }

  function redo() {
    if (active) return;
    const op = redos.pop();
    if (!op) return;
    apply(op, false);
    undos.push(op);
    changed();
  }

  function clearAll() {
    if (active || (!hasInk() && pages.length < 2)) return;
    const op = { t: 'clear', before: pages, after: [blankPage()] };
    apply(op, false);
    record(op);
  }

  function addPage() {
    const op = { t: 'addPage', index: pages.length, page: blankPage() };
    apply(op, false);
    record(op);
    requestAnimationFrame(() => views.get(op.page)?.node.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  function removePage(pg) {
    const index = pages.indexOf(pg);
    if (index < 0 || pages.length < 2 || active) return;
    const op = { t: 'removePage', index, page: pg };
    apply(op, false);
    record(op);
  }

  // ---- saving ----
  function changed() {
    version++;
    paintTools();
    schedule();
    if (key) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, SAVE_MS);
    }
    for (const fn of listeners) fn();
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    if (!key || !loaded) return;
    savePages(key, hasInk() ? { v: 1, at: Date.now(), pages: serialize(pages) } : null);
  }
  const onHide = () => {
    if (saveTimer) save();
  };

  // ---- full screen ----
  const onPop = () => {
    if (full) setFull(false, { fromHistory: true });
  };
  let overflowBefore = '';
  function setFull(on, { fromHistory = false } = {}) {
    if (on === full) return;
    full = on;
    if (on) {
      node.replaceWith(marker);
      document.body.append(node);
      overflowBefore = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      // Back (a phone's, a browser's) leaves full screen instead of the lecture
      history.pushState({ lecternPaper: true }, '');
      addEventListener('popstate', onPop);
    } else {
      removeEventListener('popstate', onPop);
      if (!fromHistory && history.state?.lecternPaper) history.back();
      document.documentElement.style.overflow = overflowBefore;
      if (marker.parentNode) marker.replaceWith(node);
      else node.remove();
    }
    node.classList.toggle('is-full', on);
    head.hidden = !on;
    fullBtn.replaceChildren(icon(on ? 'collapse' : 'expand'));
    fullBtn.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    fullBtn.title = on ? 'Leave full screen' : 'Full screen';
    requestAnimationFrame(() => {
      layout();
      (on ? doneBtn : fullBtn).focus({ preventScroll: true });
    });
  }

  // ---- events ----
  // the stylus never scrolls the page, nor does a finger that draws or a palm beside the stylus
  const onTouchStart = (e) => {
    const stylus = [...e.changedTouches].some((t) => t.touchType === 'stylus') || active?.type === 'pen';
    if (!e.target.closest?.('.px-page') || e.target.closest('button')) return;
    if (stylus || fingerDraws() || performance.now() - penAt < PALM_MS) e.preventDefault();
  };
  const onHover = (e) => {
    if (e.pointerType === 'pen') notePen();
  };
  const onKey = (e) => {
    const wasFull = full;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && (e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      redo();
    } else if (e.key === 'Escape' && full) {
      e.preventDefault();
      setFull(false);
    }
    // full screen covers the lecture: its shortcuts (arrows, space) stay out
    if (wasFull) e.stopPropagation();
  };
  const onScheme = () => {
    colorCache = null;
    pages.forEach((pg) => dirty.add(pg));
    schedule();
  };
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  sheets.addEventListener('touchstart', onTouchStart, { passive: false });
  sheets.addEventListener('pointermove', onMove);
  sheets.addEventListener('pointerover', onHover);
  sheets.addEventListener('pointerup', onUp);
  sheets.addEventListener('pointercancel', onUp);
  sheets.addEventListener('lostpointercapture', onUp);
  sheets.addEventListener('contextmenu', (e) => e.preventDefault());
  node.addEventListener('keydown', onKey);
  scheme.addEventListener('change', onScheme);
  addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);
  const watcher = new ResizeObserver(() => layout());
  watcher.observe(sheets);

  renderPages();
  const ready = (key ? loadPages(key) : Promise.resolve(null)).then((data) => {
    if (destroyed) return;
    const kept = deserialize(data);
    if (kept.length && undos.length === 0) {
      pages = kept;
      renderPages();
    }
    loaded = true;
    node.classList.remove('is-loading');
    paintTools();
  });
  if (!loaded) node.classList.add('is-loading');

  return {
    node,
    ready,
    get hasInk() {
      return hasInk();
    },
    get version() {
      return version;
    },
    async images({ max = 6 } = {}) {
      const plan = imagePlan(pages, { maxImages: max });
      const blobs = [];
      for (const tile of plan.tiles) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(tile.w * plan.scale));
        canvas.height = Math.max(1, Math.ceil(tile.h * plan.scale));
        const g = canvas.getContext('2d');
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, canvas.width, canvas.height);
        for (const stroke of pages[tile.page].strokes) {
          const b = strokeBox(stroke);
          if (b[3] < tile.y || b[1] > tile.y + tile.h) continue;
          traceStroke(g, stroke, { scale: plan.scale, x: tile.x, y: tile.y, color: COLORS[stroke.c]?.print ?? COLORS[0].print });
        }
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) blobs.push(blob);
      }
      return { blobs, dropped: plan.dropped };
    },
    clear() {
      if (active) cancelActive();
      pages = [blankPage()];
      undos.length = 0;
      redos.length = 0;
      renderPages();
      changed();
    },
    onChange(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    destroy() {
      if (destroyed) return;
      if (full) setFull(false);
      if (saveTimer) save();
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(nearTimer);
      watcher.disconnect();
      scheme.removeEventListener('change', onScheme);
      removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      listeners.clear();
    },
  };
}
