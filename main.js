import { subjects, tools } from './subjects.js';
import { createBoard } from './hub/board.js';
import { colorOf, rgbOf, code, classUrl, esc, loadScenes, scenesNow, loadCourse, sourceOf } from './hub/classes.js';
import { renderRows, setMark, createSheet } from './hub/list.js';
import { supported as canSave } from './hub/offline.js';
import { studyTime, studyText } from './hub/study.js';

const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = matchMedia('(max-width: 900px)'); // the figure sticks to the top and scrolling picks the class
const $ = (s, r = document) => r.querySelector(s);
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>';

/** Runs fn once the next frame is on screen: work the class list doesn't need waits until the list shows. */
const afterPaint = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));

// KaTeX only writes the board's line of maths: index.html preloads it (#katex-js) and it runs after the list shows.
const katexReady = new Promise((resolve) => {
  const script = document.createElement('script');
  script.src = $('#katex-js').href;
  script.onload = script.onerror = resolve;
  afterPaint(() => document.head.append(script));
});

/* ---------- continue where you left off ---------- */

/** "2 h ago" for a time in ms. */
function ago(at) {
  const min = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

/** The last lesson page, saved by resume.js (localStorage `learn.resume.v1`; the tutor syncs it between devices). */
function resumeCard() {
  let r, url;
  const root = new URL('./', location.href).href;
  try {
    r = JSON.parse(localStorage.getItem('learn.resume.v1'));
    url = new URL(r.path, root).href;
  } catch {
    return '';
  }
  if (typeof r.path !== 'string' || !url.startsWith(root) || url === root) return '';
  const subject = subjects.find((s) => r.path.startsWith(`${s.slug}/`));
  const title = String(r.title || subject?.title || 'Your last lesson').split(' \u00b7 ')[0];
  const meta = [subject?.title, r.at && ago(r.at)].filter(Boolean).join(' \u00b7 ');
  return `<a class="resume-card" href="${esc(url)}"${subject ? ` style="--c:${colorOf(subject)}"` : ''}>
      <span class="resume-text"><span class="resume-label">Continue where you left off</span><span class="resume-title">${esc(title)}</span></span>
      <span class="resume-meta">${esc(meta)}</span>
      <span class="resume-go">${arrow}</span>
    </a>`;
}

/** This device's and the others' study time (resume.js records it on lesson pages, hub/study.js adds it up). */
function studyLine() {
  const { today, week } = studyTime((key) => localStorage.getItem(key), subjects);
  if (!week.total) return '';
  const parts = [today.total && `today ${studyText(today)}`, `this week ${studyText(week)}`].filter(Boolean);
  return `<p class="study">Studied ${esc(parts.join(' · '))}</p>`;
}

const resume = $('#resume');
function showResume() {
  resume.innerHTML = resumeCard() + studyLine();
  resume.hidden = !resume.innerHTML;
}
showResume();
// back from a lesson (the back/forward cache keeps this page as it was), or another tab studied
addEventListener('pageshow', (e) => { if (e.persisted) showResume(); });
addEventListener('storage', (e) => { if (e.key === null || e.key.startsWith('learn.')) showResume(); });
// resume.js puts the scroll position back when it sees this flag on arrival.
resume.addEventListener('click', (e) => {
  if (e.target.closest('.resume-card')) sessionStorage.setItem('learn.resume.restore', '1');
});

/* ---------- the class list and the tools ---------- */

const rows = $('#rows');
renderRows(rows, subjects);
$('#list-count').textContent = `${subjects.length} class${subjects.length === 1 ? '' : 'es'}`;
const sheet = createSheet($('#sheet'));

// Downloads (top bar): every class's offline copy in one sheet; hidden where pages can't be saved (no https)
const downloadsLink = $('#downloads-link');
downloadsLink.hidden = !canSave;
downloadsLink.addEventListener('click', () => sheet.downloads(subjects, downloadsLink));

// a site with no tools hides the list and its link in the top bar
$('#tool-list').innerHTML = tools
  .map((t) => `<li><a href="${esc(t.href)}">${esc(t.title)}</a><span>${esc(t.blurb)}</span></li>`)
  .join('');
$('#tool-list').hidden = $('#tools-link').hidden = !tools.length;

/* ---------- the board, its line of maths, and the active row ---------- */

const canvas = $('#figure');
const board = createBoard(canvas, { reduced });
const eq = $('#eq');

// The tour goes class by class, one scene each, then round again with each class's next scene.
// next[i] is the scene class i plays the next time it comes up.
const next = subjects.map(() => 0);
let active = -1, scene = 0, current = null, tourAt = 0, holding = false;
let token = 0, pending = false; // the latest show() call, and whether it is still waiting for its scenes

// Every class's scenes start loading once the list shows; a row shows the mark of its next scene when they arrive.
afterPaint(() => subjects.forEach((s, i) => {
  loadScenes(s).then((list) => {
    if (i !== active && list.length) setMark(rows.children[i], list[next[i] % list.length].mark ?? '');
  });
}));

async function show(i, k = next[i], { at } = {}) {
  const s = subjects[i];
  const mine = ++token;
  pending = true;
  const list = scenesNow(s) ?? (await loadScenes(s));
  if (mine !== token) return;
  if (!list.length) { pending = false; return; }
  k = ((k % list.length) + list.length) % list.length;
  const sc = list[k];
  // a scene drawn from a lecture names it: the lecture list comes from the course's manifest
  const course = sc.src?.lecture ? await loadCourse(s) : null;
  if (!window.katex) await katexReady;
  if (mine !== token) return;
  pending = false;
  active = i; scene = k; current = sc;
  next[i] = (k + 1) % list.length;

  document.documentElement.style.setProperty('--c', colorOf(s));
  $('#note-code').textContent = code(s);
  const title = $('#note-title');
  title.textContent = s.title;
  title.href = classUrl(s);
  const src = sourceOf(s, sc, course);
  $('#note-cap').innerHTML = sc.name
    ? `<span class="cap-name">${esc(sc.name)}, </span><span class="cap-lead">from</span> <a href="${esc(src.href)}">${esc(src.title)}</a>`
    : esc(s.line ?? '');
  canvas.setAttribute('aria-label', `${s.title}: ${sc.name ?? 'its mark'}, drawn in chalk.${sc.mesh ? ' Drag or use the arrow keys to turn it.' : ''}`);
  $('#step-count').textContent = `${k + 1} / ${list.length}`;
  $('#steps').hidden = list.length < 2;
  write(sc.tex ?? '');

  for (const li of rows.children) {
    const on = Number(li.dataset.i) === i;
    li.classList.toggle('is-on', on);
    $('.row-mark', li).setAttribute('aria-pressed', String(on));
    if (!on) li.classList.remove('is-drawing');
  }
  // the row shows the mark of the scene now on the board, chalked again stroke by stroke
  setMark(rows.children[i], sc.mark ?? '', !reduced);
  board.show(sc, rgbOf(s), { at });
}

// When a scene has played out, the tour moves on (or, while a class is held, plays its next scene).
board.onFrame = (t) => {
  if (current && !pending && !reduced && !board.paused && t >= current.dur) advance();
};
function advance() {
  if (holding) return show(active);
  for (let n = 1; n <= subjects.length; n++) {
    const j = (tourAt + n) % subjects.length;
    const list = scenesNow(subjects[j]);
    if (list === null || list.length) { tourAt = j; return show(j); }
  }
}

// The maths is typeset by KaTeX and then written on left to right, a few strokes at a time.
function write(tex) {
  for (const a of eq.getAnimations()) a.cancel();
  eq.style.fontSize = '';
  // a class's default scene (its mark) has no line of maths; the empty line collapses
  if (!tex) { eq.textContent = ''; return; }
  if (window.katex) katex.render(tex, eq, { throwOnError: false, output: 'htmlAndMathml' });
  else eq.textContent = tex;
  // a long line of maths is written smaller rather than cut off
  const over = eq.scrollWidth / (eq.clientWidth || 1);
  if (over > 1) eq.style.fontSize = `${(parseFloat(getComputedStyle(eq).fontSize) / over) * 0.97}px`;
  if (reduced) return;
  eq.animate([{ clipPath: 'inset(-40% 100% -40% 0)' }, { clipPath: 'inset(-40% 0 -40% 0)' }], {
    duration: 1100,
    easing: 'steps(28, end)',
    fill: 'backwards',
  });
}

/* pointing at a class plays its next scene; letting go lets the tour carry on from where it was */
function hold(i) {
  // the press that focused the row is opening a class: the board stays as it is
  if (board.suspended || (holding && i === active)) return;
  holding = true;
  if (i !== active) show(i);
}
function release() { holding = false; }

for (const li of rows.children) {
  const i = Number(li.dataset.i);
  li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold(i); });
  li.addEventListener('focusin', () => hold(i));
  $('.row-mark', li).addEventListener('click', () => hold(i));
  $('.row-more', li).addEventListener('click', (e) => sheet.open(subjects[i], e.currentTarget));
}
rows.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') release(); });
rows.addEventListener('focusout', (e) => { if (!rows.contains(e.relatedTarget) && !$('#sheet').open) release(); });

