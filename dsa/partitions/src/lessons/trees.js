import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { OPS, run, maxHeight, forestFrame, runFrames } from '../model/union-find.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);

/* ---------- figure ---------- */

const VARIANTS = {
  naive: { label: 'Naive union', bySize: false },
  size: { label: 'Union by size', bySize: true },
};

function unionFigure() {
  let player;
  const host = h('div');
  const load = (v) => runFrames(8, OPS, { bySize: VARIANTS[v].bySize });
  const fig = figure(
    {
      title: 'The same unions, two ways',
      wide: true,
      tools: [segmented(Object.entries(VARIANTS).map(([value, v]) => ({ value, label: v.label })), 'naive', (v) => player.load(load(v)), { label: 'Union rule' })],
      note: `Operations: ${OPS.map(opText).join(', ')}. An arrow is a parent pointer; the array below is all the structure stores. With union by size the pill above a root is its tree\u2019s size. The badge shows the height of the tallest tree.`,
    },
    host,
  );
  player = new Player(host, { frames: load('naive'), view: { height: 440 } });
  return fig;
}

const naive = run(8, OPS, { bySize: false });
const bySize = run(8, OPS, { bySize: true });

/* ---------- checkpoint ---------- */

// Union by size: a bushy tree of 5 against a taller tree of 4.
const SN = 9;
const SBUILD = [
  ['union', 1, 0],
  ['union', 2, 0],
  ['union', 3, 0],
  ['union', 4, 0],
  ['union', 5, 6],
  ['union', 7, 8],
  ['union', 6, 8],
];
const SU = ['union', 5, 3];
const sBefore = run(SN, SBUILD, { bySize: true });
const sAfter = run(SN, [...SBUILD, SU], { bySize: true });
const sLink = sAfter.steps.at(-1);

// A tie: two trees of 3, union(TA, TB).
const TBUILD = [
  ['union', 1, 0],
  ['union', 2, 0],
  ['union', 4, 3],
  ['union', 5, 3],
];
const TU = ['union', 2, 4];
const tBefore = run(6, TBUILD, { bySize: true });
const tLink = run(6, [...TBUILD, TU], { bySize: true }).steps.at(-1);

const HN = 1000;
const hMax = Math.floor(Math.log2(HN));

const quiz = [
  {
    type: 'pick',
    id: 'partitions.trees.size',
    prompt: `Two trees, built with union by size. Now <b>union(${SU[1]}, ${SU[2]})</b>, still by size. Click the root that becomes a <b>child</b>.`,
    build: () => ({
      frame: forestFrame(sBefore, { array: false }),
      answer: [`v${sLink.child}`],
      after: forestFrame(sAfter, { array: false, sizes: true, roles: { [`v${sLink.child}`]: 'new', [`e${sLink.child}-${sLink.top}`]: 'found' } }),
    }),
    view: { height: 300 },
    explain: () => `Root ${sLink.child}\u2019s tree has <b>${sLink.sizes[0]}</b> elements and root ${sLink.top}\u2019s has <b>${sLink.sizes[1]}</b>, so ${sLink.child} goes under ${sLink.top}. Union by size compares the number of elements, not the height: ${sLink.child}\u2019s tree is taller, and the merged tree is now height ${maxHeight(sAfter.parent)}. That is still fine: ${sLink.sizes[0]} nodes got one level deeper, and each of them now lives in a tree at least twice as big as before. (Union by rank would compare heights and choose the other way.)`,
  },
  {
    type: 'pick',
    id: 'partitions.trees.tie',
    prompt: `Both trees have ${tLink.sizes[0]} elements. Run <b>union(${TU[1]}, ${TU[2]})</b> by size, with this chapter\u2019s tie rule. Click the node that becomes the <b>leader</b> of the merged cluster.`,
    build: () => ({
      frame: forestFrame(tBefore, { array: false, sizes: true }),
      answer: [`v${tLink.top}`],
    }),
    view: { height: 260 },
    explain: () => `A tie, so the root of ${TU[1]}\u2019s tree (${tLink.child}) goes under the root of ${TU[2]}\u2019s tree (${tLink.top}), the same as the naive rule would do, and ${tLink.top}\u2019s size becomes ${tLink.sizes[0] + tLink.sizes[1]}. ${TU[1]} and ${TU[2]} themselves are not roots: union always links the two <b>roots</b> it found, never the elements it was given.`,
  },
  {
    type: 'input',
    id: 'partitions.trees.height',
    prompt: `${HN.toLocaleString('en-US')} elements, union by size, no path compression. What is the greatest height a tree can reach, whatever the unions?`,
    answers: [String(hMax)],
    placeholder: 'height',
    explain: `<b>${hMax}</b> = \u230alog<sub>2</sub> ${HN.toLocaleString('en-US')}\u230b. A node gets one level deeper only when its tree is joined under a tree at least as large, so its tree at least doubles. After d moves it is in a tree of at least 2<sup>d</sup> elements, and 2<sup>d</sup> \u2264 ${HN.toLocaleString('en-US')} gives d \u2264 ${hMax}. Union equal halves over and over (pairs, then fours, then eights, from 512 elements) to reach it.`,
  },
  {
    type: 'mcq',
    id: 'partitions.trees.naive',
    prompt: 'Trees with the <b>naive</b> union (always the first root under the second) and no compression. What does a single find cost in the worst case on n elements?',
    choices: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: 2,
    explain: 'union(0, 1), union(1, 2), \u2026, union(n \u2212 2, n \u2212 1) builds a chain 0 \u2192 1 \u2192 \u2026 \u2192 n \u2212 1 of height n \u2212 1, and find(0) climbs all of it. Linking itself is O(1); it is the tall trees that cost. Union by size caps the height at log<sub>2</sub> n.',
  },
];

