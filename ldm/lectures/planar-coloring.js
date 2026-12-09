/**
 * Lecture · Planar graphs and coloring (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   crossings       wiring four chips on one board layer: an embedding, a crossing, slide one vertex and K_4 is planar
 *   regions         a planar drawing cuts the plane into regions; the outer region counts; a dangling edge splits nothing
 *   euler-formula   grow a house graph edge by edge: a new vertex keeps r, a closing edge adds a region; v − e + r = 2
 *   try-euler       regions of a crossing-free network of 10 routers with 3 links each (forgot the outer region, e − v)
 *   edge-bound      border lengths add to 2e and each is ≥ 3, so 3r ≤ 2e and e ≤ 3v − 6
 *   k5              K_5 has 10 > 3·5 − 6 = 9 edges: not planar
 *   k33             the trap: K_{3,3} passes e ≤ 3v − 6 but has no triangles, so e ≤ 2v − 4 = 8 < 9; Kuratowski
 *   blanks-planar   K_6 fails the bound; regions of a planar drawing of the cube Q_3 (typed + chips)
 *   coloring        register allocation as a conflict graph; an invalid coloring, then a valid 3-coloring
 *   chromatic       clique number and chromatic number; χ ≥ ω; the trap: C_5 has ω = 2 but χ = 3
 *   greedy          greedy coloring; χ ≤ Δ + 1; the trap: a bad order uses 3 colors on a path
 *   wo-greedy       run greedy coloring on a conflict graph in a given order (generate)
 *   explain-planar  why K_5 is not planar, and why ω ≤ χ ≤ Δ + 1
 *   recap           the ideas, and the four color theorem
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const ekey = (u, v) => (u < v ? `${u}|${v}` : `${v}|${u}`);
const hasEdge = (E, u, v) => E.some(([a, b]) => ekey(a, b) === ekey(u, v));
const nbrs = (V, E, v) => V.filter((w) => w !== v && hasEdge(E, v, w));
const deg = (V, E, v) => nbrs(V, E, v).length;
const maxDeg = (V, E) => Math.max(...V.map((v) => deg(V, E, v)));
const allPairs = (V) => V.flatMap((u, i) => V.slice(i + 1).map((v) => [u, v]));
const texEdge = ([u, v]) => `\\{${u}, ${v}\\}`;
const assert = (ok, msg) => {
  if (!ok) throw new Error(`planar-coloring: ${msg}`);
};

/** Where segments p1p2 and p3p4 cross (null if they don't, or only touch at an end). */
function crossing([x1, y1], [x2, y2], [x3, y3], [x4, y4]) {
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (!d) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [x1 + t * (x2 - x1), y1 + t * (y2 - y1)] : null;
}
/** Crossings of a straight-line drawing: pairs of edges with no common endpoint whose segments meet. */
const crossPoints = (E, P) =>
  allPairs(E)
    .filter(([e, f]) => !e.some((v) => f.includes(v)))
    .map(([e, f]) => crossing(P[e[0]], P[e[1]], P[f[0]], P[f[1]]))
    .filter(Boolean);
const ring = (ids, r, start = -90) =>
  Object.fromEntries(
    ids.map((id, k) => {
      const a = ((start + (360 * k) / ids.length) * Math.PI) / 180;
      return [id, [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]];
    }),
  );

/** Is f a valid coloring (adjacent vertices differ)? */
const validColoring = (E, f) => E.every(([u, v]) => f[u] !== f[v]);
const badEdges = (E, f) => E.filter(([u, v]) => f[u] === f[v]);
/** Smallest k with a valid k-coloring (brute force; small graphs only). */
function chromatic(V, E) {
  for (let k = 1; k <= V.length; k++) {
    const f = {};
    const go = (i) => {
      if (i === V.length) return true;
      for (let c = 1; c <= k; c++) {
        f[V[i]] = c;
        if (nbrs(V, E, V[i]).every((w) => V.indexOf(w) > i || f[w] !== c) && go(i + 1)) return true;
      }
      return false;
    };
    if (go(0)) return k;
  }
  return V.length;
}
/** Size of the largest set of pairwise adjacent vertices. */
function cliqueNumber(V, E) {
  let best = 0;
  for (let m = 1; m < 1 << V.length; m++) {
    const S = V.filter((_, i) => m & (1 << i));
    if (S.length > best && allPairs(S).every(([u, v]) => hasEdge(E, u, v))) best = S.length;
  }
  return best;
}
/** Greedy coloring in the given order: each vertex gets the smallest color no colored neighbor has. */
function greedy(V, E, order) {
  const f = {};
  const log = [];
  for (const v of order) {
    const taken = [...new Set(nbrs(V, E, v).filter((w) => f[w]).map((w) => f[w]))].sort((a, b) => a - b);
    let c = 1;
    while (taken.includes(c)) c++;
    f[v] = c;
    log.push({ v, taken, c });
  }
  return { f, log, used: Math.max(...Object.values(f)) };
}

// crossings: four chips, each wired to the other three (K_4)
const K4_V = ['a', 'b', 'c', 'd'];
const K4_E = allPairs(K4_V);
const K4_SQ = { a: [-130, -130], b: [130, -130], c: [130, 130], d: [-130, 130] };
const K4_IN = { ...K4_SQ, d: [45, -45] };
const K4_X = 250;
const K4_Y = 300;
const K4_CROSS = crossPoints(K4_E, K4_SQ);
assert(K4_CROSS.length === 1 && crossPoints(K4_E, K4_IN).length === 0, 'K4 drawings');

