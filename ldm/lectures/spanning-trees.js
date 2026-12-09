/**
 * Lecture · Spanning trees (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   broadcast      a server floods an update: cycles waste copies; drop links until a tree touches every machine
 *   spanning-def   the definition; two different spanning trees of one graph; one more edge closes a cycle
 *   try-spanning   which link set is a spanning tree (cycle + disconnected, missing vertex, n edges)
 *   dfs            depth-first search from a, alphabetical neighbors: path, backing up, the deep DFS tree
 *   bfs            breadth-first search with a queue: the shallow BFS tree, depths are true distances
 *   wo-dfs         the order DFS adds the vertices of a 6-vertex network (generate)
 *   weighted       weights w : E → R, the weight of a subgraph, minimum spanning trees, ties
 *   prim           Prim's algorithm from a: candidate edges, the lightest one, edges that become internal
 *   kruskal        Kruskal's algorithm: sorted edges, skip the one that closes a cycle; same tree, same weight
 *   wo-prim        the weight of a minimum spanning tree of a leased-line network (generate)
 *   swap-test      the trap: a tree that looks fine; a non-tree edge closes a cycle, swapping lowers the weight
 *   try-mst        is the highlighted spanning tree minimum? (verdict and reason)
 *   explain-mst    DFS vs BFS trees, and why Prim and Kruskal end with a minimum spanning tree
 *   recap          the ideas
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const expect = (ok, what) => {
  if (!ok) throw new Error(`spanning-trees: ${what}`);
};
const ekey = (u, v) => [u, v].sort().join('|');
const sameEdge = (e, f) => ekey(e[0], e[1]) === ekey(f[0], f[1]);
const hasE = (Es, e) => Es.some((f) => sameEdge(e, f));
const without = (Es, out) => Es.filter((e) => !hasE(out, e));
const mk = (V, E) => ({ V, E });
const nbrs = (G, v) => G.E.filter(([a, b]) => a === v || b === v).map(([a, b]) => (a === v ? b : a)).sort();
const texEdge = ([u, v]) => `\\{${u}, ${v}\\}`;
const texEdges = (Es) => Es.map((e) => `$${texEdge(e)}$`).join(', ');
const wsum = (Es) => Es.reduce((t, e) => t + e[2], 0);
const allPairs = (V) => V.flatMap((u, i) => V.slice(i + 1).map((v) => [u, v]));

/** Every vertex of V is reached from V[0] using edges of E between vertices of V. */
function connected(V, E) {
  const seen = new Set([V[0]]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of E) {
      if (V.includes(a) && V.includes(b) && seen.has(a) !== seen.has(b)) {
        seen.add(a);
        seen.add(b);
        grew = true;
      }
    }
  }
  return V.every((v) => seen.has(v));
}
const isTree = (V, E) => E.every(([a, b]) => V.includes(a) && V.includes(b)) && E.length === V.length - 1 && connected(V, E);

/** Depth-first search with neighbors in alphabetical order: visit order, tree edges, go/back moves. */
function dfs(G, root) {
  const seen = new Set([root]);
  const order = [root];
  const tree = [];
  const events = [];
  const visit = (v) => {
    for (const w of nbrs(G, v)) {
      if (seen.has(w)) continue;
      seen.add(w);
      order.push(w);
      tree.push([v, w]);
      events.push({ go: true, from: v, to: w });
      visit(w);
      events.push({ go: false, from: w, to: v });
    }
  };
  visit(root);
  return { order, tree, events };
}

/** Breadth-first search with neighbors added in alphabetical order: rounds, tree edges, depths. */
function bfs(G, root) {
  const depth = { [root]: 0 };
  const order = [root];
  const tree = [];
  const rounds = [];
  const queue = [root];
  while (queue.length) {
    const v = queue.shift();
    const added = nbrs(G, v).filter((w) => !(w in depth));
    for (const w of added) {
      depth[w] = depth[v] + 1;
      order.push(w);
      tree.push([v, w]);
      queue.push(w);
    }
    rounds.push({ v, added, queue: [...queue] });
  }
  return { order, tree, depth, rounds };
}

/** Depth of v in a tree given as [parent, child] edges. */
const treeDepth = (tree, v) => {
  const up = tree.find(([, c]) => c === v);
  return up ? 1 + treeDepth(tree, up[0]) : 0;
};

/** Prim's algorithm on weighted edges [u, v, w] (distinct weights): one round per added vertex. */
function prim(W, root) {
  const inT = new Set([root]);
  const tree = [];
  const rounds = [];
  while (inT.size < W.V.length) {
    const cands = W.E.filter(([a, b]) => inT.has(a) !== inT.has(b));
    const pick = cands.reduce((m, e) => (e[2] < m[2] ? e : m));
    const nv = inT.has(pick[0]) ? pick[1] : pick[0];
    inT.add(nv);
    tree.push(pick);
    const internal = W.E.filter((e) => !hasE(tree, e) && (e[0] === nv || e[1] === nv) && inT.has(e[0]) && inT.has(e[1]));
    rounds.push({ cands, pick, nv, internal, T: [...inT] });
  }
  return { tree, rounds, total: wsum(tree) };
}

/** Kruskal's algorithm: every edge in weight order, taken (true), skipped (false) or not needed (null). */
function kruskal(W) {
  const parent = Object.fromEntries(W.V.map((v) => [v, v]));
  const find = (v) => (parent[v] === v ? v : (parent[v] = find(parent[v])));
  let n = 0;
  const rows = [...W.E]
    .sort((x, y) => x[2] - y[2])
    .map((e) => {
      if (n === W.V.length - 1) return { e, take: null };
      const [ra, rb] = [find(e[0]), find(e[1])];
      const take = ra !== rb;
      if (take) {
        parent[ra] = rb;
        n++;
      }
      return { e, take };
    });
  const tree = rows.filter((r) => r.take).map((r) => r.e);
  return { rows, tree, total: wsum(tree) };
}

