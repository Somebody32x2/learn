import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { OPS, BUILD16, FINDS16, run, depth, maxHeight, logStar, forestFrame, runFrames } from '../model/union-find.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);

/* ---------- figures ---------- */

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

const built16 = run(16, BUILD16, { bySize: true });

function compressFigure() {
  const host = h('div');
  const fig = figure(
    {
      title: 'find with path compression',
      wide: true,
      note: `First the forest is built by ${BUILD16.length} unions by size, in equal pairs: ${BUILD16.slice(0, 2).map(opText).join(', ')}, \u2026, ${opText(BUILD16.at(-1))}. Then ${FINDS16.map(opText).join(', ')}, each with path compression.`,
    },
    host,
  );
  new Player(host, {
    frames: runFrames(16, [...BUILD16, ...FINDS16], {
      bySize: true,
      compress: true,
      start: BUILD16.length,
      intro: `16 elements joined by union by size, always two trees of equal size: pairs, then fours, eights, and finally one tree of 16. Each union of equal trees pushes half the nodes one level down, so this is the worst case: height ${maxHeight(built16.parent)} = log<sub>2</sub> 16. Element 0 is ${depth(built16.parent, 0)} pointers from the root.`,
    }),
    view: { height: 460 },
  });
  return fig;
}

/* ---------- checkpoint ---------- */

// A tall tree from naive unions; find(QX) with compression.
const QN = 10;
const QBUILD = [
  ['union', 0, 1],
  ['union', 6, 1],
  ['union', 1, 2],
  ['union', 2, 3],
  ['union', 3, 4],
  ['union', 5, 3],
  ['union', 7, 8],
  ['union', 9, 8],
  ['union', 8, 2],
];
const QX = 0;
const qBefore = run(QN, QBUILD, { bySize: false });
const qAfter = run(QN, [['find', QX]], { compress: true, from: qBefore });
const qPath = qAfter.steps.find((s) => s.kind === 'find').path;
const qMoved = qAfter.steps.find((s) => s.kind === 'compress').moved;
const qRoot = qPath.at(-1);
const qOff = qBefore.parent.map((_, x) => x).filter((x) => !qPath.includes(x));
const qCloser = qOff.filter((x) => depth(qAfter.parent, x) < depth(qBefore.parent, x));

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

const HN = 1000;
const hMax = Math.floor(Math.log2(HN));
const LS = 65536;