/* the scene stepper: step through the active class's scenes; stepping keeps the class on the board */
const stage = $('#stage');
$('#step-prev').addEventListener('click', () => { holding = true; show(active, scene - 1); });
$('#step-next').addEventListener('click', () => { holding = true; show(active, scene + 1); });
stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !rows.matches(':hover')) release(); });
stage.addEventListener('focusout', (e) => { if (!stage.contains(e.relatedTarget) && !rows.contains(e.relatedTarget)) release(); });

/* on a phone there is no hover: the row nearest the middle of the space under the figure drives it */
let ticking = false, pickTimer = 0;
function pick() {
  ticking = false;
  if (!narrow.matches || $('#sheet').open) return;
  if (scrollY < 24) { if (holding && !rows.contains(document.activeElement)) release(); return; }
  const top = stage.getBoundingClientRect().bottom;
  const mid = top + (innerHeight - top) * 0.4;
  let best = -1, dist = Infinity;
  for (const li of rows.children) {
    const r = li.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - mid);
    if (d < dist) { dist = d; best = Number(li.dataset.i); }
  }
  clearTimeout(pickTimer);
  if (best >= 0 && best !== active) pickTimer = setTimeout(() => hold(best), 140);
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });

/* pause: stops the board's clock, so the figure and the tour both wait */
const pauseBtn = $('#pause');
function setPaused(p) {
  board.setPaused(p);
  $('.pause-label', pauseBtn).textContent = p ? 'Play' : 'Pause';
  pauseBtn.setAttribute('aria-label', p ? 'Play the figure' : 'Pause the figure');
  document.documentElement.classList.toggle('is-paused', p);
}
pauseBtn.addEventListener('click', () => setPaused(!board.paused));

