import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { BUILD16, FINDS16, run, depth, maxHeight, logStar, staleSizes, subtreeSizes, forestFrame, runFrames } from '../model/union-find.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);

/* ---------- figure ---------- */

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

// The 16-element tree after find(0) with compression: whose stored size is now wrong?
const zAfter = run(16, [['find', 0]], { compress: true, from: built16 });
const zPath = zAfter.steps.find((s) => s.kind === 'find').path;
const zStale = staleSizes(zAfter);
const zNow = subtreeSizes(zAfter.parent);

const LS = 65536;

const quiz = [
  {
    type: 'pick',
    id: 'partitions.compress.moved',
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
    id: 'partitions.compress.stale',
    prompt: `The 16-element tree from the figure, right after <b>find(0)</b> with compression. The pill on each node is its stored <span class="mono">size</span>, last set when it was a root. Click every node whose stored size no longer equals the number of elements in its subtree.`,
    build: () => ({
      frame: forestFrame(zAfter, { array: false, sizes: 'all' }),
      answer: zStale.map((v) => `v${v}`),
    }),
    view: { height: 320 },
    explain: () => `<b>${zStale.join(', ')}</b>. find(0) climbed ${zPath.join(' \u2192 ')}, and compression moved the nodes below each of ${zStale.join(', ')} up to the root, so their subtrees shrank (to ${zStale.map((v) => `${zNow[v]} for ${v}`).join(', ')}) while their stored sizes did not. 0 kept its whole subtree, and the root still counts all 16. Nothing goes wrong: union by size only ever reads the size of a <b>root</b>, and compression never changes a root\u2019s size, so nobody fixes the others.`,
  },
  {
    type: 'input',
    id: 'partitions.compress.logstar',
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
    id: 'partitions.compress.worst',
    prompt: 'Union by size <b>and</b> path compression. What is the worst-case cost of a <b>single</b> find on n elements?',
    choices: ['O(1)', 'O(log* n)', 'O(log n)', 'O(n)'],
    answer: 2,
    explain: `O(log* n) is an <b>amortized</b> bound: the average over a whole sequence of operations. One find can still climb a full path, up to log<sub>2</sub> n hops: in the 16-element figure the first find(0) takes ${depth(built16.parent, 0)} hops. Compression then makes later finds cheap, which pays for it. O(n) is the naive union\u2019s worst case; union by size alone already caps a path at log<sub>2</sub> n.`,
  },
  {
    type: 'mcq',
    id: 'partitions.compress.nodes',
    prompt: 'Path compression runs during a find on a tree of n nodes. What happens to the number of nodes in the tree?',
    choices: ['It can go down', 'It can go up', 'It stays the same', 'It halves'],
    answer: 2,
    explain: 'Compression only rewires parent pointers inside one tree: every node stays, in the same cluster, under the same root. What changes is the shape (shorter paths) and, for the nodes that lost descendants, whether their stored size is still right.',
  },
];