// regions: two boxes, one with a diagonal, and a dangling edge
const RG_POS = { p: [-200, -90], q: [0, -90], r: [200, -90], s: [-200, 110], t: [0, 110], u: [200, 110], x: [-330, -90] };
const RG_V = Object.keys(RG_POS);
const RG_E = [['p', 'q'], ['q', 'r'], ['p', 's'], ['q', 't'], ['r', 'u'], ['s', 't'], ['t', 'u'], ['q', 'u'], ['x', 'p']];
const RG_X = 500;
const RG_Y = 215;
const RG_LABELS = [
  ['R_1', [-100, 10]],
  ['R_2', [135, -30]],
  ['R_3', [65, 50]],
];
const RG_OUTER = ['R_4', [310, 10]];
const RG_R = RG_LABELS.length + 1;
assert(crossPoints(RG_E, RG_POS).length === 0 && RG_V.length - RG_E.length + RG_R === 2, 'regions graph');

// euler-formula and edge-bound: a house with a diagonal, grown edge by edge
const H_POS = { a: [-130, 80], b: [130, 80], c: [130, -90], d: [-130, -90], e: [0, -210] };
const H_V = Object.keys(H_POS);
const H_GROW = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd'], ['d', 'a'], ['d', 'e'], ['e', 'c']];
const H_E = H_GROW;
/** Tally after each growth step: a new vertex keeps r, an edge between old vertices adds one region. */
const H_TALLY = (() => {
  const seen = new Set(['a']);
  let r = 1;
  const out = [{ v: 1, e: 0, r: 1, fresh: null }];
  H_GROW.forEach(([u, w], k) => {
    const fresh = seen.has(w) ? null : w;
    if (fresh) seen.add(w);
    else r++;
    out.push({ v: seen.size, e: k + 1, r, fresh });
  });
  return out;
})();
const H_LAST = H_TALLY[H_TALLY.length - 1];
assert(H_TALLY.every((t) => t.v - t.e + t.r === 2) && crossPoints(H_E, H_POS).length === 0, 'house tally');
const tallyTex = ({ v, e, r }) => `\\begin{aligned} v &= ${v} \\\\ e &= ${e} \\\\ r &= ${r} \\\\ v - e + r &= ${v - e + r} \\end{aligned}`;
// the regions of the finished house and the lengths of their borders (the outer border walk is a-b-c-e-d-a)
const H_FACES = [
  { len: 3, at: [43, 23] },
  { len: 3, at: [-43, -33] },
  { len: 3, at: [0, -130] },
  { len: 5, at: [150, -190] },
];
const H_SUM = H_FACES.reduce((t, f) => t + f.len, 0);
assert(H_FACES.length === H_LAST.r && H_SUM === 2 * H_E.length, 'house borders');
const EB_X = 230;
const EB_Y = 330;

// k5
const K5_V = ['1', '2', '3', '4', '5'];
const K5_E = allPairs(K5_V);
const K5_POS = ring(K5_V, 150);
const K5_CROSS = crossPoints(K5_E, K5_POS).length;
const K5_BOUND = 3 * K5_V.length - 6;
assert(K5_E.length === 10 && K5_BOUND === 9 && K5_CROSS === 5, 'K5 numbers');

// k33: three racks, each needing power, network and cooling
const K33_TOP = ['1', '2', '3'];
const K33_BOT = ['P', 'N', 'C'];
const K33_V = [...K33_TOP, ...K33_BOT];
const K33_E = K33_TOP.flatMap((u) => K33_BOT.map((w) => [u, w]));
const K33_POS = Object.fromEntries([...K33_TOP.map((v, i) => [v, [-170 + 170 * i, -140]]), ...K33_BOT.map((v, i) => [v, [-170 + 170 * i, 140]])]);
const K33_B3 = 3 * K33_V.length - 6;
const K33_B4 = 2 * K33_V.length - 4;
assert(K33_E.length === 9 && K33_E.length <= K33_B3 && K33_E.length > K33_B4 && cliqueNumber(K33_V, K33_E) === 2, 'K33 numbers');

// blanks-planar: K_6 and the cube
const K6_N = 6;
const K6_E = (K6_N * (K6_N - 1)) / 2;
const K6_B = 3 * K6_N - 6;
const Q3_V = 8;
const Q3_E = (Q3_V * 3) / 2;
const Q3_R = 2 - Q3_V + Q3_E;
const PL_CHIPS = ['\\text{is not planar}', '\\text{might be planar}', '\\text{is planar}'];
assert(K6_E > K6_B && Q3_E <= 3 * Q3_V - 6, 'blanks numbers');

// try-euler: 10 routers with 3 links each, drawn without crossings (e.g. a pentagon inside a pentagon)
const TE_V = 10;
const TE_D = 3;
const TE_E = (TE_V * TE_D) / 2;
const TE_R = 2 - TE_V + TE_E;
const PRISM_V = Array.from({ length: 10 }, (_, i) => String(i));
const PRISM_E = [...[0, 1, 2, 3, 4].flatMap((i) => [[String(i), String((i + 1) % 5)], [String(i + 5), String(((i + 1) % 5) + 5)], [String(i), String(i + 5)]])];
assert(PRISM_E.length === TE_E && PRISM_V.every((v) => deg(PRISM_V, PRISM_E, v) === TE_D) && TE_R === 2 + 5, 'prism');
const TE_CHOICES = [
  { id: 'a', value: TE_E - TE_V, label: `$${TE_E - TE_V}$` },
  { id: 'b', value: TE_R - 1, label: `$${TE_R - 1}$` },
  { id: 'c', value: TE_R, label: `$${TE_R}$` },
  { id: 'd', value: null, label: 'It depends on how the network is drawn.' },
];
const TE_ANSWER = TE_CHOICES.find((c) => c.value === TE_R).id;

