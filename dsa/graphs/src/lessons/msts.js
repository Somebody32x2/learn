import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { WEIGHTED, prim, kruskal, cut, sortedEdges, primFrames, kruskalFrames, cutFrames, graphFrame, edgeLink } from '../model/graph.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const kw = (s) => `<span class="kw">${s}</span>`;
const cm = (s) => `<span class="cm">${s}</span>`;

function player(title, frames, note, height = 400) {
  const host = h('div');
  const fig = figure({ title, wide: true, note }, host);
  new Player(host, { frames, view: { height } });
  return fig;
}

const kr = kruskal(WEIGHTED);
const pr = prim(WEIGHTED, 'A');

/* ---------- checkpoint ---------- */

const QG = {
  directed: false,
  vertices: [
    { id: 'P', x: 0, y: 70 },
    { id: 'Q', x: 150, y: 0 },
    { id: 'R', x: 150, y: 140 },
    { id: 'S', x: 300, y: 0 },
    { id: 'T', x: 300, y: 140 },
    { id: 'U', x: 450, y: 70 },
  ],
  edges: [
    ['P', 'Q', 4],
    ['P', 'R', 2],
    ['Q', 'R', 5],
    ['Q', 'S', 7],
    ['R', 'T', 9],
    ['S', 'T', 3],
    ['S', 'U', 6],
    ['T', 'U', 8],
    ['Q', 'T', 10],
  ],
};
const qk = kruskal(QG);
const qp = prim(QG, 'P');
const qPrimEdges = qp.order.slice(1).map((v) => `${qp.parent[v]}${v}`);
const QS = ['P', 'Q', 'R'];
const qc = cut(QG, QS);
const qFirstReject = qk.steps.find((s) => s.kind === 'reject').edge;
const qSkipChoices = [qk.tree[2], qFirstReject, qk.tree[3], sortedEdges(QG).at(-1)];
const qCutChoices = ['PR (2), the lightest edge overall', ...[...qc.crossing].reverse().map(([a, c, w]) => `${a}${c} (${w})`)];

const quiz = [
  {
    type: 'pick',
    id: 'graphs.mst.prim',
    prompt: 'Run <b>Prim-Jarník</b> from P. P joins the cloud first; click the other vertices in the order they join it.',
    build: () => ({
      frame: graphFrame(QG, { roles: { vP: 'found' }, tags: { vP: ['1'] } }),
      answer: qp.order.slice(1).map((v) => `v${v}`),
      after: graphFrame(QG, {
        roles: Object.fromEntries(qp.order.slice(1).map((v) => [edgeLink(QG, qp.parent[v], v), 'found'])),
        tags: Object.fromEntries(qp.order.map((v, i) => [`v${v}`, [String(i + 1)]])),
      }),
    }),
    ordered: true,
    labels: qp.order.slice(1).map((_, i) => String(i + 2)),
    view: { height: 240 },
    explain: `Order: <b>${qp.order.join(', ')}</b>, along the edges ${qPrimEdges.join(', ')}. Each time, the next vertex is the one with the lightest edge into the cloud, wherever in the cloud that edge starts.`,
  },
  {
    type: 'mcq',
    id: 'graphs.mst.kruskal',
    prompt: `Now run <b>Kruskal</b> on the same graph. The edges by weight: ${sortedEdges(QG).map(([a, c, w]) => `${a}${c} ${w}`).join(', ')}. Which is the first edge Kruskal <b>skips</b>?`,
    choices: qSkipChoices.map(([a, c, w]) => `${a}${c} (${w})`),
    answer: 1,
    explain: `${qFirstReject[0]}${qFirstReject[1]}: the edges kept before it already join ${qFirstReject[0]} and ${qFirstReject[1]}, so it would close a cycle. Kruskal keeps <b>${qk.tree.map(([a, c]) => a + c).join(', ')}</b> and stops after ${qk.tree.length} = n \u2212 1 edges.`,
  },
  {
    type: 'input',
    id: 'graphs.mst.weight',
    prompt: 'What is the total weight of that minimum spanning tree?',
    answers: [String(qk.weight)],
    placeholder: 'weight',
    explain: `${qk.tree.map(([, , w]) => w).join(' + ')} = <b>${qk.weight}</b>. Prim-Jarník found the same edges in another order: with distinct weights the minimum spanning tree is unique.`,
  },
  {
    type: 'mcq',
    id: 'graphs.mst.cut',
    prompt: `Same graph. Take the cut with {${QS.join(', ')}} on one side and the rest on the other. Which edge does the cut property say must be in every minimum spanning tree?`,
    choices: qCutChoices,
    answer: qCutChoices.length - 1,
    explain: `The edges crossing the cut are ${qc.crossing.map(([a, c, w]) => `${a}${c} ${w}`).join(', ')}. The lightest, <b>${qc.min[0]}${qc.min[1]}</b>, is in a minimum spanning tree (in every one, since weights are distinct). PR is light too, but it does not cross this cut: both its ends are on the same side.`,
  },
  {
    type: 'mcq',
    id: 'graphs.mst.dense',
    prompt: 'A dense graph has m close to n<sup>2</sup>. Which way of running an MST algorithm is asymptotically fastest?',
    choices: ['Prim-Jarník with an unsorted array as the priority queue: O(n<sup>2</sup>)', 'Prim-Jarník with a heap: O(m log n)', 'Kruskal with union-find: O(m log n)', 'All three are the same'],
    answer: 0,
    explain: 'With m \u2248 n<sup>2</sup>, the heap and Kruskal both cost about n<sup>2</sup> log n. An unsorted array makes removeMin O(n) (n times: n<sup>2</sup>) but lowering a key O(1) (m times), for <b>O(n<sup>2</sup>)</b> in all. On sparse graphs the heap wins.',
  },
  {
    type: 'mcq',
    id: 'graphs.mst.negative',
    prompt: 'Some edge weights are negative. Do Prim-Jarník and Kruskal still return a minimum spanning tree?',
    choices: ['Yes, unchanged', 'Only Kruskal does', 'Only Prim-Jarník does', 'No: add a constant to every weight first'],
    answer: 0,
    explain: 'Both only <b>compare</b> weights, and the cut property argument never uses that weights are positive. So yes, unchanged. (Adding a constant to every weight would also keep the same tree, since every spanning tree has exactly n \u2212 1 edges, but it is not needed. Shortest paths are different: there negative weights break Dijkstra.)',
  },
];

