/**
 * Lecture 37 · Partial orders, strict orders and DAGs (ldm/PLAN.md). CSE 2400 schedule: Nov 17.
 *
 * Beat design:
 *   partial-order   "is a prefix of" on five bit strings: arrow diagram, then reflexive, antisymmetric, transitive → a poset
 *   examples        four relations checked by brute force: ⊆ on permission sets passes; <, "no longer than" and
 *                   "same or next" each fail one property (computed witnesses)
 *   total           0 and 1 are incomparable under prefix; dictionary order lines the strings up in one chain: total
 *   try-partial     select every partial order (reverse ≤ is one; equal file sizes and "x + y even" break antisymmetry)
 *   hasse           divisibility on the divisors of 20: drop the loops, drop the shortcuts, point up, drop the arrowheads
 *   hasse-read      seven modules: an upward path means related, a turn means incomparable; minimal and maximal
 *                   elements, and an isolated element that is both
 *   strict          strict orders: anti-reflexive and transitive; <, proper subset, proper prefix; antisymmetric for free
 *   wo-minmax       minimal or maximal elements of divisibility on a set of integers (generate)
 *   dags            build tasks as a digraph; a circular requirement is a cycle; DAG = no cycles
 *   dag-order       transitive closure G⁺ adds the implied requirements; G acyclic ⟺ G⁺ strict; sources minimal,
 *                   sinks maximal; a DAG is a strict order only if it is already transitive
 *   try-dag         a drawn digraph: has a cycle, acyclic but not a strict order, or a strict order
 *   topo-sort       remove a vertex of in-degree 0 again and again; the order fills a tape; how many sorts exist
 *   wo-topo         give a topological sort of a random DAG (generate; every valid order accepted)
 *   explain-topo    why a cycle forbids a topological sort, and why removing sources always works on a DAG
 *   recap           the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';
import { grid } from './_predicate-lib.js';

// ---------------------------------------------------------------- data (pure)

const expect = (cond, msg) => {
  if (!cond) throw new Error(`orders: ${msg}`);
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const texList = (xs) => `\\{${xs.join(', ')}\\}`;
const tt = (w) => (w ? `\\mathtt{${w}}` : '\\lambda');
const lab = (w) => w || '\\lambda';
const words = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// Property checks by brute force on a finite domain: each returns a witness of failure, or null.
function reflFail(A, R) {
  for (const x of A) if (!R(x, x)) return [x];
  return null;
}
function antiFail(A, R) {
  for (const x of A) for (const y of A) if (x !== y && R(x, y) && R(y, x)) return [x, y];
  return null;
}
function transFail(A, R) {
  for (const x of A) for (const y of A) for (const z of A) if (R(x, y) && R(y, z) && !R(x, z)) return [x, y, z];
  return null;
}
const isPartial = (A, R) => !reflFail(A, R) && !antiFail(A, R) && !transFail(A, R);

// partial-order: "is a prefix of" on five bit strings (circle order of the arrow diagram)
const STR = ['', '0', '01', '011', '1'];
const isPrefix = (x, y) => y.startsWith(x);
const PREFIX_EDGES = STR.flatMap((x, i) => STR.flatMap((y, j) => (i !== j && isPrefix(x, y) ? [[i, j]] : [])));
expect(isPartial(STR, isPrefix), 'prefix is a partial order');
const ANTI_EX = PREFIX_EDGES.find(([i]) => STR[i] !== '');
const TRANS_EX = (() => {
  for (const [i, j] of PREFIX_EDGES) for (const [j2, k] of PREFIX_EDGES) if (j === j2 && i !== k) return [i, j, k];
  return null;
})();
expect(TRANS_EX && PREFIX_EDGES.some(([a, b]) => a === TRANS_EX[0] && b === TRANS_EX[2]), 'a transitive triple');
expect(STR[TRANS_EX[0]] === '' && STR[TRANS_EX[1]] === '0' && STR[TRANS_EX[2]] === '01', 'narrated triple λ, 0, 01');

// examples: four relations, three properties
const PERMS = ['', 'r', 'w', 'x', 'rw', 'rx', 'wx', 'rwx'];
const BITS2 = ['', '0', '1', '00', '01', '10', '11'];
const OK_TEX = '\\col{green}{\\checkmark}';
const NO_TEX = '\\col{red}{\\times}';
const EX = [
  { tex: 'A \\subseteq B', dom: PERMS, R: (a, b) => [...a].every((c) => b.includes(c)), on: 'on the subsets of $\\{r, w, x\\}$: file permissions' },
  { tex: 'x < y', dom: range(0, 5), R: (x, y) => x < y, on: 'on $\\{0, 1, \\ldots, 5\\}$' },
  { tex: '|x| \\le |y|', dom: BITS2, R: (x, y) => x.length <= y.length, on: 'on bit strings of length at most 2' },
  { tex: 'y \\in \\{x, x + 1\\}', dom: range(0, 5), R: (x, y) => y === x || y === x + 1, on: 'on $\\{0, 1, \\ldots, 5\\}$' },
].map((r) => {
  const fails = [reflFail(r.dom, r.R), antiFail(r.dom, r.R), transFail(r.dom, r.R)];
  return { ...r, fails, ok: fails.map((f) => !f) };
});
expect(EX[0].ok.every(Boolean), 'subset passes');
expect(!EX[1].ok[0] && EX[1].ok[1] && EX[1].ok[2] && EX[1].fails[0][0] === 0, '< fails reflexive at 0');
expect(EX[2].ok[0] && !EX[2].ok[1] && EX[2].ok[2] && EX[2].fails[1].join() === '0,1', 'length fails antisymmetry at 0, 1');
expect(EX[3].ok[0] && EX[3].ok[1] && !EX[3].ok[2] && EX[3].fails[2].join() === '0,1,2', 'same-or-next fails transitivity at 0, 1, 2');
const EX_VERDICT = [
  'All three hold: a partial order.',
  `$${EX[1].fails[0][0]} < ${EX[1].fails[0][0]}$ is false: not reflexive.`,
  (() => {
    const [x, y] = EX[2].fails[1];
    return `$|${tt(x)}| \\le |${tt(y)}|$ and $|${tt(y)}| \\le |${tt(x)}|$, but $${tt(x)} \\ne ${tt(y)}$: not antisymmetric.`;
  })(),
  (() => {
    const [x, y, z] = EX[3].fails[2];
    return `$${x}$ is related to $${y}$ and $${y}$ to $${z}$, but $${x}$ is not related to $${z}$: not transitive.`;
  })(),
];

// total: comparability under prefix, and dictionary order
const INC_PAIRS = STR.flatMap((x, i) => STR.slice(i + 1).flatMap((y) => (!isPrefix(x, y) && !isPrefix(y, x) ? [[x, y]] : [])));
expect(INC_PAIRS.length === 3 && INC_PAIRS[0].join() === '0,1', 'three incomparable pairs, the first 0 and 1');
const DICT = [...STR].sort();
const dictLeq = (x, y) => x <= y;
expect(isPartial(STR, dictLeq) && STR.every((x) => STR.every((y) => dictLeq(x, y) || dictLeq(y, x))), 'dictionary order is total');

// try-partial
const divides = (x, y) => y % x === 0;
const FILES = [
  { name: 'a', kb: 4 },
  { name: 'b', kb: 16 },
  { name: 'c', kb: 4 },
];
const TP = [
  { id: 'a', label: '$x \\preceq y$ when $x$ divides $y$, on $\\{2, 3, 4, 8, 12\\}$', dom: [2, 3, 4, 8, 12], R: divides },
  { id: 'b', label: '$x \\preceq y$ when $x \\ge y$, on $\\mathbb{Z}$', dom: range(-5, 5), R: (x, y) => x >= y },
  { id: 'c', label: `three files of ${FILES.map((f) => f.kb).join(', ')} KB, with $f \\preceq g$ when $f$ is no larger than $g$`, dom: FILES, R: (f, g) => f.kb <= g.kb },
  { id: 'd', label: '$x \\preceq y$ when $x + y$ is even, on $\\{1, 2, \\ldots, 6\\}$', dom: range(1, 6), R: (x, y) => (x + y) % 2 === 0 },
].map((c) => ({ ...c, po: isPartial(c.dom, c.R), anti: antiFail(c.dom, c.R) }));
const TP_ANSWER = TP.filter((c) => c.po).map((c) => c.id);
expect(TP_ANSWER.join() === 'a,b', 'try-partial answers a and b');
const TP_FILE = TP[2].anti;
const TP_EVEN = TP[3].anti;

// hasse: divisibility on the divisors of 20, drawn on the (power of 2, power of 5) lattice
const D20 = range(1, 20).filter((d) => 20 % d === 0);
const vexp = (n, p) => (n % p === 0 ? 1 + vexp(n / p, p) : 0);
const HPOS = Object.fromEntries(D20.map((d) => [String(d), [(vexp(d, 5) - vexp(d, 2) + 0.5) * 120, -(vexp(d, 2) + vexp(d, 5)) * 105]]));
const STRICT_DIV = D20.flatMap((x) => D20.flatMap((y) => (x !== y && divides(x, y) ? [[x, y]] : [])));
const covers = (A, lt) => A.flatMap((x) => A.flatMap((y) => (lt(x, y) && !A.some((z) => lt(x, z) && lt(z, y)) ? [[x, y]] : [])));
const D_COVERS = covers(D20, (x, y) => x !== y && divides(x, y));
const D_SHORT = STRICT_DIV.filter(([x, y]) => !D_COVERS.some(([a, b]) => a === x && b === y));
expect(D_COVERS.length === 7 && D_SHORT.length === 5, 'seven covers, five shortcuts');
// a shortcut that passes straight through a node of the drawing needs a bend
const through = ([x, y]) => D20.some((z) => z !== x && z !== y && (() => {
  const [p, q, r] = [HPOS[x], HPOS[y], HPOS[z]];
  const cross = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const t = ((r[0] - p[0]) * (q[0] - p[0]) + (r[1] - p[1]) * (q[1] - p[1])) / ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2);
  return Math.abs(cross) < 1e-6 && t > 0 && t < 1;
})());
const LOOP_DIR = { 1: 'down', 2: [-1, -0.35], 4: 'left', 5: 'right', 10: 'right', 20: 'up' };
const ARROW_EDGES = [
  // 1 → 4 bows down-left, 5 → 20 up-right: both away from the middle of the drawing
  ...STRICT_DIV.map(([x, y]) => [String(x), String(y), undefined, through([x, y]) ? { bend: x === 1 ? 100 : -100 } : {}]),
  ...D20.map((d) => [String(d), String(d), undefined, { loop: LOOP_DIR[d] }]),
];
const HASSE_EDGES = D_COVERS.map(([x, y]) => [String(x), String(y)]);

// hasse-read: seven modules; y covers x when module y builds directly on x
const MODS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const MOD_COV = [['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'e'], ['c', 'f'], ['d', 'f']];
const MOD_POS = { a: [-170, 130], b: [0, 130], c: [-85, 0], d: [85, 0], e: [-170, -130], f: [0, -130], g: [190, 0] };
const modLeq = (() => {
  const up = (x) => MOD_COV.filter(([a]) => a === x).map(([, b]) => b);
  const reach = (x) => {
    const seen = new Set([x]);
    const stack = [x];
    while (stack.length) for (const y of up(stack.pop())) if (!seen.has(y)) seen.add(y), stack.push(y);
    return seen;
  };
  const R = Object.fromEntries(MODS.map((x) => [x, reach(x)]));
  return (x, y) => R[x].has(y);
})();
expect(isPartial(MODS, modLeq), 'modules form a poset');
const MOD_MIN = MODS.filter((x) => !MODS.some((y) => y !== x && modLeq(y, x)));
const MOD_MAX = MODS.filter((x) => !MODS.some((y) => y !== x && modLeq(x, y)));
expect(MOD_MIN.join() === 'a,b,g' && MOD_MAX.join() === 'e,f,g', 'minimal a, b, g; maximal e, f, g');
const MOD_PATH = ['b', 'c', 'e'];
expect(modLeq('b', 'e') && MOD_COV.some(([x, y]) => x === 'b' && y === 'c') && MOD_COV.some(([x, y]) => x === 'c' && y === 'e'), 'b ≤ e along b, c, e');
const MOD_ZIG = ['a', 'c', 'b', 'd'];
expect(!modLeq('a', 'd') && !modLeq('d', 'a'), 'a and d incomparable');

// wo-minmax
function minmaxItem({ A, want }) {
  const below = (x) => A.filter((y) => y !== x && divides(y, x));
  const above = (x) => A.filter((y) => y !== x && divides(x, y));
  const mins = A.filter((x) => !below(x).length);
  const maxs = A.filter((x) => !above(x).length);
  const ans = want === 'minimal' ? mins : maxs;
  const other = want === 'minimal' ? maxs : mins;
  const look = want === 'minimal' ? below : above;
  const both = ans.filter((x) => other.includes(x));
  const min = want === 'minimal';
  return {
    prompt: `Let $x \\preceq y$ mean $x$ divides $y$, on $A = ${texList(A)}$. List the **${want}** elements of $A$, separated by commas.`,
    answer: { type: 'set', value: ans.map(String) },
    hints: [
      want === 'minimal'
        ? 'An element is minimal when no **other** element of $A$ divides it. Numbers outside $A$ do not count.'
        : 'An element is maximal when it divides no **other** element of $A$. Numbers outside $A$ do not count.',
      `For each $x \\in A$, list the other elements that ${min ? 'divide $x$' : '$x$ divides'}; keep the $x$ whose list is empty.`,
    ],
    solution: [
      A.map((x) => {
        const l = look(x);
        if (min) return `- $${x}$: ${l.length ? `divided by $${l.join(', ')}$` : 'no other element divides it'}`;
        return `- $${x}$: ${l.length ? `divides $${l.join(', ')}$` : 'divides no other element'}`;
      }).join('\n'),
      `So the ${want} elements are $${texList(ans)}$. (The ${min ? 'maximal' : 'minimal'} ones are $${texList(other)}$.)`,
      ...(both.length
        ? [`$${both.join(', ')}$ ${both.length > 1 ? 'are' : 'is'} related to nothing else in $A$, so ${both.length > 1 ? 'each is' : 'it is'} both minimal and maximal.`]
        : []),
    ],
  };
}
const MINMAX_FIXED = { A: [3, 4, 5, 6, 8, 9, 24], want: 'maximal' };
expect(minmaxItem(MINMAX_FIXED).answer.value.join() === '5,9,24', 'fixed maximal elements');

// dags, dag-order, topo-sort: six build tasks; drawn on an arc in the order f c d l t p
const TASKS = ['f', 'c', 'd', 'l', 't', 'p'];
const TASK_WORD = { f: 'fetch', c: 'compile', d: 'docs', l: 'lint', t: 'test', p: 'package' };
const TASK_EDGES = [['f', 'c'], ['c', 'd'], ['c', 't'], ['l', 't'], ['d', 'p'], ['t', 'p']];
const ARC = { rx: 330, ry: 210 };
const TASK_POS = Object.fromEntries(TASKS.map((v, k) => {
  const a = Math.PI - (k * Math.PI) / (TASKS.length - 1);
  return [v, [ARC.rx * Math.cos(a), -ARC.ry * Math.sin(a)]];
}));
const outward = (v) => {
  const [x, y] = TASK_POS[v];
  return [x / ARC.rx, (y - 40) / ARC.ry];
};

function closurePairs(V, E) {
  const out = [];
  for (const x of V) {
    const seen = new Set();
    const stack = [x];
    while (stack.length) {
      const u = stack.pop();
      for (const [a, b] of E) if (a === u && !seen.has(b)) seen.add(b), stack.push(b);
    }
    for (const y of V) if (seen.has(y)) out.push([x, y]);
  }
  return out;
}
/** Kahn's method, smallest name first among the in-degree-0 vertices; trace of each pick. */
function kahn(V, E) {
  const deg = Object.fromEntries(V.map((v) => [v, E.filter(([, b]) => b === v).length]));
  const left = new Set(V);
  const trace = [];
  while (left.size) {
    const avail = [...left].filter((v) => deg[v] === 0).sort();
    if (!avail.length) break;
    const v = avail[0];
    left.delete(v);
    const freed = [];
    for (const [a, b] of E) if (a === v) (deg[b] -= 1), freed.push(b);
    trace.push({ v, avail, deg: { ...deg }, out: freed });
  }
  return { order: trace.map((t) => t.v), trace, acyclic: trace.length === V.length };
}
function topoOrders(V, E) {
  const out = [];
  const rec = (done, left) => {
    if (!left.length) return void out.push(done);
    for (const v of left) if (E.every(([a, b]) => b !== v || done.includes(a))) rec([...done, v], left.filter((w) => w !== v));
  };
  rec([], [...V].sort());
  return out;
}
const hasEdge = (E, a, b) => E.some(([x, y]) => x === a && y === b);

