import { h } from './dom.js';
import { figure } from './figure.js';
import { progress } from './progress.js';

/**
 * A guided lab exercise inside a chapter: one of the hub's lab calculators in a wide figure card, first with a
 * worked example on it, then "Your turn", checked live as the learner edits (lab/src/exercise.js has the spec).
 *
 *   labBeat(id, { title, prompt, tool, hide?, example, task? }) → <figure>, appended where the exercise belongs
 *     id      unique on the site ('rc.lab-tau'); the exercise's state is saved under it (progress.lab / saveLab)
 *     title   the figure title; prompt: what the tool is and why it is here (markdown with $math$)
 *
 * The lab (KaTeX, the lectern tokens and stage CSS, the tool) loads on first use, so a chapter without an exercise
 * pays nothing. The tokens go in before the site's stylesheet, so the site's own colours win; the lab-only ones are
 * pinned to their light values in styles.css (.lab-host), because this site has no dark mode.
 */
const HUB = new URL('../../../', import.meta.url);

let deps = null;
function loadDeps() {
  deps ??= new Promise((resolve) => {
    const first = document.head.querySelector('link[rel="stylesheet"]');
    for (const path of ['lectern/vendor/katex/katex.min.css', 'lectern/css/tokens.css', 'lectern/css/stage.css']) {
      document.head.insertBefore(h('link', { rel: 'stylesheet', href: new URL(path, HUB).href }), first);
    }
    if (globalThis.katex) return resolve();
    // markdown in the exercise renders as soon as it mounts, so KaTeX has to be there first
    document.head.append(h('script', { src: new URL('lectern/vendor/katex/katex.min.js', HUB).href, onload: resolve, onerror: resolve }));
  }).then(() => Promise.all([import('../../../lab/src/exercise.js'), import('../../../lectern/src/core/md.js')]));
  return deps;
}

export function labBeat(id, spec) {
  const status = h('span', { class: 'tg', hidden: true });
  const lead = h('div', { class: 'lab-lead' });
  const host = h('div', { class: 'lab-host' }, h('p', { class: 'lab-loading', text: 'Loading the calculator\u2026' }));
  const fig = figure(
    {
      title: spec.title,
      wide: true,
      tools: [status, h('a', { class: 'btn ghost small', href: new URL(`lab/#/t/${spec.tool}`, HUB).href, target: '_blank', rel: 'noopener', text: 'Open in the lab' })],
    },
    lead,
    host,
  );

  loadDeps()
    .then(([{ labExercise }, { md }]) => {
      if (!fig.isConnected) return; // the chapter was left before the lab arrived
      lead.innerHTML = md(spec.prompt ?? '');
      host.replaceChildren();
      const ex = labExercise(host, spec, {
        saved: progress.lab(id),
        onSave: (state) => progress.saveLab(id, state),
        onStatus: (text, tone) => {
          status.hidden = !text;
          status.textContent = text;
          status.className = `tg tg-${tone === 'ok' ? 'green' : 'yellow'}`;
        },
      });
      // the router replaces the article on every route: drop the tool (and any animation it runs) with it
      const leave = () =>
        setTimeout(() => {
          if (fig.isConnected) return;
          removeEventListener('hashchange', leave);
          ex.destroy();
        });
      addEventListener('hashchange', leave);
    })
    .catch((err) => {
      console.error(err);
      host.replaceChildren(h('p', { class: 'lab-loading', text: 'The calculator could not be loaded.' }));
    });
  return fig;
}