const quiz = [
  {
    type: 'pick',
    id: 'union-find.compress',
    prompt: `This tree came from naive unions. Run <b>find(${QX})</b> with path compression. Click every element whose parent pointer <b>changes</b>.`,
    build: () => ({
      frame: forestFrame(qBefore, { array: false }),
      answer: qMoved.map((v) => `v${v}`),
      after: forestFrame(qAfter, { array: false, roles: Object.fromEntries(qMoved.map((v) => [`e${v}-${qRoot}`, 'found'])) }),
    }),
    view: { height: 330 },
    explain: () => `find(${QX}) climbs ${qPath.join(' \u2192 ')}, so the root is ${qRoot}. Compression points every node on that path at ${qRoot}: <b>${qMoved.join(', ')}</b> change. ${qPath.at(-2)} already points at the root, so it keeps its pointer, and the root keeps pointing at itself. Nodes off the path (${qOff.join(', ')}) keep their pointers${qCloser.length ? `, although ${qCloser.join(', ')} ${qCloser.length === 1 ? 'is' : 'are'} now closer to the root: ${qCloser.length === 1 ? 'its' : 'their'} parent moved up` : ''}.`,
  },
  {
    type: 'pick',
    id: 'union-find.size',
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
    type: 'input',
    id: 'union-find.height',
    prompt: `${HN.toLocaleString('en-US')} elements, union by size, no path compression. What is the greatest height a tree can reach, whatever the unions?`,
    answers: [String(hMax)],
    placeholder: 'height',
    explain: `<b>${hMax}</b> = \u230alog<sub>2</sub> ${HN.toLocaleString('en-US')}\u230b. A node gets one level deeper only when its tree is joined under a tree at least as large, so its tree at least doubles. After d moves it is in a tree of at least 2<sup>d</sup> elements, and 2<sup>d</sup> \u2264 ${HN.toLocaleString('en-US')} gives d \u2264 ${hMax}. Union equal halves over and over (as in the 16-element figure, from 512 elements) to reach it.`,
  },
  {
    type: 'input',
    id: 'union-find.logstar',
    prompt: `log* n counts how many times you apply log<sub>2</sub> to n before the result is 1 or less. What is <b>log* ${LS.toLocaleString('en-US')}</b>?`,
    answers: [String(logStar(LS))],
    placeholder: 'log* n',
    explain: (() => {
      const chain = [LS];
      while (chain.at(-1) > 1) chain.push(Math.log2(chain.at(-1)));
      return `<b>${logStar(LS)}</b>: ${chain.map((v) => v.toLocaleString('en-US')).join(' \u2192 ')}, ${chain.length - 1} applications of log<sub>2</sub>. The next value with log* = ${logStar(LS) + 1} needs n &gt; 2<sup>65536</sup>, a number with almost 20,000 digits, so in practice log* n \u2264 5.`;
    })(),
  },
  {
    type: 'mcq',
    id: 'union-find.kruskal',
    prompt: 'Kruskal\u2019s algorithm takes the edges in order of weight. It reaches edge (u, v) and find(u) = find(v). What does it do?',
    choices: [
      'Adds the edge and calls union(u, v)',
      'Skips the edge: u and v are already connected by chosen edges, so it would close a cycle',
      'Calls union(u, v) without adding the edge, to merge their sets',
      'Stops: the spanning tree is complete',
    ],
    answer: 1,
    explain: 'The sets are the connected components of the edges chosen so far. Same root means the chosen edges already connect u and v, so (u, v) would make a cycle, and an MST has none: skip it. With different roots the edge is added and union(u, v) merges the two components. union on two elements of one set changes nothing, and the algorithm stops after n \u2212 1 edges, not at the first skipped one.',
  },
  {
    type: 'mcq',
    id: 'union-find.worst',
    prompt: 'Union by size <b>and</b> path compression. What is the worst-case cost of a <b>single</b> find on n elements?',
    choices: ['O(1)', 'O(log* n)', 'O(log n)', 'O(n)'],
    answer: 2,
    explain: `O(log* n) is an <b>amortized</b> bound: the average over a whole sequence of operations. One find can still climb a full path, up to log<sub>2</sub> n hops: in the 16-element figure the first find(0) takes ${depth(built16.parent, 0)} hops. Compression then makes later finds cheap, which pays for it. O(n) is the naive union\u2019s worst case; union by size alone already caps a path at log<sub>2</sub> n.`,
  },
];

