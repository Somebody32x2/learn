import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TERMS, FLIGHTS, SMALL, GRID, ONEWAY, TASKS, WEIGHTED, STRUCTURES,
  adjacency, degrees, maxEdges, components, dfs, bfs, levels, topoSort, dfsTopo, isTopological, prim, kruskal, bruteMST, cut,
  degreeFrames, lookupFrames, dfsFrames, bfsFrames, topoFrames, kruskalFrames, primFrames, cutFrames, linkId,
} from '../src/model/graph.js';
import { rootOf, maxHeight, run as ufRun, components as ufComponents } from '../../partitions/src/model/union-find.js';

/** Deterministic PRNG so failures reproduce. */
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const NAMES = 'ABCDEFGHIJKL';

/** A random simple graph on n vertices; p is the chance of each possible edge; weighted: random integer weights. */
function randomGraph(r, n, { directed = false, p = 0.4, weighted = false, dag = false } = {}) {
  const vertices = Array.from({ length: n }, (_, i) => ({ id: NAMES[i], x: i * 50, y: (i % 3) * 50 }));
  const edges = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j || (!directed && j < i) || (dag && j < i)) continue;
      if (r() >= p) continue;
      const [a, c] = directed && !dag && r() < 0.5 ? [NAMES[j], NAMES[i]] : [NAMES[i], NAMES[j]];
      if (edges.some(([x, y]) => x === a && y === c)) continue;
      edges.push(weighted ? [a, c, 1 + Math.floor(r() * 9)] : [a, c]);
    }
  }
  return { directed, vertices, edges };
}

/** Reachable set by repeated relaxation (reference for traversals). */
function reachable(graph, s) {
  const seen = new Set([s]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [a, c] of graph.edges) {
      for (const [x, y] of graph.directed ? [[a, c]] : [[a, c], [c, a]]) {
        if (seen.has(x) && !seen.has(y)) (seen.add(y), (grew = true));
      }
    }
  }
  return seen;
}

/** Fewest-edge distances by Bellman-Ford with unit weights. */
function hops(graph, s) {
  const d = Object.fromEntries(graph.vertices.map((v) => [v.id, Infinity]));
  d[s] = 0;
  for (let i = 0; i < graph.vertices.length; i++) {
    for (const [a, c] of graph.edges) {
      if (d[a] + 1 < d[c]) d[c] = d[a] + 1;
      if (!graph.directed && d[c] + 1 < d[a]) d[a] = d[c] + 1;
    }
  }
  return d;
}

test('lesson graphs: degree sums, components, edge bounds', () => {
  const d = degrees(TERMS);
  assert.equal(Object.values(d).reduce((s, x) => s + x.deg, 0), 2 * TERMS.edges.length);
  assert.deepEqual(components(TERMS), [['A', 'B', 'C', 'D', 'E'], ['F', 'G'], ['H']]);
  const f = degrees(FLIGHTS);
  assert.equal(Object.values(f).reduce((s, x) => s + x.in, 0), FLIGHTS.edges.length);
  assert.equal(Object.values(f).reduce((s, x) => s + x.out, 0), FLIGHTS.edges.length);
  assert.equal(maxEdges(10, false), 45);
  assert.equal(maxEdges(10, true), 90);
  const last = degreeFrames(TERMS).at(-1);
  assert.match(last.badge, /sum 14 = 2m/);
});

test('random graphs: degree sum is 2m, in = out = m, m within the simple-graph bound', () => {
  for (let s = 1; s <= 100; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 9);
    for (const directed of [false, true]) {
      const g = randomGraph(r, n, { directed, p: r() });
      const d = Object.values(degrees(g));
      if (directed) {
        assert.equal(d.reduce((t, x) => t + x.in, 0), g.edges.length);
        assert.equal(d.reduce((t, x) => t + x.out, 0), g.edges.length);
      } else assert.equal(d.reduce((t, x) => t + x.deg, 0), 2 * g.edges.length);
      assert.ok(g.edges.length <= maxEdges(n, directed));
    }
  }
});

