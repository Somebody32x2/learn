/**
 * A problem's material for its paper: the question, its figure and its options as one HTML string, which the ink
 * library prints at the top of the paper's first page (paper.js `material`) and the desk prints on the tablet's.
 *
 *   materialHtml({ title, prompt, figure, choices, note }) → string
 *   portableHtml(node) → string   a node's HTML that keeps its layout without its site's CSS (also the desk's header)
 *     title: HTML (one line); prompt: HTML string or a Node (its rendered contents: KaTeX, code, tables), copied with
 *     its layout (portableHtml: lines, whitespace, monospace, a listing's font size), since the desk has no site CSS;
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

/** What lays text out, copied from the page where the HTML is shown (its site's CSS) onto a copy that has none. */
const TEXT_PROPS = ['display', 'white-space', 'font-family', 'font-weight', 'font-style', 'text-align', 'tab-size', 'text-decoration-line'];
/** The material's text width for a code listing (560 px laid out, the material's and the block's padding). */
const CODE_W = 470;
const CODE_MAX = 12.5;
const CODE_MIN = 7.5;

/**
 * A node's HTML that keeps its layout without its site's CSS (the desk, the paper): block lines stay lines, `pre`
 * keeps its whitespace and monospace font (a site's listing whose lines are `display: block` spans, say), and a code
 * listing gets a font size at which its longest line fits the material without wrapping. Colors are left to the
 * paper's theme. A string is returned as is; a node not in the document as its plain HTML.
 */
export function portableHtml(node) {
  if (!node || typeof node === 'string') return node ?? '';
  if (!node.isConnected) return node.innerHTML;
  const clone = node.cloneNode(true);
  const from = [...node.querySelectorAll('*')];
  const to = [...clone.querySelectorAll('*')];
  from.forEach((a, i) => {
    const b = to[i];
    if (!b || a instanceof SVGElement || a.closest('.katex')) return;
    const cs = getComputedStyle(a);
    const style = TEXT_PROPS.map((p) => [p, cs.getPropertyValue(p)]).filter(([p, v]) => v && !(p === 'display' && v === 'inline')).map(([p, v]) => `${p}:${v}`);
    if (cs.position === 'absolute' || cs.position === 'fixed') style.push('display:none');
    if (a.matches('pre')) {
      const lines = (a.innerText || a.textContent).replace(/\n$/, '').split('\n');
      const longest = Math.max(1, ...lines.map((l) => l.replace(/\t/g, '    ').length));
      const size = Math.max(CODE_MIN, Math.min(CODE_MAX, CODE_W / (longest * 0.6)));
      style.push('white-space:pre', `font-size:${size.toFixed(2)}px`, 'line-height:1.4', 'overflow:hidden');
    }
    b.setAttribute('style', `${style.join(';')};${b.getAttribute('style') ?? ''}`);
    b.removeAttribute('id');
  });
  for (const b of clone.querySelectorAll('button')) b.remove();
  return clone.innerHTML;
}

export function materialHtml({ title = '', prompt = '', figure = null, choices = [], note = '' } = {}) {
  const shot = figure && figure.isConnected && figure.childElementCount ? snapshot(figure) : null;
  const root = el('div', { class: 'ix-mat' },
    title && el('div', { class: 'ix-mat-title', html: title }),
    el('div', { class: 'ix-mat-prompt', html: portableHtml(prompt) }),
    shot && el('div', { class: ['ix-mat-fig', shot.frozen && 'is-print'], style: { width: `${FIGURE_W}px` } }, shot.node),
    choices.length > 0 && el('ol', { class: 'ix-mat-choices' }, choices.map((c) => el('li', {}, el('b', { text: c.letter }), el('span', { html: c.html })))),
    note && el('p', { class: 'ix-mat-note', text: note }));
  return root.outerHTML;
}
