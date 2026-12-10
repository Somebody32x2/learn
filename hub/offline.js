/**
 * Saving a class for offline use, from its details sheet. The server lists what it serves in `offline-files.txt`
 * (`<bytes> <path>` lines; one at the root for the hub's own files and one per top-level folder: offline-files.mjs
 * writes them, the private tutor generates them). Saving a class downloads the hub (with `fonts/` and `vendor/`
 * where a hub vendors them), the shared `lectern/` and `lab/`, and the class's own folder (narration included) into
 * the OFFLINE cache, which sw.js answers from when the network can't and keeps fresh as pages are used. What is
 * saved is recorded per device in localStorage.
 *
 *   mountOffline(el, s) → { destroy() }   the sheet's Save / Update / Remove controls for class `s`
 *   subscribe(fn) → unsubscribe           fn(slug) after a class is saved, removed, or its save moves on
 *   savedOf(slug) → { at, bytes } | null
 */
import { esc } from './classes.js';

const OFFLINE = 'learn-offline'; // also in sw.js
const FONTS = 'learn-fonts'; // also in sw.js
const KEY = 'learn.offline.v1'; // { [slug]: { at, bytes } }
// Folders every class needs; a site without one of them (404) just has nothing there to save.
const SHARED = ['', 'hub/', 'icons/', 'fonts/', 'vendor/', 'lectern/', 'lab/'];
const HASHED_AUDIO = /\/audio\/[0-9a-f]{8,}\.mp3$/; // named by their content: never changes once saved
const PARALLEL = 6;
// Cache Storage exists only in secure contexts (https, localhost).
export const supported = typeof caches !== 'undefined' && 'serviceWorker' in navigator;

/* ---------- what is saved ---------- */

function records() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}
function setRecord(slug, value) {
  const all = records();
  if (value) all[slug] = value;
  else delete all[slug];
  try {
    if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all));
    else localStorage.removeItem(KEY);
  } catch {
    // Quota: the files are saved all the same; the sheet just won't say so.
  }
  return all;
}
export const savedOf = (slug) => records()[slug] ?? null;

// The browser may evict a site's storage under pressure (less likely once persist() is granted): forget the
// records when the cache is gone, so the sheet doesn't claim a class is saved.
if (supported && Object.keys(records()).length) {
  caches.has(OFFLINE).then((has) => {
    if (has) return;
    for (const slug of Object.keys(records())) setRecord(slug, null);
    notify(null);
  });
}

const listeners = new Set();
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify(slug) {
  for (const fn of listeners) fn(slug);
}

/* ---------- saving ---------- */

const jobs = new Map(); // slug -> { done, total, error, controller }

const fetchSaved = (url, signal) => fetch(url, { cache: 'no-cache', signal, headers: { 'Learn-Save': '1' } });

/**
 * The files a folder serves (`dir` '' for the hub's root), as absolute URLs; a folder's page by the folder's URL.
 * A shared folder the site doesn't have lists nothing.
 */
async function listing(dir, shared, signal) {
  const res = await fetchSaved(`${dir}offline-files.txt`, signal);
  if (res.status === 404 && shared) return [];
  if (!res.ok) throw new Error(`the server has no file list for ${dir || 'the home page'}`);
  return (await res.text())
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(' ');
      const path = `${dir}${line.slice(at + 1)}`.replace(/(^|\/)index\.html$/, '$1');
      return { url: new URL(path, document.baseURI).href, bytes: Number(line.slice(0, at)) || 0 };
    });
}

async function store(cache, url, signal) {
  if (HASHED_AUDIO.test(url) && (await cache.match(url))) return;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetchSaved(url, signal);
      if (!res.ok) throw new Error(`${new URL(url).pathname} answered ${res.status}`);
      // a redirected response can't answer a navigation, so keep a plain copy of it
      await cache.put(url, res.redirected ? new Response(await res.blob(), res) : res);
      return;
    } catch (err) {
      if (signal.aborted || attempt === 3) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
}

