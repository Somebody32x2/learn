/**
 * Lecture 40 · Graph isomorphism (ldm/PLAN.md). CSE 2400 schedule: Nov 19.
 *
 * Beat design:
 *   relabel             two networks with different vertex names; H's vertices slide into G's shape: a renaming
 *   definition          isomorphism as a bijection with {u, v} ∈ E_G ⇔ {f(u), f(v)} ∈ E_H, checked edge by edge
 *   checking            another bijection sends an edge to a non-edge: not an isomorphism; only 2 of 120 work
 *   try-check           is a given map an isomorphism? find the edge that fails
 *   degree-preserved    f maps the neighbors of v one-to-one onto the neighbors of f(v): degrees are preserved
 *   invariants          what every isomorphism preserves (counts, degrees) and what it ignores (names, drawing)
 *   ruling-out          different edge counts; equal counts but a degree-3 vertex on one side only
 *   try-invariant       which property shows two graphs are not isomorphic
 *   degree-sequence     degrees sorted into a non-increasing list; isomorphic graphs share it
 *   same-sequence       C_6 and two triangles: same degree sequence, yet one has a triangle (not sufficient)
 *   finding             find an isomorphism: unique degrees first, then neighbors, then slide H into G's shape
 *   wo-find             a generated pair with exactly one isomorphism: find the image of one vertex
 *   explain-iso         how to show isomorphic, how to show not, and why equal degree sequences are not enough
 *   recap               the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { rng } from '../../lectern/src/core/hash.js';

// ---------------------------------------------------------------- data (pure)

const byLabel = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
const sortV = (xs) => [...xs].map(String).sort(byLabel);
const ekey = (u, v) => sortV([u, v]).join('|');
/** A simple graph { V, E } with string vertex ids. */
const mk = (V, E) => ({ V: V.map(String), E: E.map(([u, v]) => [String(u), String(v)]) });
const nbrs = (G, v) => sortV(G.E.filter(([a, b]) => a === v || b === v).map(([a, b]) => (a === v ? b : a)));
const deg = (G, v) => nbrs(G, v).length;
const hasEdge = (G, u, v) => G.E.some(([a, b]) => ekey(a, b) === ekey(u, v));
const degSeq = (G) => G.V.map((v) => deg(G, v)).sort((a, b) => b - a);
const sameList = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const allPairs = (V) => V.flatMap((u, i) => V.slice(i + 1).map((v) => [u, v]));
/** Every permutation of xs. */
function perms(xs) {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
const factorial = (n) => (n <= 1 ? 1 : n * factorial(n - 1));
/** Edges of G whose image under the map f (object) is not an edge of H. */
const failing = (G, H, f) => G.E.filter(([u, v]) => !hasEdge(H, f[u], f[v]));
const isBijection = (G, H, f) => G.V.every((v) => f[v] !== undefined) && new Set(G.V.map((v) => f[v])).size === H.V.length && G.V.length === H.V.length;
/** f is an isomorphism G → H: a bijection with edges ⇔ edges. */
const isIso = (G, H, f) => isBijection(G, H, f) && G.E.length === H.E.length && failing(G, H, f).length === 0;
/** All isomorphisms G → H (brute force over bijections). */
const isos = (G, H) => (G.V.length !== H.V.length ? [] : perms(H.V).map((p) => Object.fromEntries(G.V.map((v, i) => [v, p[i]]))).filter((f) => isIso(G, H, f)));
const image = (G, f) => mk(G.V.map((v) => f[v]), G.E.map(([u, v]) => [f[u], f[v]]));
const connected = (G) => {
  const seen = new Set([G.V[0]]);
  const stack = [G.V[0]];
  while (stack.length) for (const w of nbrs(G, stack.pop())) if (!seen.has(w)) seen.add(w), stack.push(w);
  return seen.size === G.V.length;
};
const triangles = (G) => G.V.flatMap((a, i) => G.V.slice(i + 1).flatMap((b, j) => G.V.slice(i + j + 2).filter((c) => hasEdge(G, a, b) && hasEdge(G, b, c) && hasEdge(G, a, c)).map((c) => [a, b, c])));
const texEdge = ([u, v]) => `\\{${u}, ${v}\\}`;
const texMap = (f, V) => V.map((v) => `${v} \\mapsto ${f[v]}`).join(', \\ ');
const texSeq = (xs) => `(${xs.join(', ')})`;
const ring = (ids, r, start = -90) => Object.fromEntries(ids.map((id, k) => {
  const a = ((start + (360 * k) / ids.length) * Math.PI) / 180;
  return [id, [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]];
}));

// the house G and a scrambled H: relabel, definition, checking, degree-preserved
const HOUSE_POS = { e: [0, -130], a: [-90, -40], b: [90, -40], d: [-90, 110], c: [90, 110] };
const G1 = mk(['a', 'b', 'c', 'd', 'e'], [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a'], ['a', 'e'], ['b', 'e']]);
const F1 = { a: '4', b: '2', c: '5', d: '1', e: '3' };
const H1 = mk(['1', '2', '3', '4', '5'], image(G1, F1).E);
const H1_POS = (r) => ring(H1.V, r);
const F1_OK = isIso(G1, H1, F1);
/** H's vertices at the house positions under f, in H's own coordinates. */
const H1_AS_HOUSE = Object.fromEntries(G1.V.map((v) => [F1[v], HOUSE_POS[v]]));
const G1_ISOS = isos(G1, H1);
const N_BIJ = factorial(G1.V.length);
// a bijection that fails: swap the images of c and e
const F_BAD = { ...F1, c: F1.e, e: F1.c };
const BAD_FAIL = failing(G1, H1, F_BAD);
const BAD_FIRST = G1.E.findIndex(([u, v]) => !hasEdge(H1, F_BAD[u], F_BAD[v]));
// degree-preserved
const DP_V = 'a';
const DP_N = nbrs(G1, DP_V);
const DP_FN = DP_N.map((w) => F1[w]);
const DP_OK = sameList(sortV(DP_FN), nbrs(H1, F1[DP_V]));

// try-check: a 5-cycle with a chord, mapped by a map that fails on exactly one edge
const TC_G = mk(['p', 'q', 'r', 's', 't'], [['p', 'q'], ['q', 'r'], ['r', 's'], ['s', 't'], ['t', 'p'], ['q', 's']]);
const TC_F = { p: '3', q: '1', r: '5', s: '2', t: '4' };
const TC_H = mk(['1', '2', '3', '4', '5'], image(TC_G, TC_F).E);
const TC_M = (() => {
  // the first transposition of TC_F's images that breaks exactly one edge
  for (const [x, y] of allPairs(TC_G.V)) {
    const m = { ...TC_F, [x]: TC_F[y], [y]: TC_F[x] };
    if (failing(TC_G, TC_H, m).length === 1) return m;
  }
  return TC_F;
})();
const TC_FAIL = failing(TC_G, TC_H, TC_M);
const TC_DECOY = TC_G.E.find(([u, v]) => hasEdge(TC_H, TC_M[u], TC_M[v]));
const TC_ANSWER = isIso(TC_G, TC_H, TC_M) ? 'a' : !isBijection(TC_G, TC_H, TC_M) ? 'd' : 'b';
const TC_G_POS = { p: [-260, -150], q: [-80, -150], r: [-80, 130], s: [-260, 130], t: [-360, -10] };
const TC_H_POS = Object.fromEntries(Object.entries(ring(TC_H.V, 150, -90)).map(([id, [x, y]]) => [id, [x + 220, y]]));

// ruling-out
const C5 = mk(['1', '2', '3', '4', '5'], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]]);
const C5_CHORD = mk(C5.V, [...C5.E, ['1', '3']]);
const TAIL = mk(['1', '2', '3', '4', '5'], [[1, 2], [2, 3], [3, 1], [3, 4], [4, 5]]);
const R_POS = ring(C5.V, 115);
const TAIL_POS = { 1: [-110, -100], 2: [-110, 60], 3: [10, -20], 4: [130, -90], 5: [140, 80] };
const TAIL_HUB = TAIL.V.find((v) => deg(TAIL, v) === 3);
const C5_HAS3 = C5.V.some((v) => deg(C5, v) === 3);

// try-invariant
const TI_X = mk(['1', '2', '3', '4', '5', '6'], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [1, 4]]);
const TI_Y = mk(['1', '2', '3', '4', '5', '6'], [[1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [4, 5], [5, 6]]);
const TI_K = Math.max(...TI_Y.V.map((v) => deg(TI_Y, v)).filter((d) => !TI_X.V.some((w) => deg(TI_X, w) === d)));
const TI_ISO = isos(TI_X, TI_Y).length > 0;
const TI_SAME_E = TI_X.E.length === TI_Y.E.length;
const TI_X_POS = Object.fromEntries(Object.entries(ring(TI_X.V, 150)).map(([id, [x, y]]) => [id, [x - 230, y]]));
const TI_Y_POS = { 1: [230, -10], 2: [110, -150], 3: [350, -150], 4: [100, 140], 5: [300, 140], 6: [380, 20] };

// degree-sequence and finding: one network G, and a scrambled copy H
const DS_POS = { p: [-40, -20], q: [-170, -120], r: [-170, 100], s: [100, -130], t: [120, 60], u: [150, 185] };
const DS = mk(Object.keys(DS_POS), [['p', 'q'], ['p', 'r'], ['p', 's'], ['p', 't'], ['q', 'r'], ['s', 't'], ['t', 'u']]);
const DS_DEGS = DS.V.map((v) => deg(DS, v));
const DS_SEQ = degSeq(DS);
const DS_ORDER = DS.V.map((v, i) => i).sort((i, j) => DS_DEGS[j] - DS_DEGS[i] || i - j); // vertex indices, sorted by degree (stable)
const FD_F = { p: '3', q: '6', r: '1', s: '5', t: '2', u: '4' };
const FD_H = mk(['1', '2', '3', '4', '5', '6'], image(DS, FD_F).E);
const FD_H_POS = ring(FD_H.V, 125);
const FD_ISOS = isos(DS, FD_H);
const FD_OK = isIso(DS, FD_H, FD_F);
const FD_SEQ_SAME = sameList(DS_SEQ, degSeq(FD_H));
const UNIQUE = DS.V.filter((v) => DS_DEGS.filter((d) => d === deg(DS, v)).length === 1);
const SHARED = DS.V.filter((v) => !UNIQUE.includes(v));
/** Shared-degree vertices whose image is the same in every isomorphism (forced by neighbors). */
const FORCED = SHARED.filter((v) => new Set(FD_ISOS.map((f) => f[v])).size === 1);
const FREE = SHARED.filter((v) => !FORCED.includes(v));
const FD_AS_G = Object.fromEntries(DS.V.map((v) => [FD_F[v], DS_POS[v]]));
const DS_NOTE_DIR = { p: [0.3, 1], q: [-1, -0.5], r: [-1, 0.5], s: [0, -1], t: [1, -0.3], u: [1, 0] };

// same-sequence: C_6 against two triangles
const SS_C6 = mk(['1', '2', '3', '4', '5', '6'], [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]]);
const SS_TT = mk(['1', '2', '3', '4', '5', '6'], [[1, 2], [2, 3], [3, 1], [4, 5], [5, 6], [6, 4]]);
const SS_SAME = sameList(degSeq(SS_C6), degSeq(SS_TT));
const SS_TRI_C6 = triangles(SS_C6).length;
const SS_TRI_TT = triangles(SS_TT);
const SS_C6_POS = ring(SS_C6.V, 125);
const SS_TT_POS = { 1: [-120, -50], 2: [-180, 70], 3: [-60, 70], 4: [120, -50], 5: [60, 70], 6: [180, 70] };
const SS_CONN = [connected(SS_C6), connected(SS_TT)];

