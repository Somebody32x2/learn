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
 * In a card the toolbar is short: pen, eraser, undo, redo, full screen. Full screen (Escape, Back or Done leave it)
 * shows the problem above the pages and every tool:
 *   - pen (5 colors, 3 sizes), highlighter (under the ink), eraser (whole strokes), lasso: circle strokes to select
 *     them, then drag to move, the corner handle to resize, or delete / duplicate / recolor from the bar above them
 *     (Delete or Backspace delete, Escape lets go);
 *   - zoom 50–400 %: pinch, Ctrl + wheel, the − / + buttons, the percentage (back to 100 %), + / − / 0 keys;
 *     a finger pans and flings; two fingers tapped together undo, three redo;
 *   - squared, lined or plain paper; whether a finger draws; clear everything.
 * Anywhere: a stylus always draws; its side button (or eraser end, or the right mouse button) erases while held.
 * A finger draws until a stylus has been seen on the device, then it scrolls (the hand button switches it); while
 * the stylus is near, touches are the palm and are ignored. Pause at the end of a stroke and it snaps to a straight
 * line, which follows the pen until it lifts. Undo / redo (Ctrl+Z, Ctrl+Shift+Z) cover every change. A page grows
 * as the writing nears its bottom. Keys in full screen: P pen, H highlighter, E eraser, L lasso.
 *
 * Device-only prefs in localStorage `lectern.paper` (never synced): { pen, finger, color, size, hlColor, hlSize,
 * sheet }.
 */
import { el, svg, haptic } from '../core/dom.js';
import { button, setLabel, revealIn } from './common.js';
import {
  PAGE_W, PAGE_H, GROW_H, MAX_H, SIZES, HL_SIZES, COLORS, addPoint, strokeBox, hitStroke, traceStroke, imagePlan,
  serialize, deserialize, unionBox, inLasso, moved, byLayer,
} from '../core/ink.js';

const PATHS = {
  pen: 'M4.5 19.5l1-4L16 5l3 3L8.5 18.5l-4 1zM13.5 7.5l3 3',
  highlighter: 'M14.5 4.5l5 5-7.5 7.5H7v-5zM7 17l-2.5 2.5h6M10 7.5l6.5 6.5',
  eraser: 'M9 19.5h10.5M5.6 14.4l8.8-8.8a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18a3.5 3.5 0 0 1-2.5 1.1H8.6a2 2 0 0 1-1.4-.6l-1.6-1.6a1.8 1.8 0 0 1 0-2.5zM9.5 10.5l5 5',
  lasso: 'M12 4.5c4.4 0 8 2.3 8 5.2s-3.6 5.1-8 5.1c-1.7 0-3.3-.3-4.6-.9M5.3 12.6C4.5 11.8 4 10.8 4 9.7c0-2.9 3.6-5.2 8-5.2M7.4 13.9c-1.3.4-2 1.4-1.6 2.6.4 1.3 2 1.7 2.3 3',
  undo: 'M9 6.5L5 10.5l4 4M5 10.5h9.5a4.5 4.5 0 0 1 0 9H12',
  redo: 'M15 6.5l4 4-4 4M19 10.5H9.5a4.5 4.5 0 0 0 0 9H12',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12.5h8L17 7',
  copy: 'M9 9h10.5v10.5H9zM5 15V4.5h10.5',
  expand: 'M14 4.5h5.5V10M10 19.5H4.5V14M19.5 4.5l-6 6M4.5 19.5l6-6',
  hand: 'M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-1.5v-5a1.5 1.5 0 0 1 3 0V12m0-4.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14a1.5 1.5 0 0 1 2.4-1.8L8 14.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  cross: 'M7 7l10 10M17 7L7 17',
  grid: 'M4.5 4.5h15v15h-15zM4.5 9.5h15M4.5 14.5h15M9.5 4.5v15M14.5 4.5v15',
  lines: 'M4.5 4.5h15v15h-15zM4.5 9.5h15M4.5 14.5h15',
  plain: 'M4.5 4.5h15v15h-15z',
};
const icon = (name) => svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: PATHS[name] }));

const PREFS_KEY = 'lectern.paper';
const PALM_MS = 700; // touches this soon after the stylus was near are the palm
const ERASER_PX = 12; // the eraser's radius on screen
const GROW_AT = 150; // a stroke ending this close to the bottom grows the page
const SAVE_MS = 600;
const MAX_PX = 8e6; // canvas pixels per page (huge pages and zooms draw at a lower density)
const HOLD_MS = 550; // a pen held still this long at the end of a stroke straightens it
const HOLD_PX = 5;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 4;
const FULL_W = 1100; // the widest a page gets in full screen at 100 %
const SEL_PAD = 10; // units around a selection
const SIZE_NAMES = ['Fine', 'Medium', 'Bold'];
const SHEETS = { grid: 'Squared paper', lines: 'Lined paper', plain: 'Plain paper' };
const SHEET_ORDER = ['grid', 'lines', 'plain'];
const HL_DEFAULT = 4; // yellow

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
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const snapshot = (s) => ({ p: s.p.slice(), w: s.w, c: s.c });

