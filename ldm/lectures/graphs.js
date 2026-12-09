/**
 * Lecture 39 · Graphs and their representations (ldm/PLAN.md). CSE 2400 schedule: Nov 19.
 *
 * Beat design:
 *   network             an office network as a graph: G = (V, E), edges as unordered pairs, a crossing is no vertex
 *   simple              undirected vs directed edges, parallel edges and self-loops; "graph" means simple graph
 *   vocabulary          adjacent, endpoints and incident, neighbors, degree, total degree on the network
 *   blanks-degrees      read every degree off a drawing, then the total degree and the number of edges (typed)
 *   handshake           each edge adds 2 to the total degree; the theorem; the induction step as remove/put back;
 *                       odd-degree vertices come in pairs
 *   subgraphs           H ⊆ G: some vertices and some edges of G; an extra edge breaks it, dropping edges doesn't
 *   special-graphs      K_n with n(n−1)/2 edges via the handshake theorem, C_n, regular graphs
 *   try-handshake       how many links when 7 servers each have 4 (not 28)
 *   bipartite-cube      K_{m,n} with mn edges, the cube Q_3 on bit strings, Q_n is n-regular with n·2^(n−1) edges
 *   same-graph          a star and a ring with one chord have the same V and E: the vertices slide into place
 *   adj-list            adjacency lists: each edge in two lists, neighbors in deg(v) steps, edge test by scanning
 *   adj-matrix          the 0/1 matrix: symmetric, zero diagonal, one lookup per edge test, n per neighbor list;
 *                       the trade-off table
 *   wo-matrix           count the edges of a network stored as an adjacency matrix (generate)
 *   explain-handshake   why odd-degree vertices come in pairs, and when to choose matrix or lists
 *   recap               the five ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const byLabel = (a, b) => String(a).localeCompare(String(b), 'en', { numeric: true });
const sortV = (xs) => [...xs].map(String).sort(byLabel);
const ekey = (u, v) => sortV([u, v]).join('|');
/** A simple graph { V, E } with string vertex ids. */
const mk = (V, E) => ({ V: V.map(String), E: E.map(([u, v]) => [String(u), String(v)]) });
const nbrs = (G, v) => sortV(G.E.filter(([a, b]) => a === v || b === v).map(([a, b]) => (a === v ? b : a)));
const deg = (G, v) => nbrs(G, v).length;
const totalDeg = (G) => G.V.reduce((t, v) => t + deg(G, v), 0);
const hasEdge = (G, u, v) => G.E.some(([a, b]) => ekey(a, b) === ekey(u, v));
const adjMatrix = (G) => G.V.map((u) => G.V.map((v) => (u !== v && hasEdge(G, u, v) ? 1 : 0)));
const allPairs = (V) => V.flatMap((u, i) => V.slice(i + 1).map((v) => [u, v]));
const isSimple = (G) => G.E.every(([a, b]) => a !== b) && new Set(G.E.map(([a, b]) => ekey(a, b))).size === G.E.length;
const texSet = (xs) => `\\{${xs.join(', ')}\\}`;
const texEdge = ([u, v]) => `\\{${u}, ${v}\\}`;
const chunks = (xs, k) => Array.from({ length: Math.ceil(xs.length / k) }, (_, i) => xs.slice(i * k, i * k + k));
/** Where two segments p1p2 and p3p4 cross (null if they don't). */
function crossing([x1, y1], [x2, y2], [x3, y3], [x4, y4]) {
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (!d) return null;
  const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  return t > 0 && t < 1 && u > 0 && u < 1 ? [x1 + t * (x2 - x1), y1 + t * (y2 - y1)] : null;
}
const ring = (ids, r, start = -90) => Object.fromEntries(ids.map((id, k) => {
  const a = ((start + (360 * k) / ids.length) * Math.PI) / 180;
  return [id, [Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]];
}));

// the office network: network, vocabulary, handshake, subgraphs
const NET_POS = { a: [-190, -60], b: [-60, -150], c: [-70, 70], d: [80, -100], e: [90, 110], f: [200, 0], g: [-170, 140] };
const NET = mk(Object.keys(NET_POS), [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'e'], ['c', 'd'], ['d', 'e'], ['d', 'f'], ['e', 'f']]);
const NET_X = 290;
const NET_Y = 310;
const NET_DEG = Object.fromEntries(NET.V.map((v) => [v, deg(NET, v)]));
const NET_TOTAL = totalDeg(NET);
const NET_NOTE_DIR = { a: [-1, -0.7], b: [0, -1], c: [-1, 1], d: [0, -1], e: [0, 1], f: [0.5, -1], g: [0, 1] };
const ISOLATED = NET.V.filter((v) => deg(NET, v) === 0);
const CROSS = crossing(NET_POS.b, NET_POS.e, NET_POS.c, NET_POS.d);
const E_LINES = chunks(NET.E.map(texEdge), 3);
const E_TEX = `\\begin{aligned} E = \\{ & ${E_LINES.map((l) => l.join(', ')).join(', \\\\ & ')} \\} \\end{aligned}`;
const ADJ = ['d', 'e'];
const NONADJ = ['a', 'd'];
const NB_V = 'b';
const NB = nbrs(NET, NB_V);
const SUM_TEX = `\\textstyle\\sum \\deg(v) = ${NET_TOTAL}`;
const ODD_V = NET.V.filter((v) => NET_DEG[v] % 2 === 1);
const REMOVE = ['b', 'e'];
const NET_MINUS = mk(NET.V, NET.E.filter(([u, v]) => ekey(u, v) !== ekey(...REMOVE)));
const ODD_N = 5;
const ODD_D = 3;

