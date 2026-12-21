/**
 * Saving classes for offline use, from a class's details sheet and from the Downloads sheet (every class, with
 * Download all / Update all / Remove all). Saving downloads the hub (with `fonts/` and `vendor/` where a hub vendors
 * them), the shared `lectern/` and `lab/`, the class's own folder (narration included) and any other folders its
 * subjects.js entry names in `offline` (e.g. `offline: ['systems-lectures/']`, folders only that class uses) into
 * the OFFLINE cache, which sw.js answers from when the network can't. Saves run one class at a time, in the order
 * asked for: the shared folders are fetched once, and Download all doesn't open dozens of requests at once. The
 * download itself is hub/offline-sync.js, which the service worker also runs to bring saved classes up to date by
 * itself (only what changed) a little after a page has loaded online, or when the device comes back online, unless
 * this device has turned that off in the Downloads sheet (localStorage `learn.offline.auto` = '0', read by resume.js,
 * which then doesn't ask the worker). Update here does the same on demand; a saved class says how much it would
 * download, or that it is up to date, from the server's lists compared with the saved ones.
 *
 * What is saved is recorded per device in localStorage (`learn.offline.v1`), for the rows to read synchronously;
 * the cache's saved file lists are the truth, and the record is brought in line with them once the page has loaded
 * (when the browser is idle, so the hub's first paint doesn't wait on Cache Storage) and after the worker has synced.
 * Nothing here asks the server on load: the lists (sizes, updates) are fetched only when a sheet shows them, and
 * not at all while the device is offline.
 *
 *   mountOffline(el, s, { compact }) → { destroy() }   Save / Update / Remove controls for class `s`;
 *                                                       compact: the short form, one row of the Downloads sheet
 *   mountAll(el, subjects) → { destroy() }             the Downloads sheet's summary and its all-classes controls
 *   subscribe(fn) → unsubscribe           fn(slug) after a class is saved, updated, removed, or its save moves on
 *   savedOf(slug) → { at, bytes } | null   at: when it was last brought up to date
 */
import './offline-sync.js';
import { esc } from './classes.js';
import { subjects } from '../subjects.js';

const { OFFLINE, sync, pending, saved, drop, clear } = self.LearnOffline;
const FONTS = 'learn-fonts'; // also in sw.js
const KEY = 'learn.offline.v1'; // { [slug]: { at, bytes } }
const AUTO = 'learn.offline.auto'; // '0': saved classes update only when asked (also in resume.js)
const ROOT = new URL('./', document.baseURI).href; // the hub's folder
const dirOf = (slug) => `${ROOT}${slug}/`;
/** A class's folders: its own, then the extra ones its entry names in `offline` (optional: a site may not serve them). */
const extrasOf = (slug) => (subjects.find((s) => s.slug === slug)?.offline ?? []).map((d) => ROOT + d);
const dirsOf = (slug) => [dirOf(slug), ...extrasOf(slug)];
// Folders every class needs; a site without one of them (404) just has nothing there to save.
const SHARED = ['', 'hub/', 'icons/', 'fonts/', 'vendor/', 'lectern/', 'lab/'].map((d) => ROOT + d);
// Cache Storage exists only in secure contexts (https, localhost).
export const supported = typeof caches !== 'undefined' && 'serviceWorker' in navigator;

/* ---------- what is saved ---------- */

const jobs = new Map(); // slug -> { done, total, error, queued, controller }
const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify(slug) {
  for (const fn of listeners) fn(slug);
}

function records() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}
function writeRecords(all) {
  try {
    if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all));
    else localStorage.removeItem(KEY);
  } catch {
    // Quota: the files are saved all the same; the sheet just won't say so.
  }
}
export const savedOf = (slug) => records()[slug] ?? null;

/**
 * A saved class's record from what is saved (`saved(ROOT)`): its size (with its extra and the shared folders) and
 * when it was last checked.
 */
function recordOf(slug, info) {
  const own = info.get(dirOf(slug));
  if (!own) return null;
  const bytes = [...extrasOf(slug), ...SHARED].reduce((sum, dir) => sum + (info.get(dir)?.bytes ?? 0), own.bytes);
  return { at: own.checked, bytes };
}

/**
 * Brings the records in line with the cache: a class the browser evicted (or saved before its file lists were
 * kept) goes, an updated one gets its new size and date.
 */
