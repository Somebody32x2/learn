/**
 * The lab: calculators and explorers for every class. One page app on the lectern shell (top bar, page frame).
 *
 *   #/            every tool, grouped by class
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

function renderHome(main, { course }) {
  const page = el('article', { class: 'page lab-home' });
  const hero = el(
    'header',
    { class: 'lx-hero' },
    el('p', { class: 'eyebrow', text: 'Learn \u00b7 Lab' }),
    el('h1', { text: 'Calculators & explorers' }),
    el('p', {
      class: 'lede',
      html: inlineMath(
        'Type your own function, surface, vector field, matrix or formula, or start from a preset, and see the answer worked out and drawn. Letters a calculator doesn\u2019t expect (like $a$ or $k$ in $a \\sin(kx)$) become sliders.',
      ),
    }),
    el('div', { class: 'lx-badges' }, ...courses.filter((c) => tools.some((t) => t.course === c.slug)).map((c) => el('a', { class: 'lx-pill', href: `#/c/${c.slug}` }, el('span', { text: c.title }), el('span', { class: 'lx-badge-count', text: String(tools.filter((t) => t.course === c.slug).length) })))),
  );
  let n = 0;
  const sections = courses
    .filter((c) => tools.some((t) => t.course === c.slug))
    .map((c) =>
      el(
        'section',
        { class: 'lx-unit', id: `c-${c.slug}`, 'aria-labelledby': `lab-c-${c.slug}` },
        el('div', { class: 'lx-unit-head' }, el('p', { class: 'eyebrow', text: c.course }), el('h2', { id: `lab-c-${c.slug}`, text: c.title })),
        el(
          'ol',
          { class: 'lx-rows' },
          ...tools
            .filter((t) => t.course === c.slug)
            .map((t) =>
              el(
                'li',
                {},
                el(
                  'a',
                  { class: 'lx-row', href: `#/t/${t.id}` },
                  el('span', { class: 'lx-row-num', text: String(++n).padStart(2, '0') }),
                  el('span', { class: 'lx-row-text' }, el('span', { class: 'lx-row-title', html: inlineMath(t.title) }), el('span', { class: 'lx-row-sub', html: inlineMath(t.blurb) })),
                  el('span', { class: 'lx-row-meta', text: t.tags?.join(' \u00b7 ') ?? '' }),
                  el('span', { class: 'lx-go', html: icon.arrow }),
                ),
              ),
            ),
        ),
      ),
    );
  const foot = el('footer', { class: 'lx-foot' }, el('a', { href: '../', text: 'All subjects' }), ...courses.filter((c) => c.href).map((c) => el('a', { href: c.href, text: c.title })));
  page.append(hero, ...sections, foot);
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