export default {
  id: 'path-compression',
  title: 'Path compression and log* n',
  blurb: 'Every find points the nodes it passed straight at the root. With union by size, k operations take O(k log* n): constant per operation in practice.',
  quiz,
  render(root) {
    root.append(
      p('A find walks from x to the root anyway. <b>Path compression</b> uses the walk: once the root is known, every node passed on the way gets its parent pointer set to the root. The find costs about twice as much, but every later find from any of those nodes, or from anything below them, is shorter.'),
      h('pre', { class: 'code reveal', html: `<span class="kw">Algorithm</span> find(x):
  <span class="kw">if</span> parent[x] \u2260 x:
    parent[x] \u2190 find(parent[x])     <span class="cm">// the root, found recursively</span>
  <span class="kw">return</span> parent[x]` }),
      p('The recursion returns the root up the path, and each node on the way stores it. union calls find on both of its positions, so it compresses too. Union by size still reads the sizes of roots only, and compression never changes which nodes are roots or how many elements a tree has, so the two heuristics work together unchanged:'),
    );
    root.append(compressFigure());
    root.append(
      callout('note', 'Sizes below the root go stale', 'A node\u2019s size field was right when it last was a root. Compression moves nodes out from under it, so its field can overcount afterwards. That is harmless: only roots\u2019 sizes are ever read, and a node that is not a root never becomes one again.'),
    );

    root.append(section('log* n'));
    root.append(
      p(`The bound for both heuristics together uses the <b>iterated logarithm</b> log* n, the number of times you can apply log<sub>2</sub> before the value drops below 2 (equivalently, to 1 or less). It is the inverse of the tower of twos 2<sup>2<sup>\u22c5\u22c5\u22c5</sup></sup>, so it grows absurdly slowly: log* 16 = ${logStar(16)}, log* 65536 = ${logStar(65536)}.`),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>smallest n</th><td class="mono">2</td><td class="mono">2<sup>2</sup> = 4</td><td class="mono">2<sup>2<sup>2</sup></sup> = 16</td><td class="mono">2<sup>2<sup>2<sup>2</sup></sup></sup> = 65,536</td><td class="mono">2<sup>65,536</sup></td></tr></thead><tbody>
        <tr><th>log* n</th>${[2, 4, 16, 65536].map((n) => `<td class="mono">${logStar(n)}</td>`).join('')}<td class="mono">${logStar(65536) + 1}</td></tr>
      </tbody>` })),
      callout('key', 'k operations in O(k log* n)', 'With union by size and path compression, any sequence of k makeCluster, union and find operations on an initially empty partition with at most n elements takes <b>O(k log* n)</b> time. For any n that fits in a computer, log* n \u2264 5, so every operation is constant time in practice, though only <b>amortized</b>: a single find can still climb log<sub>2</sub> n pointers.'),
      callout('note', 'Where log* n comes from (a sketch)', 'Call a node\u2019s <b>rank</b> the height its subtree would have if nothing were ever compressed. Union by size gives a node of rank r at least 2<sup>r</sup> descendants, so at most n/2<sup>r</sup> nodes have rank r, and ranks strictly increase up every path. Put the ranks into groups (k, 2<sup>k</sup>]: {0, 1}, {2}, {3, 4}, 5 to 16, 17 to 65536, \u2026; there are about log* n groups. Charge each hop of a find to the find if it crosses into a higher group or reaches the root (at most log* n + 1 per find), and to the node otherwise. Every charge to a node gives it, by compression, a parent of higher rank, so a node in group (k, 2<sup>k</sup>] is charged fewer than 2<sup>k</sup> times before its parent is in a higher group, and the group holds at most n/2<sup>k</sup> nodes: n charges per group, n log* n in all. Tarjan sharpened this to O(k \u03b1(n)), with \u03b1 the inverse Ackermann function, and showed that this structure cannot do better.'),
    );

    root.append(section('Running time, all together'));
    root.append(
      p('For n elements and a sequence of k operations (makeCluster, union and find; k \u2265 n):'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Structure</th><th>find</th><th>union</th><th>k operations</th></tr></thead><tbody>
        <tr><td>sequences, smaller into larger</td><td class="mono">O(1)</td><td class="mono">O(n)</td><td class="mono">O(k + n log n)</td></tr>
        <tr><td>trees, naive union</td><td class="mono">O(n)</td><td class="mono">O(n)</td><td class="mono">O(kn)</td></tr>
        <tr><td>trees, <b>union by size</b></td><td class="mono">O(log n)</td><td class="mono">O(log n)</td><td class="mono">O(k log n)</td></tr>
        <tr><td><b>union by size + path compression</b></td><td class="mono">O(log n) worst</td><td class="mono">O(log n) worst</td><td class="mono">O(k log* n)</td></tr>
      </tbody>` })),
      p('Space is O(n) for every row: a list reference or a parent, and a size, per element. The union column counts its two finds; linking alone is O(1).'),
      callout('note', 'Cheaper compression', '<b>Path halving</b> makes every other node on the path point to its grandparent, in the same single upward loop with no recursion or second pass. It gives the same asymptotic bounds and is what many libraries use.'),
    );

    root.append(checkpoint(quiz));
  },
};
