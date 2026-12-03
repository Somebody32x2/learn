import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { fromKeys, isHeap, downheap, parent, keysOf } from '../model/heap.js';
import { heapify, insertAll, sumHeights, sumDepths, boundFrame } from '../model/bottomup.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const tuple = (keys) => `(${keys.join(', ')})`;

/** The running example: 15 keys in no particular order, so the tree has three full levels below the root. */
const KEYS = [16, 9, 21, 4, 13, 18, 2, 11, 7, 25, 6, 14, 3, 20, 10];
const DECREASING = Array.from({ length: 15 }, (_, i) => 30 - 2 * i);

/* ---------- figure: heapify step by step ---------- */

function buildFigure() {
  let keys = KEYS;
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Bottom-up construction: downheap from the last internal node back to the root',
      wide: true,
      tools: [segmented([{ value: 'mixed', label: 'Mixed keys' }, { value: 'dec', label: 'Decreasing keys' }], 'mixed', (v) => ((keys = v === 'dec' ? DECREASING : KEYS), player.load(heapify(keys).frames)), { label: 'Input' })],
      note: 'Faded: positions whose turn has not come yet. Dark: the key being sunk; outlined: the smaller child it is compared with; green: where it stops.',
    },
    host,
  );
  player = new Player(host, { frames: heapify(keys).frames, view: { height: 420 } });
  return fig;
}

/* ---------- figure: heights versus depths ---------- */

function boundFigure() {
  const n = KEYS.length;
  const stage = h('div', { class: 'stage' });
  const frames = { heights: boundFrame(n, 'heights'), depths: boundFrame(n, 'depths') };
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const view = new Scene(stage, { height: 280, bounds: Scene.measureAll(Object.values(frames)) });
  const show = (mode) => {
    view.show(frames[mode]);
    say.innerHTML = frames[mode].caption;
  };
  show('heights');
  return figure(
    {
      title: 'Most swaps per node: bottom-up versus n inserts',
      wide: true,
      tools: [segmented([{ value: 'heights', label: 'Bottom-up: heights' }, { value: 'depths', label: 'n inserts: depths' }], 'heights', show, { label: 'Method' })],
    },
    stage,
    say,
  );
}

/* ---------- the cost table ---------- */

const SIZES = [15, 100, 1000, 2 ** 16 - 1];

