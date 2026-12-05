import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { TERMS, FLIGHTS, adjacency, degrees, components, maxEdges, degreeFrames, graphFrame, linkId } from '../model/graph.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/* ---------- figures ---------- */

const SAMPLES = { TERMS: { label: 'Undirected', graph: TERMS }, FLIGHTS: { label: 'Directed', graph: FLIGHTS } };

function degreeFigure() {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title: 'Count every degree, add them up',
      wide: true,
      tools: [segmented(Object.entries(SAMPLES).map(([value, s]) => ({ value, label: s.label })), 'TERMS', (v) => player.load(degreeFrames(SAMPLES[v].graph)), { label: 'Which graph' })],
      note: 'The pill above a vertex is its degree (undirected) or its in- and out-degree (directed). The badge keeps the running sum.',
    },
    host,
  );
  player = new Player(host, { frames: degreeFrames(TERMS), view: { height: 320 } });
  return fig;
}

const COMPS = components(TERMS);

function componentFigure() {
  const out = adjacency(TERMS);
  const deg = degrees(TERMS);
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const stage = h('div', { class: 'stage' });
  const tags = Object.fromEntries(TERMS.vertices.map((v) => [`v${v.id}`, [String(deg[v.id].deg)]]));
  const show = (v) => {
    const roles = {};
    if (v) {
      const comp = COMPS.find((c) => c.includes(v));
      for (const x of TERMS.vertices.map((u) => u.id)) roles[`v${x}`] = comp.includes(x) ? 'info' : 'dim';
      for (const [a, c] of TERMS.edges) roles[linkId(a, c)] = comp.includes(a) ? 'found' : 'dim';
      roles[`v${v}`] = 'visit';
      const nb = out.get(v).map((e) => e.to);
      const others = comp.filter((x) => x !== v);
      say.innerHTML = `<b>${v}</b> has degree ${deg[v].deg}${nb.length ? `: it is adjacent to ${list(nb)}` : ', so it is isolated'}. ${others.length ? `Paths lead from ${v} to ${list(others)}, so ${v} is in the connected component {${comp.join(', ')}} (${comp.length} vertices, ${TERMS.edges.filter(([a]) => comp.includes(a)).length} edges).` : `Nothing is reachable from ${v}: it is a component on its own.`}`;
    } else say.innerHTML = `Click a vertex to see its connected component. This graph has ${COMPS.length} components, so it is not connected.`;
    view.show(graphFrame(TERMS, { roles, tags }));
  };
  const view = new Scene(stage, { height: 260, onPick: (id) => show(id.slice(1)) });
  show(null);
  return figure({ title: 'Connected components', wide: true, note: 'Blue: the vertices you can reach from the one you clicked. Green: the edges inside that component.' }, stage, say);
}

/* ---------- checkpoint ---------- */

/** A quiz graph: n = 7, m = 8. */
const Q = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 0 },
    { id: 'B', x: 130, y: 0 },
    { id: 'C', x: 260, y: 0 },
    { id: 'D', x: 390, y: 0 },
    { id: 'E', x: 0, y: 120 },
    { id: 'F', x: 130, y: 120 },
    { id: 'G', x: 260, y: 120 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'E'],
    ['B', 'C'],
    ['B', 'E'],
    ['B', 'F'],
    ['C', 'D'],
    ['C', 'G'],
    ['F', 'G'],
  ],
};
const qDeg = degrees(Q);
const qOdd = Object.keys(qDeg).filter((v) => qDeg[v].deg % 2 === 1);
const NMAX = 12;
const FN = 20;
const FC = 4;

const quiz = [
  {
    type: 'pick',
    id: 'graphs.terms.odd',
    prompt: 'Click every vertex of <b>odd degree</b>.',
    build: () => ({
      frame: graphFrame(Q),
      answer: qOdd.map((v) => `v${v}`),
      after: graphFrame(Q, { tags: Object.fromEntries(Object.entries(qDeg).map(([v, d]) => [`v${v}`, [String(d.deg)]])) }),
    }),
    view: { height: 240 },
    explain: `The degrees are ${Object.entries(qDeg).map(([v, d]) => `${v} ${d.deg}`).join(', ')}, so the odd ones are <b>${list(qOdd)}</b>. They add up to ${Object.values(qDeg).reduce((s, d) => s + d.deg, 0)} = 2 \u00b7 ${Q.edges.length}, and an even total needs an even number of odd terms: here ${qOdd.length}.`,
  },
  {
    type: 'input',
    id: 'graphs.terms.max',
    prompt: `A simple <b>undirected</b> graph has ${NMAX} vertices. At most how many edges can it have?`,
    answers: [String(maxEdges(NMAX, false))],
    placeholder: 'edges',
    explain: `Each edge is a different pair of distinct vertices, and there are ${NMAX} \u00b7 ${NMAX - 1} / 2 = <b>${maxEdges(NMAX, false)}</b> pairs. A directed graph can use each pair twice, once per direction: ${maxEdges(NMAX, true)}. Either way m is O(n<sup>2</sup>), so log m is O(log n).`,
  },
  {
    type: 'input',
    id: 'graphs.terms.forest',
    prompt: `A forest has ${FN} vertices and ${FC} connected components. How many edges does it have?`,
    answers: [String(FN - FC)],
    placeholder: 'edges',
    explain: `Each component is a tree, and a tree on k vertices has k \u2212 1 edges. Add over the ${FC} trees: ${FN} \u2212 ${FC} = <b>${FN - FC}</b>. One more edge anywhere would either join two trees (${FC - 1} components left) or close a cycle.`,
  },
  {
    type: 'mcq',
    id: 'graphs.terms.connected',
    prompt: 'A connected undirected graph has n vertices and exactly n \u2212 1 edges. What must it be?',
    choices: ['A tree', 'A cycle', 'A path', 'Nothing in particular'],
    answer: 0,
    explain: 'A connected graph has a spanning tree, which already uses n \u2212 1 edges. With only n \u2212 1 edges in total, the graph <b>is</b> that tree: no edge is left over to make a cycle. A path is one kind of tree, but a star with n \u2212 1 edges is connected too. A cycle on n vertices needs n edges.',
  },
  {
    type: 'mcq',
    id: 'graphs.terms.directed',
    prompt: 'In a directed graph, which sum always equals m, the number of edges?',
    choices: ['The sum of the in-degrees, and also the sum of the out-degrees', 'The sum of the in-degrees plus the sum of the out-degrees', 'Half the sum of all the degrees', 'The largest out-degree times n'],
    answer: 0,
    explain: 'Every directed edge has one origin and one destination. It adds 1 to the out-degree of its origin and 1 to the in-degree of its destination, so each sum counts every edge exactly once. Added together they give 2m, the directed version of the degree-sum rule.',
  },
];

