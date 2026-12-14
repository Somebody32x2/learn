/**
 * The desk's header, shared by the tablet's Desk page (desk/desk.js) and the practice view on a tablet
 * (practice/tablet.js): a top line and the problem under it, folded to that one line or open, and the grip that sets
 * how tall it is open. Styles: css/desk-head.css (`dk-` classes). Both choices are this device's and shared by every
 * desk header: folded or open in localStorage `desk.head`, the height in `desk.head.height`.
 *
 *   const head = deskHead({ start, end })
 *       the header: `.dk-head` > `.dk-top` (start nodes, the toggle: a chevron, `from` and `sum`, then end nodes)
 *       and its body (`.dk-body`, hidden while folded). The toggle folds and opens it.
 *   head.node, head.from, head.sum      the header; the toggle's two texts (where the problem is from, its state)
 *   head.body                           the body now (an empty `.dk-body` at first: fill it, or setBody)
 *   head.setBody(node | null)           another body (it gets `.dk-body`); null: an empty one
 *   head.open, head.setOpen(on)
 *
 *   const grip = deskGrip(box, anchor)  the grip on `anchor`'s lower edge: dragging it sets `box`'s height (between a
 *       line and three quarters of the screen; `--dk-h` and `.dk-sized` on the box, which the host's CSS applies while
 *       the header is open), kept on this device; a double tap goes back to the short default; arrow keys step it.
 *   grip.node, grip.destroy()
 */
import { el } from '../core/dom.js';
import { icon } from './common.js';

const HEAD_KEY = 'desk.head';
const HEIGHT_KEY = 'desk.head.height';
const MIN_HEIGHT = 72; // px: the toggle line and a line of the problem
const DOUBLE_TAP_MS = 350;

export function deskHead({ start = [], end = [] } = {}) {
  let open = localStorage.getItem(HEAD_KEY) !== 'closed';
  const sum = el('span', { class: 'dk-sum' });
  const from = el('span', { class: 'dk-from' });
  const toggle = el('button', { type: 'button', class: 'dk-toggle', 'aria-expanded': String(open), onclick: () => setOpen(!open) },
    icon('next', 'ix-icon dk-chevron'), from, sum);
  let body = el('div', { class: 'dk-body', hidden: !open });
  const node = el('div', { class: ['dk-head', open ? 'is-open' : 'is-closed'] }, el('div', { class: 'dk-top' }, start, toggle, end), body);

  function setOpen(on) {
    open = on;
    localStorage.setItem(HEAD_KEY, on ? 'open' : 'closed');
    toggle.setAttribute('aria-expanded', String(on));
    body.hidden = !on;
    node.classList.toggle('is-open', on);
    node.classList.toggle('is-closed', !on);
  }

  return {
    node,
    from,
    sum,
    get body() {
      return body;
    },
    setBody(next) {
      const fresh = next ?? el('div');
      fresh.classList.add('dk-body');
      fresh.hidden = !open;
      if (fresh !== body) body.replaceWith(fresh);
      body = fresh;
    },
    get open() {
      return open;
    },
    setOpen,
  };
}

export function deskGrip(box, anchor) {
  const set = (h) => {
    const v = Math.round(Math.min(innerHeight * 0.75, Math.max(MIN_HEIGHT, h)));
    box.style.setProperty('--dk-h', `${v}px`);
    box.classList.add('dk-sized');
    return v;
  };
  const keep = (v) => localStorage.setItem(HEIGHT_KEY, String(v));
  const saved = Number(localStorage.getItem(HEIGHT_KEY));
  if (saved > 0) set(saved);
  const grip = el('div', { class: 'dk-grip', role: 'separator', 'aria-orientation': 'horizontal', 'aria-label': 'Header height: drag to resize, double tap to reset', tabindex: '0' });
  let drag = null; // { y, h, v }
  let tapped = 0; // when the last press that didn't drag ended (two quick ones reset the height)
  const reset = () => {
    box.style.removeProperty('--dk-h');
    box.classList.remove('dk-sized');
    localStorage.removeItem(HEIGHT_KEY);
  };
  grip.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    try {
      grip.setPointerCapture(e.pointerId);
    } catch {
      // the pointer is already gone (lifted before this ran): the press is still taken
    }
    drag = { y: e.clientY, h: box.getBoundingClientRect().height, v: null, was: box.style.getPropertyValue('--dk-h') };
    grip.classList.add('is-drag');
  });
  grip.addEventListener('pointermove', (e) => {
    if (drag) drag.v = set(drag.h + e.clientY - drag.y);
  });
  const end = (e) => {
    if (!drag) return;
    const moved = drag.v !== null && Math.abs(e.clientY - drag.y) > 6;
    if (moved) keep(drag.v);
    else if (drag.v !== null) {
      // a press that hardly moved leaves the height as it was
      if (drag.was) box.style.setProperty('--dk-h', drag.was);
      else reset();
    }
    drag = null;
    grip.classList.remove('is-drag');
    if (moved || e.type === 'pointercancel') {
      tapped = 0;
      return;
    }
    if (e.timeStamp - tapped < DOUBLE_TAP_MS) {
      tapped = 0;
      reset();
    } else tapped = e.timeStamp;
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  grip.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowDown' ? 24 : e.key === 'ArrowUp' ? -24 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    keep(set(box.getBoundingClientRect().height + d));
  });
  anchor.append(grip);
  return { node: grip, destroy: () => grip.remove() };
}