// subgraphs
const H_V = ['b', 'c', 'd', 'e'];
const H_E = NET.E.filter(([u, v]) => H_V.includes(u) && H_V.includes(v));
const H_BAD = ['b', 'd'];
const H_DROP = ['c', 'd'];
const H_BAD_IN_G = hasEdge(NET, ...H_BAD);
const H_X = 730;
const H_Y = 245;
const SUB_X = 280;

// blanks-degrees: a fresh drawing
const BD_POS = { p: [-330, 0], q: [-140, -160], r: [-140, 160], s: [60, 0], t: [240, -150], u: [360, 100] };
const BD = mk(Object.keys(BD_POS), [['p', 'q'], ['p', 'r'], ['q', 'r'], ['q', 's'], ['r', 's'], ['s', 't'], ['t', 'u']]);

// special graphs
const K5_V = ['1', '2', '3', '4', '5'];
const K5 = mk(K5_V, allPairs(K5_V));
const C6_V = ['1', '2', '3', '4', '5', '6'];
const C6 = mk(C6_V, C6_V.map((v, i) => [v, C6_V[(i + 1) % C6_V.length]]));
const K5_DEG = deg(K5, '1');
const C6_DEG = deg(C6, '1');
const K5_N = K5.V.length;
const K5_E = K5.E.length;
const K5_POS = ring(K5.V, 135);
const C6_POS = ring(C6.V, 130, -60);
const blankLabels = (G) => Object.fromEntries(G.V.map((v) => [v, '']));
const regular = (G) => (new Set(G.V.map((v) => deg(G, v))).size === 1 ? deg(G, G.V[0]) : null);

// try-handshake: 7 servers with 4 links each; a ring where each server links to the two nearest on either side
const TH_N = 7;
const TH_D = 4;
const TH_V = Array.from({ length: TH_N }, (_, i) => String(i));
const ringDist = (u, v) => Math.min((Number(v) - Number(u) + TH_N) % TH_N, (Number(u) - Number(v) + TH_N) % TH_N);
const TH_G = mk(TH_V, allPairs(TH_V).filter(([u, v]) => [1, 2].includes(ringDist(u, v))));
const TH_EXISTS = isSimple(TH_G) && regular(TH_G) === TH_D;
const TH_LINKS = (TH_N * TH_D) / 2;
const TH_CHOICES = [
  { id: 'a', label: String(TH_N * TH_D), value: TH_N * TH_D },
  { id: 'b', label: String(TH_LINKS), value: TH_LINKS },
  { id: 'c', label: String(TH_N + TH_D), value: TH_N + TH_D },
  { id: 'd', label: 'No such network exists', value: null },
];
const TH_ANSWER = TH_CHOICES.find((c) => (TH_EXISTS ? c.value === TH_G.E.length : c.value === null)).id;

// bipartite and cube
const KM = 3;
const KN = 4;
const K34_L = Array.from({ length: KM }, (_, i) => `l${i}`);
const K34_R = Array.from({ length: KN }, (_, i) => `r${i}`);
const K34 = mk([...K34_L, ...K34_R], K34_L.flatMap((u) => K34_R.map((v) => [u, v])));
const K34_POS = Object.fromEntries([
  ...K34_L.map((id, i) => [id, [-120, (i - (KM - 1) / 2) * 115]]),
  ...K34_R.map((id, i) => [id, [120, (i - (KN - 1) / 2) * 110]]),
]);
const QD = 3;
const Q_V = Array.from({ length: 2 ** QD }, (_, i) => i.toString(2).padStart(QD, '0'));
const bitDiff = (x, y) => [...x].filter((ch, i) => ch !== y[i]).length;
const Q3 = mk(Q_V, allPairs(Q_V).filter(([x, y]) => bitDiff(x, y) === 1));
const Q_POS = Object.fromEntries(Q_V.map((x) => {
  const inner = x[0] === '1';
  const r = inner ? 55 : 135;
  return [x, [x[2] === '1' ? r : -r, x[1] === '1' ? r : -r]];
}));
const Q_EDGE = ['000', '001'];
const Q_NONEDGE = ['000', '011'];
const Q_REG = regular(Q3);

// same-graph, adj-list, adj-matrix: one graph on 1..5
const SG = mk(['1', '2', '3', '4', '5'], [[1, 2], [1, 3], [1, 4], [2, 4], [2, 5], [3, 5]]);
const POS_A = ring(SG.V, 130);
const RING_B = ['1', '3', '5', '2', '4'];
const POS_B = ring(RING_B, 130);
const crossings = (G, P) => allPairs(G.E).filter(([e, f]) => !e.some((v) => f.includes(v)) && crossing(P[e[0]], P[e[1]], P[f[0]], P[f[1]])).length;
const CROSS_A = crossings(SG, POS_A);
const CROSS_B = crossings(SG, POS_B);
const SG_M = adjMatrix(SG);
const SG_LIST = SG.V.map((v) => nbrs(SG, v));
const LIST_TEX = SG.V.map((v, i) => `${v}: \\ ${SG_LIST[i].map((w) => `\\part{n${w}}{${w}}`).join(', ')}`);
const LIST_EDGE = ['1', '3'];
const LIST_NB = '2';
const LIST_ASK = ['3', '4'];
const LIST_ASK_HAS = hasEdge(SG, ...LIST_ASK);
const SG_TOTAL = totalDeg(SG);
const M_EDGE = [0, 2];
const M_ROW = 1;