test('lesson traversals: DFS and BFS orders and edge types', () => {
  const u = dfs(GRID, 'A');
  assert.deepEqual(u.order, [...'ABCDHGFE']);
  assert.deepEqual(Object.values(u.types).sort(), [...Array(4).fill('back'), ...Array(7).fill('tree')]);
  const d = dfs(ONEWAY, 'A');
  assert.deepEqual(d.order, [...'ABCDEF']);
  assert.equal(d.types[linkId('D', 'B')], 'back');
  assert.equal(d.types[linkId('A', 'C')], 'forward');
  assert.equal(d.types[linkId('F', 'C')], 'cross');
  const b = bfs(GRID, 'A');
  assert.deepEqual(levels(b), [['A'], ['B', 'E', 'F'], ['C', 'G'], ['D', 'H']]);
  assert.equal(dfsFrames(GRID, 'A').length, u.steps.length);
  assert.equal(bfsFrames(GRID, 'A').length, b.steps.length);
});

test('random graphs: DFS and BFS reach exactly the reachable set; tree edges = reached - 1', () => {
  for (let s = 1; s <= 200; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 10);
    const g = randomGraph(r, n, { directed: s % 2 === 0, p: r() * 0.6 });
    const start = NAMES[Math.floor(r() * n)];
    const reach = reachable(g, start);
    const D = dfs(g, start);
    const B = bfs(g, start);
    assert.deepEqual(new Set(D.order), reach);
    assert.deepEqual(new Set(B.order), reach);
    assert.equal(D.order[0], start);
    assert.equal(Object.values(D.types).filter((t) => t === 'tree').length, reach.size - 1);
    assert.equal(Object.values(B.types).filter((t) => t === 'tree').length, reach.size - 1);
  }
});

test('random graphs: DFS edge types match discovery and finishing times', () => {
  for (let s = 1; s <= 200; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 10);
    const directed = s % 2 === 1;
    const g = randomGraph(r, n, { directed, p: r() * 0.6 });
    const D = dfs(g, 'A', { all: true });
    assert.equal(D.order.length, n);
    // Parenthesis structure: intervals nest or are disjoint.
    for (const u of D.order) for (const v of D.order) {
      const [a, b, c, d] = [D.disc[u], D.fin[u], D.disc[v], D.fin[v]];
      assert.ok(b < c || d < a || (a <= c && d <= b) || (c <= a && b <= d));
    }
    const nested = (x, y) => D.disc[x] <= D.disc[y] && D.fin[y] <= D.fin[x]; // y is a descendant of x
    for (const [a, c] of g.edges) {
      const t = D.types[linkId(a, c)];
      assert.ok(t, 'every edge is classified');
      if (!directed) {
        assert.ok(t === 'tree' || t === 'back', 'undirected: only tree and back edges');
        continue;
      }
      if (t === 'tree') assert.equal(D.parent[c], a);
      if (t === 'back') assert.ok(nested(c, a));
      if (t === 'forward') assert.ok(nested(a, c) && D.parent[c] !== a);
      if (t === 'cross') assert.ok(D.fin[c] < D.disc[a]);
    }
  }
});

test('random graphs: BFS levels are fewest-edge distances; undirected nontree edges span at most one level', () => {
  for (let s = 1; s <= 200; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 10);
    const g = randomGraph(r, n, { directed: s % 2 === 0, p: r() * 0.6 });
    const B = bfs(g, 'A');
    const d = hops(g, 'A');
    for (const v of B.order) assert.equal(B.level[v], d[v]);
    for (let i = 1; i < B.order.length; i++) assert.ok(B.level[B.order[i - 1]] <= B.level[B.order[i]], 'BFS finds vertices level by level');
    if (!g.directed) for (const [a, c] of g.edges) if (B.level[a] != null) assert.ok(Math.abs(B.level[a] - B.level[c]) <= 1);
    if (g.directed) assert.ok(!Object.values(B.types).includes('forward'));
  }
});

