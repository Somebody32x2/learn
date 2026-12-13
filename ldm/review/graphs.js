/**
 * Final review, section `graphs` · Graphs (exam guide: sections 9.1–9.7; assignment 12).
 * Every key comes from ldm/model/final-review.js (GR), computed with ldm/model/discrete.js (degrees, components,
 * brute-force connectivity, Hierholzer, backtracking Hamilton search, brute-force isomorphism); tests in
 * ldm/tests/final-review.test.js and ldm/tests/discrete.test.js.
 *
 * Items, in the order of section mode (the review page scrambles them with the other sections by default):
 *   q-handshake … q-property   ten quick questions: handshake theorem, degree sequences, matrix and list
 *                     representations, special graphs, isomorphism invariants, connectivity, Euler, graph properties
 *   wo-iso            G ≅ H with a bijection; G ≇ L by an invariant
 *   wo-euler          an Euler circuit, an Euler trail, and why the second graph has no circuit
 *   wo-hamilton       K_{2,3}: a Hamiltonian path but no cycle; the cube Q3: a Hamiltonian cycle
 *   wo-connectivity   two 4-cycles sharing a vertex: vertex connectivity 1, edge connectivity 2, with proofs
 *   explain-iso       how to show two graphs are or are not isomorphic
 */
import { GR } from '../model/final-review.js';
import { degree, degreeSequence, components } from '../model/discrete.js';
import { texSet, intAnswer } from './_lib.js';

const {
  HS_SEQ, HS_EDGES, SEQS, SEQ_OK, SEQ_REAL, REG, MAT_G, MAT, MAT_EDGES, MAT_DEG2, LIST_G, LIST, LIST_COMPS, CLAIMS,
  KK, KK_KAPPA, KK_LAMBDA, EQ, EQ_ODD, EQ_WALK, ISO_G, ISO_H, ISO_L, ISO_MAP, ISO_L_TRI, E1, E2, E1_WALK, E2_WALK,
  K23, K23_PATH, Q3, Q3_CYCLE, FIG8, FIG8_KAPPA, FIG8_LAMBDA,
} = GR;

const vx = (v) => v.replace(/^([a-z])(\d+)$/, '$1_{$2}');
const edgeTex = ([a, b]) => `${vx(a)}${vx(b)}`;
/** Edges as separate inline formulas, so a long list wraps on a phone: $ab$, $bc$, … */
const edgeList = (E) => E.map((e) => `$${edgeTex(e)}$`).join(', ');
const walkTex = (w) => w.map(vx).join(', ');
const degList = (G) => G.V.map((v) => `$\\deg ${vx(v)} = ${degree(G.E, v)}$`).join(', ');
const seqTex = (xs) => `(${xs.join(', ')})`;
const hex = (r, start = -90) => (i) => {
  const t = ((start + 60 * i) * Math.PI) / 180;
  return [Math.round(r * Math.cos(t)), Math.round(r * Math.sin(t))];
};

// figure layouts (offsets from the graph's centre)
const EQ_POS = { e: [0, -190], a: [-130, -60], b: [130, -60], c: [130, 170], d: [-130, 170] };
const HEX_POS = Object.fromEntries(['1', '2', '3', '4', '5', '6'].map((v, i) => [v, hex(150)(i)]));
const TRI_POS = { 1: [-110, -150], 2: [0, -40], 3: [-200, -40], 4: [-110, 60], 5: [0, 170], 6: [-200, 170] };
const KK_POS = { u: [0, -150], v: [0, 150], a: [-260, -80], b: [-260, 80], c: [260, -80], d: [260, 80] };
const G_POS = Object.fromEntries(ISO_G.V.map((v, i) => [v, hex(150)(i)]));
const H_POS = Object.fromEntries(ISO_H.V.map((v, i) => [v, hex(150)(i)]));
const E1_POS = { a: [-20, -40], b: [200, -40], c: [200, 170], d: [-20, 170], e: [-230, -170], f: [-230, 60] };
const K23_POS = { x: [-140, -130], y: [140, -130], 1: [-240, 130], 2: [0, 130], 3: [240, 130] };
const Q3_POS = {
  '000': [-200, 150], '001': [-90, 60], '010': [-200, -170], '011': [-90, -80],
  '100': [200, 150], '101': [90, 60], '110': [200, -170], '111': [90, -80],
};
const FIG8_POS = { v: [0, 0], a: [-170, -150], b: [-340, 0], c: [-170, 150], d: [170, -150], e: [340, 0], f: [170, 150] };
const graph = (s, G, pos, o = {}) => s.graph({ x: 480, y: 320, nodes: pos, edges: G.E, nodeR: 40, size: 46, ...o });