export function paperPad({ key = null, label = 'Paper', prompt = null } = {}) {
  let prefs = readPrefs();
  let pages = [blankPage()];
  const undos = [];
  const redos = [];
  const listeners = new Set();
  let version = 0;
  let tool = 'pen'; // pen | hl | eraser | lasso
  let loaded = !key;
  let destroyed = false;
  let full = false;
  let zoom = 1; // full screen only
  let fullZoom = 1; // kept between visits to full screen
  let scale = 0; // css px per unit
  let penAt = -Infinity; // last time the stylus was near the paper
  /**
   * The stroke, erasing, lasso, move or resize in progress:
   * { kind: 'ink'|'erase'|'lasso'|'move'|'scale', id, type, page, view, rect, at, … }
   */
  let active = null;
  /** The selection: { page, strokes, box } (units) */
  let sel = null;
  /** Full screen: fingers on the paper (id → { x, y }) and the pan or pinch they make */
  const fingers = new Map();
  let gesture = null;
  let flingId = 0;
  /** page object → { node, canvas, g, ratio, tag, remove, page } */
  const views = new Map();
  const viewOfNode = new WeakMap();
  const dirty = new Set(); // pages whose canvas needs a full redraw

  const fingerDraws = () => prefs.finger ?? !prefs.pen;
  const palm = () => performance.now() - penAt < PALM_MS;
  const colorIndex = () => (tool === 'hl' ? prefs.hlColor ?? HL_DEFAULT : prefs.color ?? 0);
  const sizeIndex = () => (tool === 'hl' ? prefs.hlSize ?? 1 : prefs.size ?? 1);

  // ---- toolbar ----
  const tb = (name, labelText, onclick, { cls, attrs } = {}) =>
    el('button', { type: 'button', class: ['ix-btn', 'ix-btn-icon', 'px-tool', cls], 'aria-label': labelText, title: labelText, onclick, ...attrs }, icon(name));
  const pressed = { attrs: { 'aria-pressed': 'false' } };
  const penBtn = tb('pen', 'Pen (P)', () => setTool('pen'), pressed);
  const hlBtn = tb('highlighter', 'Highlighter (H)', () => setTool('hl'), { cls: 'px-fullonly', ...pressed });
  const eraserBtn = tb('eraser', 'Eraser (E, or hold the pen\u2019s side button)', () => setTool(tool === 'eraser' ? 'pen' : 'eraser'), pressed);
  const lassoBtn = tb('lasso', 'Lasso: select to move, resize or delete (L)', () => setTool(tool === 'lasso' ? 'pen' : 'lasso'), { cls: 'px-fullonly', ...pressed });
  const swatches = COLORS.map((c, i) =>
    el('button', { type: 'button', class: 'px-swatch', style: { '--px-c': `var(${c.css})` }, 'aria-label': `${c.name}`, title: c.name, 'aria-pressed': 'false', onclick: () => setColor(i) }));
  const sizeBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-icon px-tool px-size', onclick: () => setSize((sizeIndex() + 1) % SIZES.length) }, el('i', { class: 'px-size-dot' }));
  const undoBtn = tb('undo', 'Undo (Ctrl+Z; two fingers tapped)', () => undo());
  const redoBtn = tb('redo', 'Redo (Ctrl+Shift+Z; three fingers tapped)', () => redo());
  const zoomOutBtn = tb('minus', 'Zoom out (\u2212)', () => zoomBy(1 / 1.25));
  const zoomLabel = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet px-zoom', title: 'Back to 100 % (0)', onclick: () => zoomTo(1) }, el('span', { text: '100%' }));
  const zoomInBtn = tb('plus', 'Zoom in (+)', () => zoomBy(1.25));
  const sheetBtn = tb('grid', 'Squared paper', () => setSheet(SHEET_ORDER[(SHEET_ORDER.indexOf(prefs.sheet ?? 'grid') + 1) % SHEET_ORDER.length]));
  const fingerBtn = isTouchDevice() ? tb('hand', 'Draw with a finger', () => setFinger(!fingerDraws()), pressed) : null;
  const clearBtn = tb('trash', 'Clear the paper', () => clearAll());
  const fullBtn = tb('expand', 'Full screen: zoom, lasso, highlighter', () => setFull(true), { cls: 'px-inlineonly' });
  const bar = el('div', { class: 'px-bar', role: 'toolbar', 'aria-label': `${label} tools` },
    el('div', { class: 'px-group' }, penBtn, hlBtn, eraserBtn, lassoBtn),
    el('div', { class: 'px-group px-fullonly' }, el('div', { class: 'px-swatches' }, swatches), sizeBtn),
    el('div', { class: 'px-group' }, undoBtn, redoBtn),
    el('div', { class: 'px-group px-fullonly px-zoomgroup' }, zoomOutBtn, zoomLabel, zoomInBtn),
    el('div', { class: 'px-group px-end' }, el('span', { class: 'px-fullonly px-group' }, sheetBtn, fingerBtn, clearBtn), fullBtn));

  const doneBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-primary px-done', onclick: () => setFull(false) }, el('span', { text: 'Done' }));
  const head = el('div', { class: 'px-head', hidden: true },
    prompt ? el('div', { class: 'px-prompt ix-md', html: prompt }) : el('div', { class: 'px-prompt-empty' }),
    doneBtn);

  // the selection: a dashed box over its page with a bar of actions and a resize handle
  const selBar = el('div', { class: 'px-selbar', role: 'toolbar', 'aria-label': 'Selection' },
    tb('trash', 'Delete (Delete)', () => deleteSelection()),
    tb('copy', 'Duplicate', () => duplicateSelection()),
    el('span', { class: 'px-selcolors' }, COLORS.map((c, i) => el('button', { type: 'button', class: 'px-swatch', style: { '--px-c': `var(${c.css})` }, 'aria-label': `Make it ${c.name.toLowerCase()}`, title: c.name, onclick: () => recolorSelection(i) }))));
  const selHandle = el('div', { class: 'px-sel-handle', 'aria-hidden': 'true' });
  const selBox = el('div', { class: 'px-sel', hidden: true }, selBar, selHandle);

  const live = el('canvas', { class: 'px-live', 'aria-hidden': 'true' });
  const liveG = live.getContext('2d', { desynchronized: true }) ?? live.getContext('2d');
  const sheets = el('div', { class: 'px-sheets' });
  const addBtn = el('button', { type: 'button', class: 'ix-btn ix-btn-quiet px-add', onclick: () => addPage() }, icon('plus'), el('span', { text: 'Add a page' }));
  const scroller = el('div', { class: 'px-scroll' }, sheets, addBtn);
  const node = el('section', { class: 'px', 'aria-label': label, tabindex: '-1' }, head, bar, scroller);
  const marker = document.createComment('paper');

  // ---- state painting ----
  function paintTools() {
    for (const [btn, t] of [[penBtn, 'pen'], [hlBtn, 'hl'], [eraserBtn, 'eraser'], [lassoBtn, 'lasso']]) btn.setAttribute('aria-pressed', String(tool === t));
    const inking = tool === 'pen' || tool === 'hl';
    swatches.forEach((s, i) => s.setAttribute('aria-pressed', String(inking && i === colorIndex())));
    const size = sizeIndex();
    sizeBtn.style.setProperty('--px-dot', `${4 + size * 3}px`);
    sizeBtn.setAttribute('aria-label', `${tool === 'hl' ? 'Highlighter' : 'Pen'} size: ${SIZE_NAMES[size]}`);
    sizeBtn.title = sizeBtn.getAttribute('aria-label');
    sizeBtn.disabled = !inking;
    undoBtn.disabled = !undos.length;
    redoBtn.disabled = !redos.length;
    clearBtn.disabled = !hasInk() && pages.length < 2;
    if (fingerBtn) {
      fingerBtn.setAttribute('aria-pressed', String(fingerDraws()));
      fingerBtn.title = fingerDraws() ? 'A finger draws (tap: a finger scrolls)' : 'A finger scrolls (tap: a finger draws)';
    }
    const sheet = prefs.sheet ?? 'grid';
    sheetBtn.replaceChildren(icon(sheet));
    sheetBtn.title = `${SHEETS[sheet]} (tap to change)`;
    sheetBtn.setAttribute('aria-label', sheetBtn.title);
    node.dataset.sheet = sheet;
    node.dataset.tool = tool;
    node.classList.toggle('finger-draws', fingerDraws());
    zoomLabel.querySelector('span').textContent = `${Math.round(zoom * 100)}%`;
    zoomOutBtn.disabled = zoom <= ZOOM_MIN + 1e-3;
    zoomInBtn.disabled = zoom >= ZOOM_MAX - 1e-3;
  }
  function setTool(t) {
    if (!full && (t === 'hl' || t === 'lasso')) t = 'pen';
    if (t !== 'lasso') clearSelection();
    tool = t;
    paintTools();
  }
  function setColor(i) {
    prefs = writePrefs(tool === 'hl' ? { hlColor: i } : { color: i });
    if (tool !== 'hl') tool = 'pen';
    clearSelection();
    paintTools();
  }
  function setSize(i) {
    prefs = writePrefs(tool === 'hl' ? { hlSize: i } : { size: i });
    paintTools();
  }
  const setFinger = (on) => {
    prefs = writePrefs({ finger: on });
    paintTools();
  };
  const setSheet = (s) => {
    prefs = writePrefs({ sheet: s });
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
        viewOfNode.set(pageNode, v);
        views.set(pg, v);
        dirty.add(pg);
      }
      v.tag.textContent = pages.length > 1 ? `${i + 1} / ${pages.length}` : '';
      v.remove.hidden = pages.length < 2;
      sheets.append(v.node); // in order
    });
    if (sel && !keep.has(sel.page)) clearSelection();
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

  /** In full screen the pages are FULL_W (or the screen) wide at 100 %, times the zoom. */
  function applyWidth() {
    if (!full) {
      sheets.style.width = '';
      return;
    }
    const cs = getComputedStyle(scroller);
    const inner = scroller.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    sheets.style.width = `${Math.max(200, Math.min(FULL_W, inner)) * zoom}px`;
  }

  function layout() {
    applyWidth();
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
    placeSelection();
  }

  let colorCache = null;
  function colorOf(c) {
    if (!colorCache) {
      const cs = getComputedStyle(node);
      colorCache = COLORS.map((col) => cs.getPropertyValue(col.css).trim() || col.print);
    }
    return colorCache[c] ?? colorCache[0];
  }

  /** Redraws a page; strokes in `skip` (a selection being moved) are left to the live layer. */
  function drawPage(pg) {
    const v = views.get(pg);
    if (!v || !scale) return;
    const { g, canvas, ratio } = v;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    const s = scale * ratio;
    const skip = active && (active.kind === 'move' || active.kind === 'scale') && active.page === pg ? new Set(sel.strokes) : null;
    for (const stroke of byLayer(pg.strokes)) if (!skip?.has(stroke)) traceStroke(g, stroke, { scale: s, color: colorOf(stroke.c) });
  }

  function flushDirty() {
    for (const pg of dirty) drawPage(pg);
    dirty.clear();
  }

  // ---- selection ----
  function placeSelection() {
    if (!sel || !scale) {
      selBox.hidden = true;
      return;
    }
    const v = views.get(sel.page);
    if (!v) return;
    if (selBox.parentNode !== v.node) v.node.append(selBox);
    let [x0, y0, x1, y1] = sel.box;
    if (active?.kind === 'move') {
      x0 += active.dx;
      x1 += active.dx;
      y0 += active.dy;
      y1 += active.dy;
    } else if (active?.kind === 'scale') {
      x1 = x0 + (x1 - x0) * active.s;
      y1 = y0 + (y1 - y0) * active.s;
    }
    Object.assign(selBox.style, {
      left: `${(x0 - SEL_PAD) * scale}px`,
      top: `${(y0 - SEL_PAD) * scale}px`,
      width: `${(x1 - x0 + 2 * SEL_PAD) * scale}px`,
      height: `${(y1 - y0 + 2 * SEL_PAD) * scale}px`,
    });
    // the bar goes under the box when there is no room above it
    selBox.classList.toggle('bar-below', (y0 - SEL_PAD) * scale < 52);
    selBox.hidden = false;
  }

  function select(page, strokes) {
    sel = strokes.length ? { page, strokes, box: unionBox(strokes) } : null;
    placeSelection();
  }

  function clearSelection() {
    if (!sel) return;
    sel = null;
    selBox.hidden = true;
  }

  function inSelection(pg, x, y) {
    if (!sel || sel.page !== pg) return false;
    const [x0, y0, x1, y1] = sel.box;
    return x >= x0 - SEL_PAD && x <= x1 + SEL_PAD && y >= y0 - SEL_PAD && y <= y1 + SEL_PAD;
  }

  function deleteSelection() {
    if (!sel) return;
    const strokes = sel.page.strokes;
    const items = sel.strokes.map((s) => strokes.indexOf(s)).filter((i) => i >= 0).sort((a, b) => b - a).map((i) => [i, strokes[i]]);
    const op = { t: 'erase', page: sel.page, items };
    clearSelection();
    apply(op, false);
    record(op);
  }

  function duplicateSelection() {
    if (!sel) return;
    const page = sel.page;
    const [, , x1, y1] = sel.box;
    const dx = x1 + 24 < PAGE_W ? 24 : -24;
    const dy = y1 + 24 < page.h ? 24 : -24;
    const copies = sel.strokes.map((s) => ({ c: s.c, w: s.w, ...(s.k === 1 ? { k: 1 } : {}), p: moved(s, { dx, dy }).p }));
    const op = { t: 'add', page, strokes: copies };
    apply(op, false);
    record(op);
    select(page, copies);
  }

  function recolorSelection(c) {
    if (!sel) return;
    const items = sel.strokes.filter((s) => s.c !== c).map((s) => ({ stroke: s, before: snapshot(s), after: { ...snapshot(s), c } }));
    if (!items.length) return;
    const op = { t: 'edit', page: sel.page, items };
    apply(op, false);
    record(op);
  }

  // ---- zoom (full screen) ----
  /** Zooms so the point `local` (px inside the sheets at the current zoom) shows at `at` (px in the scroller). */
  function setZoom(z, local, at) {
    z = clamp(z, ZOOM_MIN, ZOOM_MAX);
    if (!full || Math.abs(z - zoom) < 1e-3) return;
    const r = z / zoom;
    zoom = z;
    fullZoom = z;
    layout();
    scroller.scrollLeft = sheets.offsetLeft + local.x * r - at.x;
    scroller.scrollTop = sheets.offsetTop + local.y * r - at.y;
    paintTools();
  }
  function zoomAround(z, at) {
    setZoom(z, { x: scroller.scrollLeft + at.x - sheets.offsetLeft, y: scroller.scrollTop + at.y - sheets.offsetTop }, at);
  }
  const viewCenter = () => ({ x: scroller.clientWidth / 2, y: scroller.clientHeight / 2 });
  const zoomBy = (f) => zoomAround(zoom * f, viewCenter());
  const zoomTo = (z) => zoomAround(z, viewCenter());

  // ---- full-screen finger gestures: pan with a fling, pinch to zoom, tap two / three fingers to undo / redo ----
  const local = (e) => {
    const r = scroller.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function stopFling() {
    cancelAnimationFrame(flingId);
    flingId = 0;
  }
  function startPan(e) {
    gesture = { kind: 'pan', id: e.pointerId, last: local(e), t: performance.now(), vx: 0, vy: 0 };
  }
  function movePan(e) {
    const p = local(e);
    const now = performance.now();
    const dt = Math.max(1, now - gesture.t);
    const dx = p.x - gesture.last.x;
    const dy = p.y - gesture.last.y;
    scroller.scrollLeft -= dx;
    scroller.scrollTop -= dy;
    gesture.vx = gesture.vx * 0.7 + (dx / dt) * 0.3;
    gesture.vy = gesture.vy * 0.7 + (dy / dt) * 0.3;
    gesture.last = p;
    gesture.t = now;
  }
  function endPan() {
    let { vx, vy } = gesture;
    if (performance.now() - gesture.t > 80 || Math.hypot(vx, vy) < 0.08) return;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(32, now - last);
      last = now;
      scroller.scrollLeft -= vx * dt;
      scroller.scrollTop -= vy * dt;
      const decay = Math.pow(0.996, dt);
      vx *= decay;
      vy *= decay;
      flingId = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
    };
    flingId = requestAnimationFrame(step);
  }
  function startPinch() {
    const [a, b] = [...fingers.values()];
    const c0 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    gesture = {
      kind: 'pinch',
      ids: [...fingers.keys()].slice(0, 2),
      c0,
      d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      z0: zoom,
      k: 1,
      c: c0,
      local: { x: scroller.scrollLeft + c0.x - sheets.offsetLeft, y: scroller.scrollTop + c0.y - sheets.offsetTop },
      off: { x: sheets.offsetLeft - scroller.scrollLeft, y: sheets.offsetTop - scroller.scrollTop },
      t0: performance.now(),
      moved: 0,
      most: fingers.size,
    };
    sheets.style.transformOrigin = '0 0';
  }
  function movePinch() {
    const g = gesture;
    g.most = Math.max(g.most, fingers.size);
    const a = fingers.get(g.ids[0]);
    const b = fingers.get(g.ids[1]);
    if (!a || !b) return;
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const d = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    g.k = clamp(g.z0 * (d / g.d0), ZOOM_MIN, ZOOM_MAX) / g.z0;
    g.c = c;
    g.moved = Math.max(g.moved, Math.hypot(c.x - g.c0.x, c.y - g.c0.y), Math.abs(d - g.d0));
    // the content under the first center follows the fingers: a transform until the pinch ends
    const tx = c.x - g.off.x - g.local.x * g.k;
    const ty = c.y - g.off.y - g.local.y * g.k;
    sheets.style.transform = `translate(${tx}px, ${ty}px) scale(${g.k})`;
  }
  function endPinch() {
    const g = gesture;
    sheets.style.transform = '';
    const tap = performance.now() - g.t0 < 300 && g.moved < 14;
    if (tap) {
      haptic(8);
      if (g.most >= 3) redo();
      else undo();
      return;
    }
    if (Math.abs(g.k - 1) < 0.02) {
      // a two-finger pan
      scroller.scrollLeft -= g.c.x - g.c0.x;
      scroller.scrollTop -= g.c.y - g.c0.y;
      return;
    }
    setZoom(g.z0 * g.k, g.local, g.c);
  }

  // ---- input ----
  const pressureOf = (e) => (e.pointerType === 'pen' ? Math.max(0.05, e.pressure || 0.5) : 0.5);
  const isEraseButton = (e) => e.button === 2 || e.button === 5 || (e.buttons & 2) !== 0 || (e.buttons & 32) !== 0;
  const unitsAt = (ev, rect) => [(ev.clientX - rect.left) / scale, (ev.clientY - rect.top) / scale];

  function onDown(e) {
    if (!loaded || destroyed || e.target.closest('button, .px-selbar')) return;
    stopFling();
    const type = e.pointerType;
    const pageNode = e.target.closest('.px-page');
    const v = pageNode ? viewOfNode.get(pageNode) : null;
    if (type === 'pen') notePen();
    if (type === 'touch') {
      fingers.set(e.pointerId, local(e));
      if (full) {
        e.preventDefault();
        try {
          scroller.setPointerCapture(e.pointerId);
        } catch {}
        if (palm() || active?.type === 'pen') {
          fingers.get(e.pointerId).palm = true;
          return;
        }
        const real = [...fingers.values()].filter((f) => !f.palm).length;
        if (real >= 2) {
          if (active?.type === 'touch') cancelActive();
          if (gesture?.kind !== 'pinch') startPinch();
          else gesture.most = Math.max(gesture.most, real);
          return;
        }
        if (gesture) return;
        if (!fingerDraws() || !v) {
          startPan(e);
          return;
        }
      } else {
        if (active) {
          // a second finger while a finger draws: it was a gesture, not writing
          if (active.type === 'touch') cancelActive();
          return;
        }
        if (!fingerDraws() || palm() || !v) return;
      }
    }
    if (active || !v) return;
    if (type === 'mouse' && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    // keys (undo, Escape) go to the paper; a text box loses focus, so the keyboard steps aside
    node.focus({ preventScroll: true });
    try {
      scroller.setPointerCapture(e.pointerId);
    } catch {}
    const rect = v.node.getBoundingClientRect();
    const [x, y] = unitsAt(e, rect);
    const erase = tool === 'eraser' || isEraseButton(e);
    const base = { id: e.pointerId, type, page: v.page, view: v, rect, at: [x, y], start: [x, y] };
    if (!erase && sel) {
      if (e.target.closest('.px-sel-handle') && sel.page === v.page) {
        active = { ...base, kind: 'scale', s: 1 };
        dirty.add(v.page);
        prepLive(v);
        schedule();
        return;
      }
      if (inSelection(v.page, x, y)) {
        active = { ...base, kind: 'move', dx: 0, dy: 0 };
        dirty.add(v.page);
        prepLive(v);
        schedule();
        return;
      }
      // outside it: let go, and the tool starts at once (a new lasso, ink)
      clearSelection();
    }
    if (!erase && tool === 'lasso') {
      active = { ...base, kind: 'lasso', poly: [[x, y]] };
    } else if (erase) {
      active = { ...base, kind: 'erase', erased: [] };
      eraseAt(x, y);
    } else {
      const hl = tool === 'hl';
      const stroke = { c: colorIndex(), w: hl ? HL_SIZES[sizeIndex()] : SIZES[sizeIndex()], p: [], ...(hl ? { k: 1 } : {}) };
      active = { ...base, kind: 'ink', stroke, predicted: [], pressure: pressureOf(e), line: false, holdAt: [e.clientX, e.clientY], holdTimer: 0 };
      addPoint(stroke, x, y, active.pressure);
      armHold();
    }
    prepLive(v);
    schedule();
  }

  function prepLive(v) {
    if (live.parentNode !== v.node) v.node.append(live);
    if (live.width !== v.canvas.width || live.height !== v.canvas.height) {
      live.width = v.canvas.width;
      live.height = v.canvas.height;
    }
  }

  /** Straight-line snap: the pen held still for HOLD_MS at the end of a stroke. */
  function armHold() {
    const a = active;
    clearTimeout(a.holdTimer);
    a.holdTimer = setTimeout(() => {
      if (active !== a || a.line || a.kind !== 'ink') return;
      const p = a.stroke.p;
      const [x0, y0] = [p[0], p[1]];
      const [x1, y1] = a.at;
      if (Math.hypot(x1 - x0, y1 - y0) < 24) return; // a dot or a tiny mark: leave it
      let sum = 0;
      for (let i = 2; i < p.length; i += 3) sum += p[i];
      const pr = Math.round((sum / (p.length / 3)) * 100) / 100;
      a.stroke.p = [x0, y0, pr, x1, y1, pr];
      a.stroke.box = null;
      a.line = true;
      a.predicted = [];
      haptic(10);
      schedule();
    }, HOLD_MS);
  }

  function take(e) {
    const a = active;
    const list = (typeof e.getCoalescedEvents === 'function' && e.getCoalescedEvents()) || [];
    for (const ev of list.length ? list : [e]) {
      const [x, y] = unitsAt(ev, a.rect);
      a.at = [x, y];
      if (a.kind === 'erase') eraseAt(x, y);
      else if (a.kind === 'lasso') {
        const last = a.poly[a.poly.length - 1];
        if (Math.hypot(x - last[0], y - last[1]) * scale > 3) a.poly.push([x, y]);
      } else if (a.kind === 'ink') {
        if (a.line) {
          const p = a.stroke.p;
          p[3] = Math.round(x * 10) / 10;
          p[4] = Math.round(y * 10) / 10;
          a.stroke.box = null;
        } else {
          // a light low-pass on pressure: the line swells and thins smoothly
          a.pressure += (pressureOf(ev) - a.pressure) * 0.6;
          addPoint(a.stroke, x, y, a.pressure);
        }
      }
    }
    if (a.kind === 'ink' && !a.line) {
      if (Math.hypot(e.clientX - a.holdAt[0], e.clientY - a.holdAt[1]) > HOLD_PX) {
        a.holdAt = [e.clientX, e.clientY];
        armHold();
      }
      const predicted = (typeof e.getPredictedEvents === 'function' && e.getPredictedEvents()) || [];
      a.predicted = predicted.slice(0, 3).map((ev) => unitsAt(ev, a.rect));
    } else if (a.kind === 'move') {
      const [x0, y0, x1, y1] = sel.box;
      a.dx = clamp(a.at[0] - a.start[0], -x0, PAGE_W - x1);
      a.dy = clamp(a.at[1] - a.start[1], -y0, MAX_H - y1);
      placeSelection();
    } else if (a.kind === 'scale') {
      const [x0, y0, x1, y1] = sel.box;
      const w = Math.max(1, x1 - x0);
      const h = Math.max(1, y1 - y0);
      const s = Math.max((a.at[0] - x0) / w, (a.at[1] - y0) / h);
      a.s = clamp(s, 0.2, Math.min((PAGE_W - x0) / w, (MAX_H - y0) / h, 5));
      placeSelection();
    }
  }

  function eraseAt(x, y) {
    const a = active;
    const strokes = a.page.strokes;
    const r = ERASER_PX / scale;
    for (let i = strokes.length - 1; i >= 0; i--) {
      if (hitStroke(strokes[i], x, y, r)) {
        a.erased.push([i, strokes[i]]);
        strokes.splice(i, 1);
        dirty.add(a.page);
      }
    }
  }

  function onMove(e) {
    if (e.pointerType === 'pen') notePen();
    const f = fingers.get(e.pointerId);
    if (f) {
      const p = local(e);
      f.x = p.x;
      f.y = p.y;
    }
    if (gesture && f && !f.palm) {
      if (gesture.kind === 'pinch') movePinch();
      else if (gesture.kind === 'pan' && gesture.id === e.pointerId) movePan(e);
      return;
    }
    if (!active || e.pointerId !== active.id) return;
    take(e);
    schedule();
  }

  function onUp(e) {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (gesture && f) {
      if (gesture.kind === 'pinch' && gesture.ids.includes(e.pointerId)) {
        endPinch();
        gesture = { kind: 'done' };
      } else if (gesture.kind === 'pan' && gesture.id === e.pointerId) {
        endPan();
        gesture = null;
      }
      if (![...fingers.values()].some((x) => !x.palm)) gesture = null;
      return;
    }
    if (!active || e.pointerId !== active.id) return;
    if (e.type === 'pointerup') take(e);
    commit();
  }

  function cancelActive() {
    const a = active;
    if (!a) return;
    active = null;
    clearTimeout(a.holdTimer);
    // put back anything erased by the abandoned gesture
    if (a.kind === 'erase') for (const [i, s] of a.erased.reverse()) a.page.strokes.splice(i, 0, s);
    dirty.add(a.page);
    placeSelection();
    clearLive();
    schedule();
  }

  function growFor(page, bottom) {
    if (bottom > page.h - GROW_AT && page.h < MAX_H) {
      page.h = Math.min(MAX_H, Math.max(page.h + GROW_H, Math.ceil((bottom + GROW_AT) / 40) * 40));
      sizePage(page);
    }
  }

  function commit() {
    const a = active;
    active = null;
    if (!a) return;
    clearTimeout(a.holdTimer);
    if (a.kind === 'erase') {
      if (a.erased.length) record({ t: 'erase', page: a.page, items: a.erased });
    } else if (a.kind === 'ink') {
      if (a.stroke.p.length) {
        a.page.strokes.push(a.stroke);
        if (a.stroke.k === 1) dirty.add(a.page); // under the ink: redraw the page
        else drawStrokeOn(a.page, a.stroke);
        record({ t: 'add', page: a.page, strokes: [a.stroke] });
        growFor(a.page, strokeBox(a.stroke)[3]);
      }
    } else if (a.kind === 'lasso') {
      select(a.page, inLasso(a.page.strokes, a.poly));
    } else if (a.kind === 'move' || a.kind === 'scale') {
      const t = a.kind === 'move' ? { dx: a.dx, dy: a.dy } : { s: a.s, ox: sel.box[0], oy: sel.box[1] };
      dirty.add(a.page);
      if (a.kind === 'move' ? a.dx || a.dy : Math.abs(a.s - 1) > 1e-3) {
        const items = sel.strokes.map((s) => ({ stroke: s, before: snapshot(s), after: { ...snapshot(s), ...moved(s, t) } }));
        const op = { t: 'edit', page: a.page, items };
        apply(op, false);
        record(op);
        sel.box = unionBox(sel.strokes);
        growFor(a.page, sel.box[3]);
      }
      placeSelection();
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

  let frameId = 0;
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
    const accent = getComputedStyle(node).getPropertyValue('--accent').trim() || '#1f6c9f';
    if (a.kind === 'erase') {
      liveG.strokeStyle = colorOf(0);
      liveG.globalAlpha = 0.45;
      liveG.lineWidth = 1.5;
      liveG.beginPath();
      liveG.arc(a.at[0] * s, a.at[1] * s, ERASER_PX * a.view.ratio, 0, Math.PI * 2);
      liveG.stroke();
      liveG.globalAlpha = 1;
    } else if (a.kind === 'lasso') {
      liveG.strokeStyle = accent;
      liveG.lineWidth = 1.5 * a.view.ratio;
      liveG.setLineDash([6 * a.view.ratio, 5 * a.view.ratio]);
      liveG.fillStyle = accent;
      liveG.beginPath();
      a.poly.forEach(([x, y], i) => (i ? liveG.lineTo(x * s, y * s) : liveG.moveTo(x * s, y * s)));
      liveG.closePath();
      liveG.globalAlpha = 0.06;
      liveG.fill();
      liveG.globalAlpha = 1;
      liveG.stroke();
      liveG.setLineDash([]);
    } else if (a.kind === 'move' || a.kind === 'scale') {
      const t = a.kind === 'move' ? { dx: a.dx, dy: a.dy } : { s: a.s, ox: sel.box[0], oy: sel.box[1] };
      for (const stroke of byLayer(sel.strokes)) traceStroke(liveG, { ...stroke, ...moved(stroke, t) }, { scale: s, color: colorOf(stroke.c) });
    } else {
      const color = colorOf(a.stroke.c);
      traceStroke(liveG, a.stroke, { scale: s, color });
      const p = a.stroke.p;
      if (a.predicted.length && p.length && !a.line) {
        const tail = { w: a.stroke.w, k: a.stroke.k, p: [p[p.length - 3], p[p.length - 2], p[p.length - 1]] };
        for (const [x, y] of a.predicted) tail.p.push(x, y, p[p.length - 1]);
        traceStroke(liveG, tail, { scale: s, color });
      }
    }
  }

  // ---- history ----
  function record(op) {
    undos.push(op);
    if (undos.length > 300) undos.shift();
    redos.length = 0;
    changed();
  }

  function apply(op, back) {
    switch (op.t) {
      case 'add':
        if (back) for (const s of op.strokes) op.page.strokes.splice(op.page.strokes.lastIndexOf(s), 1);
        else op.page.strokes.push(...op.strokes);
        dirty.add(op.page);
        break;
      case 'erase':
        if (back) for (const [i, s] of [...op.items].reverse()) op.page.strokes.splice(i, 0, s);
        else for (const [i] of op.items) op.page.strokes.splice(i, 1);
        dirty.add(op.page);
        break;
      case 'edit':
        for (const it of op.items) {
          Object.assign(it.stroke, back ? it.before : it.after);
          it.stroke.p = (back ? it.before : it.after).p.slice();
          it.stroke.box = null;
        }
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
    clearSelection();
    apply(op, true);
    redos.push(op);
    changed();
  }

  function redo() {
    if (active) return;
    const op = redos.pop();
    if (!op) return;
    clearSelection();
    apply(op, false);
    undos.push(op);
    changed();
  }

  function clearAll() {
    if (active || (!hasInk() && pages.length < 2)) return;
    clearSelection();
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
  let saveTimer = 0;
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
    if (active) cancelActive();
    stopFling();
    gesture = null;
    fingers.clear();
    full = on;
    if (on) {
      node.replaceWith(marker);
      document.body.append(node);
      overflowBefore = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      // Back (a phone's, a browser's) leaves full screen instead of the lecture
      history.pushState({ lecternPaper: true }, '');
      addEventListener('popstate', onPop);
      zoom = fullZoom;
    } else {
      removeEventListener('popstate', onPop);
      if (!fromHistory && history.state?.lecternPaper) history.back();
      document.documentElement.style.overflow = overflowBefore;
      if (marker.parentNode) marker.replaceWith(node);
      else node.remove();
      zoom = 1;
      if (tool === 'hl' || tool === 'lasso') tool = 'pen';
      clearSelection();
    }
    node.classList.toggle('is-full', on);
    head.hidden = !on;
    layout();
    paintTools();
    requestAnimationFrame(() => {
      layout();
      (on ? doneBtn : fullBtn).focus({ preventScroll: true });
    });
  }

  // ---- events ----
  // inline, the stylus never scrolls the page, nor does a finger that draws or a palm beside the stylus; in full
  // screen the paper handles every touch itself (pan, pinch)
  const onTouchStart = (e) => {
    if (e.target.closest?.('button')) return;
    if (full) {
      e.preventDefault();
      return;
    }
    if (!e.target.closest?.('.px-page')) return;
    const stylus = [...e.changedTouches].some((t) => t.touchType === 'stylus') || active?.type === 'pen';
    if (stylus || fingerDraws() || palm()) e.preventDefault();
  };
  const onWheel = (e) => {
    if (!full || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    stopFling();
    zoomAround(zoom * Math.exp(-e.deltaY * 0.0025), local(e));
  };
  const onHover = (e) => {
    if (e.pointerType === 'pen') notePen();
  };
  const TOOL_KEYS = { p: 'pen', h: 'hl', e: 'eraser', l: 'lasso' };
  const onKey = (e) => {
    const wasFull = full;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key;
    let used = true;
    if (mod && (k === 'z' || k === 'Z')) {
      if (e.shiftKey) redo();
      else undo();
    } else if (mod && (k === 'y' || k === 'Y')) redo();
    else if ((k === 'Delete' || k === 'Backspace') && sel) deleteSelection();
    else if (k === 'Escape' && sel) clearSelection();
    else if (k === 'Escape' && full) setFull(false);
    else if (full && !mod && !e.altKey && TOOL_KEYS[k.toLowerCase()]) setTool(TOOL_KEYS[k.toLowerCase()]);
    else if (full && !mod && (k === '+' || k === '=')) zoomBy(1.25);
    else if (full && !mod && (k === '-' || k === '_')) zoomBy(1 / 1.25);
    else if (full && !mod && k === '0') zoomTo(1);
    else used = false;
    if (used) e.preventDefault();
    // full screen covers the lecture: its shortcuts (arrows, space) stay out
    if (wasFull || used) e.stopPropagation();
  };
  const onScheme = () => {
    colorCache = null;
    pages.forEach((pg) => dirty.add(pg));
    schedule();
  };
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  scroller.addEventListener('touchstart', onTouchStart, { passive: false });
  scroller.addEventListener('wheel', onWheel, { passive: false });
  scroller.addEventListener('pointerdown', onDown);
  scroller.addEventListener('pointermove', onMove);
  scroller.addEventListener('pointerover', onHover);
  scroller.addEventListener('pointerup', onUp);
  scroller.addEventListener('pointercancel', onUp);
  scroller.addEventListener('contextmenu', (e) => e.target.closest('.px-page') && e.preventDefault());
  node.addEventListener('keydown', onKey);
  scheme.addEventListener('change', onScheme);
  addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', onHide);
  const watcher = new ResizeObserver(() => layout());
  watcher.observe(scroller);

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
        for (const stroke of byLayer(pages[tile.page].strokes)) {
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
      clearSelection();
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
      stopFling();
      clearTimeout(nearTimer);
      if (active) clearTimeout(active.holdTimer);
      watcher.disconnect();
      scheme.removeEventListener('change', onScheme);
      removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      listeners.clear();
    },
  };
}
