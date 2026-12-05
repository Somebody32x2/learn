import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { SMALL, STRUCTURES, adjacency, lookupFrames } from '../model/graph.js';

const section = (title) => h('h2', { class: 'reveal', html: title });

/* ---------- figure ---------- */

const OPS = {
  inc: { label: 'incident(B)', op: ['incident', 'B'] },
  hit: { label: 'getEdge(C, E)', op: ['getEdge', 'C', 'E'] },
  miss: { label: 'getEdge(A, D)', op: ['getEdge', 'A', 'D'] },
};

function lookupFigure() {
  let kind = 'adjacency list';
  let op = 'inc';
  let player;
  const host = h('div');
  const load = () => player.load(lookupFrames(SMALL, kind, OPS[op].op).frames);
  const fig = figure(
    {
      title: 'One graph, four structures',
      wide: true,
      tools: [
        segmented(STRUCTURES.map((s) => ({ value: s, label: s.replace('adjacency', 'adj.') })), kind, (v) => ((kind = v), load()), { label: 'Structure' }),
        segmented(Object.entries(OPS).map(([value, o]) => ({ value, label: o.label })), op, (v) => ((op = v), load()), { label: 'Operation' }),
      ],
      note: 'incident(u) reports every edge at u (outgoingEdges in a directed graph). The badge counts the entries the structure has to look at. Dark: the vertex asked about; outlined: the entry being read; green: an entry reported; faint: entries read for nothing.',
    },
    host,
  );
  player = new Player(host, { frames: lookupFrames(SMALL, kind, OPS[op].op).frames, view: { height: 440 } });
  return fig;
}

/* ---------- checkpoint ---------- */

const out = adjacency(SMALL);
const qGet = lookupFrames(SMALL, 'adjacency list', ['getEdge', 'B', 'E']).examined;
const BIG = 10000;

const quiz = [
  {
    type: 'input',
    id: 'graphs.rep.getedge',
    prompt: `In the figure\u2019s graph, stored as an <b>adjacency list</b>, how many list entries does getEdge(B, E) read before it can answer?`,
    answers: [String(qGet)],
    placeholder: 'entries',
    explain: `B\u2019s list has ${out.get('B').length} entries (${out.get('B').map((e) => e.to).join(', ')}), E\u2019s has ${out.get('E').length} (${out.get('E').map((e) => e.to).join(', ')}). Scan the shorter one, E\u2019s: <b>${qGet}</b> entries, neither of them B, so there is no edge. That is O(min(deg u, deg v)). An adjacency map would answer with one hash lookup.`,
  },
  {
    type: 'mcq',
    id: 'graphs.rep.matrix',
    prompt: `A road network has ${BIG.toLocaleString('en-US')} intersections and about 3 roads at each. Roughly how many cells does an adjacency matrix for it need?`,
    choices: ['about 15,000', 'about 30,000', `${(BIG * BIG).toLocaleString('en-US')}`, `${(BIG * 3).toLocaleString('en-US')} plus ${BIG.toLocaleString('en-US')}`],
    answer: 2,
    explain: `A matrix has a cell for every ordered pair of vertices, edge or not: n<sup>2</sup> = <b>${(BIG * BIG).toLocaleString('en-US')}</b>. The graph itself has only about 3n/2 = 15,000 edges, so almost every cell is empty. An adjacency list or map needs O(n + m), here a few tens of thousands of entries.`,
  },
  {
    type: 'mcq',
    id: 'graphs.rep.best',
    prompt: 'You need getEdge(u, v) in O(1) expected time <b>and</b> the edges at v in O(deg v) time, in O(n + m) space. Which structure?',
    choices: ['Edge list', 'Adjacency list', 'Adjacency map', 'Adjacency matrix'],
    answer: 2,
    explain: 'The <b>adjacency map</b> keeps, for each vertex, a hash map from neighbor to edge: one lookup answers getEdge, walking the map lists the deg v edges, and the maps hold 2m entries in total. A list needs O(min(deg u, deg v)) for getEdge; a matrix has O(1) getEdge but O(n) for the edges at v and O(n<sup>2</sup>) space; an edge list is O(m) for both.',
  },
  {
    type: 'mcq',
    id: 'graphs.rep.row',
    prompt: 'Why does outgoingEdges(v) take O(n) time with an adjacency matrix, even if v has only one edge?',
    choices: [
      'Nothing records where v\u2019s edges are, so every cell of v\u2019s row must be read',
      'The matrix has to be copied first',
      'Each cell holds a list of length n',
      'It only takes O(deg v); the matrix is as fast as a list here',
    ],
    answer: 0,
    explain: 'Row v has n cells, one per possible neighbor, and an empty cell looks just like any other until you read it. The adjacency list stores only the edges that exist, which is why it gets O(deg v).',
  },
];

/* ---------- chapter ---------- */

const T = (cells) => cells.map((c) => `<td class="mono">${c}</td>`).join('');