const matTex = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const listMd = (L) => Object.entries(L).map(([v, ns]) => `- $${vx(v)}$: ${ns.length ? ns.map((w) => `$${vx(w)}$`).join(', ') : '(none)'}`).join('\n');

const SEQ_WHY = {
  a: 'Even sum, but impossible: three vertices of degree $3$ among four are each adjacent to all others, so the fourth has degree $3$, not $1$.',
  b: 'The degrees add to $11$, an odd number; the handshake theorem says the sum is $2|E|$, always even.',
  c: 'Two vertices of degree $4$ among five are adjacent to every other vertex, so no vertex can have degree $1$.',
  d: 'Right: it is realized by a simple graph (see the solution).',
};
const CLAIM_TEXT = {
  a: '$K_6$ has $15$ edges',
  b: '$K_{3,3}$ has an Euler circuit',
  c: '$K_{2,4}$ has an Euler circuit',
  d: '$C_5$ has no Hamiltonian cycle',
  e: '$C_5$ has edge connectivity $2$',
};
const CLAIM_WHY = {
  a: `True: $\\binom{6}{2} = 15$.`,
  b: 'False: every vertex of $K_{3,3}$ has degree $3$, which is odd.',
  c: 'True: degrees are $4$ (the two vertices on one side) and $2$ (the four on the other), all even, and the graph is connected.',
  d: 'False: $C_5$ itself is a Hamiltonian cycle.',
  e: 'True: removing one edge leaves a path (connected); removing two disconnects it.',
};
const INV_WHY = {
  edges: 'Both have $6$ vertices and $6$ edges: this does not separate them.',
  degrees: 'Both are $2$-regular: degree sequence $(2, 2, 2, 2, 2, 2)$ for each.',
  connected: 'Right: connectedness is preserved by isomorphism; the hexagon is connected and the triangles are not.',
  triangle: 'Right: an isomorphism maps a $3$-cycle to a $3$-cycle; the right graph has one and the hexagon has none.',
  drawing: 'A drawing is not a property of the graph: the same graph has many drawings.',
};
const PROP_WHY = {
  a: 'Preserved: an isomorphism keeps degrees, so it keeps how many vertices have degree $3$.',
  b: 'Not a graph property: names of vertices are not structure. Rename $a$ and the graph is the same.',
  c: 'Not a graph property: crossings belong to a drawing; the same graph can often be redrawn without them.',
  d: 'Preserved: paths map to paths, so connected graphs map to connected graphs.',
  e: 'Preserved: a $4$-cycle maps to a $4$-cycle.',
};

const KK_CUT = KK_KAPPA.cut.map(vx).join(', ');
const E2_ODD = E2.V.filter((v) => degree(E2.E, v) % 2 === 1);
const K23_SIDES = [['x', 'y'], ['1', '2', '3']];

// ---------------------------------------------------------------- generators: new graphs for 'More like this'
// Keys from the model (degreeSequence, components); tests re-derive them independently.

/** A simple graph on n named vertices, each pair an edge with probability `density`. */
export function randomGraph(r, names, density) {
  const E = [];
  names.forEach((u, i) => names.slice(i + 1).forEach((v) => r() < density && E.push([u, v])));
  return { V: names, E };
}

