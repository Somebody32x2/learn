/**
 * Lecture 42 · Euler and Hamilton (ldm/PLAN.md). CSE 2400 schedule: Nov 24.
 *
 * Beat design:
 *   every-edge        a cable-inspection robot: an Euler circuit uses every edge once; an Euler trail is the open version
 *   even-degrees      each pass through a vertex pairs an arriving edge with a leaving one, so every degree is even
 *   euler-theorem     connected + all degrees even ⇔ Euler circuit, checked on three small graphs
 *   try-euler         does a drawn graph have an Euler circuit? (four odd vertices; the "you must search" trap)
 *   first-circuit     start anywhere and keep taking unused edges: with even degrees you can only get stuck at the start
 *   splice            find a circuit in the leftover edges at a shared vertex and splice it in, until every edge is used
 *   euler-trail       exactly two odd vertices: add a temporary edge, take the circuit, remove the edge: a trail odd to odd
 *   wo-euler          circuit, trail or neither for a drawn network (generate)
 *   hamilton          a drone visiting six towers: Hamiltonian cycle and path; every degree 3, so no Euler circuit
 *   no-hamilton       proving there is none: a degree-1 vertex, and K_{2,3} where a cycle must alternate sides
 *   no-test           same degrees, different answers (C_6 vs two triangles); brute force grows like (n − 1)!/2
 *   try-hamilton      two squares sharing a vertex: a Hamiltonian path but no Hamiltonian cycle
 *   explain-euler     why degrees decide Euler circuits but not Hamiltonian cycles
 *   recap             the two tests side by side, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- graph helpers (pure)

const ekey = (u, v) => (u < v ? `${u}|${v}` : `${v}|${u}`);
const hasEdge = (E, u, v) => E.some(([a, b]) => (a === u && b === v) || (a === v && b === u));
const nbrs = (V, E, v) => V.filter((w) => w !== v && hasEdge(E, v, w));
const degree = (E, v) => E.filter(([a, b]) => a === v || b === v).length;
const at = (E, v) => E.filter(([a, b]) => a === v || b === v);
const oddOf = (V, E) => V.filter((v) => degree(E, v) % 2 === 1);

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

/** Is seq a trail (every step an edge, no edge twice)? */
function isTrail(E, seq) {
  const keys = seq.slice(1).map((v, i) => ekey(seq[i], v));
  return seq.slice(1).every((v, i) => hasEdge(E, seq[i], v)) && new Set(keys).size === keys.length;
}
const usesAll = (E, seq) => isTrail(E, seq) && seq.length - 1 === E.length;
const isEulerCircuit = (E, seq) => usesAll(E, seq) && seq[0] === seq.at(-1);
const isEulerTrail = (E, seq) => usesAll(E, seq) && seq[0] !== seq.at(-1);

/** What the degree test says: 'circuit', 'trail' or 'neither' (a connected graph with 0 or 2 odd vertices; edges exist). */
function eulerKind(V, E) {
  if (!E.length || !connected(V, E)) return 'neither';
  const odd = oddOf(V, E).length;
  return odd === 0 ? 'circuit' : odd === 2 ? 'trail' : 'neither';
}

/** Hierholzer's algorithm from `start`, taking neighbours in V order: an Euler circuit or trail when one exists. */
function hierholzer(V, E, start) {
  const used = new Set();
  const stack = [start];
  const out = [];
  while (stack.length) {
    const v = stack.at(-1);
    const w = nbrs(V, E, v).find((x) => !used.has(ekey(v, x)));
    if (w === undefined) out.push(stack.pop());
    else {
      used.add(ekey(v, w));
      stack.push(w);
    }
  }
  return out.reverse();
}

/** Keep taking the first unused edge (V order) from `start` until stuck. */
function greedyFrom(V, E, used, start) {
  const seq = [start];
  for (;;) {
    const v = seq.at(-1);
    const w = nbrs(V, E, v).find((x) => !used.has(ekey(v, x)));
    if (w === undefined) return seq;
    used.add(ekey(v, w));
    seq.push(w);
  }
}

/** The splicing algorithm, recorded round by round: [{ at, loop, merged }]. */
function spliceRounds(V, E, start) {
  const used = new Set();
  let circ = greedyFrom(V, E, used, start);
  const rounds = [{ at: start, loop: circ, merged: circ }];
  while (used.size < E.length) {
    const w = circ.find((v) => at(E, v).some(([a, b]) => !used.has(ekey(a, b))));
    const loop = greedyFrom(V, E, used, w);
    const i = circ.indexOf(w);
    circ = [...circ.slice(0, i), ...loop, ...circ.slice(i + 1)];
    rounds.push({ at: w, loop, merged: circ });
  }
  return rounds;
}

function permutations(xs) {
  if (xs.length <= 1) return [xs.slice()];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}
const isPathSeq = (E, seq) => seq.slice(1).every((v, i) => hasEdge(E, seq[i], v));
/** First Hamiltonian cycle (closed, starting at V[0]) by brute force over orderings, or null. */
function hamCycle(V, E) {
  if (V.length < 3) return null;
  const p = permutations(V.slice(1)).find((p) => isPathSeq(E, [V[0], ...p, V[0]]));
  return p ? [V[0], ...p, V[0]] : null;
}
/** First Hamiltonian path (optionally from a given vertex) by brute force, or null. */
function hamPath(V, E, from) {
  const starts = from === undefined ? V : [from];
  for (const s of starts) {
    const p = permutations(V.filter((v) => v !== s)).find((p) => isPathSeq(E, [s, ...p]));
    if (p) return [s, ...p];
  }
  return null;
}

