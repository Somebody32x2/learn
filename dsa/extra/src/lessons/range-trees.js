import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import {
  A, lowbit, bin, prefixSums, segBuild, segQuery, segFrame, segQueryFrames, segAddFrames,
  fenBuild, fenPrefix, fenAdd, fenFrame, fenPrefixFrames, fenRangeFrames, fenAddFrames, covers,
} from '../model/range-trees.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const n = A.length;
const P = prefixSums(A);
const T = fenBuild(A);
const seg = segBuild(A);
const minus = (d) => (d < 0 ? `\u2212${-d}` : `+${d}`);

/* ---------- figures ---------- */

function arrayTable() {
  const idx = A.map((_, k) => `<th class="mono">${k + 1}</th>`).join('');
  const row = (name, xs) => `<tr><td><b>${name}</b></td>${xs.map((v) => `<td class="mono">${v}</td>`).join('')}</tr>`;
  return h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>i</th>${idx}</tr></thead><tbody>${row('A[i]', A)}${row('P[i]', P.slice(1))}</tbody>` }));
}

const SEG_OPS = {
  q27: { label: 'sum(2, 7)', frames: () => segQueryFrames(A, 2, 7) },
  q15: { label: 'sum(1, 5)', frames: () => segQueryFrames(A, 1, 5) },
  q36: { label: 'sum(3, 6)', frames: () => segQueryFrames(A, 3, 6) },
  add: { label: `add(5, ${minus(3)})`, frames: () => segAddFrames(A, 5, 3) },
};

function segFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'A segment tree: query and update',
      wide: true,
      tools: [segmented(Object.entries(SEG_OPS).map(([value, o]) => ({ value, label: o.label })), 'q27', (v) => player.load(SEG_OPS[v].frames()), { label: 'Operation' })],
      note: `A = [${A.join(', ')}]. Each circle is a node: its sum inside, its interval under it. In a query, a <b>blue</b> node only partly overlaps the range and splits, a <b>green</b> node lies inside it and is used whole, a faded node misses it. The badge keeps the running total.`,
    },
    host,
  );
  player = new Player(host, { frames: SEG_OPS.q27.frames(), view: { height: 400 } });
  return fig;
}

const FEN_OPS = {
  p7: { label: 'prefix(7)', frames: () => fenPrefixFrames(A, 7) },
  r36: { label: 'sum(3, 6)', frames: () => fenRangeFrames(A, 3, 6) },
  add: { label: `add(3, ${minus(4)})`, frames: () => fenAddFrames(A, 3, 4) },
};

function fenFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'A Fenwick tree: prefix sums and updates',
      wide: true,
      tools: [segmented(Object.entries(FEN_OPS).map(([value, o]) => ({ value, label: o.label })), 'p7', (v) => player.load(FEN_OPS[v].frames()), { label: 'Operation' })],
      note: 'The bottom row is A, with each index in decimal and binary under it. The Fenwick tree is only the array T[1..8]; each T[i] is drawn as a bar over the cells of A it adds up, so you can see its range: the lowbit(i) cells ending at i. Bars of the same length share a row.',
    },
    host,
  );
  player = new Player(host, { frames: FEN_OPS.p7.frames(), view: { height: 380 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const [QL, QR] = [2, 6];
const qSeg = segQuery(seg, QL, QR);
const qCover = qSeg.cover.map((k) => seg.nodes[k]);
const qSplit = qSeg.steps.filter((s) => s.kind === 'partial').map((s) => seg.nodes[s.k]);
const qBig = qCover.filter((nd) => nd.lo < nd.hi);
const ivs = (nd) => (nd.lo === nd.hi ? `[${nd.lo}]` : `[${nd.lo}, ${nd.hi}]`);

const N16 = 16;
const B16 = [...A, ...A];
const T16 = fenBuild(B16);
const QP = 13;
const qPrefix = fenPrefix(T16, QP).path;
const QA = 5;
const qAdd = fenAdd(T16, QA, 1).path;
const bits16 = 5;

const PN = 1000;
const PI = 1;

const quiz = [
  {
    type: 'pick',
    id: 'range-trees.cover',
    prompt: `The segment tree for A = [${A.join(', ')}]. Click the nodes whose sums <b>sum(${QL}, ${QR})</b> adds together: the nodes the query uses whole.`,
    build: () => ({
      frame: segFrame(seg, { bar: { lo: QL, hi: QR, text: `sum(${QL}, ${QR})` }, roles: { qbar: 'warn' } }),
      answer: qSeg.cover.map((k) => `s${k}`),
    }),
    view: { height: 340 },
    explain: `<b>${qCover.map(ivs).join(', ')}</b>: ${qCover.map((nd) => nd.sum).join(' + ')} = ${qSeg.sum}. The query takes the biggest nodes that fit inside [${QL}, ${QR}]. ${qSplit.map(ivs).join(', ')} stick out of the range, so they split and are not added. ${qBig.map(ivs).join(' and ')} fit whole, so ${qBig.length === 1 ? 'its' : 'their'} children are never visited.`,
  },
  {
    type: 'input',
    id: 'range-trees.prefix',
    prompt: `A Fenwick tree over A[1..${N16}]. Which cells T[i] does <b>prefix(${QP})</b> add up? Type the indices in the order they are read, separated by spaces.`,
    accept: (text) => {
      const got = text.match(/\d+/g)?.map(Number) ?? [];
      return got.length === qPrefix.length && got.every((v, k) => v === qPrefix[k]);
    },
    answers: [qPrefix.join(' ')],
    placeholder: 'e.g. 9 8',
    explain: `<b>${qPrefix.join(', ')}</b>. ${QP} = ${bin(QP, bits16)}; each step clears the lowest 1 bit: ${qPrefix.map((i) => `${i} = ${bin(i, bits16)}`).join(' \u2192 ')} \u2192 0. The cells cover ${qPrefix.map((i) => `A[${covers(i)[0]}..${covers(i)[1]}]`.replace(/A\[(\d+)\.\.\1\]/, 'A[$1]')).join(', ')}: together exactly A[1..${QP}]. One cell per 1 bit of ${QP}.`,
  },
  {
    type: 'pick',
    id: 'range-trees.update',
    prompt: `A Fenwick tree over A[1..${N16}], drawn as bars. Click every cell T[i] that <b>add(${QA}, \u0394)</b> must change.`,
    build: () => ({
      frame: fenFrame(B16, T16, { values: false, pitch: 46 }),
      answer: qAdd.map((i) => `t${i}`),
    }),
    view: { height: 380 },
    explain: () => {
      const miss = [QA + 2, 12].filter((i) => !qAdd.includes(i)).map((i) => `T[${i}] covers ${covers(i)[0] === i ? `only A[${i}]` : `A[${covers(i)[0]}..${i}]`}`);
      return `<b>${qAdd.map((i) => `T[${i}]`).join(', ')}</b>: exactly the bars that lie over A[${QA}]. From ${QA} = ${bin(QA, bits16)}, keep adding the lowest 1 bit: ${qAdd.map((i) => `${i} = ${bin(i, bits16)}`).join(' \u2192 ')}. Each step reaches the next, longer bar that still covers ${QA}. ${miss.join(', and ')}: neither includes A[${QA}].`;
    },
  },
  {
    type: 'input',
    id: 'range-trees.prefix-array',
    prompt: `Plain prefix sums instead: P[i] = A[1] + \u2026 + A[i], for n = ${PN.toLocaleString('en-US')}. After add(${PI}, 5), how many entries of P must change?`,
    answers: [String(PN - PI + 1), (PN - PI + 1).toLocaleString('en-US')],
    placeholder: 'entries',
    explain: `<b>${(PN - PI + 1).toLocaleString('en-US')}</b>: every P[i] with i \u2265 ${PI} contains A[${PI}], so P[${PI}] through P[${PN.toLocaleString('en-US')}] all go up by 5. That is the O(n) update which makes prefix sums a bad fit when the array changes; their sums are O(1) only because all that work was done in advance.`,
  },
  {
    type: 'mcq',
    id: 'range-trees.min',
    prompt: 'You need range <b>minimum</b> queries, min(A[l..r]), with point updates. Which structure works?',
    choices: [
      'A Fenwick tree storing minimums: min(l, r) = prefixMin(r) \u2212 prefixMin(l \u2212 1)',
      'A segment tree whose nodes store the minimum of their interval',
      'A prefix-minimum array, updated in O(1)',
      'Either tree: both work for any operation',
    ],
    answer: 1,
    explain: 'A segment tree combines the covering nodes directly, so any associative operation works: sum, min, max, gcd. A Fenwick tree only answers <b>prefixes</b> and gets a range by subtracting one prefix from another; min has no inverse, so the minimum of A[1..r] says nothing about A[l..r] once the smallest value sits before l. A prefix-minimum array has the same problem, and an update can change O(n) of its entries.',
  },
  {
    type: 'mcq',
    id: 'range-trees.levels',
    prompt: 'Why does a segment-tree query use at most two whole nodes on any one level?',
    choices: [
      'Because the tree is balanced, every level has at most two nodes',
      'A node used whole is the child of a node that splits; a splitting node has at most one child inside the range, and at most two nodes per level split',
      'Because the query stops after it finds two covering nodes',
      'Because the range [l, r] has two endpoints, every covering node contains l or r',
    ],
    answer: 1,
    explain: () => {
      const q = segQuery(seg, 2, 7);
      const mid = q.cover.map((k) => seg.nodes[k]).filter((nd) => nd.lo > 2 && nd.hi < 7);
      return `The query only reaches a node through a parent that split, and a node splits only if it overlaps [l, r] and sticks out of it, so it contains l or r: at most one node per level contains l, one contains r. If both children of a splitting node lay inside [l, r], so would the node itself, and it would have been used whole instead. So each of the \u2264 2 splitting nodes on a level hands down at most one whole child. Endpoints do not explain it: in sum(2, 7), ${mid.map(ivs).join(' and ')} ${mid.length === 1 ? 'is' : 'are'} used whole and contain neither 2 nor 7. Levels have up to 2<sup>d</sup> nodes, and the query never counts what it has found.`;
    },
  },
];

export default {
  id: 'range-trees',
  title: 'Segment & Fenwick trees',
  group: 'Range queries',
  blurb: 'Sums over any range of an array that keeps changing, both in O(log n): a tree of interval sums, and its compact cousin indexed by the bits of i.',
  quiz,
  render(root) {
    root.append(
      p(`Take an array A[1..n] of numbers that keeps changing, and two operations: <span class="mono">add(i, \u0394)</span> adds \u0394 to A[i], and <span class="mono">sum(l, r)</span> returns A[l] + A[l + 1] + \u2026 + A[r]. Sales per day with late corrections, scores on a leaderboard, counts per bucket of a histogram: the same pair of operations, mixed in any order. Indices here start at 1, as Fenwick trees need.`),
      p(`The two obvious answers each make one operation slow. A <b>plain array</b> updates in O(1) but sums r \u2212 l + 1 entries, O(n). A <b>prefix-sum array</b> P[i] = A[1] + \u2026 + A[i] answers sum(l, r) = P[r] \u2212 P[l \u2212 1] in O(1), but add(i, \u0394) has to fix every P[j] with j \u2265 i, O(n). For A = [${A.join(', ')}]:`),
      arrayTable(),
      p(`sum(3, 6) = P[6] \u2212 P[2] = ${P[6]} \u2212 ${P[2]} = ${P[6] - P[2]}, but add(1, 1) changes all ${n} entries of P. With a mix of many updates and queries, both are O(n) per operation in the worst case. Both structures in this chapter do <b>O(log n) for each</b>: they store sums of well-chosen pieces of A, so that every range is a few pieces and every index is in a few pieces.`),
    );

    root.append(section('Segment trees'));
    root.append(
      p(`A <b>segment tree</b> is a binary tree over the indices. The root covers [1, n]; a node covering [lo, hi] with lo &lt; hi has a left child for [lo, mid] and a right child for [mid + 1, hi], with mid = \u230a(lo + hi)/2\u230b; the leaves are single entries. Every node stores the <b>sum of its interval</b>. With n leaves the tree has 2n \u2212 1 nodes and height \u2308log<sub>2</sub> n\u2309, and it is built bottom-up in O(n). Like a heap, it fits in an array: node k has children 2k and 2k + 1 (4n slots always suffice).`),
      p('A query starts at the root. A node inside [l, r] answers with its sum, a node outside it answers 0, and a node that overlaps it only in part asks both children. An update changes the leaf and every node above it, the one root-to-leaf path whose intervals contain i.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> sum(v, l, r):          <span class="cm">// v covers [lo, hi]; call sum(root, l, r)</span>
  <span class="kw">if</span> hi &lt; l <span class="kw">or</span> r &lt; lo: <span class="kw">return</span> 0         <span class="cm">// disjoint</span>
  <span class="kw">if</span> l \u2264 lo <span class="kw">and</span> hi \u2264 r: <span class="kw">return</span> v.sum  <span class="cm">// covered: use it whole</span>
  <span class="kw">return</span> sum(v.left, l, r) + sum(v.right, l, r)

<span class="kw">Algorithm</span> add(v, i, \u0394):            <span class="cm">// i is in [lo, hi]</span>
  v.sum \u2190 v.sum + \u0394
  <span class="kw">if</span> v is not a leaf:
    <span class="kw">if</span> i \u2264 mid: add(v.left, i, \u0394)
    <span class="kw">else</span>: add(v.right, i, \u0394)` }),
      p('Step through a few queries and an update:'),
    );
    root.append(segFigure());
    root.append(
      callout('key', 'Why a query is O(log n)', 'A node <b>splits</b> only if it overlaps [l, r] and also sticks out of it, so it contains l or r; on each level just one node contains l and one contains r. So at most <b>2 nodes per level split</b>, the next level visits at most their 4 children, and a query visits O(log n) nodes. The nodes it uses whole are at most <b>2 per level</b> too: each is the child of a node that split, and a splitting node has at most one child inside [l, r] (with both, it would lie inside [l, r] itself and be used whole). So [l, r] is cut into at most 2\u2308log<sub>2</sub> n\u2309 <b>canonical</b> pieces.'),
      callout('note', 'Beyond sums', `Nothing above used subtraction: a node just combines its children. Store the <b>minimum</b> (or maximum, gcd, product modulo m, \u2026) of the interval instead and the same code answers range minimum queries; any associative operation works. With <b>lazy propagation</b> a segment tree also does range updates, like add \u0394 to all of A[l..r]: a covering node records the pending \u0394 and its own new total instead of passing it down, and hands it to its children only when a later operation needs to go below it. Both operations stay O(log n).`),
    );

    root.append(section('Fenwick trees'));
    root.append(
      p('A <b>Fenwick tree</b>, or binary indexed tree, does sums and point updates with nothing but one array T[1..n] of the same length as A, and loops of a few lines. The trick is in the binary digits of the index. Let <span class="mono">lowbit(i) = i &amp; \u2212i</span>, the value of the lowest 1 bit of i (in two\u2019s complement, \u2212i flips every bit above that one): lowbit(6) = lowbit(110<sub>2</sub>) = 2, lowbit(8) = 8, lowbit(odd) = 1. Then'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: '<tbody><tr><td class="mono">T[i] = A[i \u2212 lowbit(i) + 1] + \u2026 + A[i]</td><td>T[i] adds up the lowbit(i) entries that end at i. Odd cells hold one entry, T[4] holds four, T[8] all eight.</td></tr></tbody>' })),
      p('To get prefix(i) = A[1] + \u2026 + A[i], take T[i], which covers the end of the range, and continue with what is left, A[1..i \u2212 lowbit(i)]. Subtracting lowbit(i) clears the lowest 1 bit, so the walk reads one cell per 1 bit of i. An update goes the other way: the cells covering i are i, then i + lowbit(i), and so on, each adding the lowest 1 bit.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> prefix(i):               <span class="cm">// A[1] + \u2026 + A[i]</span>
  s \u2190 0
  <span class="kw">while</span> i &gt; 0:
    s \u2190 s + T[i]
    i \u2190 i \u2212 lowbit(i)           <span class="cm">// clear the lowest 1 bit</span>
  <span class="kw">return</span> s

<span class="kw">Algorithm</span> add(i, \u0394):
  <span class="kw">while</span> i \u2264 n:
    T[i] \u2190 T[i] + \u0394
    i \u2190 i + lowbit(i)           <span class="cm">// next cell that covers i</span>

<span class="kw">Algorithm</span> sum(l, r):
  <span class="kw">return</span> prefix(r) \u2212 prefix(l \u2212 1)` }),
    );
    root.append(fenFigure());
    root.append(
      callout('key', 'Why the loops visit O(log n) cells', `prefix(i) reads one cell per 1 bit of i, and i has at most \u230alog<sub>2</sub> n\u230b + 1 bits; the ranges it reads, (i \u2212 lowbit(i), i], then the next one ending at i \u2212 lowbit(i), and so on, tile [1, i] exactly. In add, every step at least doubles lowbit(i) (adding the lowest 1 bit carries it upward), so i passes n after at most \u230alog<sub>2</sub> n\u230b + 1 steps; and the cells it visits are exactly the ones whose range contains the original i: here add(3, \u0394) changes T[${fenAdd(T, 3, 1).path.join('], T[')}].`),
      callout('warn', 'Off by one', 'The bit tricks need indices from 1: lowbit(0) = 0, so a loop at i = 0 would never move. Store A[i] at T[i] with T[0] unused, or shift 0-based indices by one at the edges of the structure. And sum(l, r) subtracts prefix(l \u2212 1), not prefix(l).'),
      p(`Building T by n calls to add costs O(n log n); a linear build adds each cell into the next cell covering it, T[i + lowbit(i)] += T[i], in order of i. A Fenwick tree is smaller and faster than a segment tree (n numbers instead of about 2n to 4n, tight loops instead of recursion), but it only answers <b>prefix</b> questions: a range comes from subtracting two prefixes. Sums and XOR have that inverse; min and max do not, so range minimums need a segment tree.`),
    );

    root.append(section('Running time'));
    root.append(
      p('For an array of n numbers:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Structure</th><th>add(i, \u0394)</th><th>sum(l, r)</th><th>build</th><th>space</th></tr></thead><tbody>
        <tr><td>plain array</td><td class="mono">O(1)</td><td class="mono">O(n)</td><td class="mono">\u2013</td><td class="mono">n</td></tr>
        <tr><td>prefix-sum array</td><td class="mono">O(n)</td><td class="mono">O(1)</td><td class="mono">O(n)</td><td class="mono">n + 1</td></tr>
        <tr><td><b>segment tree</b></td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td class="mono">O(n)</td><td class="mono">2n \u2212 1 nodes (\u2264 4n array slots)</td></tr>
        <tr><td><b>Fenwick tree</b></td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td class="mono">O(n)</td><td class="mono">n</td></tr>
      </tbody>` })),
      p(`Concretely, on the lesson\u2019s n = ${n}: the segment tree has ${seg.nodes.filter(Boolean).length} nodes, sum(2, 7) visits ${segQuery(seg, 2, 7).steps.length} of them, and prefix(7) reads ${fenPrefix(T, 7).path.length} Fenwick cells. With a million entries a query touches a few dozen nodes, not a million entries.`),
    );

    root.append(checkpoint(quiz));
  },
};
