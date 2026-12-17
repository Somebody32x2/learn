/**
 * Course home (#/, #/u/<n>): the course's menu on the hub's graphite board. A header (the class's chalk mark,
 * code, title, the blurb's first sentence, a Start / Continue button from real progress, facts: lectures, hours,
 * lectures done, problems in the bank, lab tools), then the table of contents: every unit as a section (its
 * `note` under the heading), each lecture a row (number, title, summary, minutes, section, progress), then the
 * course's `sources`. Supplementary units (`supplementary: true`) come after a divider, numbered S1, S2, … in the
 * contents and the index; their lectures keep counting on. Courses with more than one unit get a unit index: a
 * sticky side column on wide screens, a sticky jump menu on narrow ones. A course with a `review` gets the tabs
 * Lectures / Final review (menu.js courseTabs) above the contents and a Final review link at the end of the index.
 * Re-renders when the store changes in another tab or through the tutor's sync.
 *
 * Practice (course.js `practice`, CONTRACT.md "Practice links"): a unit with one ends its lecture list with a
 * "Practice problems" row (its topic or section in the practice view, `#/review/<id>`: questions, how many stand
 * right, a ring of that share); a lecture with one gets a "Practice problems" link under its row. The counts come
 * from the review's section modules (menu.js reviewIds, loaded once; the rows show without counts until then).
 *
 *   renderHome(root, { course, store, bridge, shell }) → { showUnit(n, { instant }?), destroy() }
 *     showUnit: scrolls to unit n (from 1, in course order) and focuses its heading (#/u/<n>, the index links)
 *   allLectures(course) → [{ ...entry, unit, unitIndex, number }]   every lecture in course order
 *
 * Progress per lecture: progressOf() in pages/menu.js (`pos:<lecture>` from the player and the practice entries).
 * Bank counts come from `bankItems(store, course)` in pages/bank-items.js, the same list the bank page shows.
 */
import { el, reducedMotion } from '../core/dom.js';
import { inlineMath } from '../core/mobject.js';
import { md } from '../core/md.js';
import { icon } from '../player/icons.js';
import { bankItems } from './bank-items.js';
import { progressOf, ring, hours, firstSentence, classMark, labTools, courseTabs, reviewTitle, courseCode, plural, practiceOf, practiceHref, reviewIds, practiceTally } from './menu.js';

export function allLectures(course) {
  let number = 0;
  return (course.units ?? []).flatMap((unit, unitIndex) =>
    (unit.lectures ?? []).map((entry) => ({ ...entry, unit, unitIndex, number: ++number })));
}

/** Unit labels as the contents shows them: main units 1, 2, …; supplementary units S1, S2, …. */
function unitLabels(units) {
  let main = 0;
  let supp = 0;
  return units.map((u) => (u.supplementary ? `S${++supp}` : String(++main)));
}

/** The lecture a learner should open next: the latest one touched and not finished, else the first not done. */
function nextUp(lectures, progress) {
  const latest = lectures
    .map((l) => ({ l, p: progress.get(l.id) }))
    .filter(({ p }) => p.pos && p.status !== 'done')
    .sort((a, b) => (b.p.pos.at ?? 0) - (a.p.pos.at ?? 0))[0];
  if (latest) return { lecture: latest.l, resume: true };
  const first = lectures.find((l) => progress.get(l.id).status !== 'done');
  return first ? { lecture: first, resume: false } : null;
}

