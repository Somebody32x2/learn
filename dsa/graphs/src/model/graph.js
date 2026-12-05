/**
 * Graphs: model and frame builders (no DOM). Every figure and quiz answer in the graphs compartment comes
 * from here.
 *
 * A graph is { directed, vertices: [{ id, x, y }], edges: [[from, to, weight?, bend?]] }. Positions (and
 * bends) are layout only. Simple graphs only: no self-loops, no parallel edges. Neighbors are always taken
 * in alphabetical order, so every run is deterministic.
 *
 *   adjacency(graph)            Map id -> [{ to, w, link }] outgoing (undirected: incident) edges, by name
 *   degrees(graph)              { id: { deg } } (undirected) or { id: { in, out } } (directed)
 *   components(graph)           connected components (undirected), each a sorted list of ids
 *   dfs(graph, start, { all })  { order, finish, disc, fin, parent, types, steps }   recursive DFS
 *   pathTo(run, start, v)       the tree path from start to v;  findCycle(graph): a cycle, or null
 *   bfs(graph, start)           { order, level, parent, types, steps }                queue-based BFS
 *   topoSort(graph)             { order, cyclic, steps }   repeatedly output a vertex with in-count 0 (a stack of ready vertices)
 *   dfsTopo(graph)              reverse finishing order of a full DFS
 *   isTopological(graph, order) every edge goes forward in order
 *   prim(graph, root)           { order, key, parent, steps, weight }   Prim-Jarník with a priority queue
 *   kruskal(graph)              { tree, rejected, steps, weight }       edges by weight, union-find on the clusters
 *   bruteMST(graph)             minimum spanning tree weight by trying every set of n - 1 edges
 *
 * Frames (see the builders below): vertex `v<id>`, label beside it `d<id>`, edge `e<a>-<b>` (as listed),
 * row entries `r<key>` with caption `rhead`, structure cells `s<...>`.
 * Edge types: tree, back, forward, cross. Tree edges are green; other explored edges are dashed and labeled.
 */
import { run as ufRun, rootOf } from '../../../partitions/src/model/union-find.js';
import { graphFrame as keyFrame } from '../../../dijkstra/src/model/dijkstra.js';

const INF = Infinity;
export const fmt = (d) => (d === INF ? '\u221e' : String(d));
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export const linkId = (a, b) => `e${a}-${b}`;
/** The id of the edge joining a and c as the graph lists it (either direction for undirected graphs). */
export const edgeLink = (graph, a, c) => {
  const e = graph.edges.find(([x, y]) => (x === a && y === c) || (!graph.directed && x === c && y === a));
  return e && linkId(e[0], e[1]);
};
const b = (s) => `<b>${s}</b>`;
const plural = (k, word) => `${k} ${k === 1 ? word : `${word.replace(/y$/, 'ie')}s`}`;
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

/* ---------- the lesson's graphs ---------- */

/** Terminology: two components with edges and one isolated vertex. n = 8, m = 7. */
export const TERMS = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 60 },
    { id: 'B', x: 120, y: 0 },
    { id: 'C', x: 120, y: 120 },
    { id: 'D', x: 240, y: 60 },
    { id: 'E', x: 360, y: 60 },
    { id: 'F', x: 460, y: 0 },
    { id: 'G', x: 460, y: 120 },
    { id: 'H', x: 560, y: 60 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'C'],
    ['B', 'D'],
    ['C', 'D'],
    ['D', 'E'],
    ['F', 'G'],
  ],
};

/** A small one-way network for in- and out-degrees. */
export const FLIGHTS = {
  directed: true,
  vertices: [
    { id: 'A', x: 0, y: 70 },
    { id: 'B', x: 160, y: 0 },
    { id: 'C', x: 160, y: 140 },
    { id: 'D', x: 320, y: 70 },
    { id: 'E', x: 460, y: 70 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'D'],
    ['C', 'B'],
    ['D', 'C'],
    ['D', 'E'],
    ['E', 'A', undefined, -70],
  ],
};

/** Representations: five vertices, six edges. */
export const SMALL = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 60 },
    { id: 'B', x: 110, y: 0 },
    { id: 'C', x: 110, y: 120 },
    { id: 'D', x: 230, y: 0 },
    { id: 'E', x: 230, y: 120 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'C'],
    ['B', 'C'],
    ['B', 'D'],
    ['C', 'E'],
    ['D', 'E'],
  ],
};

/** Traversals, undirected: a 2 x 4 grid with a few diagonals. */
export const GRID = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 0 },
    { id: 'B', x: 140, y: 0 },
    { id: 'C', x: 280, y: 0 },
    { id: 'D', x: 420, y: 0 },
    { id: 'E', x: 0, y: 140 },
    { id: 'F', x: 140, y: 140 },
    { id: 'G', x: 280, y: 140 },
    { id: 'H', x: 420, y: 140 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'E'],
    ['A', 'F'],
    ['B', 'C'],
    ['B', 'F'],
    ['C', 'D'],
    ['C', 'G'],
    ['D', 'H'],
    ['E', 'F'],
    ['F', 'G'],
    ['G', 'H'],
  ],
};

/** Traversals, directed: from A, DFS meets all four kinds of edge. */
export const ONEWAY = {
  directed: true,
  vertices: [
    { id: 'A', x: 0, y: 80 },
    { id: 'B', x: 150, y: 0 },
    { id: 'C', x: 300, y: 0 },
    { id: 'D', x: 450, y: 80 },
    { id: 'E', x: 150, y: 160 },
    { id: 'F', x: 300, y: 160 },
  ],
  edges: [
    ['A', 'B'],
    ['A', 'C', undefined, -40],
    ['A', 'E'],
    ['B', 'C'],
    ['C', 'D'],
    ['D', 'B', undefined, -30],
    ['E', 'F'],
    ['F', 'C'],
    ['F', 'D'],
  ],
};

/** DAGs: eight tasks; an edge u -> v means u must happen before v. */
export const TASKS = {
  directed: true,
  vertices: [
    { id: 'A', x: 0, y: 0 },
    { id: 'B', x: 0, y: 150 },
    { id: 'C', x: 150, y: 75 },
    { id: 'D', x: 300, y: 0 },
    { id: 'E', x: 300, y: 150 },
    { id: 'F', x: 450, y: 75 },
    { id: 'G', x: 600, y: 0 },
    { id: 'H', x: 600, y: 150 },
  ],
  edges: [
    ['A', 'C'],
    ['A', 'D'],
    ['B', 'C'],
    ['B', 'E'],
    ['C', 'D'],
    ['C', 'E'],
    ['D', 'F'],
    ['D', 'G'],
    ['E', 'F'],
    ['E', 'H'],
    ['F', 'G'],
    ['F', 'H'],
  ],
};

