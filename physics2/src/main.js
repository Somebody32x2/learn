import { h, icon } from './ui/dom.js';
import { Player } from './ui/player.js';
import { figure } from './ui/figure.js';
import { progress } from './ui/progress.js';
import { mountNarration, stopNarration } from './ui/narrator.js';
import { setChalk, setMenu, crumbs, topBar, head, unit, row, toc, pager, foot, chapterState, nextUp, lastVisited, plural, loadJSON } from './ui/menu.js';
import { site } from './site.js';
import { chapters, hero, legend } from './lessons/index.js';
import { listenMinutes } from './lessons/listen.js';

const app = document.getElementById('app');
const nav = h('nav', { class: 'nav', 'aria-label': 'Chapters' });
const main = h('main', { class: 'main', id: 'main' });
const brand = () => h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true', html: site.mark }), h('span', { text: site.title }));
function reset() {
  if (!confirm('Clear all saved quiz answers and lab exercises?')) return;
  progress.reset();
  if (!chapters.some((c) => location.hash === `#/${c.id}`)) route();
}

setChalk(site.color);
app.append(
  h('header', { class: 'topbar' },
    h('button', { class: 'icon-btn menu-btn', 'aria-label': 'Chapters', html: icon.menu, onclick: () => document.body.classList.toggle('nav-open') }),
    brand(),
    // The site is the physics2/ folder of the lessons hub; one level up is the hub's homepage.
    h('span', { class: 'm-crumb' }, h('a', { href: '../', text: 'Learn' })),
  ),
  h('aside', { class: 'sidebar' },
    crumbs({ hub: '../' }, 'm-crumbs side-crumbs'),
    brand(),
    nav,
    h('div', { class: 'side-foot' }, h('button', { class: 'link', text: 'Reset quiz progress', onclick: reset })),
  ),
  main,
);

const quizIds = (ch) => (ch.quiz ?? []).map((q) => q.id);
const num = (ch) => String(chapters.indexOf(ch) + 1).padStart(2, '0');
const minutes = (items) => items.reduce((n, ch) => n + (listenMinutes[ch.id] ?? 0), 0);

/** Sidebar groups (parts) in chapter order: [{ name, items: [chapters] }]. */
const groups = [];
for (const ch of chapters) {
  let g = groups.find((x) => x.name === ch.group);
  if (!g) groups.push((g = { name: ch.group, items: [] }));
  g.items.push(ch);
}
/** URL slug of a group name: 'Light & optics' -> 'light-optics'. Its table of contents is #/toc/<slug>. */
const slug = (name) => name.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tocHref = (g) => `#/toc/${slug(g.name)}`;
const groupOf = (name) => groups.find((g) => g.name && g.name === name);
const parts = groups.filter((g) => g.name);

function renderNav(current) {
  nav.replaceChildren(
    h('a', { class: `nav-item${current === 'home' ? ' on' : ''}`, href: '#/' }, h('span', { class: 'nav-num' }), h('span', { text: 'Contents' })),
    ...groups.map((g) => {
      const on = g.name && current === `toc:${slug(g.name)}`;
      return h('div', { class: 'nav-group' },
        g.name && h('a', { class: `nav-label${on ? ' on' : ''}`, href: tocHref(g), title: `${g.name}: contents`, 'aria-current': on ? 'page' : null, text: g.name }),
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
      );
    }),
  );
}

/** Every chapter with its progress: checkpoint answers, and narration listened partway (narrator.js). */
function states() {
  const listened = loadJSON(`${site.id}.tts.pos`);
  return new Map(chapters.map((ch) => [ch, { ch, href: `#/${ch.id}`, st: chapterState(quizIds(ch), progress.data, listened[ch.id] > 0) }]));
}
const facts = (items, all) =>
  [
    [items.length, items.length === 1 ? 'chapter' : 'chapters'],
    minutes(items) > 0 && (minutes(items) >= 90 ? [(minutes(items) / 60).toFixed(1), 'hours of narration'] : [minutes(items), 'minutes of narration']),
    [items.reduce((n, ch) => n + all.get(ch).st.total, 0), 'checkpoint questions'],
    items.some((ch) => all.get(ch).st.got) && [items.reduce((n, ch) => n + all.get(ch).st.got, 0), 'solved'],
  ].filter(Boolean);
const rowOf = (x, next) =>
  row({
    num: num(x.ch),
    title: x.ch.title,
    line: x.ch.blurb,
    href: x.href,
    st: x.st,
    next: x === next.item && next.label !== 'Review',
    meta: listenMinutes[x.ch.id] ? h('span', { title: 'Narration', text: `${listenMinutes[x.ch.id]} min` }) : null,
  });
const footer = () =>
  h('div', { class: 'm-wrap' },
    foot(
      h('a', { href: '../', text: 'All classes' }),
      h('a', { href: '../lab/#/c/physics2', text: 'Lab tools' }),
      h('button', { type: 'button', text: 'Reset quiz progress', onclick: reset }),
    ),
  );