function costTable() {
  const rows = SIZES.map((n) => `<tr><td class="mono">${n}</td><td class="mono">${sumHeights(n)}</td><td class="mono">${sumDepths(n)}</td></tr>`);
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>n</th><th>Bottom-up, worst-case swaps</th><th>n inserts, worst-case swaps</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/** Top-down (downheap at 0, 1, 2, ...) on the example: the subtrees are not heaps yet, so it fails. */
const topDown = (() => {
  const hp = fromKeys(KEYS);
  for (let j = 0; j <= parent(hp.length - 1); j++) downheap(hp, j);
  return { ok: isHeap(hp), keys: keysOf(hp) };
})();

/* ---------- checkpoint ---------- */

const Q_N = 20;
const Q_KEYS = [12, 5, 17, 8, 3, 14, 9, 1, 20, 6];
const qRun = heapify(Q_KEYS);

const quiz = [
  {
    type: 'input',
    id: 'bottom-up.first',
    prompt: `Bottom-up construction of a heap of n = ${Q_N} keys, root at index 0. At which index is the <b>first</b> downheap call?`,
    answers: [String(parent(Q_N - 1))],
    placeholder: 'index',
    explain: `The last position is ${Q_N - 1}; its parent, \u230a(${Q_N - 1} \u2212 1)/2\u230b = <b>${parent(Q_N - 1)}</b>, is the last node with a child. Indices ${parent(Q_N - 1) + 1} to ${Q_N - 1} are leaves, one-key heaps already, so they are skipped. The calls are downheap(${parent(Q_N - 1)}), downheap(${parent(Q_N - 1) - 1}), ..., downheap(0): ${parent(Q_N - 1) + 1} = \u230an/2\u230b of them.`,
  },
  {
    type: 'input',
    id: 'bottom-up.swaps',
    prompt: `Run bottom-up construction on the array ${tuple(Q_KEYS)}. How many swaps does it make in all?`,
    answers: [String(qRun.swaps)],
    placeholder: 'swaps',
    explain: () => `${qRun.calls.map((c) => `downheap(${c.j}): ${c.key} ${c.moved.length ? `swaps with ${c.moved.join(', then ')}` : 'stays put'}`).join('; ')}. That is <b>${qRun.swaps}</b> swaps, giving ${tuple(keysOf(qRun.heap))}. Each call swaps at most as many times as the height of its subtree.`,
  },
  {
    type: 'mcq',
    id: 'bottom-up.order',
    prompt: 'Why must the downheap calls go from the <b>last</b> internal node back to the root, and not from the root forward?',
    choices: [
      'Going forward would also work, but would take O(n log n) time',
      'downheap(j) only fixes the subtree at j if both subtrees below j are heaps already; going backward makes sure they are',
      'The root has to be done last because it is the minimum',
      'Leaves have to be sunk first, so they must come first',
    ],
    answer: 1,
    explain: `Down-heap bubbling assumes that everything below the moving key is in heap order, so that only its own place is wrong. Backward order guarantees it: every child of j has a larger index and was done before j. Forward order breaks it: on the example array, downheap at 0, 1, 2, ... ends with ${tuple(topDown.keys)}, ${topDown.ok ? 'which happens to be a heap' : '<b>not a heap</b>'}. Leaves are never sunk at all.`,
  },
  {
    type: 'mcq',
    id: 'bottom-up.time',
    prompt: 'What is the worst-case running time of bottom-up heap construction on n keys, and why?',
    choices: [
      'O(n log n): there are n/2 downheap calls and each one is O(log n)',
      'O(log n): only the root can sink all the way down',
      'O(n\u00b2): each downheap may compare against every key below it',
      'O(n): each node sinks at most its height, and the heights add up to less than n',
    ],
    answer: 3,
    explain: `n/2 calls of O(log n) each is a true upper bound, but not a tight one: most calls sit near the bottom, where the subtrees are short. Half the nodes are leaves (height 0), a quarter have height 1, an eighth height 2, and so on; the heights add up to less than n (${sumHeights(1000)} for n = 1000). So the whole construction is <b>O(n)</b>, while n inserts can cost up to the sum of the depths, ${sumDepths(1000)} swaps for n = 1000.`,
  },
];

export default {
  id: 'bottom-up',
  title: 'Bottom-up heap construction',
  group: 'Priority queues',
  blurb: 'When all n keys are known up front, put them in the array and call downheap on every internal node from the last back to the root: a heap in O(n), not O(n log n).',
  quiz,
  render(root) {
    root.append(
      p('A heap built by n inserts into an empty heap costs O(log n) per insert, O(n log n) in all. Often every key is known before the first removeMin: a batch of jobs read from a file, or the first phase of heap-sort (next chapter). Then the heap can be built <b>bottom-up</b> in O(n) time.'),
      p('Store the n keys in the array in the order given. The tree shape is already right, since it depends only on n; only the keys are out of order. Every leaf, indices \u230an/2\u230b to n \u2212 1, is a heap of one key. Now visit the other positions <b>backward</b>, from the last internal node, parent(n \u2212 1), down to the root at index 0. When position j\u2019s turn comes, both subtrees under it are heaps already, so one call of <b>downheap(j)</b> sinks the key at j to its place and merges the two into one heap.'),
    );
    root.append(buildFigure());
    root.append(
      callout('key', 'Small heaps first, merged pairwise', `Backward array order is bottom-up tree order: the level above the leaves makes heaps of 3 keys, the next level heaps of 7, and the root merges the last two halves into one heap. On the mixed keys, bottom-up makes ${heapify(KEYS).swaps} swaps; inserting the same keys one by one makes ${insertAll(KEYS).swaps}.`),
      callout('warn', 'Backward, not forward', `downheap(j) assumes that the subtrees under j are heaps. Going forward from the root breaks that: on the same ${KEYS.length} keys, downheap at 0, 1, 2, ... leaves ${tuple(topDown.keys)}, ${topDown.ok ? 'a heap only by luck' : 'which is <b>not</b> a heap'}.`),
    );

    root.append(section('Why it is O(n)'));
    root.append(
      p('downheap(j) swaps at most once per level below j, so at most the <b>height</b> of j\u2019s subtree. An insert that climbs from position i swaps at most once per level above it, so at most the <b>depth</b> of i. Write each node\u2019s bound in it and add up:'),
    );
    root.append(boundFigure());
    root.append(
      p('The two sums differ because a complete tree has most of its nodes near the bottom. Those nodes have small heights but large depths. About n/2 nodes are leaves with height 0, about n/4 have height 1, n/8 height 2, and so on, so the heights add up to at most n(1/4 + 2/8 + 3/16 + \u22ef) = n. The depths grow like n log<sub>2</sub> n instead: the bottom two levels hold more than half the nodes, all at depth \u230alog<sub>2</sub> n\u230b \u2212 1 or more.'),
    );
    root.append(costTable());
    root.append(
      p('So bottom-up construction is <b>O(n)</b> in the worst case, while n inserts can need \u0398(n log n). Afterwards the heap is an ordinary heap: insert and removeMin still cost O(log n) each.'),
    );
    root.append(checkpoint(quiz));
  },
};