/** The edges of the path from u to v in a tree. */
function treePath(T, u, v) {
  const prev = { [u]: null };
  const queue = [u];
  while (queue.length) {
    const x = queue.shift();
    for (const e of T) {
      const y = e[0] === x ? e[1] : e[1] === x ? e[0] : null;
      if (y !== null && !(y in prev)) {
        prev[y] = e;
        queue.push(y);
      }
    }
  }
  const path = [];
  for (let x = v; prev[x]; x = prev[x][0] === x ? prev[x][1] : prev[x][0]) path.push(prev[x]);
  return path.reverse();
}

// the office network: broadcast, spanning-def, dfs, bfs
const G1_POS = { a: [-200, -120], b: [0, -120], c: [200, -120], d: [-200, 60], e: [0, 60], f: [200, 60], g: [0, 200] };
const G1 = mk(Object.keys(G1_POS), [['a', 'b'], ['a', 'd'], ['b', 'c'], ['b', 'e'], ['c', 'f'], ['d', 'e'], ['d', 'g'], ['e', 'f'], ['f', 'g']]);
const G1_X = 290;
const G1_Y = 290;
const CYCLE = [['a', 'b'], ['b', 'e'], ['e', 'd'], ['d', 'a']];
const DFS = dfs(G1, 'a');
const BFS = bfs(G1, 'a');
const BROAD = BFS.tree;
const T2 = [['a', 'b'], ['b', 'c'], ['b', 'e'], ['d', 'e'], ['e', 'f'], ['f', 'g']];
const T2_EXTRA = ['a', 'd'];
const DFS_STATES = (() => {
  const path = ['a'];
  const order = ['a'];
  return DFS.events.map((ev) => {
    if (ev.go) {
      path.push(ev.to);
      order.push(ev.to);
    } else path.pop();
    return { path: [...path], order: [...order] };
  });
})();
const DFS_GO = DFS.events.filter((ev) => ev.go).length;
const SM_POS = { a: [-140, -95], b: [0, -95], c: [140, -95], d: [-140, 40], e: [0, 40], f: [140, 40], g: [0, 155] };
const DEPTH_DIR = { a: [-0.7, -1], b: [0, -1], c: [0.7, -1], d: [-0.6, 1], e: [0.6, 1], f: [0.6, 1], g: [0, 1] };

expect(CYCLE.every((e) => hasE(G1.E, e)), 'the broadcast cycle uses graph edges');
expect(isTree(G1.V, BROAD) && !hasE(BROAD, ['d', 'e']), 'the BFS tree is the broadcast tree and breaks the cycle');
expect(BROAD.length === 6 && G1.V.length === 7, 'seven machines, six links');
expect(isTree(G1.V, T2) && !isTree(G1.V, [...T2, T2_EXTRA]) && hasE(G1.E, T2_EXTRA), 'T2 is a spanning tree and one more edge breaks it');
expect(without(T2, BROAD).length > 0, 'T2 differs from the broadcast tree');
expect(DFS.order.join('') === 'abcfedg' && DFS_GO === 6, 'the DFS run the narration describes');
expect(DFS.events.slice(0, 6).every((ev) => ev.go) && DFS.events.slice(6).every((ev) => !ev.go), 'DFS goes six times, then only backs up');
expect(isTree(G1.V, DFS.tree), 'the DFS tree is a spanning tree');
expect(treeDepth(DFS.tree, 'g') === 6 && BFS.depth.g === 2, 'g is six deep in the DFS tree and two in the BFS tree');
expect(BFS.rounds[0].added.join('') === 'bd' && BFS.rounds[1].added.join('') === 'ce' && BFS.rounds[2].added.join('') === 'g', 'BFS rounds a, b, d');
expect(BFS.rounds[3].added.join('') === 'f' && BFS.rounds.slice(4).every((r) => r.added.length === 0), 'BFS rounds c, then nothing new');

// try-spanning
const TS_POS = { p: [-330, 0], q: [-130, -150], r: [-130, 150], s: [90, -150], t: [90, 150], u: [320, 0] };
const TS = mk(Object.keys(TS_POS), [['p', 'q'], ['p', 'r'], ['q', 'r'], ['q', 's'], ['r', 't'], ['s', 't'], ['s', 'u'], ['t', 'u']]);
const TS_SETS = {
  a: [['p', 'q'], ['q', 'r'], ['p', 'r'], ['s', 't'], ['s', 'u']],
  b: [['p', 'q'], ['p', 'r'], ['q', 's'], ['s', 't'], ['t', 'u']],
  c: [['p', 'q'], ['q', 's'], ['s', 't'], ['t', 'u']],
  d: [['p', 'q'], ['p', 'r'], ['q', 's'], ['r', 't'], ['s', 't'], ['s', 'u']],
};
const TS_ANSWER = Object.keys(TS_SETS).filter((k) => isTree(TS.V, TS_SETS[k]));
expect(TS_ANSWER.length === 1 && TS_ANSWER[0] === 'b', 'exactly one link set is a spanning tree');
expect(Object.values(TS_SETS).every((Es) => Es.every((e) => hasE(TS.E, e))), 'every choice uses links of the network');
expect(!TS_SETS.c.some(([u, v]) => u === 'r' || v === 'r'), 'choice c misses r');

