/**
 * What the hub knows about a class beyond `subjects.js`: its chalk colour (the entry's `color`), its scenes
 * (hub/scenes/<slug>.js, imported the first time the class is needed), and, for a lectern course, its lecture
 * list (<slug>/course.js, imported when the details sheet opens or a scene names one of its lectures).
 * Every link is relative to the hub's folder, so the site works at any root or path prefix.
 */
import { prog } from './board.js';

const CHALK = '#ecebe5';
export const colorOf = (s) => (/^#[0-9a-f]{6}$/i.test(s.color ?? '') ? s.color : CHALK);
export const rgbOf = (s) => { const h = colorOf(s); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };

export const code = (s) => String(s.course ?? '').split(' \u00b7 ')[0];
export const classUrl = (s) => `${s.slug}/`;
export const lectureUrl = (s, id) => `${s.slug}/#/l/${encodeURIComponent(id)}`;
/** The size on a class's row: its `size`, else its chapter count. */
export const sizeOf = (s) => s.size ?? (s.chapters ? `${s.chapters} chapters` : '');
export const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Checkpoint questions answered correctly in a topic (same origin, so the topic's localStorage is readable). */
export function solved(storage) {
  if (!storage) return 0;
  try {
    const data = JSON.parse(localStorage.getItem(`${storage}.progress.v1`)) ?? {};
    return Object.values(data).filter((v) => v === true).length;
  } catch {
    return 0;
  }
}

/** Spaced-review items due now in a topic's store (`<storage>.srs.v1`, kept by subjects that have review). */
export function due(storage) {
  if (!storage) return 0;
  try {
    const data = JSON.parse(localStorage.getItem(`${storage}.srs.v1`)) ?? {};
    const now = Date.now();
    return Object.values(data.items ?? {}).filter((it) => it.due <= now).length;
  } catch {
    return 0;
  }
}

/* ---------- scenes ---------- */

/**
 * A class with no scene file of its own gets one scene: its `art` mark chalked onto the board, so a new class
 * shows on the hub before anyone has drawn scenes for it.
 */
function defaultScenes(s) {
  if (!s.art) return [];
  return [{
    id: 'mark',
    dur: 8,
    still: 7,
    box: [180, 110],
    draw(g, t) { g.svg(s.art, 14, 22, 152, 66, { p: prog(t, 0.2, 2.6) }); },
    mark: s.art,
  }];
}

const scenesLoading = new Map();
const scenesLoaded = new Map();
/** The class's scenes; never rejects. */
export function loadScenes(s) {
  let p = scenesLoading.get(s.slug);
  if (!p) {
    const url = new URL(`./scenes/${encodeURIComponent(s.slug)}.js`, import.meta.url);
    p = import(url.href)
      .then((m) => (Array.isArray(m.default) && m.default.length ? m.default : defaultScenes(s)))
      .catch(() => defaultScenes(s))
      .then((list) => (scenesLoaded.set(s.slug, list), list));
    scenesLoading.set(s.slug, p);
  }
  return p;
}
/** The scenes if they have already arrived, else null. */
export const scenesNow = (s) => scenesLoaded.get(s.slug) ?? null;

/* ---------- lectern lecture lists ---------- */

/** A lectern course lists itself as a topic linking to its own folder ("All lectures"); its manifest is course.js. */
export const isLectern = (s) => (s.topics ?? []).some((t) => t.href === classUrl(s));

const coursesLoading = new Map();
const coursesLoaded = new Map();
/** The course manifest of a lectern class ({ units: [{ title, lectures: [{ id, title, minutes }] }] }), or null. */
export function loadCourse(s) {
  if (!isLectern(s)) return Promise.resolve(null);
  let p = coursesLoading.get(s.slug);
  if (!p) {
    p = import(new URL(`${classUrl(s)}course.js`, document.baseURI).href)
      .then((m) => (Array.isArray(m.default?.units) ? m.default : null))
      .catch(() => null)
      .then((c) => (coursesLoaded.set(s.slug, c), c));
    coursesLoading.set(s.slug, p);
  }
  return p;
}
/** The manifest if it has already arrived (null when not loaded or not a lectern course). */
export const courseNow = (s) => coursesLoaded.get(s.slug) ?? null;

/**
 * Where a scene comes from, for its caption: a lecture of a lectern course (`src.lecture`, its id), a topic of
 * the class (`src.topic`, its title in subjects.js), or the class itself.
 */
export function sourceOf(s, sc, course) {
  const src = sc.src || {};
  if (src.lecture) {
    const l = course?.units.flatMap((u) => u.lectures).find((x) => x.id === src.lecture);
    if (l) return { title: l.title, href: lectureUrl(s, l.id) };
  }
  if (src.topic) {
    const t = (s.topics ?? []).find((x) => x.title === src.topic);
    if (t) return { title: t.title, href: t.href };
  }
  return { title: s.title, href: classUrl(s) };
}
