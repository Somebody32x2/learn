/**
 * A problem's material for its paper: the question, its figure and its options as one HTML string, which the ink
 * library prints at the top of the paper's first page (paper.js `material`) and the desk prints on the tablet's.
 *
 *   materialHtml({ title, prompt, figure, choices, note }) → string
 *     title: HTML (one line); prompt: HTML string or a Node (its rendered contents: KaTeX, code, tables);
 *     figure: the Node holding the figure as drawn (a lectern Stage, a site's SVG scene, a canvas), or null;
 *     choices: [{ letter, html }] (the options in the order shown); note: a small line under them
 *
 * The figure is a snapshot of what is on screen: a lectern Stage keeps its colors as theme variables (so it follows
 * the paper's theme wherever it is shown) and is re-scaled to the material's width; any other SVG gets its computed
 * styles inlined (it needs none of its site's CSS on the desk) and sits on a white card, legible in either theme; a
 * canvas becomes an image; buttons are left out. Class names: `ix-mat` (interlude.css).
 */
import { el } from '../core/dom.js';

/** The width a figure gets inside the material (paper.js lays the material out 560 px wide, padding inside). */
export const FIGURE_W = 480;
const STAGE_W = 960;
const SVG_PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'color', 'visibility', 'display', 'paint-order', 'marker-end', 'marker-start'];

function snapshot(node) {
  const clone = node.cloneNode(true);
  const from = [node, ...node.querySelectorAll('*')];
  const to = [clone, ...clone.querySelectorAll('*')];
  let frozen = false;
  from.forEach((a, i) => {
    const b = to[i];
    if (!b) return;
    if (a.classList?.contains('lx-stage-inner')) b.style.transform = `scale(${FIGURE_W / STAGE_W})`;
    else if (a instanceof HTMLCanvasElement) {
      try {
        b.replaceWith(el('img', { src: a.toDataURL('image/png'), alt: '', style: { width: '100%', display: 'block' } }));
      } catch {
        b.remove();
      }
    } else if (a instanceof SVGElement && !a.closest('.lx-stage')) {
      const cs = getComputedStyle(a);
      b.setAttribute('style', `${SVG_PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';')};${b.getAttribute('style') ?? ''}`);
      frozen = true;
    }
    if (b.removeAttribute) {
      b.removeAttribute('id');
      b.removeAttribute('tabindex');
    }
  });
  // markers and gradients are referenced by id inside SVGs: keep those ids
  for (const [i, a] of from.entries()) if (a.id && a.closest?.('svg') && to[i]) to[i].id = a.id;
  // a figure's own controls (enlarge, step) mean nothing on paper
  for (const b of clone.querySelectorAll('button')) b.remove();
  return { node: clone, frozen };
}

export function materialHtml({ title = '', prompt = '', figure = null, choices = [], note = '' } = {}) {
  const shot = figure && figure.isConnected && figure.childElementCount ? snapshot(figure) : null;
  const root = el('div', { class: 'ix-mat' },
    title && el('div', { class: 'ix-mat-title', html: title }),
    el('div', { class: 'ix-mat-prompt', html: typeof prompt === 'string' ? prompt : prompt?.innerHTML ?? '' }),
    shot && el('div', { class: ['ix-mat-fig', shot.frozen && 'is-print'], style: { width: `${FIGURE_W}px` } }, shot.node),
    choices.length > 0 && el('ol', { class: 'ix-mat-choices' }, choices.map((c) => el('li', {}, el('b', { text: c.letter }), el('span', { html: c.html })))),
    note && el('p', { class: 'ix-mat-note', text: note }));
  return root.outerHTML;
}
