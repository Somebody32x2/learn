import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { pqSort, pqSortFrames, heapSort, sortCounts, inversions } from '../model/sorting.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const tuple = (keys) => `(${keys.join(', ')})`;

/** The running example of this chapter. */
const S = [9, 4, 12, 6, 15, 2, 8];

/* ---------- figure: pqSort on the two lists ---------- */

function listFigure() {
  let kind = 'unsorted';
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'pqSort: S into P, then back',
      wide: true,
      tools: [segmented([{ value: 'unsorted', label: 'Unsorted list' }, { value: 'sorted', label: 'Sorted list' }], kind, (v) => ((kind = v), player.load(pqSortFrames(kind, S))), { label: 'How P is stored' })],
      note: 'Each box is one key; it glides from S into P and back. Green: the key just inserted, or a key in its final place in S. Outlined: keys compared during this call. Red: the key removeMin takes out.',
    },
    host,
  );
  player = new Player(host, { frames: pqSortFrames(kind, S), view: { height: 280 } });
  return fig;
}

/* ---------- figure: in-place heap-sort ---------- */

const MAX_KEYS = 10;

function heapSortFigure() {
  let keys = S;
  let phase = 1;
  let player;
  const host = h('div');
  const msg = h('div', { class: 'lab-msg', 'aria-live': 'polite' });
  const frames = () => {
    const r = heapSort(keys);
    return phase === 1 ? r.frames1 : r.frames2;
  };
  const input = h('input', {
    class: 'key-input',
    type: 'text',
    placeholder: S.join(', '),
    'aria-label': `Up to ${MAX_KEYS} keys to sort, separated by commas`,
    onkeydown: (e) => e.key === 'Enter' && run(),
  });
  function run() {
    const parts = input.value.split(/[\s,]+/).filter(Boolean);
    const nums = parts.map(Number);
    msg.textContent = '';
    if (parts.length < 2 || parts.length > MAX_KEYS || nums.some((x) => !Number.isInteger(x) || Math.abs(x) > 99)) {
      msg.textContent = `Type 2 to ${MAX_KEYS} whole numbers between \u221299 and 99, separated by commas.`;
      return;
    }
    keys = nums;
    player.load(frames());
  }
  const fig = figure(
    {
      title: 'In-place heap-sort: one array, a max-heap in front',
      wide: true,
      tools: [segmented([{ value: 1, label: 'Phase 1: build' }, { value: 2, label: 'Phase 2: extract' }], phase, (v) => ((phase = v), player.load(frames())), { label: 'Phase' })],
      note: 'The tree draws only the heap part of the array. Faded: keys not yet in the heap (phase 1). Green: keys in their final place (phase 2). Dark: the key that is moving; outlined: the key it is compared with.',
    },
    h('div', { class: 'lab-form' },
      input,
      h('button', { class: 'btn small', text: 'Sort these', onclick: run }),
      h('button', { class: 'btn small ghost', text: 'Reset', title: 'Back to the example', onclick: () => ((keys = S), (input.value = ''), (msg.textContent = ''), player.load(frames())) }),
    ),
    msg,
    host,
  );
  player = new Player(host, { frames: frames(), view: { height: 380 } });
  return fig;
}

/* ---------- the comparison table ---------- */