// coloring, chromatic, greedy: six variables in a compiler; an edge means "live at the same time"
const CG_POS = { i: [0, -170], j: [-130, -70], k: [130, -70], x: [-130, 80], y: [130, 80], z: [0, 180] };
const CG_V = Object.keys(CG_POS);
const CG_E = [['i', 'j'], ['i', 'k'], ['j', 'k'], ['j', 'x'], ['k', 'y'], ['x', 'y'], ['x', 'z'], ['y', 'z']];
const CG_DIR = { i: [1, -0.6], j: [-1, -0.6], k: [1, -0.6], x: [-1, 0.6], y: [1, 0.6], z: [1, 0.6] };
const CG_X = 240;
const CG_Y = 305;
const CG_GREEDY = greedy(CG_V, CG_E, CG_V);
const CG_GOOD = CG_GREEDY.f;
const CG_BAD = { ...CG_GOOD, z: 1 };
const CG_BAD_E = badEdges(CG_E, CG_BAD);
const CG_CHI = chromatic(CG_V, CG_E);
const CG_OMEGA = cliqueNumber(CG_V, CG_E);
const CG_DELTA = maxDeg(CG_V, CG_E);
const CG_TRI = ['i', 'j', 'k'];
assert(validColoring(CG_E, CG_GOOD) && CG_BAD_E.length === 1 && CG_GREEDY.used === 3, 'register coloring');
assert(CG_CHI === 3 && CG_OMEGA === 3 && CG_DELTA === 3, 'register bounds');
assert(allPairs(CG_TRI).every(([u, v]) => hasEdge(CG_E, u, v)), 'triangle');
/** Register colors, by number. */
const PAL = { 1: 'blue', 2: 'red', 3: 'green', 4: 'yellow' };
const PAL_C = { 1: C.blue, 2: C.red, 3: C.green, 4: C.yellow };

// the C_5 trap
const C5_V = ['1', '2', '3', '4', '5'];
const C5_E = C5_V.map((v, i) => [v, C5_V[(i + 1) % 5]]);
const C5_POS = ring(C5_V, 125);
const C5_F = { 1: 1, 2: 2, 3: 1, 4: 2, 5: 3 };
assert(cliqueNumber(C5_V, C5_E) === 2 && chromatic(C5_V, C5_E) === 3 && validColoring(C5_E, C5_F), 'C5');

// the greedy trap: a path a-b-c-d colored in the order a, d, b, c
const P4_V = ['a', 'b', 'c', 'd'];
const P4_E = [['a', 'b'], ['b', 'c'], ['c', 'd']];
const P4_POS = { a: [-195, 0], b: [-65, 0], c: [65, 0], d: [195, 0] };
const P4_ORDER = ['a', 'd', 'b', 'c'];
const P4_G = greedy(P4_V, P4_E, P4_ORDER);
assert(P4_G.used === 3 && chromatic(P4_V, P4_E) === 2, 'greedy trap');