test('topological sort: lesson DAG, random DAGs, and cycles', () => {
  const t = topoSort(TASKS);
  assert.ok(!t.cyclic);
  assert.ok(isTopological(TASKS, t.order));
  assert.ok(isTopological(TASKS, dfsTopo(TASKS)));
  assert.equal(topoFrames(TASKS).length, t.steps.length);
  for (let s = 1; s <= 200; s++) {
    const r = rng(s);
    const n = 1 + Math.floor(r() * 10);
    const dag = randomGraph(r, n, { directed: true, dag: true, p: r() });
    const T = topoSort(dag);
    assert.ok(!T.cyclic);
    assert.ok(isTopological(dag, T.order), `seed ${s}`);
    assert.ok(isTopological(dag, dfsTopo(dag)), `seed ${s} dfs`);
    const any = randomGraph(r, n, { directed: true, p: r() * 0.5 });
    const A = topoSort(any);
    const hasBack = Object.values(dfs(any, 'A', { all: true }).types).includes('back');
    assert.equal(A.cyclic, hasBack, 'stuck exactly when DFS finds a back edge (a cycle)');
    if (!A.cyclic) assert.ok(isTopological(any, A.order));
    else assert.equal(dfsTopo(any), null);
  }
  assert.ok(!isTopological(TASKS, [...'ABCDEFHG'].reverse()));
});

test('MST: lesson graph, and Prim and Kruskal weights equal brute force on small random graphs', () => {
  assert.equal(prim(WEIGHTED, 'A').weight, 24);
  const k = kruskal(WEIGHTED);
  assert.equal(k.weight, 24);
  assert.deepEqual(k.rejected.map(([a, c]) => a + c), ['EG']);
  assert.equal(bruteMST(WEIGHTED), 24);
  assert.equal(kruskalFrames(WEIGHTED).length, k.steps.length);
  for (let s = 1; s <= 150; s++) {
    const r = rng(s);
    const n = 2 + Math.floor(r() * 5);
    const g = randomGraph(r, n, { weighted: true, p: 0.3 + r() * 0.7 });
    if (components(g).length !== 1) continue;
    const best = bruteMST(g);
    const P = prim(g, NAMES[Math.floor(r() * n)]);
    const K = kruskal(g);
    assert.equal(P.weight, best, `prim seed ${s}`);
    assert.equal(K.weight, best, `kruskal seed ${s}`);
    assert.equal(K.tree.length, n - 1);
    assert.equal(components({ ...g, edges: K.tree }).length, 1, 'kept edges span the graph');
  }
});

test('cut property: the lightest edge across every cut along a Prim run is the edge Prim adds', () => {
  const P = prim(WEIGHTED, 'A');
  for (let k = 1; k < P.order.length; k++) {
    const { min } = cut(WEIGHTED, P.order.slice(0, k));
    const v = P.order[k];
    assert.deepEqual([min[0], min[1]].sort(), [P.parent[v], v].sort());
  }
  assert.equal(cutFrames(WEIGHTED, 'A').length, WEIGHTED.vertices.length - 1);
});

test('union-find inside Kruskal: clusters match components of kept edges; sizes and heights hold', () => {
  for (let s = 1; s <= 150; s++) {
    const r = rng(s);
    const n = 2 + Math.floor(r() * 10);
    const g = randomGraph(r, n, { weighted: true, p: r() });
    for (const step of kruskal(g).steps) {
      const comps = components({ ...g, edges: step.tree });
      for (const comp of comps) {
        assert.equal(new Set(comp.map((v) => step.leader[v])).size, 1, 'one root per component');
        const root = NAMES.indexOf(step.leader[comp[0]]);
        assert.equal(step.uf.size[root], comp.length, 'root size = elements in its tree');
      }
      assert.equal(new Set(Object.values(step.leader)).size, comps.length, 'different components, different roots');
      for (let x = 0; x < n; x++) assert.equal(rootOf(step.uf.parent, rootOf(step.uf.parent, x)), rootOf(step.uf.parent, x));
      assert.ok(maxHeight(step.uf.parent) <= Math.floor(Math.log2(n)), 'union by size: height at most log2 n');
    }
  }
});

