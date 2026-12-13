/**
 * #/review, #/review/<section>: the course's final review, a page of its own beside the lectures (its tab on the course
 * home, pages/menu.js courseTabs). The course declares it in course.js `review` (CONTRACT.md, pages/review-deck.js).
 *
 *   renderReview(root, { course, store, bridge, shell, section }) → Promise<{ destroy() }>
 *
 * Two modes, picked by the section chips (the route):
 *   everything (#/review, the default): every item of every section in one random order, each item's options
 *     shuffled; 'Reshuffle' draws a new order. The order's seed is kept (`rv:order` { seed }), so a reload or
 *     another device shows the same order.
 *   one section (#/review/<id>): that section's guide (what the exam asks, templates, a recap; folded) and its items
 *     in the authored order, options as authored.
 * One item at a time, rendered by renderInterlude (ctx.inReview: no 'Skip for now', no 'remind me later'), with
 * Previous / Next (and ← / → outside inputs); Next turns primary once the item is answered or shown. A strip shows
 * every item's state (cardStatus) and jumps to it. The item each mode was at is kept (`rv:at` { all | <section>:
 * item key }). Answers live under the interludes' usual keys (`q:` / `wo:` / `cp:review/<section>/<item>`), in the
 * synced attempts area, so the same item shares its answer between the two modes and across devices; Work on paper
 * keeps its pages per item the same way. Repaints the counts when the store changes elsewhere.
 */
import { el, reducedMotion } from '../core/dom.js';
import { md } from '../core/md.js';
import { inlineMath } from '../core/mobject.js';
import { renderInterlude } from '../interlude/index.js';
import { button, icon } from '../interlude/common.js';
import { loadReview, reviewDeck, cardStatus, reviewTitle } from './review-deck.js';
import { courseTabs } from './menu.js';

const ORDER = 'rv:order';
const AT = 'rv:at';
const STATE_TEXT = { new: 'not tried', started: 'started', ok: 'right', wrong: 'not right yet', shown: 'solution shown' };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const code = (course) => String(course.course ?? '').split(' \u00b7 ')[0];

const newSeed = () => 1 + Math.floor(Math.random() * 2 ** 31);