const generators = [
  {
    type: 'handshake',
    topic: 'gr-basics',
    title: 'New degree sequence: count the edges',
    generate(r) {
      for (;;) {
        const n = r.int(5, 8);
        const { V, E } = randomGraph(r, Array.from({ length: n }, (_, i) => `v${i + 1}`), 0.3 + 0.4 * r());
        if (E.length < 3) continue;
        const seq = degreeSequence(V, E);
        const sum = seq.reduce((a, b) => a + b, 0);
        return {
          ...intAnswer(sum / 2),
          prompt: `A graph has degree sequence $${seqTex(seq)}$. How many edges does it have?`,
          params: { seq },
          hints: ['Handshake theorem: $\\sum_v \\deg v = 2|E|$.'],
          solution: [`$\\sum \\deg v = ${seq.join(' + ')} = ${sum}$. Each edge is counted once at each end: $|E| = ${sum / 2}$.`],
        };
      }
    },
  },
  {
    type: 'components',
    topic: 'gr-basics',
    title: 'New adjacency list: count the components',
    generate(r) {
      for (;;) {
        const names = r.shuffle(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']).slice(0, r.int(6, 8)).sort();
        const { V, E } = randomGraph(r, names, 0.22);
        const comps = components(V, E);
        if (comps.length < 2 || comps.length > 4 || E.length < 3) continue;
        const nbrs = (u) => V.filter((v) => E.some(([a, b]) => (a === u && b === v) || (a === v && b === u)));
        return {
          ...intAnswer(comps.length),
          prompt: `A graph is given by its adjacency list:\n\n${V.map((u) => `- $${u}$: ${nbrs(u).length ? nbrs(u).map((v) => `$${v}$`).join(', ') : '(none)'}`).join('\n')}\n\nHow many connected components does it have?`,
          params: { V, E },
          hints: ['Start at a vertex, follow every edge you can reach, and mark what you visit; repeat from an unmarked vertex.'],
          solution: [`The components: ${comps.map((c) => `$${texSet(c)}$`).join(', ')}: ${comps.length} in all${comps.some((c) => c.length === 1) ? ' (an isolated vertex is a component of its own)' : ''}.`],
        };
      }
    },
  },
];

export default {
  id: 'graphs',
  title: 'Graphs',
  guide: [
    '#### What the final asks\nFrom the post-exam 2 guide: sections 9.1–9.7.\n- The handshake theorem: the degrees add up to twice the number of edges.\n- Translate between edge sets, drawings, adjacency lists and adjacency matrices.\n- Decide whether two graphs are isomorphic, and prove it either way.\n- Find vertex and edge connectivity.\n- Euler circuits and trails; Hamiltonian cycles and paths in small graphs: decide, prove, exhibit.',
    '#### What a full written answer contains\n- **Isomorphic:** give the bijection $f$, then check that every edge maps to an edge (same edge count).\n- **Not isomorphic:** name one graph property, show it differs.\n- **Euler circuit:** connected and every degree even. **Trail:** exactly two odd vertices. Show one.\n- **No Euler circuit or trail:** list the odd-degree vertices.\n- **Hamiltonian:** no degree test. Yes: exhibit the cycle or path, vertex by vertex.\n- **No Hamiltonian cycle:** forced edges at degree-2 vertices, a cut vertex, or two unequal sides.',
    '#### Before the exam\n- Handshake: the degrees add to $2|E|$, so the number of odd vertices is even.\n- Isomorphic: a bijection and an edge check. Not: one property that differs.\n- Connectivity: show a cut, then argue nothing smaller disconnects.\n- Euler: count odd vertices. Hamilton: exhibit it, or a structural reason it cannot exist.',
  ],
  items: [
    {
      id: 'q-handshake',
      kind: 'try',
      type: 'handshake',
      title: 'Quick: the handshake theorem',
      prompt: `A graph has degree sequence $${seqTex(HS_SEQ)}$. How many edges does it have?`,
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: `$${HS_EDGES * 2}$`, why: 'That is the sum of the degrees. Each edge adds $2$ to it (one per endpoint), so halve it.' },
        { id: 'b', label: `$${HS_SEQ.length}$`, why: 'That is the number of vertices.' },
        { id: 'c', label: `$${HS_EDGES}$`, why: `Right: $${HS_SEQ.join(' + ')} = ${HS_EDGES * 2} = 2|E|$, so $|E| = ${HS_EDGES}$.` },
        { id: 'd', label: `$${HS_SEQ[0]}$`, why: 'That is the largest degree, not the number of edges.' },
      ],
      hint: 'Handshake theorem: $\\sum_v \\deg v = 2|E|$.',
      solution: [`$\\sum \\deg v = ${HS_SEQ.join(' + ')} = ${HS_EDGES * 2}$. Each edge has two endpoints, so it is counted twice: $|E| = ${HS_EDGES}$.`],
    },

    {
      id: 'q-sequence',
      kind: 'try',
      title: 'Quick: which degree sequence is possible?',
      prompt: 'Which sequence is the degree sequence of some **simple** graph?',
      answer: { type: 'choice', value: SEQ_OK },
      choices: Object.keys(SEQS).map((k) => ({ id: k, label: `$${seqTex(SEQS[k])}$`, why: SEQ_WHY[k] })),
      hint: 'First check the sum is even. Then: in a simple graph on $n$ vertices, a vertex of degree $n - 1$ is adjacent to everyone.',
      solution: [
        ...Object.keys(SEQS).filter((k) => k !== SEQ_OK).map((k) => `$${seqTex(SEQS[k])}$: ${SEQ_WHY[k]}`),
        `$${seqTex(SEQS[SEQ_OK])}$ is realized: vertices $a, b, c, d, e$ with edges $${SEQ_REAL.map(edgeTex).join(', ')}$.`,
      ],
    },

    {
      id: 'q-matrix',
      kind: 'try',
      title: 'Quick: reading an adjacency matrix',
      prompt: `The adjacency matrix of a graph on $${MAT_G.V.map(vx).join(', ')}$ (in that order) is\n\n$$${matTex(MAT)}$$\n\nHow many edges does the graph have, and what is $\\deg v_2$?`,
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `$${MAT_EDGES * 2}$ edges, $\\deg v_2 = ${MAT_DEG2}$`, why: 'Each edge appears twice in the matrix, at $(i, j)$ and $(j, i)$: halve the number of 1s.' },
        { id: 'b', label: `$${MAT_EDGES}$ edges, $\\deg v_2 = ${MAT_DEG2}$`, why: `Right: ${MAT_EDGES * 2} ones, so ${MAT_EDGES} edges; row 2 has ${MAT_DEG2} ones.` },
        { id: 'c', label: `$${MAT_EDGES}$ edges, $\\deg v_2 = ${MAT_DEG2 - 1}$`, why: 'Row 2 has a 1 in every column of a neighbour; count them all.' },
        { id: 'd', label: `$${MAT_EDGES + 1}$ edges, $\\deg v_2 = ${MAT_DEG2}$`, why: 'Recount the 1s above the diagonal: that is the number of edges.' },
      ],
      hint: 'The number of 1s above the diagonal is $|E|$; the 1s in row $i$ give $\\deg v_i$.',
      solution: [
        `The 1s above the diagonal are the edges: ${edgeList(MAT_G.E)}, so $|E| = ${MAT_EDGES}$.`,
        `Row 2 is $(${MAT[1].join(', ')})$: $v_2$ has ${MAT_DEG2} neighbours. Check with the handshake theorem: the degrees $${MAT.map((r) => r.reduce((a, b) => a + b)).join(' + ')} = ${2 * MAT_EDGES}$.`,
      ],
    },

    {
      id: 'q-list',
      kind: 'try',
      type: 'components',
      title: 'Quick: components from an adjacency list',
      prompt: `A graph is given by its adjacency list:\n\n${listMd(LIST)}\n\nHow many connected components does it have?`,
      answer: { type: 'choice', value: String(LIST_COMPS.length) },
      choices: [1, 2, 3, 7].map((n) => ({
        id: String(n),
        label: `$${n}$`,
        why:
          n === LIST_COMPS.length
            ? `Right: $${LIST_COMPS.map((c) => texSet(c.map(vx))).join(',\\ ')}$.`
            : n === 1
              ? 'Not every vertex reaches every other: $b$ never reaches $a$.'
              : n === 7
                ? 'Seven would mean no edges at all.'
                : 'Trace again from each unvisited vertex; one more piece is left.',
      })),
      hint: 'Start at $a$ and collect everything you can reach; repeat from a vertex not yet collected.',
      solution: [`Components: $${LIST_COMPS.map((c) => texSet(c.map(vx))).join(',\\ ')}$: ${LIST_COMPS.length} of them.`],
    },

    {
      id: 'q-special',
      kind: 'try',
      title: 'Quick: special graphs',
      prompt: 'Select **all** true statements.',
      answer: { type: 'multi', value: Object.keys(CLAIMS).filter((k) => CLAIMS[k]) },
      choices: Object.keys(CLAIMS).map((k) => ({ id: k, label: CLAIM_TEXT[k], why: CLAIM_WHY[k] })),
      hint: '$K_n$ has $\\binom{n}{2}$ edges; in $K_{m,n}$ the $m$ side has degree $n$ and the $n$ side degree $m$.',
      solution: Object.keys(CLAIMS).map((k) => `${CLAIM_TEXT[k]}: ${CLAIM_WHY[k]}`),
    },

    {
      id: 'q-invariants',
      kind: 'try',
      title: 'Quick: not isomorphic, and why',
      prompt: 'Left: the hexagon $C_6$. Right: two disjoint triangles. Select **all** statements that, on their own, prove the graphs are **not** isomorphic.',
      figure(s) {
        s.graph({ x: 250, y: 320, nodes: HEX_POS, edges: GR.HEX.E, nodeR: 34, size: 40 });
        s.graph({ x: 800, y: 300, nodes: TRI_POS, edges: GR.TWO_TRI.E, nodeR: 34, size: 40 });
      },
      answer: { type: 'multi', value: ['connected', 'triangle'] },
      choices: [
        { id: 'edges', label: 'They have different numbers of edges', why: INV_WHY.edges },
        { id: 'degrees', label: 'They have different degree sequences', why: INV_WHY.degrees },
        { id: 'connected', label: 'One is connected and the other is not', why: INV_WHY.connected },
        { id: 'triangle', label: 'One contains a 3-cycle and the other does not', why: INV_WHY.triangle },
        { id: 'drawing', label: 'They are drawn differently', why: INV_WHY.drawing },
      ],
      hint: 'A valid reason must be a property that isomorphisms preserve, and it must actually differ here.',
      solution: [
        'Same number of vertices and edges, and the same degree sequence: counting does not separate them.',
        'The hexagon is connected, the triangles are not; the triangles contain 3-cycles, the hexagon does not. Either fact alone proves they are not isomorphic, because isomorphisms preserve connectedness and cycles of each length.',
      ],
    },

    {
      id: 'q-connectivity',
      kind: 'try',
      title: 'Quick: vertex and edge connectivity',
      prompt: 'Two copies of $K_4$ share the edge $uv$ (figure). What are the vertex connectivity $\\kappa(G)$ and the edge connectivity $\\lambda(G)$?',
      figure: (s) => graph(s, KK, KK_POS),
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: '$\\kappa = 1$, $\\lambda = 2$', why: 'No single vertex disconnects it: removing $u$ leaves $v$ joined to everything.' },
        { id: 'b', label: '$\\kappa = 2$, $\\lambda = 2$', why: 'Two edges never disconnect it: every vertex has degree at least $3$, and each side is a $K_4$ with two links to the other.' },
        { id: 'c', label: `$\\kappa = ${KK_KAPPA.k}$, $\\lambda = ${KK_LAMBDA.k}$`, why: `Right: removing $${KK_CUT}$ splits $\\{a, b\\}$ from $\\{c, d\\}$; removing the ${KK_LAMBDA.k} edges at a degree-3 vertex isolates it, and no ${KK_LAMBDA.k - 1} edges suffice.` },
        { id: 'd', label: '$\\kappa = 3$, $\\lambda = 3$', why: `Two vertices suffice: $${KK_CUT}$.` },
      ],
      hint: 'Which vertices does every path from $a$ to $c$ pass through? What is the smallest degree?',
      solution: [
        `$\\kappa$: every path from $\\{a, b\\}$ to $\\{c, d\\}$ goes through $u$ or $v$, so removing $${KK_CUT}$ disconnects $G$: $\\kappa \\le 2$. Removing any one vertex leaves a connected graph (if it is $u$, everything is still joined through $v$, and vice versa), so $\\kappa = ${KK_KAPPA.k}$.`,
        `$\\lambda$: $\\deg a = 3$, so removing its 3 edges isolates $a$: $\\lambda \\le 3$. Removing any 2 edges leaves each $K_4$ connected (a $K_4$ needs 3 edges removed to cut off a vertex) and the two still share $u$, $v$: $\\lambda = ${KK_LAMBDA.k}$.`,
      ],
    },

    {
      id: 'q-euler',
      kind: 'try',
      title: 'Quick: Euler circuit or trail?',
      prompt: 'Does the graph in the figure have an Euler circuit, an Euler trail, or neither?',
      figure: (s) => graph(s, EQ, EQ_POS),
      answer: { type: 'choice', value: 'trail' },
      choices: [
        { id: 'circuit', label: 'An Euler circuit', why: `$${EQ_ODD.map(vx).join('$ and $')}$ have odd degree; a circuit needs every degree even.` },
        { id: 'trail', label: 'An Euler trail but no Euler circuit', why: `Right: connected with exactly two odd vertices, $${EQ_ODD.map(vx).join('$ and $')}$; a trail runs from one to the other, e.g. $${walkTex(EQ_WALK.walk)}$.` },
        { id: 'neither', label: 'Neither', why: 'Exactly two odd vertices (and connected) is precisely when an Euler trail exists.' },
        { id: 'both', label: 'Both', why: `An Euler circuit needs every degree even, and $${EQ_ODD.map(vx).join('$ and $')}$ are odd: no circuit.` },
      ],
      hint: 'Write each degree next to its vertex.',
      solution: [
        `Degrees: ${degList(EQ)}.`,
        `Connected, with exactly two odd vertices, $${EQ_ODD.map(vx).join('$ and $')}$: an Euler trail exists (from one odd vertex to the other), an Euler circuit does not. One trail: $${walkTex(EQ_WALK.walk)}$.`,
      ],
    },

    {
      id: 'q-regular',
      kind: 'try',
      type: 'handshake',
      title: 'Quick: a regular graph',
      prompt: `A graph has $${REG.edges}$ edges and every vertex has degree $${REG.deg}$. How many vertices does it have?`,
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: `$${REG.value}$`, why: `Right: $${REG.deg}n = 2 \\cdot ${REG.edges}$, so $n = ${REG.value}$ (the cube $Q_3$ is one such graph).` },
        { id: 'b', label: `$${REG.edges / REG.deg}$`, why: 'Each edge is counted at both endpoints: the degree sum is $2|E| = 24$, not $12$.' },
        { id: 'c', label: `$${REG.edges * 2}$`, why: '$24$ is the degree sum; divide by the degree of each vertex.' },
        { id: 'd', label: '$12$', why: 'The number of vertices is not the number of edges; use $3n = 2|E|$.' },
      ],
      hint: '$\\sum \\deg v = 2|E|$, and here every term is $3$.',
      solution: [`$\\sum_v \\deg v = ${REG.deg}n$ and $2|E| = ${2 * REG.edges}$, so $n = ${REG.value}$.`],
    },

    {
      id: 'q-property',
      kind: 'try',
      title: 'Quick: what counts as a graph property?',
      prompt: 'Select **all** graph properties (properties preserved under isomorphism).',
      answer: { type: 'multi', value: ['a', 'd', 'e'] },
      choices: [
        { id: 'a', label: 'Has exactly two vertices of degree $3$', why: PROP_WHY.a },
        { id: 'b', label: 'Has a vertex named $a$', why: PROP_WHY.b },
        { id: 'c', label: 'Is drawn with two edges crossing', why: PROP_WHY.c },
        { id: 'd', label: 'Is connected', why: PROP_WHY.d },
        { id: 'e', label: 'Contains a cycle of length $4$', why: PROP_WHY.e },
      ],
      hint: 'Would the statement survive renaming the vertices and redrawing the picture?',
      solution: ['Isomorphisms preserve everything about adjacency: degrees, counts of degrees, cycles of each length, connectedness, connectivity. Names and drawings are not part of the graph.'],
    },

    {
      id: 'wo-iso',
      kind: 'workout',
      title: 'Written problem: isomorphic or not?',
      prompt:
        `Left: $G$ with $V = ${texSet(ISO_G.V)}$ and edges ${edgeList(ISO_G.E)}.\n\nRight: $H$ with $V = ${texSet(ISO_H.V)}$ and edges ${edgeList(ISO_H.E)}.\n\n` +
        `Also $L$ with $V = ${texSet(ISO_L.V.map(vx))}$ and edges ${edgeList(ISO_L.E)} (not drawn).\n\n` +
        '(a) Prove that $G$ and $H$ are isomorphic.\n\n' +
        '(b) Prove that $G$ and $L$ are not isomorphic.',
      figure(s) {
        s.graph({ x: 250, y: 320, nodes: G_POS, edges: ISO_G.E, nodeR: 34, size: 40 });
        s.graph({ x: 720, y: 320, nodes: H_POS, edges: ISO_H.E, nodeR: 34, size: 40 });
      },
      answer: { type: 'proof' },
      hints: [
        'Degrees first: the two degree-3 vertices of $G$ must go to the two degree-3 vertices of $H$.',
        'In $L$, look at $u_1, u_2, u_3$.',
      ],
      solution: [
        `**(a)** Degrees in $G$: ${degList(ISO_G)}. In $H$: ${degList(ISO_H)}.`,
        `Define $f$: ${ISO_G.V.map((v) => `$f(${v}) = ${ISO_MAP[v]}$`).join(', ')}. It is a bijection (each vertex of $H$ is hit once).`,
        `Edges: ${ISO_G.E.map(([a, b]) => `$${a}${b} \\mapsto ${ISO_MAP[a]}${ISO_MAP[b]}$`).join(', ')}: each image is an edge of $H$, and both graphs have ${ISO_G.E.length} edges, so $f$ maps $E(G)$ onto $E(H)$. Hence $G \\cong H$.`,
        `**(b)** $G$ and $L$ have the same degree sequence $(3, 3, 2, 2, 2, 2)$, so degrees do not decide it. But $L$ contains the 3-cycle $${ISO_L_TRI.map(vx).join(', ')}$, while $G$ has none: the chord $ad$ splits the hexagon into two 4-cycles, and every other cycle is longer. Isomorphisms preserve 3-cycles, so $G \\not\\cong L$.`,
      ],
      rubric: [
        '(a) An explicit bijection $f : V(G) \\to V(H)$ (2 points).',
        '(a) Every edge of $G$ checked to map to an edge of $H$, and equal edge counts (3 points).',
        '(b) A graph property that differs, e.g. the 3-cycle in $L$ (3 points).',
        '(b) A reason the property must be preserved, and that it really fails in $G$ (2 points).',
      ],
    },

    {
      id: 'wo-euler',
      kind: 'workout',
      title: 'Written problem: Euler circuits and trails',
      prompt:
        `$G_1$ (figure) has $V = ${texSet(E1.V)}$ and edges ${edgeList(E1.E)}. $G_2$ is $G_1$ with the edge $\\{b, d\\}$ added.\n\n` +
        '(a) Does $G_1$ have an Euler circuit? If so, give one.\n\n' +
        '(b) Does $G_2$ have an Euler circuit? An Euler trail? Prove your answers, and give a trail if there is one.',
      figure: (s) => graph(s, E1, E1_POS),
      answer: { type: 'proof' },
      hints: ['Write down every degree in $G_1$, then see which two change when $\\{b, d\\}$ is added.'],
      solution: [
        `**(a)** Degrees in $G_1$: ${degList(E1)}. $G_1$ is connected and every degree is even, so it has an Euler circuit, for example $${walkTex(E1_WALK.walk)}$ (all ${E1.E.length} edges once, back at the start).`,
        `**(b)** Adding $\\{b, d\\}$ raises $\\deg b$ and $\\deg d$ to $3$; all other degrees stay even. A graph with an odd-degree vertex has no Euler circuit (a circuit leaves and re-enters every vertex in pairs), so $G_2$ has **no** Euler circuit.`,
        `$G_2$ is connected with exactly two odd vertices, $${E2_ODD.join('$ and $')}$, so it has an Euler trail from one to the other: $${walkTex(E2_WALK.walk)}$ (${E2.E.length} edges).`,
      ],
      rubric: [
        '(a) Degrees listed and connectedness noted (2 points).',
        `(a) A correct Euler circuit using all ${E1.E.length} edges (2 points).`,
        '(b) No circuit, because $b$ and $d$ have odd degree (2 points).',
        `(b) Trail exists (exactly two odd vertices, connected) and a correct trail from $b$ to $d$ or back (4 points).`,
      ],
    },

    {
      id: 'wo-hamilton',
      kind: 'workout',
      title: 'Written problem: Hamiltonian cycles and paths',
      prompt:
        `(a) $K_{2,3}$ (figure) has parts $${texSet(K23_SIDES[0])}$ and $${texSet(K23_SIDES[1])}$. Show that it has a Hamiltonian path but no Hamiltonian cycle.\n\n` +
        '(b) The cube $Q_3$ has the $8$ bit strings of length $3$ as vertices, two of them adjacent when they differ in exactly one bit. Give a Hamiltonian cycle of $Q_3$.',
      figure: (s) => graph(s, K23, K23_POS),
      answer: { type: 'proof' },
      hints: [
        'Every edge of $K_{2,3}$ joins the two parts, so a cycle alternates between them.',
        'For $Q_3$, change one bit at a time: a Gray code.',
      ],
      solution: [
        `**(a)** Path: $${walkTex(K23_PATH)}$ visits all 5 vertices once, and each step is an edge (it alternates between the parts).`,
        'No cycle: every edge joins $\\{x, y\\}$ to $\\{1, 2, 3\\}$, so going around any cycle alternates between the parts, and a cycle has as many vertices from one part as from the other. A Hamiltonian cycle would use all $3$ vertices of $\\{1, 2, 3\\}$ and all $2$ of $\\{x, y\\}$: $3 \\ne 2$, impossible.',
        `**(b)** $${Q3_CYCLE.map((v) => `\\mathtt{${v}}`).join(' \\to ')}$: each step changes one bit, every vertex appears once, and the last step returns to the start.`,
      ],
      rubric: [
        '(a) A correct Hamiltonian path (2 points).',
        '(a) A valid proof that no Hamiltonian cycle exists (the parts have different sizes, or forced edges) (4 points).',
        '(b) A cycle through all 8 vertices, each step one bit, returning to the start (4 points).',
      ],
    },

    {
      id: 'wo-connectivity',
      kind: 'workout',
      title: 'Written problem: connectivity',
      prompt:
        `$G$ (figure) is two 4-cycles that share the vertex $v$; its edges are ${edgeList(FIG8.E)}.\n\n` +
        '(a) Find the vertex connectivity $\\kappa(G)$, with proof.\n\n' +
        '(b) Find the edge connectivity $\\lambda(G)$, with proof.\n\n' +
        '(c) Is $G$ 2-vertex-connected? 2-edge-connected?',
      figure: (s) => graph(s, FIG8, FIG8_POS),
      answer: { type: 'proof' },
      hints: ['What happens when you remove $v$?', 'Is there an edge whose removal disconnects $G$? Which vertex has the smallest degree?'],
      solution: [
        `**(a)** $G$ is connected, so $\\kappa(G) \\ge 1$. Removing $v$ leaves $\\{a, b, c\\}$ and $\\{d, e, f\\}$ with no edge between them, so $\\kappa(G) \\le 1$. Hence $\\kappa(G) = ${FIG8_KAPPA.k}$.`,
        `**(b)** Upper bound: $\\deg a = 2$, and removing $va$ and $ab$ isolates $a$: $\\lambda(G) \\le 2$. Lower bound: every edge lies on one of the two 4-cycles. Removing one edge of a cycle leaves the rest of that cycle as a path joining the same vertices, so $G$ stays connected. So no single edge disconnects $G$, and $\\lambda(G) = ${FIG8_LAMBDA.k}$.`,
        '**(c)** Not 2-vertex-connected ($\\kappa = 1$: $v$ is a cut vertex). 2-edge-connected: yes ($\\lambda = 2$).',
      ],
      rubric: [
        '(a) Cut vertex $v$ exhibited and $G$ connected, so $\\kappa = 1$ (3 points).',
        '(b) A cut of 2 edges exhibited (2 points).',
        '(b) Proof that no single edge disconnects $G$ (3 points).',
        '(c) Both answers consistent with (a) and (b) (2 points).',
      ],
    },

    {
      id: 'explain-iso',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'How do you decide whether two graphs are isomorphic, and what does a complete proof look like in each case?',
      points: [
        'Compare graph properties first: numbers of vertices and edges, degree sequences, connectedness, cycles of each length.',
        'If one differs, that single property proves they are not isomorphic.',
        'If all agree, look for a bijection that respects degrees (and neighbours of each degree), then check every edge maps to an edge.',
        'Matching invariants alone never prove isomorphism: graphs with the same degree sequence can differ.',
      ],
    },
  ],
  topics: [
    { id: 'gr-basics', title: 'Degrees and representations', items: ['q-handshake', 'q-sequence', 'q-matrix', 'q-list', 'q-special', 'q-regular'] },
    { id: 'gr-iso', title: 'Isomorphism and graph invariants', items: ['q-invariants', 'q-property', 'wo-iso', 'explain-iso'] },
    { id: 'gr-paths', title: 'Euler and Hamilton', items: ['q-euler', 'wo-euler', 'wo-hamilton'] },
    { id: 'gr-connectivity', title: 'Connectivity', items: ['q-connectivity', 'wo-connectivity'] },
  ],
  generators,
};