/* ---------- chapter ---------- */

export default {
  id: 'msts',
  title: 'Minimum spanning trees',
  group: 'Spanning trees',
  blurb: 'Connect every vertex with the lightest set of edges. The cut property says which edges are safe; Prim-Jarník grows one tree, Kruskal merges a forest. Both in O(m log n).',
  quiz,
  render(root) {
    root.append(
      p('Wire up n buildings, lay pipes between towns, or link the nodes of a network, where each possible connection has a cost. You want every site connected, and you want to pay as little as possible. In a connected, undirected graph with edge weights, a <b>spanning tree</b> is a set of edges that connects all n vertices and has no cycle; it always has exactly n \u2212 1 edges. A <b>minimum spanning tree</b> (MST) is one whose total weight is as small as possible.'),
      p('An optimal set of connections never contains a cycle (dropping the heaviest edge of a cycle would keep everything connected and cost less, or the same), which is why the answer is a tree. A graph can have a huge number of spanning trees, so trying them all is hopeless. Two greedy algorithms find an MST quickly, and both rest on one fact.'),
    );

    root.append(section('The cut property'));
    root.append(
      p('A <b>cut</b> splits the vertices into two nonempty groups, S and V \u2212 S. An edge <b>crosses</b> the cut when its ends are on different sides. Any spanning tree has to use at least one crossing edge, or the two sides would not be connected.'),
      callout('key', 'Cut property', 'For any cut, a lightest edge crossing it belongs to some minimum spanning tree. If all weights are distinct, it belongs to every one.<br><b>Why:</b> take an MST T without that edge e = (u, v). T has a path from u to v, and since u and v are on different sides, the path crosses the cut along some edge f. Swap f out and e in: still connected, still n \u2212 1 edges, so still a spanning tree, and weight(e) \u2264 weight(f) means it is no heavier. So a minimum one contains e.'),
    );
    root.append(player('Cuts along the way: the lightest crossing edge is always safe', cutFrames(WEIGHTED, 'A'), 'S (light blue, tagged S) against the rest. Blue edges cross the cut; the darkest is the lightest of them. Green edges were chosen at earlier cuts.', 360));
    root.append(
      p('Both algorithms below add one edge at a time, always the lightest edge across some cut that no chosen edge crosses yet. By the cut property every edge they add is safe, so they end with a minimum spanning tree.'),
    );

    root.append(section('Prim-Jarník: grow one tree'));
    root.append(
      p('Start from any root vertex. The vertices joined so far form a <b>cloud</b>, and the cut is the cloud against everything else. At each step, add the lightest edge leaving the cloud, together with the vertex at its far end. To find that edge fast, every vertex v outside the cloud keeps a <b>key</b>: the weight of the cheapest edge known from the cloud to v. The keys live in a priority queue. It is the same loop as Dijkstra\u2019s algorithm, except that a key is one edge weight, not a path length.'),
      h('pre', { class: 'code reveal', html: `${kw('Algorithm')} PrimJarnik(G, r):
  key[r] \u2190 0;  key[v] \u2190 \u221e for every other v
  Q \u2190 priority queue of all vertices, by key
  ${kw('while')} Q ${kw('is not')} empty:
    u \u2190 Q.removeMin()                  ${cm('// joins the cloud')}
    ${kw('if')} u \u2260 r: add edge (parent[u], u) to T
    ${kw('for each')} edge (u, z) ${kw('with')} z ${kw('in')} Q:
      ${kw('if')} weight(u, z) &lt; key[z]:
        key[z] \u2190 weight(u, z);  parent[z] \u2190 u
        update z\u2019s key in Q
  ${kw('return')} T` }),
    );
    root.append(player('Prim-Jarník from A', primFrames(WEIGHTED, 'A'), 'The number beside a vertex is its key. Green: in the cloud. Blue: a vertex\u2019s best edge into the cloud so far. The queue below is in key order.'));
    root.append(
      p(`From A the tree grows in the order ${pr.order.join(', ')}, total weight ${pr.weight}.`),
    );

    root.append(section('Kruskal: merge a forest'));
    root.append(
      p('Kruskal does not grow from one place. Start with n separate one-vertex <b>clusters</b>. Look at the edges from lightest to heaviest. An edge whose ends are in different clusters is the lightest edge leaving either cluster (every lighter one was already looked at), so by the cut property it is safe: keep it and merge the two clusters. An edge inside one cluster would close a cycle: skip it. Stop after n \u2212 1 edges.'),
      h('pre', { class: 'code reveal', html: `${kw('Algorithm')} Kruskal(G):
  ${kw('for each')} vertex v: makeCluster(v)
  ${kw('for each')} edge (u, v) ${kw('in order of')} weight:
    ${kw('if')} find(u) \u2260 find(v):          ${cm('// different clusters')}
      add (u, v) to T;  union(u, v)
    ${kw('if')} T has n \u2212 1 edges: ${kw('break')}
  ${kw('return')} T` }),
      p('Keeping track of the clusters is the job of a <b>partition</b> (union-find) structure: makeCluster, union and find are its three operations, and <a href="../partitions/">Disjoint partitions &amp; union-find</a> builds it two ways and times them. The pill above each vertex names its cluster.'),
    );
    root.append(player('Kruskal, edge by edge', kruskalFrames(WEIGHTED), 'Green: kept. Faint: skipped because both ends were already in one cluster. The row below lists the edges in weight order.'));
    root.append(
      p(`Kruskal keeps ${kr.tree.map(([a, c]) => a + c).join(', ')}: the same tree as Prim-Jarník, weight ${kr.weight}, found in a different order.`),
    );

    root.append(section('Running times'));
    root.append(
      p('For a connected graph with n vertices and m edges (so m \u2265 n \u2212 1), stored as adjacency lists:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Algorithm</th><th>Where the time goes</th><th>Total</th></tr></thead><tbody>
        <tr><td>Prim-Jarník, heap</td><td>n removeMins and up to m key changes, each O(log n)</td><td class="mono">O(m log n)</td></tr>
        <tr><td>Prim-Jarník, unsorted array</td><td>n removeMins scanning n slots; key changes O(1)</td><td class="mono">O(n<sup>2</sup>)</td></tr>
        <tr><td>Kruskal, union-find</td><td>sorting m edges dominates; finds and unions are nearly O(1) each</td><td class="mono">O(m log n)</td></tr>
      </tbody>` })),
      p('Sorting costs O(m log m), which is O(m log n) because m &lt; n<sup>2</sup>. Pick the heap version or Kruskal for sparse graphs and the array version when m is near n<sup>2</sup>. If the graph is not connected, Kruskal (run to the end of the edge list) gives a minimum spanning forest, one tree per component.'),
      callout('note', 'Not shortest paths', 'An MST minimizes the total weight of the whole network, not the distance between any two vertices: the tree path between two sites can be much longer than the shortest path. For distances see <a href="../dijkstra/">shortest paths</a>.'),
    );

    root.append(checkpoint(quiz));
  },
};