export default {
  id: 'union-find',
  title: 'Union-find',
  group: 'Sets and strings',
  blurb: 'Keep a collection of disjoint sets under merges, and answer "same set?" in nearly constant time: a forest of parent pointers, union by size and path compression.',
  quiz,
  render(root) {
    root.append(
      p('Many problems keep a <b>partition</b>: n elements split into disjoint sets that only ever merge. Which computers can reach each other as cables get plugged in? Which pixels belong to the same blob? Which variables in a program must have the same type? Each answer is a question about sets that grow by joining.'),
      p('A <b>union-find</b> structure (also called disjoint sets, or a partition) supports three operations. <span class="mono">makeSet(x)</span> puts x in a set of its own. <span class="mono">union(a, b)</span> merges the set containing a with the set containing b. <span class="mono">find(x)</span> returns the <b>representative</b> of x\u2019s set, one fixed element that names it, so x and y are in the same set exactly when find(x) = find(y). There is no split and no iteration in key order: giving those up is what makes it fast.'),
    );

    root.append(section('What it is for'));
    root.append(
      p('<b>Kruskal\u2019s minimum spanning tree</b> algorithm is the classic user. It takes edges from lightest to heaviest and keeps an edge only if it joins two different components of the edges kept so far. The components are the sets:'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> Kruskal(G):
  <span class="kw">for each</span> vertex v: makeSet(v)
  T \u2190 empty
  <span class="kw">for each</span> edge (u, v) <span class="kw">in order of</span> weight:
    <span class="kw">if</span> find(u) \u2260 find(v):          <span class="cm">// different components: no cycle</span>
      add (u, v) to T
      union(u, v)
  <span class="kw">return</span> T` }),
      p('The same pattern answers <b>connectivity</b> as edges arrive one by one (union on each edge, compare finds to ask), labels <b>connected regions</b> in an image, and decides <b>equivalence</b>: given facts like a = b and b = c, union each pair, and a = c holds when find(a) = find(c). Compilers do this to unify types.'),
    );

    root.append(section('Sets as lists, sets as trees'));
    root.append(
      p('A first idea: store each set as a linked list, and give every element a pointer to its list\u2019s header, which names the set. find is one pointer, O(1). union has to update the header pointer of every element of one list, so move the <b>smaller</b> list into the larger. An element moves only into a list at least twice as long as its own, so it moves at most log<sub>2</sub> n times, and any sequence of unions costs O(n log n) in total. Fast finds, but a single union can still cost O(n).'),
      p('Turn it around: make union cheap and let find do a little work. Each set is a <b>tree</b>, and each element only stores a pointer to its <b>parent</b>; the root points to itself and names the set. The whole forest is one array, <span class="mono">parent[x]</span>.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> makeSet(x):
  parent[x] \u2190 x;  size[x] \u2190 1

<span class="kw">Algorithm</span> find(x):
  <span class="kw">while</span> parent[x] \u2260 x:
    x \u2190 parent[x]                 <span class="cm">// climb toward the root</span>
  <span class="kw">return</span> x

<span class="kw">Algorithm</span> union(a, b):
  r \u2190 find(a);  s \u2190 find(b)
  <span class="kw">if</span> r = s: <span class="kw">return</span>                <span class="cm">// already one set</span>
  <span class="kw">if</span> size[r] &gt; size[s]: swap r and s   <span class="cm">// r is the root of the smaller tree</span>
  parent[r] \u2190 s                    <span class="cm">// link: one pointer</span>
  size[s] \u2190 size[s] + size[r]` }),
      p('Linking is O(1); all the cost is in the two finds, which climb as far as the tree is tall. Which root goes under which matters a lot. The <b>naive</b> union always hangs a\u2019s root under b\u2019s and can build a chain; <b>union by size</b> (the rule in the code, Goodrich & Tamassia\u2019s) hangs the root of the tree with fewer elements under the other. Run the same unions both ways:'),
    );
    root.append(unionFigure());
    root.append(
      callout('key', 'Union by size: height at most log\u2082 n', 'Follow one element x. Its depth grows by one only when the root of its tree goes under another root, and with union by size that happens only when the other tree is at least as large. So every time x gets one level deeper, the tree containing x at least <b>doubles</b>. A tree holds at most n elements, so this happens at most log<sub>2</sub> n times: every find on n elements climbs at most \u230alog<sub>2</sub> n\u230b pointers, and find and union are O(log n).'),
      callout('warn', 'Without a rule, a find can cost O(n)', 'With the naive union, union(0, 1), union(1, 2), \u2026, union(n \u2212 2, n \u2212 1) builds a chain 0 \u2192 1 \u2192 \u2026 \u2192 n \u2212 1, and find(0) then climbs n \u2212 1 pointers. m operations can cost O(mn).'),
      callout('note', 'Union by rank', 'Many texts (CLRS among them) use <b>union by rank</b> instead: each root keeps a rank, an upper bound on its height, the root of lower rank goes under the other, and on a tie the new root\u2019s rank goes up by one. The same doubling argument gives height \u2264 log<sub>2</sub> n, and all the bounds below hold for either rule. Size has the advantage of also telling you how big every set is.'),
    );

    root.append(section('Path compression'));
    root.append(
      p('A find walks from x to the root anyway. <b>Path compression</b> uses the walk: once the root is known, every node passed on the way gets its parent pointer set to the root. The find costs about twice as much, but every later find from any of those nodes, or from anything below them, is shorter.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> find(x):
  <span class="kw">if</span> parent[x] \u2260 x:
    parent[x] \u2190 find(parent[x])     <span class="cm">// the root, found recursively</span>
  <span class="kw">return</span> parent[x]` }),
      p('The recursion returns the root up the path, and each node on the way stores it. Union by size still reads the sizes of roots only, and compression never changes which nodes are roots or how many elements a tree has, so the two work together unchanged:'),
    );
    root.append(compressFigure());
    root.append(
      callout('note', 'Where log* n comes from (a sketch)', 'Call a node\u2019s <b>rank</b> the height its subtree would have if nothing were ever compressed. Union by size gives a node of rank r at least 2<sup>r</sup> descendants, so at most n/2<sup>r</sup> nodes have rank r, and ranks strictly increase up every path. Put the ranks into groups (k, 2<sup>k</sup>]: {0, 1}, {2}, {3, 4}, 5 to 16, 17 to 65536, \u2026; there are about log* n groups. Charge each hop of a find to the find if it crosses into a higher group or reaches the root (at most log* n + 1 per find), and to the node otherwise. Every charge to a node gives it, by compression, a parent of higher rank, so a node in group (k, 2<sup>k</sup>] is charged fewer than 2<sup>k</sup> times before its parent is in a higher group for good. The group has at most n/2<sup>k</sup> nodes, so each group costs at most n in total. Altogether: O((m + n) log* n) for m operations.'),
    );

    root.append(section('Running time'));
    root.append(
      p('For n elements and a sequence of m operations (makeSet, union and find; m \u2265 n):'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Structure</th><th>find</th><th>union</th><th>m operations</th></tr></thead><tbody>
        <tr><td>lists, smaller list into larger</td><td class="mono">O(1)</td><td class="mono">O(n)</td><td class="mono">O(m + n log n)</td></tr>
        <tr><td>trees, naive union</td><td class="mono">O(n)</td><td class="mono">O(n)</td><td class="mono">O(mn)</td></tr>
        <tr><td>trees, <b>union by size</b></td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td class="mono">O(m log n)</td></tr>
        <tr><td><b>union by size + path compression</b></td><td class="mono">O(log n) worst</td><td class="mono">O(log n) worst</td><td class="mono">O(m log* n), even O(m \u03b1(n))</td></tr>
      </tbody>` })),
      p('Space is O(n): one parent and one size per element. The union column counts its two finds; linking alone is O(1).'),
      p(`log* n is the <b>iterated logarithm</b>, how many times log<sub>2</sub> takes n down to 1: log* 16 = ${logStar(16)}, log* 65536 = ${logStar(65536)}, and log* n \u2264 5 for every n up to 2<sup>65536</sup>. Goodrich & Tamassia prove the O(m log* n) bound. Tarjan proved the sharper O(m \u03b1(n)), where \u03b1 is the inverse of the Ackermann function and grows even more slowly (\u03b1(n) \u2264 4 for any n you could write down), and showed that this structure cannot do better. Either way, union-find is constant time per operation for every practical purpose, though only <b>amortized</b>: a single find may still climb log<sub>2</sub> n pointers.`),
      callout('note', 'Cheaper compression', '<b>Path halving</b> makes every other node on the path point to its grandparent, in the same single upward loop with no recursion or second pass. It gives the same asymptotic bounds and is what many libraries use.'),
    );

    root.append(checkpoint(quiz));
  },
};