const CYCLE_EDGE = ['p', 'f'];
const CYCLE = ['f', 'c', 't', 'p', 'f'];
expect(CYCLE.slice(1).every((v, i) => hasEdge([...TASK_EDGES, CYCLE_EDGE], CYCLE[i], v)), 'the cycle follows edges');
expect(!kahn(TASKS, [...TASK_EDGES, CYCLE_EDGE]).acyclic && kahn(TASKS, TASK_EDGES).acyclic, 'p → f makes a cycle');
const CLOSURE = closurePairs(TASKS, TASK_EDGES);
const CLOSURE_NEW = CLOSURE.filter(([a, b]) => !hasEdge(TASK_EDGES, a, b));
expect(hasEdge(CLOSURE_NEW, 'f', 't'), 'f → t is implied');
const isStrict = (V, E) => {
  const R = (x, y) => hasEdge(E, x, y);
  return V.every((x) => !R(x, x)) && !transFail(V, R);
};
expect(isStrict(TASKS, CLOSURE) && !isStrict(TASKS, TASK_EDGES), 'G⁺ strict, G itself not');
const SOURCES = TASKS.filter((v) => !TASK_EDGES.some(([, b]) => b === v));
const SINKS = TASKS.filter((v) => !TASK_EDGES.some(([a]) => a === v));
expect(SOURCES.join() === 'f,l' && SINKS.join() === 'p', 'sources f, l; sink p');
const KAHN = kahn(TASKS, TASK_EDGES);
expect(KAHN.order.join('') === 'fcdltp' && KAHN.order.join() === TASKS.join(), 'Kahn order is f c d l t p, the arc order');
const TOPO_ALL = topoOrders(TASKS, TASK_EDGES);
expect(TOPO_ALL.length === 7, 'seven topological sorts');
const TOPO_ALT = TOPO_ALL.find((o) => o[0] === 'l');
const IN_DEG = Object.fromEntries(TASKS.map((v) => [v, TASK_EDGES.filter(([, b]) => b === v).length]));