async function reconcile() {
  const all = records();
  if (!Object.keys(all).length) return;
  const info = await saved(ROOT);
  let changed = false;
  for (const slug of Object.keys(all)) {
    if (jobs.has(slug)) continue;
    const rec = recordOf(slug, info);
    if (rec?.at === all[slug].at && rec?.bytes === all[slug].bytes) continue;
    if (rec) all[slug] = rec;
    else delete all[slug];
    changed = true;
  }
  if (!changed) return;
  writeRecords(all);
  notify(null);
}
if (supported) {
  // the rows read the records synchronously meanwhile; reconcile only corrects them, so it can wait for first paint
  if (self.requestIdleCallback) requestIdleCallback(reconcile, { timeout: 3000 });
  else setTimeout(reconcile, 500);
  // the worker brought the saved classes up to date (sw.js): the server may have changed since this page asked
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'learn-offline-synced') return;
    listed.clear();
    updates.clear();
    reconcile();
    notify(null);
  });
}

/* ---------- saving ---------- */

/** The Google Fonts the saved pages use (stylesheets and font files), into the worker's fonts cache. */
async function storeFonts(slug, signal) {
  const cache = await caches.open(OFFLINE);
  const dirs = dirsOf(slug);
  const pages = (await cache.keys())
    .map((r) => r.url)
    .filter((u) => (u === ROOT || dirs.some((d) => u.startsWith(d))) && (u.endsWith('/') || u.endsWith('.html')));
  const sheets = new Set();
  for (const url of pages) {
    const html = await (await cache.match(url))?.text();
    for (const [, href] of html?.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/g) ?? []) sheets.add(href.replaceAll('&amp;', '&'));
  }
  const fonts = await caches.open(FONTS);
  for (const href of sheets) {
    const res = await fetch(href, { signal });
    if (!res.ok) continue;
    const css = await res.clone().text();
    await fonts.put(href, res);
    const files = [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]);
    await Promise.all(
      files.map(async (u) => {
        if (await fonts.match(u)) return;
        const font = await fetch(u, { signal });
        if (font.ok) await fonts.put(u, font);
      }),
    );
  }
}

