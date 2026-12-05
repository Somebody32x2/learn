import { h, p } from '../../../shared/ui/dom.js';
import { Player } from '../../../shared/ui/player.js';
import { Scene } from '../../../shared/core/scene.js';
import { figure, segmented, callout } from '../../../shared/ui/figure.js';
import { checkpoint } from '../../../shared/ui/quiz.js';
import { GRID, ONEWAY, dfs, bfs, levels, pathTo, pathLinks, findCycle, dfsFrames, bfsFrames, graphFrame } from '../model/graph.js';

const section = (title) => h('h2', { class: 'reveal', html: title });
const kw = (s) => `<span class="kw">${s}</span>`;
const cm = (s) => `<span class="cm">${s}</span>`;

/* ---------- figures ---------- */

const SAMPLES = { GRID: { label: 'Undirected', graph: GRID }, ONEWAY: { label: 'Directed', graph: ONEWAY } };

function runFigure(title, build, note) {
  let player;
  const host = h('div');
  const fig = figure(
    {
      title,
      wide: true,
      tools: [segmented(Object.entries(SAMPLES).map(([value, s]) => ({ value, label: s.label })), 'GRID', (v) => player.load(build(SAMPLES[v].graph)), { label: 'Which graph' })],
      note,
    },
    host,
  );
  player = new Player(host, { frames: build(GRID), view: { height: 420 } });
  return fig;
}

const TREES = { dfs: { label: 'DFS tree', run: dfs(GRID, 'A') }, bfs: { label: 'BFS tree', run: bfs(GRID, 'A') } };

function pathFigure() {
  let which = 'dfs';
  let picked = 'G';
  const say = h('div', { class: 'caption', 'aria-live': 'polite' });
  const stage = h('div', { class: 'stage' });
  const show = () => {
    const r = TREES[which].run;
    const tags = which === 'bfs' ? Object.fromEntries(Object.entries(r.level).map(([v, l]) => [`v${v}`, [`L${l}`]])) : Object.fromEntries(r.order.map((v, i) => [`v${v}`, [String(i + 1)]]));
    const path = pathTo(r, 'A', picked);
    const roles = {};
    for (const l of pathLinks(GRID, path)) roles[l] = 'visit';
    for (const v of path) roles[`v${v}`] = 'info';
    roles[`v${picked}`] = 'visit';
    view.show(graphFrame(GRID, { roles, tags, types: r.types }));
    const other = TREES[which === 'dfs' ? 'bfs' : 'dfs'].run;
    say.innerHTML = picked === 'A'
      ? 'A is the start: the path to it has no edges. Click another vertex.'
      : `Following parent pointers back from ${picked}: <b>${path.join(' \u2013 ')}</b>, ${path.length - 1} edge${path.length === 2 ? '' : 's'}. ${which === 'bfs' ? `${picked} is in level L${r.level[picked]}, and no path from A has fewer edges.` : `The BFS tree reaches ${picked} in ${pathTo(other, 'A', picked).length - 1}. A DFS path is a path, not a shortest one.`}`;
  };
  const view = new Scene(stage, { height: 260, onPick: (id) => ((picked = id.slice(1)), show()) });
  show();
  return figure(
    {
      title: 'The tree gives a path to every vertex it reached',
      wide: true,
      tools: [segmented(Object.entries(TREES).map(([value, t]) => ({ value, label: t.label })), which, (v) => ((which = v), show()), { label: 'Which traversal' })],
      note: 'Both traversals start at A. Click a vertex: its path back to A along tree edges is drawn dark. Dashed edges are the nontree edges.',
    },
    stage,
    say,
  );
}

/* ---------- checkpoint ---------- */

const QT = {
  directed: false,
  vertices: [...'ABCDEFGH'].map((id, i) => ({ id, x: (i % 4) * 130, y: Math.floor(i / 4) * 120 })),
  edges: [
    ['A', 'B'],
    ['A', 'E'],
    ['A', 'F'],
    ['B', 'C'],
    ['C', 'F'],
    ['C', 'G'],
    ['D', 'G'],
    ['D', 'H'],
    ['E', 'F'],
    ['G', 'H'],
  ],
};
const qd = dfs(QT, 'A');
const qb = bfs(QT, 'A');
const qL = levels(qb);
const QV = 'G';
const qBack = Object.entries(qd.types).filter(([, t]) => t === 'back').map(([l]) => l.slice(1).replace('-', ''));