/** MSTs: seven vertices, twelve edges with distinct weights 1..12. */
export const WEIGHTED = {
  directed: false,
  vertices: [
    { id: 'A', x: 0, y: 80 },
    { id: 'B', x: 150, y: 0 },
    { id: 'C', x: 150, y: 160 },
    { id: 'D', x: 300, y: 80 },
    { id: 'E', x: 450, y: 0 },
    { id: 'F', x: 450, y: 160 },
    { id: 'G', x: 600, y: 80 },
  ],
  edges: [
    ['A', 'B', 5],
    ['A', 'C', 8],
    ['B', 'C', 9],
    ['B', 'D', 7],
    ['B', 'E', 10],
    ['C', 'D', 3],
    ['C', 'F', 12],
    ['D', 'E', 6],
    ['D', 'F', 11],
    ['E', 'F', 2],
    ['E', 'G', 4],
    ['F', 'G', 1],
  ],
};

/* ---------- basics ---------- */

export function adjacency(graph) {
  const out = new Map(graph.vertices.map((v) => [v.id, []]));
  for (const [a, c, w] of graph.edges) {
    out.get(a).push({ to: c, w, link: linkId(a, c) });
    if (!graph.directed) out.get(c).push({ to: a, w, link: linkId(a, c) });
  }
  for (const es of out.values()) es.sort((x, y) => byName(x.to, y.to));
  return out;
}

export function degrees(graph) {
  const d = Object.fromEntries(graph.vertices.map((v) => [v.id, graph.directed ? { in: 0, out: 0 } : { deg: 0 }]));
  for (const [a, c] of graph.edges) {
    if (graph.directed) {
      d[a].out++;
      d[c].in++;
    } else {
      d[a].deg++;
      d[c].deg++;
    }
  }
  return d;
}

/** Largest number of edges of a simple graph on n vertices. */
export const maxEdges = (n, directed) => (directed ? n * (n - 1) : (n * (n - 1)) / 2);

export function components(graph) {
  const out = adjacency(graph);
  const seen = new Set();
  const comps = [];
  for (const v of graph.vertices.map((x) => x.id).sort(byName)) {
    if (seen.has(v)) continue;
    const comp = [v];
    seen.add(v);
    for (let i = 0; i < comp.length; i++) {
      for (const { to } of out.get(comp[i])) if (!seen.has(to)) (seen.add(to), comp.push(to));
    }
    comps.push(comp.sort(byName));
  }
  return comps;
}

/* ---------- depth-first search ---------- */

/**
 * Recursive DFS from start (all: then from every unvisited vertex, by name). Edge types follow the
 * discovery and finishing times: tree (leads to a new vertex), back (to a vertex still on the stack, an
 * ancestor), forward (to a finished descendant), cross (to a finished vertex that is not a descendant).
 * An undirected edge is classified once, from the end that meets it first.
 * Steps: discover { u, from } | edge { u, v, link, type } | finish { u } | restart { u }.
 * Every step carries state (new / active / done per vertex), types, stack and order (copies).
 */
export function dfs(graph, start, { all = false } = {}) {
  const out = adjacency(graph);
  const state = {};
  const disc = {};
  const fin = {};
  const parent = {};
  const types = {};
  const stack = [];
  const order = [];
  const finish = [];
  const steps = [];
  let time = 0;
  const snap = (s) => steps.push({ ...s, state: { ...state }, types: { ...types }, stack: [...stack], order: [...order], finish: [...finish] });

  const visit = (u, from) => {
    state[u] = 'active';
    disc[u] = ++time;
    order.push(u);
    stack.push(u);
    snap({ kind: 'discover', u, from });
    for (const { to: v, link } of out.get(u)) {
      if (types[link]) continue; // undirected: already met from the other end
      let type;
      if (!state[v]) type = 'tree';
      else if (state[v] === 'active') type = 'back';
      else type = disc[v] > disc[u] ? 'forward' : 'cross';
      types[link] = type;
      snap({ kind: 'edge', u, v, link, type });
      if (type === 'tree') {
        parent[v] = u;
        visit(v, u);
      }
    }
    state[u] = 'done';
    fin[u] = ++time;
    finish.push(u);
    stack.pop();
    snap({ kind: 'finish', u, back: stack.at(-1) });
  };

  visit(start, null);
  if (all) {
    for (const { id } of [...graph.vertices].sort((x, y) => byName(x.id, y.id))) {
      if (state[id]) continue;
      snap({ kind: 'restart', u: id });
      visit(id, null);
    }
  }
  return { order, finish, disc, fin, parent, types, steps };
}

/** The path the parent pointers of a traversal give from its start to v (null if v was not reached). */
export function pathTo(run, start, v) {
  const path = [v];
  while (path[0] !== start) {
    const p = run.parent[path[0]];
    if (p == null) return null;
    path.unshift(p);
  }
  return path;
}

/** A cycle as a vertex list [v0, ..., vk] (the edge vk-v0 closes it), from the first back edge of a full DFS; null if none. */
export function findCycle(graph) {
  const first = [...graph.vertices].sort((x, y) => byName(x.id, y.id))[0].id;
  const r = dfs(graph, first, { all: true });
  const back = r.steps.find((s) => s.kind === 'edge' && s.type === 'back');
  if (!back) return null;
  const cyc = [back.u];
  while (cyc[0] !== back.v) cyc.unshift(r.parent[cyc[0]]);
  return cyc;
}

/** The edge ids along a vertex list (closed: also the last vertex back to the first). */
export const pathLinks = (graph, path, closed = false) =>
  path.slice(1).map((v, i) => edgeLink(graph, path[i], v)).concat(closed ? [edgeLink(graph, path.at(-1), path[0])] : []);

/* ---------- breadth-first search ---------- */

/**
 * BFS from start with a FIFO queue. level[v] = number of edges on a shortest path from start.
 * Nontree edges: undirected ones are cross edges; directed ones go back to an ancestor in the BFS tree or
 * across (never forward: a vertex's out-neighbors are all found by the time it leaves the queue).
 * Steps: init | dequeue { u } | edge { u, v, link, type } | done.
 */