async function run(slug, job) {
  const { signal } = job.controller;
  const first = !savedOf(slug);
  const { fetched } = await sync([...SHARED, ...dirsOf(slug)], {
    optional: [...SHARED, ...extrasOf(slug)],
    signal,
    onTotal: async (total) => {
      job.total = total;
      notify(slug);
      if (first) {
        const { quota = 0, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
        if (quota && quota - usage < total) throw new Error(`it needs ${size(total)} and this device has ${size(quota - usage)} free`);
      }
      // ask the browser not to evict what is saved (it may decide by itself, or ask the user)
      navigator.storage?.persist?.().catch(() => {});
    },
    onProgress: (bytes) => {
      job.done += bytes;
      notify(slug);
    },
  });
  // without the fonts the pages fall back to system ones, so a failure here doesn't fail the save; an update that
  // downloaded nothing has no new page that could name another font
  if (first || fetched) await storeFonts(slug, signal).catch(() => {});
  writeRecords({ ...records(), [slug]: recordOf(slug, await saved(ROOT)) });
  // the shared folders are part of every class: each one's update is asked for again
  updates.clear();
}

let queue = Promise.resolve(); // the saves asked for, one after another

function save(slug) {
  if (jobs.has(slug) && !jobs.get(slug).error) return;
  const job = { done: 0, total: -1, error: null, queued: true, controller: new AbortController() };
  const mine = () => jobs.get(slug) === job; // a cancelled save may have been asked for again since
  jobs.set(slug, job);
  notify(slug);
  queue = queue.then(async () => {
    if (job.controller.signal.aborted) return;
    job.queued = false;
    notify(slug);
    try {
      await run(slug, job);
      if (mine()) jobs.delete(slug);
    } catch (err) {
      if (job.controller.signal.aborted) {
        if (mine()) jobs.delete(slug);
      } else {
        // fetch rejects with a TypeError ("Failed to fetch", "Load failed") when there is no network
        job.error = err instanceof TypeError ? 'the server can’t be reached' : err?.message || String(err);
      }
    }
    notify(slug);
  });
}

function cancel(slug) {
  jobs.get(slug)?.controller.abort();
  jobs.delete(slug);
  notify(slug);
  // a first save stopped halfway leaves nothing behind; an update keeps the copy it was refreshing
  if (!savedOf(slug)) remove(slug);
}

async function remove(slug) {
  jobs.get(slug)?.controller.abort();
  jobs.delete(slug);
  const all = records();
  delete all[slug];
  writeRecords(all);
  // an extra folder another saved class also names stays
  const kept = new Set(Object.keys(all).flatMap(dirsOf));
  await drop(dirsOf(slug).filter((d) => !kept.has(d)));
  // the hub, lectern/ and lab/ stay while another class is saved, or is being saved (its list comes at the end)
  const rest = [...(await saved(ROOT)).keys()].filter((d) => !SHARED.includes(d));
  if (!rest.length && ![...jobs.values()].some((j) => !j.error)) await clear();
  notify(slug);
}

/* ---------- what the server has: sizes before saving, updates after ---------- */

// A folder's offline-files.txt (`<bytes> <version> <path>` lines) as the server has it, fetched once per page (and
// again after the worker has synced); null offline or where the site doesn't serve the folder. While the device says
// it is offline nothing is asked (nor remembered, so the sheet asks once it is back online).
const listed = new Map();
function listOf(dir) {
  if (!listed.has(dir)) {
    if (navigator.onLine === false) return Promise.resolve(null);
    listed.set(
      dir,
      fetch(`${dir}offline-files.txt`, { cache: 'no-cache', headers: { 'Learn-Save': '1' } })
        .then((res) => (res.ok ? res.text() : null))
        .catch(() => null),
    );
  }
  return listed.get(dir);
}
const listBytes = async (dir) => {
  const text = await listOf(dir);
  return text && text.split('\n').reduce((sum, line) => sum + (parseInt(line, 10) || 0), 0);
};
/** What saving these classes downloads now: their folders, and the shared ones while nothing is saved; null offline. */
async function bytesToSave(slugs) {
  const dirs = new Set(slugs.flatMap(dirsOf));
  if (!Object.keys(records()).length) for (const d of SHARED) dirs.add(d);
  const sizes = await Promise.all([...dirs].map(listBytes));
  return sizes.every((b) => b === null) ? null : sizes.reduce((sum, b) => sum + (b ?? 0), 0);
}

// slug -> Promise of what Update would change for a saved class: { files, bytes } (files to download or delete,
// bytes to download) over its folders and the shared ones; null when the server can't be asked (offline).
const updates = new Map();
const OFFLINE_UPDATE = Promise.resolve(null); // one promise, so a row asks again only once the answer may differ
function updateOf(slug) {
  if (!updates.has(slug)) {
    if (navigator.onLine === false) return OFFLINE_UPDATE;
    updates.set(slug, (async () => {
      const dirs = [...SHARED, ...dirsOf(slug)];
      const lists = await Promise.all(dirs.map(listOf));
      if (lists[SHARED.length] === null) return null; // not even the class's own list
      const counts = await Promise.all(dirs.map((dir, i) => lists[i] && pending(dir, lists[i])));
      return counts.reduce((sum, c) => (c ? { files: sum.files + c.files, bytes: sum.bytes + c.bytes } : sum), { files: 0, bytes: 0 });
    })().catch(() => null));
  }
  return updates.get(slug);
}

/** Whether the worker brings saved classes up to date by itself on this device (on unless turned off). */
function autoUpdates() {
  try {
    return localStorage.getItem(AUTO) !== '0';
  } catch {
    return true;
  }
}
function setAutoUpdates(on) {
  try {
    if (on) localStorage.removeItem(AUTO);
    else localStorage.setItem(AUTO, '0');
  } catch {
    // Quota or storage off: the worker keeps doing what it did.
  }
  // turned on: catch up now if a check is due (sw.js decides)
  if (on) navigator.serviceWorker.controller?.postMessage('learn:online');
}

/* ---------- the sheet's controls ---------- */

function size(bytes) {
  const mb = bytes / 1e6;
  return mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
}
const day = (at) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const action = (act, label) => `<li><button type="button" data-act="${act}">${label}</button></li>`;
/** "12 files, 3.4 MB": what an update changes (only removals: no size). */
const changeText = ({ files, bytes }) => `${files} file${files === 1 ? '' : 's'}${bytes ? `, ${size(bytes)}` : ''}`;

function stateOf(slug) {
  const job = jobs.get(slug);
  if (job) return job.error ? 'error' : job.queued ? 'queued' : 'saving';
  return savedOf(slug) ? 'saved' : 'idle';
}

function progressText(job, compact) {
  const lead = compact ? 'Saving' : 'Saving for offline use';
  if (job.total > 0) return `${lead}: ${size(job.done)} of ${size(job.total)}`;
  return job.total === 0 ? `${lead}: nothing has changed` : `${lead}: checking what to download…`;
}
const fraction = (job) => (job.total > 0 ? job.done / job.total : 0);

/**
 * update: what Update would change ({ files, bytes }), null when that can't be known (offline: Update stays), undefined
 * while it is being asked (no Update yet, so it doesn't flash before 'Up to date').
 */
function markup(s, state, { compact = false, bytes = null, update } = {}) {
  const job = jobs.get(s.slug), rec = savedOf(s.slug);
  const name = esc(s.short ?? s.title);
  switch (state) {
    case 'saving':
      return `<p class="sheet-facts" data-text>${progressText(job, compact)}</p>
        <progress class="sheet-progress" max="1" value="${fraction(job)}" aria-label="Saving ${name} for offline use"></progress>
        <ul class="sheet-links">${action('cancel', 'Cancel')}</ul>`;
    case 'queued':
      return `<p class="sheet-facts" role="status">${compact ? 'Waiting to save' : 'Waiting to save: another class is saving first'}</p>
        <ul class="sheet-links">${action('cancel', 'Cancel')}</ul>`;
    case 'error':
      return `<p class="sheet-facts" role="status">Couldn’t finish saving ${name}: ${esc(job.error)}.</p>
        <ul class="sheet-links">${action('save', 'Try again')}${rec ? '' : action('remove', 'Discard')}</ul>`;
    case 'saved': {
      const current = update?.files === 0;
      const facts = compact
        ? `Saved ${day(rec.at)} · ${size(rec.bytes)}${current ? ' · up to date' : ''}`
        : `Saved on this device for offline use · ${size(rec.bytes)} · ${current ? 'up to date' : `updated ${day(rec.at)}`}`;
      const updateAction = update === null ? action('save', 'Update') : update?.files ? action('save', `Update (${changeText(update)})`) : '';
      return `<p class="sheet-facts" role="status">${facts}</p>
        <ul class="sheet-links">${updateAction}${action('remove', 'Remove')}</ul>`;
    }
    default:
      return compact
        ? `<p class="sheet-facts">Not saved${bytes ? ` · ${size(bytes)}` : ''}</p><ul class="sheet-links">${action('save', 'Save')}</ul>`
        : `<ul class="sheet-links">${action('save', 'Save for offline use')}</ul>`;
  }
}

export function mountOffline(el, s, { compact = false } = {}) {
  if (!supported) {
    el.hidden = true;
    return { destroy() {} };
  }
  let state = null, bytes = null, gone = false, asked = null, update, html = '';
  const render = () => {
    const now = stateOf(s.slug);
    // a saved class says what Update would download, asked again whenever the answer may have changed
    if (now === 'saved' && asked !== updateOf(s.slug)) {
      const mine = (asked = updateOf(s.slug));
      update = undefined;
      mine.then((u) => {
        if (gone || asked !== mine) return;
        update = u;
        render();
      });
    }
    if (now === state && now === 'saving') {
      // in place, so focus stays on Cancel
      const job = jobs.get(s.slug);
      el.querySelector('[data-text]').textContent = progressText(job, compact);
      el.querySelector('progress').value = fraction(job);
      return;
    }
    const focused = el.contains(document.activeElement);
    const next = markup(s, now, { compact, bytes, update });
    state = now;
    if (next === html) return;
    el.innerHTML = html = next;
    if (focused) el.querySelector('button')?.focus();
  };
  // a row of the Downloads sheet says how much a class it hasn't saved would download
  if (compact) Promise.all(dirsOf(s.slug).map(listBytes)).then((sizes) => {
    bytes = sizes.reduce((sum, b) => sum + (b ?? 0), 0);
    if (!gone && state === 'idle') { state = null; render(); }
  });
  let frame = 0;
  const off = subscribe((slug) => {
    if (slug !== null && slug !== s.slug) return;
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; render(); });
  });
  el.addEventListener('click', (e) => {
    const act = e.target.closest('button[data-act]')?.dataset.act;
    if (act === 'save') save(s.slug);
    else if (act === 'cancel') cancel(s.slug);
    else if (act === 'remove') remove(s.slug);
  });
  render();
  return {
    destroy() {
      gone = true;
      off();
      cancelAnimationFrame(frame);
    },
  };
}

