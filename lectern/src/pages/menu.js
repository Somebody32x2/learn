/**
 * Shared pieces of the course menu pages (home #/, bank #/bank, review #/review), which sit on the hub's graphite board.
 *
 *   progressOf(store, entry) → { status: 'new'|'progress'|'done', frac, pos, solved }   one lecture's progress
 *   ring(frac, status) → SVG string                     the progress ring of a lecture row
 *   hours(lectures) → '11 h' | '40 min' | ''            total length, to the half hour
 *   firstSentence(text) → string                        the course blurb's first sentence (the menu shows one)
 *   classMark(course) → <span>                          the class's chalk mark: the `art` of its hub entry in
 *                                                       ../subjects.js (same slug, or a topic href in <slug>/),
 *                                                       else a plain mark drawn in its color
 *   labTools(course) → Promise<{ href, count } | null>   the hub lab's tools for this course or its hub entry
 *   courseTabs(course, current) → <nav> | null          'Lectures' / 'Final review' tabs (current: 'home' |
 *                                                       'review'), null for a course without `review`
 *   reviewTitle(course) → string                        'Final review' unless the course names it (`review.title`)
 *   courseCode(course) → 'CSE 2400'                     the course code, `course.course` before its ' · '
 *   plural(n, one, many) → '1 lecture' | '3 lectures'
 *   practiceOf(entry) → { review, title?, summary? } | null   a lecture's (`practice: '<topic>'`) or unit's
 *                                                       (`practice: { review, title?, summary? }`) practice deck
 *   practiceHref(id) → '#/review/<id>'                  the practice view, a deck on that topic or section
 *   reviewIds(course) → Promise<Map<topic or section id, [item id]> | null>   the review's fixed items by topic and
 *                                                       section (the section modules, loaded once per course)
 *   practiceTally(store, ids) → { items, right }        how many of those items stand right (newest answer right:
 *                                                       the practice records `pr:<item id>`, else the store's mark)
 *
 * The course's chalk color is `course.color` (CONTRACT.md); app.js puts it on the root as --course-c.
 */
import { el } from '../core/dom.js';
import { upgrade } from '../practice/stats.js';

export const reviewTitle = (course) => course.review?.title ?? 'Final review';
export const courseCode = (course) => String(course.course ?? '').split(' \u00b7 ')[0];
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** { status, frac, pos, solved } for one lecture: `pos:<id>` from the player, solved practice entries. */
export function progressOf(store, entry) {
  const pos = store.get(`pos:${entry.id}`);
  const solved =
    store.entries(`q:${entry.id}/`).filter(([, v]) => v?.ok).length +
    store.entries(`lab:${entry.id}/`).filter(([, v]) => v?.ok).length +
    store.entries(`wo:${entry.id}/`).filter(([, v]) => v?.status === 'solved' || v?.everSolved).length;
  if (!pos) return { status: 'new', frac: 0, pos: null, solved };
  if (pos.done) return { status: 'done', frac: 1, pos, solved };
  const total = Math.max(1, pos.total ?? 1);
  const reached = Array.isArray(pos.seen) ? pos.seen.length : Math.max(pos.furthest ?? 0, pos.beat ?? 0);
  return { status: 'progress', frac: Math.min(0.96, Math.max(0.04, reached / total)), pos, solved };
}

export function ring(frac, status) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const dash = `${(frac * c).toFixed(2)} ${c.toFixed(2)}`;
  return `<svg class="lx-ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="lx-ring-track" cx="12" cy="12" r="${r}"/>${
    frac > 0 && status !== 'done' ? `<circle class="lx-ring-fill" cx="12" cy="12" r="${r}" stroke-dasharray="${dash}" transform="rotate(-90 12 12)"/>` : ''
  }${status === 'done' ? `<circle class="lx-ring-done" cx="12" cy="12" r="${r}"/><path class="lx-ring-check" d="M8 12.3l2.6 2.6L16.2 9.3"/>` : ''}</svg>`;
}

export function hours(lectures) {
  const min = lectures.reduce((a, l) => a + (l.minutes || 0), 0);
  if (!min) return '';
  if (min < 60) return `${min} min`;
  return `${Math.round((min / 60) * 2) / 2} h`;
}

export function firstSentence(text) {
  const s = String(text ?? '').trim();
  return s.match(/^[\s\S]*?[.!?](?=\s+[A-Z]|$)/)?.[0] ?? s;
}

export function practiceOf(entry) {
  const p = entry?.practice;
  if (!p) return null;
  return typeof p === 'string' ? { review: p } : p;
}

export const practiceHref = (id) => `#/review/${encodeURIComponent(id)}`;