export default {
  id: 'trees',
  title: 'Clusters as trees',
  blurb: 'Each position points only at its parent and the root leads: union links two roots in O(1), and union by size keeps every find at most log\u2082 n hops.',
  quiz,
  render(root) {
    root.append(
      p('The sequence version made find free and paid in union. Turn it around: make union cheap and let find do a little work. Each cluster is a <b>tree</b> of positions, and each position stores just two things: its element and a reference to its <b>parent</b>. The root\u2019s parent is the root itself, and the root is the cluster\u2019s <b>leader</b>. No node keeps references to its children, unlike the trees of a binary search tree: nothing ever walks down.'),
      p('Number the elements 0 to n \u2212 1 and the whole forest is one array, <span class="mono">parent[x]</span>, plus a <span class="mono">size[x]</span> for union by size below.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> makeCluster(x):
  parent[x] \u2190 x;  size[x] \u2190 1         <span class="cm">// a root is its own parent</span>

<span class="kw">Algorithm</span> find(x):
  <span class="kw">while</span> parent[x] \u2260 x:
    x \u2190 parent[x]                 <span class="cm">// climb toward the root</span>
  <span class="kw">return</span> x

<span class="kw">Algorithm</span> union(p, q):
  a \u2190 find(p);  b \u2190 find(q)
  <span class="kw">if</span> a = b: <span class="kw">return</span>                <span class="cm">// already one cluster</span>
  <span class="kw">if</span> size[a] &gt; size[b]:
    parent[b] \u2190 a;  size[a] \u2190 size[a] + size[b]
  <span class="kw">else</span>:
    parent[a] \u2190 b;  size[b] \u2190 size[b] + size[a]` }),
    );

    root.append(section('Which root goes under?'));
    root.append(
      p('Linking is O(1): one pointer and one size. All the cost is in the two finds, which climb as far as the tree is tall, so the only thing that matters is which root goes under which. The <b>naive</b> union always hangs the first root under the second and can build a chain. <b>Union by size</b> (the rule in the code) makes the root of the cluster with <b>fewer elements</b> a child of the other root and adds the sizes. Run the same unions both ways:'),
    );
    root.append(unionFigure());
    root.append(
      p(`Same operations, same clusters, different shapes: the naive union ends at height ${maxHeight(naive.parent)}, union by size at height ${maxHeight(bySize.parent)}, and the final find climbs accordingly.`),
      callout('key', 'Union by size: height at most log\u2082 n', 'Follow one element x. Its depth grows by one only when the root of its tree goes under another root, and with union by size that happens only when the other tree is at least as large. So every time x gets one level deeper, the tree containing x at least <b>doubles</b>. A tree holds at most n elements, so this happens at most log<sub>2</sub> n times: every find on n elements climbs at most \u230alog<sub>2</sub> n\u230b pointers, and find and union are O(log n).'),
      callout('note', 'Ties', 'When both clusters have the same size, either root may go under the other: the doubling argument holds both ways. The code above, and every figure here, sends the <b>first</b> root (find(p)) under the second, which matches the naive rule. Some presentations keep the first root on top instead, so when a question depends on a tie, check which rule it uses. The leader changes, the cluster does not.'),
      callout('warn', 'union takes any two positions', 'union(p, q) works on positions anywhere in their trees: it finds the two roots first and links those. Linking p under q directly would cut p off from its own root and split a cluster.'),
      callout('note', 'Union by rank', 'Another common rule is <b>union by rank</b>: each root keeps a rank, an upper bound on its height, the root of lower rank goes under the other, and on a tie the new root\u2019s rank goes up by one. The same doubling argument gives height \u2264 log<sub>2</sub> n. Size has the advantage of also telling you how big every cluster is.'),
    );

    root.append(checkpoint(quiz));
  },
};
