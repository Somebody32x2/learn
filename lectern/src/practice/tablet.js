/**
 * The practice view on a tablet (practice/view.js), laid out as the tablet's Desk page (desk/) is: the question in the
 * desk's header at the top (interlude/desk-head.js: short by default, folds to its top line, a grip to resize it, both
 * kept on this device), its answers in a column beside it (choices, inputs, Check, the tutor), and below it the
 * question's paper filling the rest of the screen, the question and its figures printed on it, ready to write on. The
 * header's top line holds the close link, where the question is in the deck and how it went, the score (the exam's
 * timer), the panel's buttons (Topics, Performance, Guide: a drawer, closed at first), Finish (exam), Previous and
 * Next; More like this sits under the answers. The results show under the top line instead of the paper.
 *
 * The page is the desk itself here (paper.js deskHere): every question's paper shows in this view, never on the
 * tutor's desk, so the tablet is not sent to desk/ by its own questions. Nor by the laptop's: the tutor's state shim
 * knows the view's addresses (a fresh load stays), and while the view is open the page says so too
 * (`data-desk-hold` on <html>).
 *
 * A tablet: the Learn app (UA `LearnApp/`) or a touch-only device (coarse pointer, no hover) whose screen is at least
 * 600 CSS px on its short side (not a phone, even in landscape; the screen, not the viewport, so the keyboard opening
 * changes nothing), while the view is at least 700 px wide (split screen narrower: the phone layout). Laptops and
 * phones keep the usual layout.
 *
 *   tabletDevice() → boolean
 *   const tablet = tabletLayout(root, { onSwitch })   root: the view's `.pv`; onSwitch(): the layout changed (show
 *                                                     the question again)
 *   tablet.active             the desk layout is on
 *   await tablet.ready()      before the first question (loads the paper when the layout is on)
 *   tablet.cardOpts()         renderCard options: every card's paper on this desk, choices answered with Check
 *   tablet.shown(card | null) after the view showed a question (its card) or the results (null)
 *   tablet.paint(card)        after the view painted: the header's line says how the question went
 *   tablet.destroy()
 */
import { el } from '../core/dom.js';
import { deskHead, deskGrip } from '../interlude/desk-head.js';

const PAPER = () => import('../interlude/paper.js');
/** A card's question (to the header's left); the rest of it is how it is answered (to the right). */
const QUESTION = '.ix-head, .ix-title, .pv-figure, .ix-figure, .ix-prompt';

export function tabletDevice() {
  if (typeof matchMedia !== 'function' || typeof screen === 'undefined') return false;
  const touch = /LearnApp\//.test(navigator.userAgent) || matchMedia('(pointer: coarse) and (hover: none)').matches;
  return touch && Math.min(screen.width, screen.height) >= 600;
}