// wo-matrix
const texMat = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
function matItem({ n, E }) {
  const V = Array.from({ length: n }, (_, i) => String(i + 1));
  const G = mk(V, E);
  const M = adjMatrix(G);
  const sums = M.map((r) => r.reduce((a, b) => a + b, 0));
  const total = sums.reduce((a, b) => a + b, 0);
  const m = total / 2;
  return {
    prompt: `A network of $${n}$ machines, numbered $1$ to $${n}$, is stored as an adjacency matrix: entry $(i, j)$ is $1$ exactly when machines $i$ and $j$ are linked.\n\n$$M = ${texMat(M)}$$\n\nHow many links (edges) does the network have?`,
    answer: { type: 'number', value: String(m) },
    hints: [
      'Each row sum is the degree of that vertex.',
      `The row sums add up to the total degree, which is twice the number of edges. Or count the $1$s above the diagonal: each edge appears there once.`,
    ],
    solution: [
      `Row sums (the degrees): ${sums.map((d, i) => `$\\deg(${i + 1}) = ${d}$`).join(', ')}.`,
      `Total degree $${sums.join(' + ')} = ${total}$. By the handshake theorem $2|E| = ${total}$, so $|E| = ${m}$.`,
      `Check: the $1$s above the diagonal are the edges ${G.E.map(texEdge).map((t) => `$${t}$`).join(', ')}: ${m} of them.`,
    ],
  };
}
const MAT_FIXED = { n: 5, E: [[1, 2], [1, 5], [2, 3], [2, 4], [3, 4], [4, 5], [3, 5]] };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** The office network at its home position. */
const netGraph = (s, visible = true, edges = NET.E) => s.graph({ x: NET_X, y: NET_Y, nodes: NET_POS, edges, visible });
/** Degree notes on every vertex of a graph drawn from NET_POS. */
const degNotes = (g, G = NET) => G.V.map((v) => g.note(v, String(deg(G, v)), { color: 'orange', dir: NET_NOTE_DIR[v] }));
const sgGraph = (s, x, y, pos, visible = true) => s.graph({ x, y, nodes: pos, edges: SG.E, visible });

// ---------------------------------------------------------------- lecture

