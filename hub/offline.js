/**
 * Saving a class for offline use, from its details sheet. Saving downloads the hub (with `fonts/` and `vendor/`
 * where a hub vendors them), the shared `lectern/` and `lab/`, and the class's own folder (narration included) into
 * the OFFLINE cache, which sw.js answers from when the network can't. The download itself is hub/offline-sync.js,
 * which the service worker also runs to bring saved classes up to date by itself (only what changed) whenever a
 * page loads online or the device comes back online. Update here does the same on demand.
 *
 * What is saved is recorded per device in localStorage (`learn.offline.v1`), for the rows to read synchronously;
 * the cache's saved file lists are the truth, and the record is brought in line with them on load and after the
 * worker has synced.
 *
 *   mountOffline(el, s) → { destroy() }   the sheet's Save / Update / Remove controls for class `s`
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

const jobs = new Map(); // slug -> { done, total, error, controller }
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

function save(slug) {
  if (jobs.has(slug) && !jobs.get(slug).error) return;
  const job = { done: 0, total: -1, error: null, controller: new AbortController() };
  jobs.set(slug, job);
  notify(slug);
  run(slug, job)
    .then(
      () => jobs.delete(slug),
      (err) => {
        if (job.controller.signal.aborted) jobs.delete(slug);
        // fetch rejects with a TypeError ("Failed to fetch", "Load failed") when there is no network
        else job.error = err instanceof TypeError ? 'the server can’t be reached' : err?.message || String(err);
      },
    )
    .finally(() => notify(slug));
}

function cancel(slug) {
  jobs.get(slug)?.controller.abort();
  jobs.delete(slug);
  // a first save stopped halfway leaves nothing behind; an update keeps the copy it was refreshing
  if (!savedOf(slug)) remove(slug);
  else notify(slug);
}

async function remove(slug) {
  jobs.delete(slug);
  const all = records();
  delete all[slug];
  writeRecords(all);
  await drop([dirOf(slug)]);
  // the hub, lectern/ and lab/ stay while another class is saved
  const rest = (await savedDirs(ROOT)).filter((d) => !SHARED.includes(d));
  if (!rest.length) await caches.delete(OFFLINE);
  notify(slug);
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
  if (job) return job.error ? 'error' : 'saving';
  return savedOf(slug) ? 'saved' : 'idle';
}

function progressText(job) {
  if (job.total > 0) return `Saving for offline use: ${size(job.done)} of ${size(job.total)}`;
  return job.total === 0 ? 'Saving for offline use: nothing has changed' : 'Saving for offline use: checking what to download…';
}
const fraction = (job) => (job.total > 0 ? job.done / job.total : 0);

function markup(s, state) {
  const job = jobs.get(s.slug), rec = savedOf(s.slug);
  const name = esc(s.short ?? s.title);
  switch (state) {
    case 'saving':
      return `<p class="sheet-facts" data-text>${progressText(job)}</p>
        <progress class="sheet-progress" max="1" value="${fraction(job)}" aria-label="Saving ${name} for offline use"></progress>
        <ul class="sheet-links">${action('cancel', 'Cancel')}</ul>`;
    case 'error':
      return `<p class="sheet-facts" role="status">Couldn’t finish saving ${name}: ${esc(job.error)}.</p>
        <ul class="sheet-links">${action('save', 'Try again')}${rec ? '' : action('remove', 'Discard')}</ul>`;
    case 'saved':
      return `<p class="sheet-facts" role="status">Saved on this device for offline use · ${size(rec.bytes)} · updated ${day(rec.at)}</p>
        <ul class="sheet-links">${action('save', 'Update')}${action('remove', 'Remove')}</ul>`;
    default:
      return `<ul class="sheet-links">${action('save', 'Save for offline use')}</ul>`;
  }
}

export function mountOffline(el, s) {
  if (!supported) {
    el.hidden = true;
    return { destroy() {} };
  }
  let state = null;
  const render = () => {
    const now = stateOf(s.slug);
    if (now === state && now === 'saving') {
      // in place, so focus stays on Cancel
      const job = jobs.get(s.slug);
      el.querySelector('[data-text]').textContent = progressText(job);
      el.querySelector('progress').value = fraction(job);
      return;
    }
    const focused = el.contains(document.activeElement);
    state = now;
    el.innerHTML = markup(s, now);
    if (focused) el.querySelector('button')?.focus();
  };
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
      off();
      cancelAnimationFrame(frame);
    },
  };
}
