import { h, icon } from './ui/dom.js';
import { Player } from './ui/player.js';
import { figure } from './ui/figure.js';
import { progress } from './ui/progress.js';
import { subject, topicOf } from './topics.js';
import { setChalk, setMenu, crumbs, topBar, head, unit, row, toc, foot, chapterState, nextUp, lastVisited, saveChapterMap, plural } from './menu.js';

/**
 * Mounts one compartment (topic site) of DSA. Its title, blurb and mark come from shared/topics.js (by the page's
 * <html data-site>, the storage namespace).
 *   #/             the topic's contents on the board (header, live figure, chapters with progress, legend)
 *   #/<chapter id> a chapter: light page, sidebar with every chapter, pager
 *
 * chapters: [{ id, title, group, blurb, quiz, render(root) }] in reading order
 * hero:     () => ({ title, frames, View?, view? }) | null   looping figure on the contents page
 * legend:   [{ sym: HTML, text: HTML }]
 */
export function mountSite({ chapters, hero = null, legend = [] }) {
  const ns = document.documentElement.dataset.site;
  const topic = topicOf(ns);
  const folder = topic.href; // 'master/'
  const app = document.getElementById('app');
  const nav = h('nav', { class: 'nav', 'aria-label': 'Chapters' });
  const main = h('main', { class: 'main', id: 'main' });
  const brand = () => h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true', html: topic.mark }), h('span', { text: topic.short }));
  const reset = () => {
    if (!confirm('Clear all saved quiz answers and lab exercises?')) return;
    progress.reset();
    if (currentId() === 'home') route();
  };

  setChalk(subject.color);
  saveChapterMap(ns, chapters);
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

  const quizIds = (ch) => (ch.quiz ?? []).map((q) => q.id);
  const num = (ch) => String(chapters.indexOf(ch) + 1).padStart(2, '0');
  const groups = [];
  for (const ch of chapters) {
    let g = groups.find((x) => x.name === ch.group);
    if (!g) groups.push((g = { name: ch.group, items: [] }));
    g.items.push(ch);
  }

  function renderNav(current) {
    nav.replaceChildren(
      h('a', { class: `nav-item${current === 'home' ? ' on' : ''}`, href: '#/' }, h('span', { class: 'nav-num' }), h('span', { text: 'Contents' })),
      ...groups.map((g) =>
        h('div', { class: 'nav-group' },
          g.name && h('div', { class: 'nav-label', text: g.name }),
          g.items.map((ch) => {
            const ids = quizIds(ch);
            const got = progress.correct(ids);
            return h('a', { class: `nav-item${current === ch.id ? ' on' : ''}`, href: `#/${ch.id}`, 'aria-current': current === ch.id ? 'page' : null },
              h('span', { class: 'nav-num', text: num(ch) }),
              h('span', { class: 'nav-title', text: ch.title }),
              ids.length > 0 &&
                h('span', {
                  class: `nav-prog${got === ids.length ? ' full' : ''}`,
                  title: `${got} of ${ids.length} checkpoint questions correct`,
                  html: got === ids.length ? icon.check : `${got}/${ids.length}`,
                }),
            );
          }),
        ),
      ),
    );
  }

  /** The topic's contents on the board. */
  function renderHome() {
    document.title = `${topic.title} \u00b7 ${subject.short} \u00b7 Learn`;
    const items = chapters.map((ch) => ({ ch, href: `#/${ch.id}`, st: chapterState(quizIds(ch), progress.data) }));
    const next = nextUp(items, lastVisited(`dsa/${folder}`));
    const total = items.reduce((n, x) => n + x.st.total, 0);
    const solved = items.reduce((n, x) => n + x.st.got, 0);
    let fig = null;
    if (hero) {
      const host = h('div');
      const { frames, title, View, view } = hero();
      fig = h('div', { class: 'm-figwrap' }, h('div', { class: 'm-fig' }, figure({ title }, host)));
      new Player(host, { frames, View, view: { height: 380, ...view }, loop: true, autoplay: true, interval: 2800 });
    }
    const page = h('div', { class: 'm-page' },
      topBar({ hub: '../../', path: [{ label: subject.short, href: '../' }, { label: topic.short }] }),
      h('div', { class: `m-wrap m-layout${fig ? ' has-fig' : ''}` },
        head({
          mark: topic.mark,
          code: subject.code,
          title: topic.title,
          blurb: topic.blurb,
          action: { label: next.label, title: next.item.ch.title, href: next.item.href },
          facts: [[chapters.length, chapters.length === 1 ? 'chapter' : 'chapters'], total > 0 && [total, 'checkpoint questions'], solved > 0 && [solved, 'solved']].filter(Boolean),
        }),
        fig,
        toc({
          units: groups.map((g, gi) =>
            unit({
              id: `g-${gi + 1}`,
              title: g.name ?? topic.title,
              meta: plural(g.items.length, 'chapter'),
              rows: g.items.map((ch) => {
                const x = items[chapters.indexOf(ch)];
                return row({ num: num(ch), title: ch.title, line: ch.blurb, href: x.href, st: x.st, next: x === next.item && next.label !== 'Review' });
              }),
            }),
          ),
          // An index of the groups once there are enough of them to jump between.
          index:
            groups.length >= 3 && chapters.length >= 6
              ? groups.map((g, gi) => ({ id: `g-${gi + 1}`, label: g.name, n: g.items.length, done: g.items.every((ch) => items[chapters.indexOf(ch)].st.done) }))
              : null,
          indexTitle: 'Parts',
        }),
        legend.length > 0 &&
          h('section', { class: 'm-more', 'aria-labelledby': 'legend-title' },
            h('h2', { class: 'm-section-title', id: 'legend-title', text: 'Reading the figures' }),
            h('div', { class: 'm-legend' },
              h('div', { class: 'legend' },
                legend.map((l) => h('div', { class: 'legend-item' }, h('div', { class: 'legend-sym', html: l.sym }), h('div', { class: 'legend-text', html: l.text }))),
              ),
            ),
          ),
      ),
      h('div', { class: 'm-wrap' },
        foot(
          h('a', { href: '../', text: `All ${subject.short} topics` }),
          h('a', { href: '../../', text: 'All classes' }),
          h('button', { type: 'button', text: 'Reset quiz progress', onclick: reset }),
        ),
      ),
    );
    main.replaceChildren(page);
  }

  function renderChapter(ch) {
    const i = chapters.indexOf(ch);
    document.title = `${ch.title} \u00b7 ${topic.short}`;
    const article = h('article', { class: 'page' },
      h('header', { class: 'page-head' },
        h('div', { class: 'eyebrow', text: `Chapter ${i + 1}${ch.group ? ` \u00b7 ${ch.group}` : ''}` }),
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
    narrate(ch, article, topic);
  }

  const currentId = () => chapters.find((c) => location.hash === `#/${c.id}`)?.id ?? 'home';

  function route() {
    narrator?.stopNarration();
    const ch = chapters.find((c) => location.hash === `#/${c.id}`);
    document.body.classList.remove('nav-open');
    setMenu(!ch);
    if (ch) renderChapter(ch);
    else renderHome();
    renderNav(currentId());
    window.scrollTo(0, 0);
    observeReveals(main);
  }

  addEventListener('hashchange', route);
  addEventListener('progress', () => renderNav(currentId()));
  route();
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

/** The narration player (ui/narrator.js and its stylesheet), loaded with the first chapter; contents pages skip it. */
let narrator = null;
function narrate(ch, article, topic) {
  import('./ui/narrator.js').then(
    (m) => (narrator = m).mountNarration(ch, article, topic),
    () => {}, // offline and never loaded: no narration
  );
}

/** Fade in every `.reveal` under root as it scrolls into view. */
export function observeReveals(root) {
  root.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}
