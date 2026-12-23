/**
 * A subject's single-page app: `boot(course)` from the subject's index.html.
 *
 *   boot(course) → Promise<void>
 *
 * Waits for KaTeX (deferred script), opens the course Store, asks for the tutor bridge (null on the public site),
 * builds the shell (top bar with the hub link `../` and the course, `<main>`), then routes on the hash:
 *   #/  #/u/<n>           course home (pages/home.js); `u/<n>` scrolls to unit n (an unchanged home is reused)
 *   #/l/<lecture>[/<beat>[/<step>]]  lecture player (player/player.js); a beat change inside the same lecture
 *                         reuses it; `step` (from 1) shows that step of the beat (links from the tutor)
 *   #/bank                problem bank (pages/bank.js)
 *   #/review[/<topic>]    the course's final review (pages/review.js), when course.js declares `review`: the practice
 *                         view (practice/view.js), full screen over the shell; a topic or section id starts a deck on it
 *   #/kit                 authoring kit (pages/kit.js, loaded on demand, not linked)
 *   #/audit[/<lecture>]   layout audit for authors (pages/audit.js, on demand, not linked; report in window.__audit)
 * Each page renders into <main> and returns something with an optional destroy(); document.title follows.
 * Only the home is loaded up front. Every other page imports its module on demand, together with the stage
 * components (viz/index.js) and the web fonts (a Stage measures text; KaTeX's main faces are asked for too), behind a
 * loading line; once the home has rendered, the player is fetched in idle time so a lecture opens without waiting for
 * it. What a page waits for starts loading at once and side by side (prefetch): a lecture's own module and its clip
 * list (audio/index.json) with the player, the review's sections with the review, and on the first page all of it
 * while KaTeX and the tutor bridge are still being waited for.
 * The root element carries `data-page` (home, bank, review, lecture, kit, audit): app.css puts the menu pages (home,
 * bank and review) on the hub's graphite board, in the course's chalk color `course.color` (root variable --course-c).
 *
 * Shell API handed to pages as `shell`: setTop({ back: { href, label }?, title?, trail?: [{ href?, label }],
 * actions?: Node[] }). `trail` (menu pages) replaces the title with a path, linked where it has an href.
 *
 * Queued tutor checks (tutor/queue.js): on the private site the top bar carries a small status link to the bank,
 * before the page's own actions, while checks wait or have come back: "2 checks queued for the tutor", "Sending to
 * the tutor…", "2 checks came back" (short forms on phones). With a live bridge, the queue runner starts in idle
 * time (tutor/queue-mount.js startCourseQueue) and sends them one at a time.
 */
import { el, sleep, reducedMotion } from './core/dom.js';
import { inlineMath } from './core/mobject.js';
import { Store } from './progress/store.js';
import { getBridge } from './tutor/detect.js';
import { renderHome, allLectures } from './pages/home.js';
import { reviewTitle } from './pages/menu.js';
import { icon } from './player/icons.js';
import { onQueue, queueEntries, summarize, canQueue } from './tutor/queue.js';