export function bfs(graph, start) {
  const out = adjacency(graph);
  const level = { [start]: 0 };
  const parent = {};
  const types = {};
  const done = [];
  const order = [start];
  const queue = [start];
  const steps = [];
  const snap = (s) => steps.push({ ...s, level: { ...level }, types: { ...types }, queue: [...queue], done: [...done], order: [...order] });
  const isAncestor = (a, x) => {
    for (; x != null; x = parent[x]) if (x === a) return true;
    return false;
  };

  snap({ kind: 'init', u: start });
  while (queue.length) {
    const u = queue.shift();
    snap({ kind: 'dequeue', u });
    for (const { to: v, link } of out.get(u)) {
      if (types[link]) continue;
      let type;
      if (level[v] == null) {
        type = 'tree';
        level[v] = level[u] + 1;
        parent[v] = u;
        queue.push(v);
        order.push(v);
      } else type = graph.directed && isAncestor(v, u) ? 'back' : 'cross';
      types[link] = type;
      snap({ kind: 'edge', u, v, link, type });
    }
    done.push(u);
  }
  snap({ kind: 'done' });
  return { order, level, parent, types, steps };
}

/** Level lists L0, L1, ... of a BFS. */
export function levels(run) {
  const L = [];
  for (const v of run.order) (L[run.level[v]] ??= []).push(v);
  return L;
}

/* ---------- topological sort ---------- */

/**
 * Keep inCount[v] = in-edges from vertices not yet output. Every vertex with count 0 waits on a stack
 * (pushed in name order); pop one, output it, and lower the count of each out-neighbor.
 * Steps: init | take { u, rank, lowered, freed }. If vertices remain when the stack is empty: cycle { rest }.
 */
export function topoSort(graph) {
  const out = adjacency(graph);
  const count = Object.fromEntries(Object.entries(degrees(graph)).map(([v, d]) => [v, d.in]));
  const ready = graph.vertices.map((v) => v.id).sort(byName).filter((v) => count[v] === 0);
  const order = [];
  const steps = [];
  const snap = (s) => steps.push({ ...s, count: { ...count }, ready: [...ready], order: [...order] });
  snap({ kind: 'init', freed: [...ready] });
  while (ready.length) {
    const u = ready.pop();
    order.push(u);
    const lowered = [];
    const freed = [];
    for (const { to: v } of out.get(u)) {
      count[v]--;
      lowered.push(v);
      if (count[v] === 0) {
        ready.push(v);
        freed.push(v);
      }
    }
    snap({ kind: 'take', u, rank: order.length, lowered, freed });
  }
  const rest = graph.vertices.map((v) => v.id).filter((v) => !order.includes(v));
  const cyclic = rest.length > 0;
  if (cyclic) snap({ kind: 'cycle', rest });
  return { order, cyclic, steps };
}

/** A topological order by DFS: list the vertices by decreasing finishing time (null if there is a back edge). */
export function dfsTopo(graph) {
  const first = [...graph.vertices].sort((x, y) => byName(x.id, y.id))[0].id;
  const r = dfs(graph, first, { all: true });
  if (Object.values(r.types).includes('back')) return null;
  return [...r.finish].reverse();
}

export function isTopological(graph, order) {
  if (order.length !== graph.vertices.length || new Set(order).size !== order.length) return false;
  const pos = Object.fromEntries(order.map((v, i) => [v, i]));
  return graph.edges.every(([a, c]) => pos[a] < pos[c]);
}

/* ---------- minimum spanning trees ---------- */

const byKey = (key) => (x, y) => (key[x] === key[y] ? byName(x, y) : key[x] < key[y] ? -1 : 1);

/**
 * Prim-Jarník from root: every vertex starts in a priority queue keyed by key[v] (0 at the root, infinity
 * elsewhere), the weight of the cheapest edge known that joins v to the cloud. removeMin adds a vertex to
 * the cloud along that edge; then every edge (u, z) to a z still in the queue may lower key[z].
 * The queue is kept sorted by (key, name), as any priority queue would return it with ties to the earlier name.
 * Steps: init | remove { u, via, edges } | relax { u, z, w, link, before, better } | skip { u, z, link }.
 * Every step carries key (as dist, so dijkstra's graphFrame can draw it), parent, cloud and queue.
 */
export function prim(graph, root) {
  const out = adjacency(graph);
  const key = Object.fromEntries(graph.vertices.map((v) => [v.id, v.id === root ? 0 : INF]));
  const parent = Object.fromEntries(graph.vertices.map((v) => [v.id, null]));
  const cloud = [];
  let queue = graph.vertices.map((v) => v.id).sort(byKey(key));
  const steps = [];
  let weight = 0;
  const snap = (s) => steps.push({ weight, ...s, dist: { ...key }, parent: { ...parent }, cloud: [...cloud], queue: [...queue] });
  snap({ kind: 'init' });
  while (queue.length) {
    const u = queue.shift();
    if (key[u] === INF) break; // disconnected: not reached
    cloud.push(u);
    if (parent[u]) weight += key[u];
    snap({ kind: 'remove', u, via: parent[u], edges: out.get(u).length, weight });
    for (const { to: z, w, link } of out.get(u)) {
      if (cloud.includes(z)) {
        snap({ kind: 'skip', u, z, w, link });
        continue;
      }
      const before = key[z];
      const better = w < before;
      if (better) {
        key[z] = w;
        parent[z] = u;
        queue = queue.sort(byKey(key));
      }
      snap({ kind: 'relax', u, z, w, link, before, better });
    }
  }
  snap({ kind: 'done', weight });
  return { order: cloud, key, parent, steps, weight };
}

/** Edges sorted by weight, ties by name. */
export const sortedEdges = (graph) => [...graph.edges].sort((x, y) => x[2] - y[2] || byName(x[0] + x[1], y[0] + y[1]));

/**
 * Kruskal: take edges from lightest to heaviest; keep an edge when its ends are in different clusters
 * (find), then merge the clusters (union by size with path compression, the union-find model of partitions/).
 * Stops once n - 1 edges are kept. Steps: init | accept { edge, ra, rb } | reject { edge, root } | done.
 * Every step carries tree (kept edges), rejected, leader { id: id of its cluster's root }, uf { parent, size }.
 */