export function tabletLayout(root, { onSwitch }) {
  const roomy = matchMedia('(min-width: 700px)');
  const device = tabletDevice();
  const q = (sel) => root.querySelector(sel);
  const main = q('.pv-main');
  const col = q('.pv-col');
  const where = q('.pv-where');
  const cardHost = q('.pv-card-host');
  const lead = [q('.pv-exit')];
  const end = ['.pv-status', '.pv-tools', '.pv-finish', '.pv-prev', '.pv-next'].map(q);
  const more = ['.pv-more', '.pv-more5'].map(q);

  const head = deskHead();
  const box = el('div', { class: 'pv-dk-box' }, head.node);
  const headRow = el('div', { class: 'pv-dk-head' }, box);
  const paperHost = el('div', { class: 'pv-dk-paper' });
  const moreRow = el('div', { class: 'pv-dk-more' });
  const stage = el('div', { class: 'pv-dk-stage' }, paperHost);
  const wrap = el('div', { class: 'pv-dk' }, headRow, stage);

  let active = false;
  let paper = null; // paper.js, once loaded
  let here = null; // this page as the desk (paper.js deskHere)
  let grip = null;
  let moved = []; // [node, parent, next sibling] of the view's nodes moved into the layout, in order

  const hold = document.documentElement;
  hold.setAttribute('data-desk-hold', '');

  function move(node, parent, before = null) {
    if (!node) return;
    moved.push([node, node.parentNode, node.nextSibling]);
    parent.insertBefore(node, before);
  }
  /** Every moved node back where it was, the last moved first. */
  function restore() {
    for (const [node, parent, next] of moved.reverse()) {
      if (!parent) node.remove();
      else parent.insertBefore(node, next?.parentNode === parent ? next : null);
    }
    moved = [];
  }

  function enter() {
    active = true;
    root.classList.add('is-desk');
    const top = head.node.querySelector('.dk-top');
    const toggle = top.querySelector('.dk-toggle');
    for (const n of lead) move(n, top, toggle);
    for (const n of end) move(n, top);
    move(where, head.from);
    for (const n of more) move(n, moreRow);
    move(col, stage);
    move(wrap, main);
    grip = deskGrip(box, headRow);
    here = paper.deskHere(paperHost);
  }

  function leave() {
    active = false;
    here?.close();
    here = null;
    grip?.destroy();
    grip = null;
    toResults();
    moreRow.remove();
    restore();
    root.classList.remove('is-desk', 'is-desk-results');
  }

  /** The card host back under the top line, for the results (the header has no body then). */
  function toResults() {
    head.setBody(null);
    cardHost.classList.remove('dk-body');
    cardHost.hidden = false;
    col.append(cardHost);
  }

  /**
   * The card's question into one column, how it is answered into the other (a written problem's parts split too). An
   * interlude (a workout, an explain-back) is a wrapper around its card: the card is split, and the wrapper's other
   * parts (the paper and tutor tools under it) go with the answers.
   */
  function split(wrapper) {
    const node = wrapper.classList.contains('ix-card') ? wrapper : wrapper.querySelector(':scope > .ix-card') ?? wrapper;
    const question = el('div', { class: 'dk-prompt pv-dk-q' });
    const answers = el('div', { class: 'dk-answers pv-dk-a' });
    for (const child of [...node.children]) {
      if (child.matches(QUESTION)) question.append(child);
      else if (child.matches('.pv-parts')) {
        // parts written on paper belong to the problem; parts checked here (inputs, options) to its answers
        const onPaper = [...child.children].filter((p) => !p.classList.contains('pv-part-ask'));
        if (onPaper.length) question.append(el('div', { class: 'pv-parts' }, onPaper));
        if (child.childElementCount) answers.append(child);
        else child.remove();
      } else answers.append(child);
    }
    for (const extra of [...wrapper.children]) if (extra !== node) answers.append(extra);
    answers.append(moreRow);
    node.classList.add('dk-cols');
    node.append(question, answers);
  }

  function shown(card) {
    if (!active) return;
    // the paper of the question before goes; this card's comes as it puts it on the desk (practice/tutor.js)
    here.clear();
    box.scrollTop = 0;
    root.classList.toggle('is-desk-results', !card);
    if (!card) toResults();
    else {
      split(card.node);
      head.setBody(cardHost);
    }
    paint(card);
  }

  function paint(card) {
    if (!active) return;
    const status = card?.node.querySelector('.ix-status');
    const text = status && !status.hidden ? status.textContent : '';
    const tone = /\bis-(ok|bad)\b/.exec(status?.className ?? '')?.[1];
    head.sum.textContent = text;
    head.sum.className = `dk-sum${text && tone ? ` is-${tone}` : ''}`;
  }

  const want = () => device && roomy.matches;
  async function update() {
    if (want() === active) return;
    if (want()) {
      paper ??= await PAPER();
      if (!want() || active || !root.isConnected) return;
      enter();
    } else leave();
    onSwitch();
  }
  roomy.addEventListener('change', update);

  return {
    get active() {
      return active;
    },
    async ready() {
      if (!want()) return;
      paper ??= await PAPER();
      if (want() && !active) enter();
    },
    cardOpts: () => (active ? { desk: true, confirm: true } : {}),
    shown,
    paint,
    destroy() {
      roomy.removeEventListener('change', update);
      here?.close();
      here = null;
      hold.removeAttribute('data-desk-hold');
    },
  };
}