const angle = (seq) => `\\langle ${seq.join(', ')} \\rangle`;
const setTex = (xs) => `\\{${xs.join(', ')}\\}`;
const edgeTex = ([a, b]) => `\\{${a}, ${b}\\}`;
const seqPairs = (seq) => seq.slice(1).map((v, i) => [seq[i], v]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const must = (cond, what) => {
  if (!cond) throw new Error(`euler-hamilton: ${what}`);
};
const K = (xs) => xs.flatMap((u, i) => xs.slice(i + 1).map((v) => [u, v]));

// ---------------------------------------------------------------- data

// every-edge, even-degrees: the cable graph (hexagon plus an inner triangle)
const E1_V = ['a', 'b', 'c', 'd', 'e', 'f'];
const E1_POS = { a: [-100, -170], b: [100, -170], c: [200, 0], d: [100, 170], e: [-100, 170], f: [-200, 0] };
const E1_E = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'a'], ['b', 'd'], ['d', 'f'], ['f', 'b']];
const E1_C = hierholzer(E1_V, E1_E, 'a');
must(E1_E.length === 9 && isEulerCircuit(E1_E, E1_C), 'E1 Euler circuit through 9 edges');
must(oddOf(E1_V, E1_E).length === 0 && degree(E1_E, 'b') === 4, 'E1 all even, deg b = 4');
/** The passes through b: [arriving edge, leaving edge] for each interior visit. */
const B_PASSES = E1_C.map((v, i) => [v, i]).filter(([v, i]) => v === 'b' && i > 0 && i < E1_C.length - 1).map(([, i]) => [[E1_C[i - 1], 'b'], ['b', E1_C[i + 1]]]);
const A_ENDS = [[E1_C[0], E1_C[1]], [E1_C.at(-2), E1_C.at(-1)]];
must(B_PASSES.length === 2 && E1_C[0] === 'a', 'b is passed twice');

// euler-theorem panels
const PAN = [
  { x: 185, V: ['p', 'q', 'r', 's'], pos: { p: [-80, -75], q: [80, -75], r: [80, 75], s: [-80, 75] }, E: [['p', 'q'], ['q', 'r'], ['r', 's'], ['s', 'p'], ['p', 'r']] },
  { x: 470, V: ['p', 'q', 'm', 'r', 's'], pos: { p: [-105, -80], q: [-105, 80], m: [0, 0], r: [105, -80], s: [105, 80] }, E: [['p', 'q'], ['q', 'm'], ['m', 'p'], ['m', 'r'], ['r', 's'], ['s', 'm']] },
  {
    x: 765,
    V: ['p', 'q', 'r', 's', 't', 'u'],
    pos: { p: [-120, 0], q: [-50, -80], r: [-50, 80], s: [50, -80], t: [50, 80], u: [120, 0] },
    E: [['p', 'q'], ['q', 'r'], ['r', 'p'], ['s', 't'], ['t', 'u'], ['u', 's']],
  },
].map((p) => ({ ...p, odd: oddOf(p.V, p.E), conn: connected(p.V, p.E), kind: eulerKind(p.V, p.E) }));
PAN[1].circuit = hierholzer(PAN[1].V, PAN[1].E, 'm');
must(PAN[0].odd.length === 2 && PAN[0].conn && PAN[1].kind === 'circuit' && isEulerCircuit(PAN[1].E, PAN[1].circuit), 'panels 1, 2');
must(PAN[2].odd.length === 0 && !PAN[2].conn && PAN[2].kind === 'neither', 'panel 3');
const PAN_CAP = [
  `$${PAN[0].odd.join(', ')}$ have odd degree`,
  PAN[1].kind === 'circuit' ? 'connected, all even' : '',
  'even, but two pieces',
];

// try-euler
const TE_V = ['p', 'q', 'r', 's', 't', 'u'];
const TE_POS = { p: [-230, -140], q: [0, -140], r: [230, -140], s: [-230, 140], t: [0, 140], u: [230, 140] };
const TE_E = [['p', 'q'], ['q', 'r'], ['r', 'u'], ['u', 't'], ['t', 's'], ['s', 'p'], ['p', 't'], ['q', 'u']];
const TE_ODD = oddOf(TE_V, TE_E);
const TE_ANSWER = !connected(TE_V, TE_E) ? 'split' : TE_ODD.length ? 'odd' : 'yes';
must(TE_ANSWER === 'odd' && TE_ODD.length === 4, 'try-euler: four odd vertices');

// first-circuit, splice: a square with a triangle on each top corner
const E3_V = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const E3_POS = { b: [-110, -60], c: [110, -60], a: [-110, 110], d: [110, 110], e: [-300, -130], f: [-300, 50], g: [300, -130], h: [300, 50] };
const E3_E = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a'], ['b', 'e'], ['e', 'f'], ['f', 'b'], ['c', 'g'], ['g', 'h'], ['h', 'c']];
const ROUNDS = spliceRounds(E3_V, E3_E, 'a');
must(oddOf(E3_V, E3_E).length === 0 && connected(E3_V, E3_E), 'E3 is Eulerian');
must(ROUNDS.length === 3 && same(ROUNDS[0].loop, ['a', 'b', 'c', 'd', 'a']), 'first circuit a, b, c, d, a');
must(ROUNDS[1].at === 'b' && ROUNDS[2].at === 'c' && isEulerCircuit(E3_E, ROUNDS[2].merged), 'splice at b, then c');