/** The top bar's status of queued tutor checks: a link to the bank, hidden while there are none. */
function queueStatus(store, runner) {
  const link = el('a', { class: 'lx-queue', href: '#/bank', hidden: true });
  const paint = () => {
    const s = runner()?.status() ?? summarize(queueEntries(store), { now: Date.now() });
    const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
    let long = '';
    let short = '';
    let tone = '';
    if (s.sending) [long, short, tone] = ['Sending to the tutor\u2026', 'Sending\u2026', 'busy'];
    else if (s.returned) [long, short, tone] = [`${n(s.returned, 'check', 'checks')} came back`, `${s.returned} back`, 'back'];
    else if (s.queued) [long, short, tone] = [`${n(s.queued, 'check', 'checks')} queued for the tutor`, `${s.queued} queued`, 'queued'];
    link.hidden = !tone;
    if (!tone) return;
    const extra = s.returned && s.queued && !s.sending ? `, ${s.queued} still queued` : '';
    link.className = `lx-queue is-${tone}`;
    link.setAttribute('aria-label', `${long}${extra}. Open the problem bank`);
    link.title = `${long}${extra}: see them in the problem bank`;
    link.replaceChildren(
      tone === 'busy' ? el('span', { class: 'lx-queue-spin', 'aria-hidden': 'true' }) : el('span', { class: 'lx-queue-dot', 'aria-hidden': 'true' }),
      el('span', { class: 'lx-queue-long', text: long }),
      el('span', { class: 'lx-queue-short', text: short }),
    );
  };
  let raf = 0;
  const later = () => {
    if (!raf) raf = requestAnimationFrame(() => ((raf = 0), paint()));
  };
  onQueue(later);
  store.onChange(later);
  // a claim lapses on its own (another page went away mid-send): look again now and then while something waits
  setInterval(() => !link.hidden && paint(), 30 * 1000);
  paint();
  return link;
}

/** KaTeX is a deferred classic script, so it normally ran before this module; waits (≤ 5 s) when it is late. */
async function katexReady() {
  const t0 = performance.now();
  while (!globalThis.katex && performance.now() - t0 < 5000) await sleep(25);
}

// KaTeX's faces load only once math is laid out (font-display: block, so it stays invisible until then): the two
// that nearly all math uses are asked for up front
const KATEX_FACES = ['1em KaTeX_Main', 'italic 1em KaTeX_Math'];

/** The web fonts, at most 2.5 s: what a page with a Stage waits for before it lays out (and measures) text. */
function fontsReady() {
  const fonts = document.fonts;
  if (!fonts) return Promise.resolve();
  const katex = Promise.allSettled(KATEX_FACES.map((face) => fonts.load(face)));
  return Promise.race([katex.then(() => fonts.ready), sleep(2500)]).catch(() => {});
}

/** What every page but the home needs besides its own module: the stage components and the fonts. */
const stageReady = () => Promise.all([import('./viz/index.js'), fontsReady()]);

const whenIdle = (fn) => (globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 1000)))(fn);

/** The module of each page but the home (imported on demand; a second import of one is the same module). */
const PAGES = {
  lecture: () => import('./player/player.js'),
  bank: () => import('./pages/bank.js'),
  review: () => import('./pages/review.js'),
  kit: () => import('./pages/kit.js'),
  audit: () => import('./pages/audit.js'),
};

/**
 * Starts fetching what route `r` will wait for (its page module, the stage components and fonts; a lecture's own
 * module and its narration's clip list; the review's sections), so that all of it loads side by side instead of one
 * after the other. Errors surface where it is used.
 */
function prefetch(r, course, lectures) {
  const quiet = (p) => p?.catch(() => {});
  if (!PAGES[r.kind]) return;
  quiet(PAGES[r.kind]());
  quiet(stageReady());
  if (r.kind === 'review') for (const section of course.review?.sections ?? []) quiet(section.load());
  const entry = r.kind === 'lecture' ? lectures.find((l) => l.id === r.id) : null;
  if (!entry) return;
  quiet(entry.load());
  quiet(import('./player/narrator.js').then((m) => m.prefetchIndex()));
}

function parse(hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  if (parts[0] === 'l' && parts[1]) return { kind: 'lecture', id: parts[1], beat: parts[2] ?? null, step: /^\d+$/.test(parts[3] ?? '') ? Number(parts[3]) : null };
  if (parts[0] === 'u' && /^\d+$/.test(parts[1] ?? '')) return { kind: 'home', unit: Number(parts[1]) };
  if (parts[0] === 'bank') return { kind: 'bank' };
  if (parts[0] === 'review') return { kind: 'review', topic: parts[1] ?? null };
  if (parts[0] === 'kit') return { kind: 'kit' };
  if (parts[0] === 'audit') return { kind: 'audit', id: parts[1] ?? null };
  return { kind: 'home' };
}