/** The Google Fonts the saved pages use (stylesheets and font files), into the worker's fonts cache. */
async function storeFonts(cache, urls, signal) {
  const sheets = new Set();
  for (const url of urls.filter((u) => u.endsWith('/') || u.endsWith('.html'))) {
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
  const lists = await Promise.all([...SHARED.map((dir) => listing(dir, true, signal)), listing(`${slug}/`, false, signal)]);
  const files = [...new Map(lists.flat().map((f) => [f.url, f])).values()];
  job.total = files.reduce((sum, f) => sum + f.bytes, 0);
  notify(slug);
  if (!savedOf(slug)) {
    const { quota = 0, usage = 0 } = (await navigator.storage?.estimate?.()) ?? {};
    if (quota && quota - usage < job.total) throw new Error(`it needs ${size(job.total)} and this device has ${size(quota - usage)} free`);
  }
  // ask the browser not to evict what is saved (it may decide by itself, or ask the user)
  navigator.storage?.persist?.().catch(() => {});
  const cache = await caches.open(OFFLINE);
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const f = files[next++];
      await store(cache, f.url, signal);
      job.done += f.bytes;
      notify(slug);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  // without the fonts the pages fall back to system ones, so a failure here doesn't fail the save
  await storeFonts(cache, files.map((f) => f.url), signal).catch(() => {});
  setRecord(slug, { at: Date.now(), bytes: job.total });
}

function save(slug) {
  if (jobs.has(slug) && !jobs.get(slug).error) return;
  const job = { done: 0, total: 0, error: null, controller: new AbortController() };
  jobs.set(slug, job);
  notify(slug);
  run(slug, job).then(
    () => jobs.delete(slug),
    (err) => {
      if (job.controller.signal.aborted) jobs.delete(slug);
      else job.error = err?.message || String(err);
    },
  ).finally(() => notify(slug));
}

function cancel(slug) {
  const job = jobs.get(slug);
  job?.controller.abort();
  jobs.delete(slug);
  // a first save stopped halfway leaves nothing behind; an update keeps the copy it was refreshing
  if (!savedOf(slug)) remove(slug);
  else notify(slug);
}

async function remove(slug) {
  jobs.delete(slug);
  const rest = setRecord(slug, null);
  if (!Object.keys(rest).length) await caches.delete(OFFLINE);
  else {
    // the hub, lectern/ and lab/ stay for the classes still saved
    const cache = await caches.open(OFFLINE);
    const prefix = new URL(`${slug}/`, document.baseURI).href;
    await Promise.all((await cache.keys()).filter((r) => r.url.startsWith(prefix)).map((r) => cache.delete(r)));
  }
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
  return job.total ? `Saving for offline use: ${size(job.done)} of ${size(job.total)}` : 'Saving for offline use…';
}

function markup(s, state) {
  const job = jobs.get(s.slug), rec = savedOf(s.slug);
  const name = esc(s.short ?? s.title);
  switch (state) {
    case 'saving':
      return `<p class="sheet-facts" data-text>${progressText(job)}</p>
        <progress class="sheet-progress" max="1" value="${job.total ? job.done / job.total : 0}" aria-label="Saving ${name} for offline use"></progress>
        <ul class="sheet-links">${action('cancel', 'Cancel')}</ul>`;
    case 'error':
      return `<p class="sheet-facts" role="status">Couldn’t finish saving ${name}: ${esc(job.error)}.</p>
        <ul class="sheet-links">${action('save', 'Try again')}${rec ? '' : action('remove', 'Discard')}</ul>`;
    case 'saved':
      return `<p class="sheet-facts" role="status">Saved on this device for offline use · ${size(rec.bytes)} · ${day(rec.at)}</p>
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
      el.querySelector('progress').value = job.total ? job.done / job.total : 0;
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