// wo-find: a random graph with exactly one isomorphism to a relabelled copy
const LETTERS = ['u', 'v', 'w', 'x', 'y', 'z'];
const NUMS = ['1', '2', '3', '4', '5', '6'];
const adjLines = (G) => G.V.map((v) => `- $${v}$: $${nbrs(G, v).join(', ')}$`).join('\n');
function findDraw(rand) {
  for (let tries = 0; tries < 400; tries++) {
    const E = allPairs(LETTERS).filter(() => rand.int(0, 99) < 42);
    const G = mk(LETTERS, E);
    if (E.length < 6 || E.length > 8 || !connected(G)) continue;
    if (isos(G, G).length !== 1) continue;
    const img = rand.shuffle(NUMS);
    const f = Object.fromEntries(LETTERS.map((v, i) => [v, img[i]]));
    const H = mk(NUMS, rand.shuffle(image(G, f).E));
    const sharedDeg = LETTERS.filter((v) => LETTERS.filter((w) => deg(G, w) === deg(G, v)).length > 1);
    if (!sharedDeg.length) continue;
    return { G, H, f, x: rand.pick(sharedDeg) };
  }
  return null;
}
function findItem({ G, H, f, x }) {
  const all = isos(G, H);
  const degLine = (K) => K.V.map((v) => `$\\deg(${v}) = ${deg(K, v)}$`).join(', ');
  return {
    prompt: `The graphs $G$ and $H$ are given by adjacency lists. They are isomorphic, and there is **exactly one** isomorphism $f: V_G \\to V_H$.\n\n$G$:\n${adjLines(G)}\n\n$H$:\n${adjLines(H)}\n\nWhat is $f(${x})$?`,
    answer: { type: 'number', value: all[0][x] },
    hints: [
      'An isomorphism sends every vertex to a vertex of the same degree. List the degrees on both sides.',
      `A vertex with a degree no other vertex has is forced. For $${x}$, look at which of its neighbors are already matched: their images must be neighbors of $f(${x})$.`,
    ],
    solution: [
      `Degrees in $G$: ${degLine(G)}. Degrees in $H$: ${degLine(H)}. Both degree sequences are $${texSeq(degSeq(G))}$.`,
      `Match vertices of equal degree, using neighbors to break ties. The only map that works is $f$: $${texMap(all[0], G.V)}$, so $f(${x}) = ${all[0][x]}$.`,
      `Check: the edges of $G$ go to ${G.E.map(([u, v]) => `$${texEdge([all[0][u], all[0][v]])}$`).join(', ')}, which are exactly the ${H.E.length} edges of $H$.`,
    ],
  };
}
const FIND_FIXED = findDraw(rng('ldm-isomorphism-wo-find'));

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const blank = (G) => Object.fromEntries(G.V.map((v) => [v, '']));

