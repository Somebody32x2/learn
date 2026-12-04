import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented } from '../../../shared/ui/figure.js';
import { runLists, listFrame, listFrames } from '../model/lists.js';
import { run, forestFrame, runFrames, maxHeight } from '../model/union-find.js';

const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);

const MODES = {
  lists: { label: 'Sequences' },
  naive: { label: 'Trees, naive', bySize: false, compress: false },
  size: { label: 'Trees, by size', bySize: true, compress: false },
  both: { label: 'By size + compression', bySize: true, compress: true },
};

const START = [
  ['union', 0, 1],
  ['union', 2, 3],
  ['union', 1, 3],
];

function sandbox() {
  let mode = 'both';
  let n = 10;
  let ops = [];
  const host = h('div');
  const msg = h('div', { class: 'lab-msg', 'aria-live': 'polite' });
  const log = h('p', { class: 'lab-msg' });
  const field = (label, placeholder) =>
    h('input', { class: 'key-input', type: 'text', inputmode: 'numeric', placeholder, 'aria-label': label, onkeydown: (e) => e.key === 'Enter' && add('union') });
  const inA = field('First element', 'p, e.g. 4');
  const inB = field('Second element (union only)', 'q, e.g. 7');
  const player = new Player(host, { frames: [{ items: [], links: [] }], view: { height: 420 } });

  /** The state after every op so far, as one frame in the current mode. */
  function still(caption) {
    if (mode === 'lists') return listFrame(runLists(n, ops), { caption });
    const m = MODES[mode];
    const r = run(n, ops, m);
    return forestFrame(r, { sizes: m.bySize, caption, badge: `height ${maxHeight(r.parent)}` });
  }
  /** Frames for the last op, from the state before it. */
  function lastFrames() {
    const start = ops.length - 1;
    const intro = `Before ${opText(ops.at(-1))}.`;
    if (mode === 'lists') return listFrames(n, ops, { start, intro });
    const m = MODES[mode];
    return runFrames(n, ops, { bySize: m.bySize, compress: m.compress, start, intro });
  }
  function show() {
    log.innerHTML = ops.length ? `So far: makeCluster(0) \u2026 makeCluster(${n - 1}), ${ops.map(opText).join(', ')}.` : `So far: makeCluster(0) \u2026 makeCluster(${n - 1}).`;
    player.load(ops.length ? lastFrames() : [still(`${n} one-element clusters. Type positions and press union or find; each operation plays step by step.`)]);
  }
  function reset(start) {
    ops = start.filter((op) => op.slice(1).every((x) => x < n));
    msg.textContent = '';
    show();
  }
  function read(input) {
    const t = input.value.trim();
    const x = Number(t);
    return t !== '' && Number.isInteger(x) && x >= 0 && x < n ? x : null;
  }
  function add(kind) {
    const a = read(inA);
    const b = read(inB);
    msg.textContent = '';
    if (a == null || (kind === 'union' && b == null)) return void (msg.textContent = `Type ${kind === 'union' ? 'two positions' : 'a position'} from 0 to ${n - 1}.`);
    if (ops.length >= 40) return void (msg.textContent = 'This demo keeps 40 operations. Reset to start over.');
    ops.push(kind === 'find' ? ['find', a] : ['union', a, b]);
    show();
  }
  function random() {
    const a = Math.floor(Math.random() * n);
    let b = Math.floor(Math.random() * (n - 1));
    if (b >= a) b++;
    inA.value = String(a);
    inB.value = String(b);
    add('union');
  }
  reset(START);

  return figure(
    {
      title: 'Try it',
      wide: true,
      tools: [
        segmented(Object.entries(MODES).map(([value, m]) => ({ value, label: m.label })), mode, (v) => ((mode = v), show()), { label: 'Structure' }),
        segmented([8, 10, 16].map((k) => ({ value: String(k), label: `n = ${k}` })), String(n), (v) => ((n = Number(v)), reset([])), { label: 'Elements' }),
      ],
      note: 'Switch the structure at any time: the same operations replay on it, so you can compare leaders, moves and heights. Before you step, predict which list moves or which root goes under, and which pointers a find compresses.',
    },
    h('div', { class: 'lab-form' },
      inA,
      inB,
      h('button', { class: 'btn small', text: 'union', onclick: () => add('union') }),
      h('button', { class: 'btn small ghost', text: 'find', title: 'find the first position', onclick: () => add('find') }),
      h('button', { class: 'btn small ghost', text: 'Random union', onclick: random }),
      h('button', { class: 'btn small ghost', text: 'Reset', onclick: () => reset([]) }),
    ),
    msg,
    host,
    log,
  );
}

export default {
  id: 'sandbox',
  title: 'Sandbox',
  blurb: 'Your own operations on sequences or on trees, with or without the two heuristics: predict each leader, each move and each pointer, then step through.',
  render(root) {
    root.append(
      p('Every structure from this topic on the same operations. A few experiments worth running:'),
      h('ul', { class: 'reveal' },
        h('li', { html: 'With <b>Trees, naive</b>, union(0, 1), union(1, 2), union(2, 3), \u2026 builds a chain. Switch to <b>Trees, by size</b>: the same unions give height 1.' }),
        h('li', { html: 'With <b>Sequences</b>, union equal pairs, then pairs of pairs (as in the 16-element tree figure). Count how often position 0 moves: log<sub>2</sub> n times at most.' }),
        h('li', { html: 'With <b>By size + compression</b>, build a tall tree, then find its deepest element twice: the second find takes one hop.' }),
      ),
    );
    root.append(sandbox());
  },
};
