/**
 * Lecture 41 · Walks, paths and connectivity (ldm/PLAN.md). CSE 2400 schedule: Nov 24.
 *
 * Beat design:
 *   walk               a packet's route through six routers is a walk; length counts edges; a list that jumps is no walk
 *   open-closed        closed walks end where they start; a reversed walk is a walk; one vertex is a walk of length 0
 *   trails-paths       trail: no repeated edge; path: open, no repeated vertex; a walk that reuses a link is neither
 *   try-classify       select every word (walk, trail, path, circuit, cycle) that fits a vertex sequence
 *   circuits-cycles    circuit = closed trail, cycle = circuit repeating only its start; the out-and-back trap; 2 × 2 table
 *   walk-to-path       cutting the detour between two visits of a vertex turns any walk into a path
 *   connected          connected vertices, connected graphs, components as largest connected sets, an isolated vertex
 *   blanks-components  count the components of a drawing, decide connectedness, name a component
 *   cut-points         cut vertices and cut edges of a network, all found by removing each one in turn
 *   connectivity       vertex connectivity κ(G) and edge connectivity λ(G) of two clusters joined at one router
 *   min-degree         κ(G) ≤ δ(G) and λ(G) ≤ δ(G) from a vertex of minimum degree; here both bounds are strict
 *   wo-edge-cut        find the edge connectivity of a drawn network (generate)
 *   explain-bounds     why the minimum degree bounds both connectivities
 *   recap              the five words, components, cut vertices and edges, κ and λ, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- graph helpers (pure)

const ekey = (u, v) => (u < v ? `${u}|${v}` : `${v}|${u}`);
const hasEdge = (E, u, v) => E.some(([a, b]) => (a === u && b === v) || (a === v && b === u));
const nbrs = (V, E, v) => V.filter((w) => w !== v && hasEdge(E, v, w));
const degree = (E, v) => E.filter(([a, b]) => a === v || b === v).length;

/** Connected components (each in V order), found by depth-first search. */
function components(V, E) {
  const seen = new Set();
  const out = [];
  for (const s of V) {
    if (seen.has(s)) continue;
    const comp = [];
    const stack = [s];
    seen.add(s);
    while (stack.length) {
      const v = stack.pop();
      comp.push(v);
      for (const w of nbrs(V, E, v)) if (!seen.has(w)) (seen.add(w), stack.push(w));
    }
    out.push(V.filter((v) => comp.includes(v)));
  }
  return out;
}
const connected = (V, E) => components(V, E).length <= 1;
/** Remove vertices S (and their edges). */
const without = (V, E, S) => [V.filter((v) => !S.includes(v)), E.filter(([a, b]) => !S.includes(a) && !S.includes(b))];
const dropEdges = (E, F) => E.filter(([a, b]) => !F.some(([c, d]) => ekey(a, b) === ekey(c, d)));

/** All k-element subsets of xs, in order. */
function subsets(xs, k) {
  if (k === 0) return [[]];
  if (xs.length < k) return [];
  const [h, ...t] = xs;
  return [...subsets(t, k - 1).map((s) => [h, ...s]), ...subsets(t, k)];
}

/** What a vertex sequence is in the graph: walk, closed, trail, path, circuit, cycle (the definitions of this lecture). */
function classify(E, seq) {
  const steps = seq.slice(1).map((v, i) => [seq[i], v]);
  const walk = seq.length > 0 && steps.every(([u, v]) => hasEdge(E, u, v));
  const closed = seq[0] === seq.at(-1);
  const keys = steps.map(([u, v]) => ekey(u, v));
  const trail = walk && new Set(keys).size === keys.length;
  const distinct = (xs) => new Set(xs).size === xs.length;
  const path = walk && !closed && distinct(seq);
  const circuit = trail && closed;
  const cycle = circuit && steps.length >= 1 && distinct(seq.slice(1));
  return { walk, closed: walk && closed, trail, path, circuit, cycle, length: steps.length };
}

/** Cut out the stretch between the first and last visit of a repeated vertex, until no vertex repeats. */
function shortcut(seq) {
  let w = seq.slice();
  for (;;) {
    const i = w.findIndex((v, k) => w.indexOf(v) !== k);
    if (i < 0) return w;
    const first = w.indexOf(w[i]);
    const last = w.lastIndexOf(w[i]);
    w = [...w.slice(0, first), ...w.slice(last)];
  }
}

/** A shortest path from s to t (breadth-first, neighbours in V order), or null. */
function bfsPath(V, E, s, t) {
  const prev = new Map([[s, null]]);
  const queue = [s];
  while (queue.length) {
    const v = queue.shift();
    if (v === t) break;
    for (const w of nbrs(V, E, v)) if (!prev.has(w)) (prev.set(w, v), queue.push(w));
  }
  if (!prev.has(t)) return null;
  const out = [];
  for (let v = t; v !== null; v = prev.get(v)) out.unshift(v);
  return out;
}

const cutVertices = (V, E) => V.filter((v) => components(...without(V, E, [v])).length > components(V, E).length);
const cutEdges = (V, E) => E.filter((e) => components(V, dropEdges(E, [e])).length > components(V, E).length);
const isComplete = (V, E) => V.every((u, i) => V.slice(i + 1).every((v) => hasEdge(E, u, v)));
const minDegree = (V, E) => Math.min(...V.map((v) => degree(E, v)));

/** Vertex connectivity κ: n − 1 for a complete graph, else the size of a smallest vertex set whose removal disconnects. */
function kappa(V, E) {
  if (!connected(V, E)) return { k: 0, set: [] };
  if (isComplete(V, E)) return { k: V.length - 1, set: null };
  for (let k = 1; k < V.length - 1; k++) {
    const S = subsets(V, k).find((S) => !connected(...without(V, E, S)));
    if (S) return { k, set: S };
  }
  return { k: V.length - 1, set: null };
}
/** Edge connectivity λ: the size of a smallest edge set whose removal disconnects (0 if already disconnected). */
function lambda(V, E) {
  if (!connected(V, E)) return { k: 0, set: [] };
  for (let k = 1; k <= E.length; k++) {
    const F = subsets(E, k).find((F) => !connected(V, dropEdges(E, F)));
    if (F) return { k, set: F };
  }
  return { k: 0, set: [] };
}