/** Rows "{u, v} ↦ {f(u), f(v)}" with a check or a cross, one per edge of G1. */
function edgeRows(s, f, x, y0, dy) {
  return G1.E.map(([u, v], i) => {
    const ok = hasEdge(H1, f[u], f[v]);
    const y = y0 + i * dy;
    return {
      ok,
      row: tc(s, `${texEdge([u, v])} \\mapsto ${texEdge([f[u], f[v]])}`, x, y, { size: 30 }),
      mark: tc(s, ok ? '\\checkmark' : '\\times', x + 150, y, { size: 32, color: ok ? C.green : C.red }),
    };
  });
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'isomorphism',
  title: 'Graph isomorphism',
  goals: [
    'Decide whether a given correspondence between vertex sets is an isomorphism',
    'Name properties every isomorphism preserves: vertex and edge counts, degrees, the degree sequence',
    'Show two graphs are not isomorphic with a property one has and the other lacks',
    'Find an isomorphism by matching degrees and neighbors',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'relabel',
      title: 'Same shape, different names',
      scene(s) {
        const G = s.graph({ x: 240, y: 270, nodes: HOUSE_POS, edges: G1.E, visible: false });
        const H = s.graph({ x: 720, y: 270, nodes: H1_POS(120), edges: H1.E, visible: false });
        const nameG = tc(s, 'G', 80, 90, { size: 40, color: C.blue });
        const nameH = tc(s, 'H', 560, 90, { size: 40, color: C.red });
        const map = tc(s, `f: \\ ${texMap(F1, G1.V)}`, 480, 470, { size: 32 });
        const iso = tc(s, 'G \\cong H', 480, 535, { size: 40, color: C.green });
        return { G, H, nameG, nameH, map, iso };
      },
      steps: [
        {
          say: 'Two small networks. In $G${G} the machines are named with letters, in $H${H} with numbers, and the drawings look nothing alike.',
          do: async (s, o) => {
            await s.all(o.G.build({ gap: 70, edgeGap: 70 }), show(o.nameG));
            await s.all(o.H.build({ gap: 70, edgeGap: 70 }), show(o.nameH));
          },
        },
        {
          say: 'Slide the vertices of $H${H} around without touching any edge, and $H${H} turns into the same house shape as $G${G}.',
          do: (s, o) => o.H.moveNodes(H1_AS_HOUSE, { duration: 1800 }),
        },
        {
          say: 'Now read off which number sits where each letter sits. That is a correspondence $f${f} from the vertices of $G${G} to the vertices of $H${H}.',
          do: async (s, o) => {
            await s.all(o.G.highlightNodes(G1.V, 'blue'), o.H.highlightNodes(H1.V, 'red'));
            await o.map.write({ duration: 1400 });
          },
        },
        {
          say: 'Renaming the vertices of $G${G} by $f${f} gives exactly $H${H}. The two graphs have the same structure: they are isomorphic.',
          do: async (s, o) => {
            await s.all(o.G.highlightEdges(G1.E, 'green'), o.H.highlightEdges(H1.E, 'green'));
            await o.iso.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'definition',
      title: 'Isomorphism, precisely',
      scene(s) {
        const card = s.defCard({
          y: 145,
          width: 880,
          body: '$G$ and $H$ are **isomorphic**, $G \\cong H$, if there is a bijection $f: V_G \\to V_H$ with $\\{u, v\\} \\in E_G \\iff \\{f(u), f(v)\\} \\in E_H$. Such an $f$ is an **isomorphism**.',
          visible: false,
        });
        const G = s.graph({ x: 150, y: 420, nodes: HOUSE_POS, edges: G1.E, visible: false });
        const H = s.graph({ x: 800, y: 420, nodes: H1_POS(100), edges: H1.E, visible: false });
        const rows = edgeRows(s, F1, 420, 100, 60);
        const count = tc(s, `|E_G| = |E_H| = ${G1.E.length}`, 440, 480, { size: 30, color: C.green });
        return { card, G, H, rows, count };
      },
      steps: [
        {
          say: 'In symbols: $G${G} and $H${H} are isomorphic when some bijection $f${f} from the vertices of $G${G} to the vertices of $H${H} keeps adjacency exactly. Two vertices are adjacent in $G${G} if and only if their images are adjacent in $H${H}.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(show(o.G), show(o.H));
          },
        },
        {
          say: 'Check the map $f${f} from before, edge by edge. Each edge of $G${G} goes to a pair of numbers, and every one of those pairs is an edge of $H${H}.',
          do: async (s, o) => {
            await o.card.fadeOut();
            await s.stagger(
              o.rows.map((r, i) => () => {
                const [u, v] = G1.E[i];
                return s.all(show(r.row), show(r.mark), o.G.highlightEdges([[u, v]], 'blue'), o.H.highlightEdges([[F1[u], F1[v]]], 'blue'));
              }),
              350,
            );
          },
        },
        {
          say: 'Both graphs have six edges, and the six images are different edges, so they use up all of $H${H}. Non-edges therefore go to non-edges, and the if and only if holds.',
          do: (s, o) => o.count.write(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'checking',
      title: 'A bijection that fails',
      scene(s) {
        const map = tc(s, `g: \\ ${texMap(F_BAD, G1.V)}`, 480, 80, { size: 32 });
        const G = s.graph({ x: 150, y: 330, nodes: HOUSE_POS, edges: G1.E });
        const H = s.graph({ x: 800, y: 330, nodes: H1_POS(100), edges: H1.E });
        const rows = edgeRows(s, F_BAD, 430, 170, 52);
        const stamp = s.stamp('not an isomorphism', { x: 480, y: 515, color: 'red', size: 30 });
        const count = s.text(`Of all $${G1.V.length}! = ${N_BIJ}$ bijections, only $${G1_ISOS.length}$ are isomorphisms.`, { x: 480, y: 515, size: 30, width: 440, color: C.ink, visible: false });
        return { map, G, H, rows, stamp, count };
      },
      steps: [
        {
          say: 'Not every bijection works. Try a different one, $g${g}, which swaps the images of $c${c} and $e${e}.',
          do: (s, o) => o.map.write({ duration: 1200 }),
        },
        {
          say: 'Check the edges again. The first two land on edges of $H${H}, but $\\{c, d\\}${c d} goes to $\\{3, 1\\}${three one}, and $H${H} has no such edge.',
          do: async (s, o) => {
            const upto = o.rows.slice(0, BAD_FIRST + 1);
            await s.stagger(upto.map((r, i) => () => {
              const [u, v] = G1.E[i];
              return s.all(show(r.row), show(r.mark), o.G.highlightEdges([[u, v]], r.ok ? 'blue' : 'red'), r.ok ? o.H.highlightEdges([[F_BAD[u], F_BAD[v]]], 'blue') : null);
            }), 350);
            await s.ring(o.rows[BAD_FIRST].row, { color: 'red' });
          },
        },
        {
          say: 'One failing edge is enough: $g${g} is not an isomorphism.',
          do: async (s, o) => {
            await s.all(...o.rows.slice(BAD_FIRST + 1).flatMap((r) => [show(r.row), show(r.mark)]));
            await o.stamp.slam();
          },
        },
        {
          say: 'But that says nothing about the graphs, since $f${f} worked. To prove two graphs are not isomorphic by trying maps, you would have to rule out every bijection, and there are a hundred and twenty even here.',
          do: async (s, o) => {
            await o.stamp.fadeOut();
            await show(o.count);
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-check',
      kind: 'try',
      title: 'Is it an isomorphism?',
      say: 'Your turn. Push every edge of the left graph through the map.',
      prompt: `The figure shows $G$ (letters, left) and $H$ (numbers, right). Is the map $$m: \\ ${texMap(TC_M, TC_G.V)}$$ an isomorphism from $G$ to $H$?`,
      figure(s) {
        s.graph({ x: 480, y: 310, nodes: TC_G_POS, edges: TC_G.E, nodeR: 44, size: 52 });
        s.graph({ x: 480, y: 310, nodes: TC_H_POS, edges: TC_H.E, nodeR: 44, size: 52 });
      },
      answer: { type: 'choice', value: TC_ANSWER },
      choices: [
        { id: 'a', label: 'Yes: every edge of $G$ goes to an edge of $H$' },
        { id: 'b', label: `No: $${texEdge(TC_FAIL[0])}$ goes to a non-edge` },
        { id: 'c', label: `No: $${texEdge(TC_DECOY)}$ goes to a non-edge` },
        { id: 'd', label: 'No: $m$ is not a bijection' },
      ].map((c) => ({
        ...c,
        why: {
          a: `Check $${texEdge(TC_FAIL[0])}$: it goes to $${texEdge([TC_M[TC_FAIL[0][0]], TC_M[TC_FAIL[0][1]]])}$, which is not an edge of $H$.`,
          b: `Right: $${texEdge(TC_FAIL[0])} \\mapsto ${texEdge([TC_M[TC_FAIL[0][0]], TC_M[TC_FAIL[0][1]]])}$, and $H$ has no such edge. One failing edge is enough.`,
          c: `$${texEdge(TC_DECOY)} \\mapsto ${texEdge([TC_M[TC_DECOY[0]], TC_M[TC_DECOY[1]]])}$, and that is an edge of $H$. Look for another edge.`,
          d: 'Each number $1$ to $5$ is the image of exactly one letter, so $m$ is a bijection. The trouble is elsewhere.',
        }[c.id],
      })),
      hint: 'Write $\\{u, v\\} \\mapsto \\{m(u), m(v)\\}$ for each edge of $G$, then look for each image in $H$.',
      solution: [
        `The edges of $G$ map to ${TC_G.E.map(([u, v]) => `$${texEdge([TC_M[u], TC_M[v]])}$`).join(', ')}.`,
        `The edges of $H$ are ${TC_H.E.map((e) => `$${texEdge(e)}$`).join(', ')}. The image of $${texEdge(TC_FAIL[0])}$, $${texEdge([TC_M[TC_FAIL[0][0]], TC_M[TC_FAIL[0][1]]])}$, is missing, so $m$ is not an isomorphism.`,
        `The graphs themselves are isomorphic: for example $${texMap(TC_F, TC_G.V)}$ works. A failed map only rules out that map.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'degree-preserved',
      title: 'Isomorphisms keep degrees',
      scene(s) {
        const G = s.graph({ x: 220, y: 190, nodes: HOUSE_POS, edges: G1.E });
        const H = s.graph({ x: 740, y: 190, nodes: H1_POS(110), edges: H1.E });
        const nb = tc(s, `f(N(${DP_V})) = f(\\{${DP_N.join(', ')}\\}) = \\{${DP_FN.join(', ')}\\} = N(${F1[DP_V]})`, 480, 357, { size: 32 });
        const card = s.defCard({
          kind: 'theorem',
          y: 478,
          width: 860,
          body: 'If $f$ is an isomorphism from $G$ to $H$, then $\\deg(f(v)) = \\deg(v)$ for every vertex $v$ of $G$.',
          visible: false,
        });
        return { G, H, nb, card };
      },
      steps: [
        {
          say: 'Take vertex $a${a} of $G${G}. Its neighbors are $b${b}, $d${d} and $e${e}, so its degree is three.',
          do: async (s, o) => {
            await o.G.highlightNodes(DP_V, 'blue');
            await s.all(o.G.highlightNodes(DP_N, 'yellow'), o.G.highlightEdges(DP_N.map((w) => [DP_V, w]), 'yellow'));
          },
        },
        {
          say: 'The isomorphism $f${f} sends $a${a} to four, and its neighbors to two, one and three. Because edges go to edges, those are neighbors of four.',
          do: async (s, o) => {
            await o.H.highlightNodes(F1[DP_V], 'blue');
            await s.all(o.H.highlightNodes(DP_FN, 'yellow'), o.H.highlightEdges(DP_FN.map((w) => [F1[DP_V], w]), 'yellow'));
            await o.nb.write();
          },
        },
        {
          say: 'And they are all of them, since non-edges go to non-edges. $f${f} is one-to-one, so the two neighbor sets have the same size: the degree is preserved.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'invariants',
      title: 'What an isomorphism preserves',
      scene(s) {
        const headL = note(s, 'Same in isomorphic graphs', 70, 95, { color: C.green, width: 400 });
        const left = [
          'the number of vertices',
          'the number of edges',
          'the degree of $v$ and of $f(v)$',
          'how many have degree $k$',
        ].map((t, i) => note(s, `• ${t}`, 70, 145 + 56 * i, { color: C.ink, width: 440 }));
        const headR = note(s, 'Not part of the graph', 540, 95, { color: C.red, width: 380 });
        const right = ['vertex names', 'positions in the drawing', 'crossings, edge lengths'].map((t, i) => note(s, `• ${t}`, 540, 145 + 56 * i, { color: C.ink, width: 380 }));
        const card = s.defCard({
          kind: 'warning',
          y: 460,
          width: 860,
          body: 'A preserved property that one graph has and the other lacks proves $G \\not\\cong H$. Matching properties prove nothing by themselves.',
          visible: false,
        });
        return { headL, left, headR, right, card };
      },
      steps: [
        {
          say: 'An isomorphism is a bijection on vertices, so isomorphic graphs have the same number of vertices. Edges go one-to-one onto edges, so they have the same number of edges too.',
          do: async (s, o) => {
            await show(o.headL);
            await s.stagger(o.left.slice(0, 2).map((m) => () => m.fadeIn({ shift: [-16, 0] })), 400);
          },
        },
        {
          say: 'Degrees carry over vertex by vertex, so for each $k${k} both graphs have the same number of vertices of degree $k${k}.',
          do: (s, o) => s.stagger(o.left.slice(2).map((m) => () => m.fadeIn({ shift: [-16, 0] })), 400),
        },
        {
          say: 'Names, positions, crossings and lengths belong to a drawing, not to the graph, so they tell you nothing.',
          do: async (s, o) => {
            await show(o.headR);
            await s.stagger(o.right.map((m) => () => m.fadeIn({ shift: [-16, 0] })), 300);
          },
        },
        {
          say: 'Here is how to use the list. If one graph has a preserved property and the other does not, they are not isomorphic. If every property you check agrees, you still have to find an isomorphism.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'ruling-out',
      title: 'Ruling an isomorphism out',
      scene(s) {
        const A = s.graph({ x: 250, y: 240, nodes: R_POS, labels: blank(C5), edges: C5.E, nodeR: 20, visible: false });
        const B = s.graph({ x: 710, y: 240, nodes: R_POS, labels: blank(C5_CHORD), edges: C5_CHORD.E, nodeR: 20, visible: false });
        const D = s.graph({ x: 710, y: 240, nodes: TAIL_POS, labels: blank(TAIL), edges: TAIL.E, nodeR: 20, visible: false });
        const capA = tc(s, `|V| = ${C5.V.length}, \\ |E| = ${C5.E.length}`, 250, 400, { size: 32 });
        const capB = tc(s, `|V| = ${C5_CHORD.V.length}, \\ |E| = ${C5_CHORD.E.length}`, 710, 400, { size: 32, color: C.red });
        const capD = tc(s, `|V| = ${TAIL.V.length}, \\ |E| = ${TAIL.E.length}`, 710, 400, { size: 32 });
        const why = s.text(`Only the right graph has a vertex of degree $${deg(TAIL, TAIL_HUB)}$.`, { x: 480, y: 455, size: 30, color: C.ink, visible: false });
        const stamp1 = s.stamp('not isomorphic', { x: 480, y: 500, color: 'red', size: 30 });
        const stamp2 = s.stamp('not isomorphic', { x: 480, y: 525, color: 'red', size: 30 });
        return { A, B, D, capA, capB, capD, why, stamp1, stamp2 };
      },
      steps: [
        {
          say: 'Count first. Both graphs have five vertices, but the left one has five edges and the right one six. They cannot be isomorphic.',
          do: async (s, o) => {
            await s.all(o.A.build({ gap: 60, edgeGap: 60 }), o.B.build({ gap: 60, edgeGap: 60 }));
            await s.all(o.capA.write(), o.capB.write());
            await o.stamp1.slam();
          },
        },
        {
          say: 'Now swap the right graph for one with five edges. The counts agree, so counting is no help here.',
          do: async (s, o) => {
            await s.all(o.B.fadeOut(), o.capB.fadeOut(), o.stamp1.fadeOut());
            await s.all(o.D.build({ gap: 60, edgeGap: 60 }), o.capD.write());
          },
        },
        {
          say: 'Look at degrees instead. The right graph has a vertex of degree three, and the cycle on the left has none, so again they are not isomorphic.',
          do: async (s, o) => {
            await s.all(o.D.highlightNodes(TAIL_HUB, 'yellow'), o.D.note(TAIL_HUB, String(deg(TAIL, TAIL_HUB)), { color: 'orange', dir: [0, -1] }), o.A.highlightNodes(C5.V, 'muted'));
            await show(o.why);
            await o.stamp2.slam();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-invariant',
      kind: 'try',
      title: 'Which property tells them apart?',
      say: 'Your turn. Find a property that one graph has and the other does not.',
      prompt: 'Which statement proves that the two graphs in the figure are **not** isomorphic?',
      figure(s) {
        s.graph({ x: 480, y: 310, nodes: TI_X_POS, labels: blank(TI_X), edges: TI_X.E, nodeR: 30 });
        s.graph({ x: 480, y: 310, nodes: TI_Y_POS, labels: blank(TI_Y), edges: TI_Y.E, nodeR: 30 });
      },
      answer: { type: 'choice', value: TI_ISO ? 'd' : TI_SAME_E ? 'b' : 'a' },
      choices: [
        { id: 'a', label: 'They have different numbers of edges' },
        { id: 'b', label: `The right graph has a vertex of degree $${TI_K}$ and the left one does not` },
        { id: 'c', label: 'The drawings have different shapes' },
        { id: 'd', label: 'Nothing: they are isomorphic' },
      ].map((c) => ({
        ...c,
        why: {
          a: `Count again: both have $${TI_X.V.length}$ vertices and $${TI_X.E.length}$ edges.`,
          b: `Right: degree is preserved, so an isomorphism would have to send that degree-$${TI_K}$ vertex to a degree-$${TI_K}$ vertex on the left, and there is none.`,
          c: 'The shape of a drawing is not a property of the graph: the same graph can be drawn in many ways.',
          d: `An isomorphism keeps every degree, and the right graph has a vertex of degree $${TI_K}$ that the left one lacks.`,
        }[c.id],
      })),
      hint: 'Write the degree next to every vertex on both sides.',
      solution: [
        `Both graphs have $${TI_X.V.length}$ vertices and $${TI_X.E.length}$ edges, so counting does not separate them.`,
        `Degree sequences: left $${texSeq(degSeq(TI_X))}$, right $${texSeq(degSeq(TI_Y))}$. The right graph has a vertex of degree $${TI_K}$; the left one has none, so they are not isomorphic.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'degree-sequence',
      title: 'The degree sequence',
      scene(s) {
        const g = s.graph({ x: 275, y: 290, nodes: DS_POS, edges: DS.E });
        const label = note(s, 'degrees of $p, q, r, s, t, u$:', 560, 95, { width: 360 });
        const digits = s.symbols(DS_DEGS.map(String), { x: 740, y: 155, gap: 28, size: 40, visible: false });
        const slots = s.symbols(DS_SEQ.map(String), { x: 740, y: 155, gap: 28, size: 40, visible: false });
        const seq = tc(s, texSeq(DS_SEQ), 740, 155, { size: 40, color: C.orange });
        const card = s.defCard({
          kind: 'theorem',
          x: 730,
          y: 335,
          width: 380,
          body: 'The **degree sequence** lists the degrees in non-increasing order. Isomorphic graphs have the same one.',
          visible: false,
        });
        const use = note(s, 'Different sequences: not isomorphic.', 540, 525, { width: 380, color: C.red });
        return { g, label, digits, slots, seq, card, use };
      },
      steps: [
        {
          say: 'Write each degree next to its vertex, then list them in vertex order: four, two, two, two, three, one.',
          do: async (s, o) => {
            await s.all(...DS.V.map((v) => o.g.note(v, String(deg(DS, v)), { color: 'orange', dir: DS_NOTE_DIR[v] })));
            await show(o.label);
            await s.stagger(o.digits.map((d) => () => show(d)), 150);
          },
        },
        {
          say: 'Sort the list from largest to smallest. The result is the degree sequence, four, three, two, two, two, one.',
          do: async (s, o) => {
            await s.all(...DS_ORDER.map((i, k) => o.digits[i].moveTo(o.slots[k].x, o.slots[k].y, { duration: 900 })));
            await s.all(o.digits.group.fadeOut(), show(o.seq));
          },
        },
        {
          say: 'An isomorphism keeps every degree and is a bijection, so isomorphic graphs have the same degree sequence.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'So two graphs with different degree sequences are not isomorphic. Comparing sequences is often the fastest first check.',
          do: (s, o) => show(o.use),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'same-sequence',
      title: 'Same degrees, still different',
      scene(s) {
        const L = s.graph({ x: 250, y: 230, nodes: SS_C6_POS, labels: blank(SS_C6), edges: SS_C6.E, nodeR: 18, visible: false });
        const R = s.graph({ x: 710, y: 230, nodes: SS_TT_POS, labels: blank(SS_TT), edges: SS_TT.E, nodeR: 18, visible: false });
        const seqL = tc(s, texSeq(degSeq(SS_C6)), 250, 415, { size: 32, color: C.orange });
        const seqR = tc(s, texSeq(degSeq(SS_TT)), 710, 415, { size: 32, color: C.orange });
        const tri = note(s, `Right: ${SS_TRI_TT.length} triangles. Left: ${SS_TRI_C6 || 'no'} triangles.`, 70, 480, { width: 820, color: C.ink });
        const card = s.defCard({ kind: 'warning', y: 505, width: 860, title: false, body: 'The same degree sequence is necessary for an isomorphism, but not enough.', visible: false });
        return { L, R, seqL, seqR, tri, card };
      },
      steps: [
        {
          say: 'A six-cycle and two separate triangles. Every vertex in both has degree two, so the degree sequences match.',
          do: async (s, o) => {
            await s.all(o.L.build({ gap: 60, edgeGap: 60 }), o.R.build({ gap: 60, edgeGap: 60 }));
            await s.all(o.seqL.write(), o.seqR.write());
          },
        },
        {
          say: 'Yet the right graph contains a triangle: three vertices, all adjacent to each other. An isomorphism would carry that triangle to a triangle on the left, and the cycle has none.',
          do: async (s, o) => {
            const [a, b, c] = SS_TRI_TT[0];
            await s.all(o.R.highlightNodes([a, b, c], 'yellow'), o.R.highlightEdges([[a, b], [b, c], [a, c]], 'yellow'));
            await show(o.tri);
          },
        },
        {
          say: 'So they are not isomorphic, even with equal degree sequences. Matching sequences only tell you that an isomorphism might exist.',
          do: async (s, o) => {
            await o.tri.fadeOut();
            await o.card.reveal();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'finding',
      title: 'Finding an isomorphism',
      scene(s) {
        const G = s.graph({ x: 275, y: 250, nodes: DS_POS, edges: DS.E });
        const H = s.graph({ x: 730, y: 250, nodes: FD_H_POS, edges: FD_H.E });
        const step1 = tc(s, texMap(FD_F, UNIQUE), 480, 500, { size: 32, color: C.blue });
        const step2 = tc(s, `${texMap(FD_F, UNIQUE)}, \\ ${texMap(FD_F, FORCED)}`, 480, 500, { size: 32, color: C.blue });
        const step3 = tc(s, texMap(FD_F, DS.V), 480, 500, { size: 32, color: C.green });
        const free = note(s, `$${FREE.join('$ and $')}$ may swap: ${FD_ISOS.length} isomorphisms in all.`, 480, 550, { width: 760, color: C.muted, anchor: [0.5, 0.5], align: 'center' });
        return { G, H, step1, step2, step3, free };
      },
      steps: [
        {
          say: 'Here is our graph $G${G} again, and a scrambled graph $H${H} on the numbers one to six. Write down all the degrees: both sequences are four, three, two, two, two, one.',
          do: (s, o) =>
            s.all(
              ...DS.V.map((v) => o.G.note(v, String(deg(DS, v)), { color: 'orange', dir: DS_NOTE_DIR[v] })),
              ...FD_H.V.map((v) => o.H.note(v, String(deg(FD_H, v)), { color: 'orange', dir: FD_H_POS[v] })),
            ),
        },
        {
          say: 'Degrees four, three and one each occur once, so $p${p}, $t${t} and $u${u} have only one possible image.',
          do: async (s, o) => {
            await s.all(o.G.highlightNodes(UNIQUE, 'blue'), o.H.highlightNodes(UNIQUE.map((v) => FD_F[v]), 'blue'));
            await o.step1.write();
          },
        },
        {
          say: 'Neighbors settle the rest. $s${s} is the degree two vertex next to both $p${p} and $t${t}, so it goes to five. $q${q} and $r${r} take the last two, either way round.',
          do: async (s, o) => {
            await s.all(o.G.highlightNodes(FORCED, 'teal'), o.H.highlightNodes(FORCED.map((v) => FD_F[v]), 'teal'), o.step1.fadeOut(), show(o.step2));
            await s.all(o.G.highlightNodes(FREE, 'yellow'), o.H.highlightNodes(FREE.map((v) => FD_F[v]), 'yellow'), show(o.free));
          },
        },
        {
          say: 'Finally check every edge, or simply slide the vertices of $H${H} into the positions of their partners in $G${G}. The pictures match, so $G${G} and $H${H} are isomorphic.',
          do: async (s, o) => {
            await s.all(o.step2.fadeOut(), show(o.step3), o.H.clearNotes(), o.G.clearNotes());
            await o.H.moveNodes(FD_AS_G, { duration: 1800 });
            await s.all(o.G.highlightEdges(DS.E, 'green'), o.H.highlightEdges(FD_H.E, 'green'));
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-find',
      kind: 'workout',
      title: 'Find the isomorphism',
      say: 'Grab paper. Start with degrees, then let neighbors decide.',
      ...findItem(FIND_FIXED),
      generate(rand) {
        return findItem(findDraw(rand) ?? FIND_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-iso',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain both directions in your own words.',
      prompt: 'How do you show that two graphs are isomorphic, and how do you show that they are not? Explain why two graphs with the same degree sequence might still not be isomorphic.',
      points: [
        'To show $G \\cong H$, give a bijection $f$ and check that every edge $\\{u, v\\}$ of $G$ goes to an edge $\\{f(u), f(v)\\}$ of $H$ (with equal edge counts, non-edges then go to non-edges).',
        'To show $G \\not\\cong H$, find a property every isomorphism preserves (vertex or edge count, a vertex of degree $k$, the degree sequence, a triangle) that one graph has and the other lacks.',
        'One bijection failing proves nothing about the graphs; there may be another one that works.',
        'Equal degree sequences are necessary but not sufficient: for example $C_6$ and two disjoint triangles are both 2-regular, but only one has a triangle.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $G \\cong H$: a bijection of the vertices that sends edges to edges and non-edges to non-edges.', 85),
          recapItem(s, '• Isomorphisms preserve vertex and edge counts, every degree, and the degree sequence.', 185),
          recapItem(s, '• One preserved property that differs proves $G \\not\\cong H$; matching ones prove nothing.', 285),
          recapItem(s, '• To find an isomorphism, match unique degrees first, then neighbors, then check every edge.', 385),
          recapItem(s, 'Next: moving around a graph, with walks, paths, cycles and connectivity.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Two graphs are isomorphic when a bijection between their vertices sends edges to edges and non-edges to non-edges.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Every isomorphism preserves the number of vertices and edges, each degree, and so the degree sequence.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A preserved property that differs rules an isomorphism out, but properties that match prove nothing.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To find one, match the vertices with unique degrees, let neighbors settle the rest, and check every edge.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time we move around inside a graph, with walks, paths and cycles, and ask when a graph is connected.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};

// sanity of the hand-chosen data: every claim the narration makes is checked here
if (!F1_OK || BAD_FIRST !== 2 || !BAD_FAIL.length || !DP_OK || !FD_OK || !FD_SEQ_SAME || !SS_SAME || SS_TRI_C6 || !SS_TRI_TT.length || C5_HAS3 || TI_ISO || !TI_SAME_E || !FIND_FIXED || TC_FAIL.length !== 1 || !SS_CONN[0] || SS_CONN[1]) {
  throw new Error('isomorphism: lecture data no longer matches its narration');
}