const N = 100;
function shuffled(n, seed) {
  let s = seed;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const LOADS = [
  ['random order', shuffled(N, 3)],
  ['already sorted', Array.from({ length: N }, (_, i) => i + 1)],
  ['reversed', Array.from({ length: N }, (_, i) => N - i)],
];

function countTable() {
  const rows = LOADS.map(([label, keys]) => {
    const c = sortCounts(keys);
    return `<tr><td>${label}</td><td class="mono">${c.selection}</td><td class="mono">${c.insertion}</td><td class="mono">${c.heap}</td></tr>`;
  });
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>${N} keys in</th><th>Selection-sort</th><th>Insertion-sort</th><th>Heap-sort</th></tr></thead><tbody>${rows.join('')}</tbody>` }));
}

/* ---------- checkpoint ---------- */

const numbers = (text) => (String(text).match(/-?\d+/g) ?? []).join(',');
const sameList = (want) => (text) => numbers(text) === want.join(',');

const Q_INS = [5, 1, 7, 3, 8, 2];
const qIns = pqSort('sorted', Q_INS);
const qInv = inversions(Q_INS);

const Q_HS = [3, 10, 6, 14, 1, 8];
const qHs = heapSort(Q_HS, { frames: false });
const qRound = qHs.rounds[0];

const quiz = [
  {
    type: 'mcq',
    id: 'sorting.selection',
    prompt: 'pqSort with P stored as an <b>unsorted</b> list is selection-sort. Which phase does the quadratic work, and why?',
    choices: [
      'Phase 1: each insert scans P to find the right spot',
      'Phase 2: each removeMin scans every key still in P',
      'Both phases equally: each does about n\u00b2/4 comparisons',
      'Neither: selection-sort is O(n log n) with an unsorted list',
    ],
    answer: 1,
    explain: 'Inserting into an unsorted list is O(1): the key goes at the end, so phase 1 costs O(n). Every removeMin must <em>select</em> the minimum by scanning all of P: n \u2212 1, then n \u2212 2, ..., then 0 comparisons, n(n \u2212 1)/2 in all, on every input. Scanning for a spot in phase 1 is what insertion-sort does.',
  },
  {
    type: 'input',
    id: 'sorting.insertion',
    prompt: `Insertion-sort (P a sorted list, each insert walking from the <b>back</b>) on S = ${tuple(Q_INS)}. How many key comparisons does phase 1 make?`,
    accept: (t) => numbers(t) === String(qIns.cmp.phase1),
    placeholder: 'comparisons',
    explain: () => {
      const parts = qIns.steps.filter((s) => s.phase === 1).map((s) => `${s.key}: ${s.cmp}`);
      return `One per key passed plus one that stops the walk (none when the walk reaches the front): ${parts.join(', ')}, so <b>${qIns.cmp.phase1}</b>. The keys passed are exactly the inversions, pairs in the wrong order: S has ${qInv}. Phase 2 makes none, since the minimum is always first.`;
    },
  },
  {
    type: 'input',
    id: 'sorting.phase1',
    prompt: `In-place heap-sort on A = ${tuple(Q_HS)}. Phase 1 adds A[1], A[2], ... to a max-heap with up-heap bubbling. What is the array when phase 1 ends? (Type the six keys in order.)`,
    accept: sameList(qHs.after1),
    placeholder: 'e.g. 1, 2, 3, 4, 5, 6',
    explain: `Add the keys left to right, each one swapping up past every smaller parent: the result is <b>${tuple(qHs.after1)}</b>. Check heap order: every key is \u2264 its parent at index \u230a(j \u2212 1)/2\u230b, and the largest key, ${qHs.after1[0]}, is at index 0. Keys never leave the array; only the boundary between heap and not-yet-added moves.`,
  },
  {
    type: 'input',
    id: 'sorting.round',
    prompt: `Phase 2 starts from the max-heap ${tuple(qHs.after1)}. What is the array after the first round: swap A[0] with A[5], then down-heap bubbling in A[0..4]?`,
    accept: sameList(qRound),
    placeholder: 'six keys',
    explain: () => {
      const top = qHs.after1[0];
      const last = qHs.after1.at(-1);
      return `${top} trades places with ${last}, and ${top} is final at index 5. Then ${last} sinks from the root, each time swapping with the <b>larger</b> child while that child is larger, inside A[0..4] only: <b>${tuple(qRound)}</b>. The heap part is a max-heap again, with the next largest key, ${qRound[0]}, on top.`;
    },
  },
  {
    type: 'mcq',
    id: 'sorting.max',
    prompt: 'Why does in-place heap-sort into increasing order use a <b>max</b>-heap rather than a min-heap?',
    choices: [
      'Max-heaps take fewer comparisons to build than min-heaps',
      'A min-heap cannot be stored in the first i slots of an array',
      'The heap part shrinks from the right, so the key taken out each round must be the one that belongs at the right end: the largest',
      'With a min-heap the array would come out sorted, but in phase 1 instead of phase 2',
    ],
    answer: 2,
    explain: 'Each round frees the slot at the end of the heap part, index i, and that slot is the next one of the sorted part. In increasing order it must get the largest key left, which a max-heap keeps at the root. A min-heap would hand out the smallest key first, with nowhere in place to put it. Min- and max-heaps cost the same and are stored the same way.',
  },
];

export default {
  id: 'sorting',
  title: 'Sorting with a priority queue',
  group: 'Priority queues',
  blurb: 'pqSort: insert everything, then removeMin until empty. With an unsorted list it is selection-sort, with a sorted list insertion-sort, both O(n\u00b2); with a heap it is heap-sort, O(n log n), and it can run inside the array itself.',
  quiz,
  render(root) {
    root.append(
      p('A priority queue hands its keys back smallest first, so it can sort. To sort a sequence S of n keys with a priority queue P, run <b>pqSort</b>:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>Phase 1</b>: remove the keys from S one by one, front first, and insert each into P.</li>
        <li><b>Phase 2</b>: call removeMin() n times and add each key it returns to the end of S.</li>` }),
      p('S comes back in nondecreasing order whatever P is. What P is decides the running time: phase 1 is n inserts and phase 2 is n removeMins, so the scheme costs exactly what those two methods cost. The three implementations of the earlier chapters give three classic sorting algorithms.'),
    );

    root.append(section('Selection-sort and insertion-sort'));
    root.append(
      p(`With an <b>unsorted list</b>, phase 1 is cheap: every insert goes at the end, O(1). Phase 2 is where the work is: each removeMin scans all of P to <em>select</em> the smallest key, n \u2212 1 comparisons, then n \u2212 2, and so on down to 0. That is <b>selection-sort</b>, with n(n \u2212 1)/2 comparisons on every input.`),
      p('With a <b>sorted list</b>, the work moves to phase 1: each insert walks from the back of P past every larger key to find its spot. Phase 2 just takes the first entry each time, O(1). That is <b>insertion-sort</b>. Switch the figure between the two lists: S = (9, 4, 12, 6, 15, 2, 8) goes through P either way, but the comparisons pile up in different phases.'),
    );
    root.append(listFigure());
    root.append(
      callout('key', 'Insertion-sort adapts to its input', `A key passes exactly the earlier keys that are larger than it. Each such pair is an <b>inversion</b>, a pair of keys in the wrong order, so phase 1 costs O(n + I) for a sequence with I inversions. Sorted input has I = 0 and takes n \u2212 1 comparisons; reversed input has I = n(n \u2212 1)/2, the worst case. Selection-sort scans the whole of P every time and cannot tell the difference.`),
      p('Both are O(n\u00b2) in the worst case. Both are also <em>in place</em> when S is an array: P can live in the front of the array, sorted or not, so no second array is needed.'),
    );

    root.append(section('Heap-sort'));
    root.append(
      p('Now let P be a heap. Phase 1 is n inserts, and the i-th insert costs O(log i), so phase 1 is O(n log n); bottom-up construction would make it O(n). Phase 2 is n removeMins on heaps of n, n \u2212 1, ..., 1 entries, each O(log n): O(n log n) again. That is <b>heap-sort</b>, and with two keys comparable in O(1) it sorts n keys in <b>O(n log n)</b> time in the worst case, far below the n\u00b2 of the list versions.'),
      p('As written, heap-sort copies every key into a separate heap and back. When S is an array it can sort <b>in place</b> instead, with only a constant amount of memory besides the array:'),
      h('ol', { class: 'steps reveal', html: `
        <li>Use a <b>max-heap</b>: every key is \u2265 its children, so the largest key sits at index 0. It works like a min-heap with every comparison reversed.</li>
        <li><b>Phase 1</b>: the heap is the front of the array. Start with A[0] alone; for i = 1, ..., n \u2212 1, move the boundary right to take in A[i] and up-heap bubble it. No key is copied: A[i] already sits at the heap\u2019s new last position.</li>
        <li><b>Phase 2</b>: for i = n \u2212 1 down to 1, swap the maximum A[0] with A[i], the last slot of the heap part. A[i] is now final and leaves the heap; down-heap bubble the new A[0] inside A[0..i \u2212 1].</li>` }),
    );
    root.append(heapSortFigure());
    root.append(
      callout('warn', 'A max-heap for increasing order', 'Phase 2 frees one slot per round, always at the right end of the heap part, and the sorted part grows into it from the right. So each round must remove the key that belongs farthest right: the <b>largest</b>. A min-heap would hand out the smallest key first, and there is no free slot at the left to put it.'),
      p(`The table counts key comparisons (an up-heap step compares once, a down-heap step at most twice) for ${N} keys. Selection-sort pays ${N * (N - 1) / 2} on every input, insertion-sort swings from ${N - 1} on sorted input to the same quadratic worst case, and heap-sort stays under 2n log<sub>2</sub> n \u2248 ${Math.round(2 * N * Math.log2(N))} whatever the order.`),
    );
    root.append(countTable());
    root.append(
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>P stored as</th><th>Algorithm</th><th>Phase 1</th><th>Phase 2</th><th>Total</th></tr></thead><tbody>
        <tr><td>unsorted list</td><td>selection-sort</td><td class="mono">O(n)</td><td class="mono">O(n\u00b2)</td><td class="mono">O(n\u00b2)</td></tr>
        <tr><td>sorted list</td><td>insertion-sort</td><td class="mono">O(n + I)</td><td class="mono">O(n)</td><td class="mono">O(n\u00b2)</td></tr>
        <tr><td>heap</td><td>heap-sort</td><td class="mono">O(n log n)</td><td class="mono">O(n log n)</td><td class="mono">O(n log n)</td></tr>
      </tbody>` })),
    );
    root.append(checkpoint(quiz));
  },
};
