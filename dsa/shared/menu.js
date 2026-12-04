import { h, icon } from './ui/dom.js';

/**
 * Menu pages on the hub's graphite board (chrome.css): top bar, course header, table of contents with progress,
 * part pager, footer. Also the sidebar crumbs of lesson pages. The same module is physics2/src/ui/menu.js, without
 * saveChapterMap: change both.
 */

/** The class's chalk colour (from data) for everything on the page; and the chalk grain filter, once. */
export function setChalk(color) {
  document.documentElement.style.setProperty('--class-chalk', color);
  if (document.getElementById('m-chalk')) return;
  const defs = document.createElement('div');
  defs.className = 'm-defs';
  defs.setAttribute('aria-hidden', 'true');
  defs.innerHTML =
    '<svg width="0" height="0" focusable="false"><filter id="m-chalk" x="-4%" y="-10%" width="108%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="grain" /><feColorMatrix in="grain" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -2.4 2.15" result="mask" /><feComposite in="SourceGraphic" in2="mask" operator="in" /></filter></svg>';
  document.body.prepend(defs);
}

/** Menu pages paint the board; lesson pages stay light with the board only in their sidebar. */
export const setMenu = (on) => document.body.classList.toggle('is-menu', on);

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Learn / DSA / Trees": the hub, then each level up; the last crumb is this page (no link). */
export function crumbs({ hub, path = [] }, cls = 'm-crumbs') {
  return h('nav', { class: cls, 'aria-label': 'Breadcrumb' },
    h('a', { class: 'm-brand', href: hub, text: 'Learn' }),
    path.map((c) =>
      h('span', { class: 'm-crumb' }, c.href ? h('a', { href: c.href, text: c.label }) : h('span', { 'aria-current': 'page', text: c.label })),
    ),
  );
}

export function topBar({ hub, path, nav = [] }) {
  return h('header', { class: 'm-top m-wrap' },
    crumbs({ hub, path }),
    nav.length > 0 && h('nav', { class: 'm-top-nav', 'aria-label': 'Related' }, nav.map((n) => h('a', { href: n.href, text: n.label }))),
  );
}

/** Course or part header. action: { label, title, href } -> "Continue: <title>". facts: [[number, words]]. */
export function head({ mark, code, title, blurb, action, ghost, facts = [] }) {
  return h('header', { class: 'm-head' },
    mark && h('span', { class: 'm-mark', 'aria-hidden': 'true', html: mark }),
    code && h('p', { class: 'm-code' }, code),
    h('h1', { class: 'm-title', text: title }),
    blurb && h('p', { class: 'm-blurb', text: blurb }),
    (action || ghost) &&
      h('div', { class: 'm-actions' },
        action &&
          h('a', { class: 'm-go', href: action.href },
            h('span', { class: 'm-go-t', text: action.title ? `${action.label}: ${action.title}` : action.label }),
            h('span', { class: 'm-go-i', 'aria-hidden': 'true', html: icon.arrow }),
          ),
        ghost && h('a', { class: 'm-ghost', href: ghost.href, text: ghost.label }),
      ),
    facts.length > 0 && h('ul', { class: 'm-facts' }, facts.map(([n, words]) => h('li', {}, h('b', { text: String(n) }), ` ${words}`))),
  );
}

/**
 * Progress of one chapter from its checkpoint question ids (null: not known yet) and the saved results
 * ({ [id]: true | false }). started: some other sign of work (narration listened partway).
 */
export function chapterState(ids, data, started = false) {
  if (!ids) return { total: null, got: 0, done: false, started };
  const total = ids.length;
  const got = ids.filter((id) => data[id] === true).length;
  const tried = got > 0 || started || ids.some((id) => data[id] === false);
  return { total, got, done: total > 0 && got === total, started: tried };
}

/**
 * The chapter to open next: the last one visited if unfinished, else the first one started but unfinished, else
 * the first unfinished one after the furthest started, else the first unfinished. Chapters without a checkpoint
 * never hold the reader up. items: [{ ch, href, st }]. Returns { item, label } with label Start | Continue | Review.
 */
export function nextUp(items, lastHref) {
  const open = (x) => x.st.total !== 0 && !x.st.done;
  const last = items.find((x) => x.href === lastHref);
  const any = !!last || items.some((x) => x.st.started);
  let item = last && open(last) ? last : items.find((x) => open(x) && x.st.started);
  if (!item) {
    let far = -1;
    items.forEach((x, i) => (x.st.started || x === last) && (far = i));
    item = items.slice(far + 1).find(open) ?? items.find(open);
  }
  if (!item) return { item: items[0], label: 'Review' };
  return { item, label: any ? 'Continue' : 'Start' };
}

/** The last lesson page visited (the hub's resume.js record), relative to `prefix` (its folder from the hub). */
export function lastVisited(prefix) {
  try {
    const r = JSON.parse(localStorage.getItem('learn.resume.v1'));
    return r && typeof r.path === 'string' && r.path.startsWith(prefix) ? r.path.slice(prefix.length) : null;
  } catch {
    return null;
  }
}

