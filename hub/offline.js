/**
 * Saving classes for offline use, from a class's details sheet and from the Downloads sheet (every class, with
 * Download all / Update all / Remove all). Saving downloads the hub (with `fonts/` and `vendor/` where a hub vendors
 * them), the shared `lectern/` and `lab/`, and the class's own folder (narration included) into the OFFLINE cache,
 * which sw.js answers from when the network can't. Saves run one class at a time, in the order asked for: the shared
 * folders are fetched once, and Download all doesn't open dozens of requests at once. The download itself is
 * hub/offline-sync.js, which the service worker also runs to bring saved classes up to date by itself (only what
 * changed) whenever a page loads online or the device comes back online. Update here does the same on demand.
 *
 * What is saved is recorded per device in localStorage (`learn.offline.v1`), for the rows to read synchronously;
 * the cache's saved file lists are the truth, and the record is brought in line with them on load and after the
 * worker has synced.
 *
 *   mountOffline(el, s, { compact }) → { destroy() }   Save / Update / Remove controls for class `s`;
 *                                                       compact: the short form, one row of the Downloads sheet
 *   mountAll(el, subjects) → { destroy() }             the Downloads sheet's summary and its all-classes controls
 *   subscribe(fn) → unsubscribe           fn(slug) after a class is saved, updated, removed, or its save moves on
 *   savedOf(slug) → { at, bytes } | null   at: when it was last brought up to date
 */
import './offline-sync.js';
import { esc } from './classes.js';

const { OFFLINE, sync, savedDirs, savedInfo, drop } = self.LearnOffline;
const FONTS = 'learn-fonts'; // also in sw.js
const KEY = 'learn.offline.v1'; // { [slug]: { at, bytes } }
const ROOT = new URL('./', document.baseURI).href; // the hub's folder
const dirOf = (slug) => `${ROOT}${slug}/`;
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

/** A saved class's record from the cache: its size (with the shared folders) and when it was last checked. */
async function recordOf(slug) {
  const own = await savedInfo(dirOf(slug));
  if (!own) return null;
  const shared = await Promise.all(SHARED.map(savedInfo));
  return { at: own.checked, bytes: shared.reduce((sum, info) => sum + (info?.bytes ?? 0), own.bytes) };
}

/**
 * Brings the records in line with the cache: a class the browser evicted (or saved before its file lists were
 * kept) goes, an updated one gets its new size and date.
 */
async function reconcile() {
  const all = records();
  let changed = false;
  for (const slug of Object.keys(all)) {
    if (jobs.has(slug)) continue;
    const rec = await recordOf(slug);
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
  reconcile();
  // the worker brought the saved classes up to date (sw.js)
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'learn-offline-synced') reconcile();
  });
}

/* ---------- saving ---------- */