export async function boot(course) {
  const app = document.getElementById('app') ?? document.body.appendChild(el('div', { id: 'app' }));
  app.replaceChildren(el('p', { class: 'lx-loading lx-boot', text: 'Loading…' }));
  const lectures = allLectures(course);
  // the first page's code loads while KaTeX and the tutor bridge are waited for
  prefetch(parse(location.hash), course, lectures);
  const bridgeReady = getBridge();
  await katexReady();
  const store = new Store(course.slug);
  const bridge = await bridgeReady;
  document.documentElement.classList.toggle('lx-private', Boolean(bridge));
  if (course.color) document.documentElement.style.setProperty('--course-c', course.color);
  // the browser's chrome follows the graphite board on the menu pages
  const boardTheme = el('meta', { name: 'theme-color', content: '#1e1f20' });

  // ---------- shell ----------
  const back = el('a', { class: 'lx-back', href: '../' });
  const title = el('span', { class: 'lx-top-title' });
  // the page's own actions, after the queued checks' status (private site only)
  const pageActions = el('span', { class: 'lx-top-page' });
  let runner = null;
  const actions = el('div', { class: 'lx-top-actions' }, canQueue() ? queueStatus(store, () => runner) : null, pageActions);
  const top = el('header', { class: 'lx-top' }, el('div', { class: 'lx-top-inner' }, back, title, actions));
  const main = el('main', { class: 'lx-main', id: 'lx-main', tabindex: '-1' });
  app.replaceChildren(top, main);

  const shell = {
    setTop({ back: to = null, title: text = '', trail = null, actions: nodes = [] } = {}) {
      const target = to ?? { href: '../', label: 'Learn' };
      back.href = target.href;
      back.innerHTML = `${icon.back}<span>${inlineMath(target.label)}</span>`;
      back.setAttribute('aria-label', `Back to ${target.label.replace(/\$/g, '')}`);
      if (trail) {
        title.replaceChildren(...trail.flatMap((c, i) => [
          i ? el('span', { class: 'lx-trail-sep', 'aria-hidden': 'true', text: '/' }) : null,
          c.href ? el('a', { href: c.href, html: inlineMath(c.label) }) : el('span', { 'aria-current': 'page', html: inlineMath(c.label) }),
        ].filter(Boolean)));
      } else title.innerHTML = text ? inlineMath(text) : '';
      pageActions.replaceChildren(...nodes);
    },
  };

  // ---------- router ----------
  let current = null; // { kind, id?, page }
  let token = 0;

  /**
   * Imports a page's module (with the stage components and the fonts) behind a loading line. Resolves to the module
   * with <main> emptied, or to null when another route started meanwhile or the load failed (an error shown).
   */
  async function loadPage(my, load) {
    main.replaceChildren(el('p', { class: 'lx-loading', text: 'Loading…' }));
    try {
      const [mod] = await Promise.all([load(), stageReady()]);
      if (my !== token) return null;
      main.replaceChildren();
      return mod;
    } catch (err) {
      console.error(err);
      if (my === token) {
        main.replaceChildren(
          el('div', { class: 'lx-error' },
            el('h1', { text: 'This page did not load' }),
            el('p', { text: 'Check your connection and reload the page.' }),
            el('a', { class: 'lx-btn', href: '#/', text: 'Back to the course' })),
        );
      }
      return null;
    }
  }

  async function route() {
    const r = parse(location.hash);
    if (r.kind === 'lecture' && current?.kind === 'lecture' && current.id === r.id && current.page) {
      current.page.openBeat(r.beat, r.step);
      return;
    }
    if (r.kind === 'home' && current?.kind === 'home' && current.page) {
      if (r.unit) current.page.showUnit(r.unit);
      else window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
      return;
    }
    const my = ++token;
    prefetch(r, course, lectures); // what the new page waits for, side by side
    try {
      current?.page?.destroy?.();
    } catch (err) {
      console.error(err);
    }
    current = null;
    main.replaceChildren();
    shell.setTop({});
    window.scrollTo(0, 0);
    document.documentElement.dataset.page = r.kind;
    if (r.kind === 'home' || r.kind === 'bank' || r.kind === 'review') document.head.prepend(boardTheme);
    else boardTheme.remove();

    if (r.kind === 'lecture') {
      const i = lectures.findIndex((l) => l.id === r.id);
      if (i < 0) {
        history.replaceState(history.state, '', '#/');
        return route();
      }
      const entry = lectures[i];
      document.title = `${entry.title.replace(/\$/g, '')} · ${course.title}`;
      shell.setTop({ back: { href: '#/', label: course.title }, title: entry.title });
      const mod = await loadPage(my, PAGES.lecture);
      if (!mod) return;
      const page = new mod.LecturePlayer(main, { course, entry, next: lectures[i + 1] ?? null, store, bridge, shell });
      current = { kind: 'lecture', id: r.id, page };
      await page.mount(r.beat, r.step);
      return;
    }
    if (r.kind === 'bank') {
      document.title = `Problem bank · ${course.title}`;
      shell.setTop({ trail: [{ href: '#/', label: course.title }, { label: 'Problem bank' }] });
      const mod = await loadPage(my, PAGES.bank);
      if (!mod) return;
      const root = el('article', { class: 'page lx-bank-page' });
      main.append(root);
      const out = mod.renderBank(root, { course, store, bridge });
      current = { kind: 'bank', page: { destroy: () => (out.destroy(), root.remove()) } };
      return;
    }
    if (r.kind === 'review') {
      if (!course.review?.sections?.length) {
        history.replaceState(history.state, '', '#/');
        return route();
      }
      const label = reviewTitle(course);
      document.title = `${label} · ${course.title}`;
      shell.setTop({ trail: [{ href: '#/', label: course.title }, { label }] });
      const mod = await loadPage(my, PAGES.review);
      if (!mod) return;
      const root = el('div', { class: 'lx-review-host' });
      main.append(root);
      current = { kind: 'review', page: { destroy: () => root.remove() } };
      const out = await mod.renderReview(root, { course, store, bridge, topic: r.topic });
      if (my === token) current.page = { destroy: () => (out.destroy(), root.remove()) };
      else out.destroy();
      return;
    }
    if (r.kind === 'kit') {
      document.title = `Kit · ${course.title}`;
      shell.setTop({ back: { href: '#/', label: course.title }, title: 'Authoring kit' });
      const mod = await loadPage(my, PAGES.kit);
      if (mod) current = { kind: 'kit', page: mod.renderKit(main, { course, store, bridge, shell }) };
      return;
    }
    if (r.kind === 'audit') {
      // dev tool, not linked from the UI: layout audit of every scene beat after every step
      document.title = `Audit · ${course.title}`;
      shell.setTop({ back: { href: '#/', label: course.title }, title: 'Layout audit' });
      const mod = await loadPage(my, PAGES.audit);
      if (mod) current = { kind: 'audit', page: mod.renderAudit(main, { course, lectureId: r.id, shell }) };
      return;
    }
    document.title = `${course.title} · Learn`;
    current = { kind: 'home', page: renderHome(main, { course, store, bridge, shell }) };
    if (r.unit) current.page.showUnit(r.unit, { instant: true });
  }

  addEventListener('hashchange', () => route().catch((err) => console.error(err)));
  await route();
  // most visits go on to a lecture: fetch the player while the learner reads the page
  whenIdle(() => Promise.all([PAGES.lecture(), stageReady()]).catch(() => {}));
  // tutor checks queued offline (here or on another device) go out one at a time, in the background
  if (bridge) {
    whenIdle(() => import('./tutor/queue-mount.js').then((m) => {
      runner = m.startCourseQueue({ course, store, bridge });
    }).catch((err) => console.error(err)));
  }
}