export function renderHome(root, { course, store, bridge, shell }) {
  const page = el('article', { class: 'page lx-home' });
  root.append(page);

  const lectures = allLectures(course);
  const units = course.units ?? [];
  const labels = unitLabels(units);
  const indexed = units.length > 1 && lectures.length >= 6;
  // made once, kept across repaints: the mark draws itself only on the first load
  const mark = classMark(course);
  const labSlot = el('li', { class: 'lx-fact', hidden: true });
  labTools(course).then((lab) => {
    if (!lab) return;
    labSlot.hidden = false;
    labSlot.replaceChildren(el('a', { href: lab.href }, el('b', { text: String(lab.count) }), ` lab ${lab.count === 1 ? 'tool' : 'tools'}`));
  });
  // the review's item ids by topic and section, for the practice rows' counts (null until loaded, or offline)
  let practiceIds = null;
  let alive = true;
  if (course.review && (units.some((u) => u.practice) || lectures.some((l) => l.practice))) {
    reviewIds(course).then((ids) => {
      practiceIds = ids;
      if (ids && alive) paint();
    });
  }
  const tallyOf = (id) => {
    const ids = practiceIds?.get(id);
    return ids ? practiceTally(store, ids) : null;
  };

  // the current unit (index and jump menu): the last one whose top has passed 30% of the screen
  let frame = 0;
  const track = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const line = innerHeight * 0.3;
      let u = 0;
      for (const s of page.querySelectorAll('.lx-toc-unit')) if (s.getBoundingClientRect().top <= line) u = Number(s.dataset.unit);
      setActive(u);
    });
  };
  if (indexed) addEventListener('scroll', track, { passive: true });
  let active = 0;
  const setActive = (u) => {
    active = u;
    page.querySelectorAll('[data-unit-link]').forEach((a) => a.classList.toggle('is-active', Number(a.dataset.unitLink) === u));
    const label = page.querySelector('.lx-jump-current');
    if (label) label.innerHTML = `<span class="lx-jump-n">${labels[u] ?? ''}</span>${inlineMath(units[u]?.title ?? '')}`;
  };

  const unitLinks = (done) =>
    el('ol', { class: 'lx-index-list' },
      units.flatMap((unit, u) => {
        const list = lectures.filter((l) => l.unitIndex === u);
        const n = list.filter((l) => done.has(l.id)).length;
        const a = el('a', { href: `#/u/${u + 1}`, 'data-unit-link': String(u), class: unit.supplementary && 'is-supp' },
          el('span', { class: 'lx-index-n', text: labels[u] }),
          el('span', { class: 'lx-index-title', html: inlineMath(unit.title) }),
          el('span', { class: 'lx-index-count', text: `${n}/${list.length}`, 'aria-label': `${n} of ${list.length} done` }));
        // the same link twice does not change the hash: scroll anyway
        a.addEventListener('click', (e) => {
          if (location.hash !== a.getAttribute('href')) return;
          e.preventDefault();
          showUnit(u + 1);
        });
        const firstSupp = unit.supplementary && !units[u - 1]?.supplementary;
        return [firstSupp && el('li', { class: 'lx-index-sep', 'aria-hidden': 'true', text: 'Supplementary' }), el('li', {}, a)].filter(Boolean);
      }),
      course.review?.sections?.length && [
        el('li', { class: 'lx-index-sep', 'aria-hidden': 'true', text: 'Practice' }),
        el('li', {},
          el('a', { href: '#/review', class: 'is-review' },
            el('span', { class: 'lx-index-n', 'aria-hidden': 'true' }),
            el('span', { class: 'lx-index-title', text: reviewTitle(course) }),
            el('span', { class: 'lx-index-count', text: String(course.review.sections.length), 'aria-label': `${course.review.sections.length} sections` }))),
      ]);

  const paint = () => {
    const banked = bankItems(store, course);
    const bankedBy = new Map();
    for (const it of banked) bankedBy.set(it.lecture, (bankedBy.get(it.lecture) ?? 0) + 1);
    const progress = new Map(lectures.map((l) => [l.id, progressOf(store, l)]));
    const done = new Set(lectures.filter((l) => progress.get(l.id).status === 'done').map((l) => l.id));
    const started = lectures.filter((l) => progress.get(l.id).status !== 'new').length;
    const next = nextUp(lectures, progress);

    shell?.setTop({
      trail: [{ label: course.title }],
      actions: [
        el('a', { class: ['lx-pill', banked.length && 'has'], href: '#/bank', 'aria-label': `Problem bank, ${banked.length} waiting` },
          el('span', { text: 'Bank' }), el('span', { class: 'lx-badge-count', text: String(banked.length) })),
      ],
    });

    // ---------- header ----------
    let start;
    if (next) {
      const { lecture: l, resume } = next;
      const p = progress.get(l.id);
      const verb = resume ? 'Continue' : done.size ? 'Up next' : 'Start';
      const meta = resume
        ? [p.pos.title && `At \u201c${p.pos.title}\u201d`, `${Math.round(p.frac * 100)}% through`].filter(Boolean).join(' \u00b7 ')
        : [`Lecture ${l.number}`, l.section, l.minutes && `${l.minutes} min`].filter(Boolean).join(' \u00b7 ');
      start = el('div', { class: 'lx-start' },
        el('a', { class: 'lx-primary', href: `#/l/${encodeURIComponent(l.id)}` },
          el('span', { html: `${verb}: ${inlineMath(l.title)}` }),
          el('span', { class: 'lx-primary-go', html: icon.arrow })),
        el('p', { class: 'lx-start-meta', html: inlineMath(meta) }));
    } else if (lectures.length) {
      start = el('div', { class: 'lx-start' },
        el('a', { class: 'lx-primary', href: '#/bank' },
          el('span', { text: banked.length ? 'Open the problem bank' : 'Practise in the problem bank' }),
          el('span', { class: 'lx-primary-go', html: icon.arrow })),
        el('p', { class: 'lx-start-meta', text: `All ${lectures.length} lectures done.${banked.length ? ` ${plural(banked.length, 'problem waits', 'problems wait')} in your bank.` : ''}` }));
    }

    const [length, unit] = hours(lectures).split(' ');
    const extras = lectures.filter((l) => l.unit.supplementary).length;
    const main = lectures.length - extras;
    const facts = el('ul', { class: 'lx-facts' },
      el('li', { class: 'lx-fact' }, el('b', { text: String(main) }), main === 1 ? ' lecture' : ' lectures'),
      extras > 0 && el('li', { class: 'lx-fact' }, el('b', { text: String(extras) }), ' supplementary'),
      length && el('li', { class: 'lx-fact' }, el('b', { text: length }), unit === 'h' ? (length === '1' ? ' hour' : ' hours') : ` ${unit}`),
      el('li', { class: 'lx-fact' }, el('b', { text: String(done.size) }), ' done'),
      el('li', { class: 'lx-fact' },
        el('a', { href: '#/bank' }, el('b', { text: String(banked.length) }), ` in your bank`)),
      labSlot,
      bridge && el('li', { class: 'lx-fact lx-fact-tutor' }, el('span', { class: 'lx-dot', 'aria-hidden': 'true' }), 'Tutor connected'));

    // one segment per lecture: where you are in the course at a glance
    const strip = started > 0 && el('div', { class: 'lx-strip', 'aria-hidden': 'true' },
      lectures.map((l) => el('span', { class: `is-${progress.get(l.id).status}` })));

    const header = el('header', { class: 'lx-course' },
      el('div', { class: 'lx-course-text' },
        el('p', { class: 'lx-code', text: courseCode(course) }),
        el('h1', { html: inlineMath(course.title) }),
        course.blurb && el('p', { class: 'lx-blurb', html: inlineMath(firstSentence(course.blurb)) }),
        start,
        facts,
        strip),
      mark);

    // ---------- table of contents ----------
    const current = next?.resume ? next.lecture.id : null;
    // a unit's practice: the last row of its list, a member of it (icon in the number column, counts in the meta)
    const practiceRow = (unit) => {
      const p = practiceOf(unit);
      if (!p) return null;
      const t = tallyOf(p.review);
      const summary = p.summary ?? course.review?.sections?.find((s) => s.id === p.review)?.summary;
      const frac = t?.items ? t.right / t.items : 0;
      const status = t?.items && t.right === t.items ? 'done' : t?.right ? 'progress' : 'new';
      return el('li', {},
        el('a', { class: ['lx-lec', 'lx-lec-practice', `is-${status}`], href: practiceHref(p.review) },
          el('span', { class: 'lx-lec-num', html: icon.practice }),
          el('span', { class: 'lx-lec-text' },
            el('span', { class: 'lx-lec-title', html: inlineMath(p.title ?? 'Practice problems') }),
            summary && el('span', { class: 'lx-lec-sum', html: inlineMath(summary) })),
          el('span', { class: 'lx-lec-meta' },
            el('span', { class: 'lx-lec-min', text: t ? plural(t.items, 'question', 'questions') : reviewTitle(course) }),
            t && el('span', { class: 'lx-lec-sec', text: `${t.right} right` })),
          el('span', { class: 'lx-lec-state' },
            el('span', { class: 'lx-ring-wrap', html: ring(frac, status) }),
            el('span', { class: 'lx-sr', text: t ? `${t.right} of ${t.items} answered right` : 'Practice problems' }))));
    };
    const sections = units.map((unit, u) => {
      const list = lectures.filter((l) => l.unitIndex === u);
      const n = list.filter((l) => done.has(l.id)).length;
      const unitLength = hours(list);
      const firstSupp = unit.supplementary && u > 0 && !units[u - 1].supplementary;
      return el('section', { class: ['lx-toc-unit', unit.supplementary && 'is-supp', firstSupp && 'is-first-supp'], id: `lx-u-${u + 1}`, 'data-unit': String(u), 'aria-labelledby': `lx-u-${u + 1}-title` },
        firstSupp && el('p', { class: 'lx-supp-label', text: 'Supplementary' }),
        el('header', { class: 'lx-toc-head' },
          el('h2', { id: `lx-u-${u + 1}-title`, tabindex: '-1' },
            el('span', { class: 'lx-toc-n', text: labels[u] }),
            el('span', { html: inlineMath(unit.title) })),
          el('p', { class: 'lx-toc-meta', text: [plural(list.length, 'lecture', 'lectures'), unitLength, n && `${n} done`].filter(Boolean).join(' \u00b7 ') })),
        unit.note && el('div', { class: 'lx-toc-note', html: md(unit.note) }),
        el('ol', { class: 'lx-lecs' }, list.map((l) => {
          const p = progress.get(l.id);
          const inBank = bankedBy.get(l.id) ?? 0;
          const extra = [p.solved && `${p.solved} solved`, inBank && `${inBank} in your bank`].filter(Boolean).join(' \u00b7 ');
          const practice = practiceOf(l);
          const t = practice && tallyOf(practice.review);
          const state = p.status === 'done'
            ? el('span', { class: 'lx-lec-state-text', text: 'Done' })
            : p.status === 'progress'
              ? el('span', { class: 'lx-lec-state-text' }, el('span', { class: 'lx-sr', text: 'In progress, ' }), `${Math.round(p.frac * 100)}%`)
              : el('span', { class: 'lx-sr', text: 'Not started' });
          return el('li', { class: practice && 'has-practice' },
            el('a', { class: ['lx-lec', `is-${p.status}`, l.id === current && 'is-current'], href: `#/l/${encodeURIComponent(l.id)}` },
              el('span', { class: 'lx-lec-num', text: String(l.number).padStart(2, '0') }),
              el('span', { class: 'lx-lec-text' },
                el('span', { class: 'lx-lec-title', html: inlineMath(l.title) }),
                l.summary && el('span', { class: 'lx-lec-sum', html: inlineMath(l.summary) })),
              el('span', { class: 'lx-lec-meta' },
                l.minutes && el('span', { class: 'lx-lec-min', text: `${l.minutes} min` }),
                l.section && el('span', { class: 'lx-lec-sec', html: inlineMath(l.section) })),
              extra && el('span', { class: 'lx-lec-extra', text: extra }),
              el('span', { class: 'lx-lec-state' }, el('span', { class: 'lx-ring-wrap', html: ring(p.frac, p.status) }), state)),
            practice && el('a', {
              class: 'lx-lec-practice-link',
              href: practiceHref(practice.review),
              'aria-label': `Practice problems: ${l.title.replace(/\$/g, '')}${t ? `, ${t.right} of ${t.items} answered right` : ''}`,
            },
            el('span', { html: icon.practice }),
            el('span', { text: 'Practice problems' }),
            t && el('span', { class: 'lx-lec-practice-n', text: `${t.right}/${t.items}` })));
        }), practiceRow(unit)));
    });

    let index = null;
    let jump = null;
    if (indexed) {
      index = el('nav', { class: 'lx-index', 'aria-label': 'Units' },
        el('h2', { class: 'lx-index-h', text: 'Contents' }),
        unitLinks(done));
      jump = el('details', { class: 'lx-jump' },
        el('summary', {},
          el('span', { class: 'lx-jump-label', text: 'Unit' }),
          el('span', { class: 'lx-jump-current' }),
          el('span', { class: 'lx-jump-chev', 'aria-hidden': 'true' })),
        el('nav', { 'aria-label': 'Units' }, unitLinks(done)));
      jump.addEventListener('click', (e) => {
        if (e.target.closest('a')) jump.open = false;
      });
    }

    const toc = el('div', { class: ['lx-toc', indexed && 'has-index'] },
      index,
      el('div', { class: 'lx-toc-main' }, jump, sections));

    // the course's sources (CONTRACT.md: strings, or { title, url?, detail? })
    const sources = Array.isArray(course.sources) && course.sources.length > 0 && el('section', { class: 'lx-sources', 'aria-labelledby': 'lx-sources-title' },
      el('h2', { id: 'lx-sources-title', text: 'Sources' }),
      el('ul', {}, course.sources.map((s) => typeof s === 'string'
        ? el('li', { html: inlineMath(s) })
        : el('li', {},
          s.url
            ? el('a', { class: 'lx-source-title', href: s.url, target: '_blank', rel: 'noopener', html: inlineMath(s.title ?? s.url) })
            : el('span', { class: 'lx-source-title', html: inlineMath(s.title ?? '') }),
          s.detail && el('span', { class: 'lx-source-detail', html: inlineMath(s.detail) })))));

    const foot = el('footer', { class: 'lx-menu-foot' },
      el('a', { href: '../', text: 'All classes on Learn' }));

    // a repaint (progress synced from another tab or the tutor) keeps keyboard focus and an open jump menu
    const id = (n) => `${n.tagName}|${n.getAttribute('href') ?? ''}|${n.closest('.lx-index, .lx-jump, .lx-facts')?.className ?? ''}`;
    const focused = page.contains(document.activeElement) ? id(document.activeElement) : null;
    if (jump && page.querySelector('.lx-jump')?.open) jump.open = true;
    page.replaceChildren(...[header, courseTabs(course, 'home'), toc, sources, foot].filter(Boolean));
    if (focused) [...page.querySelectorAll('a, summary')].find((n) => id(n) === focused)?.focus({ preventScroll: true });

    if (indexed) {
      setActive(active);
      track();
    }
  };

  function showUnit(n, { instant = false } = {}) {
    const section = page.querySelector(`#lx-u-${n}`);
    if (!section) return;
    const jump = page.querySelector('.lx-jump');
    if (jump) jump.open = false;
    section.scrollIntoView({ block: 'start', behavior: instant || reducedMotion() ? 'auto' : 'smooth' });
    section.querySelector('h2')?.focus({ preventScroll: true });
    setActive(n - 1);
  }

  paint();
  const off = store.onChange(() => paint());
  return {
    showUnit,
    destroy() {
      alive = false;
      off?.();
      removeEventListener('scroll', track);
      cancelAnimationFrame(frame);
      page.remove();
    },
  };
}