// euler-trail: a hexagon with a spoke path through the middle
const T_V = ['p', 'q', 'r', 's', 't', 'u', 'x'];
const T_POS = { p: [-200, 0], q: [-100, -170], r: [100, -170], s: [200, 0], t: [100, 170], u: [-100, 170], x: [0, 0] };
const T_E = [['p', 'q'], ['q', 'r'], ['r', 's'], ['s', 't'], ['t', 'u'], ['u', 'p'], ['p', 'x'], ['x', 's']];
const T_ODD = oddOf(T_V, T_E);
const T_TRAIL = hierholzer(T_V, T_E, 's');
const T_CIRC = [...T_TRAIL, 's'];
must(same(T_ODD, ['p', 's']) && !hasEdge(T_E, 'p', 's'), 'odd vertices p, s, not adjacent');
must(isEulerTrail(T_E, T_TRAIL) && T_TRAIL.at(-1) === 'p' && isEulerCircuit([...T_E, ['p', 's']], T_CIRC), 'trail s → p, circuit with the temporary edge');

// wo-euler: six routers on a 2 × 3 grid
const GRID_V = ['a', 'b', 'c', 'd', 'e', 'f'];
const GRID_POS = { a: [-250, -150], b: [0, -150], c: [250, -150], d: [-250, 150], e: [0, 150], f: [250, 150] };
const GRID_MENU = [['a', 'b'], ['b', 'c'], ['d', 'e'], ['e', 'f'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['a', 'e'], ['b', 'd'], ['b', 'f'], ['c', 'e']];
const SPLITS = [
  [['a', 'b'], ['a', 'd'], ['b', 'd'], ['c', 'e'], ['c', 'f'], ['e', 'f']],
  [['a', 'd'], ['a', 'e'], ['d', 'e'], ['b', 'c'], ['b', 'f'], ['c', 'f']],
];
const EULER_CHOICES = [
  { id: 'circuit', label: 'An Euler circuit' },
  { id: 'trail', label: 'An Euler trail, but no Euler circuit' },
  { id: 'neither', label: 'Neither' },
];

function eulerItem(E) {
  const kind = eulerKind(GRID_V, E);
  const odd = oddOf(GRID_V, E);
  const comps = components(GRID_V, E);
  const degList = GRID_V.map((v) => `\\deg ${v} = ${degree(E, v)}`).join(',\\ ');
  const route = kind === 'circuit' ? hierholzer(GRID_V, E, GRID_V[0]) : kind === 'trail' ? hierholzer(GRID_V, E, odd[0]) : null;
  const verdict = {
    circuit: `Connected with every degree even, so $G$ has an Euler circuit, for example $${route ? angle(route) : ''}$. It has no Euler trail: a trail through every edge would need exactly two odd vertices.`,
    trail: `Connected with exactly two odd vertices, $${odd.join('$ and $')}$, so $G$ has an Euler trail from one to the other, for example $${route ? angle(route) : ''}$. No Euler circuit: odd degrees rule it out.`,
    neither: !connected(GRID_V, E)
      ? `Every degree is even, but $G$ falls into the components $${comps.map(setTex).join('$ and $')}$: no route can cross between them, so neither exists.`
      : `$G$ has ${odd.length} vertices of odd degree ($${odd.join(', ')}$). A circuit needs none and a trail needs exactly two, so neither exists.`,
  }[kind];
  return {
    prompt: `The figure shows a network $G$ of six routers with ${E.length} links: $${E.map(edgeTex).join(',\\ ')}$. An inspector wants to cross every link exactly once. Which does $G$ have?`,
    answer: { type: 'choice', value: kind },
    choices: EULER_CHOICES.map((c) => ({
      ...c,
      why: {
        circuit: kind === 'circuit' ? 'Yes: connected, and every degree is even.' : odd.length ? `$${odd.join(', ')}$ have odd degree, so there is no Euler circuit.` : 'Every degree is even, but the graph is not connected.',
        trail: kind === 'trail' ? `Yes: exactly two odd vertices, $${odd.join('$ and $')}$, where the trail starts and ends.` : kind === 'circuit' ? 'With no odd vertex, the route closes up: that is a circuit, and an Euler trail must be open.' : odd.length ? `A trail needs exactly two odd vertices; there are ${odd.length}.` : 'A trail cannot cross between components either.',
        neither: kind === 'neither' ? 'Right: the test fails for both.' : 'The test passes for one of them: count the odd degrees and check connectivity.',
      }[c.id],
    })),
    figure: (s) => s.graph({ x: 480, y: 330, nodes: GRID_POS, edges: E, nodeR: 44, size: 52 }),
    hints: ['Write down every degree and count the odd ones.', 'Zero odd vertices and connected: circuit. Exactly two and connected: trail. Anything else: neither.'],
    solution: [`Degrees: $${degList}$.`, verdict],
  };
}
const WO_FIXED = [['a', 'b'], ['b', 'c'], ['d', 'e'], ['e', 'f'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['b', 'd']];
must(eulerKind(GRID_V, WO_FIXED) === 'trail', 'fixed workout has a trail');

// hamilton: six relay towers (a triangular prism)
const H_V = ['a', 'b', 'c', 'd', 'e', 'f'];
const H_POS = { a: [0, -190], b: [-220, 150], c: [220, 150], d: [0, -60], e: [-85, 70], f: [85, 70] };
const H_E = [['a', 'b'], ['b', 'c'], ['c', 'a'], ['d', 'e'], ['e', 'f'], ['f', 'd'], ['a', 'd'], ['b', 'e'], ['c', 'f']];
const H_CYC = hamCycle(H_V, H_E);
const H_PATH = H_CYC.slice(0, -1);
must(same(H_CYC, ['a', 'b', 'c', 'f', 'e', 'd', 'a']), 'prism Hamiltonian cycle a, b, c, f, e, d, a');
must(H_V.every((v) => degree(H_E, v) === 3) && eulerKind(H_V, H_E) === 'neither', 'prism: all degree 3');

// no-hamilton: a square with a leaf, and K_{2,3}
const L_V = ['p', 'q', 'r', 's', 't'];
const L_POS = { p: [-160, -90], q: [20, -90], r: [20, 90], s: [-160, 90], t: [160, -90] };
const L_E = [['p', 'q'], ['q', 'r'], ['r', 's'], ['s', 'p'], ['q', 't']];
const L_CYC = hamCycle(L_V, L_E);
const L_PATH = hamPath(L_V, L_E, 't');
const KB_TOP = ['a', 'b'];
const KB_BOT = ['c', 'd', 'e'];
const KB_V = [...KB_TOP, ...KB_BOT];
const KB_POS = { a: [-90, -90], b: [90, -90], c: [-170, 90], d: [0, 90], e: [170, 90] };
const KB_E = KB_TOP.flatMap((u) => KB_BOT.map((v) => [u, v]));
const KB_CYC = hamCycle(KB_V, KB_E);
const KB_PATH = hamPath(KB_V, KB_E, 'c');
must(L_CYC === null && degree(L_E, 't') === 1 && L_PATH !== null, 'leaf: path, no cycle');
must(KB_CYC === null && same(KB_PATH, ['c', 'a', 'd', 'b', 'e']), 'K23: path c, a, d, b, e; no cycle');

// no-test: C_6 versus two triangles
const SIX = ['1', '2', '3', '4', '5', '6'];
const HEX_POS = Object.fromEntries(SIX.map((v, i) => [v, [Math.round(130 * Math.cos((Math.PI / 3) * i - Math.PI / 2)), Math.round(115 * Math.sin((Math.PI / 3) * i - Math.PI / 2))]]));
const HEX_E = SIX.map((v, i) => [v, SIX[(i + 1) % 6]]);
const TRI_POS = { 1: [-170, 90], 2: [-50, 90], 3: [-110, -90], 4: [50, 90], 5: [170, 90], 6: [110, -90] };
const TRI_E = [['1', '2'], ['2', '3'], ['3', '1'], ['4', '5'], ['5', '6'], ['6', '4']];
const HEX_CYC = hamCycle(SIX, HEX_E);
must(SIX.every((v) => degree(HEX_E, v) === 2 && degree(TRI_E, v) === 2), 'same degrees');
must(HEX_CYC !== null && hamPath(SIX, TRI_E) === null, 'hexagon Hamiltonian, triangles not even a path');
const fact = (n) => (n <= 1 ? 1n : BigInt(n) * fact(n - 1));
const cycles = (n) => fact(n - 1) / 2n;
const sci = (b) => {
  const s = b.toString();
  if (s.length <= 6) return s.length > 3 ? `${s.slice(0, -3)}\\,${s.slice(-3)}` : s;
  return `${s[0]}.${s[1]} \\times 10^{${s.length - 1}}`;
};
const NS = [6, 10, 20];
const COUNT_TEX = `\\begin{array}{c|ccc} n & ${NS.join(' & ')} \\\\ \\hline (n-1)!/2 & ${NS.map((n) => sci(cycles(n))).join(' & ')} \\end{array}`;
must(cycles(6) === 60n && cycles(10) === 181440n, 'cycle counts');

// try-hamilton: two squares sharing m
const TH_V = ['a', 'b', 'c', 'm', 'd', 'e', 'f'];
const TH_POS = { a: [-300, 0], b: [-150, -120], c: [-150, 120], m: [0, 0], d: [150, -120], e: [300, 0], f: [150, 120] };
const TH_E = [['a', 'b'], ['b', 'm'], ['m', 'c'], ['c', 'a'], ['m', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'm']];
const TH_CYC = hamCycle(TH_V, TH_E);
const TH_PATH = hamPath(TH_V, TH_E);
const TH_ANSWER = TH_CYC ? 'both' : TH_PATH ? 'path' : 'neither';
must(TH_ANSWER === 'path', 'two squares: path only');

// ---------------------------------------------------------------- scene helpers

const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const cap = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const unit = ([x, y]) => {
  const L = Math.hypot(x, y) || 1;
  return [x / L, y / L];
};

const cableGraph = (s, visible) => s.graph({ x: 270, y: 320, nodes: E1_POS, edges: E1_E, visible });
const e3Graph = (s, visible) => s.graph({ x: 480, y: 215, nodes: E3_POS, edges: E3_E, visible });
const fast = { duration: 420, gap: 50 };

// ---------------------------------------------------------------- lecture

export default {
  id: 'euler-hamilton',
  title: 'Euler and Hamilton',
  goals: [
    'Recognize Euler circuits and Euler trails, and decide whether a graph has one from its degrees',
    'Explain why every degree must be even, and find an Euler circuit by splicing circuits together',
    'Recognize Hamiltonian cycles and paths, and find one in a small graph',
    'Argue that a graph has no Hamiltonian cycle, and explain why no degree test exists for it',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'every-edge',
      title: 'Every link exactly once',
      scene(s) {
        const g = cableGraph(s, false);
        const l1 = note(s, 'Euler circuit: a circuit that uses every edge', 530, 110, { width: 380, color: C.blue });
        const t1 = tl(s, angle(E1_C), 530, 200, { size: 32, color: C.blue });
        const l2 = note(s, `${E1_E.length} edges, each used once; every vertex reached`, 530, 280, { width: 380 });
        const l3 = note(s, 'Euler trail: an open trail that uses every edge', 530, 400, { width: 380, color: C.orange });
        return { g, l1, t1, l2, l3 };
      },
      steps: [
        {
          say: 'A robot inspects the cables between six racks in a data centre. It wants to run along every cable exactly once and finish where it started.',
          do: (s, o) => o.g.build(),
        },
        {
          say: 'Such a route is an Euler circuit: a circuit that uses every edge of the graph. Here is one, starting at $a${a}.',
          do: async (s, o) => {
            await s.all(o.l1.fadeIn(), o.t1.write());
            await o.g.walk(E1_C, { color: 'blue', ...fast });
          },
        },
        {
          say: 'A circuit never repeats an edge, so each of the nine cables is used exactly once, and every rack is visited on the way.',
          do: (s, o) => o.l2.fadeIn(),
        },
        {
          say: 'If the robot may finish somewhere else, the open version is an Euler trail: an open trail that uses every edge.',
          do: (s, o) => o.l3.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'even-degrees',
      title: 'Why every degree must be even',
      scene(s) {
        const g = s.graph({ x: 306, y: 320, nodes: E1_POS, edges: E1_E });
        const l1 = note(s, 'each pass: one edge in, one edge out', 585, 110, { width: 335, color: C.ink });
        const l2 = note(s, 'at the start: first edge out, last edge in', 585, 210, { width: 335, color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'If there is an Euler circuit',
          x: 752,
          y: 415,
          width: 336,
          body: 'then $G$ is connected and every vertex has even degree.',
          visible: false,
        });
        return { g, l1, l2, card };
      },
      steps: [
        {
          say: 'Follow the circuit and watch vertex $b${b}. Each time the robot passes through, it arrives on one edge and leaves on another.',
          do: async (s, o) => {
            await s.all(o.g.highlightNodes('b', 'yellow'), o.l1.fadeIn());
            for (const [pass, color] of B_PASSES.map((p, i) => [p, ['teal', 'orange'][i]])) await o.g.highlightEdges(pass, color);
          },
        },
        {
          say: 'So the edges at $b${b} come in pairs, and its degree is even. At the start, the first edge out pairs with the last edge back in.',
          do: async (s, o) => {
            await s.all(o.g.highlightEdges(A_ENDS, 'green'), o.g.highlightNodes('a', 'green'), o.l2.fadeIn());
            await s.stagger(E1_V.map((v) => () => o.g.note(v, String(degree(E1_E, v)), { dir: unit(E1_POS[v]), color: 'muted' })), 120);
          },
        },
        {
          say: 'If some vertex has odd degree, one of its edges is left without a partner, and no Euler circuit exists. A disconnected graph has none either: no route crosses between its pieces.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'euler-theorem',
      title: 'A complete test',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Euler circuits',
          y: 110,
          width: 860,
          body: 'A graph $G$ has an Euler circuit **if and only if** $G$ is connected and every vertex has even degree.',
          visible: false,
        });
        const gs = PAN.map((p) => s.graph({ x: p.x, y: 300, nodes: p.pos, edges: p.E, nodeR: 26, size: 30, visible: false }));
        const caps = PAN.map((p, i) => cap(s, PAN_CAP[i], p.x, 435, { color: p.kind === 'circuit' ? C.green : C.red }));
        const verdicts = PAN.map((p) => s.stamp(p.kind === 'circuit' ? 'circuit' : 'none', { x: p.x, y: 510, color: p.kind === 'circuit' ? 'green' : 'red', size: 30 }));
        return { card, gs, caps, verdicts };
      },
      steps: [
        {
          say: 'The converse is true too, and together they make a complete test: a graph has an Euler circuit exactly when it is connected and every degree is even.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Try it on three graphs. The first has two vertices of degree three, so it has no Euler circuit.',
          do: async (s, o) => {
            await o.gs[0].build({ gap: 60, edgeGap: 60 });
            await s.all(o.gs[0].highlightNodes(PAN[0].odd, 'red'), o.caps[0].fadeIn());
            await o.verdicts[0].slam();
          },
        },
        {
          say: 'In the second, every degree is even and the graph is connected, so a circuit exists, and here it is.',
          do: async (s, o) => {
            await o.gs[1].build({ gap: 60, edgeGap: 60 });
            await s.all(o.gs[1].walk(PAN[1].circuit, { color: 'green', duration: 380, gap: 40 }), o.caps[1].fadeIn());
            await o.verdicts[1].slam();
          },
        },
        {
          say: 'Every degree in the third is two, but it comes in two pieces, so it fails too.',
          do: async (s, o) => {
            await o.gs[2].build({ gap: 60, edgeGap: 60 });
            await o.caps[2].fadeIn();
            await o.verdicts[2].slam();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-euler',
      kind: 'try',
      title: 'Is there an Euler circuit?',
      say: 'Your turn. You should not need to trace a single route.',
      figure: (s) => s.graph({ x: 480, y: 330, nodes: TE_POS, edges: TE_E, nodeR: 44, size: 52 }),
      prompt: `A street sweeper must cover every street of the map shown exactly once and return to the depot. The streets: $${TE_E.map(edgeTex).join(',\\ ')}$. Does the graph have an Euler circuit?`,
      answer: { type: 'choice', value: TE_ANSWER },
      choices: [
        { id: 'yes', label: 'Yes', why: `Count degrees first: $${TE_ODD.join(', ')}$ each have degree $3$.` },
        { id: 'odd', label: 'No: some vertex has odd degree', why: `Right: $${TE_ODD.join(', ')}$ have degree $3$, and an Euler circuit needs every degree even.` },
        { id: 'split', label: 'No: the graph is not connected', why: 'Every vertex can reach every other here; the obstacle is elsewhere.' },
        { id: 'search', label: 'Cannot tell without trying every route', why: 'The degree test settles it with no search at all: connected and all degrees even, or not.' },
      ],
      hint: 'Write the degree next to each vertex.',
      solution: [
        `Degrees: ${TE_V.map((v) => `$\\deg ${v} = ${degree(TE_E, v)}$`).join(', ')}.`,
        `${TE_ODD.length} vertices ($${TE_ODD.join(', ')}$) have odd degree, so there is no Euler circuit, however the sweeper tries. (With ${TE_ODD.length} odd vertices there is no Euler trail either.)`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'first-circuit',
      title: 'Finding a circuit',
      scene(s) {
        const g = e3Graph(s, false);
        const l1 = note(s, 'rule: leave by any unused edge', 70, 405, { color: C.ink });
        const t1 = tl(s, `C = ${angle(ROUNDS[0].loop)}`, 70, 470, { color: C.blue });
        const l2 = s.text('elsewhere, an odd number are used on arrival: one is free', { x: 70, y: 535, size: 30, anchor: [0, 0.5], color: C.muted, visible: false });
        return { g, l1, t1, l2 };
      },
      steps: [
        {
          say: 'The test says yes for this graph. But how do you find the circuit? Start anywhere, and keep leaving by an edge you have not used.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 60 });
            await o.l1.fadeIn();
          },
        },
        {
          say: 'From $a${a}, take the first free edge each time: to $b${b}, $c${c}, $d${d}, and back to $a${a}, where no unused edge is left.',
          do: async (s, o) => {
            await o.g.walk(ROUNDS[0].loop, { color: 'blue', duration: 600, gap: 100 });
            await o.t1.write();
          },
        },
        {
          say: 'Could you get stuck anywhere but the start? Arriving at another vertex, you have used an odd number of its edges. Its degree is even, so one is still free.',
          do: (s, o) => o.l2.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'splice',
      title: 'Splice in the leftovers',
      scene(s) {
        const g = e3Graph(s, true);
        g.highlightEdges(seqPairs(ROUNDS[0].loop), 'blue');
        g.highlightNodes(ROUNDS[0].loop, 'blue');
        const t1 = tl(s, `C = ${angle(ROUNDS[0].loop)}`, 70, 410, { color: C.blue, visible: true });
        const t2 = tl(s, `C' = ${angle(ROUNDS[1].loop)}`, 600, 410, { color: C.orange });
        const t3 = tl(s, `C = ${angle(ROUNDS[1].merged)}`, 70, 475, { color: C.blue });
        const t4 = tl(s, `C = ${angle(ROUNDS[2].merged)}`, 70, 540, { color: C.green, size: 34 });
        return { g, t1, t2, t3, t4 };
      },
      steps: [
        {
          say: 'The circuit missed some edges. Vertex $b${b} lies on it and still has free edges, so start a new circuit there, using only edges not yet taken.',
          do: async (s, o) => {
            await o.g.walk(ROUNDS[1].loop, { color: 'orange', duration: 550, gap: 80 });
            await o.t2.write();
          },
        },
        {
          say: 'Splice it in: follow $C${C} to $b${b}, take the detour, then carry on along $C${C}. That is one longer circuit.',
          do: async (s, o) => {
            await s.ring(o.t2, { color: 'orange' });
            await o.t3.write();
          },
        },
        {
          say: 'Repeat at $c${c}, and now every edge is used: an Euler circuit. Because the graph is connected, a vertex like $b${b} or $c${c} exists until the job is done.',
          do: async (s, o) => {
            await o.g.clear();
            await o.t4.write();
            await o.g.walk(ROUNDS[2].merged, { color: 'green', ...fast });
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'euler-trail',
      title: 'Euler trails: two odd vertices',
      scene(s) {
        const g = s.graph({ x: 270, y: 320, nodes: T_POS, edges: T_E, visible: false });
        const l1 = note(s, `odd degree: only $${T_ODD.join('$ and $')}$`, 530, 95, { color: C.red });
        const l2 = note(s, 'temporary edge: all even', 530, 155, { color: C.yellow });
        const t2 = tl(s, angle(T_CIRC), 530, 210, { size: 30, color: C.orange });
        const l3 = note(s, 'remove it: an Euler trail', 530, 280, { color: C.green });
        const t3 = tl(s, angle(T_TRAIL), 530, 335, { size: 30, color: C.green });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Euler trails',
          x: 725,
          y: 470,
          width: 380,
          body: 'Connected $G$ has one **iff** exactly two degrees are odd.',
          visible: false,
        });
        return { g, l1, l2, t2, l3, t3, card };
      },
      steps: [
        {
          say: 'This network has exactly two vertices of odd degree, $p${p} and $s${s}. An Euler trail exists, and it must start at one of them and end at the other.',
          do: async (s, o) => {
            await o.g.build({ gap: 70, edgeGap: 60 });
            await s.all(o.g.highlightNodes(T_ODD, 'red'), ...T_ODD.map((v) => o.g.note(v, String(degree(T_E, v)), { dir: [T_POS[v][0] < 0 ? -1 : 1, -1], color: 'red' })), o.l1.fadeIn());
          },
        },
        {
          say: 'Here is why. Add a temporary edge between $p${p} and $s${s}. Now every degree is even, so the graph has an Euler circuit.',
          do: async (s, o) => {
            await s.all(o.g.addEdge('p', 's', { bend: 110, color: 'yellow' }), o.l2.fadeIn());
            await o.t2.write();
            await o.g.walk(T_CIRC, { color: 'orange', ...fast });
          },
        },
        {
          say: 'Delete the temporary edge from that circuit, and what remains is an Euler trail of the original graph, from $s${s} to $p${p}.',
          do: async (s, o) => {
            await s.all(o.g.removeEdge('p', 's'), o.g.clear());
            await s.all(o.l3.fadeIn(), o.t3.write());
            await o.g.walk(T_TRAIL, { color: 'green', ...fast });
          },
        },
        {
          say: 'So a connected graph has an Euler trail exactly when it has two vertices of odd degree. With none, the route closes up into a circuit instead.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-euler',
      kind: 'workout',
      title: 'Circuit, trail or neither?',
      say: 'Grab paper. Degrees first, then connectivity, then the verdict.',
      ...eulerItem(WO_FIXED),
      generate(rand) {
        const kind = rand.pick(['circuit', 'trail', 'trail', 'odd', 'split']);
        if (kind === 'split') return eulerItem(rand.pick(SPLITS));
        for (let tries = 0; tries < 400; tries++) {
          const E = rand.shuffle(GRID_MENU).slice(0, rand.int(6, 10));
          const ordered = GRID_MENU.filter((e) => E.includes(e));
          if (!connected(GRID_V, ordered)) continue;
          const k = eulerKind(GRID_V, ordered);
          if ((kind === 'odd' && k === 'neither') || k === kind) return eulerItem(ordered);
        }
        return eulerItem(WO_FIXED);
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'hamilton',
      title: 'Every vertex exactly once',
      scene(s) {
        const g = s.graph({ x: 300, y: 320, nodes: H_POS, edges: H_E, visible: false });
        const l1 = note(s, 'Hamiltonian cycle: a cycle through every vertex', 580, 110, { width: 340, color: C.green });
        const t1 = tl(s, angle(H_CYC), 580, 195, { size: 34, color: C.green });
        const l2 = note(s, 'Hamiltonian path: a path through every vertex', 580, 280, { width: 340, color: C.blue });
        const t2 = tl(s, angle(H_PATH), 580, 365, { size: 34, color: C.blue });
        const l3 = note(s, 'every degree is 3: no Euler circuit', 580, 460, { width: 340, color: C.red });
        return { g, l1, t1, l2, t2, l3 };
      },
      steps: [
        {
          say: 'A drone must visit six relay towers, each exactly once, and return home. Now the vertices matter, not the edges.',
          do: (s, o) => o.g.build(),
        },
        {
          say: 'A Hamiltonian cycle is a cycle that passes through every vertex. Here is one: $a${a}, $b${b}, $c${c}, $f${f}, $e${e}, $d${d}, and back to $a${a}.',
          do: async (s, o) => {
            await s.all(o.l1.fadeIn(), o.t1.write());
            await o.g.walk(H_CYC, { color: 'green', duration: 550, gap: 80 });
          },
        },
        {
          say: 'Drop its last step and you have a Hamiltonian path, a path through every vertex. So a graph with a Hamiltonian cycle always has a Hamiltonian path.',
          do: async (s, o) => {
            await s.all(o.g.clear(), o.l2.fadeIn(), o.t2.write());
            await o.g.walk(H_PATH, { color: 'blue', duration: 550, gap: 80 });
          },
        },
        {
          say: 'Notice the contrast. Every vertex here has degree three, so there is no Euler circuit, yet a Hamiltonian cycle exists. The two questions are different.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.l3.fadeIn(), o.g.highlightNodes(H_V, 'red'));
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'no-hamilton',
      title: 'Proving there is none',
      scene(s) {
        const gl = s.graph({ x: 250, y: 230, nodes: L_POS, edges: L_E, visible: false });
        const gr = s.graph({ x: 700, y: 230, nodes: KB_POS, edges: KB_E, visible: false });
        const cl = cap(s, `$t$ has degree 1: no cycle`, 250, 395, { color: C.red });
        const ml = cap(s, 'a path still exists', 250, 450);
        const pl = tc(s, angle(L_PATH), 250, 510, { size: 34, color: C.blue });
        const cr = cap(s, '2 top, 3 bottom: no cycle', 700, 395, { color: C.red });
        const mr = cap(s, 'a path still exists', 700, 450);
        const pr = tc(s, angle(KB_PATH), 700, 510, { size: 34, color: C.blue });
        return { gl, gr, cl, pl, cr, pr, ml, mr };
      },
      steps: [
        {
          say: 'A cycle enters and leaves every vertex, so it needs two edges at each one. Vertex $t${t} has only one edge, so there is no Hamiltonian cycle.',
          do: async (s, o) => {
            await o.gl.build({ gap: 70, edgeGap: 60 });
            await s.all(o.gl.highlightNodes('t', 'red'), o.cl.fadeIn());
          },
        },
        {
          say: 'A Hamiltonian path can still exist, if it starts at $t${t}.',
          do: async (s, o) => {
            await o.gl.walk(L_PATH, { color: 'blue', duration: 500, gap: 60 });
            await s.all(o.pl.write(), o.ml.fadeIn());
          },
        },
        {
          say: 'In $K_{2,3}${K two three}, every edge joins top to bottom, so a cycle alternates sides and uses as many top vertices as bottom ones. With two on top and three below, no cycle covers all five.',
          do: async (s, o) => {
            await o.gr.build({ gap: 70, edgeGap: 50 });
            await s.all(o.gr.highlightNodes(KB_TOP, 'teal'), o.gr.highlightNodes(KB_BOT, 'orange'), o.cr.fadeIn());
          },
        },
        {
          say: 'A path can alternate too, starting and ending at the bottom, so $K_{2,3}${K two three} has a Hamiltonian path.',
          do: async (s, o) => {
            await o.gr.walk(KB_PATH, { color: 'blue', duration: 500, gap: 60 });
            await s.all(o.pr.write(), o.mr.fadeIn());
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'no-test',
      title: 'No degree test for Hamilton',
      scene(s) {
        const gl = s.graph({ x: 250, y: 200, nodes: HEX_POS, edges: HEX_E, visible: false });
        const gr = s.graph({ x: 690, y: 200, nodes: TRI_POS, edges: TRI_E, visible: false });
        const cl = cap(s, 'Hamiltonian cycle', 250, 370, { color: C.green });
        const cr = cap(s, 'not even a Hamiltonian path', 690, 370, { color: C.red });
        const table = tc(s, COUNT_TEX, 360, 470, { size: 32 });
        const tn = note(s, 'orderings to try', 700, 470, { width: 220 });
        const chk = s.text('checking a proposed cycle is quick; finding one is the hard part', { x: 480, y: 548, size: 30, color: C.ink, visible: false });
        return { gl, gr, cl, cr, table, tn, chk };
      },
      steps: [
        {
          say: 'Same degrees, different answers. In both graphs every vertex has degree two. The hexagon has a Hamiltonian cycle; the two triangles do not even have a Hamiltonian path.',
          do: async (s, o) => {
            await s.all(o.gl.build({ gap: 50, edgeGap: 40 }), o.gr.build({ gap: 50, edgeGap: 40 }));
            await s.all(o.gl.walk(HEX_CYC, { color: 'green', duration: 380, gap: 40 }), o.cl.fadeIn(), o.cr.fadeIn());
          },
        },
        {
          say: 'So no rule based on degrees can decide it, and no fast method is known at all. Brute force tries the orderings: $(n - 1)!/2${n minus one factorial over two} cycles on $n${n} vertices, already astronomical at twenty.',
          do: async (s, o) => {
            await o.table.fadeIn({ shift: [0, 0] });
            await o.tn.fadeIn();
          },
        },
        {
          say: 'Checking a proposed cycle is quick, though: each vertex once, each step an edge. For Euler you count degrees; for Hamilton you search.',
          do: (s, o) => o.chk.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'try-hamilton',
      kind: 'try',
      title: 'Cycle, path or neither?',
      say: 'Your turn. Look for a vertex that every route must pass through.',
      figure: (s) => s.graph({ x: 480, y: 330, nodes: Object.fromEntries(TH_V.map((v) => [v, TH_POS[v].map((c) => c * 1.3)])), edges: TH_E, nodeR: 44, size: 52 }),
      prompt: `Seven servers are linked as shown: $${TH_E.map(edgeTex).join(',\\ ')}$. Which is true?`,
      answer: { type: 'choice', value: TH_ANSWER },
      choices: [
        { id: 'both', label: 'It has a Hamiltonian cycle (and so a Hamiltonian path)', why: 'A cycle through all seven would pass through $m$ twice: once to enter the right square and once to come back.' },
        { id: 'path', label: 'A Hamiltonian path, but no Hamiltonian cycle', why: `Right: for example $${angle(TH_PATH)}$, and a cycle would need to cross $m$ twice.` },
        { id: 'neither', label: 'Neither', why: `There is a path: $${angle(TH_PATH)}$.` },
        { id: 'cycle-only', label: 'A Hamiltonian cycle, but no Hamiltonian path', why: 'Impossible for any graph: drop the last step of a Hamiltonian cycle and you have a Hamiltonian path.' },
      ],
      hint: 'Removing $m$ splits the graph in two. How often must a closed tour cross $m$?',
      solution: [
        'Every route from the left square to the right one goes through $m$. A cycle through all seven vertices must go over and come back, so it would visit $m$ twice: no Hamiltonian cycle.',
        `A path only has to cross once: $${angle(TH_PATH)}$ covers the left square, crosses at $m$, and covers the right one.`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-euler',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, compare the two problems in your own words.',
      prompt: 'Explain why counting degrees decides whether a connected graph has an Euler circuit, and why nothing like it decides whether a graph has a Hamiltonian cycle.',
      points: [
        'Each pass of a circuit through a vertex uses two of its edges (one in, one out), and the start pairs its first and last edges, so every degree must be even; the graph must be connected for one route to reach every edge.',
        'Conversely, with every degree even, walking along unused edges can only get stuck back at the start; leftover circuits are spliced in at shared vertices until every edge is used.',
        'Graphs with the same degrees can differ: the hexagon $C_6$ has a Hamiltonian cycle, two triangles do not, and every vertex has degree 2 in both.',
        'No efficient test for Hamiltonian cycles is known; brute force checks up to $(n-1)!/2$ orderings. Particular arguments (a degree-1 vertex, a cut vertex, unequal sides of $K_{m,n}$) can still rule one out.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Euler circuit: a circuit through every edge. It exists iff the graph is connected and every degree is even.', 95),
          recapItem(s, '• Euler trail: an open trail through every edge. It exists iff the graph is connected with exactly two odd vertices.', 195),
          recapItem(s, '• To find a circuit: walk unused edges until you return, then splice in circuits from shared vertices.', 295),
          recapItem(s, '• Hamiltonian cycle or path: every vertex exactly once. No degree test; argue case by case or search.', 395),
          recapItem(s, 'Next: machines that read strings, one symbol at a time.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'An Euler circuit uses every edge exactly once, and it exists exactly when the graph is connected with every degree even.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'An Euler trail is the open version. It needs exactly two vertices of odd degree, and it runs from one to the other.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To find a circuit, walk along unused edges until you return, then splice in more circuits until every edge is used.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Hamiltonian cycles and paths visit every vertex exactly once. There is no degree test: argue about the particular graph, or search.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time, the last unit begins: machines that read a string one symbol at a time.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