/*
 * Pressing a link to another page stops the board, so a phone spends the press and the wait for the next page on
 * them rather than on chalk. A press that turns into a scroll (pointercancel), lands elsewhere, or a click that
 * stays on this page (an anchor, a new tab) starts it again.
 */
const leavesPage = (e) => {
  const a = e.target.closest?.('a[href]');
  if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const url = new URL(a.href);
  return url.origin === location.origin && !(url.pathname === location.pathname && url.hash);
};
addEventListener('pointerdown', (e) => board.suspend(e.isPrimary && leavesPage(e)), true);
addEventListener('pointercancel', () => board.suspend(false), true);
addEventListener('click', (e) => board.suspend(!e.defaultPrevented && leavesPage(e)));

/* ---------- start: calc3 first, or ?class=<slug>&scene=<i>&t=<s> to pin a scene or a frame of it ---------- */

const pinned = subjects.findIndex((s) => s.slug === params.get('class'));
const first = pinned >= 0 ? pinned : Math.max(0, subjects.findIndex((s) => s.slug === 'calc3'));
tourAt = first;
if (reduced || params.has('t')) setPaused(true);
if (pinned >= 0) holding = true;
show(first, Number(params.get('scene')) || 0, { at: params.has('t') ? Number(params.get('t')) : undefined });

requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));

// Installable and offline-capable (sw.js). Its scope is the hub's folder, subjects included.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
