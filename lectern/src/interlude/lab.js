/**
 * "Try it in the lab": one of the hub's lab calculators inside the lecture, as a guided exercise. The card shows
 * the beat's prompt (what the tool is and why it is here); lab/src/exercise.js does the rest: a worked example on
 * the tool (steps with notes, "Next" loads each), then "Your turn" with a live check, Hint and "Show me".
 *
 *   renderLab(beat, ctx) → { node, ready, destroy }
 *
 * The lab lives next to lectern in the hub (`<hub>/lab/`), loaded on demand; served without it, the card says so
 * and the lecture can go on. Beat shape: CONTRACT.md (`kind: 'lab'`).
 *
 * Store: `lab:<lecture>/<beat>` { phase, step, values, params, ok, revealed, hint, edited } (the learner's own
 * values restore on reload). Progress: store.mark(id, true) when the check passes live, store.mark(id, false) when
 * "Show me" is used before solving. ready: solved, revealed, no task (explore only), or the lab failed to load.
 * ctx.onDone() on a live completion only (solved or shown).
 */
import { el, svg } from '../core/dom.js';
import { makeCard, deferred, ids } from './common.js';

const LAB = new URL('../../../lab/src/exercise.js', import.meta.url).href;
const FLASK = 'M9 3h6M10 3v6l-5.5 9.5A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3M7.5 15h9';

export function renderLab(beat, ctx) {
  const I = ids(ctx, beat);
  const key = `lab:${I.key}`;
  const card = makeCard(beat, 'lab');
  // the kind chip: the lab's flask and its name
  card.head.querySelector('.ix-kind')?.replaceChildren(
    svg('svg', { class: 'ix-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, svg('path', { d: FLASK })),
    el('span', { text: 'Lab' }),
  );
  const ready = deferred();
  const host = el('div', { class: 'ix-lab-host' }, el('p', { class: 'ix-lab-loading', text: 'Loading the calculator\u2026' }));
  card.body.append(host);

  let solved = Boolean(ctx.store.get(key)?.ok);
  let ex = null;
  let gone = false;
  import(LAB)
    .then(({ labExercise }) => {
      if (gone) return;
      host.replaceChildren();
      ex = labExercise(host, beat, {
        saved: ctx.store.get(key),
        onSave: (state) => ctx.store.put(key, state),
        onStatus: (text, tone) => card.setStatus(text, tone),
        onSolved: () => {
          solved = true;
          ctx.store.mark(I.id, true);
          if (ready.resolve()) ctx.onDone?.();
        },
        onReveal: () => {
          if (!solved) ctx.store.mark(I.id, false);
          if (ready.resolve()) ctx.onDone?.();
        },
      });
      ex.ready.then(() => ready.resolve());
    })
    .catch((err) => {
      console.warn('lectern: the lab could not be loaded', err);
      host.replaceChildren();
      card.feedback.show('info', 'The calculator for this exercise could not be loaded here (the lab is part of the full site). Continue when you are ready.', { animate: false });
      ready.resolve();
    });

  const node = el('div', { class: 'ix-wrap' }, card.node);
  return {
    node,
    ready: ready.promise,
    destroy() {
      gone = true;
      ex?.destroy();
      card.destroy();
    },
  };
}