/* ---------- every class at once (the Downloads sheet) ---------- */

export function mountAll(el, subjects) {
  if (!supported) {
    el.innerHTML = '<p class="sheet-facts">This browser can’t save classes for offline use (it needs https and a service worker).</p>';
    return { destroy() {} };
  }
  const slugs = subjects.map((s) => s.slug);
  const busy = (slug) => jobs.has(slug) && !jobs.get(slug).error; // saving, or waiting its turn
  const unsavedNow = () => slugs.filter((slug) => !savedOf(slug) && !busy(slug)); // a failed save counts: it is retried
  // the summary and its buttons are drawn again as things change; the setting under them stays put
  const status = document.createElement('div');
  const setting = document.createElement('label');
  setting.className = 'sheet-check';
  setting.innerHTML = '<input type="checkbox" /><span>Keep saved classes up to date automatically</span>';
  const box = setting.firstElementChild;
  box.checked = autoUpdates();
  box.addEventListener('change', () => setAutoUpdates(box.checked));
  el.replaceChildren(status, setting);
  // stale: the saved classes Update all would bring up to date (null while asking or offline)
  let usage = null, need = null, needFor = null, stale = null, note = '', html = '', token = 0, frame = 0, gone = false;
  const render = () => {
    const saved = slugs.filter(savedOf), saving = slugs.filter(busy), unsaved = unsavedNow();
    const changed = stale?.filter((slug) => savedOf(slug) && !busy(slug)) ?? [];
    const facts = [
      `${saved.length} of ${slugs.length} classes saved`,
      saving.length && `${saving.length} saving`,
      usage && `${size(usage)} used on this device`,
    ].filter(Boolean).join(' · ');
    const total = need ? ` (${size(need)})` : '';
    const actions = [
      unsaved.length && action('save-all', unsaved.length === slugs.length ? `Download all${total}` : `Download the other ${unsaved.length}${total}`),
      saving.length && action('cancel-all', 'Cancel all'),
      changed.length && !saving.length && action('update-all', 'Update all'),
      saved.length && action('remove-all', 'Remove all'),
    ].filter(Boolean);
    const next = `<p class="sheet-facts" role="status">${esc(note || facts)}</p>${actions.length ? `<ul class="sheet-links">${actions.join('')}</ul>` : ''}`;
    if (next === html) return; // a save's progress ticks change nothing here; leave the buttons alone
    html = next;
    const focused = status.contains(document.activeElement) && document.activeElement.dataset.act;
    status.innerHTML = html;
    if (focused) (status.querySelector(`[data-act="${focused}"]`) ?? status.querySelector('button'))?.focus();
  };
  // the numbers that need a request: storage used, what the classes not saved yet would download, and which saved
  // ones have changes (lists are fetched once per page, so asking again as the classes change costs little)
  const refresh = async () => {
    const mine = ++token;
    const unsaved = unsavedNow(), saved = slugs.filter(savedOf);
    needFor = unsaved.join();
    const [estimate, bytes, pendingUpdates] = await Promise.all([
      navigator.storage?.estimate?.().catch(() => null),
      unsaved.length ? bytesToSave(unsaved) : null,
      Promise.all(saved.map(updateOf)),
    ]);
    if (gone || mine !== token) return;
    usage = estimate?.usage ?? null;
    need = bytes;
    stale = saved.filter((slug, i) => pendingUpdates[i]?.files);
    render();
  };
  const off = subscribe(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // the storage used moves with every file saved: read it again once the saves settle
      if (unsavedNow().join() !== needFor || !slugs.some(busy)) {
        need = null; // not the old total while the new one is asked for
        stale = null;
        refresh();
      }
      render();
    });
  });
  el.addEventListener('click', async (e) => {
    const act = e.target.closest('button[data-act]')?.dataset.act;
    note = '';
    if (act === 'save-all') {
      const unsaved = unsavedNow();
      const { quota = 0, usage: used = 0 } = (await navigator.storage?.estimate?.().catch(() => null)) ?? {};
      const bytes = need ?? (await bytesToSave(unsaved));
      if (quota && bytes && quota - used < bytes) {
        note = `Saving them all needs ${size(bytes)} and this device has ${size(quota - used)} free. Save classes one by one instead.`;
        render();
        return;
      }
      unsaved.forEach(save);
    } else if (act === 'update-all') (stale ?? []).forEach(save);
    else if (act === 'cancel-all') slugs.filter(busy).forEach(cancel);
    else if (act === 'remove-all') {
      if (!confirm('Remove every saved class from this device? They will need a connection again.')) return;
      for (const slug of slugs) if (savedOf(slug) || jobs.has(slug)) await remove(slug);
    }
  });
  render();
  refresh();
  return {
    destroy() {
      gone = true;
      off();
      cancelAnimationFrame(frame);
    },
  };
}
