import { h, icon } from './ui/dom.js';
import { Player } from './ui/player.js';
import { figure } from './ui/figure.js';
import { progress } from './ui/progress.js';
import { chapters } from './lessons/index.js';
import { caseFrames, tag } from './lessons/kit.js';
import { subject, topicOf } from '../../shared/topics.js';
import { setChalk, setMenu, crumbs, topBar, head, unit, row, toc, foot, chapterState, nextUp, lastVisited, saveChapterMap, plural } from '../../shared/menu.js';

// This compartment predates shared/shell.js and keeps its own shell; its title, blurb and mark are its
// shared/topics.js entry, like every other topic's.
const topic = topicOf('tree-rotations');
const app = document.getElementById('app');
const nav = h('nav', { class: 'nav', 'aria-label': 'Chapters' });
const main = h('main', { class: 'main', id: 'main' });
const brand = () => h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true', html: topic.mark }), h('span', { text: topic.short }));
function reset() {
  if (!confirm('Clear all saved quiz answers?')) return;
  progress.reset();
  if (currentId() === 'home') route();
}
setChalk(subject.color);
saveChapterMap(topic.storage, chapters);
app.append(
  h('header', { class: 'topbar' },
    h('button', { class: 'icon-btn menu-btn', 'aria-label': 'Chapters', html: icon.menu, onclick: () => document.body.classList.toggle('nav-open') }),
    brand(),
    h('span', { class: 'm-crumb' }, h('a', { href: '../', text: subject.short })),
  ),
  h('aside', { class: 'sidebar' },
    crumbs({ hub: '../../', path: [{ label: subject.short, href: '../' }] }, 'm-crumbs side-crumbs'),
    brand(),
    nav,
    h('div', { class: 'side-foot' }, h('button', { class: 'link', text: 'Reset quiz progress', onclick: reset })),
  ),
  main,
);

function quizIds(ch) {
  return ch.quiz.map((q) => q.id);
}
const num = (ch) => String(chapters.indexOf(ch) + 1).padStart(2, '0');
const groups = [];
for (const ch of chapters) {
  let g = groups.find((x) => x.name === ch.group);
  if (!g) groups.push((g = { name: ch.group, items: [] }));
  g.items.push(ch);
}

function renderNav(current) {
  nav.replaceChildren(
    h('a', { class: `nav-item${current === 'home' ? ' on' : ''}`, href: '#/' }, h('span', { class: 'nav-num', text: '' }), h('span', { text: 'Contents' })),
    ...groups.map((g) =>
      h(
        'div',
        { class: 'nav-group' },
        h('div', { class: 'nav-label', text: g.name }),
        g.items.map((ch) => {
          const ids = quizIds(ch);
          const got = progress.correct(ids);
          return h(
            'a',
            { class: `nav-item${current === ch.id ? ' on' : ''}`, href: `#/${ch.id}`, 'aria-current': current === ch.id ? 'page' : null },
            h('span', { class: 'nav-num', text: num(ch) }),
            h('span', { class: 'nav-title', text: ch.title }),
            ids.length
              ? h('span', {
                  class: `nav-prog${got === ids.length ? ' full' : ''}`,
                  title: `${got} of ${ids.length} checkpoint questions correct`,
                  html: got === ids.length ? icon.check : `${got}/${ids.length}`,
                })
              : null,
          );
        }),
      ),
    ),
  );
}

