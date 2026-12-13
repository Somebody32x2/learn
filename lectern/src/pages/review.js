/**
 * #/review, #/review/<topic or section>: the course's final review in the practice view (practice/view.js), full
 * screen over the course shell. The course declares it in course.js `review` (CONTRACT.md "Review"); practice/beats.js
 * turns its sections into a bank. Written problems and explain-backs render as the interludes themselves (tutor
 * grading and explain-back in private mode, Work on paper), with their answers under `wo:` / `cp:review/…` as before.
 *
 *   renderReview(root, { course, store, bridge, topic }) → Promise<{ destroy() }>
 *
 * A topic or section in the route starts a deck on it; the hash then drops it (#/review), so a reload keeps whatever
 * the learner picked in the view since.
 */
import { el } from '../core/dom.js';
import { figureView } from '../interlude/common.js';
import { renderInterlude } from '../interlude/index.js';
import { loadCourseBank } from '../practice/beats.js';
import { openPractice } from '../practice/view.js';

const stageFigure = (host, fn, label) => {
  const view = figureView(fn, label || 'Figure');
  host.append(view.node);
  return view;
};

export async function renderReview(root, { course, store, bridge = null, topic = null }) {
  root.replaceChildren(el('p', { class: 'lx-loading', text: 'Loading the review…' }));
  let bank;
  try {
    bank = await loadCourseBank(course, { stageFigure });
  } catch (err) {
    console.error(err);
    root.replaceChildren(el('div', { class: 'lx-error' }, el('h1', { text: 'The review did not load' }), el('p', { text: 'Check your connection and reload the page.' })));
    return { destroy() {} };
  }
  if (!root.isConnected) return { destroy() {} };
  const view = await openPractice(root, {
    bank,
    store,
    topic,
    exit: { href: '#/', label: course.title },
    bridge,
    interlude: { render: renderInterlude, ctx: { store, course, bridge } },
  });
  if (topic) history.replaceState(history.state, '', '#/review');
  return view;
}