export function kruskal(graph) {
  const ids = graph.vertices.map((v) => v.id);
  const ix = Object.fromEntries(ids.map((v, i) => [v, i]));
  const n = ids.length;
  let uf = ufRun(n, []);
  const tree = [];
  const rejected = [];
  const steps = [];
  let weight = 0;
  const leader = () => Object.fromEntries(ids.map((v) => [v, ids[rootOf(uf.parent, ix[v])]]));
  const snap = (s) => steps.push({ ...s, tree: [...tree], rejected: [...rejected], leader: leader(), uf: { parent: [...uf.parent], size: [...uf.size] }, weight });
  const edges = sortedEdges(graph);
  snap({ kind: 'init', edges });
  for (const e of edges) {
    if (tree.length === n - 1) break;
    const [a, c, w] = e;
    const ra = ids[rootOf(uf.parent, ix[a])];
    const rc = ids[rootOf(uf.parent, ix[c])];
    if (ra === rc) {
      rejected.push(e);
      snap({ kind: 'reject', edge: e, root: ra });
      continue;
    }
    uf = ufRun(n, [['union', ix[a], ix[c]]], { bySize: true, compress: true, from: uf });
    tree.push(e);
    weight += w;
    snap({ kind: 'accept', edge: e, ra, rb: rc });
  }
  snap({ kind: 'done' });
  return { tree, rejected, steps, weight, edges };
}

/** Reference: the lightest spanning tree among all sets of n - 1 edges (small graphs only). Infinity if disconnected. */
export function bruteMST(graph) {
  const ids = graph.vertices.map((v) => v.id);
  const n = ids.length;
  const m = graph.edges.length;
  let best = INF;
  const pick = [];
  const rec = (i) => {
    if (pick.length === n - 1) {
      const sub = { directed: false, vertices: graph.vertices, edges: pick.map((k) => graph.edges[k]) };
      if (components(sub).length === 1) best = Math.min(best, pick.reduce((s, k) => s + graph.edges[k][2], 0));
      return;
    }
    if (m - i < n - 1 - pick.length) return;
    pick.push(i);
    rec(i + 1);
    pick.pop();
    rec(i + 1);
  };
  if (n === 1) return 0;
  rec(0);
  return best;
}

/** Cut (S, V - S): the crossing edges and the lightest of them (ties by name). */
export function cut(graph, S) {
  const inS = new Set(S);
  const crossing = sortedEdges(graph).filter(([a, c]) => inS.has(a) !== inS.has(c));
  return { crossing, min: crossing[0] ?? null };
}

/* ---------- frames ---------- */

const ROW_GAP = 96; // from the lowest vertex to the row below
const PITCH = 62;

/**
 * One frame of a graph. opts:
 *   roles, tags: keyed by item or link id. types: { link: type } draws tree edges green and other explored
 *   edges dashed with their type as text. weights: show edge weights (default: when edges have them).
 *   labels: { id: text } beside each vertex, away from the middle. row: { title, entries: [{ key, text, role }] }
 *   drawn under the graph. dimEdges: ids drawn faint.
 */