const quiz = [
  {
    type: 'pick',
    id: 'graphs.trav.dfsorder',
    prompt: 'Run DFS from A, trying neighbors in <b>alphabetical order</b>. A is visited first; click the other vertices in the order DFS visits them.',
    build: () => ({
      frame: graphFrame(QT, { tags: { vA: ['1'] }, roles: { vA: 'visit' } }),
      answer: qd.order.slice(1).map((v) => `v${v}`),
      after: graphFrame(QT, { types: qd.types, tags: { vA: ['1'] } }),
    }),
    ordered: true,
    labels: qd.order.slice(1).map((_, i) => String(i + 2)),
    view: { height: 240 },
    explain: `DFS order: <b>${qd.order.join(', ')}</b>. From A the first unvisited neighbor is B, from B it is C, from C it is F (B is visited). F\u2019s neighbors A and C are visited, so E comes next, and E is stuck: both its neighbors are visited. Back up to F (finished), then C, whose next neighbor G is new; then D, then H. The dashed edges (${qBack.join(', ')}) are the back edges, each to an ancestor that was still active.`,
  },
  {
    type: 'input',
    id: 'graphs.trav.level',
    prompt: `Run BFS from A on the same graph. In which level is <b>${QV}</b>? (Answer with i for level L<sub>i</sub>.)`,
    answers: [String(qb.level[QV]), `L${qb.level[QV]}`],
    placeholder: 'i',
    explain: `The levels are ${qL.map((L, i) => `L${i} = {${L.join(', ')}}`).join(', ')}. ${QV} is in <b>L${qb.level[QV]}</b>: the fewest edges from A to ${QV} is ${qb.level[QV]}, for example ${pathTo(qb, 'A', QV).join(' \u2013 ')}.`,
  },
  {
    type: 'mcq',
    id: 'graphs.trav.undirected',
    prompt: 'DFS on an <b>undirected</b> graph meets an edge to a vertex it has already visited. What kind of edge is it?',
    choices: ['A back edge, to an ancestor', 'A cross edge, to another branch', 'A forward edge, to a descendant', 'It could be any of the three'],
    answer: 0,
    explain: 'In an undirected graph, if u and v are adjacent and DFS discovers u first, it tries the edge to v before u finishes, so v becomes a descendant of u. The edge is then met first from the deeper end, v, pointing up at an ancestor: a <b>back edge</b>. Cross and forward edges show up only in directed graphs.',
  },
  {
    type: 'mcq',
    id: 'graphs.trav.cycle',
    prompt: 'A directed graph has a directed cycle exactly when DFS (restarted until every vertex is visited) finds...',
    choices: ['a back edge', 'a cross edge', 'a forward edge', 'a vertex with in-degree 0'],
    answer: 0,
    explain: 'A back edge u \u2192 v goes to an ancestor v, and the tree path from v to u closes a cycle with it. Conversely, on any cycle, the first vertex DFS discovers stays active until all the others are finished, so the cycle edge into it is a back edge. Forward and cross edges never close a cycle on their own.',
  },
  {
    type: 'mcq',
    id: 'graphs.trav.matrix',
    prompt: 'With an <b>adjacency matrix</b> instead of an adjacency list, how long does DFS or BFS take?',
    choices: ['O(n + m)', 'O(n<sup>2</sup>)', 'O(m log n)', 'O(nm)'],
    answer: 1,
    explain: 'Each vertex is still processed once, but listing its edges now means reading a whole row of n cells, so the total is n \u00b7 n = <b>O(n<sup>2</sup>)</b>, whatever m is. With a list or map the work per vertex is O(deg v), and the degrees add up to 2m: O(n + m).',
  },
];

/* ---------- chapter ---------- */