// the weighted network: weighted, prim, kruskal, swap-test
const W_POS = { a: [-200, -110], b: [0, -150], c: [200, -110], d: [-200, 110], e: [0, 150], f: [200, 110] };
const W1 = mk(Object.keys(W_POS), [['a', 'b', 4], ['a', 'd', 2], ['b', 'd', 5], ['b', 'c', 6], ['b', 'e', 3], ['c', 'e', 7], ['c', 'f', 9], ['d', 'e', 8], ['e', 'f', 1]]);
const W_X = 290;
const W_Y = 300;
const T0 = [['a', 'b', 4], ['a', 'd', 2], ['b', 'c', 6], ['c', 'f', 9], ['d', 'e', 8]];
const PRIM = prim(W1, 'a');
const KR = kruskal(W1);
const KR_SKIP = KR.rows.findIndex((r) => r.take === false);
const KR_DONE = KR.rows.findIndex((r) => r.take === null);
const SWAP_IN = ['e', 'f', 1];
const SWAP_PATH = treePath(T0, 'e', 'f');
const SWAP_OUT = SWAP_PATH.reduce((m, e) => (e[2] > m[2] ? e : m));
const T0_SWAPPED = [...without(T0, [SWAP_OUT]), SWAP_IN];
const plusTex = (Es) => Es.map((e) => e[2]).join(' + ');
/** w(T) as a sum, on two lines past three terms so it fits the right column. */
const wTex = (Es, total) => {
  const ws = Es.map((e) => e[2]);
  if (!ws.length) return 'w(T) = 0';
  const end = total === undefined ? '' : ` = ${total}`;
  if (ws.length <= 3) return `w(T) = ${ws.join(' + ')}${end}`;
  return `\\begin{aligned} w(T) &= ${ws.slice(0, 3).join(' + ')} \\\\ &\\quad + ${ws.slice(3).join(' + ')}${end} \\end{aligned}`;
};
const primRounds = (k) => PRIM.rounds[k];

expect(isTree(W1.V, T0) && wsum(T0) === 29, 'the handed-in tree weighs 29');
expect(PRIM.total === 16 && KR.total === 16 && PRIM.tree.every((e) => hasE(KR.tree, e)), 'Prim and Kruskal agree on weight 16');
expect(new Set(W1.E.map((e) => e[2])).size === W1.E.length, 'distinct weights, so the MST is unique');
expect(PRIM.rounds.length === 5 && PRIM.rounds.map((r) => ekey(r.pick[0], r.pick[1])).join(' ') === 'a|d a|b b|e e|f b|c', 'Prim picks ad, ab, be, ef, bc');
expect(primRounds(1).cands.map((e) => e[2]).sort((x, y) => x - y).join() === '4,5,8', 'second candidates weigh 4, 5, 8');
expect(primRounds(1).internal.length === 1 && sameEdge(primRounds(1).internal[0], ['b', 'd']), 'b d becomes internal when b joins');
expect(KR_SKIP === 4 && sameEdge(KR.rows[KR_SKIP].e, ['b', 'd']) && KR.rows[KR_SKIP + 1].take === true && KR_DONE === KR_SKIP + 2, 'Kruskal takes four, skips b d, takes b c, done');
expect(sameEdge(SWAP_OUT, ['c', 'f']) && SWAP_PATH.length === 5, 'e f closes the cycle e d a b c f; c f is heaviest');
expect(isTree(W1.V, T0_SWAPPED) && wsum(T0_SWAPPED) === 21, 'the swap gives a spanning tree of weight 21');

// try-mst
const TM_POS = { p: [-300, -120], q: [0, -170], r: [300, -120], s: [-150, 150], t: [150, 150] };
const TM = mk(Object.keys(TM_POS), [['p', 'q', 3], ['q', 'r', 5], ['p', 's', 2], ['q', 's', 6], ['q', 't', 4], ['r', 't', 1], ['s', 't', 7]]);
const TM_T = [['p', 's', 2], ['p', 'q', 3], ['q', 'r', 5], ['s', 't', 7]];
const TM_IN = ['r', 't', 1];
const TM_PATH = treePath(TM_T, 'r', 't');
const TM_OUT = TM_PATH.reduce((m, e) => (e[2] > m[2] ? e : m));
const TM_SWAPPED = [...without(TM_T, [TM_OUT]), TM_IN];
const TM_MST = kruskal(TM);
expect(isTree(TM.V, TM_T) && wsum(TM_T) === 17, 'the highlighted tree weighs 17');
expect(sameEdge(TM_OUT, ['s', 't']) && isTree(TM.V, TM_SWAPPED) && wsum(TM_SWAPPED) === 11, 'the swap r t for s t gives 11');
expect(TM_MST.total === 10 && TM.E.every((e) => e[2] <= 7), 'the MST weighs 10 and s t (7) is the heaviest edge');

// wo-dfs
const V6 = ['a', 'b', 'c', 'd', 'e', 'f'];
const sortEdges = (Es) => Es.map((e) => [...e].sort()).sort((x, y) => ekey(...x).localeCompare(ekey(...y)));
function dfsItem({ E }) {
  const G = mk(V6, E);
  const { order, tree } = dfs(G, 'a');
  const b = bfs(G, 'a');
  return {
    prompt: `A network has machines $a$ to $f$ and the links ${texEdges(E)}. Run depth-first search from $a$, trying neighbors in alphabetical order. In what order do the machines join the tree? Type the letters separated by spaces.`,
    answer: { type: 'text', accept: [order.join(' '), order.join(''), order.join(', '), order.join(',')] },
    hints: [
      'Write the neighbor list of every machine first, in alphabetical order.',
      'Keep the current path. Step from its last vertex to the first unvisited neighbor; when there is none, back up one vertex.',
    ],
    solution: [
      `Neighbor lists: ${V6.map((v) => `$${v}$: $${nbrs(G, v).join(', ')}$`).join('; ')}.`,
      `The tree edges, in the order they are added: ${texEdges(tree)}. So the machines join in the order $${order.join(', ')}$.`,
      `Breadth-first search from $a$ would give $${b.order.join(', ')}$ instead.`,
    ],
  };
}
const DFS_FIXED = { E: [['a', 'b'], ['a', 'c'], ['b', 'd'], ['c', 'd'], ['c', 'e'], ['d', 'f'], ['e', 'f']] };
expect(dfs(mk(V6, DFS_FIXED.E), 'a').order.join('') === 'abdcef', 'fixed DFS workout order');