// try-dag
const TD_V = ['a', 'b', 'c', 'd'];
const TD_E = [['a', 'b'], ['b', 'c'], ['a', 'c'], ['c', 'd'], ['b', 'd']];
const TD_POS = { a: [-300, 90], b: [-100, -110], c: [100, 90], d: [300, -110] };
const TD_ACYCLIC = kahn(TD_V, TD_E).acyclic;
const TD_TRANS = transFail(TD_V, (x, y) => hasEdge(TD_E, x, y));
const TD_ANSWER = !TD_ACYCLIC ? 'cycle' : TD_TRANS ? 'acyclic' : 'strict';
expect(TD_ANSWER === 'acyclic', 'try-dag: acyclic but not transitive');

// wo-topo
const arrowList = (E) => E.map(([a, b]) => `${a} \\to ${b}`).join(',\\ ');
function topoItem({ V, E }) {
  const k = kahn(V, E);
  const all = topoOrders(V, E);
  const first = k.order;
  const forms = (o) => [o.join(', '), o.join(' '), o.join(','), o.join('')];
  const accept = [...new Set([...forms(first), ...all.flatMap(forms)])];
  return {
    prompt: `A build has tasks $${V.join(', ')}$. Each requirement $x \\to y$ says task $x$ must finish before task $y$ starts: $$${arrowList(E)}$$ Give a topological sort: type all ${V.length} tasks in a valid order, separated by commas.`,
    answer: { type: 'text', accept },
    hints: [
      'Start with a task that nothing points into (in-degree $0$). Remove it with its arrows, then repeat.',
      `At the start, the tasks with in-degree $0$ are $${k.trace[0].avail.join(', ')}$.`,
    ],
    solution: [
      'Repeatedly take a task with in-degree $0$ (here the first alphabetically), write it down, and delete its arrows:',
      k.trace.map((st) => `- in-degree $0$: $${st.avail.join(', ')}$; take $${st.v}$${st.out.length ? `, which lowers $${st.out.join(', ')}$` : ''}`).join('\n'),
      `One topological sort: $${first.join(', ')}$. This DAG has ${all.length} topological sorts in all, and every one of them is a correct answer.`,
    ],
  };
}
const TOPO_FIXED = { V: ['a', 'b', 'c', 'd', 'e', 'f'], E: [['b', 'a'], ['b', 'd'], ['e', 'd'], ['a', 'c'], ['d', 'c'], ['c', 'f'], ['e', 'f']] };
expect(kahn(TOPO_FIXED.V, TOPO_FIXED.E).acyclic, 'fixed topo problem is a DAG');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const centered = (s, str, y, o = {}) => s.text(str, { x: 480, y, size: 30, width: 860, color: C.ink, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const show = (m) => m.fadeIn({ shift: [0, 0] });

/** The build-task DAG on its arc. */
const taskGraph = (s, visible, edges = TASK_EDGES) =>
  s.graph({ x: 480, y: 355, nodes: TASK_POS, edges, directed: true, nodeR: 30, size: 32, visible });
const taskLegend = (s, visible) =>
  s.text(TASKS.map((v) => `$${v}$ ${TASK_WORD[v]}`).join('   '), { x: 480, y: 440, size: 30, color: C.muted, visible });
const outEdges = (v) => TASK_EDGES.filter(([a]) => a === v);

/** One step of Kahn's method on the task graph: grey out the vertex, its arrows, update the counts, record it. */
function kahnStep(s, o, k) {
  const st = KAHN.trace[k];
  return s.all(
    o.g.highlightNodes(st.v, 'muted'),
    o.g.fadeEdges(outEdges(st.v), 0.15),
    o.g.clearNotes(st.v),
    ...st.out.map((w) => o.g.clearNotes(w).then(() => o.g.note(w, String(st.deg[w]), { dir: outward(w), color: st.deg[w] === 0 ? 'green' : undefined }))),
    o.tape.write(k, st.v, { color: 'green' }),
  );
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'orders',
  title: 'Partial orders, strict orders and DAGs',
  goals: [
    'Decide whether a relation is a partial order, a strict order, a total order, or none of these',
    'Tell comparable from incomparable elements and find minimal and maximal elements',
    'Draw and read Hasse diagrams',
    'Recognize DAGs, relate them to strict orders through the transitive closure, and find a topological sort',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'partial-order',
      title: 'Partial orders',
      scene(s) {
        const g = s.relationGraph({ x: 250, y: 320, nodes: STR.map(lab), edges: PREFIX_EDGES, radius: 150, nodeR: 32, size: 30, visible: false });
        const w = { width: 430 };
        const rel = note(s, '$x \\preceq y$: $x$ is a prefix of $y$', 480, 105, { ...w, color: C.blue });
        const refl = note(s, 'reflexive: $x \\preceq x$ for every $x$', 480, 190, { ...w, color: C.ink });
        const anti = note(s, 'antisymmetric: $x \\preceq y$ and $y \\preceq x$ force $x = y$', 480, 280, { ...w, color: C.ink });
        const trans = note(s, 'transitive: $x \\preceq y$ and $y \\preceq z$ give $x \\preceq z$', 480, 380, { ...w, color: C.ink });
        const po = note(s, 'All three: a partial order, and $(S, \\preceq)$ is a poset.', 480, 485, { ...w, color: C.green });
        return { g, rel, refl, anti, trans, po };
      },
      steps: [
        {
          say: 'Take five bit strings: the empty string $\\lambda${lambda}, zero, zero one, zero one one, and one. Draw an arrow from $x${x} to $y${y} when $x${x} is a prefix of $y${y}.',
          do: async (s, o) => {
            await show(o.g);
            await o.rel.fadeIn();
          },
        },
        {
          say: 'Every string is a prefix of itself, so every element gets a loop. The relation is reflexive.',
          do: async (s, o) => {
            await s.stagger(STR.map((_, i) => () => o.g.addEdge(i, i, { color: 'green' })), 200);
            await o.refl.fadeIn();
          },
        },
        {
          say: 'Arrows never come in pairs. If each of two strings is a prefix of the other, they have the same length, so they are the same string. That is antisymmetry.',
          do: async (s, o) => {
            await o.g.highlightEdges([ANTI_EX], 'yellow');
            await o.anti.fadeIn();
          },
        },
        {
          say: 'And prefixes chain: $\\lambda${lambda} comes before zero, zero before zero one, and the shortcut from $\\lambda${lambda} to zero one is there. Reflexive, antisymmetric and transitive together make a partial order, and the set with it is a poset.',
          do: async (s, o) => {
            await o.g.highlightEdges([[TRANS_EX[0], TRANS_EX[1]], [TRANS_EX[1], TRANS_EX[2]]], 'blue');
            await o.g.highlightEdges([[TRANS_EX[0], TRANS_EX[2]]], 'green');
            await o.trans.fadeIn();
            await o.po.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'examples',
      title: 'Check all three properties',
      scene(s) {
        const t = grid(s, {
          x: 480,
          y: 215,
          rows: EX.map((r) => r.tex),
          cols: ['\\text{reflexive}', '\\text{antisymmetric}', '\\text{transitive}'],
          cell: (i, j) => (EX[i].ok[j] ? OK_TEX : NO_TEX),
          colW: [175, 235, 175],
          headW: 270,
          rowH: 58,
          size: 30,
        });
        const on = EX.map((r) => centered(s, r.on, 410, { color: C.muted }));
        const verdict = EX.map((r, i) => centered(s, EX_VERDICT[i], 475, { color: i === 0 ? C.green : C.red }));
        return { t, on, verdict };
      },
      steps: [
        {
          say: 'To test a relation, check each property on every element. The subset relation on sets of file permissions passes all three, so it is a partial order.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await s.all(o.t.fillRow(0), show(o.on[0]));
            await s.all(o.t.hlRow(0, 'green'), show(o.verdict[0]));
          },
        },
        {
          say: 'Strictly less than fails at once: zero is not less than zero, so it is not reflexive.',
          do: async (s, o) => {
            await s.all(o.on[0].fadeOut(), o.verdict[0].fadeOut());
            await s.all(o.t.fillRow(1), show(o.on[1]));
            await s.all(o.t.hl(1, 0, 'red'), show(o.verdict[1]));
          },
        },
        {
          say: 'Comparing lengths is reflexive and transitive, but the strings zero and one each have length at most the other. Two different strings, related both ways: not antisymmetric.',
          do: async (s, o) => {
            await s.all(o.on[1].fadeOut(), o.verdict[1].fadeOut());
            await s.all(o.t.fillRow(2), show(o.on[2]));
            await s.all(o.t.hl(2, 1, 'red'), show(o.verdict[2]));
          },
        },
        {
          say: 'The last relation lets a number relate to itself and to the next one. Zero relates to one and one to two, but zero does not relate to two: not transitive.',
          do: async (s, o) => {
            await s.all(o.on[2].fadeOut(), o.verdict[2].fadeOut());
            await s.all(o.t.fillRow(3), show(o.on[3]));
            await s.all(o.t.hl(3, 2, 'red'), show(o.verdict[3]));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'total',
      title: 'Comparable elements and total orders',
      scene(s) {
        const card = s.defCard({
          y: 140,
          width: 880,
          body: '$x$ and $y$ are **comparable** if $x \\preceq y$ or $y \\preceq x$, otherwise **incomparable**. A **total order** is a partial order in which every two elements are comparable.',
          visible: false,
        });
        const [x, y] = INC_PAIRS[0];
        const inc = tc(s, `${tt(x)} \\not\\preceq ${tt(y)} \\quad \\text{and} \\quad ${tt(y)} \\not\\preceq ${tt(x)}`, 330, 285);
        const stamp = s.stamp('incomparable', { x: 730, y: 292, color: 'yellow', size: 30 });
        const pairs = centered(s, `Incomparable under prefix: ${INC_PAIRS.map(([a, b]) => `$${tt(a)}, ${tt(b)}$`).join(';  ')}`, 352, { color: C.muted });
        const dictL = note(s, 'dictionary order:', 70, 396, { color: C.blue });
        const xs = DICT.map((_, i) => -320 + 160 * i);
        const chain = s.graph({
          x: 480,
          y: 455,
          nodes: Object.fromEntries(DICT.map((w, i) => [`n${i}`, [xs[i], 0]])),
          labels: Object.fromEntries(DICT.map((w, i) => [`n${i}`, lab(w)])),
          edges: DICT.slice(1).map((_, i) => [`n${i}`, `n${i + 1}`]),
          directed: true,
          nodeR: 32,
          size: 30,
          visible: false,
        });
        const total = centered(s, 'Every two strings are comparable: a total order. Sorting needs one.', 529, { color: C.green });
        return { card, inc, stamp, pairs, dictL, chain, total };
      },
      steps: [
        {
          say: 'A partial order may leave pairs unrelated. Neither of the strings zero and one is a prefix of the other.',
          do: async (s, o) => {
            await o.inc.write();
            await o.stamp.slam();
          },
        },
        {
          say: 'Such a pair is incomparable; a comparable pair is related one way or the other. A partial order with no incomparable pairs is a total order, and prefix order has three incomparable pairs here.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.pairs.fadeIn();
          },
        },
        {
          say: 'Dictionary order compares strings symbol by symbol, with a prefix first. It lines the same five strings up in a single chain, so every two are comparable: a total order, which is exactly what sorting needs.',
          do: async (s, o) => {
            await o.dictL.fadeIn();
            await o.chain.build();
            await o.total.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-partial',
      kind: 'try',
      title: 'Which are partial orders?',
      say: 'Check reflexive, antisymmetric and transitive for each one. A single failure is enough to rule it out.',
      prompt: 'Select every relation that is a partial order on its domain.',
      answer: { type: 'multi', value: TP_ANSWER },
      choices: TP.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'Yes: every number divides itself, two numbers that divide each other are equal (they are positive), and divisibility chains.',
          b: 'Yes: $\\ge$ is $\\le$ read backwards, and reversing a partial order gives a partial order. Its minimal and maximal sides just swap.',
          c: `No: the two files of ${TP_FILE[0].kb} KB are each no larger than the other but are different files, so antisymmetry fails.`,
          d: `No: $${TP_EVEN[0]} + ${TP_EVEN[1]}$ is even, so $${TP_EVEN[0]} \\preceq ${TP_EVEN[1]}$ and $${TP_EVEN[1]} \\preceq ${TP_EVEN[0]}$ with $${TP_EVEN[0]} \\ne ${TP_EVEN[1]}$. This relation is symmetric, the opposite of what an order needs.`,
        }[c.id],
      })),
      hint: 'Antisymmetry is the usual casualty: look for two different elements related both ways.',
      solution: [
        'Divisibility on positive integers and $\\ge$ on $\\mathbb{Z}$ are reflexive, antisymmetric and transitive.',
        'Comparing file sizes is reflexive and transitive, but two different files of the same size are related both ways.',
        `"$x + y$ is even" relates $${TP_EVEN[0]}$ and $${TP_EVEN[1]}$ both ways, so it is not antisymmetric either.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'hasse',
      title: 'Hasse diagrams',
      scene(s) {
        const gx = 300;
        const gy = 470;
        const full = s.graph({ x: gx, y: gy, nodes: HPOS, edges: ARROW_EDGES, directed: true, nodeR: 28, size: 30, visible: false });
        const hasse = s.graph({ x: gx, y: gy, nodes: HPOS, edges: HASSE_EDGES, nodeR: 28, size: 30, visible: false });
        const set = tl(s, `D = ${texList(D20)}`, 580, 80, { size: 30 });
        const rel = note(s, '$x \\preceq y$ when $x$ divides $y$', 580, 132, { color: C.blue, width: 340 });
        const w = { width: 340, color: C.ink };
        const n1 = note(s, '1. Drop the loops (reflexive).', 580, 205, w);
        const n2 = note(s, '2. Drop the shortcuts (transitive).', 580, 290, w);
        const n3 = note(s, '3. Smaller below: drop the arrowheads.', 580, 375, w);
        const n4 = note(s, 'A segment means nothing fits in between.', 580, 470, { width: 340, color: C.green });
        return { full, hasse, set, rel, n1, n2, n3, n4 };
      },
      steps: [
        {
          say: 'Divisibility on the divisors of twenty is a partial order. Its full arrow diagram has a loop at every number and an arrow for every pair that divides.',
          do: async (s, o) => {
            await s.all(o.set.write(), o.rel.fadeIn());
            await o.full.build({ gap: 90, edgeGap: 60 });
          },
        },
        {
          say: 'Reflexivity promises every loop, so the loops carry no information. Drop them.',
          do: async (s, o) => {
            await s.all(...D20.map((d) => o.full.removeEdge(String(d), String(d))));
            await o.n1.fadeIn();
          },
        },
        {
          say: 'Transitivity rebuilds every shortcut, like one to twenty through two, four or ten. Drop those too.',
          do: async (s, o) => {
            const sc = D_SHORT.map(([x, y]) => [String(x), String(y)]);
            await o.full.highlightEdges(sc, 'yellow');
            await s.wait(500);
            await s.all(...sc.map(([x, y]) => o.full.removeEdge(x, y)));
            await o.n2.fadeIn();
          },
        },
        {
          say: 'Every number sits below its multiples, so every arrow points up, and the arrowheads can go too. What is left is the Hasse diagram: a segment only where nothing fits in between.',
          do: async (s, o) => {
            await s.all(o.full.fadeOut(), show(o.hasse));
            await o.n3.fadeIn();
            await o.n4.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'hasse-read',
      title: 'Reading a Hasse diagram',
      scene(s) {
        const g = s.graph({ x: 250, y: 310, nodes: MOD_POS, edges: MOD_COV, nodeR: 28, size: 32, visible: false });
        const w = { width: 400 };
        const story = note(s, 'Modules of a program: a higher module builds on the lower ones joined to it.', 520, 100, { ...w, color: C.muted });
        const up = note(s, `Upward path: $${MOD_PATH.at(0)} \\preceq ${MOD_PATH.at(-1)}$`, 520, 200, { ...w, color: C.green });
        const zig = note(s, `A path that turns: $${MOD_ZIG[0]}$ and $${MOD_ZIG.at(-1)}$ are incomparable.`, 520, 280, { ...w, color: C.yellow });
        const min = note(s, `Minimal: $${MOD_MIN.join(', ')}$`, 520, 370, { ...w, color: C.blue });
        const max = note(s, `Maximal: $${MOD_MAX.join(', ')}$`, 520, 430, { ...w, color: C.orange });
        const both = note(s, '$g$ is related to nothing else, so it is both.', 520, 510, { ...w, color: C.ink });
        return { g, story, up, zig, min, max, both };
      },
      steps: [
        {
          say: 'In a Hasse diagram, $x \\preceq y${x is at most y} exactly when you can climb from $x${x} to $y${y} along segments that always go up. From b, up to c, up to e: so b is at most e.',
          do: async (s, o) => {
            await s.all(o.g.build(), o.story.fadeIn());
            await o.g.walk(MOD_PATH, { color: 'green' });
            await o.up.fadeIn();
          },
        },
        {
          say: 'From a to d, every route has to turn: up to c, down to b, up to d. A path that changes direction proves nothing, so a and d are incomparable.',
          do: async (s, o) => {
            await o.g.clear();
            await o.g.walk(MOD_ZIG, { color: 'yellow' });
            await o.zig.fadeIn();
          },
        },
        {
          say: 'A minimal element has nothing strictly below it, and a maximal element has nothing strictly above it. Here the minimal elements are a, b and g; the maximal ones are e, f and g.',
          do: async (s, o) => {
            await o.g.clear();
            await s.all(o.g.highlightNodes(MOD_MIN.filter((v) => !MOD_MAX.includes(v)), 'blue'), o.min.fadeIn());
            await s.all(o.g.highlightNodes(MOD_MAX.filter((v) => !MOD_MIN.includes(v)), 'orange'), o.max.fadeIn());
          },
        },
        {
          say: 'Module g is related to nothing else, so it is both minimal and maximal. A poset can have several minimal elements, and none of them has to sit below everything.',
          do: async (s, o) => {
            await o.g.highlightNodes(MOD_MIN.filter((v) => MOD_MAX.includes(v)), 'purple');
            await o.both.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'strict',
      title: 'Strict orders',
      scene(s) {
        const card = s.defCard({
          y: 115,
          width: 880,
          body: 'A relation $\\prec$ is a **strict order** if it is **anti-reflexive** (no $x \\prec x$) and **transitive**.',
          visible: false,
        });
        const xs = [170, 480, 790];
        const ex = [
          ['x < y', 'on the integers'],
          ['A \\subsetneq B', 'proper subset'],
          ['\\mathtt{01} \\prec \\mathtt{011}', 'proper prefix'],
        ].map(([t, c], i) => ({ t: tc(s, t, xs[i], 245, { size: 36 }), c: s.text(c, { x: xs[i], y: 293, size: 30, color: C.muted, visible: false }) }));
        const from = tc(s, 'x \\prec y \\iff x \\preceq y \\text{ and } x \\ne y', 480, 360, { size: 34, color: C.blue });
        const p1 = note(s, 'Suppose $x \\prec y$ and $y \\prec x$.', 120, 425, { color: C.ink });
        const p2 = note(s, 'Transitivity gives $x \\prec x$, which anti-reflexivity forbids.', 120, 475, { color: C.red, width: 780 });
        const p3 = note(s, 'So every strict order is antisymmetric.', 120, 528, { color: C.green });
        return { card, ex, from, p1, p2, p3 };
      },
      steps: [
        {
          say: 'A strict order is the less than version of a partial order. It is anti-reflexive, meaning nothing is related to itself, and transitive.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Less than on the integers, proper subset, and proper prefix are strict orders. Removing the loops from any partial order gives one.',
          do: async (s, o) => {
            await s.stagger(o.ex.map((e) => () => s.all(e.t.write(), e.c.fadeIn())), 350);
            await o.from.write();
          },
        },
        {
          say: 'Antisymmetry comes for free. Suppose $x \\prec y${x is less than y} and $y \\prec x${y is less than x}; then transitivity gives $x \\prec x${x less than x}.',
          do: async (s, o) => {
            await o.p1.fadeIn();
            await o.p2.fadeIn();
          },
        },
        {
          say: 'Anti-reflexivity forbids that, so two different elements are never related both ways. Every strict order is antisymmetric.',
          do: (s, o) => o.p3.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-minmax',
      kind: 'workout',
      title: 'Minimal and maximal elements',
      say: 'Grab paper. Sketch the Hasse diagram if it helps, then read off the answer.',
      ...minmaxItem(MINMAX_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const A = rand.shuffle(range(2, 30)).slice(0, 6).sort((a, b) => a - b);
          const want = rand.pick(['minimal', 'maximal']);
          const pairs = A.flatMap((x) => A.filter((y) => y !== x && divides(x, y))).length;
          const item = minmaxItem({ A, want });
          const n = item.answer.value.length;
          if (pairs >= 4 && n >= 2 && n <= 4) return item;
        }
        return minmaxItem(MINMAX_FIXED);
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'dags',
      title: 'Directed acyclic graphs',
      scene(s) {
        const g = taskGraph(s, false);
        const legend = taskLegend(s, false);
        const cyc = tc(s, CYCLE.join(' \\to '), 480, 80, { size: 38, color: C.red });
        const card = s.defCard({
          y: 520,
          width: 880,
          title: false,
          body: 'A **directed acyclic graph** (DAG) is a directed graph with no cycles.',
          visible: false,
        });
        return { g, legend, cyc, card };
      },
      steps: [
        {
          say: 'A build has six tasks. An arrow from $x${x} to $y${y} means $x${x} must finish before $y${y} can start.',
          do: async (s, o) => {
            await o.g.build();
            await o.legend.fadeIn();
          },
        },
        {
          say: 'Suppose someone adds a rule that packaging must finish before fetching. Now fetch, compile, test, package leads back to fetch: a cycle, and none of those four tasks can ever start.',
          do: async (s, o) => {
            await o.g.addEdge(...CYCLE_EDGE, { color: 'red' });
            await o.g.walk(CYCLE, { color: 'red' });
            await o.cyc.write();
          },
        },
        {
          say: 'A directed graph with no cycles is a directed acyclic graph, or DAG. Remove the bad rule and the build is a DAG again.',
          do: async (s, o) => {
            await s.all(o.g.removeEdge(...CYCLE_EDGE), o.cyc.fadeOut());
            await o.g.clear();
            await o.card.reveal();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'dag-order',
      title: 'DAGs and strict orders',
      scene(s) {
        const g = taskGraph(s, true);
        const legend = taskLegend(s, true);
        const plus = tc(s, 'G^+:\\ x \\to y \\text{ whenever a path leads from } x \\text{ to } y', 480, 75, { size: 32, color: C.green });
        const mm = tc(s, `\\text{minimal: in-degree } 0 \\ (${SOURCES.join(', ')}) \\qquad \\text{maximal: out-degree } 0 \\ (${SINKS.join(', ')})`, 480, 75, { size: 30 });
        const card = s.defCard({
          y: 520,
          width: 880,
          kind: 'theorem',
          title: false,
          body: '$G$ has no cycle $\\iff$ its transitive closure $G^+$ is a strict order.',
          visible: false,
        });
        return { g, legend, plus, mm, card };
      },
      steps: [
        {
          say: 'The arrows list only direct requirements. Fetch must also come before test, through compile. Adding an arrow for every path gives the transitive closure, $G^+${G plus}.',
          do: async (s, o) => {
            await o.plus.write();
            await s.stagger(CLOSURE_NEW.map(([a, b]) => () => o.g.addEdge(a, b, { color: 'green' })), 300);
          },
        },
        {
          say: 'The closure is transitive by construction, and a loop in it would be a path back to its own start, which is a cycle. So $G^+${G plus} is a strict order exactly when $G${G} has no cycle.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'The minimal elements of $G^+${G plus} are the tasks no arrow points into: fetch and lint. The maximal one is package, with no arrow going out.',
          do: async (s, o) => {
            await s.all(o.plus.fadeOut(), o.mm.fadeIn());
            await s.all(o.g.highlightNodes(SOURCES, 'blue'), o.g.highlightNodes(SINKS, 'orange'));
          },
        },
        {
          say: 'A DAG is itself a strict order only when it is already transitive. This one is not: the arrow from fetch to test had to be added.',
          do: (s, o) => o.g.highlightEdges([['f', 't']], 'yellow'),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-dag',
      kind: 'try',
      title: 'Cycle, DAG or strict order?',
      say: 'Look for a cycle first. If there is none, check whether every two-step path has its shortcut.',
      prompt: `Which describes the directed graph $G$ in the figure, with edges $${arrowList(TD_E)}$?`,
      figure(s) {
        s.graph({ x: 480, y: 320, nodes: TD_POS, edges: TD_E, directed: true, nodeR: 44, size: 52 });
      },
      answer: { type: 'choice', value: TD_ANSWER },
      choices: [
        { id: 'cycle', label: '$G$ has a cycle', why: 'Every edge goes from an earlier letter to a later one, so no walk can return to where it started.' },
        {
          id: 'acyclic',
          label: '$G$ is acyclic but not a strict order',
          why: `Right: there is no cycle, but $${TD_TRANS[0]} \\to ${TD_TRANS[1]}$ and $${TD_TRANS[1]} \\to ${TD_TRANS[2]}$ without $${TD_TRANS[0]} \\to ${TD_TRANS[2]}$, so $G$ is not transitive.`,
        },
        { id: 'strict', label: '$G$ is a strict order', why: `A strict order must be transitive, and the shortcut $${TD_TRANS[0]} \\to ${TD_TRANS[2]}$ is missing.` },
      ],
      hint: 'A DAG is a strict order only if it is transitive.',
      solution: [
        `$G$ has no cycle: the order $${kahn(TD_V, TD_E).order.join(', ')}$ puts every edge forward.`,
        `It is anti-reflexive (no loops), but not transitive: $${TD_TRANS[0]} \\to ${TD_TRANS[1]} \\to ${TD_TRANS[2]}$ has no shortcut $${TD_TRANS[0]} \\to ${TD_TRANS[2]}$. So $G$ is a DAG that is not a strict order; its closure $G^+$ is one.`,
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'topo-sort',
      title: 'Topological sort',
      scene(s) {
        const g = taskGraph(s, true);
        const legend = taskLegend(s, true);
        const def = centered(s, 'A topological sort lists the vertices so that every arrow $x \\to y$ has $x$ before $y$.', 75, { width: 880 });
        const tape = s.tape({ x: 480, y: 505, cells: TASKS.map(() => ''), ends: false, cell: 64, size: 34, visible: false });
        const count = centered(s, `${TOPO_ALL.length} topological sorts, such as $${TOPO_ALT.join(', ')}$`, 75, { color: C.green });
        return { g, legend, def, tape, count };
      },
      steps: [
        {
          say: 'A topological sort lists the vertices so that every arrow points from earlier to later. Write each task’s in-degree beside it: the number of arrows coming in.',
          do: async (s, o) => {
            await o.def.fadeIn();
            await s.all(...TASKS.map((v) => o.g.note(v, String(IN_DEG[v]), { dir: outward(v), color: IN_DEG[v] === 0 ? 'green' : undefined })));
          },
        },
        {
          say: 'Fetch and lint have in-degree zero. Take fetch, the first alphabetically, write it down, and lower the counts of the tasks it points to.',
          do: async (s, o) => {
            await show(o.tape);
            await kahnStep(s, o, 0);
          },
        },
        {
          say: 'Now compile is free; take it, then docs, then lint.',
          do: async (s, o) => {
            for (const k of [1, 2, 3]) await kahnStep(s, o, k);
          },
        },
        {
          say: 'Lint frees test, and test frees package. Other choices along the way give other valid orders: this DAG has seven topological sorts.',
          do: async (s, o) => {
            for (const k of [4, 5]) await kahnStep(s, o, k);
            await s.all(o.def.fadeOut(), o.count.fadeIn());
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-topo',
      kind: 'workout',
      title: 'Sort the build',
      say: 'Grab paper. Keep track of the in-degrees as you remove tasks.',
      ...topoItem(TOPO_FIXED),
      generate(rand) {
        const V = ['a', 'b', 'c', 'd', 'e', 'f'];
        for (let tries = 0; tries < 300; tries++) {
          const perm = rand.shuffle(V);
          const E = [];
          for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (rand.int(1, 100) <= 35) E.push([perm[i], perm[j]]);
          E.sort((x, y) => (x[0] + x[1] < y[0] + y[1] ? -1 : 1));
          const n = topoOrders(V, E).length;
          const touched = V.every((v) => E.some(([a, b]) => a === v || b === v));
          if (E.length >= 6 && E.length <= 9 && n >= 2 && n <= 30 && touched) return topoItem({ V, E });
        }
        return topoItem(TOPO_FIXED);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-topo',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain why the method works.',
      prompt: 'Explain why a directed graph with a cycle has no topological sort. Then explain why repeatedly removing a vertex of in-degree $0$ always produces a topological sort of a DAG.',
      points: [
        'In a topological sort every edge goes forward, so along a cycle the positions would keep increasing and yet return to the start: impossible.',
        'A finite DAG always has a vertex of in-degree $0$: otherwise you could walk backwards along edges forever, some vertex would repeat, and that would be a cycle.',
        'Removing a vertex and its edges cannot create a cycle, so what is left is still a DAG and the step can be repeated until no vertices remain.',
        'A vertex is taken only once all the vertices pointing into it are gone, so every edge goes from an earlier vertex in the list to a later one.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Partial order: reflexive, antisymmetric, transitive. Total: every two elements comparable.', 100),
          recapItem(s, '• Hasse diagram: no loops, no shortcuts, smaller below; $x \\preceq y$ means an upward path.', 200),
          recapItem(s, '• Minimal: nothing below. Maximal: nothing above. There can be several of each.', 300),
          recapItem(s, '• Strict order: anti-reflexive and transitive. $G$ is a DAG exactly when $G^+$ is a strict order.', 400),
          recapItem(s, 'Topological sort: take a vertex of in-degree 0, again and again. Next: equivalence relations.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A partial order is reflexive, antisymmetric and transitive, and it is total when every two elements are comparable.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A Hasse diagram drops the loops and shortcuts and puts smaller elements lower. Minimal and maximal elements are the ones with nothing below, or nothing above.',
          do: (s, o) => s.all(o.items[1].fadeIn({ shift: [-16, 0] }), o.items[2].fadeIn({ shift: [-16, 0], delay: 400 })),
        },
        {
          say: 'A strict order is anti-reflexive and transitive, and a directed graph is acyclic exactly when its transitive closure is a strict order.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'To sort a DAG topologically, keep removing a vertex with nothing coming in. Next time: relations that group things together, equivalence relations.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