/* ---------- chapter ---------- */

export default {
  id: 'terms',
  title: 'Graphs and their vocabulary',
  group: 'Graphs',
  blurb: 'Vertices, edges, degrees, paths, cycles and components, and the counting facts that bound every graph algorithm: degrees add up to 2m, and m is at most n(n \u2212 1)/2.',
  quiz,
  render(root) {
    root.append(
      p('A <b>graph</b> G = (V, E) is a set V of <b>vertices</b> and a collection E of <b>edges</b>, each edge joining a pair of vertices. It is the shape of anything made of things and connections: road maps, networks of computers, friends on a social site, tasks that wait on other tasks. Throughout, <b>n</b> is the number of vertices and <b>m</b> the number of edges.'),
      p('An edge (u, v) is <b>undirected</b> if it goes both ways, like a two-way street, and <b>directed</b> if it goes from its <b>origin</b> u to its <b>destination</b> v, like a flight. A graph whose edges are all undirected is an undirected graph; all directed, a <b>directed graph</b> (digraph). The figures draw directed edges as arrows.'),
    );

    root.append(section('Words for vertices and edges'));
    root.append(
      h('ul', { class: 'reveal', html: `
        <li>The two vertices an edge joins are its <b>end vertices</b> (endpoints). The edge is <b>incident</b> to each of them, and the two are <b>adjacent</b>.</li>
        <li>The <b>degree</b> deg(v) is the number of edges incident to v. In a directed graph, the <b>out-degree</b> counts the edges leaving v (its outgoing edges) and the <b>in-degree</b> those entering it.</li>
        <li>An edge from a vertex to itself is a <b>self-loop</b>; two edges with the same ends (and, if directed, the same direction) are <b>parallel</b>. A graph with neither is <b>simple</b>. Every graph in this compartment is simple.</li>
      ` }),
    );
    root.append(degreeFigure());
    root.append(
      callout('key', 'Three counting rules', `
        <b>1.</b> In an undirected graph, the degrees add up to <b>2m</b>: every edge is counted once from each of its ends. So the number of odd-degree vertices is even.<br>
        <b>2.</b> In a directed graph, the in-degrees add up to <b>m</b>, and so do the out-degrees.<br>
        <b>3.</b> A simple graph has <b>m \u2264 n(n \u2212 1)/2</b> edges if undirected and <b>m \u2264 n(n \u2212 1)</b> if directed: there are only that many pairs. So m is O(n<sup>2</sup>), and log m is O(log n).`),
    );

    root.append(section('Paths, cycles, connectivity'));
    root.append(
      h('ul', { class: 'reveal', html: `
        <li>A <b>path</b> is a sequence of vertices, each adjacent to the next, like A, B, D, E above. It is <b>simple</b> if no vertex repeats. In a directed graph a <b>directed path</b> follows every edge forward.</li>
        <li>A <b>cycle</b> is a path with at least one edge that ends where it starts, such as A, B, C, A. It is <b>simple</b> if only the first vertex comes back. A graph with no cycle is <b>acyclic</b>.</li>
        <li>v is <b>reachable</b> from u if some path leads from u to v. An undirected graph is <b>connected</b> if every vertex can reach every other; a directed graph is <b>strongly connected</b> if every vertex can reach every other along directed paths.</li>
        <li>A <b>subgraph</b> uses some of the vertices and some of the edges between them. It is <b>spanning</b> if it keeps all the vertices. The maximal connected subgraphs are the <b>connected components</b>.</li>
      ` }),
    );
    root.append(componentFigure());

    root.append(section('Forests and trees'));
    root.append(
      p('A <b>forest</b> is an acyclic graph, and a <b>tree</b> is a connected forest. These trees have no root and no parent or child: they are sometimes called free trees, to set them apart from the rooted trees of earlier chapters. Pick any vertex as the root and a free tree becomes a rooted one. A <b>spanning tree</b> of a connected graph is a spanning subgraph that is a tree; traversals build one, and the last chapters look for the lightest one.'),
      callout('key', 'Edges in connected graphs, trees and forests', `For an undirected graph with n vertices and m edges:<br>
        <b>connected</b> means m \u2265 n \u2212 1 (each edge can merge at most two components, and you start from n of them);<br>
        a <b>tree</b> has exactly m = n \u2212 1;<br>
        a <b>forest</b> has m \u2264 n \u2212 1, in fact m = n \u2212 (number of trees).<br>
        The graph above has ${TERMS.vertices.length} vertices, ${TERMS.edges.length} edges and ${COMPS.length} components; it contains a cycle (A, B, C), so it is not a forest.`),
    );

    root.append(checkpoint(quiz));
  },
};
