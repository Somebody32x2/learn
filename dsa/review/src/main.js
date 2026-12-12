import { h, icon } from '../../shared/ui/dom.js';
import { progress } from '../../shared/ui/progress.js';
import { subject, review } from '../../shared/topics.js';
import { setChalk, setMenu, crumbs, saveChapterMap } from '../../shared/menu.js';
import { MIXED, SECTIONS, pool, section } from './model/sections.js';
import { practice, scopeTitle } from './ui/review.js';
import { guide } from './ui/guide.js';

/**
 * The final review: one page, not a list of chapters (shared/shell.js mounts the topics).
 *   #/            practice over everything, mixed: every question and problem in a random order, choices shuffled
 *   #/<section>   one section in written order (cumulative, a cumulative unit, since-exam2, application)
 *   #/guide       how the final works and is graded
 * Older links to the review's chapters (#/exam, #/cumulative, #/since-exam2, #/application) still land.
 */
const app = document.getElementById('app');
const nav = h('nav', { class: 'nav', 'aria-label': 'Final review' });
const main = h('main', { class: 'main', id: 'main' });
const brand = () => h('a', { class: 'brand', href: '#/' }, h('span', { class: 'brand-mark', 'aria-hidden': 'true', html: review.mark }), h('span', { text: review.short }));
const GUIDE = 'guide';

setChalk(subject.color);
setMenu(false);
// The DSA home shows each section's progress from this map (it does not load the question banks).
saveChapterMap(review.storage, [{ id: MIXED, quiz: pool(MIXED) }, ...SECTIONS.map((s) => ({ id: s.id, quiz: s.items }))]);

const reset = () => {
  if (!confirm('Clear all saved answers, runs and rubric checklists of the final review?')) return;
  progress.reset();
  localStorage.removeItem('review.runs.v2');
  route();
};

app.append(
  h('header', { class: 'topbar' },
    h('button', { class: 'icon-btn menu-btn', 'aria-label': 'Sections', html: icon.menu, onclick: () => document.body.classList.toggle('nav-open') }),
    brand(),
    h('span', { class: 'm-crumb' }, h('a', { href: '../', text: subject.short })),
  ),
  h('aside', { class: 'sidebar' },
    crumbs({ hub: '../../', path: [{ label: subject.short, href: '../' }] }, 'm-crumbs side-crumbs'),
    brand(),
    nav,
    h('div', { class: 'side-foot' }, h('button', { class: 'link', text: 'Reset review progress', onclick: reset })),
  ),
  main,
);

/** The current page: MIXED, GUIDE or a section id. */
function current() {
  const id = location.hash.replace(/^#\/?/, '');
  if (id === GUIDE || id === 'exam') return GUIDE;
  return section(id) ? id : MIXED;
}

function navItem(id, title, items, on) {
  const ids = items?.map((x) => x.id) ?? [];
  const got = progress.correct(ids);
  return h('a', { class: `nav-item${on ? ' on' : ''}`, href: id === MIXED ? '#/' : `#/${id}`, 'aria-current': on ? 'page' : null },
    h('span', { class: 'nav-title', text: title }),
    ids.length > 0 && h('span', { class: `nav-prog${got === ids.length ? ' full' : ''}`, title: `${got} of ${ids.length} right`, html: got === ids.length ? icon.check : `${got}/${ids.length}` }),
  );
}

function renderNav(at) {
  const groups = [...new Set(SECTIONS.map((s) => s.group))];
  nav.replaceChildren(
    navItem(MIXED, 'Everything, mixed', pool(MIXED), at === MIXED),
    navItem(GUIDE, 'How the final works', null, at === GUIDE),
    ...groups.map((g) =>
      h('div', { class: 'nav-group' },
        h('div', { class: 'nav-label', text: g }),
        SECTIONS.filter((s) => s.group === g).map((s) => navItem(s.id, s.title, s.items, at === s.id)),
      ),
    ),
  );
}

function renderPage(at) {
  const title = at === GUIDE ? 'How the final works' : scopeTitle(at);
  const lede = at === GUIDE
    ? 'What the cumulative final covers, how its two sections are graded, which units it tests for the first time, and how to use this review.'
    : at === MIXED
      ? `All ${pool(MIXED, 'exam').length} questions and the ${section('application').items.length} application problems, from every section and unit, in a random order with the choices shuffled.`
      : section(at).blurb ?? `The cumulative questions on ${section(at).title.replace(/^[^\u00b7]*\u00b7 /, '')}, in written order.`;
  document.title = `${at === MIXED ? review.title : `${title} \u00b7 ${review.title}`} \u00b7 ${subject.short} \u00b7 Learn`;
  const article = h('article', { class: 'page rv-page' },
    h('header', { class: 'page-head' },
      h('div', { class: 'eyebrow', text: `${subject.code} \u00b7 Final review` }),
      h('h1', { text: title }),
      h('p', { class: 'lede', text: lede }),
    ),
  );
  if (at === GUIDE) guide(article);
  else article.append(practice(at));
  article.append(
    h('nav', { class: 'pager' },
      at === GUIDE
        ? h('a', { class: 'pager-link', href: '#/' }, h('span', { class: 'eyebrow', text: 'Practice' }), h('span', { text: 'Everything, mixed' }))
        : h('a', { class: 'pager-link', href: `#/${GUIDE}` }, h('span', { class: 'eyebrow', text: 'Start here' }), h('span', { text: 'How the final works' })),
      h('a', { class: 'pager-link next', href: '../#review' }, h('span', { class: 'eyebrow', text: 'Done' }), h('span', { text: `${subject.short} home` })),
    ),
  );
  main.replaceChildren(article);
}

// Fade in each `.reveal` as it scrolls into view (as shared/shell.js does, without loading the lesson machinery).
const reveals = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), reveals.unobserve(e.target))),
  { rootMargin: '0px 0px -8% 0px' },
);

function route() {
  const at = current();
  document.body.classList.remove('nav-open');
  renderPage(at);
  renderNav(at);
  window.scrollTo(0, 0);
  main.querySelectorAll('.reveal').forEach((el) => reveals.observe(el));
}

addEventListener('hashchange', route);
addEventListener('progress', () => renderNav(current()));
route();