test('representations: entries examined by getEdge and incident', () => {
  const ex = (kind, op) => lookupFrames(SMALL, kind, op).examined;
  const deg = adjacency(SMALL).get('B').length;
  assert.equal(ex('edge list', ['incident', 'B']), SMALL.edges.length);
  assert.equal(ex('adjacency list', ['incident', 'B']), deg);
  assert.equal(ex('adjacency map', ['incident', 'B']), deg);
  assert.equal(ex('adjacency matrix', ['incident', 'B']), SMALL.vertices.length);
  assert.equal(ex('adjacency map', ['getEdge', 'A', 'E']), 1);
  assert.equal(ex('adjacency matrix', ['getEdge', 'A', 'E']), 1);
  for (const kind of STRUCTURES) {
    for (const op of [['getEdge', 'A', 'D'], ['getEdge', 'D', 'E'], ['incident', 'C']]) {
      const { frames } = lookupFrames(SMALL, kind, op);
      const ids = frames.map((f) => f.items.map((i) => i.id).join());
      assert.ok(ids.every((x) => x === ids[0]), 'the same items in every frame');
    }
  }
});

test('frames: every builder gives captions without gaps, links between drawn items, and stable vertex ids', () => {
  const all = {
    degrees: [...degreeFrames(TERMS), ...degreeFrames(FLIGHTS)],
    dfs: [...dfsFrames(GRID, 'A'), ...dfsFrames(ONEWAY, 'A', { all: true })],
    bfs: [...bfsFrames(GRID, 'A'), ...bfsFrames(ONEWAY, 'A')],
    topo: topoFrames(TASKS),
    cyclic: topoFrames({ ...TASKS, edges: [...TASKS.edges, ['G', 'C']] }),
    kruskal: kruskalFrames(WEIGHTED),
    prim: primFrames(WEIGHTED, 'A'),
    cut: cutFrames(WEIGHTED, 'A'),
  };
  for (const [name, frames] of Object.entries(all)) {
    for (const f of frames) {
      assert.ok(f.caption && !/undefined|NaN|null/.test(f.caption), `${name}: ${f.caption}`);
      const ids = new Set(f.items.map((i) => i.id));
      for (const l of f.links) assert.ok(ids.has(l.from) && ids.has(l.to), `${name}: link ${l.id}`);
    }
  }
  const p = primFrames(WEIGHTED, 'A');
  assert.match(p.at(-1).badge, /weight 24/);
  assert.equal(topoSort({ ...TASKS, edges: [...TASKS.edges, ['G', 'C']] }).cyclic, true);
});

test('union-find (union by size, path compression): same partition as relabeling, sizes and height bound', () => {
  for (let s = 1; s <= 100; s++) {
    const r = rng(s);
    const n = 2 + Math.floor(r() * 30);
    const ops = Array.from({ length: 3 * n }, () => (r() < 0.6 ? ['union', Math.floor(r() * n), Math.floor(r() * n)] : ['find', Math.floor(r() * n)]));
    const ref = ufComponents(n, ops).at(-1);
    const { parent, size, steps } = ufRun(n, ops, { bySize: true, compress: true });
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) assert.equal(rootOf(parent, x) === rootOf(parent, y), ref[x] === ref[y]);
    for (let x = 0; x < n; x++) if (parent[x] === x) assert.equal(size[x], ref.filter((l) => l === ref[x]).length);
    for (const st of steps) assert.ok(maxHeight(st.parent) <= Math.floor(Math.log2(n)));
    // After a find with compression, every node on its path points at the root.
    for (const st of steps) if (st.kind === 'compress') for (const v of st.moved) assert.equal(st.parent[v], rootOf(st.parent, v));
  }
});