const reviewIdsP = new WeakMap();
export function reviewIds(course) {
  let p = reviewIdsP.get(course);
  if (p) return p;
  // item ids as practice/beats.js makes them: review.<section>.<beat>
  p = Promise.all((course.review?.sections ?? []).map((s) => s.load().then((m) => [s.id, m.default ?? m])))
    .then((mods) => {
      const ids = new Map();
      for (const [section, mod] of mods) {
        const id = (beat) => `review.${section}.${beat}`;
        ids.set(section, (mod.items ?? []).map((b) => id(b.id)));
        for (const t of mod.topics ?? []) ids.set(t.id, t.items.map(id));
      }
      return ids;
    })
    .catch(() => {
      reviewIdsP.delete(course);
      return null;
    });
  reviewIdsP.set(course, p);
  return p;
}

export function practiceTally(store, ids) {
  let right = 0;
  for (const id of ids) if (upgrade(store.get(`pr:${id}`), store.correct(id))?.st === 'right') right++;
  return { items: ids.length, right };
}

export function courseTabs(course, current) {
  if (!course.review?.sections?.length) return null;
  const lectures = (course.units ?? []).reduce((n, u) => n + (u.lectures?.length ?? 0), 0);
  const sections = course.review.sections.length;
  const tab = (href, label, n, on) =>
    el('a', { class: 'lx-tab', href, 'aria-current': on ? 'page' : null },
      el('span', { text: label }),
      el('span', { class: 'lx-tab-n', text: n }));
  return el('nav', { class: 'lx-tabs', 'aria-label': 'Course pages' },
    tab('#/', 'Lectures', String(lectures), current === 'home'),
    tab('#/review', reviewTitle(course), `${sections} ${sections === 1 ? 'section' : 'sections'}`, current === 'review'));
}

function ensureChalk() {
  if (document.getElementById('lx-chalk')) return;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<svg class="lx-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="lx-chalk" x="-4%" y="-10%" width="108%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="grain"/><feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 2.15" result="mask"/><feComposite in="SourceGraphic" in2="mask" operator="in"/></filter></svg>`,
  );
}

// The hub and its lab sit one level above lectern (the same layout lab interludes rely on).
const HUB_SUBJECTS = new URL('../../../subjects.js', import.meta.url).href;
const LAB_TOOLS = new URL('../../../lab/src/tools/index.js', import.meta.url).href;
let subjectsP = null;
let labP = null;

/**
 * The hub's entry for this course: the subject with the same slug, or the one with a topic in this course's
 * folder (the private hub lists Systems Software as `systems`, its lectures as a topic at `systems-lectures/…`).
 */
function hubSubject(course) {
  subjectsP ??= import(HUB_SUBJECTS).then((m) => m.subjects ?? [], () => []);
  const prefix = `${course.slug}/`;
  return subjectsP.then((list) =>
    list.find((s) => s.slug === course.slug) ??
    list.find((s) => (s.topics ?? []).some((t) => String(t.href ?? '').replace(/^\.?\//, '').startsWith(prefix))) ??
    null);
}

/** A plain chalk mark for a class the hub doesn't list: a slate square and a stroke underneath. */
const PLAIN_MARK =
  '<svg viewBox="0 0 160 72" aria-hidden="true"><rect x="8" y="8" width="44" height="44" rx="4" /><path d="M18 40 28 24l8 10 6-8" /><path d="M70 22h76M70 38h52" /><path d="M70 58c20-4 46-4 76 0" class="t" /></svg>';

export function classMark(course) {
  ensureChalk();
  const node = el('span', { class: 'lx-mark', 'aria-hidden': 'true' });
  hubSubject(course).then((subject) => {
    // no `color` in the manifest: the hub entry's chalk
    if (!course.color && subject?.color) document.documentElement.style.setProperty('--course-c', subject.color);
    const art = subject?.art;
    node.innerHTML = art || PLAIN_MARK;
    // each stroke draws itself in order (CSS: .lx-mark.is-drawn .d); dashed strokes keep their dashes
    [...node.querySelectorAll('svg *')].filter((p) => !p.getAttribute('style')?.includes('dasharray')).forEach((p, k) => {
      p.setAttribute('pathLength', '1');
      p.style.setProperty('--k', k);
      p.classList.add('d');
    });
    node.classList.add('is-drawn');
    // drawn once: a repaint that moves the node must not replay the strokes
    setTimeout(() => node.classList.remove('is-drawn'), 3000);
  });
  return node;
}

/** The lab's tools for this course, under its own slug or its hub subject's. */
export function labTools(course) {
  labP ??= import(LAB_TOOLS).catch(() => null);
  return Promise.all([labP, hubSubject(course)]).then(([m, subject]) => {
    const tools = m?.tools ?? [];
    for (const slug of new Set([course.slug, subject?.slug].filter(Boolean))) {
      const n = tools.filter((t) => t.course === slug).length;
      if (n) return { href: new URL(`../../../lab/#/c/${slug}`, import.meta.url).href, count: n };
    }
    return null;
  });
}