// wo-greedy
const LETTERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
function greedyItem({ n, E, order }) {
  const V = LETTERS.slice(0, n);
  const { log, used } = greedy(V, E, order);
  const D = maxDeg(V, E);
  return {
    prompt:
      `Jobs $${V.join(', ')}$ must each get a time slot, and two jobs that share a resource need different slots. The conflicts are the edges ` +
      `${E.map((e) => `$${texEdge(e)}$`).join(', ')}.\n\n` +
      `Color the graph greedily in the order $${order.join(', ')}$, with slots numbered $1, 2, 3, \\dots$: each job gets the smallest slot that no already-slotted neighbor has. How many slots does greedy use?`,
    answer: { type: 'number', value: String(used) },
    hints: [
      `The first job, $${order[0]}$, gets slot $1$. For each later job, list the slots its already-slotted neighbors hold, then take the smallest missing number.`,
      `Neighbors not yet slotted do not matter at that moment. After $${order[0]}$ and $${order[1]}$: ${log
        .slice(0, 2)
        .map((l) => `$${l.v}$ gets $${l.c}$`)
        .join(', ')}.`,
    ],
    solution: [
      log.map((l) => `$${l.v}$: neighbors hold ${l.taken.length ? `$${l.taken.join(', ')}$` : 'nothing yet'}, so $${l.v}$ gets $${l.c}$.`).join(' '),
      `Greedy uses $${used}$ slots. The maximum degree is $${D}$, and greedy never needs more than $${D} + 1 = ${D + 1}$.`,
    ],
  };
}
const WO_FIXED = { n: 6, E: [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'd'], ['c', 'e'], ['d', 'f'], ['e', 'f']], order: ['a', 'd', 'b', 'c', 'e', 'f'] };
assert(greedy(LETTERS.slice(0, 6), WO_FIXED.E, WO_FIXED.order).used === 3, 'wo fixed');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
/** Paint a coloring on a graph: fill plus a number beside each vertex. */
const paint = (g, f, dirs) => [
  ...Object.entries(f).map(([v, c]) => g.highlightNodes([v], PAL[c])),
  ...Object.entries(f).map(([v, c]) => g.note(v, String(c), { color: PAL[c], dir: dirs[v] })),
];
const cgGraph = (s, visible = true) => s.graph({ x: CG_X, y: CG_Y, nodes: CG_POS, edges: CG_E, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'planar-coloring',
  title: 'Planar graphs and coloring',
  goals: [
    'Tell a planar drawing from one with crossings, and a planar graph from a planar drawing',
    'Count the regions of a planar drawing and use Euler’s formula $v - e + r = 2$',
    'Use $e \\le 3v - 6$ and $e \\le 2v - 4$ to prove that $K_5$ and $K_{3,3}$ are not planar',
    'Check a coloring, find the clique and chromatic numbers, run greedy coloring, and bound $\\omega(G) \\le \\chi(G) \\le \\Delta(G) + 1$',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'crossings',
      title: 'Drawings without crossings',
      scene(s) {
        const g = s.graph({ x: K4_X, y: K4_Y, nodes: K4_SQ, edges: K4_E, visible: false });
        const emb = note(s, 'An **embedding** puts each vertex at a point and draws each edge as a curve between its endpoints.', 500, 120, { width: 420, color: C.ink });
        const cross = note(s, 'Two edges meeting away from a shared endpoint: a **crossing**.', 500, 235, { width: 420, color: C.yellow });
        const planarEmb = note(s, 'No crossings: a **planar embedding**. Edges may still meet at a shared endpoint.', 500, 345, { width: 420, color: C.green });
        const planar = note(s, 'A graph is **planar** when it has at least one planar embedding.', 500, 465, { width: 420, color: C.ink });
        return { g, emb, cross, planarEmb, planar };
      },
      steps: [
        {
          say: 'A chip designer must wire four components, each to every other one, on a single layer of a circuit board, where wires may not cross. The wiring is the complete graph $K_4${K four}.',
          do: (s, o) => o.g.build({ gap: 90, edgeGap: 110 }),
        },
        {
          say: 'A drawing like this one is an embedding: every vertex becomes a point and every edge a curve. Here two wires meet at a point that is not a shared endpoint. That is a crossing.',
          do: async (s, o) => {
            await show(o.emb);
            o.ring = s.ring({ x: K4_X + K4_CROSS[0][0] - 16, y: K4_Y + K4_CROSS[0][1] - 16, w: 32, h: 32 }, { color: 'yellow' });
            await s.all(o.ring, show(o.cross), o.g.highlightEdges([['a', 'c'], ['b', 'd']], 'yellow'));
          },
        },
        {
          say: 'Slide $d${d} inside the triangle of the other three. Now no wires cross, so this drawing is a planar embedding.',
          do: async (s, o) => {
            await s.all(o.ring.fadeOut(), o.g.clear());
            await o.g.moveNodes(K4_IN, { duration: 1400 });
            await s.all(o.g.highlightEdges(K4_E, 'green'), show(o.planarEmb));
          },
        },
        {
          say: 'So $K_4${K four} is a planar graph. A graph is planar when some drawing of it has no crossings, even if other drawings do.',
          do: (s, o) => show(o.planar),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'regions',
      title: 'Regions of a planar drawing',
      scene(s) {
        const g = s.graph({ x: RG_X, y: RG_Y, nodes: RG_POS, edges: RG_E, visible: false });
        const labs = RG_LABELS.map(([t, [dx, dy]]) => tc(s, t, RG_X + dx, RG_Y + dy, { size: 32, color: C.blue }));
        const outer = tc(s, RG_OUTER[0], RG_X + RG_OUTER[1][0], RG_Y + RG_OUTER[1][1], { size: 32, color: C.orange });
        const def = s.text('A **region** is a largest piece of the plane you can roam without touching an edge or a vertex.', {
          x: 480, y: 425, size: 30, width: 860, visible: false,
        });
        const outerNote = note(s, 'The unbounded region outside the drawing counts too.', 60, 510, { width: 840, color: C.orange });
        const dangle = note(s, 'The edge to $x$ has the same region on both sides: it splits nothing.', 60, 510, { width: 840, color: C.yellow });
        return { g, labs, outer, def, outerNote, dangle };
      },
      steps: [
        {
          say: 'A planar drawing cuts the plane into pieces called regions. A region is a largest piece you can move around in without touching an edge or a vertex.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 70 });
            await show(o.def);
            await s.stagger(o.labs.map((l) => () => l.write()), 300);
          },
        },
        {
          say: 'Do not forget the outside. The unbounded region around the whole drawing is a region too, so this drawing has four.',
          do: async (s, o) => {
            await s.all(o.outer.write(), show(o.outerNote));
          },
        },
        {
          say: 'A dangling edge, like the one to $x${x}, has the same region on both sides, so it splits nothing. Only an edge that closes a cycle cuts a region in two.',
          do: async (s, o) => {
            await o.outerNote.fadeOut();
            await s.all(o.g.highlightEdges([['x', 'p']], 'yellow'), o.g.highlightNodes(['x'], 'yellow'), show(o.dangle));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'euler-formula',
      title: 'Euler’s formula',
      scene(s) {
        const g = s.graph({ x: EB_X, y: EB_Y, nodes: { a: H_POS.a }, edges: [], visible: false });
        const tally = tl(s, tallyTex(H_TALLY[0]), 560, 220, { size: 36 });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Euler’s formula',
          x: 700,
          y: 470,
          width: 420,
          body: 'In a planar drawing of a connected graph, $v - e + r = 2$.',
          visible: false,
        });
        return { g, tally, card };
      },
      steps: [
        {
          say: 'Count three things in a planar drawing: vertices, edges and regions. Start with a single vertex: one vertex, no edges, and one region, the whole plane. So $v - e + r${v minus e plus r} is two.',
          do: async (s, o) => {
            await show(o.g);
            await o.tally.write();
          },
        },
        {
          say: 'Grow the graph one edge at a time. An edge out to a new vertex adds one vertex and one edge but splits no region, so the total stays two.',
          do: async (s, o) => {
            for (const k of [1, 2]) {
              const [u, w] = H_GROW[k - 1];
              await o.g.addNode(w, H_POS[w]);
              await s.all(o.g.addEdge(u, w, { color: 'blue' }), o.tally.swap(tallyTex(H_TALLY[k]), { duration: 300 }));
            }
          },
        },
        {
          say: 'An edge between two vertices already drawn closes a cycle and cuts a region in two. One more edge and one more region: the total is still two.',
          do: async (s, o) => {
            const [u, w] = H_GROW[2];
            await s.all(o.g.addEdge(u, w, { color: 'orange' }), o.tally.swap(tallyTex(H_TALLY[3]), { duration: 300 }));
          },
        },
        {
          say: 'Every connected graph can be grown this way, so every planar drawing of a connected graph has $v - e + r = 2${v minus e plus r equal to two}. That is Euler’s formula.',
          do: async (s, o) => {
            for (let k = 4; k < H_TALLY.length; k++) {
              const [u, w] = H_GROW[k - 1];
              const t = H_TALLY[k];
              if (t.fresh) await o.g.addNode(w, H_POS[w]);
              await s.all(o.g.addEdge(u, w, { color: t.fresh ? 'blue' : 'orange' }), o.tally.swap(tallyTex(t), { duration: 250 }));
            }
            await o.card.reveal();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-euler',
      kind: 'try',
      title: 'Count regions without drawing',
      say: 'Your turn. You do not need the drawing; count edges first.',
      prompt: `A connected network of $${TE_V}$ routers, each linked to exactly $${TE_D}$ others, is drawn with no crossing links. How many regions does the drawing have?`,
      answer: { type: 'choice', value: TE_ANSWER },
      choices: TE_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `$e - v = ${TE_E} - ${TE_V}$ leaves out the $2$: Euler’s formula gives $r = 2 - v + e$.`,
          b: `That counts only the bounded regions. The outer region counts too, which makes $${TE_R}$.`,
          c: `Right: by the handshake theorem $e = ${TE_V} \\cdot ${TE_D} / 2 = ${TE_E}$, so $r = 2 - ${TE_V} + ${TE_E} = ${TE_R}$.`,
          d: 'Euler’s formula holds for every planar drawing of a connected graph, so every such drawing has the same number of regions.',
        }[c.id],
      })),
      hint: 'Find $e$ from the degrees, then solve $v - e + r = 2$ for $r$.',
      solution: [
        `Each router has $${TE_D}$ links, so the total degree is $${TE_V * TE_D}$ and $e = ${TE_E}$.`,
        `Euler’s formula: $r = 2 - v + e = 2 - ${TE_V} + ${TE_E} = ${TE_R}$, counting the outer region.`,
        'Such a network exists: a pentagon inside a pentagon, each inner corner linked to the outer corner beside it. It has two pentagon regions and five four-sided ones.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'edge-bound',
      title: 'Planar graphs have few edges',
      scene(s) {
        const g = s.graph({ x: EB_X, y: EB_Y, nodes: H_POS, edges: H_E });
        const lens = H_FACES.map((f) => tc(s, String(f.len), EB_X + f.at[0], EB_Y + f.at[1], { size: 32, color: C.orange }));
        const walk = note(s, 'Border length: the edges met walking around a region.', 480, 95, { width: 440, color: C.ink });
        const sum = tl(s, `${H_FACES.map((f) => f.len).join(' + ')} = ${H_SUM} = 2e`, 480, 175, { color: C.orange });
        const ineq = tl(s, '3r \\le 2e', 480, 235, { color: C.blue });
        const alg = tl(s, '\\begin{aligned} 3(2 - v + e) &\\le 2e \\\\ e &\\le 3v - 6 \\end{aligned}', 480, 312, { size: 32 });
        const card = s.defCard({
          kind: 'theorem',
          title: false,
          x: 690,
          y: 478,
          width: 440,
          body: 'A connected planar graph with $v \\ge 3$ vertices has $e \\le 3v - 6$.',
          visible: false,
        });
        return { g, lens, walk, sum, ineq, alg, card };
      },
      steps: [
        {
          say: 'Walk around the border of each region and count the edges you pass. In a graph with no loops or parallel edges, and at least three vertices, every border has length at least three.',
          do: async (s, o) => {
            await show(o.walk);
            await s.stagger(o.lens.map((l) => () => l.write()), 250);
          },
        },
        {
          say: 'Every edge is passed twice, once from each side, so the border lengths add up to exactly $2e${two e}. Each of the $r${r} lengths is at least three, so $3r \\le 2e${three r is at most two e}.',
          do: async (s, o) => {
            await o.sum.write();
            await o.ineq.write();
          },
        },
        {
          say: 'Euler’s formula says $r = 2 - v + e${r equals two minus v plus e}. Substitute and simplify, and the edges are capped: $e \\le 3v - 6${e is at most three v minus six}.',
          do: async (s, o) => {
            await o.alg.write();
            await o.card.reveal();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'k5',
      title: 'Five chips are too many',
      scene(s) {
        const g = s.graph({ x: 250, y: 300, nodes: K5_POS, edges: K5_E, visible: false });
        const cap = s.text(`${K5_CROSS} crossings`, { x: 250, y: 505, size: 30, color: C.muted, visible: false });
        const counts = tl(s, `v = ${K5_V.length}, \\quad e = ${K5_E.length}`, 520, 150);
        const bound = tl(s, `3v - 6 = ${K5_BOUND}`, 520, 230, { color: C.blue });
        const verdict = tl(s, `e = ${K5_E.length} > ${K5_BOUND}`, 520, 310, { color: C.red });
        const stamp = s.stamp('not planar', { x: 690, y: 430, color: 'red', size: 34 });
        return { g, cap, counts, bound, verdict, stamp };
      },
      steps: [
        {
          say: 'Now the designer has five components, each wired to every other: $K_5${K five}. This drawing has five crossings, and moving vertices around never seems to clear them all.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 70 });
            await show(o.cap);
          },
        },
        {
          say: 'Trying drawings cannot prove anything, but the edge bound can. $K_5${K five} has five vertices and ten edges, and a planar graph on five vertices has at most $3 \\cdot 5 - 6 = 9${three times five minus six, which is nine}.',
          do: async (s, o) => {
            await o.counts.write();
            await o.bound.write();
          },
        },
        {
          say: 'Ten is more than nine, so no drawing of $K_5${K five} is free of crossings. $K_5${K five} is not planar, and the designer needs a second layer.',
          do: async (s, o) => {
            await o.verdict.write();
            await o.stamp.slam();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'k33',
      title: 'Three racks, three utilities',
      scene(s) {
        const g = s.graph({ x: 250, y: 300, nodes: K33_POS, edges: K33_E, visible: false });
        const pass = tl(s, `e = ${K33_E.length} \\le 3v - 6 = ${K33_B3}`, 500, 80, { color: C.green });
        const warn = s.defCard({
          kind: 'warning',
          x: 700,
          y: 240,
          width: 440,
          body: 'Passing $e \\le 3v - 6$ proves nothing. The test only rules graphs out.',
          visible: false,
        });
        const four = tl(s, '4r \\le 2e \\;\\Rightarrow\\; e \\le 2v - 4', 500, 380, { size: 32 });
        const fail = tl(s, `e = ${K33_E.length} > 2 \\cdot 6 - 4 = ${K33_B4}`, 500, 445, { size: 32, color: C.red });
        const stamp = s.stamp('not planar', { x: 700, y: 520, color: 'red', size: 32 });
        const kur = s.defCard({
          kind: 'theorem',
          title: 'Kuratowski’s theorem',
          x: 700,
          y: 250,
          width: 420,
          body: 'A graph is planar exactly when it contains no copy of $K_5$ or $K_{3,3}$, allowing edges split by extra vertices.',
          visible: false,
        });
        return { g, pass, warn, four, fail, stamp, kur };
      },
      steps: [
        {
          say: 'Three server racks each need a power line, a network line and a cooling line, and no lines may cross. That is the complete bipartite graph $K_{3,3}${K three three}. Try the edge bound: nine edges, and nine is at most twelve.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 70 });
            await o.pass.write();
          },
        },
        {
          say: 'This is the trap. Passing the bound does not make a graph planar; it only means this test cannot rule it out.',
          do: (s, o) => o.warn.reveal(),
        },
        {
          say: 'Look closer: $K_{3,3}${K three three} has no triangles, since every cycle alternates between racks and utilities. So every border has length at least four, which gives $e \\le 2v - 4${e at most two v minus four}, here eight. Nine edges is too many.',
          do: async (s, o) => {
            await o.g.highlightEdges([['1', 'P'], ['P', '2'], ['2', 'N'], ['N', '1']], 'blue');
            await o.four.write();
            await o.fail.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'These two graphs are the only obstacles. Kuratowski’s theorem says a graph is planar exactly when it does not contain $K_5${K five} or $K_{3,3}${K three three}, possibly with edges split by extra vertices.',
          do: async (s, o) => {
            await s.all(o.warn.fadeOut(), o.pass.fadeOut(), o.four.fadeOut(), o.fail.fadeOut(), o.stamp.fadeOut(), o.g.clear());
            await o.kur.reveal();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-planar',
      kind: 'blanks',
      title: 'Test the bounds',
      say: 'Your turn. Count edges, then compare.',
      prompt: `First, $K_6$: six components, each wired to every other. Then the cube graph $Q_3$: $${Q3_V}$ vertices, each of degree $3$, which has a planar drawing (a square inside a square). Fill in the numbers.`,
      lines: [
        ['|E(K_6)| = ', { id: 'k6e', answer: { type: 'number', value: String(K6_E) } }, '\\qquad 3v - 6 = ', { id: 'k6b', answer: { type: 'number', value: String(K6_B) } }],
        ['\\text{so } K_6 \\ ', { id: 'k6v', chips: PL_CHIPS, answer: PL_CHIPS[0] }],
        ['|E(Q_3)| = ', { id: 'qe', answer: { type: 'number', value: String(Q3_E) } }, '\\qquad r = ', { id: 'qr', answer: { type: 'number', value: String(Q3_R) } }],
      ],
      solution: [
        `$K_6$ has $6 \\cdot 5 / 2 = ${K6_E}$ edges, but a planar graph on $6$ vertices has at most $3 \\cdot 6 - 6 = ${K6_B}$. Since $${K6_E} > ${K6_B}$, $K_6$ is not planar. (It also contains $K_5$.)`,
        `$Q_3$ has $${Q3_V} \\cdot 3 / 2 = ${Q3_E}$ edges, within the bound $3 \\cdot ${Q3_V} - 6 = ${3 * Q3_V - 6}$. Euler’s formula gives $r = 2 - ${Q3_V} + ${Q3_E} = ${Q3_R}$: the six faces of a cube, with the outer region playing one of them.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'coloring',
      title: 'Registers as colors',
      scene(s) {
        const g = cgGraph(s, false);
        const conflict = note(s, 'Edge: the two variables are live at the same time.', 480, 75, { width: 440, color: C.ink });
        const card = s.defCard({
          x: 700,
          y: 255,
          width: 440,
          body: 'A **valid coloring** gives the two ends of every edge different colors. Using $k$ colors, it is a $k$-coloring.',
          visible: false,
        });
        const stamp = s.stamp('not valid', { x: 700, y: 450, color: 'red', size: 32 });
        const ok = note(s, `Recolor $z$: a valid ${CG_GREEDY.used}-coloring, so ${CG_GREEDY.used} registers suffice.`, 480, 450, { width: 440, color: C.green });
        return { g, conflict, card, stamp, ok };
      },
      steps: [
        {
          say: 'A compiler keeps variables in processor registers. Two variables that are live at the same time cannot share a register, so join them with an edge.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 70 });
            await show(o.conflict);
          },
        },
        {
          say: 'Treat each register as a color. A coloring is valid when the two endpoints of every edge get different colors, and a valid coloring with $k${k} colors is a $k${k} coloring.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Here is an attempt with three registers. But $x${x} and $z${z} are joined and both got register one, so this coloring is not valid.',
          do: async (s, o) => {
            await s.all(...paint(o.g, CG_BAD, CG_DIR));
            await o.g.highlightEdges(CG_BAD_E, 'red');
            await o.stamp.slam();
          },
        },
        {
          say: 'Move $z${z} to register three and every edge has two different colors. That is a valid three coloring.',
          do: async (s, o) => {
            await s.all(o.stamp.fadeOut(), o.g.clearNotes('z'), o.g.highlightEdges(CG_BAD_E, 'ink'));
            await s.all(o.g.highlightNodes(['z'], PAL[CG_GOOD.z]), o.g.note('z', String(CG_GOOD.z), { color: PAL[CG_GOOD.z], dir: CG_DIR.z }));
            await show(o.ok);
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'chromatic',
      title: 'How few colors?',
      scene(s) {
        const g = cgGraph(s);
        paint(g, CG_GOOD, CG_DIR);
        const chiDef = note(s, '**Chromatic number** $\\chi(G)$: the fewest colors in a valid coloring.', 480, 85, { width: 440, color: C.ink });
        const omDef = note(s, '**Clique number** $\\omega(G)$: the size of the largest set of pairwise adjacent vertices.', 480, 205, { width: 440, color: C.ink });
        const bound = tl(s, `${CG_OMEGA} = \\omega(G) \\le \\chi(G) \\le ${CG_GREEDY.used}`, 480, 325, { color: C.blue });
        const chi = tl(s, `\\chi(G) = ${CG_CHI}`, 480, 405, { size: 38, color: C.green });
        const c5 = s.graph({ x: 700, y: 260, nodes: C5_POS, edges: C5_E, visible: false });
        const c5Tex = tc(s, '\\omega(C_5) = 2, \\quad \\chi(C_5) = 3', 700, 470, { color: C.red });
        return { g, chiDef, omDef, bound, chi, c5, c5Tex };
      },
      steps: [
        {
          say: 'Could two registers do? The chromatic number of a graph is the fewest colors in any valid coloring, written $\\chi(G)${chi of G}.',
          do: (s, o) => show(o.chiDef),
        },
        {
          say: 'Look at $i${i}, $j${j} and $k${k}: all three are adjacent to each other, so they need three different colors. A set of mutually adjacent vertices is a clique, and the size of the largest one is the clique number.',
          do: async (s, o) => {
            await o.g.highlightEdges(allPairs(CG_TRI), 'yellow');
            await show(o.omDef);
          },
        },
        {
          say: 'Every clique needs all different colors, so the chromatic number is at least the clique number. Here both bounds are three, so the chromatic number is exactly three.',
          do: async (s, o) => {
            await o.bound.write();
            await o.chi.write();
          },
        },
        {
          say: 'But the bound can be loose. A five-cycle has no triangle, so its clique number is two, yet two colors would have to alternate around an odd cycle, which fails. It needs three.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.chiDef.fadeOut(), o.omDef.fadeOut(), o.bound.fadeOut(), o.chi.fadeOut());
            await o.c5.build({ gap: 70, edgeGap: 70 });
            await s.all(...paint(o.c5, C5_F, C5_POS));
            await o.c5Tex.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'greedy',
      title: 'Greedy coloring',
      scene(s) {
        const g = cgGraph(s, false);
        const rule = note(s, 'Take the vertices in order. Give each the smallest color that none of its colored neighbors has.', 500, 120, { width: 420, color: C.ink });
        const why = note(s, `At most $\\Delta(G)$ neighbors are already colored, so one of the first $\\Delta(G) + 1$ colors is free.`, 500, 270, { width: 420 });
        const bound = tc(s, '\\omega(G) \\le \\chi(G) \\le \\Delta(G) + 1', 685, 385, { size: 32, color: C.blue });
        const here = tc(s, `${CG_OMEGA} \\le \\chi(G) \\le ${CG_DELTA} + 1 = ${CG_DELTA + 1}`, 685, 455, { size: 32 });
        const p4 = s.graph({ x: 480, y: 300, nodes: P4_POS, edges: P4_E, visible: false });
        const order = tc(s, `\\text{order: } ${P4_ORDER.join(', ')}`, 480, 170);
        const verdict = tc(s, `\\text{greedy: } ${P4_G.used} \\text{ colors}, \\quad \\chi = 2`, 480, 440, { color: C.red });
        return { g, rule, why, bound, here, p4, order, verdict };
      },
      steps: [
        {
          say: 'Finding the chromatic number is hard in general, so compilers use a fast rule. Greedy coloring takes the vertices in some order and gives each the smallest color that none of its colored neighbors has.',
          do: async (s, o) => {
            await s.all(show(o.g), show(o.rule));
            for (const { v, c } of CG_GREEDY.log) {
              await s.all(o.g.highlightNodes([v], PAL[c]), o.g.note(v, String(c), { color: PAL[c], dir: CG_DIR[v] }));
              await s.wait(250);
            }
          },
        },
        {
          say: 'When a vertex gets its turn, at most $\\Delta(G)${the maximum degree} of its neighbors are colored, so a free color is always among the first $\\Delta(G) + 1${maximum degree plus one}. So the chromatic number lies between the clique number and the maximum degree plus one.',
          do: async (s, o) => {
            await show(o.why);
            await o.bound.write();
            await o.here.write();
          },
        },
        {
          say: 'The order matters. On a four-vertex path, coloring both ends first gives them color one, then the middle two need colors two and three, even though two colors suffice.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.rule.fadeOut(), o.why.fadeOut(), o.bound.fadeOut(), o.here.fadeOut());
            await s.all(o.p4.build({ gap: 60, edgeGap: 60 }), o.order.write());
            for (const { v, c } of P4_G.log) {
              await s.all(o.p4.highlightNodes([v], PAL[c]), o.p4.note(v, String(c), { color: PAL[c], dir: [0, -1] }));
              await s.wait(250);
            }
            await o.verdict.write();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-greedy',
      kind: 'workout',
      title: 'Run greedy coloring',
      say: 'Grab paper. Keep a list of the slots each job has, and go in the given order.',
      ...greedyItem(WO_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const n = rand.pick([6, 7]);
          const V = LETTERS.slice(0, n);
          const E = allPairs(V).filter(() => rand.int(0, 99) < 40);
          if (E.length < n || E.length > 2 * n || V.some((v) => deg(V, E, v) === 0)) continue;
          return greedyItem({ n, E, order: rand.shuffle(V) });
        }
        return greedyItem(WO_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-planar',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put both halves into your own words.',
      prompt: 'Explain why $K_5$ cannot be drawn without crossings. Then explain why the chromatic number of any graph lies between its clique number and its maximum degree plus one.',
      points: [
        'In a planar drawing every border has length at least $3$ and the lengths add to $2e$, so $3r \\le 2e$; with Euler’s formula $v - e + r = 2$ this gives $e \\le 3v - 6$.',
        '$K_5$ has $10$ edges but $3 \\cdot 5 - 6 = 9$, so it breaks the bound and is not planar.',
        'The vertices of a clique are pairwise adjacent, so they need different colors: $\\chi(G) \\ge \\omega(G)$.',
        'Greedy coloring finds a free color among the first $\\Delta(G) + 1$ at every step, since at most $\\Delta(G)$ neighbors are colored: $\\chi(G) \\le \\Delta(G) + 1$.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Planar: some drawing has no crossings. Its regions include the outer one.', 85),
          recapItem(s, '• Euler: $v - e + r = 2$, so $e \\le 3v - 6$, or $e \\le 2v - 4$ without triangles.', 190),
          recapItem(s, '• $K_5$ and $K_{3,3}$ break those bounds: not planar.', 295),
          recapItem(s, '• Valid coloring: adjacent vertices differ, and $\\omega(G) \\le \\chi(G) \\le \\Delta(G) + 1$.', 400),
          recapItem(s, 'Beyond: every planar graph can be colored with four colors.', 505, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A graph is planar when some drawing of it has no crossings, and a planar drawing cuts the plane into regions, including the outer one.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Euler’s formula ties vertices, edges and regions together, and it caps the edges of a planar graph at three v minus six, or two v minus four without triangles.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The complete graph on five vertices and the complete bipartite graph on three and three break those caps, so neither is planar.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A valid coloring gives adjacent vertices different colors. The chromatic number is at least the clique number, and greedy coloring shows it is at most the maximum degree plus one.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And the two halves meet in a famous result: every planar graph can be colored with just four colors. That is the four color theorem.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