/** #/: the course on the board: header, the live figure, every part's chapters with progress, the figure legend. */
function renderHome() {
  document.title = `${site.title} \u00b7 Learn`;
  const all = states();
  const next = nextUp([...all.values()], lastVisited(`${site.id}/`));
  let fig = null;
  if (hero) {
    const host = h('div');
    const { frames, title, View, view } = hero();
    fig = h('div', { class: 'm-figwrap' }, h('div', { class: 'm-fig' }, figure({ title }, host)));
    new Player(host, { frames, View, view: { height: 380, ...view }, loop: true, autoplay: true, interval: 2800 });
  }
  const done = (g) => g.items.every((ch) => all.get(ch).st.done || all.get(ch).st.total === 0) && g.items.some((ch) => all.get(ch).st.done);
  main.replaceChildren(
    h('div', { class: 'm-page' },
      topBar({ hub: '../', path: [{ label: site.title }], nav: [{ label: 'Lab tools', href: '../lab/#/c/physics2' }] }),
      h('div', { class: `m-wrap m-layout${fig ? ' has-fig' : ''}` },
        head({ mark: site.mark, code: site.code, title: site.title, blurb: site.blurb, action: { label: next.label, title: next.item.ch.title, href: next.item.href }, facts: facts(chapters, all) }),
        fig,
        toc({
          units: groups.map((g, gi) =>
            unit({
              id: g.name ? `p-${slug(g.name)}` : `p-${gi + 1}`,
              title: g.name ?? site.title,
              href: g.name ? tocHref(g) : null,
              meta: [plural(g.items.length, 'chapter'), minutes(g.items) > 0 && ` \u00b7 ${minutes(g.items)} min`],
              rows: g.items.map((ch) => rowOf(all.get(ch), next)),
            }),
          ),
          index: groups.map((g, gi) => ({ id: g.name ? `p-${slug(g.name)}` : `p-${gi + 1}`, label: g.name ?? site.title, n: g.items.length, done: done(g) })),
          indexTitle: 'Parts',
        }),
        legend?.length > 0 &&
          h('section', { class: 'm-more', 'aria-labelledby': 'legend-title' },
            h('h2', { class: 'm-section-title', id: 'legend-title', text: 'Reading the figures' }),
            h('div', { class: 'm-legend' },
              h('div', { class: 'legend' },
                legend.map((l) => h('div', { class: 'legend-item' }, h('div', { class: 'legend-sym', html: l.sym }), h('div', { class: 'legend-text', html: l.text }))),
              ),
            ),
          ),
      ),
      footer(),
    ),
  );
}

function renderChapter(ch) {
  const i = chapters.indexOf(ch);
  document.title = `${ch.title} \u00b7 ${site.title}`;
  const article = h('article', { class: 'page' },
    h('header', { class: 'page-head' },
      h('div', { class: 'eyebrow' }, `Chapter ${i + 1}`, groupOf(ch.group) && [' \u00b7 ', h('a', { href: tocHref(groupOf(ch.group)), text: ch.group })]),
      h('h1', { text: ch.title }),
      h('p', { class: 'lede', text: ch.blurb }),
    ),
  );
  main.replaceChildren(article);
  ch.render(article);
  mountNarration(ch, article);
  const prev = chapters[i - 1];
  const next = chapters[i + 1];
  article.append(
    h('nav', { class: 'pager' },
      prev ? h('a', { class: 'pager-link', href: `#/${prev.id}` }, h('span', { class: 'eyebrow', text: 'Previous' }), h('span', { text: prev.title })) : h('span'),
      next ? h('a', { class: 'pager-link next', href: `#/${next.id}` }, h('span', { class: 'eyebrow', text: 'Next' }), h('span', { text: next.title })) : h('a', { class: 'pager-link next', href: '../' }, h('span', { class: 'eyebrow', text: 'Done' }), h('span', { text: 'All classes' })),
    ),
  );
}

/** #/toc/<slug>: one part on the board: its chapters with progress, where to start or continue, the parts around it. */
function renderToc(g) {
  document.title = `${g.name} \u00b7 ${site.title}`;
  const all = states();
  const items = g.items.map((ch) => all.get(ch));
  const next = nextUp(items, lastVisited(`${site.id}/`));
  const at = parts.indexOf(g);
  const prevG = parts[at - 1];
  const nextG = parts[at + 1];
  main.replaceChildren(
    h('div', { class: 'm-page' },
      topBar({ hub: '../', path: [{ label: site.title, href: '#/' }, { label: g.name }], nav: [{ label: 'Lab tools', href: '../lab/#/c/physics2' }] }),
      h('div', { class: 'm-wrap m-layout' },
        head({
          code: `${site.code} \u00b7 Part ${at + 1} of ${parts.length}`,
          title: g.name,
          action: { label: next.label, title: next.item.ch.title, href: next.item.href },
          ghost: { label: 'All chapters', href: '#/' },
          facts: facts(g.items, all),
        }),
        h('div', { class: 'm-toc' },
          unit({ id: `p-${slug(g.name)}`, rows: items.map((x) => rowOf(x, next)) }),
          pager(
            prevG ? { href: tocHref(prevG), small: 'Previous part', label: prevG.name } : { href: '#/', small: 'Contents', label: site.title },
            nextG ? { href: tocHref(nextG), small: 'Next part', label: nextG.name } : { href: '../', small: 'Done', label: 'All classes' },
          ),
        ),
      ),
      footer(),
    ),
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

/** The group whose table of contents the route shows (#/toc/<slug>), if any. */
const tocGroup = () => {
  const m = /^#\/toc\/([^/?]+)/.exec(location.hash);
  return m ? groups.find((g) => g.name && slug(g.name) === m[1]) : null;
};
const currentId = () => chapters.find((c) => location.hash === `#/${c.id}`)?.id ?? (tocGroup() ? `toc:${slug(tocGroup().name)}` : 'home');

function route() {
  const ch = chapters.find((c) => location.hash === `#/${c.id}`);
  const g = tocGroup();
  document.body.classList.remove('nav-open');
  stopNarration();
  setMenu(!ch);
  if (ch) renderChapter(ch);
  else if (g) renderToc(g);
  else renderHome();
  renderNav(currentId());
  window.scrollTo(0, 0);
  main.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
}

addEventListener('hashchange', route);
addEventListener('progress', () => renderNav(currentId()));
route();