/** Ring, partial ring or check, with words for screen readers and a tooltip. Nothing for a chapter without a checkpoint. */
export function stateMark(st) {
  if (!st || st.total === 0) return null;
  if (st.done) return h('span', { class: 'm-state', title: 'Checkpoint done' }, h('span', { class: 'm-check', html: icon.check }), h('span', { class: 'm-sr', text: 'Done' }));
  const words = st.total ? `${st.got} of ${st.total} checkpoint questions` : 'Started';
  return h('span', { class: 'm-state', title: st.started ? words : 'Not started' },
    st.got > 0 && h('span', { 'aria-hidden': 'true', text: `${st.got}/${st.total}` }),
    h('span', { class: 'm-ring', style: `--p:${st.total ? st.got / st.total : 0}` }),
    h('span', { class: 'm-sr', text: st.started ? words : 'Not started' }),
  );
}

/** One numbered row of a table of contents. meta: extra nodes before the state (minutes, counts). */
export function row({ num, title, line, href, st, next = false, meta = [] }) {
  return h('li', {},
    h('a', { class: `m-row${next ? ' is-next' : ''}`, href, 'aria-current': next ? 'step' : null },
      h('span', { class: 'm-num', text: num }),
      h('span', { class: 'm-row-text' },
        h('span', { class: 'm-row-title', text: title }),
        line && h('span', { class: 'm-row-line', text: line }),
      ),
      h('span', { class: 'm-row-meta' }, next && h('span', { class: 'm-label', text: 'Up next' }), meta, stateMark(st)),
      h('span', { class: 'm-arrow', 'aria-hidden': 'true', html: icon.arrow }),
    ),
  );
}

/** A unit (part, topic) of the contents: heading (optionally a link and a mark), meta, note, rows. No title: rows only. */
export function unit({ id, title, href, mark, meta, note, rows }) {
  const hid = `${id}-title`;
  return h('section', { class: 'm-unit', id, 'aria-labelledby': title ? hid : null },
    title &&
      h('div', { class: `m-unit-head${mark ? ' has-mark' : ''}` },
        mark && h('span', { class: 'm-unit-mark', 'aria-hidden': 'true', html: mark }),
        h('h2', { class: 'm-unit-title', id: hid }, href ? h('a', { href, text: title }) : title),
        meta && h('p', { class: 'm-unit-meta' }, meta),
      ),
    note && h('p', { class: 'm-unit-note' }, note),
    h('ol', { class: 'm-rows' }, rows),
  );
}

/**
 * The contents: units, with an index of them for long courses (a sticky side column on wide screens, a jump
 * menu above the contents on narrow ones) that follows the unit in view. index: [{ id, label, n, done }].
 */
export function toc({ units, index = null, indexTitle = 'Contents', jumpLabel = 'Jump to a part' }) {
  const units$ = h('div', { class: 'm-units' }, units);
  if (!index) return h('div', { class: 'm-toc' }, units$);
  const link = (x) => h('li', {}, h('a', { href: `#${x.id}`, 'data-to': x.id, onclick: (e) => jump(e, x.id) }, h('span', { text: x.label }), x.n != null && h('span', { class: `n${x.done ? ' is-done' : ''}`, text: x.n })));
  const side = h('nav', { class: 'm-index', 'aria-label': indexTitle }, h('p', { class: 'm-index-head', text: indexTitle }), h('ol', {}, index.map(link)));
  const fold = h('details', { class: 'm-jump' }, h('summary', { text: jumpLabel }), h('ol', {}, index.map(link)));
  const root = h('div', { class: 'm-toc has-index' }, side, h('div', {}, fold, units$));
  // In-page anchors without touching the router's hash: scroll and focus the unit's heading.
  function jump(e, id) {
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    fold.open = false;
    target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const title = target.querySelector('.m-unit-title');
    title?.setAttribute('tabindex', '-1');
    title?.focus({ preventScroll: true });
  }
  // Follow the unit in view (the one crossing the upper third of the window).
  const spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        for (const a of side.querySelectorAll('a')) a.setAttribute('aria-current', String(a.dataset.to === e.target.id));
      }
    },
    { rootMargin: '-30% 0px -60% 0px' },
  );
  requestAnimationFrame(() => units.forEach((u) => u && spy.observe(u)));
  return root;
}

/** Previous / next unit (part pages). */
export function pager(prev, next) {
  return h('nav', { class: 'm-pager', 'aria-label': 'Parts' },
    prev && h('a', { href: prev.href }, h('small', { text: prev.small }), h('span', { text: prev.label })),
    next && h('a', { class: 'next', href: next.href }, h('small', { text: next.small }), h('span', { text: next.label })),
  );
}

export function foot(...items) {
  return h('footer', { class: 'm-foot' }, items);
}

/**
 * DSA only: remember which checkpoint questions belong to which chapter of a compartment, so the DSA home (which
 * does not load the lessons) can show each chapter's progress. localStorage `<storage>.chapters.v1`.
 */
export function saveChapterMap(storage, chapters) {
  try {
    localStorage.setItem(`${storage}.chapters.v1`, JSON.stringify(Object.fromEntries(chapters.map((ch) => [ch.id, (ch.quiz ?? []).map((q) => q.id)]))));
  } catch {
    /* storage full or blocked: the home shows rings without counts */
  }
}

export function loadJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}