/** The topic's contents on the board: header, the looping restructure, chapters with progress, the legend. */
function renderHome() {
  document.title = `${topic.title} \u00b7 ${subject.short} \u00b7 Learn`;
  const items = chapters.map((ch) => ({ ch, href: `#/${ch.id}`, st: chapterState(quizIds(ch), progress.data) }));
  const next = nextUp(items, lastVisited('dsa/trees/'));
  const total = items.reduce((n, x) => n + x.st.total, 0);
  const solved = items.reduce((n, x) => n + x.st.got, 0);
  const demo = h('div');
  const fig = h('div', { class: 'm-figwrap' }, h('div', { class: 'm-fig' }, figure({ title: 'A left-right restructure, as two rotations' }, demo)));
  const legend = h('div', { class: 'legend' },
    legendItem(`${tag('z')} ${tag('y')} ${tag('x')}`, 'z is the unbalanced node, y its taller child, x y\u2019s taller child'),
    legendItem(`${tag('a')} ${tag('b')} ${tag('c')}`, 'the same three nodes, renamed by key order (inorder)'),
    legendItem(`${tag('T1')} ${tag('T2')} ${tag('T3')} ${tag('T4')}`, 'the four subtrees hanging below them, left to right'),
    legendItem('<span class="legend-line"></span>', 'a link that just changed: one rotation changes exactly three'),
  );
  main.replaceChildren(
    h('div', { class: 'm-page' },
      topBar({ hub: '../../', path: [{ label: subject.short, href: '../' }, { label: topic.short }] }),
      h('div', { class: 'm-wrap m-layout has-fig' },
        head({
          mark: topic.mark,
          code: subject.code,
          title: topic.title,
          blurb: topic.blurb,
          action: { label: next.label, title: next.item.ch.title, href: next.item.href },
          ghost: { label: 'Jump to restructure(x)', href: '#/restructure' },
          facts: [[chapters.length, 'chapters'], [total, 'checkpoint questions'], solved > 0 && [solved, 'solved']].filter(Boolean),
        }),
        fig,
        toc({
          units: groups.map((g, gi) =>
            unit({
              id: `g-${gi + 1}`,
              title: g.name,
              meta: plural(g.items.length, 'chapter'),
              rows: g.items.map((ch) => {
                const x = items[chapters.indexOf(ch)];
                return row({ num: num(ch), title: ch.title, line: ch.blurb, href: x.href, st: x.st, next: x === next.item && next.label !== 'Review' });
              }),
            }),
          ),
          index: groups.map((g, gi) => ({ id: `g-${gi + 1}`, label: g.name, n: g.items.length, done: g.items.every((ch) => items[chapters.indexOf(ch)].st.done) })),
          indexTitle: 'Parts',
        }),
        h('section', { class: 'm-more', 'aria-labelledby': 'legend-title' },
          h('h2', { class: 'm-section-title', id: 'legend-title', text: 'Reading the figures' }),
          h('div', { class: 'm-legend' }, legend),
        ),
      ),
      h('div', { class: 'm-wrap' },
        foot(
          h('a', { href: '../', text: `All ${subject.short} topics` }),
          h('a', { href: '../../', text: 'All classes' }),
          h('button', { type: 'button', text: 'Reset quiz progress', onclick: reset }),
        ),
      ),
    ),
  );
  new Player(demo, { frames: caseFrames('LR', 'rotations'), view: { height: 400 }, loop: true, autoplay: true, interval: 3200 });
}

function legendItem(sym, text) {
  return h('div', { class: 'legend-item' }, h('div', { class: 'legend-sym', html: sym }), h('div', { class: 'legend-text', html: text }));
}

let narrator = null; // shared/ui/narrator.js once a chapter has loaded it
function renderChapter(ch) {
  const i = chapters.indexOf(ch);
  document.title = `${ch.title} \u00b7 ${topic.short}`;
  const article = h('article', { class: 'page' });
  article.append(
    h('header', { class: 'page-head' },
      h('div', { class: 'eyebrow', text: `Chapter ${i + 1} \u00b7 ${ch.group}` }),
      h('h1', { text: ch.title }),
      h('p', { class: 'lede', text: ch.blurb }),
    ),
  );
  main.replaceChildren(article);
  ch.render(article);
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  article.append(
    h('nav', { class: 'pager' },
      prev ? h('a', { class: 'pager-link', href: `#/${prev.id}` }, h('span', { class: 'eyebrow', text: 'Previous' }), h('span', { text: prev.title })) : h('span'),
      next
        ? h('a', { class: 'pager-link next', href: `#/${next.id}` }, h('span', { class: 'eyebrow', text: 'Next' }), h('span', { text: next.title }))
        : h('a', { class: 'pager-link next', href: '../' }, h('span', { class: 'eyebrow', text: 'Done' }), h('span', { text: `All ${subject.short} topics` })),
    ),
  );
  // The narration player (and its stylesheet) loads with the first chapter; the contents page skips it.
  import('../../shared/ui/narrator.js').then(
    (m) => (narrator = m).mountNarration(ch, article, topic),
    () => {}, // offline and never loaded: no narration
  );
}

const observer = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        observer.unobserve(e.target);
      }
    }
  },
  { rootMargin: '0px 0px -8% 0px' },
);

const currentId = () => chapters.find((c) => location.hash === `#/${c.id}`)?.id ?? 'home';

function route() {
  narrator?.stopNarration();
  const id = location.hash.replace(/^#\/?/, '');
  const ch = chapters.find((c) => c.id === id);
  document.body.classList.remove('nav-open');
  setMenu(!ch);
  if (ch) renderChapter(ch);
  else renderHome();
  renderNav(ch ? ch.id : 'home');
  window.scrollTo(0, 0);
  main.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}

addEventListener('hashchange', route);
addEventListener('progress', () => renderNav(currentId()));
route();
