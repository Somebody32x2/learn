import { h } from './ui/dom.js';
import { subject, topics, extras, review } from './topics.js';
import { setChalk, setMenu, topBar, head, unit, row, toc, foot, chapterState, nextUp, lastVisited, loadJSON } from './menu.js';

/**
 * The DSA home: the subject's header, then two tabs: Topics (the table of contents of every topic and the extras,
 * with checkpoint progress) and Final review (ways into the review's practice view, and its topics). Chapter progress
 * needs the chapter -> questions map a topic saves when it is opened (menu.js saveChapterMap; the review saves one per
 * topic); before that its chapters show as not started, which they are. `#review` selects the review tab.
 */
const folder = (t) => t.href.replace(/\/$/, '');
const TABS = [
  { id: 'topics', label: 'Topics' },
  { id: 'review', label: 'Final review' },
];
let tab = location.hash === '#review' ? 'review' : 'topics';

function topicState(t) {
  const data = loadJSON(`${t.storage}.progress.v1`);
  const map = loadJSON(`${t.storage}.chapters.v1`);
  const solved = Object.values(data).filter((v) => v === true).length;
  const items = t.chapters.map((ch) => ({ ch, href: `${t.href}#/${ch.id}`, st: chapterState(map[ch.id] ?? null, data) }));
  return { t, solved, items, done: items.every((x) => x.st.done || x.st.total === 0) && items.some((x) => x.st.done) };
}

/**
 * The Final review tab: ways into the practice view (review/, lectern's practice view over the review's bank), then
 * its topics by group, each opening a deck on that topic with its progress from the map the review saves.
 */
function reviewPanel() {
  const data = loadJSON(`${review.storage}.progress.v1`);
  const map = loadJSON(`${review.storage}.chapters.v1`);
  const solved = Object.values(data).filter((v) => v === true).length;
  const link = (id) => `${review.href}${id ? `#/${id}` : ''}`;
  const st = (id) => chapterState(map[id] ?? null, data);
  const num = (i) => String(i + 1).padStart(2, '0');
  const lead = [
    { id: '', title: 'Practice', blurb: 'Full screen, one question at a time: the deck you were on, or a new one. Pick topics, switch to exam mode (30 questions, answers at the end), ask for more questions like the one on screen, and see your accuracy by topic.' },
    { id: 'all', title: 'Everything, shuffled', blurb: 'A new deck over every topic, the questions and their options in a random order.' },
    { id: 'guide', title: 'How the final works', blurb: 'What the cumulative final covers, how its two sections are graded, which units it tests for the first time, and how to use this review.' },
  ];
  return toc({
    units: [
      unit({
        id: 'r-review',
        title: review.title,
        href: review.href,
        mark: review.mark,
        meta: solved > 0 && [h('b', { text: String(solved) }), ' solved'],
        note: review.blurb,
        rows: lead.map((s, i) => row({ num: num(i), title: s.title, line: s.blurb, href: link(s.id), st: null })),
      }),
      ...review.groups.map((g) => {
        const rows = review.topics.filter((t) => t.group === g.id);
        return unit({
          id: `r-${g.id}`,
          title: g.title,
          href: link(g.id),
          meta: [h('b', { text: String(rows.length) }), rows.length === 1 ? ' topic' : ' topics'],
          rows: rows.map((t, i) => row({ num: num(i), title: t.title, href: link(t.id), st: st(t.id) })),
        });
      }),
    ],
  });
}

function tabBar() {
  const select = (id) => {
    tab = id;
    history.replaceState(null, '', id === 'review' ? '#review' : location.pathname + location.search);
    render();
    document.getElementById(`tab-${id}`)?.focus();
  };
  // Arrow keys move between the tabs (and select them), Home and End jump to the ends.
  const onkeydown = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    select(TABS[(to + TABS.length) % TABS.length].id);
  };
  return h('div', { class: 'm-tabs', role: 'tablist', 'aria-label': `${subject.short} contents` },
    TABS.map((t) =>
      h('button', {
        class: 'm-tab',
        type: 'button',
        role: 'tab',
        id: `tab-${t.id}`,
        'aria-selected': String(t.id === tab),
        'aria-controls': `panel-${t.id}`,
        tabindex: t.id === tab ? '0' : '-1',
        text: t.label,
        onclick: () => t.id !== tab && select(t.id),
        onkeydown,
      }),
    ),
  );
}

function render() {
  const all = [...topics, extras].map(topicState);
  const syllabus = all.slice(0, topics.length);
  const extrasState = all.at(-1);
  const last = lastVisited('dsa/');
  // An unfinished extra you were just reading wins; otherwise the next chapter of the syllabus.
  const lastExtra = extrasState.items.find((x) => x.href === last && !x.st.done);
  const next = lastExtra ? { item: lastExtra, label: 'Continue' } : nextUp(syllabus.flatMap((s) => s.items), last);
  const solved = all.reduce((n, s) => n + s.solved, 0);
  const chapters = topics.reduce((n, t) => n + t.chapters.length, 0);

  const section = (s) =>
    unit({
      id: `t-${folder(s.t)}`,
      title: s.t.title,
      href: s.t.href,
      mark: s.t.mark,
      meta: [h('b', { text: String(s.t.chapters.length) }), ` ${s.t.chapters.length === 1 ? 'chapter' : 'chapters'}`, s.solved > 0 && [' \u00b7 ', h('b', { text: String(s.solved) }), ' solved']],
      note: s.t.blurb,
      rows: s.items.map((x, i) => row({ num: String(i + 1).padStart(2, '0'), title: x.ch.title, line: x.ch.blurb, href: x.href, st: x.st, next: x === next.item })),
    });

  const panel =
    tab === 'review'
      ? reviewPanel()
      : toc({
          units: all.map(section),
          index: all.map((s) => ({ id: `t-${folder(s.t)}`, label: s.t.title, n: s.t.chapters.length, done: s.done })),
          indexTitle: 'Topics',
          jumpLabel: 'Jump to a topic',
        });

  const page = h('div', { class: 'm-page' },
    topBar({ hub: '../', path: [{ label: subject.short }], nav: [{ label: 'Lab tools', href: '../lab/#/c/dsa' }] }),
    h('div', { class: 'm-wrap m-layout' },
      head({
        mark: subject.mark,
        code: subject.code,
        title: subject.title,
        blurb: subject.blurb,
        action: { label: next.label, title: next.item.ch.title, href: next.item.href },
        facts: [[topics.length, 'topics'], [chapters, 'chapters'], [extras.chapters.length, 'extras'], solved > 0 && [solved, 'checkpoint questions solved']].filter(Boolean),
      }),
      h('div', { class: 'm-tabbed' },
        tabBar(),
        h('div', { class: 'm-panel', role: 'tabpanel', id: `panel-${tab}`, 'aria-labelledby': `tab-${tab}` }, panel),
      ),
    ),
    h('div', { class: 'm-wrap' },
      foot(
        h('a', { href: '../', text: 'All classes' }),
        h('a', { href: '../lab/#/c/dsa', text: 'Lab tools' }),
      ),
    ),
  );
  main.replaceChildren(page);
}

const main = h('main', { class: 'main', id: 'main' });
setChalk(subject.color);
setMenu(true);
document.getElementById('app').append(main);
render();
// Back from a topic (the page restored from the back/forward cache): show the progress made there.
addEventListener('pageshow', (e) => e.persisted && render());