const angle = (seq) => `\\langle ${seq.join(', ')} \\rangle`;
const setTex = (xs) => `\\{${xs.join(', ')}\\}`;
const edgeTex = ([a, b]) => `\\{${a}, ${b}\\}`;
const listWords = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const must = (cond, what) => {
  if (!cond) throw new Error(`walks-connectivity: ${what}`);
};

// ---------------------------------------------------------------- data

// NET: six routers (walk … walk-to-path, try-classify)
const NET_V = ['a', 'b', 'c', 'd', 'e', 'f'];
const NET_POS = { a: [-180, -120], b: [0, -120], c: [180, -120], d: [-180, 120], e: [0, 120], f: [180, 120] };
const NET_E = [['a', 'b'], ['b', 'c'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['d', 'e'], ['c', 'f'], ['e', 'f']];
const W1 = ['a', 'b', 'e', 'd', 'b', 'c'];
const W1C = classify(NET_E, W1);
const JUMP = ['a', 'e', 'f'];
const JUMPC = classify(NET_E, JUMP);
const CW = ['d', 'b', 'e', 'd'];
const CWR = [...CW].reverse();
const ZERO = ['c'];
const P1 = ['a', 'd', 'e', 'f', 'c'];
const REUSE = ['a', 'b', 'd', 'b', 'c'];
const CIRC = ['b', 'a', 'd', 'b', 'c', 'f', 'e', 'b'];
const BACK = ['d', 'b', 'd'];
const W1P = shortcut(W1);
must(W1C.trail && !W1C.path && W1C.length === 5, 'W1 is a trail of length 5, not a path');
must(!JUMPC.walk && !hasEdge(NET_E, 'a', 'e'), 'a, e, f is not a walk');
must(classify(NET_E, CW).cycle && classify(NET_E, CWR).cycle && classify(NET_E, ZERO).closed, 'closed walks');
must(classify(NET_E, P1).path && !classify(NET_E, REUSE).trail && classify(NET_E, REUSE).walk, 'path and reuse');
const CIRCC = classify(NET_E, CIRC);
must(CIRCC.circuit && !CIRCC.cycle && CIRCC.length === 7, 'circuit that is not a cycle');
must(classify(NET_E, BACK).closed && !classify(NET_E, BACK).circuit, 'out and back');
must(same(W1P, ['a', 'b', 'c']) && classify(NET_E, W1P).path, 'shortcut of W1');

// try-classify
const TRY_SEQ = ['e', 'b', 'd', 'e', 'f'];
const TRY_C = classify(NET_E, TRY_SEQ);
const WORDS = ['walk', 'trail', 'path', 'circuit', 'cycle'];
const TRY_ANSWER = WORDS.filter((w) => TRY_C[w]);
const TRY_REPEAT = TRY_SEQ.find((v, i) => TRY_SEQ.indexOf(v) !== i);

// connected: nine servers, three components
const SRV_V = ['p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x'];
const SRV_POS = { p: [-200, -140], q: [0, -140], u: [200, -140], r: [-200, 0], t: [0, 0], v: [200, 0], s: [-200, 140], w: [0, 140], x: [200, 140] };
const SRV_E = [['p', 'q'], ['p', 'r'], ['r', 's'], ['t', 'u'], ['u', 'v'], ['t', 'w'], ['v', 'w']];
const SRV_COMPS = components(SRV_V, SRV_E);
const SQ = bfsPath(SRV_V, SRV_E, 's', 'q');
const QT = bfsPath(SRV_V, SRV_E, 'q', 't');
const PART = ['t', 'u', 'v'];
const COMP_COLORS = ['blue', 'teal', 'orange'];
must(SRV_COMPS.length === 3 && QT === null && same(SQ, ['s', 'r', 'p', 'q']), 'server components');
must(connected(PART, SRV_E.filter(([a, b]) => PART.includes(a) && PART.includes(b))) && !SRV_COMPS.some((c) => same(c, PART)), '{t,u,v} connected, not a component');
must(SRV_COMPS.some((c) => same(c, ['x'])), 'x is isolated');

// blanks-components: eight hosts on a ring, links across it
const OCT_V = ['1', '2', '3', '4', '5', '6', '7', '8'];
const OCT_POS = Object.fromEntries(OCT_V.map((v, i) => [v, [Math.round(230 * Math.sin((i * Math.PI) / 4)), Math.round(-200 * Math.cos((i * Math.PI) / 4))]]));
const OCT_E = [['1', '4'], ['4', '6'], ['6', '1'], ['2', '7'], ['7', '3'], ['5', '8']];
const OCT_COMPS = components(OCT_V, OCT_E);
const OCT_Q = ['2', '3'];
const OCT_QC = OCT_COMPS.some((c) => OCT_Q.every((v) => c.includes(v)));
const OCT_OF = '5';
const OCT_COMP = OCT_COMPS.find((c) => c.includes(OCT_OF));
const yesNo = (b) => (b ? '\\text{yes}' : '\\text{no}');

// cut-points
const CUT_V = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const CUT_POS = { a: [-330, -90], b: [-330, 90], c: [-180, 0], d: [-30, 0], e: [90, -100], f: [210, 0], g: [90, 100], h: [340, 0] };
const CUT_E = [['a', 'b'], ['a', 'c'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g'], ['g', 'd'], ['f', 'h']];
const CUT_VS = cutVertices(CUT_V, CUT_E);
const CUT_ES = cutEdges(CUT_V, CUT_E);
const CUT_AFTER_C = components(...without(CUT_V, CUT_E, ['c']));
const CUT_AFTER_CD = components(CUT_V, dropEdges(CUT_E, [['c', 'd']]));
must(same(CUT_VS, ['c', 'd', 'f']) && same(CUT_ES.map(([a, b]) => ekey(a, b)), ['c|d', 'f|h']), 'cut vertices c, d, f; cut edges cd, fh');
must(CUT_AFTER_C.length === 2 && CUT_AFTER_CD.length === 2, 'one removal splits in two');

// connectivity, min-degree: two clusters joined through router c
const BOW_V = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const BOW_POS = { a: [-380, -100], b: [-380, 100], c: [-180, -100], d: [-180, 100], e: [180, -100], f: [180, 100], g: [380, -100], h: [380, 100] };
const K4 = (xs) => subsets(xs, 2);
const BOW_E = [...K4(['a', 'b', 'c', 'd']), ...K4(['e', 'f', 'g', 'h']), ['c', 'e'], ['c', 'f']];
const BOW_K = kappa(BOW_V, BOW_E);
const BOW_L = lambda(BOW_V, BOW_E);
const BOW_D = minDegree(BOW_V, BOW_E);
const BOW_MIN = BOW_V.find((v) => degree(BOW_E, v) === BOW_D);
const BOW_MIN_N = nbrs(BOW_V, BOW_E, BOW_MIN);
const BOW_ONE_EDGE_OK = BOW_E.every((e) => connected(BOW_V, dropEdges(BOW_E, [e])));
must(BOW_K.k === 1 && same(BOW_K.set, ['c']) && BOW_L.k === 2 && BOW_D === 3 && BOW_ONE_EDGE_OK, 'κ = 1, λ = 2, δ = 3');
must(same(BOW_L.set.map(([a, b]) => ekey(a, b)), ['c|e', 'c|f']), 'λ cut is the two links out of c');
must(BOW_MIN === 'a' && !connected(...without(BOW_V, BOW_E, BOW_MIN_N)), 'neighbours of a cut it off');
const at = (E, v) => E.filter(([x, y]) => x === v || y === v);

// wo-edge-cut: six routers on a 2 × 3 grid, links from a fixed menu
const GRID_V = ['a', 'b', 'c', 'd', 'e', 'f'];
const GRID_POS = { a: [-250, -150], b: [0, -150], c: [250, -150], d: [-250, 150], e: [0, 150], f: [250, 150] };
const GRID_MENU = [['a', 'b'], ['b', 'c'], ['d', 'e'], ['e', 'f'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['a', 'e'], ['b', 'd'], ['b', 'f'], ['c', 'e']];

function edgeCutItem(E) {
  const lam = lambda(GRID_V, E);
  const del = minDegree(GRID_V, E);
  const low = GRID_V.find((v) => degree(E, v) === del);
  const degList = GRID_V.map((v) => `\\deg ${v} = ${degree(E, v)}`).join(',\\ ');
  const cutSides = components(GRID_V, dropEdges(E, lam.set));
  const pairs = subsets(E, Math.max(lam.k - 1, 0)).length;
  const checked =
    lam.k === 1
      ? ''
      : lam.k === 2
        ? `No single edge disconnects $G$: each of the $${E.length}$ edges lies on a cycle, so removing it leaves another route between its ends.`
        : `No ${lam.k - 1} edges disconnect $G$: all $${pairs}$ choices of ${lam.k - 1} edges leave it connected.`;
  return {
    prompt: `The figure shows a network $G$ of six routers with ${E.length} links: $${E.map(edgeTex).join(',\\ ')}$. What is its edge connectivity $\\lambda(G)$, the fewest links whose failure disconnects it?`,
    answer: { type: 'number', value: String(lam.k) },
    figure: (s) => gridFigure(s, E),
    hints: [
      `Start with the bound $\\lambda(G) \\le \\delta(G)$: find the minimum degree.`,
      `Is any link a cut edge? An edge on a cycle never is. If none is, try pairs of links.`,
    ],
    solution: [
      `Degrees: $${degList}$, so $\\delta(G) = ${del}$ and $\\lambda(G) \\le ${del}$ (cut the ${del === 1 ? 'one link' : `${del} links`} at $${low}$).`,
      `Removing $${lam.set.map(edgeTex).join(',\\ ')}$ splits $G$ into $${cutSides.map(setTex).join('$ and $')}$, so $\\lambda(G) \\le ${lam.k}$.`,
      ...(checked ? [checked] : []),
      `So $\\lambda(G) = ${lam.k}$.`,
    ],
  };
}
const WO_FIXED = [['a', 'b'], ['b', 'c'], ['d', 'e'], ['e', 'f'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['b', 'd'], ['c', 'e']];
must(lambda(GRID_V, WO_FIXED).k === 2 && minDegree(GRID_V, WO_FIXED) === 2, 'fixed workout λ = 2');

// ---------------------------------------------------------------- scene helpers

const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs) => s.all(...mobs.map((m) => m.fadeIn({ shift: [0, 0] })));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

const netGraph = (s, visible, o = {}) => s.graph({ x: 270, y: 320, nodes: NET_POS, edges: NET_E, visible, ...o });
const seqPairs = (seq) => seq.slice(1).map((v, i) => [seq[i], v]);
/** Light up a list of edges and vertices at once (a component, a walk already traced). */
const paint = (g, vs, es, color) => Promise.all([g.highlightNodes(vs, color), g.highlightEdges(es, color)]);
const compEdges = (E, comp) => E.filter(([a, b]) => comp.includes(a) && comp.includes(b));

function gridFigure(s, E) {
  s.graph({ x: 480, y: 330, nodes: GRID_POS, edges: E, nodeR: 44, size: 52 });
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'walks-connectivity',
  title: 'Walks, paths and connectivity',
  goals: [
    'Read a walk from a vertex sequence, find its length, and tell open walks from closed ones',
    'Classify a walk as a trail, path, circuit or cycle',
    'Find the connected components of a graph and decide whether it is connected',
    'Find cut vertices and cut edges, and the vertex and edge connectivity of a small graph',
    'Use the minimum degree as an upper bound for both connectivities',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'walk',
      title: 'A route is a walk',
      scene(s) {
        const g = netGraph(s, false);
        const rule = note(s, 'each vertex is joined by an edge to the next', 540, 120, { width: 370, color: C.ink });
        const w = tl(s, `\\langle a, \\part{b1}{b}, e, d, \\part{b2}{b}, c \\rangle`, 540, 205, { size: 38, color: C.blue });
        const len = note(s, `length ${W1C.length}: count the edges, not the vertices`, 540, 285, { width: 370 });
        const bad = tl(s, angle(JUMP), 540, 400, { size: 38 });
        const why = note(s, 'no edge $\\{a, e\\}$: not a walk', 540, 470, { width: 370, color: C.red });
        return { g, rule, w, len, bad, why };
      },
      steps: [
        {
          say: 'Six routers and the links between them form a graph. A packet travels from router to router, one link at a time.',
          do: (s, o) => o.g.build(),
        },
        {
          say: 'Its route is a walk: a list of vertices in which each one is joined by an edge to the next. This packet takes $\\langle a, b, e, d, b, c \\rangle${a, b, e, d, b, c}.',
          do: async (s, o) => {
            await s.all(o.rule.fadeIn(), o.w.write());
            await o.g.walk(W1, { color: 'blue', duration: 600, gap: 100 });
          },
        },
        {
          say: 'The length of a walk is its number of edges. Six vertices are listed, so the length is five, and a walk may visit $b${b} twice.',
          do: async (s, o) => {
            await o.len.fadeIn();
            await s.all(s.ring([o.w, 'b1']), s.ring([o.w, 'b2']));
          },
        },
        {
          say: 'Not every list is a walk. $\\langle a, e, f \\rangle${a, e, f} jumps from $a${a} straight to $e${e}, and no edge joins them.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.bad.write());
            await s.all(o.g.highlightNodes(['a', 'e'], 'red'), o.why.fadeIn());
            await s.strike(o.bad);
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'open-closed',
      title: 'Open and closed walks',
      scene(s) {
        const g = netGraph(s, true);
        const l1 = note(s, 'closed: ends at its start', 515, 105, { color: C.teal });
        const t1 = tl(s, angle(CW), 515, 158, { color: C.teal });
        const o1 = note(s, 'open: the two ends differ', 515, 218);
        const l2 = note(s, 'read backwards: still a walk', 515, 300, { color: C.orange });
        const t2 = tl(s, angle(CWR), 515, 353, { color: C.orange });
        const l3 = note(s, 'one vertex: length 0, closed', 515, 435, { color: C.green });
        const t3 = tl(s, angle(ZERO), 515, 488, { color: C.green });
        return { g, l1, t1, o1, l2, t2, l3, t3 };
      },
      steps: [
        {
          say: 'A walk is closed when it ends at the vertex where it started, like $\\langle d, b, e, d \\rangle${d, b, e, d}. Otherwise it is open.',
          do: async (s, o) => {
            await s.all(o.l1.fadeIn(), o.t1.write());
            await o.g.walk(CW, { color: 'teal', duration: 600 });
            await o.o1.fadeIn();
          },
        },
        {
          say: 'Edges have no direction, so a walk read backwards is a walk too: $\\langle d, e, b, d \\rangle${d, e, b, d} uses the same three edges.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l2.fadeIn(), o.t2.write());
            await o.g.walk(CWR, { color: 'orange', duration: 600 });
          },
        },
        {
          say: 'A single vertex, $\\langle c \\rangle${c}, is a walk of length zero. It starts and ends at $c${c}, so it counts as closed.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l3.fadeIn(), o.t3.write());
            await o.g.highlightNodes('c', 'green');
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'trails-paths',
      title: 'Trails and paths',
      scene(s) {
        const g = netGraph(s, true);
        const l1 = note(s, 'trail: no edge used twice', 515, 95, { color: C.blue });
        const t1 = tl(s, `\\langle a, \\part{b1}{b}, e, d, \\part{b2}{b}, c \\rangle`, 515, 148, { color: C.blue });
        const l2 = note(s, 'path: open, no vertex twice', 515, 220, { color: C.green });
        const t2 = tl(s, angle(P1), 515, 273, { color: C.green });
        const t3 = tl(s, angle(REUSE), 515, 350);
        const l3 = note(s, '$\\{b, d\\}$ twice: not a trail', 515, 405, { color: C.yellow });
        const h = tc(s, '\\text{path} \\Rightarrow \\text{trail} \\Rightarrow \\text{walk}', 715, 500, { size: 34 });
        return { g, l1, t1, l2, t2, l3, t3, h };
      },
      steps: [
        {
          say: 'A trail is a walk that never uses an edge twice. The packet\'s route $\\langle a, b, e, d, b, c \\rangle${a, b, e, d, b, c} is a trail: five different edges.',
          do: async (s, o) => {
            await s.all(o.l1.fadeIn(), o.t1.write());
            await o.g.walk(W1, { color: 'blue', duration: 550, gap: 80 });
          },
        },
        {
          say: 'But it visits $b${b} twice. A path is an open walk that never repeats a vertex, such as $\\langle a, d, e, f, c \\rangle${a, d, e, f, c}.',
          do: async (s, o) => {
            await s.all(s.ring([o.t1, 'b1'], { color: 'red' }), s.ring([o.t1, 'b2'], { color: 'red' }));
            await s.all(o.g.clear(), o.l2.fadeIn(), o.t2.write());
            await o.g.walk(P1, { color: 'green', duration: 550, gap: 80 });
          },
        },
        {
          say: 'Now $\\langle a, b, d, b, c \\rangle${a, b, d, b, c} crosses the link between $b${b} and $d${d} twice, so it is not even a trail.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.t3.write());
            await o.g.walk(REUSE, { color: 'yellow', duration: 550, gap: 80 });
            await s.all(s.ring(o.g.edgeBox('b', 'd'), { color: 'red' }), o.l3.fadeIn());
          },
        },
        {
          say: 'No repeated vertex means no repeated edge, so every path is a trail, and every trail is a walk.',
          do: (s, o) => o.h.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Which words fit?',
      say: 'Your turn. Check edges first, then vertices, then whether it closes up.',
      figure: (s) => s.graph({ x: 480, y: 330, nodes: Object.fromEntries(NET_V.map((v) => [v, NET_POS[v].map((c) => c * 1.45)])), edges: NET_E, nodeR: 44, size: 52 }),
      prompt: `In the router network shown, consider $${angle(TRY_SEQ)}$. Select **every** word that describes it.`,
      answer: { type: 'multi', value: TRY_ANSWER },
      choices: WORDS.map((w) => ({
        id: w,
        label: w,
        why: {
          walk: TRY_C.walk ? 'Yes: each consecutive pair is joined by an edge.' : 'Some consecutive pair is not joined by an edge.',
          trail: TRY_C.trail ? `Yes: its ${TRY_C.length} edges are all different.` : 'It uses some edge twice.',
          path: TRY_C.path ? 'Yes: open, and no vertex repeats.' : `$${TRY_REPEAT}$ appears twice, and a path repeats no vertex.`,
          circuit: TRY_C.circuit ? 'Yes: a closed trail.' : `It starts at $${TRY_SEQ[0]}$ and ends at $${TRY_SEQ.at(-1)}$: open, and a circuit must be closed.`,
          cycle: TRY_C.cycle ? 'Yes.' : 'A cycle is a circuit, and this walk is not even closed.',
        }[w],
      })),
      hint: 'Ask three questions: is every step an edge, does any edge or vertex repeat, and do the ends match?',
      solution: [
        `The steps ${seqPairs(TRY_SEQ).map(edgeTex).map((t) => `$${t}$`).join(', ')} are all edges and all different, so it is a walk and a trail of length $${TRY_C.length}$.`,
        `It starts at $${TRY_SEQ[0]}$ and ends at $${TRY_SEQ.at(-1)}$, so it is open: not a circuit, and so not a cycle. Vertex $${TRY_REPEAT}$ appears twice, so it is not a path.`,
        `Answer: ${TRY_ANSWER.join(' and ')}.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'circuits-cycles',
      title: 'Circuits and cycles',
      scene(s) {
        const g = netGraph(s, true);
        const l0 = note(s, 'circuit: a closed trail', 515, 95, { color: C.ink });
        const l1 = note(s, 'cycle: repeats only its start', 515, 145, { color: C.green });
        const t1 = tl(s, angle(CW), 515, 200, { color: C.green });
        const l2 = note(s, 'a circuit, not a cycle', 515, 275, { color: C.blue });
        const t2 = tl(s, `\\langle b, a, d, \\part{mid}{b}, c, f, e, b \\rangle`, 515, 328, { color: C.blue, size: 34 });
        const t3 = tl(s, angle(BACK), 515, 410, { color: C.yellow });
        const l3 = note(s, 'neither', 700, 410, { color: C.yellow });
        const l4 = note(s, 'simple graph: every cycle has length $\\ge 3$', 515, 490, { width: 390 });
        const grid = tc(
          s,
          '\\begin{array}{r|c|c} & \\text{no repeated edge} & \\text{no repeated vertex} \\\\ \\hline \\text{open} & \\text{trail} & \\text{path} \\\\ \\text{closed} & \\text{circuit} & \\text{cycle} \\end{array}',
          480,
          270,
          { size: 32 },
        );
        const foot = s.text('a cycle repeats only its start, at the end', { x: 480, y: 430, size: 30, color: C.muted, visible: false });
        return { g, l0, l1, t1, l2, t2, t3, l3, l4, grid, foot };
      },
      steps: [
        {
          say: 'Closed walks get their own words. A circuit is a closed trail, and a cycle is a circuit whose only repeat is the start vertex at the end, like $\\langle d, b, e, d \\rangle${d, b, e, d}.',
          do: async (s, o) => {
            await s.all(o.l0.fadeIn(), o.l1.fadeIn(), o.t1.write());
            await o.g.walk(CW, { color: 'green', duration: 600 });
          },
        },
        {
          say: '$\\langle b, a, d, b, c, f, e, b \\rangle${b, a, d, b, c, f, e, b} uses seven different edges and closes up, so it is a circuit. It passes through $b${b} in the middle as well, so it is not a cycle.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l2.fadeIn(), o.t2.write());
            await o.g.walk(CIRC, { color: 'blue', duration: 450, gap: 60 });
            o.midRing = await s.ring([o.t2, 'mid'], { color: 'red' });
          },
        },
        {
          say: 'Here\'s the trap: $\\langle d, b, d \\rangle${d, b, d} goes out and back along one edge. That repeats an edge, so it is neither a circuit nor a cycle. In a simple graph every cycle has length at least three.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.t3.write());
            await o.g.walk(BACK, { color: 'yellow', duration: 600 });
            await s.all(o.l3.fadeIn(), o.l4.fadeIn());
          },
        },
        {
          say: 'Side by side: forbid repeated edges and you get trails and circuits; forbid repeated vertices and you get paths and cycles.',
          do: async (s, o) => {
            await s.all(...[o.g, o.l0, o.l1, o.t1, o.l2, o.t2, o.t3, o.l3, o.l4, o.midRing].map((m) => m.fadeOut()));
            await o.grid.fadeIn({ shift: [0, 0] });
            await o.foot.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'walk-to-path',
      title: 'Every walk hides a path',
      scene(s) {
        const g = netGraph(s, true);
        const w = tl(s, `\\langle a, b, \\part{loop}{e, d, b,}\\ c \\rangle`, 515, 110, { size: 38, color: C.blue });
        const l1 = note(s, 'a detour from $b$ to $b$', 515, 172, { color: C.yellow });
        const p = tl(s, angle(W1P), 515, 240, { size: 38, color: C.green });
        const l2 = note(s, 'same ends, no repeats', 515, 300, { color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Walks give paths',
          x: 720,
          y: 455,
          width: 400,
          body: 'If a graph has a walk from $u$ to $v \\ne u$, it has a path from $u$ to $v$.',
          visible: false,
        });
        return { g, w, l1, p, l2, card };
      },
      steps: [
        {
          say: 'The packet\'s walk from $a${a} to $c${c} visits $b${b} twice. Everything between the two visits is a detour that ends where it began.',
          do: async (s, o) => {
            await o.w.write();
            await o.g.walk(W1, { color: 'blue', duration: 550, gap: 80 });
            await s.all(s.ring([o.w, 'loop']), o.l1.fadeIn());
          },
        },
        {
          say: 'Cut the detour out. What is left, $\\langle a, b, c \\rangle${a, b, c}, still runs from $a${a} to $c${c}, and it repeats no vertex.',
          do: async (s, o) => {
            await s.strike([o.w, 'loop'], { color: 'yellow' });
            await s.all(o.g.clear(), o.p.write());
            await o.g.walk(W1P, { color: 'green', duration: 600 });
            await o.l2.fadeIn();
          },
        },
        {
          say: 'With more repeats, cut again until none is left. So whenever some walk joins two vertices, a path joins them too.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'connected',
      title: 'Connected components',
      scene(s) {
        const g = s.graph({ x: 270, y: 320, nodes: SRV_POS, edges: SRV_E, visible: false });
        const l1 = note(s, 'connected: a path joins them', 515, 100, { color: C.blue });
        const t1 = tl(s, angle(SQ), 515, 155, { color: C.blue });
        const t2 = tl(s, 'q, t:\\ \\text{no path}', 515, 225, { color: C.red });
        const l3 = note(s, 'components:', 515, 305, { color: C.ink });
        const comps = SRV_COMPS.map((c, i) => tl(s, setTex(c), 515, 355 + 50 * i, { size: 34, color: C[COMP_COLORS[i]] }));
        const l4 = note(s, '$\\{t, u, v\\}$: not largest', 515, 525, { color: C.yellow });
        return { g, l1, t1, t2, l3, comps, l4 };
      },
      steps: [
        {
          say: 'Nine servers, linked in some places and not in others. Two vertices are connected when a path joins them, like $s${s} and $q${q}.',
          do: async (s, o) => {
            await o.g.build({ gap: 80, edgeGap: 80 });
            await s.all(o.l1.fadeIn(), o.t1.write());
            await o.g.walk(SQ, { color: 'blue', duration: 550 });
          },
        },
        {
          say: 'No path at all leads from $q${q} to $t${t}. A graph is connected when every pair of vertices is connected, so this one is not.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.t2.write());
            await o.g.highlightNodes(['q', 't'], 'red');
          },
        },
        {
          say: 'It falls apart into connected components. A component is a largest connected set of vertices, together with its edges, and here there are three.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l3.fadeIn());
            await s.stagger(SRV_COMPS.map((c, i) => () => s.all(paint(o.g, c, compEdges(SRV_E, c), COMP_COLORS[i]), o.comps[i].write())), 600);
          },
        },
        {
          say: 'Largest matters. $\\{t, u, v\\}${t, u, v} is connected, but $w${w} can join it, so it is not a component. And $x${x}, with no edges, is an isolated vertex: a component on its own.',
          do: async (s, o) => {
            await o.l4.fadeIn();
            await s.ring(o.g.nodeBox('w'), { color: 'yellow' });
            await s.ring(o.g.nodeBox('x'), { color: 'orange' });
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-components',
      kind: 'blanks',
      title: 'Read the components',
      say: 'Follow the links, not the positions on the page.',
      figure: (s) => s.graph({ x: 480, y: 320, nodes: Object.fromEntries(OCT_V.map((v) => [v, OCT_POS[v].map((c) => c * 1.2)])), edges: OCT_E, nodeR: 42, size: 50 }),
      prompt: `Eight hosts and their links: $${OCT_E.map(edgeTex).join(',\\ ')}$. Fill in the blanks.`,
      lines: [
        ['\\text{number of components} = ', { id: 'n', answer: { type: 'number', value: String(OCT_COMPS.length) } }],
        [`\\text{is } ${OCT_Q[0]} \\text{ connected to } ${OCT_Q[1]}\\text{?}\\ `, { id: 'q', chips: ['\\text{yes}', '\\text{no}'], answer: yesNo(OCT_QC) }],
        [
          `\\text{the component containing } ${OCT_OF} = `,
          { id: 'c', chips: [setTex(OCT_COMP), setTex([OCT_OF]), setTex(OCT_COMPS[0]), setTex([...OCT_COMP, ...OCT_COMPS[0]].sort())], answer: setTex(OCT_COMP) },
        ],
        ['\\text{is the graph connected?}\\ ', { id: 'g', chips: ['\\text{yes}', '\\text{no}'], answer: yesNo(OCT_COMPS.length === 1) }],
      ],
      solution: [
        `Start at each host not yet reached and follow links: ${OCT_COMPS.map((c) => `$${setTex(c)}$`).join(', ')}. That is $${OCT_COMPS.length}$ components.`,
        `$${OCT_Q[0]}$ and $${OCT_Q[1]}$ ${OCT_QC ? 'lie in the same component' : 'lie in different components'}${OCT_QC ? `: $${angle(bfsPath(OCT_V, OCT_E, OCT_Q[0], OCT_Q[1]))}$ joins them, although they are not adjacent` : ''}.`,
        `More than one component, so the graph is not connected.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'cut-points',
      title: 'Single points of failure',
      scene(s) {
        const g = s.graph({ x: 480, y: 215, nodes: CUT_POS, edges: CUT_E, visible: false });
        const l1 = s.text('cut vertex: removing it leaves more components', { x: 70, y: 395, size: 30, anchor: [0, 0.5], color: C.red, visible: false });
        const l2 = s.text('cut edge: removing it leaves more components', { x: 70, y: 450, size: 30, anchor: [0, 0.5], color: C.orange, visible: false });
        const all = tl(s, `\\text{cut vertices } ${CUT_VS.join(', ')} \\qquad \\text{cut edges } ${CUT_ES.map(edgeTex).join(',\\ ')}`, 70, 520, { size: 32 });
        return { g, l1, l2, all };
      },
      steps: [
        {
          say: 'A network should survive one failure. In this one, some routers and links matter more than others.',
          do: (s, o) => o.g.build({ gap: 80, edgeGap: 70 }),
        },
        {
          say: 'A cut vertex is one whose removal, with its edges, leaves more components than before. Take out $c${c}, and $a${a} and $b${b} lose touch with the rest.',
          do: async (s, o) => {
            await o.l1.fadeIn();
            await s.all(o.g.highlightNodes('c', 'red'), o.g.fadeEdges(at(CUT_E, 'c'), 0.15));
            await s.all(...CUT_AFTER_C.map((comp, i) => paint(o.g, comp, compEdges(CUT_E, comp), COMP_COLORS[i])));
          },
        },
        {
          say: 'A cut edge works the same way for a single link. Drop the link between $c${c} and $d${d}, and the network splits again.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l2.fadeIn());
            await o.g.fadeEdges([['c', 'd']], 0.15);
            await s.all(...CUT_AFTER_CD.map((comp, i) => paint(o.g, comp, compEdges(CUT_E, comp), COMP_COLORS[i])));
          },
        },
        {
          say: 'Removing each vertex and each edge in turn finds them all: the cut vertices are $c${c}, $d${d} and $f${f}, and the cut edges are $\\{c, d\\}${c d} and $\\{f, h\\}${f h}.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightNodes(CUT_VS, 'red'), o.g.highlightEdges(CUT_ES, 'orange'), o.all.write());
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'connectivity',
      title: 'How many failures can it take?',
      scene(s) {
        const g = s.graph({ x: 480, y: 215, nodes: BOW_POS, edges: BOW_E, visible: false });
        const k = s.text(`$\\kappa(G) = ${BOW_K.k}$: fewest vertices whose removal disconnects $G$`, { x: 70, y: 385, size: 30, anchor: [0, 0.5], color: C.red, visible: false });
        const l = s.text(`$\\lambda(G) = ${BOW_L.k}$: fewest edges whose removal disconnects $G$`, { x: 70, y: 440, size: 30, anchor: [0, 0.5], color: C.orange, visible: false });
        const kc = s.text('$k$-vertex-connected: no $k - 1$ vertices disconnect it', { x: 70, y: 495, size: 30, anchor: [0, 0.5], visible: false });
        const kn = tl(s, '\\kappa(K_n) = n - 1', 70, 548, { size: 32, color: C.muted });
        return { g, k, l, kc, kn };
      },
      steps: [
        {
          say: 'Two clusters of servers, joined only through router $c${c}. How many failures can this network take before some servers lose touch?',
          do: (s, o) => o.g.build({ gap: 70, edgeGap: 60 }),
        },
        {
          say: 'The vertex connectivity, $\\kappa(G)${kappa of G}, is the fewest vertices whose removal disconnects the graph. Removing $c${c} alone does it, so $\\kappa(G) = 1${kappa of G equals one}.',
          do: async (s, o) => {
            await o.k.fadeIn();
            await s.all(o.g.highlightNodes('c', 'red'), o.g.fadeEdges(at(BOW_E, 'c'), 0.15));
            const parts = components(...without(BOW_V, BOW_E, ['c']));
            await s.all(...parts.map((comp, i) => paint(o.g, comp, compEdges(BOW_E, comp), COMP_COLORS[i])));
          },
        },
        {
          say: 'The edge connectivity, $\\lambda(G)${lambda of G}, counts edges instead. Every single link lies on a cycle, so none disconnects it alone, but the two links out of $c${c} do: $\\lambda(G) = 2${lambda of G equals two}.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l.fadeIn());
            await o.g.fadeEdges(BOW_L.set, 0.15);
            const parts = components(BOW_V, dropEdges(BOW_E, BOW_L.set));
            await s.all(...parts.map((comp, i) => paint(o.g, comp, compEdges(BOW_E, comp), COMP_COLORS[i])));
          },
        },
        {
          say: 'Put another way, a graph is $k${k}-vertex-connected when it has more than $k${k} vertices and removing fewer than $k${k} never disconnects it. A complete graph never comes apart, so by convention $\\kappa(K_n) = n - 1${kappa of K n equals n minus one}.',
          do: async (s, o) => {
            await o.g.clear();
            await o.kc.fadeIn();
            await o.kn.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'min-degree',
      title: 'The minimum degree bounds both',
      scene(s) {
        const g = s.graph({ x: 480, y: 215, nodes: BOW_POS, edges: BOW_E });
        const t1 = tl(s, '\\lambda(G) \\le \\delta(G)', 70, 410, { size: 36, color: C.orange });
        const n1 = note(s, `cut the ${BOW_D} edges at $${BOW_MIN}$`, 330, 410);
        const t2 = tl(s, '\\kappa(G) \\le \\delta(G)', 70, 470, { size: 36, color: C.red });
        const n2 = note(s, `remove the ${BOW_D} neighbours of $${BOW_MIN}$`, 330, 470);
        const t3 = tl(s, `\\kappa(G) = ${BOW_K.k} \\;<\\; \\lambda(G) = ${BOW_L.k} \\;<\\; \\delta(G) = ${BOW_D}`, 70, 535, { size: 34, color: C.green });
        return { g, t1, n1, t2, n2, t3 };
      },
      steps: [
        {
          say: 'Write each degree beside its vertex. The smallest, the minimum degree $\\delta(G)${delta of G}, is three here.',
          do: (s, o) =>
            s.stagger(
              BOW_V.map((v) => () => o.g.note(v, String(degree(BOW_E, v)), { dir: [0, BOW_POS[v][1] < 0 ? -1 : 1], color: degree(BOW_E, v) === BOW_D ? 'green' : 'muted' })),
              120,
            ),
        },
        {
          say: 'Take a vertex of minimum degree, like $a${a}. Cutting its three edges isolates it, so $\\lambda(G) \\le \\delta(G)${lambda of G is at most delta of G}.',
          do: async (s, o) => {
            await s.all(o.g.highlightNodes(BOW_MIN, 'yellow'), o.g.fadeEdges(at(BOW_E, BOW_MIN), 0.15));
            await s.all(o.t1.write(), o.n1.fadeIn());
          },
        },
        {
          say: 'Removing its three neighbours instead cuts $a${a} off from the vertices that remain, so $\\kappa(G) \\le \\delta(G)${kappa of G is at most delta of G}. When nothing would remain, the graph is complete, and the convention gives the same bound.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightNodes(BOW_MIN, 'yellow'), o.g.highlightNodes(BOW_MIN_N, 'red'), o.g.fadeEdges(BOW_E.filter(([x, y]) => BOW_MIN_N.includes(x) || BOW_MIN_N.includes(y)), 0.15));
            await s.all(o.t2.write(), o.n2.fadeIn());
          },
        },
        {
          say: 'The bounds need not be tight. Here $\\kappa(G)${kappa} is one, $\\lambda(G)${lambda} is two and $\\delta(G)${delta} is three: the minimum degree is a quick ceiling, not the answer.',
          do: async (s, o) => {
            await o.g.clear();
            await o.t3.write();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-edge-cut',
      kind: 'workout',
      title: 'How many links can fail?',
      say: 'Grab paper. Bound it with the minimum degree first, then look for a small cut.',
      ...edgeCutItem(WO_FIXED),
      generate(rand) {
        // a cut edge between two loops (no leaf gives it away), λ = 2, or λ = 3 (only near-complete link sets reach it)
        const kind = rand.pick(['bridge', 'two', 'two', 'three']);
        const [want, lo, hi] = { bridge: [1, 7, 9], two: [2, 7, 10], three: [3, 10, 11] }[kind];
        for (let tries = 0; tries < 400; tries++) {
          const E = rand.shuffle(GRID_MENU).slice(0, rand.int(lo, hi));
          const ordered = GRID_MENU.filter((e) => E.includes(e));
          if (!connected(GRID_V, ordered) || (kind === 'bridge' && minDegree(GRID_V, ordered) < 2)) continue;
          if (lambda(GRID_V, ordered).k === want) return edgeCutItem(ordered);
        }
        return edgeCutItem(WO_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-bounds',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the connectivity bounds into your own words.',
      prompt: 'Explain why the edge connectivity $\\lambda(G)$ and the vertex connectivity $\\kappa(G)$ of a graph can never exceed its minimum degree $\\delta(G)$. Then explain why a cut vertex means $\\kappa(G) = 1$, and give a graph where $\\kappa(G) < \\delta(G)$.',
      points: [
        'Take a vertex $v$ of degree $\\delta(G)$. Removing its $\\delta(G)$ edges leaves $v$ isolated, so some set of $\\delta(G)$ edges disconnects $G$: $\\lambda(G) \\le \\delta(G)$.',
        'Removing the $\\delta(G)$ neighbours of $v$ separates $v$ from any vertex left over, so $\\kappa(G) \\le \\delta(G)$; if nothing is left over the graph is complete and $\\kappa(K_n) = n - 1 = \\delta$.',
        'A cut vertex is a single vertex whose removal disconnects a connected graph, so the fewest vertices needed is one: $\\kappa(G) = 1$.',
        'Two clusters sharing or joined through one vertex: every degree is at least 3, yet removing the shared vertex disconnects it, so $\\kappa(G) = 1 < \\delta(G)$.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A walk follows edges; its length counts edges. Closed walks end where they start.', 95),
          recapItem(s, '• Trail: no repeated edge. Path: open, no repeated vertex. Circuit: closed trail. Cycle: circuit repeating only its start.', 195),
          recapItem(s, '• Components are the largest connected pieces; a walk between two vertices gives a path.', 295),
          recapItem(s, '• Cut vertices and cut edges disconnect alone; $\\kappa(G)$ and $\\lambda(G)$ count the fewest, and both are at most $\\delta(G)$.', 395),
          recapItem(s, 'Next: walks that use every edge, or every vertex, exactly once.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A walk follows edges from vertex to vertex, and its length counts the edges. A closed walk ends where it started.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A trail repeats no edge and a path repeats no vertex. Close them up and you get circuits and cycles.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Connected components are the largest connected pieces of a graph, and any walk between two vertices can be trimmed to a path.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Cut vertices and cut edges disconnect a graph on their own. $\\kappa${kappa} and $\\lambda${lambda} count the fewest vertices or edges that do, and neither exceeds the minimum degree.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: walks that use every edge exactly once, and walks that visit every vertex exactly once.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
