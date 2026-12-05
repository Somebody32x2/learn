import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { runLists, listFrame } from '../model/lists.js';
import { run, forestFrame } from '../model/union-find.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const opText = ([kind, a, b]) => (kind === 'find' ? `find(${a})` : `union(${a}, ${b})`);
const setText = (xs) => `{${[...xs].sort((a, b) => a - b).join(', ')}}`;

/* ---------- figure: one partition, two ways to store it ---------- */

const N = 8;
const AOPS = [
  ['union', 4, 1],
  ['union', 1, 0],
  ['union', 3, 2],
  ['union', 6, 2],
  ['union', 7, 6],
];
const asLists = runLists(N, AOPS);
const asTrees = run(N, AOPS, { bySize: true });
const clusters = asLists.lists;

function viewsFigure() {
  let player;
  const host = h('div');
  const frames = {
    lists: () => [listFrame(asLists, { caption: `Each cluster is a list whose first position is its leader (${clusters.map((l) => l[0]).join(', ')}); every position refers to its list.` })],
    trees: () => [forestFrame(asTrees, { sizes: true, caption: `Each cluster is a tree of parent pointers whose root is its leader (${clusters.map((l) => l[0]).join(', ')}); the pill is the cluster\u2019s size.` })],
  };
  const fig = figure(
    {
      title: `One partition of 0 to ${N - 1}`,
      wide: true,
      tools: [segmented([{ value: 'lists', label: 'Sequences' }, { value: 'trees', label: 'Trees' }], 'lists', (v) => player.load(frames[v]()), { label: 'Stored as' })],
      note: `The clusters ${clusters.map(setText).join(', ')}, made by makeCluster(0), \u2026, makeCluster(${N - 1}), then ${AOPS.map(opText).join(', ')}. Both structures hold the same clusters with the same leaders; the next two chapters build each one.`,
    },
    host,
  );
  player = new Player(host, { frames: frames.lists(), view: { height: 380 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const CN = 6;
const COPS = [
  ['union', 0, 1],
  ['union', 2, 3],
  ['union', 1, 3],
  ['union', 4, 5],
  ['union', 0, 2],
];
const cDone = runLists(CN, COPS);

const quiz = [
  {
    type: 'input',
    id: 'partitions.adt.count',
    prompt: `makeCluster(x) for x = 0 to ${CN - 1}, then ${COPS.map(opText).join(', ')}. How many clusters are left?`,
    answers: [String(cDone.lists.length)],
    placeholder: 'clusters',
    explain: `<b>${cDone.lists.length}</b>: ${cDone.lists.map(setText).join(' and ')}. Each union of two different clusters leaves one fewer; the last one, ${opText(COPS.at(-1))}, finds 0 and 2 already together and changes nothing. ${CN} clusters, ${CN - cDone.lists.length} real merges.`,
  },
  {
    type: 'mcq',
    id: 'partitions.adt.not',
    prompt: 'Which of these is <b>not</b> something the partition ADT promises to do efficiently?',
    choices: [
      'Tell whether p and q are in the same cluster',
      'Merge the clusters of p and q',
      'List every element of p\u2019s cluster',
      'Add a new element in a cluster of its own',
    ],
    answer: 2,
    explain: 'find(p) = find(q) answers "same cluster?", union merges and makeCluster adds. There is no iteration over a cluster and no "does this cluster contain x?" test: giving those up is what lets the tree version store nothing but a parent per element. When you need them too, use a Set or a Map.',
  },
  {
    type: 'mcq',
    id: 'partitions.adt.kruskal',
    prompt: 'Kruskal\u2019s algorithm takes the edges in order of weight. It reaches edge (u, v) and find(u) = find(v). What does it do?',
    choices: [
      'Adds the edge and calls union(u, v)',
      'Skips the edge: u and v are already connected by chosen edges, so it would close a cycle',
      'Calls union(u, v) without adding the edge, to merge their clusters',
      'Stops: the spanning tree is complete',
    ],
    answer: 1,
    explain: 'The clusters are the connected pieces of the edges chosen so far. The same leader means the chosen edges already connect u and v, so (u, v) would make a cycle, and a minimum spanning tree has none: skip it. With different leaders the edge is added and union(u, v) merges the two pieces. union on two positions of one cluster changes nothing, and the algorithm stops after n \u2212 1 edges, not at the first skipped one.',
  },
];

export default {
  id: 'partition-adt',
  title: 'The partition ADT',
  blurb: 'Clusters that never overlap and only ever merge, each named by a leader: makeCluster, union and find, and the problems they answer, Kruskal\u2019s first.',
  quiz,
  render(root) {
    root.append(
      p('Kruskal\u2019s algorithm keeps a forest of trees and now and then merges two neighbors. Behind it is a more general problem: n elements split into <b>disjoint</b> groups, every element in exactly one, and the groups only ever grow by merging. Which computers can reach each other as cables get plugged in? Which pixels belong to the same blob? Which variables in a program must have the same type?'),
      p('A <b>partition</b> data structure manages exactly this. To avoid confusion with the Set ADT, its groups are called <b>clusters</b>. A partition does not let you walk through a cluster or ask whether a cluster contains some element; it only needs to tell clusters apart. For that, each cluster has one designated element, its <b>leader</b>, and two elements are in the same cluster exactly when they have the same leader.'),
    );

    root.append(section('Three operations'));
    root.append(
      p('The partition ADT works with <b>positions</b>, one per element, so an operation reaches its element in O(1) without searching for it:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Method</th><th>What it does</th></tr></thead><tbody>
        <tr><td class="mono">makeCluster(x)</td><td>creates a new cluster holding only the new element x, and returns x\u2019s position</td></tr>
        <tr><td class="mono">union(p, q)</td><td>merges the cluster containing position p with the cluster containing position q (nothing happens if they are already one)</td></tr>
        <tr><td class="mono">find(p)</td><td>returns the position of the <b>leader</b> of the cluster containing p</td></tr>
      </tbody>` })),
      p('So "are p and q together?" is find(p) = find(q). The structure is also called <b>union-find</b> or <b>disjoint sets</b>, and the leader a <b>representative</b>.'),
    );
    root.append(viewsFigure());

    root.append(section('What it is for'));
    root.append(
      p('<b>Kruskal\u2019s algorithm</b> is the classic user: every vertex starts with makeCluster, an edge (u, v) is kept only when find(u) \u2260 find(v), and keeping it calls union(u, v). Kruskal does up to 2m finds and n \u2212 1 unions, and how fast they are decides whether sorting the edges stays the slowest part.'),
      p('The same pattern answers <b>connectivity</b> as edges arrive one by one (union on each edge, compare finds to ask), labels <b>connected regions</b> in an image, and decides <b>equivalence</b>: given facts like a = b and b = c, union each pair, and a = c holds when find(a) = find(c). Compilers do this to unify types.'),
      callout('note', 'Two implementations ahead', 'Store each cluster as a <b>sequence</b> and find is O(1) while union moves positions; store it as a <b>tree</b> of parent pointers and union is O(1) once the roots are known while find climbs. With the right rules, a whole series of k operations costs O(k + n log n) for sequences and O(k log* n) for trees.'),
    );

    root.append(checkpoint(quiz));
  },
};