export default {
  id: 'representations',
  title: 'Storing a graph',
  group: 'Graphs',
  blurb: 'Edge list, adjacency list, adjacency map, adjacency matrix: what each stores, how it answers getEdge and incident edges, and the running-time table that decides between them.',
  quiz,
  render(root) {
    root.append(
      p('A graph structure stores vertices and edges as objects (each can carry an element: a name, a weight) and answers questions about them. The ones that matter most to algorithms:'),
      h('ul', { class: 'reveal', html: `
        <li><span class="mono">numVertices()</span>, <span class="mono">numEdges()</span>, and iterations <span class="mono">vertices()</span>, <span class="mono">edges()</span>;</li>
        <li><span class="mono">getEdge(u, v)</span>: the edge from u to v, or null if there is none;</li>
        <li><span class="mono">outDegree(v)</span>, <span class="mono">inDegree(v)</span>, and the edges themselves, <span class="mono">outgoingEdges(v)</span> and <span class="mono">incomingEdges(v)</span> (for an undirected graph, both mean the edges incident to v);</li>
        <li>updates: <span class="mono">insertVertex(x)</span>, <span class="mono">insertEdge(u, v, x)</span>, <span class="mono">removeVertex(v)</span> (with all its edges), <span class="mono">removeEdge(e)</span>.</li>
      ` }),
      p('Four classic structures, from least to most organized:'),
      h('ol', { class: 'steps reveal', html: `
        <li><b>Edge list</b>: one unordered list of all vertices and one of all edges. Each edge knows its two ends, but no vertex knows its edges.</li>
        <li><b>Adjacency list</b>: the edge list, plus for every vertex a list of its incident edges (in a directed graph, one list for outgoing and one for incoming).</li>
        <li><b>Adjacency map</b>: the same, but each vertex keeps a hash map from the neighbor at the other end to the edge.</li>
        <li><b>Adjacency matrix</b>: number the vertices 0 to n \u2212 1 and keep an n \u00d7 n table; the cell in row u, column v holds the edge (u, v) or nothing. An undirected graph fills both (u, v) and (v, u).</li>
      ` }),
    );
    root.append(lookupFigure());

    root.append(section('Running times'));
    root.append(
      p('d<sub>v</sub> is the degree of v. Hash maps give expected times. A removal is handed the edge or vertex object, which remembers its place in each list it is in.'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Operation</th><th>Edge list</th><th>Adj. list</th><th>Adj. map</th><th>Adj. matrix</th></tr></thead><tbody>
        <tr><td>space</td>${T(['O(n + m)', 'O(n + m)', 'O(n + m)', 'O(n<sup>2</sup>)'])}</tr>
        <tr><td>numVertices, numEdges</td>${T(['O(1)', 'O(1)', 'O(1)', 'O(1)'])}</tr>
        <tr><td>vertices()</td>${T(['O(n)', 'O(n)', 'O(n)', 'O(n)'])}</tr>
        <tr><td>edges()</td>${T(['O(m)', 'O(m)', 'O(m)', 'O(m)'])}</tr>
        <tr><td>getEdge(u, v)</td>${T(['O(m)', 'O(min(d<sub>u</sub>, d<sub>v</sub>))', 'O(1)', 'O(1)'])}</tr>
        <tr><td>outDegree(v), inDegree(v)</td>${T(['O(m)', 'O(1)', 'O(1)', 'O(n)'])}</tr>
        <tr><td>outgoingEdges(v), incomingEdges(v)</td>${T(['O(m)', 'O(d<sub>v</sub>)', 'O(d<sub>v</sub>)', 'O(n)'])}</tr>
        <tr><td>insertVertex(x)</td>${T(['O(1)', 'O(1)', 'O(1)', 'O(n<sup>2</sup>)'])}</tr>
        <tr><td>removeVertex(v)</td>${T(['O(m)', 'O(d<sub>v</sub>)', 'O(d<sub>v</sub>)', 'O(n<sup>2</sup>)'])}</tr>
        <tr><td>insertEdge(u, v, x), removeEdge(e)</td>${T(['O(1)', 'O(1)', 'O(1)', 'O(1)'])}</tr>
      </tbody>` })),
      p('Reading the table row by row:'),
      h('ul', { class: 'reveal', html: `
        <li>The <b>edge list</b> is the simplest and fine for algorithms that only ever sweep over all edges (Kruskal\u2019s, later on), but any question about one vertex means scanning all m edges.</li>
        <li>The <b>adjacency list</b> fixes that: a vertex\u2019s own list answers degree and incident-edge questions in time proportional to the answer. getEdge still has to search a list.</li>
        <li>The <b>adjacency map</b> also makes getEdge one hash lookup, at no extra asymptotic space. It is optimal in every row, so it is the default choice.</li>
        <li>The <b>adjacency matrix</b> gives O(1) getEdge without hashing, but pays O(n<sup>2</sup>) space whatever m is, O(n) to list a vertex\u2019s edges, and O(n<sup>2</sup>) to add or remove a vertex (the table has to be rebuilt at a new size).</li>
      ` }),
      callout('key', 'Sparse or dense', 'Most graphs met in practice are <b>sparse</b>: m is O(n), like road maps or the web. A list or map then uses O(n) space and a traversal costs O(n + m) = O(n). A matrix fits only <b>dense</b> graphs, where m is close to n<sup>2</sup> anyway, or very small ones. Every running time in the next chapters assumes an adjacency list or map.'),
    );

    root.append(checkpoint(quiz));
  },
};
