import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { TASKS, topoSort, dfsTopo, isTopological, topoFrames, graphFrame } from '../model/graph.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const kw = (s) => `<span class="kw">${s}</span>`;
const cm = (s) => `<span class="cm">${s}</span>`;

/** TASKS plus one edge that closes a cycle (H must come before E, but E is before H). */
const LOOPED = { ...TASKS, edges: [...TASKS.edges, ['H', 'C', undefined, 40]] };

const SAMPLES = { TASKS: { label: 'A DAG', graph: TASKS }, LOOPED: { label: 'With a cycle', graph: LOOPED } };

function topoFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Topological sort: output a vertex nothing waits on, repeat',
      wide: true,
      tools: [segmented(Object.entries(SAMPLES).map(([value, s]) => ({ value, label: s.label })), 'TASKS', (v) => player.load(topoFrames(SAMPLES[v].graph)), { label: 'Which graph' })],
      note: 'The number beside a vertex is its in-count: edges still coming in from vertices not yet output. Blue: ready (in-count 0, on the stack). Green, with its rank: output. Faint edges no longer count.',
    },
    host,
  );
  player = new Player(host, { frames: topoFrames(TASKS), view: { height: 400 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const QD = {
  directed: true,
  vertices: [
    { id: 'P', x: 0, y: 0 },
    { id: 'Q', x: 0, y: 140 },
    { id: 'R', x: 160, y: 70 },
    { id: 'S', x: 320, y: 0 },
    { id: 'T', x: 320, y: 140 },
    { id: 'U', x: 480, y: 70 },
  ],
  edges: [
    ['P', 'R'],
    ['Q', 'R'],
    ['Q', 'T'],
    ['R', 'S'],
    ['R', 'T'],
    ['S', 'U'],
    ['T', 'U'],
  ],
};
const qr = topoSort(QD);
const QCAND = [
  ['Q', 'P', 'R', 'T', 'S', 'U'],
  ['P', 'R', 'Q', 'S', 'T', 'U'],
  ['P', 'Q', 'S', 'R', 'T', 'U'],
  ['Q', 'T', 'P', 'R', 'S', 'U'],
];
const qOk = QCAND.map((o) => isTopological(QD, o));
const qBad = (o) => QD.edges.find(([a, c]) => o.indexOf(a) > o.indexOf(c));
const qFirsts = QD.vertices.map((v) => v.id).filter((v) => !QD.edges.some((e) => e[1] === v));

const quiz = [
  {
    type: 'pick',
    id: 'graphs.dag.order',
    prompt: 'Run the in-count algorithm on this DAG: the ready vertices sit on a <b>stack</b>, pushed in alphabetical order, so the last one pushed is taken first. Click the vertices in the order they are output.',
    build: () => ({
      frame: graphFrame(QD),
      answer: qr.order.map((v) => `v${v}`),
      after: graphFrame(QD, { tags: Object.fromEntries(qr.order.map((v, i) => [`v${v}`, [`#${i + 1}`]])) }),
    }),
    ordered: true,
    labels: qr.order.map((_, i) => String(i + 1)),
    view: { height: 240 },
    explain: `Output: <b>${qr.order.join(', ')}</b>. At the start ${qFirsts.join(' and ')} have in-count 0; ${qFirsts.at(-1)} was pushed last, so it comes out first. Each output lowers the in-counts of its out-neighbors, and a vertex is pushed the moment its count reaches 0. With a queue instead of a stack you would get another order that is just as valid.`,
  },
  {
    type: 'mcq',
    id: 'graphs.dag.valid',
    prompt: 'Which of these is <b>not</b> a topological order of the same DAG?',
    choices: QCAND.map((o) => o.join(', ')),
    answer: qOk.indexOf(false),
    explain: (() => {
      const bad = QCAND[qOk.indexOf(false)];
      const [a, c] = qBad(bad);
      return `In <b>${bad.join(', ')}</b> the edge ${a} \u2192 ${c} points backwards: ${c} comes before ${a}. The other three put every edge\u2019s tail before its head. A DAG usually has many topological orders; any of them is a correct answer.`;
    })(),
  },
  {
    type: 'mcq',
    id: 'graphs.dag.cycle',
    prompt: 'The algorithm stops with vertices left over: the stack is empty, yet some vertices were never output. What does that tell you?',
    choices: ['The graph has a directed cycle, so no topological order exists', 'The graph is disconnected', 'The stack should have been a queue', 'Some vertex has out-degree 0'],
    answer: 0,
    explain: 'Every leftover vertex still has an in-edge from another leftover vertex. Walk backwards along such edges: there are finitely many leftovers, so the walk must repeat a vertex, and that is a <b>directed cycle</b>. Disconnected DAGs sort fine (each piece just has its own sources), and a queue would get stuck at the same point.',
  },
  {
    type: 'mcq',
    id: 'graphs.dag.dfs',
    prompt: 'You run DFS over a whole DAG (restarting until every vertex is visited) and list the vertices as they <b>finish</b>. How do you get a topological order from that list?',
    choices: ['Reverse it', 'Use it as is', 'Sort it by discovery time', 'It does not give one'],
    answer: 0,
    explain: `For every edge u \u2192 v, v finishes before u: if v was unvisited, it is finished inside u\u2019s call; if it was visited, it cannot be active (that would be a back edge, a cycle), so it is already finished. So <b>reverse finishing order</b> puts every edge forward. For the eight tasks above it gives ${dfsTopo(TASKS).join(', ')}.`,
  },
];

/* ---------- chapter ---------- */

export default {
  id: 'dags',
  title: 'DAGs and topological sort',
  group: 'Traversals',
  blurb: 'Directed graphs with no cycles model "this before that". Put every vertex in an order that respects all the edges, in O(n + m), or find out that a cycle makes it impossible.',
  quiz,
  render(root) {
    root.append(
      p('Some directed graphs describe dependencies: course prerequisites, build steps where one file needs another compiled first, the cells of a spreadsheet that read other cells. An edge u \u2192 v says <b>u must come before v</b>. Such a graph is only usable if it has no directed cycle, since a cycle would say that a task has to come before itself. A directed graph with no directed cycle is a <b>directed acyclic graph</b>, or <b>DAG</b>.'),
      p('A <b>topological order</b> of a directed graph lists all its n vertices so that every edge points forward: whenever u \u2192 v is an edge, u is listed before v. Do the tasks in that order and every task runs after everything it needs.'),
      callout('key', 'Topological order exists exactly for DAGs', 'If there is a directed cycle, its vertices cannot all point forward: the first of them in any listing has an edge coming in from a later one. Conversely, a DAG always has a vertex with in-degree 0 (walking backwards along in-edges would otherwise go forever and repeat a vertex, a cycle). Put it first, delete it, and the rest is still a DAG: repeat. That argument is also the algorithm.'),
    );

    root.append(section('Sorting by in-counts'));
    root.append(
      p('Deleting vertices is not necessary. Keep, for each vertex, an <b>in-count</b>: how many of its in-edges come from vertices not yet output. A vertex is ready when its count is 0. Output a ready vertex, and lower the count of each of its out-neighbors; any that reach 0 become ready.'),
      h('pre', { class: 'code reveal', html: `${kw('Algorithm')} TopologicalSort(G):
  S \u2190 empty stack                     ${cm('// ready vertices')}
  ${kw('for each')} vertex v:
    inCount[v] \u2190 in-degree of v
    ${kw('if')} inCount[v] = 0: S.push(v)
  i \u2190 1
  ${kw('while')} S ${kw('is not')} empty:
    u \u2190 S.pop();  rank[u] \u2190 i;  i \u2190 i + 1
    ${kw('for each')} outgoing edge (u, w):
      inCount[w] \u2190 inCount[w] \u2212 1
      ${kw('if')} inCount[w] = 0: S.push(w)
  ${kw('if')} i \u2264 n: report "G has a directed cycle"` }),
      p('The stack could just as well be a queue or any container: it only holds vertices that are free to go next. Switch the figure to the graph with one extra edge, H \u2192 C, to see the algorithm get stuck on a cycle.'),
    );
    root.append(topoFigure());
    root.append(
      p('<b>Running time.</b> Computing in-degrees reads every edge once. After that each vertex is pushed and popped once, and each edge lowers one count once, when its tail is output. With an adjacency list that is <b>O(n + m)</b> time, and O(n) extra space for the counts and the stack.'),
    );

    root.append(section('The DFS view'));
    root.append(
      p(`Depth-first search gives a second O(n + m) algorithm. A directed graph is acyclic exactly when a full DFS finds no back edge. When there is none, every edge u \u2192 v ends at a vertex that finishes before u does, so listing the vertices in <b>reverse order of finishing</b> is a topological order. For the eight tasks: ${dfsTopo(TASKS).join(', ')}, a different order from the in-count one (${topoSort(TASKS).order.join(', ')}) and just as correct.`),
      callout('note', 'Where this goes next', 'Once vertices are in topological order, many questions about DAGs take one pass: the longest chain of tasks (the least time a project can take if independent tasks run in parallel), the number of paths between two vertices, or shortest paths with negative weights, all by handling the vertices left to right.'),
    );

    root.append(checkpoint(quiz));
  },
};