export default {
  id: 'graphs',
  title: 'Graphs and their representations',
  goals: [
    'Describe a graph $G = (V, E)$ by its vertex set and its edges as unordered pairs',
    'Use adjacency, incidence, neighbors, degree and subgraphs, and apply the handshake theorem',
    'Recognize $K_n$, $C_n$, $K_{m,n}$ and $Q_n$ and count their edges',
    'Store a graph as adjacency lists or an adjacency matrix and compare the cost of common queries',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'network',
      title: 'A network is a graph',
      scene(s) {
        const g = netGraph(s, false);
        const V = tl(s, `V = ${texSet(NET.V)}`, 560, 110, { size: 32 });
        const E = tl(s, E_TEX, 560, 235, { size: 30 });
        const same = tl(s, '\\{a, b\\} = \\{b, a\\}', 560, 370, { size: 32, color: C.blue });
        const cross = note(s, 'A crossing is not a vertex.', 560, 450, { width: 360, color: C.yellow });
        const iso = note(s, `$${ISOLATED[0]}$ has no edges, but it is still in $V$.`, 560, 515, { width: 360 });
        return { g, V, E, same, cross, iso };
      },
      steps: [
        {
          say: 'Seven machines share an office network, and a line joins two machines when a cable runs directly between them. That picture is a graph.',
          do: (s, o) => o.g.build({ gap: 90, edgeGap: 120 }),
        },
        {
          say: 'A graph $G = (V, E)${G, made of V and E} has a set of vertices, here the seven machines, and a set of edges.',
          do: async (s, o) => {
            await o.V.write();
            await o.g.highlightNodes(NET.V, 'blue');
          },
        },
        {
          say: 'Each edge is a set of two vertices, like $\\{a, b\\}${the set a b}. Set braces mean order does not matter, so $\\{a, b\\}${a b} and $\\{b, a\\}${b a} are the same edge.',
          do: async (s, o) => {
            await s.all(o.E.write({ duration: 1600 }), o.g.highlightEdges(NET.E, 'blue'));
            await o.same.write();
          },
        },
        {
          say: 'Two edges may cross in the drawing, but the crossing is not a vertex. And $g${g}, with no cables at all, is still a vertex of the graph.',
          do: async (s, o) => {
            await s.all(o.cross.fadeIn(), s.ring({ x: NET_X + CROSS[0] - 14, y: NET_Y + CROSS[1] - 14, w: 28, h: 28 }, { color: 'yellow' }));
            await s.all(o.iso.fadeIn(), o.g.highlightNodes(ISOLATED, 'yellow'));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'simple',
      title: 'Simple graphs',
      scene(s) {
        const nodes = { u: [-75, 0], v: [75, 0] };
        const y = 160;
        const und = s.graph({ x: 170, y, nodes, edges: [['u', 'v']], visible: false });
        const dir = s.graph({ x: 480, y, nodes, edges: [['u', 'v']], directed: true, visible: false });
        const multi = s.graph({ x: 790, y, nodes, edges: [['u', 'v', { bend: 40 }], ['u', 'v', { bend: -40 }], ['v', 'v', { loop: 'up' }]], visible: false });
        const cap = (str, x, o = {}) => s.text(str, { x, y: 255, size: 30, color: C.muted, visible: false, ...o });
        const caps = [cap('undirected edge', 170), cap('directed edge', 480), cap('parallel edges and a self-loop', 790, { width: 260, y: 262 })];
        const texU = tc(s, '\\{u, v\\} = \\{v, u\\}', 170, 330, { size: 32, color: C.blue });
        const texD = tc(s, '(u, v) \\neq (v, u)', 480, 330, { size: 32, color: C.red });
        const stamp = s.stamp('not simple', { x: 790, y: 340, color: 'red', size: 30 });
        const card = s.defCard({
          y: 480,
          width: 860,
          body: 'A **simple graph** has undirected edges, no parallel edges and no self-loops. From now on, *graph* means a simple graph.',
          visible: false,
        });
        return { und, dir, multi, caps, texU, texD, stamp, card };
      },
      steps: [
        {
          say: 'In this unit an edge has no direction: $\\{u, v\\}${the edge u v} is the same as $\\{v, u\\}${v u}, like a cable that carries data both ways.',
          do: async (s, o) => {
            await s.all(o.und.build(), show(o.caps[0]));
            await o.texU.write();
          },
        },
        {
          say: 'Directed edges, the arrows from the relations unit, are ordered pairs: $(u, v)${the pair u v} is a different edge from $(v, u)${the pair v u}.',
          do: async (s, o) => {
            await s.all(o.dir.build(), show(o.caps[1]));
            await o.texD.write();
          },
        },
        {
          say: 'Two edges between the same pair of vertices are parallel edges, and an edge from a vertex to itself is a self-loop. A graph with either is not simple.',
          do: async (s, o) => {
            await s.all(o.multi.build(), show(o.caps[2]));
            await o.stamp.slam();
          },
        },
        {
          say: 'So from now on a graph means a simple graph: undirected edges, no parallel edges, and no self-loops.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'vocabulary',
      title: 'Adjacent, incident, degree',
      scene(s) {
        const g = netGraph(s);
        const adj = note(s, `$${ADJ[0]}$ and $${ADJ[1]}$ are **adjacent**.`, 560, 100, { width: 370, color: C.ink });
        const non = note(s, `$${NONADJ[0]}$ and $${NONADJ[1]}$ are not.`, 560, 150, { width: 370 });
        const inc = note(s, `$${texEdge(ADJ)}$ is **incident** to its endpoints $${ADJ[0]}$ and $${ADJ[1]}$.`, 560, 235, { width: 370, color: C.ink });
        const nb = note(s, `**Neighbors** of $${NB_V}$: $${NB.join(', ')}$`, 560, 325, { width: 370, color: C.ink });
        const dg = tl(s, `\\deg(${NB_V}) = ${NB.length}`, 560, 380, { color: C.orange });
        const totL = note(s, 'Add all seven degrees:', 560, 450, { width: 370 });
        const tot = tl(s, SUM_TEX, 560, 505, { size: 34, color: C.orange });
        return { g, adj, non, inc, nb, dg, totL, tot };
      },
      steps: [
        {
          say: 'Two vertices joined by an edge are adjacent. $d${d} and $e${e} are adjacent; $a${a} and $d${d} are not.',
          do: async (s, o) => {
            await s.all(o.g.highlightNodes(ADJ, 'blue'), o.g.highlightEdges([ADJ], 'blue'), o.adj.fadeIn());
            await s.all(o.g.highlightNodes(NONADJ, 'muted'), o.non.fadeIn());
          },
        },
        {
          say: 'The two vertices of an edge are its endpoints, and the edge is incident to each of them.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightEdges([ADJ], 'teal'), o.g.highlightNodes(ADJ, 'teal'), o.inc.fadeIn());
          },
        },
        {
          say: 'The neighbors of $b${b} are the vertices adjacent to it: $a${a}, $c${c} and $e${e}. The degree of $b${b} is the number of neighbors, so $\\deg(b) = 3${the degree of b is three}.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightNodes(NB_V, 'orange'), o.g.highlightEdges(NB.map((w) => [NB_V, w]), 'orange'), o.nb.fadeIn());
            await s.all(o.g.highlightNodes(NB, 'yellow'), o.dg.write());
          },
        },
        {
          say: 'Write every degree beside its vertex; $g${g} has degree zero. Adding them all gives the total degree, sixteen.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(...degNotes(o.g), o.totL.fadeIn());
            await o.tot.write();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-degrees',
      kind: 'blanks',
      title: 'Read the degrees',
      say: 'Your turn. Count the neighbors of each vertex, then add.',
      prompt: 'Type the degree of every vertex in the drawing, then the total degree and the number of edges.',
      figure(s) {
        s.graph({ x: 480, y: 320, nodes: BD_POS, edges: BD.E, nodeR: 46, size: 54 });
      },
      lines: [
        ...chunks(BD.V, 3).map((row) => row.flatMap((v, i) => [`${i ? '\\qquad ' : ''}\\deg(${v}) = `, { id: `d${v}`, answer: { type: 'number', value: String(deg(BD, v)) } }])),
        ['\\text{total degree} = ', { id: 'total', answer: { type: 'number', value: String(totalDeg(BD)) } }, '\\qquad |E| = ', { id: 'edges', answer: { type: 'number', value: String(BD.E.length) } }],
      ],
      solution: [
        `The neighbors: ${BD.V.map((v) => `$${v}$: $${nbrs(BD, v).join(', ')}$`).join('; ')}.`,
        `So the degrees are ${BD.V.map((v) => `$\\deg(${v}) = ${deg(BD, v)}$`).join(', ')}, and the total degree is $${BD.V.map((v) => deg(BD, v)).join(' + ')} = ${totalDeg(BD)}$.`,
        `The edges are ${BD.E.map((e) => `$${texEdge(e)}$`).join(', ')}: $|E| = ${BD.E.length}$, exactly half the total degree.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'handshake',
      title: 'The handshake theorem',
      scene(s) {
        const g = netGraph(s);
        degNotes(g);
        const tally = tl(s, '|E| = 0, \\quad \\text{total} = 0', 560, 525, { size: 32 });
        const card = s.defCard({ kind: 'theorem', title: 'Handshake theorem', x: 740, y: 145, width: 360, tex: '\\sum_{v \\in V} \\deg(v) = 2\\,|E|', visible: false });
        const proof = note(s, 'Induction on $|E|$: removing one edge lowers two degrees by $1$, so both sides drop by $2$.', 560, 340, { width: 360, color: C.ink });
        const odd = note(s, 'So the odd degrees add up to an even number: **an even number of vertices have odd degree**.', 560, 330, { width: 360, color: C.ink });
        const ex = tl(s, `${ODD_N} \\cdot ${ODD_D} = ${ODD_N * ODD_D} \\text{ is odd}`, 560, 450, { size: 32, color: C.red });
        return { g, tally, card, proof, odd, ex };
      },
      steps: [
        {
          say: 'Count again, edge by edge. Every edge has two endpoints, so it adds one to two degrees: two to the total each time.',
          do: async (s, o) => {
            await show(o.tally);
            for (const [k, e] of NET.E.entries()) {
              await s.all(o.g.highlightEdges([e], 'orange'), o.tally.swap(`|E| = ${k + 1}, \\quad \\text{total} = ${2 * (k + 1)}`, { duration: 250 }));
            }
          },
        },
        {
          say: 'That is the handshake theorem: the degrees always add up to twice the number of edges.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'A proof by induction on the number of edges: take one edge away, and two degrees drop by one. The rest obeys the theorem by hypothesis, and putting the edge back adds two to both sides.',
          do: async (s, o) => {
            await o.proof.fadeIn();
            await s.all(o.g.removeEdge(...REMOVE), o.g.clearNotes(REMOVE[0]), o.g.clearNotes(REMOVE[1]));
            await s.all(...REMOVE.map((v) => o.g.note(v, String(deg(NET_MINUS, v)), { color: 'red', dir: NET_NOTE_DIR[v] })), o.tally.swap(`|E| = ${NET_MINUS.E.length}, \\quad \\text{total} = ${totalDeg(NET_MINUS)}`));
            await s.wait(400);
            await s.all(o.g.addEdge(...REMOVE, { color: 'orange' }), o.g.clearNotes(REMOVE[0]), o.g.clearNotes(REMOVE[1]));
            await s.all(...REMOVE.map((v) => o.g.note(v, String(NET_DEG[v]), { color: 'orange', dir: NET_NOTE_DIR[v] })), o.tally.swap(`|E| = ${NET.E.length}, \\quad \\text{total} = ${NET_TOTAL}`));
          },
        },
        {
          say: 'One consequence: the number of vertices with odd degree is always even. Five servers with three links each would need a total degree of fifteen, which is odd, so no such network exists.',
          do: async (s, o) => {
            await s.all(o.proof.fadeOut(), o.g.clear());
            await s.all(o.odd.fadeIn(), o.g.highlightNodes(ODD_V, 'yellow'));
            await o.ex.write();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'subgraphs',
      title: 'Subgraphs',
      scene(s) {
        const G = s.graph({ x: SUB_X, y: H_Y, nodes: NET_POS, edges: NET.E, visible: false });
        const H = s.graph({ x: H_X, y: H_Y, nodes: Object.fromEntries(H_V.map((v) => [v, NET_POS[v]])), edges: H_E, visible: false });
        const nameG = tc(s, 'G', 90, 85, { size: 40 });
        const nameH = tc(s, 'H', 620, 85, { size: 40, color: C.green });
        const card = s.defCard({
          y: 500,
          title: false,
          width: 860,
          body: '$H = (V_H, E_H)$ is a **subgraph** of $G = (V, E)$ when $V_H \\subseteq V$ and $E_H \\subseteq E$.',
          visible: false,
        });
        const stamp = s.stamp('not a subgraph', { x: 735, y: 240, color: 'red', size: 30 });
        return { G, H, nameG, nameH, card, stamp };
      },
      steps: [
        {
          say: 'Pick some of the machines, say $b${b}, $c${c}, $d${d} and $e${e}, and keep edges of $G${G} that join them. The result is a smaller graph $H${H}.',
          do: async (s, o) => {
            await s.all(show(o.G), show(o.nameG));
            await s.all(o.G.highlightNodes(H_V, 'green'), o.G.highlightEdges(H_E, 'green'));
            await s.all(o.H.build({ gap: 80, edgeGap: 80 }), show(o.nameH));
          },
        },
        {
          say: 'That makes $H${H} a subgraph of $G${G}: every vertex of $H${H} is a vertex of $G${G}, and every edge of $H${H} is an edge of $G${G}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Add the edge $\\{b, d\\}${b d} to $H${H}, and that breaks. $G${G} has no such cable, so the new $H${H} is not a subgraph of $G${G}.',
          do: async (s, o) => {
            await o.H.addEdge(...H_BAD, { color: 'red' });
            await o.stamp.slam();
          },
        },
        {
          say: 'Removing edges is always allowed: drop $\\{c, d\\}${c d} as well and $H${H} is a subgraph again. Every graph is also a subgraph of itself.',
          do: async (s, o) => {
            await s.all(o.H.removeEdge(...H_BAD), o.stamp.fadeOut());
            await s.all(o.H.removeEdge(...H_DROP), o.G.highlightEdges([H_DROP], 'ink'));
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'special-graphs',
      title: 'Complete graphs and cycles',
      scene(s) {
        const k5 = s.graph({ x: 260, y: 240, nodes: K5_POS, labels: blankLabels(K5), edges: K5.E, nodeR: 16, visible: false });
        const c6 = s.graph({ x: 710, y: 240, nodes: C6_POS, labels: blankLabels(C6), edges: C6.E, nodeR: 16, visible: false });
        const k5Name = tc(s, 'K_5', 260, 450, { size: 40, color: C.blue });
        const c6Name = tc(s, 'C_6', 710, 450, { size: 40, color: C.teal });
        const k5Count = tc(s, `|E| = \\frac{n(n-1)}{2} = \\frac{${K5_N} \\cdot ${K5_N - 1}}{2} = ${K5_E}`, 270, 528, { size: 32 });
        const c6Count = tc(s, `|E| = n, \\ \\ n \\ge 3`, 710, 528, { size: 32 });
        return { k5, c6, k5Name, c6Name, k5Count, c6Count };
      },
      steps: [
        {
          say: 'The complete graph $K_n${K n} has $n${n} vertices and an edge between every pair of them. Here is $K_5${K five}.',
          do: async (s, o) => {
            await o.k5.build({ gap: 80, edgeGap: 80 });
            await o.k5Name.write();
          },
        },
        {
          say: 'Each vertex has $n - 1${n minus one} neighbors, so the total degree is $n(n - 1)${n times n minus one}, and the handshake theorem halves it: ten edges for $K_5${K five}.',
          do: (s, o) => o.k5Count.write(),
        },
        {
          say: 'The cycle $C_n${C n} joins $n${n} vertices in a ring, so it has $n${n} edges. It needs at least three vertices.',
          do: async (s, o) => {
            await o.c6.build({ gap: 80, edgeGap: 80 });
            await s.all(o.c6Name.write(), o.c6Count.write());
          },
        },
        {
          say: 'In both, every vertex has the same degree. A graph like that is regular: $K_5${K five} is four-regular and $C_6${C six} is two-regular.',
          do: async (s, o) => {
            await s.all(
              ...K5.V.map((v) => o.k5.note(v, String(K5_DEG), { color: 'orange', dir: K5_POS[v] })),
              ...C6.V.map((v) => o.c6.note(v, String(C6_DEG), { color: 'orange', dir: C6_POS[v] })),
            );
            await s.all(o.k5Name.swap(`K_5: \\ ${regular(K5)}\\text{-regular}`), o.c6Name.swap(`C_6: \\ ${regular(C6)}\\text{-regular}`));
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-handshake',
      kind: 'try',
      title: 'Count the links',
      say: 'Your turn. You know every degree, so you know the total.',
      prompt: `A data center has $${TH_N}$ servers, and every server is linked to exactly $${TH_D}$ others. How many links are there?`,
      answer: { type: 'choice', value: TH_ANSWER },
      choices: TH_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: `$${TH_N} \\cdot ${TH_D} = ${TH_N * TH_D}$ is the total degree. Every link was counted from both of its ends, so halve it.`,
          b: `Right: the total degree is $${TH_N} \\cdot ${TH_D} = ${TH_N * TH_D} = 2|E|$, so $|E| = ${TH_LINKS}$.`,
          c: 'Adding the number of servers and the degree does not count anything. Add up all the degrees instead.',
          d: `The total degree $${TH_N * TH_D}$ is even, so the handshake theorem allows it, and such a network exists: put the servers in a ring and link each to the two nearest on either side.`,
        }[c.id],
      })),
      hint: 'Add up all the degrees, then use the handshake theorem.',
      solution: [
        `The total degree is $${TH_N} \\cdot ${TH_D} = ${TH_N * TH_D}$, and by the handshake theorem that equals $2|E|$, so $|E| = ${TH_LINKS}$.`,
        `Such a network exists: arrange the servers in a ring and link each to the two nearest on each side. Every server then has degree $${TH_D}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'bipartite-cube',
      title: 'Complete bipartite graphs and cubes',
      scene(s) {
        const kb = s.graph({ x: 240, y: 255, nodes: K34_POS, labels: blankLabels(K34), edges: K34.E, nodeR: 20, visible: false });
        const q = s.graph({ x: 700, y: 255, nodes: Q_POS, edges: Q3.E, nodeR: 30, size: 30, visible: false });
        const kbName = tc(s, `K_{${KM},${KN}}`, 240, 490, { size: 40, color: C.blue });
        const kbCount = tc(s, `|E| = ${KM} \\cdot ${KN} = ${K34.E.length}`, 240, 545, { size: 32 });
        const qName = tc(s, `Q_${QD}`, 700, 490, { size: 40, color: C.teal });
        const qCount = tc(s, `2^${QD} = ${Q_V.length} \\text{ vertices}, \\ \\ ${Q3.E.length} \\text{ edges}`, 700, 545, { size: 32 });
        return { kb, q, kbName, kbCount, qName, qCount };
      },
      steps: [
        {
          say: 'Split the vertices into two groups, say three web servers and four databases, and join every server to every database, with no edges inside a group. That is the complete bipartite graph $K_{3,4}${K three four}.',
          do: async (s, o) => {
            await o.kb.build({ gap: 70, edgeGap: 60 });
            await s.all(o.kb.highlightNodes(K34_L, 'blue'), o.kb.highlightNodes(K34_R, 'red'), o.kbName.write());
          },
        },
        {
          say: 'Each of the three servers has four edges, so there are twelve. In general $K_{m,n}${K m n} has $m \\cdot n${m times n} edges.',
          do: async (s, o) => {
            await o.kb.highlightEdges(K34.E.filter(([u]) => u === K34_L[0]), 'blue');
            await o.kbCount.write();
          },
        },
        {
          say: 'The cube $Q_3${Q three} has one vertex for every three-bit string, and joins two strings that differ in exactly one bit. So zero zero zero and zero zero one are adjacent, but zero zero zero and zero one one are not.',
          do: async (s, o) => {
            await s.all(o.q.build({ gap: 70, edgeGap: 60 }), o.qName.write());
            await s.all(o.q.highlightNodes(Q_EDGE, 'green'), o.q.highlightEdges([Q_EDGE], 'green'));
            await o.q.highlightNodes(Q_NONEDGE[1], 'red');
          },
        },
        {
          say: 'In general $Q_n${Q n} has $2^n${two to the n} vertices, each with $n${n} neighbors, one per bit. The handshake theorem then gives $n \\cdot 2^{n-1}${n times two to the n minus one} edges: twelve for the cube.',
          do: async (s, o) => {
            await o.q.clear();
            await s.all(...Q_V.map((x) => o.q.note(x, String(Q_REG), { color: 'orange', dir: Q_POS[x] })));
            await o.qCount.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'same-graph',
      title: 'One graph, two drawings',
      scene(s) {
        const A = sgGraph(s, 240, 230, POS_A, false);
        const B = sgGraph(s, 720, 230, POS_B, false);
        const capA = s.text(`${CROSS_A} crossings`, { x: 240, y: 405, size: 30, color: C.muted, visible: false });
        const capB = s.text(`${CROSS_B === 0 ? 'no' : CROSS_B} crossings`, { x: 720, y: 405, size: 30, color: C.muted, visible: false });
        const V = tc(s, `V = ${texSet(SG.V)}`, 480, 460, { size: 32 });
        const E = tc(s, `E = \\{${SG.E.map(texEdge).join(', ')}\\}`, 480, 515, { size: 32, color: C.blue });
        const moral = s.text('The drawing is not part of the graph.', { x: 480, y: 405, size: 32, color: C.green, visible: false });
        return { A, B, capA, capB, V, E, moral };
      },
      steps: [
        {
          say: 'Here are two drawings. On the left, a star full of crossings; on the right, a ring with one chord.',
          do: async (s, o) => {
            await s.all(o.A.build({ gap: 70, edgeGap: 70 }), o.B.build({ gap: 70, edgeGap: 70 }));
            await s.all(show(o.capA), show(o.capB));
          },
        },
        {
          say: 'Now read off the vertices and edges. Both drawings have vertices one to five and the same six edges, so they are the same graph.',
          do: async (s, o) => {
            await o.V.write();
            await s.all(o.E.write({ duration: 1400 }), o.A.highlightEdges(SG.E, 'blue'), o.B.highlightEdges(SG.E, 'blue'));
          },
        },
        {
          say: 'Slide the vertices of the left drawing into the positions of the right one, and the pictures match exactly.',
          do: async (s, o) => {
            await s.all(o.capA.fadeOut(), o.capB.fadeOut());
            await o.A.moveNodes(POS_B, { duration: 1600 });
            await s.all(o.A.highlightNodes(SG.V, 'green'), o.B.highlightNodes(SG.V, 'green'));
          },
        },
        {
          say: 'Positions and crossings belong to the picture, not to the graph. A program needs the sets themselves, stored so that they are quick to search.',
          do: (s, o) => show(o.moral),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'adj-list',
      title: 'Adjacency lists',
      scene(s) {
        const g = sgGraph(s, 240, 270, POS_B);
        const rows = LIST_TEX.map((t, i) => tl(s, t, 540, 110 + 62 * i, { size: 36 }));
        const info = (str) => note(s, str, 540, 475, { width: 380, color: C.ink });
        const infos = [
          info(`Every edge sits in two lists: $${SG_TOTAL} = 2|E|$ entries.`),
          info(`Neighbors of $v$: read its list, $\\deg(v)$ steps.`),
          info(`Is $${texEdge(LIST_ASK)}$ an edge? Scan the list of $${LIST_ASK[0]}$: ${LIST_ASK_HAS ? 'found' : 'no'} $${LIST_ASK[1]}$.`),
        ];
        return { g, rows, infos };
      },
      steps: [
        {
          say: 'In the adjacency list representation, every vertex keeps a list of its neighbors. Vertex one is adjacent to two, three and four.',
          do: async (s, o) => {
            await s.all(o.rows[0].write(), o.g.highlightNodes('1', 'blue'), o.g.highlightNodes(SG_LIST[0], 'yellow'));
            await o.g.clear();
            await s.stagger(o.rows.slice(1).map((r) => () => r.write()), 300);
          },
        },
        {
          say: 'The graph is undirected, so three is in the list of one exactly when one is in the list of three. Every edge appears twice, and the lists hold twice the number of edges.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges([LIST_EDGE], 'blue'), s.ring([o.rows[0], `n${LIST_EDGE[1]}`], { color: 'blue' }), s.ring([o.rows[2], `n${LIST_EDGE[0]}`], { color: 'blue' }));
            await show(o.infos[0]);
          },
        },
        {
          say: 'Listing the neighbors of a vertex is fast: read its list, in time proportional to its degree. Vertex two has three neighbors.',
          do: async (s, o) => {
            await o.infos[0].fadeOut();
            await s.all(o.g.clear(), s.surround(o.rows[1], { color: C.green }), o.g.highlightNodes(SG_LIST[1], 'green'));
            await show(o.infos[1]);
          },
        },
        {
          say: 'To test whether $\\{3, 4\\}${three four} is an edge, scan the list of three. Four is not there, so it is not an edge; the scan can take as long as the degree.',
          do: async (s, o) => {
            await o.infos[1].fadeOut();
            await s.all(s.surround(o.rows[2], { color: C.yellow }), o.g.highlightNodes(LIST_ASK, 'yellow'));
            await show(o.infos[2]);
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'adj-matrix',
      title: 'The adjacency matrix',
      scene(s) {
        const g = sgGraph(s, 220, 270, POS_B);
        const m = s.matrix(SG_M, { x: 700, y: 280, size: 34, visible: false });
        const rowL = SG.V.map((v, i) => {
          const b = m.cellBox(i, 0);
          return tc(s, v, b.x - 45, b.cy, { size: 30, color: C.muted });
        });
        const colL = SG.V.map((v, j) => {
          const b = m.cellBox(0, j);
          return tc(s, v, b.cx, b.y - 40, { size: 30, color: C.muted });
        });
        const info = (tex, color = C.ink) => tc(s, tex, 480, 530, { size: 32, color });
        const infos = [
          info(`M_{${M_EDGE[0] + 1}${M_EDGE[1] + 1}} = M_{${M_EDGE[1] + 1}${M_EDGE[0] + 1}} = 1 \\iff ${texEdge([M_EDGE[0] + 1, M_EDGE[1] + 1])} \\in E`, C.blue),
          info('M_{ij} = M_{ji}, \\quad M_{ii} = 0'),
          info(`\\text{row ${M_ROW + 1}: } ${SG_M[M_ROW].join(' + ')} = ${deg(SG, SG.V[M_ROW])} = \\deg(${SG.V[M_ROW]})`, C.green),
        ];
        const table = tc(
          s,
          '\\begin{array}{lcc} & \\text{matrix} & \\text{lists} \\\\ \\hline \\{u, v\\} \\in E? & 1 & \\deg(u) \\\\ \\text{neighbors} & n & \\deg(v) \\\\ \\text{space} & n^2 & n + 2|E| \\end{array}',
          480,
          280,
          { size: 38 },
        );
        return { g, m, rowL, colL, infos, table };
      },
      steps: [
        {
          say: 'Number the vertices one to five and make a five by five grid. Entry $M_{ij}${M i j} is one when $\\{i, j\\}${i j} is an edge, and zero otherwise.',
          do: async (s, o) => {
            await s.all(show(o.m), ...o.rowL.map(show), ...o.colL.map(show));
            await s.all(o.m.highlightCell(...M_EDGE, C.blue), o.m.highlightCell(M_EDGE[1], M_EDGE[0], C.blue), o.g.highlightEdges([[String(M_EDGE[0] + 1), String(M_EDGE[1] + 1)]], 'blue'));
            await show(o.infos[0]);
          },
        },
        {
          say: 'The edge $\\{i, j\\}${i j} is the edge $\\{j, i\\}${j i}, so the matrix is symmetric across its diagonal. And the diagonal is all zeros, because there are no self-loops.',
          do: async (s, o) => {
            await s.all(o.m.clearHighlights(), o.g.clear(), o.infos[0].fadeOut());
            await s.all(...SG.V.map((_, i) => o.m.highlightCell(i, i, C.yellow)), show(o.infos[1]));
          },
        },
        {
          say: 'Testing for an edge is one lookup, in constant time. Listing the neighbors of a vertex means scanning its whole row, $n${n} steps, and the row sums to the degree.',
          do: async (s, o) => {
            await s.all(o.m.clearHighlights(), o.infos[1].fadeOut());
            await s.all(o.m.highlightRow(M_ROW, C.green), o.g.highlightNodes(SG.V[M_ROW], 'green'), o.g.highlightNodes(SG_LIST[M_ROW], 'yellow'), show(o.infos[2]));
          },
        },
        {
          say: 'So the matrix answers edge tests fastest but always stores $n^2${n squared} entries. Lists store only twice the number of edges, which wins for big sparse networks.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), o.infos[2].fadeOut(), o.m.fadeOut(), ...o.rowL.map((t) => t.fadeOut()), ...o.colL.map((t) => t.fadeOut()));
            await o.table.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-matrix',
      kind: 'workout',
      title: 'Edges from a matrix',
      say: 'Grab paper. Read the degrees off the rows first.',
      ...matItem(MAT_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const n = rand.pick([5, 6]);
          const V = Array.from({ length: n }, (_, i) => i + 1);
          const E = allPairs(V).filter(() => rand.int(0, 99) < 45);
          const G = mk(V, E);
          if (E.length >= n && E.length <= 2 * n - 1 && G.V.every((v) => deg(G, v) > 0)) return matItem({ n, E });
        }
        return matItem(MAT_FIXED);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-handshake',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two big ideas into your own words.',
      prompt: 'Explain why every graph has an even number of vertices of odd degree. Then explain when you would store a graph as an adjacency matrix and when as adjacency lists.',
      points: [
        'Each edge adds $1$ to the degree of both endpoints, so the total degree is $2|E|$, an even number (the handshake theorem).',
        'The even-degree vertices contribute an even amount, so the odd degrees must also sum to an even number, which needs an even count of odd terms.',
        'A matrix answers "is $\\{u, v\\}$ an edge?" with one lookup but always uses $n^2$ entries, and listing neighbors scans a whole row.',
        'Lists use space for $n + 2|E|$ entries and list the neighbors of $v$ in $\\deg(v)$ steps: better for large sparse graphs.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A graph $G = (V, E)$: vertices, and edges that are unordered pairs $\\{u, v\\}$; no loops, no parallel edges.', 85),
          recapItem(s, '• $\\deg(v)$ counts neighbors, and the degrees add up to $2|E|$ (the handshake theorem).', 185),
          recapItem(s, '• $K_n$, $C_n$, $K_{m,n}$ and $Q_n$ have $n(n-1)/2$, $n$, $mn$ and $n \\cdot 2^{n-1}$ edges.', 285),
          recapItem(s, '• The drawing is not the graph: store it as adjacency lists or an adjacency matrix.', 385),
          recapItem(s, 'Next: when two graphs with different names are really the same, isomorphism.', 490, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A graph is a set of vertices and a set of edges, each edge an unordered pair of vertices.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The degree of a vertex counts its neighbors, and the degrees always add up to twice the number of edges.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Complete graphs, cycles, complete bipartite graphs and cubes have names, and edge counts you can derive from the handshake theorem.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A drawing is only a picture. Programs store graphs as adjacency lists or as an adjacency matrix, each fast at different questions.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: two graphs whose vertices have different names, but which are really the same. That is isomorphism.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
