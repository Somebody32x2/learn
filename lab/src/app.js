/**
 * The lab: calculators and explorers for every class. One page app on the lectern shell (top bar, page frame).
 *
 *   #/            every tool, grouped by class (on the hub's graphite board)
 *   #/c/<course>  the same list scrolled to one class
 *   #/t/<id>      one tool (tools/index.js lists them; each module exports render(page) → cleanup?)
 */
import '../../lectern/src/viz/index.js';
import { el, sleep } from '../../lectern/src/core/dom.js';
import { inlineMath } from '../../lectern/src/core/mobject.js';
import { icon } from '../../lectern/src/player/controls.js';
import { courses, tools } from './tools/index.js';
import { toolPage } from './ui.js';

async function ready() {
  const t0 = performance.now();
  while (!globalThis.katex && performance.now() - t0 < 5000) await sleep(25);
  try {
    await Promise.race([document.fonts?.ready, sleep(2500)]);
  } catch {}
}

function parse(hash) {
  const [kind, id] = hash.replace(/^#\/?/, '').split('/').map((p) => decodeURIComponent(p));
  if (kind === 't' && id) return { kind: 'tool', id };
  if (kind === 'c' && id) return { kind: 'home', course: id };
  return { kind: 'home' };
}

/** In-page jump to a class's group, keeping the route's hash (#/c/<course>) without a re-render. */
function jumpTo(e, slug) {
  const target = document.getElementById(`c-${slug}`);
  if (!target) return;
  e.preventDefault();
  history.replaceState(history.state, '', `#/c/${slug}`);
  document.querySelector('.lb-jump')?.removeAttribute('open');
  target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const title = target.querySelector('h2');
  title?.setAttribute('tabindex', '-1');
  title?.focus({ preventScroll: true });
}

/** The catalog, on the hub's board: every tool grouped by class, each group in its class's chalk. */
function renderHome(main, { course }) {
  const shown = courses.filter((c) => tools.some((t) => t.course === c.slug));
  const toolsOf = (c) => tools.filter((t) => t.course === c.slug);
  const code = (c) => c.course.split(' \u00b7 ')[0];
  const indexLink = (c, cls) =>
    el('li', {}, el('a', { href: `#/c/${c.slug}`, style: { '--class-chalk': c.color }, onclick: (e) => jumpTo(e, c.slug) }, el('span', { text: c.title }), el('span', { class: 'n', text: String(toolsOf(c).length) })));
  const fold = el('details', { class: 'lb-jump' }, el('summary', { text: 'Jump to a class' }), el('ol', {}, ...shown.map((c) => indexLink(c))));
  const sections = shown.map((c) =>
    el(
      'section',
      { class: 'lb-unit', id: `c-${c.slug}`, style: { '--class-chalk': c.color }, 'aria-labelledby': `lab-c-${c.slug}` },
      el(
        'div',
        { class: 'lb-unit-head' },
        el('div', {}, el('p', { class: 'lb-code', text: code(c) }), el('h2', { id: `lab-c-${c.slug}`, text: c.title })),
        c.href && el('a', { class: 'lb-course', href: c.href, html: `<span>Lectures</span>${icon.arrow}`, 'aria-label': `${c.title}: lectures` }),
      ),
      el(
        'ul',
        { class: 'lb-cards' },
        ...toolsOf(c).map((t) =>
          el(
            'li',
            {},
            el(
              'a',
              { class: 'lb-card', href: `#/t/${t.id}` },
              el('span', { class: 'lb-card-title', html: inlineMath(t.title) }),
              el('span', { class: 'lb-card-sub', html: inlineMath(t.blurb) }),
              t.tags?.length && el('span', { class: 'lb-card-tags', text: t.tags.join(' \u00b7 ') }),
            ),
          ),
        ),
      ),
    ),
  );
  const page = el(
    'div',
    { class: 'lb-page' },
    el(
      'header',
      { class: 'lb-top lb-wrap' },
      el('nav', { class: 'lb-crumbs', 'aria-label': 'Breadcrumb' }, el('a', { class: 'lb-brand', href: '../', text: 'Learn' }), el('span', { class: 'lb-crumb', 'aria-current': 'page', text: 'Lab' })),
    ),
    el(
      'div',
      { class: 'lb-wrap' },
      el(
        'header',
        { class: 'lb-head' },
        el('h1', { text: 'Calculators & explorers' }),
        el('p', {
          class: 'lb-blurb',
          html: inlineMath('Type your own function, surface, field, matrix or formula, or start from a preset, and see the answer worked out and drawn. Letters a calculator doesn\u2019t expect (like $a$ or $k$ in $a \\sin(kx)$) become sliders.'),
        }),
        el('ul', { class: 'lb-facts' }, el('li', {}, el('b', { text: String(tools.length) }), ' tools'), el('li', {}, el('b', { text: String(shown.length) }), ' classes')),
      ),
      el(
        'div',
        { class: 'lb-toc' },
        el('nav', { class: 'lb-index', 'aria-label': 'Classes' }, el('p', { class: 'lb-index-head', text: 'Classes' }), el('ol', {}, ...shown.map((c) => indexLink(c)))),
        el('div', { class: 'lb-units' }, fold, ...sections),
      ),
      el('footer', { class: 'lb-foot' }, el('a', { href: '../', text: 'All classes' }), ...shown.filter((c) => c.href).map((c) => el('a', { href: c.href, text: c.title }))),
    ),
  );
  main.append(page);
  if (course) requestAnimationFrame(() => document.getElementById(`c-${course}`)?.scrollIntoView({ block: 'start' }));
  return { destroy: () => page.remove() };
}

export async function boot() {
  const app = document.getElementById('app');
  app.replaceChildren(el('p', { class: 'lx-loading lx-boot', text: 'Loading\u2026' }));
  await ready();
  const back = el('a', { class: 'lx-back', href: '../' });
  const title = el('span', { class: 'lx-top-title' });
  const top = el('header', { class: 'lx-top' }, el('div', { class: 'lx-top-inner' }, back, title, el('div', { class: 'lx-top-actions' })));
  const main = el('main', { class: 'lx-main', id: 'lx-main', tabindex: '-1' });
  app.replaceChildren(top, main);
  const setTop = (to, text = '') => {
    back.href = to.href;
    back.innerHTML = `${icon.back}<span>${inlineMath(to.label)}</span>`;
    back.setAttribute('aria-label', `Back to ${to.label}`);
    title.innerHTML = text ? inlineMath(text) : '';
  };

  let current = null;
  let token = 0;
  async function route() {
    const r = parse(location.hash);
    const my = ++token;
    try {
      current?.destroy?.();
    } catch (err) {
      console.error(err);
    }
    current = null;
    main.replaceChildren();
    window.scrollTo(0, 0);
    // The catalog sits on the hub's board with its own top bar; tool pages keep the lectern shell.
    document.documentElement.classList.toggle('lab-board', r.kind !== 'tool');
    top.hidden = r.kind !== 'tool';
    if (r.kind === 'tool') {
      const tool = tools.find((t) => t.id === r.id);
      if (!tool) {
        history.replaceState(history.state, '', '#/');
        return route();
      }
      const course = courses.find((c) => c.slug === tool.course);
      document.title = `${tool.title.replace(/\$/g, '')} \u00b7 Lab`;
      setTop({ href: `#/c/${tool.course}`, label: 'Lab' }, tool.title);
      const page = toolPage(main, { ...tool, courseLabel: course ? `${course.title} \u00b7 ${course.course}` : '' });
      let cleanup = null;
      current = { destroy: () => (cleanup?.(), page.el.remove()) };
      try {
        const mod = await tool.load();
        if (my !== token) return;
        cleanup = (await mod.render(page, { tool })) ?? null;
      } catch (err) {
        console.error(err);
        page.results.append(el('p', { class: 'lab-out-error', text: `This tool failed to load: ${err.message}` }));
      }
      return;
    }
    document.title = 'Calculators & explorers \u00b7 Lab';
    setTop({ href: '../', label: 'Learn' }, '');
    current = renderHome(main, r);
  }
  addEventListener('hashchange', () => route().catch((err) => console.error(err)));
  await route();
}