export default {
  id: 'traversals',
  title: 'Depth-first and breadth-first search',
  group: 'Traversals',
  blurb: 'Visit every vertex you can reach, in O(n + m): DFS dives along one path and backs up, BFS spreads out in levels. Tree, back, forward and cross edges, and what each traversal proves.',
  quiz,
  render(root) {
    root.append(
      p('A <b>traversal</b> visits every vertex reachable from a start vertex s, and examines every edge it can reach, in a systematic way. Many questions are answered by one traversal: Is the graph connected? Is there a path from u to v, and which? Is there a cycle? Which vertices form each component? Both traversals here run in O(n + m) time, so they are the first tool to reach for.'),
      p('Both mark vertices as <b>visited</b> and record, for each newly found vertex, the edge it was found by. Those <b>tree edges</b> form a tree rooted at s, the <b>DFS tree</b> or <b>BFS tree</b>, and the edge back to its parent turns into a path back to s. Every other edge examined is a <b>nontree edge</b>, and its kind tells you something about the graph. In every figure, a vertex tries its edges in alphabetical order of the other end.'),
    );

    root.append(section('Depth-first search'));
    root.append(
      p('DFS behaves like exploring a maze with a ball of string: always go through the next unexplored edge; when you reach a vertex you have seen, turn back at once; when the current vertex has no edges left to try, follow the string back one step.'),
      h('pre', { class: 'code reveal', html: `${kw('Algorithm')} DFS(G, u):
  mark u visited
  ${kw('for each')} edge e = (u, v) ${kw('of')} u:      ${cm('// outgoing edges, in a directed graph')}
    ${kw('if')} v ${kw('is not')} visited:
      record e as the edge that found v   ${cm('// a tree edge')}
      DFS(G, v)
  ${cm('// u is finished')}` }),
      p('The recursion keeps a stack of <b>active</b> vertices: those whose calls have started but not returned. The figure draws it under the graph. A vertex is <b>finished</b> once all its edges are tried.'),
    );
    root.append(runFigure('DFS(A), one edge at a time', (g) => dfsFrames(g, 'A'), 'The pill above a vertex is its discovery number. Blue: active (on the stack); green: finished. Green edges are tree edges; dashed edges are labeled with their kind.'));
    root.append(
      p('When DFS examines an edge (u, v) and v was already visited, the edge is classified by where v stands relative to u in the DFS tree:'),
      h('div', { class: 'table-wrap reveal' }, h('table', { html: `<thead><tr><th>Kind</th><th>v at that moment</th><th>Means</th></tr></thead><tbody>
        <tr><td><b>tree</b></td><td>not visited yet</td><td>v is found through u</td></tr>
        <tr><td><b>back</b></td><td>active (on the stack)</td><td>v is an ancestor of u: the edge closes a cycle</td></tr>
        <tr><td><b>forward</b></td><td>finished, and discovered after u</td><td>v is a descendant of u, reached earlier by another route</td></tr>
        <tr><td><b>cross</b></td><td>finished, and discovered before u</td><td>v is neither an ancestor nor a descendant: another branch, or an earlier tree</td></tr>
      </tbody>` })),
      p('In an <b>undirected</b> graph only the first two kinds occur: any edge to an already visited vertex leads to an ancestor. Switch the figure to the directed graph to see all four.'),
      callout('key', 'What DFS proves', `
        <b>Undirected</b>: DFS(s) visits exactly the vertices of s\u2019s connected component, and its tree edges form a spanning tree of that component. The graph is connected iff that tree has n \u2212 1 edges.<br>
        <b>Directed</b>: DFS(s) visits exactly the vertices reachable from s, and the tree contains a directed path from s to each of them.<br>
        <b>Cycles</b>: a graph has a cycle iff a DFS that restarts from every unvisited vertex finds a back edge. In the undirected grid above, ${findCycle(GRID).join(', ')} is one, closed by a back edge.`),
    );

    root.append(section('Breadth-first search'));
    root.append(
      p('BFS works outward in rounds. The start s is <b>level</b> L<sub>0</sub>; every vertex adjacent to a vertex of L<sub>i</sub> and not yet found goes in L<sub>i+1</sub>. A FIFO queue does this in one loop: vertices leave in the order they were found, so all of L<sub>i</sub> is handled before any of L<sub>i+1</sub>.'),
      h('pre', { class: 'code reveal', html: `${kw('Algorithm')} BFS(G, s):
  mark s visited;  level[s] \u2190 0;  Q \u2190 queue holding s
  ${kw('while')} Q ${kw('is not')} empty:
    u \u2190 Q.dequeue()
    ${kw('for each')} edge e = (u, v) ${kw('of')} u:
      ${kw('if')} v ${kw('is not')} visited:
        mark v visited;  level[v] \u2190 level[u] + 1
        record e as the edge that found v   ${cm('// a tree edge')}
        Q.enqueue(v)` }),
    );
    root.append(runFigure('BFS(A), one edge at a time', (g) => bfsFrames(g, 'A'), 'The pill above a vertex is its level. Blue: found and waiting in the queue; green: done. Green edges are tree edges, dashed ones nontree edges.'));
    root.append(
      callout('key', 'What BFS proves', `
        For a vertex v in level L<sub>i</sub>: the tree path from s to v has exactly i edges, and <b>every</b> path from s to v has at least i. So BFS finds paths with the fewest edges, and L<sub>i</sub> is the set of vertices at distance i. In the grid, ${levels(bfs(GRID, 'A')).map((L, i) => `L${i} = {${L.join(', ')}}`).join(', ')}.<br>
        In an undirected graph every nontree edge is a <b>cross</b> edge, and its ends are in the same level or in neighboring levels. In a directed graph a nontree edge is a back or a cross edge, never a forward edge: when u leaves the queue, each of its out-neighbors is found already or becomes its child.`),
    );
    root.append(pathFigure());
    root.append(
      p('Fewest edges is not the same as shortest when edges have weights (lengths, costs, times). For that, BFS\u2019s queue becomes a priority queue keyed by distance: <a href="../dijkstra/">Dijkstra\u2019s algorithm</a>.'),
    );

    root.append(section('Running time'));
    root.append(
      p('With an adjacency list or map, each traversal handles every vertex once (DFS calls itself at most once per vertex; BFS enqueues each vertex once) and examines each edge once from each end in an undirected graph, once from its origin in a directed one. The work at vertex v is O(1 + deg v) and the degrees add up to 2m, so a traversal from s takes <b>O(n<sub>s</sub> + m<sub>s</sub>)</b>, the size of the part it reaches, and at most O(n + m).'),
      p('Restarting from every vertex not yet visited covers the whole graph in O(n + m) as well, and the trees found form a <b>spanning forest</b>, one tree per connected component. That gives, all in O(n + m): connectivity, the components, a path between any two vertices, a cycle if there is one, and (with BFS) the fewest-edge distance from s to every vertex.'),
    );

    root.append(checkpoint(quiz));
  },
};