// wo-prim
const PV = ['p', 'q', 'r', 's', 't', 'u'];
const P_TOP = [['p', 'q'], ['p', 'r'], ['q', 'r'], ['q', 's'], ['r', 's'], ['r', 't'], ['s', 't'], ['s', 'u'], ['t', 'u']];
function primItem({ w }) {
  const W = mk(PV, P_TOP.map(([u, v], i) => [u, v, w[i]]));
  const P = prim(W, 'p');
  const K = kruskal(W);
  expect(P.total === K.total, 'Prim and Kruskal agree in the workout');
  const skipped = K.rows.filter((r) => r.take === false).map((r) => r.e);
  return {
    prompt: `Six offices $p$ to $u$ can be joined by leased lines. The monthly cost of each possible line is ${W.E.map((e) => `$${texEdge(e)}: ${e[2]}$`).join(', ')}. What is the least total monthly cost of a set of lines that connects all six offices?`,
    answer: { type: 'number', value: String(P.total) },
    hints: [
      'The cheapest connecting set has no cycle, so it is a minimum spanning tree: $5$ lines for $6$ offices.',
      "Run Prim's algorithm from $p$: again and again, add the cheapest line with one end connected and one end not.",
    ],
    solution: [
      `Prim from $p$ adds ${P.rounds.map((r) => `$${texEdge(r.pick)}$ (${r.pick[2]}, bringing in $${r.nv}$)`).join(', then ')}.`,
      `Total: $${plusTex(P.tree)} = ${P.total}$.`,
      `Kruskal agrees: in weight order it takes ${texEdges(K.tree)}${skipped.length ? ` and skips ${texEdges(skipped)}, which would close a cycle` : ''}.`,
    ],
  };
}
const PRIM_FIXED = { w: [6, 2, 3, 8, 5, 9, 4, 7, 1] };
expect(prim(mk(PV, P_TOP.map(([u, v], i) => [u, v, PRIM_FIXED.w[i]])), 'p').total === 15, 'fixed Prim workout weighs 15');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

const g1Graph = (s, visible = false) => s.graph({ x: G1_X, y: G1_Y, nodes: G1_POS, edges: G1.E, visible });
const wGraph = (s, visible = false) => s.graph({ x: W_X, y: W_Y, nodes: W_POS, edges: W1.E.map(([u, v, w]) => [u, v, String(w)]), visible });
const pathTex = (p) => `\\text{path: } ${p.join(', ')}`;
const orderTex = (p) => `\\text{visited: } ${p.join(', ')}`;
const queueTex = (q) => `\\text{queue: } ${q.length ? q.join(', ') : '\\text{empty}'}`;
const setTex = (T) => `T = \\{${T.join(', ')}\\}`;