export function graphFrame(graph, { roles = {}, tags = {}, types = {}, weights, labels, row, rowY, caption, badge, view } = {}) {
  const items = [];
  const links = [];
  const R = {};
  const xs = graph.vertices.map((v) => v.x);
  const ys = graph.vertices.map((v) => v.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const showW = weights ?? graph.edges.some((e) => e[2] != null);
  for (const v of graph.vertices) {
    items.push({ id: `v${v.id}`, x: v.x, y: v.y, text: v.id });
    if (labels && labels[v.id] != null) {
      const [dx, dy] = Math.abs(v.y - cy) > 1 ? [0, Math.sign(v.y - cy) * 34] : [Math.sign(v.x - cx) * 40 || 40, 0];
      items.push({ id: `d${v.id}`, x: v.x + dx, y: v.y + dy, shape: 'label', text: String(labels[v.id]), pick: false });
    }
  }
  for (const [a, c, w, bend] of graph.edges) {
    const id = linkId(a, c);
    const type = types[id];
    const text = type && type !== 'tree' ? type : showW && w != null ? String(w) : undefined;
    links.push({ id, from: `v${a}`, to: `v${c}`, directed: graph.directed, text, bend, cls: type && type !== 'tree' ? 'jedge' : undefined });
    if (type === 'tree') R[id] = 'found';
  }
  if (row) {
    const y = rowY ?? Math.max(...ys) + ROW_GAP;
    const k = Math.max(row.entries.length, row.slots ?? 0);
    const x0 = cx - ((k - 1) * PITCH) / 2;
    items.push({ id: 'rhead', x: x0 - 64, y, shape: 'label', text: row.title, cls: 'index', pick: false });
    row.entries.forEach((e, i) => {
      items.push({ id: `r${e.key}`, x: x0 + i * PITCH, y, shape: 'rect', w: 54, h: 32, text: e.text, pick: false });
      if (e.role) R[`r${e.key}`] = e.role;
    });
  }
  Object.assign(R, roles);
  return { items, links, roles: R, tags, caption, badge, view };
}

/* ---------- terminology frames ---------- */

/** One frame per vertex: its incident edges light up and its degree joins the running sum. */
export function degreeFrames(graph) {
  const deg = degrees(graph);
  const out = adjacency(graph);
  const m = graph.edges.length;
  const frames = [];
  const tags = {};
  let sum = 0;
  let sumIn = 0;
  let sumOut = 0;
  const inc = (v) => graph.edges.filter(([a, c]) => a === v || c === v).map(([a, c]) => linkId(a, c));
  frames.push(graphFrame(graph, { caption: graph.directed ? `A directed graph with n = ${graph.vertices.length} vertices and m = ${m} edges. Visit each vertex and count the edges leaving it (out-degree) and entering it (in-degree).` : `An undirected graph with n = ${graph.vertices.length} vertices and m = ${m} edges. Visit each vertex, count the edges that touch it (its degree), and keep a running sum.`, badge: 'sum 0' }));
  for (const { id: v } of graph.vertices) {
    const roles = { [`v${v}`]: 'visit' };
    for (const l of inc(v)) roles[l] = 'path';
    let caption;
    if (graph.directed) {
      const { in: i, out: o } = deg[v];
      sumIn += i;
      sumOut += o;
      tags[`v${v}`] = [`in ${i}`, `out ${o}`];
      caption = `${b(v)}: ${plural(o, 'edge')} out (${out.get(v).map((e) => `${v}\u2192${e.to}`).join(', ') || 'none'}), ${i} in. Out-degrees so far add up to ${b(sumOut)}, in-degrees to ${b(sumIn)}.`;
    } else {
      sum += deg[v].deg;
      tags[`v${v}`] = [String(deg[v].deg)];
      caption = deg[v].deg
        ? `deg(${v}) = ${b(deg[v].deg)}: ${v} touches ${list(out.get(v).map((e) => e.to))}. Running sum ${b(sum)}.`
        : `deg(${v}) = ${b(0)}: ${v} is ${b('isolated')}, no edge touches it. Running sum ${b(sum)}.`;
    }
    frames.push(graphFrame(graph, { roles, tags: { ...tags }, caption, badge: graph.directed ? `out ${sumOut} \u00b7 in ${sumIn}` : `sum ${sum}` }));
  }
  frames.push(
    graphFrame(graph, {
      tags: { ...tags },
      roles: Object.fromEntries(graph.edges.map(([a, c]) => [linkId(a, c), 'found'])),
      caption: graph.directed
        ? `Both sums are ${b(m)} = m. Every edge leaves exactly one vertex and enters exactly one, so it adds 1 to one out-degree and 1 to one in-degree.`
        : `The degrees add up to ${b(sum)} = 2 \u00b7 ${m} = 2m. Every edge has two ends, so it is counted once from each end: twice in total. An odd total is impossible, so the number of vertices with odd degree is always even (here ${Object.values(deg).filter((d) => d.deg % 2).length}).`,
      badge: graph.directed ? `out ${sumOut} \u00b7 in ${sumIn}` : `sum ${sum} = 2m`,
    }),
  );
  return frames;
}

/* ---------- representation frames ---------- */

export const STRUCTURES = ['edge list', 'adjacency list', 'adjacency map', 'adjacency matrix'];
const CELL = 38;
const LIST_PITCH = 46;

/** Where each structure's cells go and what they say. Returns { items, cell(key) -> id }. */
function structureItems(graph, kind, y0) {
  const out = adjacency(graph);
  const ids = graph.vertices.map((v) => v.id);
  const xs = graph.vertices.map((v) => v.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const items = [];
  const label = (id, x, y, text) => items.push({ id, x, y, shape: 'label', text, cls: 'index', pick: false });
  if (kind === 'edge list') {
    const m = graph.edges.length;
    const x0 = cx - ((m - 1) * 52) / 2;
    label('shead', x0 - 50, y0, 'E');
    graph.edges.forEach(([a, c], i) => {
      items.push({ id: `s${a}${c}`, x: x0 + i * 52, y: y0, shape: 'rect', w: 46, h: 30, text: `${a}${c}`, pick: false });
    });
  } else if (kind === 'adjacency list' || kind === 'adjacency map') {
    const widest = Math.max(...ids.map((v) => out.get(v).length));
    const x0 = cx - (widest * LIST_PITCH) / 2;
    ids.forEach((v, r) => {
      const y = y0 + r * 40;
      items.push({ id: `sv${v}`, x: x0 - 30, y, shape: 'rect', w: 34, h: 30, text: v, pick: false });
      out.get(v).forEach((e, k) => {
        items.push({ id: `s${v}${e.to}`, x: x0 + 20 + k * LIST_PITCH, y, shape: 'rect', w: 38, h: 30, text: kind === 'adjacency map' ? `${e.to}:` : e.to, pick: false });
      });
    });
  } else {
    const n = ids.length;
    const x0 = cx - ((n - 1) * CELL) / 2;
    ids.forEach((v, k) => {
      label(`sc${v}`, x0 + k * CELL, y0 - 30, v);
      label(`sr${v}`, x0 - 34, y0 + k * CELL, v);
    });
    const has = new Set(graph.edges.flatMap(([a, c]) => (graph.directed ? [a + c] : [a + c, c + a])));
    ids.forEach((u, r) =>
      ids.forEach((v, k) => {
        items.push({ id: `s${u}${v}`, x: x0 + k * CELL, y: y0 + r * CELL, shape: 'rect', w: CELL - 4, h: CELL - 4, text: has.has(u + v) ? '1' : '', pick: false });
      }),
    );
  }
  return items;
}

/**
 * How one structure answers getEdge(u, v) or incident(u): one frame per entry it examines.
 * Returns { frames, examined }. op: ['getEdge', u, v] | ['incident', u].
 */
export function lookupFrames(graph, kind, op) {
  const out = adjacency(graph);
  const ids = graph.vertices.map((v) => v.id);
  const ys = graph.vertices.map((v) => v.y);
  const y0 = Math.max(...ys) + (kind === 'adjacency matrix' ? 110 : 80);
  const base = structureItems(graph, kind, y0);
  const [name, u, v] = op;
  const opText = name === 'getEdge' ? `getEdge(${u}, ${v})` : `incident(${u})`;
  const frame = (roles, caption, examined) => {
    const g = graphFrame(graph, { roles, caption, badge: `${plural(examined, 'entry')} examined` });
    g.items.push(...base);
    return g;
  };
  const target = name === 'getEdge' ? new Set([linkId(u, v), linkId(v, u)]) : null;
  const ends = name === 'getEdge' ? { [`v${u}`]: 'visit', [`v${v}`]: 'visit' } : { [`v${u}`]: 'visit' };
  const frames = [frame({ ...ends }, startCaption(kind, opText, u, v, name), 0)];
  const seen = [];
  const roles = { ...ends };
  const step = (cell, hit, link, caption) => {
    seen.push(cell);
    for (const c of seen) roles[c] ??= 'dim';
    roles[cell] = hit ? 'found' : 'path';
    if (hit && link) roles[link] = 'found';
    frames.push(frame({ ...roles }, caption, seen.length));
    if (!hit) roles[cell] = 'dim';
  };
  if (kind === 'edge list') {
    for (const [a, c] of graph.edges) {
      const link = linkId(a, c);
      const hit = name === 'getEdge' ? target.has(link) : a === u || c === u;
      step(`s${a}${c}`, hit, link, `Look at edge ${b(a + c)}: ${hit ? (name === 'getEdge' ? 'found it.' : `it touches ${u}, report it.`) : `not ${name === 'getEdge' ? `the edge ${u}${v}` : `incident to ${u}`}.`}`);
      if (hit && name === 'getEdge') break;
    }
  } else if (kind === 'adjacency list') {
    let from = u;
    let to = v;
    if (name === 'getEdge' && out.get(v).length < out.get(u).length) [from, to] = [v, u];
    for (const e of out.get(from)) {
      const hit = name === 'getEdge' ? e.to === to : true;
      step(`s${from}${e.to}`, hit, e.link, `In ${from}\u2019s list: ${b(e.to)}. ${name === 'getEdge' ? (hit ? 'Found it.' : `Not ${to}, keep going.`) : `Report edge ${from}${e.to}.`}`);
      if (hit && name === 'getEdge') break;
    }
    if (name === 'getEdge' && !out.get(from).some((e) => e.to === to)) frames.push(frame({ ...roles }, `End of ${from}\u2019s list: there is ${b('no edge')} ${u}${v}.`, seen.length));
  } else if (kind === 'adjacency map') {
    if (name === 'getEdge') {
      const e = out.get(u).find((x) => x.to === v);
      if (e) step(`s${u}${v}`, true, e.link, `Hash ${v} in ${u}\u2019s map and jump straight to the entry: ${b('found')}, in O(1) expected time no matter how long the map is.`);
      else frames.push(frame({ ...roles, [`sv${u}`]: 'path' }, `Hash ${v} in ${u}\u2019s map: no entry, so there is ${b('no edge')} ${u}${v}. One lookup, O(1) expected.`, 1));
    } else {
      for (const e of out.get(u)) step(`s${u}${e.to}`, true, e.link, `Walk ${u}\u2019s map: ${b(e.to)}. Report edge ${u}${e.to}.`);
    }
  } else {
    if (name === 'getEdge') {
      const hit = graph.edges.some(([a, c]) => target.has(linkId(a, c)));
      step(`s${u}${v}`, hit, hit ? graph.edges.map(([a, c]) => linkId(a, c)).find((l) => target.has(l)) : null, `Read row ${u}, column ${v}: ${hit ? `${b('1')}, the edge is there` : `${b('empty')}, no edge`}. One cell, O(1), however big the graph is.`);
    } else {
      for (const w of ids) {
        const link = [linkId(u, w), linkId(w, u)].find((l) => graph.edges.some(([a, c]) => linkId(a, c) === l));
        step(`s${u}${w}`, Boolean(link), link, `Row ${u}, column ${w}: ${link ? `${b('1')}, report edge ${u}${w}` : 'empty'}.`);
      }
    }
  }
  const examined = seen.length || 1;
  const last = frames.at(-1);
  last.caption += ` ${doneCaption(kind, name, examined, graph, out, u)}`;
  return { frames, examined };
}

function startCaption(kind, opText, u, v, name) {
  const how = {
    'edge list': 'The edge list is one unordered list of all m edges. Nothing points from a vertex to its edges, so it has to scan.',
    'adjacency list': name === 'getEdge' ? `Each vertex keeps a list of its incident edges. Scan the shorter of ${u}\u2019s and ${v}\u2019s lists.` : `Each vertex keeps a list of its incident edges: walk ${u}\u2019s.`,
    'adjacency map': `Each vertex keeps a hash map from neighbor to edge.`,
    'adjacency matrix': 'An n \u00d7 n table: the cell in row u, column w holds the edge (here: 1) or nothing.',
  }[kind];
  return `${b(opText)} with an ${b(kind)}. ${how}`;
}

function doneCaption(kind, name, k, graph, out, u) {
  if (name === 'getEdge') {
    return { 'edge list': `In general O(m).`, 'adjacency list': 'In general O(min(deg u, deg v)).', 'adjacency map': '', 'adjacency matrix': '' }[kind];
  }
  return {
    'edge list': `All ${graph.edges.length} entries were read to report ${out.get(u).length}: O(m).`,
    'adjacency list': `Exactly deg(${u}) = ${out.get(u).length} entries: O(deg u), the best possible.`,
    'adjacency map': `deg(${u}) = ${out.get(u).length} entries: O(deg u).`,
    'adjacency matrix': `The whole row, n = ${graph.vertices.length} cells, to find ${out.get(u).length} edges: O(n) even for a vertex with few neighbors.`,
  }[kind];
}

/* ---------- traversal frames ---------- */

/** One frame per DFS step: the stack of active vertices below the graph, discovery numbers as pills. */
export function dfsFrames(graph, start, { all = false } = {}) {
  const r = dfs(graph, start, { all });
  const n = graph.vertices.length;
  return r.steps.map((s) => {
    const roles = {};
    for (const [v, st] of Object.entries(s.state)) roles[`v${v}`] = st === 'active' ? 'info' : 'found';
    const tags = Object.fromEntries(s.order.map((v, i) => [`v${v}`, [String(i + 1)]]));
    if (s.kind === 'discover' || s.kind === 'finish') roles[`v${s.u}`] = 'visit';
    if (s.kind === 'edge') {
      roles[`v${s.u}`] = 'visit';
      roles[s.link] = 'path';
      if (s.type !== 'tree') roles[`v${s.v}`] = 'path';
    }
    const row = { title: 'stack', slots: n, entries: s.stack.map((v) => ({ key: v, text: v, role: v === s.u && s.kind !== 'edge' ? 'visit' : undefined })) };
    return graphFrame(graph, { roles, tags, types: s.types, row, caption: dfsCaption(s, graph), badge: `visited ${s.order.length} of ${n}` });
  });
}

const typeWhy = {
  tree: (u, v) => `${v} is new, so this is a ${b('tree edge')}: recurse into ${v}.`,
  back: (u, v, d) => `${v} is already visited and still on the stack, an ancestor of ${u}: a ${b('back edge')}.${d ? ' It closes a directed cycle.' : ' It closes a cycle.'}`,
  forward: (u, v) => `${v} is finished and was discovered after ${u}, so it is a descendant reached another way: a ${b('forward edge')}.`,
  cross: (u, v) => `${v} is finished and is neither an ancestor nor a descendant of ${u}: a ${b('cross edge')}.`,
};

function dfsCaption(s, graph) {
  const arrow = graph.directed ? '\u2192' : '\u2013';
  switch (s.kind) {
    case 'discover':
      return s.from ? `Visit ${b(s.u)} (number ${s.order.length}). Push it; now try its edges in alphabetical order.` : `DFS(${s.u}): mark ${b(s.u)} visited (number 1) and push it. Then try its edges one by one, in alphabetical order.`;
    case 'edge':
      return `Edge ${s.u} ${arrow} ${s.v}: ${typeWhy[s.type](s.u, s.v, graph.directed)}`;
    case 'finish':
      return s.back ? `Every edge of ${b(s.u)} has been tried: ${s.u} is ${b('finished')}. Pop it and back up to ${s.back}, which carries on with its next edge.` : `Every edge of ${b(s.u)} has been tried and the stack is empty. ${s.order.length === graph.vertices.length ? 'Every vertex was reached.' : `Not reached: ${list(graph.vertices.map((v) => v.id).filter((v) => !s.order.includes(v)))}.`} The green edges form the ${b('DFS tree')}.`;
    case 'restart':
      return `${b(s.u)} has not been visited yet: start a new DFS from it.`;
  }
}

/** One frame per BFS step: the queue below the graph, levels as pills. */
export function bfsFrames(graph, start) {
  const r = bfs(graph, start);
  const n = graph.vertices.length;
  return r.steps.map((s) => {
    const roles = {};
    for (const v of Object.keys(s.level)) roles[`v${v}`] = s.done.includes(v) ? 'found' : 'info';
    const tags = Object.fromEntries(Object.entries(s.level).map(([v, l]) => [`v${v}`, [`L${l}`]]));
    if (s.kind === 'dequeue' || s.kind === 'edge') roles[`v${s.u}`] = 'visit';
    if (s.kind === 'edge') {
      roles[s.link] = 'path';
      if (s.type !== 'tree') roles[`v${s.v}`] = 'path';
    }
    const row = { title: 'queue', slots: n, entries: s.queue.map((v) => ({ key: v, text: v, role: s.kind === 'edge' && s.type === 'tree' && v === s.v ? 'new' : undefined })) };
    return graphFrame(graph, { roles, tags, types: s.types, row, caption: bfsCaption(s, graph, start), badge: `found ${s.order.length} of ${n}` });
  });
}

function bfsCaption(s, graph, start) {
  const arrow = graph.directed ? '\u2192' : '\u2013';
  switch (s.kind) {
    case 'init':
      return `BFS(${start}): ${b(start)} is level L0. Put it in the queue.`;
    case 'dequeue':
      return `Take ${b(s.u)} from the front of the queue (level L${s.level[s.u]}) and look at all of its edges, in alphabetical order.`;
    case 'edge':
      if (s.type === 'tree') return `Edge ${s.u} ${arrow} ${s.v}: ${s.v} is new. It goes to level ${b(`L${s.level[s.v]}`)}, one more than ${s.u}, and to the back of the queue. A ${b('tree edge')}.`;
      return `Edge ${s.u} ${arrow} ${s.v}: ${s.v} was found already (level L${s.level[s.v]}). A ${b(`${s.type} edge`)}${s.type === 'back' ? `: ${s.v} is an ancestor of ${s.u} in the BFS tree` : ''}${!graph.directed ? `; its ends differ by at most one level` : ''}.`;
    case 'done': {
      const missing = graph.vertices.map((v) => v.id).filter((v) => s.level[v] == null);
      return `The queue is empty. ${missing.length ? `Not reachable from ${start}: ${list(missing)}. ` : ''}Each level Li holds the vertices exactly i edges from ${start}, and the green tree edges give a path with the fewest edges to each.`;
    }
  }
}

/* ---------- topological sort frames ---------- */

export function topoFrames(graph) {
  const r = topoSort(graph);
  const n = graph.vertices.length;
  return r.steps.map((s) => {
    const roles = {};
    const tags = {};
    s.order.forEach((v, i) => {
      roles[`v${v}`] = 'found';
      tags[`v${v}`] = [`#${i + 1}`];
    });
    for (const v of s.ready) roles[`v${v}`] = 'info';
    // Edges out of output vertices no longer count.
    for (const [a, c] of graph.edges) if (s.order.includes(a)) roles[linkId(a, c)] = 'dim';
    if (s.kind === 'take') {
      roles[`v${s.u}`] = 'visit';
      for (const v of s.lowered) roles[linkId(s.u, v)] = 'path';
    }
    if (s.kind === 'cycle') for (const v of s.rest) roles[`v${v}`] = 'bad';
    const labels = Object.fromEntries(graph.vertices.filter((v) => !s.order.includes(v.id)).map((v) => [v.id, s.count[v.id]]));
    const row = { title: 'ready', slots: Math.min(n, 4), entries: s.ready.map((v) => ({ key: v, text: v })) };
    return graphFrame(graph, { roles, tags, labels, row, caption: topoCaption(s), badge: `output ${s.order.length} of ${n}` });
  });
}

function topoCaption(s) {
  switch (s.kind) {
    case 'init':
      return `The number beside each vertex is its ${b('in-count')}: how many edges come into it. ${s.freed.length ? `${list(s.freed)} ${s.freed.length === 1 ? 'has' : 'have'} in-count 0, nothing has to come first: push ${s.freed.length === 1 ? 'it' : 'them'} on the ready stack.` : 'No vertex has in-count 0, so there must be a cycle.'}`;
    case 'take':
      return `Pop ${b(s.u)} and output it as number ${s.rank}. ${s.lowered.length ? `Its out-edges no longer count: lower the in-count of ${list(s.lowered)}.` : 'It has no out-edges.'} ${s.freed.length ? `${list(s.freed)} ${s.freed.length === 1 ? 'drops' : 'drop'} to 0: push ${s.freed.length === 1 ? 'it' : 'them'}.` : s.ready.length ? '' : 'Nothing new is ready.'}${s.ready.length === 0 && s.order.length === Object.keys(s.count).length ? ' Every vertex is output: this is a topological order.' : ''}`;
    case 'cycle':
      return `The stack is empty but ${list(s.rest)} ${s.rest.length === 1 ? 'is' : 'are'} not output: every one of them still has an in-edge from another. Those edges contain a ${b('directed cycle')}, so no topological order exists.`;
  }
}

/* ---------- MST frames ---------- */

/** Kruskal: the graph with kept edges green and rejected ones faint; each vertex tagged with its cluster's root. */
export function kruskalFrames(graph) {
  const r = kruskal(graph);
  const n = graph.vertices.length;
  return r.steps.map((s) => {
    const roles = {};
    for (const [a, c] of s.tree) roles[linkId(a, c)] = 'found';
    for (const [a, c] of s.rejected) roles[linkId(a, c)] = 'dim';
    const tags = Object.fromEntries(Object.entries(s.leader).map(([v, l]) => [`v${v}`, [l]]));
    if (s.kind === 'accept' || s.kind === 'reject') {
      const [a, c] = s.edge;
      roles[`v${a}`] = 'visit';
      roles[`v${c}`] = 'visit';
      roles[linkId(a, c)] = s.kind === 'accept' ? 'found' : 'path';
    }
    const done = new Set([...s.tree, ...s.rejected].map(([a, c]) => a + c));
    const cur = s.edge ? s.edge[0] + s.edge[1] : null;
    const row = {
      title: 'by weight',
      entries: r.edges.map(([a, c, w]) => ({
        key: a + c,
        text: `${a}${c} ${w}`,
        role: a + c === cur ? (s.kind === 'accept' ? 'new' : 'bad') : done.has(a + c) ? (s.tree.some((e) => e[0] + e[1] === a + c) ? 'found' : 'dim') : undefined,
      })),
    };
    return graphFrame(graph, { roles, tags, row, caption: kruskalCaption(s, n), badge: `${s.tree.length} of ${n - 1} edges \u00b7 weight ${s.weight}` });
  });
}

function kruskalCaption(s, n) {
  switch (s.kind) {
    case 'init':
      return `Every vertex starts as its own cluster (the pill names its cluster\u2019s root in the union-find forest). Sort the ${s.edges.length} edges by weight: the row below.`;
    case 'accept': {
      const [a, c, w] = s.edge;
      return `Edge ${b(`${a}${c}`)} (weight ${w}): find(${a}) = ${s.ra}, find(${c}) = ${s.rb}, different clusters. It is the lightest edge leaving ${a}\u2019s cluster, so it is safe: ${b('keep it')} and union the two clusters.${s.tree.length === n - 1 ? ` That makes n \u2212 1 = ${n - 1} edges: the tree spans every vertex. Done, total weight ${b(s.weight)}.` : ''}`;
    }
    case 'reject': {
      const [a, c, w] = s.edge;
      return `Edge ${b(`${a}${c}`)} (weight ${w}): find(${a}) = find(${c}) = ${s.root}. Kept edges already join ${a} and ${c}, so this one would close a ${b('cycle')}: skip it.`;
    }
    case 'done':
      return `Minimum spanning tree: ${s.tree.map(([a, c]) => a + c).join(', ')}, weight ${b(s.weight)}.`;
  }
}

/** Prim-Jarník captions. */
function primCaption(s, root) {
  switch (s.kind) {
    case 'init':
      return `Start the cloud at ${b(root)}: key[${root}] = 0 and every other key = \u221e. A vertex\u2019s key is the weight of the ${b('cheapest edge')} known that would join it to the cloud.`;
    case 'remove':
      return s.via
        ? `removeMin returns ${b(s.u)} (key ${s.dist[s.u]}): edge ${b(`${s.via}${s.u}`)} is the lightest edge leaving the cloud, so it joins the tree. Tree weight ${b(s.weight)}. Now look at ${s.u}\u2019s edges to vertices outside the cloud.`
        : `removeMin returns the root ${b(s.u)}. It joins the cloud with no edge. Look at its edges.`;
    case 'relax':
      return s.better
        ? `Edge ${s.u}${s.z} weighs ${s.w} &lt; key[${s.z}] = ${fmt(s.before)}: ${s.z} can now join through ${s.u} more cheaply. Set ${b(`key[${s.z}] = ${s.w}`)}.`
        : `Edge ${s.u}${s.z} weighs ${s.w} \u2265 key[${s.z}] = ${fmt(s.before)}: no cheaper. Nothing changes.`;
    case 'skip':
      return `Edge ${s.u}${s.z}: ${s.z} is already in the cloud. Skip it.`;
    case 'done':
      return `Every vertex is in the cloud. The green edges are a minimum spanning tree of weight ${b(s.weight)}.`;
  }
}

/**
 * One frame per Prim-Jarník step, drawn with dijkstra's graphFrame: key[v] beside each vertex, the queue
 * below (sorted by key), the cloud green, and each vertex's best edge into the cloud blue until it joins.
 * Edges back into the cloud (skip steps) get no frame of their own, to keep the run short.
 */
export function primFrames(graph, root) {
  return prim(graph, root).steps.filter((s) => s.kind !== 'skip').map((s) => {
    const roles = {};
    if (s.kind === 'remove') roles[`v${s.u}`] = 'visit';
    if (s.kind === 'relax') {
      roles[`v${s.u}`] = 'visit';
      roles[s.link] = 'path';
      roles[`v${s.z}`] = 'path';
    }
    return keyFrame(graph, {
      dist: s.dist,
      parent: s.parent,
      cloud: s.cloud,
      queue: s.queue,
      roles,
      changed: s.kind === 'relax' && s.better ? s.z : undefined,
      caption: primCaption(s, root),
      badge: `${s.cloud.length} in the cloud \u00b7 weight ${s.weight}`,
    });
  });
}

/** Cuts along a Prim run: before each vertex joins, the cloud vs the rest, crossing edges and the lightest one. */
export function cutFrames(graph, root) {
  const r = prim(graph, root);
  const frames = [];
  const order = r.order;
  for (let k = 1; k < order.length; k++) {
    const S = order.slice(0, k);
    const { crossing, min } = cut(graph, S);
    const roles = {};
    for (const v of S) roles[`v${v}`] = 'info';
    for (const [a, c] of crossing) roles[linkId(a, c)] = 'path';
    for (let j = 1; j < k; j++) roles[edgeLink(graph, r.parent[order[j]], order[j])] = 'found';
    roles[linkId(min[0], min[1])] = 'visit';
    const tags = Object.fromEntries(S.map((v) => [`v${v}`, ['S']]));
    frames.push(
      graphFrame(graph, {
        roles,
        tags,
        caption: `Cut: S = {${S.join(', ')}} against the other ${graph.vertices.length - k}. ${plural(crossing.length, 'edge')} cross it (${crossing.map(([a, c, w]) => `${a}${c} ${w}`).join(', ')}). The lightest, ${b(`${min[0]}${min[1]} (${min[2]})`)}, belongs to a minimum spanning tree.`,
        badge: `cut ${k} of ${order.length - 1}`,
      }),
    );
  }
  return frames;
}