/** The Google Fonts the saved pages use (stylesheets and font files), into the worker's fonts cache. */
async function storeFonts(slug, signal) {
  const cache = await caches.open(OFFLINE);
  const pages = (await cache.keys())
    .map((r) => r.url)
    .filter((u) => (u === ROOT || u.startsWith(dirOf(slug))) && (u.endsWith('/') || u.endsWith('.html')));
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
  await sync([...SHARED, dirOf(slug)], {
    optional: SHARED,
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
  // without the fonts the pages fall back to system ones, so a failure here doesn't fail the save
  await storeFonts(slug, signal).catch(() => {});
  writeRecords({ ...records(), [slug]: await recordOf(slug) });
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
  await drop([dirOf(slug)]);
  // the hub, lectern/ and lab/ stay while another class is saved, or is being saved (its list comes at the end)
  const rest = (await savedDirs(ROOT)).filter((d) => !SHARED.includes(d));
  if (!rest.length && ![...jobs.values()].some((j) => !j.error)) await caches.delete(OFFLINE);
  notify(slug);
}

/* ---------- sizes before saving ---------- */

// A folder's size from its offline-files.txt (`<bytes> <version> <path>` lines), fetched once per page; null offline.
const listed = new Map();
function listBytes(dir) {
  if (!listed.has(dir)) {
    listed.set(
      dir,
      fetch(`${dir}offline-files.txt`, { cache: 'no-cache', headers: { 'Learn-Save': '1' } })
        .then((res) => (res.ok ? res.text() : null))
        .then((text) => text && text.split('\n').reduce((sum, line) => sum + (parseInt(line, 10) || 0), 0))
        .catch(() => null),
    );
  }
  return listed.get(dir);
}
/** What saving these classes downloads now: their folders, and the shared ones while nothing is saved. */
async function bytesToSave(slugs) {
  const dirs = slugs.map(dirOf);
  if (!Object.keys(records()).length) dirs.push(...SHARED);
  const sizes = await Promise.all(dirs.map(listBytes));
  return sizes.includes(null) && sizes.every((b) => !b) ? null : sizes.reduce((sum, b) => sum + (b ?? 0), 0);
}

/* ---------- the sheet's controls ---------- */

export function size(bytes) {
  const mb = bytes / 1e6;
  return mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
}
const day = (at) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const action = (act, label) => `<li><button type="button" data-act="${act}">${label}</button></li>`;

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

function markup(s, state, { compact = false, bytes = null } = {}) {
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
    case 'saved':
      return `<p class="sheet-facts" role="status">${compact ? `Saved ${day(rec.at)} · ${size(rec.bytes)}` : `Saved on this device for offline use · ${size(rec.bytes)} · updated ${day(rec.at)}`}</p>
        <ul class="sheet-links">${action('save', 'Update')}${action('remove', 'Remove')}</ul>`;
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
  let state = null, bytes = null, gone = false;
  const render = () => {
    const now = stateOf(s.slug);
    if (now === state && now === 'saving') {
      // in place, so focus stays on Cancel
      const job = jobs.get(s.slug);
      el.querySelector('[data-text]').textContent = progressText(job, compact);
      el.querySelector('progress').value = fraction(job);
      return;
    }
    const focused = el.contains(document.activeElement);
    state = now;
    el.innerHTML = markup(s, now, { compact, bytes });
    if (focused) el.querySelector('button')?.focus();
  };
  // a row of the Downloads sheet says how much a class it hasn't saved would download
  if (compact) listBytes(dirOf(s.slug)).then((b) => {
    bytes = b;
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
  let usage = null, need = null, needFor = null, note = '', html = '', token = 0, frame = 0, gone = false;
  const render = () => {
    const saved = slugs.filter(savedOf), saving = slugs.filter(busy), unsaved = unsavedNow();
    const facts = [
      `${saved.length} of ${slugs.length} classes saved`,
      saving.length && `${saving.length} saving`,
      usage && `${size(usage)} used on this device`,
    ].filter(Boolean).join(' · ');
    const total = need ? ` (${size(need)})` : '';
    const actions = [
      unsaved.length && action('save-all', unsaved.length === slugs.length ? `Download all${total}` : `Download the other ${unsaved.length}${total}`),
      saving.length && action('cancel-all', 'Cancel all'),
      saved.length && !saving.length && action('update-all', 'Update all'),
      saved.length && action('remove-all', 'Remove all'),
    ].filter(Boolean);
    const next = `<p class="sheet-facts" role="status">${esc(note || facts)}</p>${actions.length ? `<ul class="sheet-links">${actions.join('')}</ul>` : ''}`;
    if (next === html) return; // a save's progress ticks change nothing here; leave the buttons alone
    html = next;
    const focused = el.contains(document.activeElement) && document.activeElement.dataset.act;
    el.innerHTML = html;
    if (focused) (el.querySelector(`[data-act="${focused}"]`) ?? el.querySelector('button'))?.focus();
  };
  // the numbers that need a request: storage used, and what the classes not saved yet would download (lists are
  // fetched once per page, so asking again as the classes change costs nothing)
  const refresh = async () => {
    const mine = ++token;
    const unsaved = unsavedNow();
    needFor = unsaved.join();
    const [estimate, bytes] = await Promise.all([navigator.storage?.estimate?.().catch(() => null), unsaved.length ? bytesToSave(unsaved) : null]);
    if (gone || mine !== token) return;
    usage = estimate?.usage ?? null;
    need = bytes;
    render();
  };
  const off = subscribe(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // the storage used moves with every file saved: read it again once the saves settle
      if (unsavedNow().join() !== needFor || !slugs.some(busy)) {
        need = null; // not the old total while the new one is asked for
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
    } else if (act === 'update-all') slugs.filter(savedOf).forEach(save);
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
