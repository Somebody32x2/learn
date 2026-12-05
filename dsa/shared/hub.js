import { h } from './ui/dom.js';
import { subject, topics, extras } from './topics.js';
import { setChalk, setMenu, topBar, head, unit, row, toc, foot, chapterState, nextUp, lastVisited, loadJSON } from './menu.js';

/**
 * The DSA home: the subject's header and the table of contents of every topic (and the extras), with checkpoint
 * progress. Chapter progress needs the chapter -> questions map a topic saves when it is opened (menu.js
 * saveChapterMap); before that its chapters show as not started, which they are.
 */
const folder = (t) => t.href.replace(/\/$/, '');

function topicState(t) {
  const data = loadJSON(`${t.storage}.progress.v1`);
  const map = loadJSON(`${t.storage}.chapters.v1`);
  const solved = Object.values(data).filter((v) => v === true).length;
  const items = t.chapters.map((ch) => ({ ch, href: `${t.href}#/${ch.id}`, st: chapterState(map[ch.id] ?? null, data) }));
  return { t, solved, items, done: items.every((x) => x.st.done || x.st.total === 0) && items.some((x) => x.st.done) };
}

function render() {
  const all = [...topics, extras].map(topicState);
  const main$ = all.slice(0, topics.length);
  const last = lastVisited('dsa/');
  const lastExtra = all.at(-1).items.find((x) => x.href === last && !x.st.done);
  const next = lastExtra ? { item: lastExtra, label: 'Continue' } : nextUp(main$.flatMap((s) => s.items), last);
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
      toc({
        units: all.map(section),
        index: all.map((s) => ({ id: `t-${folder(s.t)}`, label: s.t.title, n: s.t.chapters.length, done: s.done })),
        indexTitle: 'Topics',
        jumpLabel: 'Jump to a topic',
      }),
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