export async function renderReview(root, { course, store, bridge = null, section = null }) {
  const title = reviewTitle(course);
  root.replaceChildren(el('p', { class: 'lx-loading', text: 'Loading the review…' }));
  let sections;
  try {
    sections = await loadReview(course);
  } catch (err) {
    console.error(err);
    root.replaceChildren(el('div', { class: 'lx-error' }, el('h1', { text: 'The review did not load' }), el('p', { text: 'Check your connection and reload the page.' })));
    return { destroy() {} };
  }
  if (!root.isConnected) return { destroy() {} };
  const current = section ? sections.find((s) => s.id === section) ?? null : null;
  const mode = current ? current.id : 'all';
  const all = sections.flatMap((s) => s.items);

  let seed = store.get(ORDER)?.seed;
  if (!Number.isInteger(seed)) store.put(ORDER, { seed: (seed = newSeed()) });
  let deck = reviewDeck(sections, { section: current?.id ?? null, seed });
  const savedAt = store.get(AT)?.[mode];
  let index = Math.max(0, deck.findIndex((c) => c.key === savedAt));
  let view = null;

  // ---------- header ----------
  const kinds = { try: 0, workout: 0, explain: 0, blanks: 0 };
  for (const c of all) kinds[c.beat.kind] = (kinds[c.beat.kind] ?? 0) + 1;
  const rightFact = el('b');
  const facts = el('ul', { class: 'lx-facts' },
    kinds.try + kinds.blanks > 0 && el('li', { class: 'lx-fact' }, el('b', { text: String(kinds.try + kinds.blanks) }), ' quick questions'),
    kinds.workout > 0 && el('li', { class: 'lx-fact' }, el('b', { text: String(kinds.workout) }), kinds.workout === 1 ? ' written problem' : ' written problems'),
    kinds.explain > 0 && el('li', { class: 'lx-fact' }, el('b', { text: String(kinds.explain) }), kinds.explain === 1 ? ' explain-back' : ' explain-backs'),
    el('li', { class: 'lx-fact' }, rightFact, ' right'),
    bridge && el('li', { class: 'lx-fact lx-fact-tutor' }, el('span', { class: 'lx-dot', 'aria-hidden': 'true' }), 'Tutor connected'));
  const head = el('header', { class: 'lx-rv-head' },
    el('p', { class: 'lx-code', text: code(course) }),
    el('h1', { id: 'lx-rv-title', html: inlineMath(title) }),
    course.review?.note && el('p', { class: 'lx-blurb', html: inlineMath(course.review.note) }),
    facts);

  // ---------- section picker ----------
  const chipCount = new Map();
  const chip = (href, label, on, id) => {
    const n = el('span', { class: 'lx-rv-chip-n' });
    chipCount.set(id, n);
    return el('a', { class: 'lx-rv-chip', href, 'aria-current': on ? 'page' : null }, el('span', { html: inlineMath(label) }), n);
  };
  const picker = el('nav', { class: 'lx-rv-picker', 'aria-label': 'Work on' },
    el('span', { class: 'lx-rv-picker-label', text: 'Work on' }),
    chip('#/review', 'Everything, mixed', !current, 'all'),
    sections.map((s) => chip(`#/review/${encodeURIComponent(s.id)}`, s.title, current?.id === s.id, s.id)));

  // ---------- mode line, guide ----------
  const reshuffle = button('Reshuffle', { variant: 'ghost', icon: 'dice', onclick: () => doReshuffle() });
  const modeLine = el('div', { class: 'lx-rv-mode' },
    el('p', {
      html: current
        ? inlineMath(`${current.summary ? `${current.summary} ` : ''}${plural(current.items.length, 'item', 'items')}, in order.`)
        : `${plural(all.length, 'item', 'items')} from all ${sections.length} sections, in random order with the options shuffled. Pick a section above to work on it alone, in order.`,
    }),
    !current && reshuffle);
  const guide = current?.guide
    ? el('details', { class: 'lx-rv-guide' },
      el('summary', {}, el('span', { text: 'What the exam asks, templates and a recap' }), el('span', { class: 'lx-rv-chev', 'aria-hidden': 'true' })),
      el('div', { class: 'lx-rv-guide-body ix-md', html: md(current.guide) }))
    : null;

  // ---------- strip, item, navigation ----------
  const strip = el('div', { class: 'lx-rv-strip', role: 'group', 'aria-label': 'Items' });
  const where = el('p', { class: 'lx-rv-where' });
  const host = el('div', { class: 'lx-rv-card' });
  const prevBtn = button('Previous', { variant: 'ghost', icon: 'prev', onclick: () => go(index - 1) });
  const nextBtn = button('Next', { variant: 'ghost', class: 'lx-rv-next', onclick: () => go(index + 1) });
  nextBtn.append(icon('next'));
  const stage = el('section', { class: 'lx-rv-stage', 'aria-label': 'Current item' }, where, host, el('div', { class: 'lx-rv-nav' }, prevBtn, nextBtn));

  const page = el('section', { class: 'lx-review', 'aria-labelledby': 'lx-rv-title' },
    head, courseTabs(course, 'review'), picker, modeLine, guide, strip, stage);
  root.replaceChildren(page);
  // a sideways-scrolling chip row (phones) starts at the chosen section
  const on = picker.querySelector('[aria-current]');
  if (on && picker.scrollWidth > picker.clientWidth) picker.scrollLeft = on.offsetLeft - 16;

  function paintStrip() {
    strip.replaceChildren(...deck.map((c, i) => {
      const st = cardStatus(store, c);
      return el('button', {
        type: 'button',
        class: ['lx-rv-seg', `is-${st}`, i === index && 'is-current'],
        'aria-label': `Item ${i + 1}: ${STATE_TEXT[st]}`,
        'aria-current': i === index ? 'step' : null,
        title: `${i + 1}: ${STATE_TEXT[st]}`,
        onclick: () => go(i),
      });
    }));
  }

  function paintCounts() {
    const right = all.filter((c) => cardStatus(store, c) === 'ok');
    rightFact.textContent = String(right.length);
    const okKeys = new Set(right.map((c) => c.key));
    chipCount.get('all').textContent = `${right.length}/${all.length}`;
    for (const s of sections) chipCount.get(s.id).textContent = `${s.items.filter((c) => okKeys.has(c.key)).length}/${s.items.length}`;
  }

  const paint = () => {
    paintStrip();
    paintCounts();
  };

  function setNext(primary) {
    nextBtn.classList.toggle('ix-btn-primary', primary);
    nextBtn.classList.toggle('ix-btn-ghost', !primary);
  }

  function show(i) {
    view?.destroy();
    view = null;
    index = i;
    const card = deck[i];
    if (!card) {
      host.replaceChildren(el('p', { class: 'lx-loading', text: 'Nothing to practise here yet.' }));
      return;
    }
    where.replaceChildren(...[
      el('span', {}, 'Item ', el('b', { text: String(i + 1) }), ` of ${deck.length}`),
      !current && el('span', { class: 'lx-rv-from', html: `from ${inlineMath(card.sectionTitle)}` }),
    ].filter(Boolean));
    const mine = renderInterlude(card.beat, {
      store,
      course,
      lecture: 'review',
      beat: card.beat,
      key: card.key,
      id: card.id,
      source: card.source,
      bridge,
      inReview: true,
      onDone: () => paint(),
    });
    view = mine;
    host.replaceChildren(mine.node);
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i >= deck.length - 1;
    setNext(false);
    mine.ready.then(() => view === mine && setNext(i < deck.length - 1));
    store.put(AT, { [mode]: card.key });
    paintStrip();
  }

  function go(i) {
    if (i < 0 || i >= deck.length || i === index) return;
    show(i);
    // bring the new item's top into view when the learner is further down (Next sits under a long card)
    if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  function doReshuffle() {
    seed = newSeed();
    store.put(ORDER, { seed });
    deck = reviewDeck(sections, { seed });
    index = -1;
    show(0);
  }

  // a wrong answer or a draft does not fire onDone: repaint the strip after any interaction with the card
  let frame = 0;
  const soon = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      paint();
    });
  };
  host.addEventListener('click', soon);
  host.addEventListener('change', soon);

  const onKey = (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const t = e.target;
    if (t !== document.body && !page.contains(t)) return;
    if (t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], .ix-paperbox, .ix-choices')) return;
    e.preventDefault();
    go(index + (e.key === 'ArrowRight' ? 1 : -1));
  };
  addEventListener('keydown', onKey);

  show(index);
  paintCounts();
  const off = store.onChange(() => page.isConnected && paint());

  return {
    destroy() {
      off?.();
      removeEventListener('keydown', onKey);
      cancelAnimationFrame(frame);
      view?.destroy();
      view = null;
    },
  };
}