/** One Prim round on the stage: candidates light up, the lightest turns green, edges now inside fade. */
async function primRound(s, o, r) {
  await o.g.highlightEdges(r.cands, 'yellow');
  await s.wait(350);
  await s.all(o.g.highlightEdges([r.pick], 'green'), o.g.highlightNodes(r.nv, 'green'), o.T.swap(setTex(r.T)), o.w.swap(wTex(PRIM.tree.slice(0, r.T.length - 1))));
  if (r.internal.length) await o.g.fadeEdges(r.internal, 0.25);
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'spanning-trees',
  title: 'Spanning trees',
  goals: [
    'Recognize a spanning tree of a connected graph and explain why it has $n - 1$ edges',
    'Build the depth-first and breadth-first search trees of a graph, with neighbors taken in alphabetical order',
    'Compute the weight of a subgraph and decide whether a spanning tree is a minimum spanning tree',
    "Find a minimum spanning tree with Prim's algorithm and with Kruskal's algorithm",
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'broadcast',
      title: 'Broadcasting without waste',
      scene(s) {
        const g = g1Graph(s);
        const n1 = note(s, 'Server $a$ sends an update over the links.', 560, 110, { width: 360, color: C.ink });
        const n2 = note(s, 'Around a cycle, $e$ hears it from $b$ and again from $d$.', 560, 225, { width: 360, color: C.yellow });
        const n3 = note(s, 'Keep every machine reachable, remove every cycle.', 560, 340, { width: 360, color: C.green });
        const count = tl(s, '7 \\text{ vertices}, \\ \\ 6 \\text{ edges}', 560, 450, { size: 32 });
        return { g, n1, n2, n3, count };
      },
      steps: [
        {
          say: 'A server, $a${a}, has to push an update to every machine on this network, and the update travels along the links.',
          do: async (s, o) => {
            await o.g.build({ gap: 80, edgeGap: 90 });
            await s.all(o.g.highlightNodes('a', 'blue'), show(o.n1));
          },
        },
        {
          say: 'Sending on every link wastes bandwidth. The links through $a${a}, $b${b}, $e${e} and $d${d} form a cycle, so $e${e} gets one copy through $b${b} and another through $d${d}.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges(CYCLE, 'yellow'), o.g.highlightNodes('e', 'yellow'));
            await show(o.n2);
          },
        },
        {
          say: 'So drop links until no cycle is left, while every machine can still be reached. What remains is a tree that touches every vertex: a spanning tree.',
          do: async (s, o) => {
            await o.g.clear();
            await o.g.fadeEdges(without(G1.E, BROAD));
            await s.all(o.g.highlightEdges(BROAD, 'green'), o.g.highlightNodes(G1.V, 'green'), show(o.n3));
          },
        },
        {
          say: 'Seven machines need only six links, one fewer than the number of vertices, as in every tree.',
          do: (s, o) => o.count.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'spanning-def',
      title: 'Spanning trees',
      scene(s) {
        const card = s.defCard({
          y: 100,
          width: 860,
          title: false,
          body: 'A **spanning tree** of a connected graph $G$ is a tree inside $G$ that contains every vertex of $G$.',
          visible: false,
        });
        const L = s.graph({ x: 250, y: 380, nodes: SM_POS, edges: G1.E, visible: false });
        const R = s.graph({ x: 710, y: 380, nodes: SM_POS, edges: G1.E, visible: false });
        const nameL = tc(s, 'T_1', 250, 222, { size: 32, color: C.green });
        const nameR = tc(s, 'T_2', 710, 222, { size: 32, color: C.blue });
        return { card, L, R, nameL, nameR };
      },
      steps: [
        {
          say: 'A spanning tree of a connected graph is a tree inside it that reaches every vertex: all of the vertices, but only some of the edges.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'The broadcast tree from before is one: all seven vertices, six edges, and no cycle.',
          do: async (s, o) => {
            await show(o.L);
            await s.all(o.L.fadeEdges(without(G1.E, BROAD)), o.L.highlightEdges(BROAD, 'green'), show(o.nameL));
          },
        },
        {
          say: 'A graph usually has many spanning trees. This one is different, and it connects everything just as well.',
          do: async (s, o) => {
            await show(o.R);
            await s.all(o.R.fadeEdges(without(G1.E, T2)), o.R.highlightEdges(T2, 'blue'), show(o.nameR));
          },
        },
        {
          say: 'Add one more edge, like $\\{a, d\\}${a d}, and it closes a cycle, so it is no longer a tree. Take an edge away and some vertex is cut off, so every spanning tree on $n${n} vertices has exactly $n - 1${n minus one} edges.',
          do: async (s, o) => {
            await s.all(o.R.highlightEdges([T2_EXTRA], 'red'), o.nameR.swap('T_2 + \\{a, d\\}: \\text{ a cycle}'), o.nameR.recolor(C.red));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-spanning',
      kind: 'try',
      title: 'Spot the spanning tree',
      say: 'Your turn. A spanning tree reaches every vertex and has no cycle.',
      prompt: 'The network in the figure has six machines. Which set of links is a spanning tree of it?',
      figure(s) {
        s.graph({ x: 480, y: 300, nodes: TS_POS, edges: TS.E, nodeR: 46, size: 54 });
      },
      answer: { type: 'choice', value: TS_ANSWER[0] },
      choices: [
        { id: 'a', label: texEdges(TS_SETS.a), why: 'It has five links, but $p, q, r$ form a cycle and nothing joins them to $s, t, u$. Five links on six vertices make a tree only when there is no cycle.' },
        { id: 'b', label: texEdges(TS_SETS.b), why: 'Right: it reaches all six machines with five links, $p$ to $q$ to $s$ to $t$ to $u$ plus $r$ hanging off $p$, and has no cycle.' },
        { id: 'c', label: texEdges(TS_SETS.c), why: 'No cycle, but $r$ is never reached. A spanning tree must contain every vertex of the graph.' },
        { id: 'd', label: texEdges(TS_SETS.d), why: 'Six links on six vertices always contain a cycle: here $p, q, s, t, r$ and back to $p$.' },
      ],
      hint: 'A spanning tree on six vertices has exactly five edges, reaches every vertex, and has no cycle.',
      solution: [
        `The answer is ${texEdges(TS_SETS.b)}: it touches all six machines, has $5 = 6 - 1$ links, and is connected, so it has no cycle.`,
        'The first set has a cycle and two separate pieces, the third misses $r$, and the fourth has six links, one too many for a tree.',
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'dfs',
      title: 'Depth-first search',
      scene(s) {
        const g = g1Graph(s, true);
        const rule = note(s, 'Step to the first unvisited neighbor, in alphabetical order. Stuck? Back up one step.', 560, 110, { width: 360, color: C.ink });
        const path = tl(s, pathTex(['a']), 560, 240, { size: 32, color: C.green });
        const order = tl(s, orderTex(['a']), 560, 305, { size: 32 });
        const deep = note(s, 'Deep and narrow: $g$ ends up $6$ edges from $a$.', 560, 430, { width: 360, color: C.orange });
        return { g, rule, path, order, deep };
      },
      steps: [
        {
          say: 'Depth-first search starts at $a${a} and always steps to an unvisited neighbor, the first one in alphabetical order. From $a${a} it goes to $b${b}, then $c${c}, then $f${f}.',
          do: async (s, o) => {
            await s.all(show(o.rule), o.g.highlightNodes('a', 'green'), show(o.path), show(o.order));
            for (const [k, ev] of DFS.events.slice(0, 3).entries()) {
              await s.all(o.g.travel(ev.from, ev.to, { color: 'green', duration: 650 }), o.path.swap(pathTex(DFS_STATES[k].path)), o.order.swap(orderTex(DFS_STATES[k].order)));
            }
          },
        },
        {
          say: 'From $f${f} the first new neighbor is $e${e}, then $d${d}, then $g${g}. Each step adds a vertex, and the edge it arrived on, to the tree.',
          do: async (s, o) => {
            for (const [k, ev] of DFS.events.slice(3, 6).entries()) {
              await s.all(o.g.travel(ev.from, ev.to, { color: 'green', duration: 650 }), o.path.swap(pathTex(DFS_STATES[k + 3].path)), o.order.swap(orderTex(DFS_STATES[k + 3].order)));
            }
          },
        },
        {
          say: 'At $g${g} every neighbor has been visited, so the search backs up along its path, looking for a vertex with an unvisited neighbor. There is none, so it ends back at $a${a}.',
          do: async (s, o) => {
            for (const [k, ev] of DFS.events.slice(6).entries()) {
              await s.all(o.g.travel(ev.from, ev.to, { color: 'green', duration: 350 }), o.path.swap(pathTex(DFS_STATES[k + 6].path), { duration: 250 }));
            }
          },
        },
        {
          say: 'Drop the edges it never used, and what is left is the depth-first search tree. Here it is one long path, and $g${g} ends up six edges from $a${a}.',
          do: async (s, o) => {
            await o.g.fadeEdges(without(G1.E, DFS.tree));
            await show(o.deep);
          },
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'bfs',
      title: 'Breadth-first search',
      scene(s) {
        const g = g1Graph(s, true);
        const rule = note(s, 'New neighbors join the back of the queue; the next vertex comes from the front.', 560, 110, { width: 360, color: C.ink });
        const queue = tl(s, queueTex([]), 560, 250, { size: 32, color: C.blue });
        const wide = note(s, 'Shallow and wide: each vertex sits at its distance from $a$.', 560, 430, { width: 360, color: C.orange });
        return { g, rule, queue, wide };
      },
      steps: [
        {
          say: 'Breadth-first search explores by distance instead. It visits $a${a} and puts all of its unvisited neighbors, $b${b} and $d${d}, at the back of a waiting line, a queue.',
          do: async (s, o) => {
            const r = BFS.rounds[0];
            await s.all(show(o.rule), o.g.highlightNodes('a', 'blue'));
            for (const w of r.added) await o.g.travel(r.v, w, { color: 'blue', duration: 600 });
            await s.all(show(o.queue), o.queue.swap(queueTex(r.queue)));
          },
        },
        {
          say: 'Take $b${b} from the front of the queue: its new neighbors $c${c} and $e${e} join the back. Then $d${d} adds $g${g}.',
          do: async (s, o) => {
            for (const r of BFS.rounds.slice(1, 3)) {
              await o.g.highlightNodes(r.v, 'orange');
              for (const w of r.added) await o.g.travel(r.v, w, { color: 'blue', duration: 600 });
              await s.all(o.g.highlightNodes(r.v, 'blue'), o.queue.swap(queueTex(r.queue)));
            }
          },
        },
        {
          say: '$c${c} adds $f${f}. Then $e${e}, $g${g} and $f${f} have no new neighbors, and the queue runs empty.',
          do: async (s, o) => {
            for (const r of BFS.rounds.slice(3)) {
              await o.g.highlightNodes(r.v, 'orange');
              for (const w of r.added) await o.g.travel(r.v, w, { color: 'blue', duration: 600 });
              await s.all(o.g.highlightNodes(r.v, 'blue'), o.queue.swap(queueTex(r.queue), { duration: 300 }));
            }
          },
        },
        {
          say: 'Every vertex sits at its true distance from $a${a}, so this tree gives shortest routes from the source: it is the broadcast tree from the start. Here $g${g} is two edges away, not six.',
          do: async (s, o) => {
            await o.g.fadeEdges(without(G1.E, BFS.tree));
            await s.all(...G1.V.map((v) => o.g.note(v, String(BFS.depth[v]), { color: 'orange', dir: DEPTH_DIR[v] })), show(o.wide));
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-dfs',
      kind: 'workout',
      title: 'Run depth-first search',
      say: 'Grab paper. Write each neighbor list in alphabetical order before you start.',
      ...dfsItem(DFS_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const E = V6.slice(1).map((v, i) => [V6[rand.int(0, i)], v]);
          const extra = rand.shuffle(allPairs(V6).filter((e) => !hasE(E, e))).slice(0, rand.int(2, 3));
          const all = sortEdges([...E, ...extra]);
          const G = mk(V6, all);
          if (dfs(G, 'a').order.join('') !== bfs(G, 'a').order.join('')) return dfsItem({ E: all });
        }
        return dfsItem(DFS_FIXED);
      },
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'weighted',
      title: 'Weighted graphs',
      scene(s) {
        const g = wGraph(s);
        const wdef = tl(s, 'w : E \\to \\mathbb{R}', 560, 95, { size: 34 });
        const wnote = note(s, 'Each number is the monthly cost of a link.', 560, 165, { width: 360 });
        const wT = tl(s, wTex(T0, wsum(T0)), 560, 270, { size: 32, color: C.green });
        const card = s.defCard({
          x: 740,
          y: 462,
          width: 360,
          title: false,
          body: 'A **minimum spanning tree** (MST) has the smallest weight of all spanning trees.',
          visible: false,
        });
        const ties = note(s, 'Weights may be negative. If every weight is $1$, every spanning tree weighs $n - 1$ and all are minimum.', 560, 240, { width: 360, color: C.ink });
        return { g, wdef, wnote, wT, card, ties };
      },
      steps: [
        {
          say: 'Now every link has a price, like the monthly cost of leasing a line. A weighted graph attaches a real number, its weight, to every edge.',
          do: async (s, o) => {
            await o.g.build({ gap: 80, edgeGap: 90 });
            await s.all(o.wdef.write(), show(o.wnote));
          },
        },
        {
          say: 'The weight of a subgraph is the sum of the weights of its edges. This spanning tree weighs four plus two plus six plus nine plus eight, which is twenty-nine.',
          do: async (s, o) => {
            await s.all(o.g.fadeEdges(without(W1.E, T0)), o.g.highlightEdges(T0, 'green'));
            await o.wT.write();
          },
        },
        {
          say: 'When links cost money, we want the cheapest way to connect everything. A minimum spanning tree is a spanning tree whose weight is as small as any spanning tree can get.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Weights can be any real numbers, even negative ones. And there may be several minimum spanning trees: if every edge weighed one, every spanning tree would weigh $n - 1${n minus one}.',
          do: async (s, o) => {
            await s.all(o.wnote.fadeOut(), o.wT.fadeOut(), o.g.clear());
            await show(o.ties);
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'prim',
      title: "Prim's algorithm",
      scene(s) {
        const g = wGraph(s, true);
        const rule = note(s, 'Candidates have one end in $T$ and one end outside. Add the lightest.', 560, 110, { width: 360, color: C.ink });
        const T = tl(s, setTex(['a']), 560, 235, { size: 32, color: C.green });
        const w = tl(s, 'w(T) = 0', 560, 325, { size: 32 });
        const done = note(s, 'Each round adds one vertex and one edge, so $T$ is always a tree.', 560, 440, { width: 360, color: C.orange });
        return { g, rule, T, w, done };
      },
      steps: [
        {
          say: "Prim's algorithm grows one tree from a start vertex, here $a${a}. The candidates are the edges with one end in the tree and one end outside, and it adds the lightest: $\\{a, d\\}${a d}, of weight two.",
          do: async (s, o) => {
            await s.all(show(o.rule), o.g.highlightNodes('a', 'green'), show(o.T), show(o.w));
            await primRound(s, o, PRIM.rounds[0]);
          },
        },
        {
          say: 'Now the candidates weigh four, five and eight, so $\\{a, b\\}${a b} goes in, then $\\{b, e\\}${b e} of weight three. $\\{b, d\\}${b d} has both ends in the tree, so it is no longer a candidate.',
          do: async (s, o) => {
            for (const r of PRIM.rounds.slice(1, 3)) await primRound(s, o, r);
          },
        },
        {
          say: '$\\{e, f\\}${e f}, of weight one, brings in $f${f}, and finally $\\{b, c\\}${b c}, of weight six, brings in $c${c}.',
          do: async (s, o) => {
            for (const r of PRIM.rounds.slice(3)) await primRound(s, o, r);
          },
        },
        {
          say: 'Six vertices, five edges, total weight sixteen. Each round adds one vertex and one edge, so the result is a spanning tree, and always taking the lightest candidate makes it a minimum one.',
          do: async (s, o) => {
            await s.all(o.g.fadeEdges(without(W1.E, PRIM.tree), 0.2), o.w.swap(wTex(PRIM.tree, PRIM.total)));
            await show(o.done);
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'kruskal',
      title: "Kruskal's algorithm",
      scene(s) {
        const g = wGraph(s, true);
        const rows = KR.rows.map((r, i) => tl(s, `${texEdge(r.e)} \\quad ${r.e[2]}`, 580, 72 + 49 * i, { size: 30 }));
        const marks = KR.rows.map((r, i) => (r.take === null ? null : tl(s, r.take ? '\\checkmark' : '\\times', 740, 72 + 49 * i, { size: 30, color: r.take ? C.green : C.red })));
        const total = tl(s, wTex(KR.tree, KR.total), 560, 435, { size: 32, color: C.green });
        return { g, rows, marks, total };
      },
      steps: [
        {
          say: "Kruskal's algorithm starts from the edges, not from a vertex. Sort all of them from lightest to heaviest.",
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.write()), 120),
        },
        {
          say: 'Walk down the list, adding each edge that does not close a cycle. The first four all go in, even though $\\{e, f\\}${e f} and $\\{a, d\\}${a d} do not touch: the pieces form a forest that merges as it grows.',
          do: async (s, o) => {
            for (const [i, r] of KR.rows.slice(0, KR_SKIP).entries()) {
              await s.all(o.g.highlightEdges([r.e], 'green'), o.g.highlightNodes(r.e.slice(0, 2), 'green'), show(o.marks[i]));
            }
          },
        },
        {
          say: '$\\{b, d\\}${b d} would close the cycle through $a${a}, $b${b} and $d${d}, so it is skipped. $\\{b, c\\}${b c} brings in $c${c}, and with five edges on six vertices the tree is done.',
          do: async (s, o) => {
            const skip = KR.rows[KR_SKIP];
            await s.all(o.g.highlightEdges([skip.e], 'red'), show(o.marks[KR_SKIP]));
            await s.wait(300);
            await o.g.fadeEdges([skip.e], 0.25);
            for (const i of [KR_SKIP + 1]) await s.all(o.g.highlightEdges([KR.rows[i].e], 'green'), o.g.highlightNodes(KR.rows[i].e.slice(0, 2), 'green'), show(o.marks[i]));
            await s.all(...o.rows.slice(KR_DONE).map((r) => r.recolor(C.muted)));
          },
        },
        {
          say: "It is the same tree that Prim's algorithm found, of weight sixteen. When all the weights are different, the minimum spanning tree is unique, so the two algorithms must agree.",
          do: async (s, o) => {
            await o.g.fadeEdges(without(W1.E, KR.tree), 0.2);
            await s.all(...o.rows.slice(KR_DONE).map((r) => r.fadeOut()));
            await o.total.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-prim',
      kind: 'workout',
      title: 'Lease the cheapest network',
      say: "Grab paper. Sketch the six offices, then run Prim's or Kruskal's algorithm.",
      ...primItem(PRIM_FIXED),
      generate(rand) {
        return primItem({ w: rand.shuffle(Array.from({ length: 12 }, (_, i) => i + 1)).slice(0, P_TOP.length) });
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'swap-test',
      title: 'Is this tree minimum?',
      scene(s) {
        const g = wGraph(s);
        const wT = tl(s, `w(T) = ${wsum(T0)}`, 560, 95, { size: 34, color: C.green });
        const add = note(s, `Add $${texEdge(SWAP_IN)}$: it closes one cycle with $T$.`, 560, 180, { width: 360, color: C.orange });
        const sw = tl(s, `${wsum(T0)} - ${SWAP_OUT[2]} + ${SWAP_IN[2]} = ${wsum(T0_SWAPPED)}`, 560, 270, { size: 34, color: C.green });
        const card = s.defCard({
          x: 740,
          y: 440,
          width: 360,
          title: false,
          kind: 'theorem',
          body: 'A spanning tree is minimum exactly when no edge outside it is lighter than a tree edge on the cycle it closes.',
          visible: false,
        });
        return { g, wT, add, sw, card };
      },
      steps: [
        {
          say: 'Someone hands you this spanning tree, of weight twenty-nine. Is it minimum? Comparing it with every other spanning tree is hopeless on a large network.',
          do: async (s, o) => {
            await show(o.g);
            await s.all(o.g.fadeEdges(without(W1.E, T0)), o.g.highlightEdges(T0, 'green'), o.wT.write());
          },
        },
        {
          say: 'Add a link that is not in the tree, $\\{e, f\\}${e f}, of weight one. Together with the tree path from $e${e} to $f${f}, it closes exactly one cycle.',
          do: async (s, o) => {
            await o.g.highlightEdges([SWAP_IN], 'orange');
            await s.all(o.g.highlightEdges(SWAP_PATH, 'yellow'), show(o.add));
          },
        },
        {
          say: 'Drop the heaviest edge on that cycle, $\\{c, f\\}${c f}, of weight nine. Everything is still connected with no cycle, so this is a lighter spanning tree, and the first one was not minimum.',
          do: async (s, o) => {
            await o.g.fadeEdges([SWAP_OUT], 0.2);
            await s.all(o.g.highlightEdges(T0_SWAPPED, 'green'), o.sw.write());
          },
        },
        {
          say: 'That gives a test: a spanning tree is minimum exactly when no outside edge is lighter than some tree edge on the cycle it closes. Any such pair is a swap that saves weight.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-mst',
      kind: 'try',
      title: 'Minimum or not?',
      say: 'Your turn. Look for an outside edge that could replace a heavier tree edge.',
      prompt: `The highlighted links form a spanning tree of weight $${wsum(TM_T)}$. Is it a minimum spanning tree?`,
      figure(s) {
        const g = s.graph({ x: 480, y: 300, nodes: TM_POS, edges: TM.E.map(([u, v, w]) => [u, v, String(w)]), nodeR: 46, size: 54, edgeSize: 50 });
        g.highlightEdges(TM_T, 'blue');
        g.fadeEdges(without(TM.E, TM_T), 0.45);
      },
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Yes: it uses $\\{p, s\\}$, the lightest edge at $p$', why: `Containing some light edges proves nothing. $${texEdge(TM_IN)}$, of weight $${TM_IN[2]}$, closes a cycle with heavier tree edges, so a swap lowers the weight.` },
        { id: 'b', label: `Yes: it has $${TM_T.length}$ edges on $${TM.V.length}$ vertices`, why: `Every spanning tree on $${TM.V.length}$ vertices has $${TM_T.length}$ edges. The count says nothing about the weight.` },
        { id: 'c', label: `No: add $${texEdge(TM_IN)}$ and remove $${texEdge(TM_OUT)}$`, why: `Right: $${texEdge(TM_IN)}$ closes a cycle with the tree path ${TM_PATH.map((e) => `$${texEdge(e)}$`).join(', ')}. Dropping its heaviest edge gives $${wsum(TM_T)} - ${TM_OUT[2]} + ${TM_IN[2]} = ${wsum(TM_SWAPPED)}$.` },
        { id: 'd', label: `No: it uses $${texEdge(TM_OUT)}$, the heaviest edge in the graph`, why: 'The verdict is right, but the reason is not: when the heaviest edge is the only link to some vertex, every spanning tree must use it. Use the swap test instead.' },
      ],
      hint: 'Add an edge that is not highlighted. Is it lighter than some tree edge on the cycle it closes?',
      solution: [
        `Adding $${texEdge(TM_IN)}$ (weight $${TM_IN[2]}$) closes a cycle with ${TM_PATH.map((e) => `$${texEdge(e)}$`).join(', ')}. The heaviest of those is $${texEdge(TM_OUT)}$, weight $${TM_OUT[2]}$.`,
        `Swapping them gives a spanning tree of weight $${wsum(TM_T)} - ${TM_OUT[2]} + ${TM_IN[2]} = ${wsum(TM_SWAPPED)}$, so the highlighted tree is not minimum.`,
        `Kruskal's algorithm finds the minimum: ${texEdges(TM_MST.tree)}, of weight $${plusTex(TM_MST.tree)} = ${TM_MST.total}$.`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-mst',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two big ideas into your own words.',
      prompt: "Explain how depth-first and breadth-first search can build different spanning trees of the same graph. Then explain why Prim's and Kruskal's algorithms always end with a spanning tree, and how you can tell that a given spanning tree is not minimum.",
      points: [
        'Depth-first search follows one path as far as it can and backs up only when stuck, so its tree tends to be deep and narrow.',
        'Breadth-first search uses a queue and finishes all vertices at distance $k$ before any at distance $k + 1$, so its tree gives shortest paths from the root.',
        "Prim's algorithm adds one new vertex and one edge per round, and Kruskal's algorithm only adds edges that close no cycle, so both end with $n - 1$ edges, connected and without a cycle.",
        'If some edge outside a spanning tree is lighter than a tree edge on the cycle it closes, swapping them gives a lighter spanning tree, so the given one was not minimum.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A spanning tree keeps every vertex and just enough edges: $n - 1$ of them, and no cycle.', 85),
          recapItem(s, '• DFS dives along one path and backs up; BFS grows by distance with a queue and gives shortest paths.', 185),
          recapItem(s, '• An MST has the least total weight; a lighter outside edge on a tree cycle means a cheaper swap.', 285),
          recapItem(s, '• Prim grows one tree by its lightest outgoing edge; Kruskal takes the lightest edge that closes no cycle.', 385),
          recapItem(s, 'BFS trees broadcast fast; minimum spanning trees wire a network cheaply.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A spanning tree keeps every vertex of a connected graph and just enough edges to connect them: one fewer than the number of vertices.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Depth-first search dives along one path and backs up when stuck. Breadth-first search grows outward by distance with a queue, so its tree gives shortest paths from the start.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A minimum spanning tree has the least total weight. If an outside edge is lighter than a tree edge on the cycle it closes, swapping them makes a cheaper tree.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: "Prim's algorithm grows a single tree by its lightest outgoing edge, and Kruskal's algorithm takes the lightest edge anywhere that closes no cycle. Both find a minimum spanning tree.",
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Use a breadth-first search tree to broadcast quickly, and a minimum spanning tree to wire a network cheaply.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
