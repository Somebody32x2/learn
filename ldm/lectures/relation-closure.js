/**
 * Lecture 53 · Composition and transitive closure (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   two-hops         Wi-Fi links R then cable links S on four machines, as a three-column arrow diagram; a Wi-Fi hop
 *                    then a cable hop; the definition of S ∘ R (R acts first)
 *   compose-pairs    S ∘ R in ordered pair notation, pair by pair of R; its arrow diagram and what it means
 *   described        R = {(x, x + 1)}, S = {(x, 2x)} on ℤ: S ∘ R ≠ R ∘ S (the trap); x < y composed with itself
 *   try-describe     which rule describes S ∘ R for y = x + 3 and y = x²
 *   properties       reflexive survives composition (proof); symmetric, anti-reflexive, transitive and
 *                    anti-symmetric can fail (counterexamples)
 *   powers           a call graph G: G² from walks of length 2, G³, G⁴ = G; the graph power theorem
 *   closure          G⁺ = G ∪ G² ∪ G³ ∪ G⁴ drawn edge by edge; n powers suffice; the smallest transitive relation
 *                    containing R; the add-shortcuts method
 *   blanks-closure   edges of H², a loop in H³, a missing loop in H⁺, |H⁺|, symmetric under composition
 *   wo-reach         list everything a function may end up calling: a row of R⁺ (generate)
 *   bool-matrix      m × n matrices and entries, the adjacency matrix, Boolean + and ·, the Boolean product entry
 *                    as a walk a → b → c
 *   matrix-powers    A^[2], A^[3] as the matrices of G², G³; union of graphs = Boolean sum; A⁺ is the closure
 *   wo-boolean       users × groups ⊙ groups × files: who can read what (generate)
 *   explain-closure  why G^k counts walks of length k, and why the union of n powers is the transitive closure
 *   recap            the five ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- relations (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`relation-closure data check failed: ${msg}`);
}
const pk = ([x, y]) => `${x},${y}`;
const byPair = (p, q) => String(p[0]).localeCompare(String(q[0]), 'en', { numeric: true }) || String(p[1]).localeCompare(String(q[1]), 'en', { numeric: true });
const rel = (P) => P.map(([x, y]) => [String(x), String(y)]);
/** Distinct pairs, sorted. */
const uniq = (P) => [...new Map(P.map((p) => [pk(p), p])).values()].sort(byPair);
const has = (R, x, y) => R.some(([a, b]) => a === x && b === y);
/** S ∘ R: R first, then S. */
const comp = (R, S) => uniq(R.flatMap(([x, y]) => S.filter(([u]) => u === y).map(([, z]) => [x, z])));
/** R^k = R ∘ R^(k−1): a walk of length k − 1, then one more step. */
const power = (R, k) => (k === 1 ? uniq(R) : comp(power(R, k - 1), R));
const union = (...Rs) => uniq(Rs.flat());
const closure = (R, n) => union(...Array.from({ length: n }, (_, i) => power(R, i + 1)));
const minus = (R, S) => R.filter(([x, y]) => !has(S, x, y));
const sameRel = (R, S) => R.length === S.length && R.every(([x, y]) => has(S, x, y));
const sameRelAs = (R, P) => sameRel(R, rel(P));
const texPair = ([x, y]) => `(${x}, ${y})`;
const texRel = (P) => `\\{${P.map(texPair).join(', ')}\\}`;
const mdRel = (P) => `$${texRel(P)}$`;
const reflexive = (R, A) => A.every((x) => has(R, x, x));
const antiReflexive = (R) => R.every(([x, y]) => x !== y);
const symmetric = (R) => R.every(([x, y]) => has(R, y, x));
const antiSymmetric = (R) => R.every(([x, y]) => x === y || !has(R, y, x));
const transitive = (R) => R.every(([x, y]) => R.filter(([u]) => u === y).every(([, z]) => has(R, x, z)));

// matrices
const matOf = (R, V) => V.map((u) => V.map((v) => (has(R, u, v) ? 1 : 0)));
const boolProd = (A, B) => A.map((row) => B[0].map((_, j) => (row.some((a, k) => a && B[k][j]) ? 1 : 0)));
const boolSum = (...Ms) => Ms[0].map((row, i) => row.map((_, j) => (Ms.some((M) => M[i][j]) ? 1 : 0)));
const texMat = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
const sameMat = (A, B) => A.every((r, i) => r.every((x, j) => x === B[i][j]));

// two-hops, compose-pairs: Wi-Fi links R, cable links S on machines 1–4
const M4 = ['1', '2', '3', '4'];
const R1 = rel([[1, 2], [2, 3], [4, 4]]);
const S1 = rel([[2, 4], [3, 1], [3, 4], [4, 1]]);
const SR1 = comp(R1, S1);
const RS1 = comp(S1, R1);
expect(sameRelAs(SR1, [[1, 4], [2, 1], [2, 4], [4, 1]]), 'S ∘ R on the machines');
expect(!sameRel(SR1, RS1), 'R ∘ S differs');
const HOP = ['2', '3', '1'];
expect(has(R1, HOP[0], HOP[1]) && has(S1, HOP[1], HOP[2]), 'the traced hop');
const COL_X = { x: -170, y: 0, z: 170 };
const ROW_Y = [-150, -50, 50, 150];
const TH_X = 250;
const TH_Y = 300;
const TH_NODES = Object.fromEntries(['x', 'y', 'z'].flatMap((c) => M4.map((v, i) => [`${c}${v}`, [COL_X[c], ROW_Y[i]]])));
const TH_LABELS = Object.fromEntries(Object.keys(TH_NODES).map((id) => [id, id.slice(1)]));
const PAIR_ROWS = R1.map(([x, y]) => {
  const next = S1.filter(([u]) => u === y);
  const out = next.map(([, z]) => [x, z]);
  return `\\col{blue}{${texPair([x, y])}} \\to \\col{orange}{${next.length ? next.map(texPair).join(', ') : '\\text{none}'}} \\;\\Rightarrow\\; \\col{green}{${out.length ? out.map(texPair).join(', ') : '\\text{none}'}}`;
});
const NO_WIFI = M4.filter((x) => !R1.some(([a]) => a === x));
expect(NO_WIFI.length === 1 && NO_WIFI[0] === '3', 'only machine 3 has no Wi-Fi link');
const SQ_POS = { 1: [-85, -85], 2: [85, -85], 3: [85, 85], 4: [-85, 85] };

// described: increment and double on the integers
const inc = (x) => x + 1;
const dbl = (x) => 2 * x;
const DX = 3;
expect(dbl(inc(DX)) === 2 * DX + 2 && inc(dbl(DX)) === 2 * DX + 1, 'S ∘ R and R ∘ S on the integers');
const LT = Array.from({ length: 6 }, (_, x) => Array.from({ length: 6 }, (_, y) => [x, y])).flat().filter(([x, y]) => x < y);
expect(comp(rel(LT), rel(LT)).every(([x, z]) => Number(z) >= Number(x) + 2) && has(comp(rel(LT), rel(LT)), '0', '2'), 'x < y composed with itself');

// try-describe: y = x + 3, then y = x²
const T_R = (x) => x + 3;
const T_S = (x) => x * x;
const T_CHOICES = [
  { id: 'a', f: (x) => (x + 3) ** 2, label: '$y = (x + 3)^2$', why: 'Right: $R$ acts first and sends $x$ to $x + 3$, then $S$ squares that.' },
  { id: 'b', f: (x) => x * x + 3, label: '$y = x^2 + 3$', why: 'That squares first and adds $3$ second: it is $R \\circ S$, the other order.' },
  { id: 'c', f: (x) => x * x + x + 3, label: '$y = x^2 + x + 3$', why: 'Composition chains the rules; it does not add their outputs.' },
  { id: 'd', f: (x) => 3 * x * x, label: '$y = 3x^2$', why: 'Adding $3$ is not multiplying by $3$: try $x = 1$, which goes to $4$ and then to $16$.' },
];
const T_ANSWER = T_CHOICES.find((c) => [-2, 0, 1, 5].every((x) => c.f(x) === T_S(T_R(x)))).id;
expect(T_ANSWER === 'a' && T_CHOICES.filter((c) => [-2, 0, 1, 5].every((x) => c.f(x) === T_S(T_R(x)))).length === 1, 'one right choice');

// properties: what survives composition
const P3 = ['1', '2', '3', '4'];
const SYM_R = rel([[1, 2], [2, 1]]);
const SYM_S = rel([[2, 3], [3, 2]]);
const SYM_SR = comp(SYM_R, SYM_S);
expect(symmetric(SYM_R) && symmetric(SYM_S) && !symmetric(SYM_SR) && sameRelAs(SYM_SR, [[1, 3]]), 'symmetric fails');
const AR_R = rel([[1, 2], [2, 1]]);
const AR_RR = comp(AR_R, AR_R);
expect(antiReflexive(AR_R) && sameRelAs(AR_RR, [[1, 1], [2, 2]]), 'anti-reflexive fails');
const TA_R = rel([[1, 2], [3, 4]]);
const TA_S = rel([[2, 3], [4, 1]]);
const TA_SR = comp(TA_R, TA_S);
expect(transitive(TA_R) && transitive(TA_S) && antiSymmetric(TA_R) && antiSymmetric(TA_S), 'transitive, anti-symmetric inputs');
expect(!transitive(TA_SR) && !antiSymmetric(TA_SR) && sameRelAs(TA_SR, [[1, 3], [3, 1]]), 'both fail');
const REFL_R = union(P3.map((x) => [x, x]), rel([[1, 2]]));
const REFL_S = union(P3.map((x) => [x, x]), rel([[2, 3]]));
expect(reflexive(comp(REFL_R, REFL_S), P3), 'reflexive survives (instance)');

// powers, closure, matrices: a call graph
const CV = ['a', 'b', 'c', 'd'];
const CALLS = rel([['a', 'b'], ['b', 'c'], ['c', 'a'], ['c', 'd']]);
const G2 = power(CALLS, 2);
const G3 = power(CALLS, 3);
const G4 = power(CALLS, 4);
const GPLUS = closure(CALLS, CV.length);
expect(sameRelAs(G2, [['a', 'c'], ['b', 'a'], ['b', 'd'], ['c', 'b']]), 'G²');
expect(sameRelAs(G3, [['a', 'a'], ['a', 'd'], ['b', 'b'], ['c', 'c']]), 'G³');
expect(sameRel(G4, CALLS), 'G⁴ = G');
expect(GPLUS.length === 12 && transitive(GPLUS) && sameRel(GPLUS, closure(CALLS, 10)), 'G⁺');
const NEW2 = minus(G2, CALLS);
const NEW3 = minus(G3, union(CALLS, G2));
expect(minus(G4, union(CALLS, G2, G3)).length === 0, 'G⁴ adds nothing');
const WALK2 = { 'a,c': ['a', 'b', 'c'], 'b,a': ['b', 'c', 'a'], 'b,d': ['b', 'c', 'd'], 'c,b': ['c', 'a', 'b'] };
expect(G2.every((p) => WALK2[pk(p)]), 'every G² edge has its walk');
const CALL_POS = { a: [-120, -90], b: [120, -90], c: [0, 80], d: [190, 120] };
const LOOP = { a: 'up', b: 'up', c: 'left' };
const edgeOpts = ([x, y], color) => ({ color, ...(x === y ? { loop: LOOP[x] } : {}) });
const A = matOf(CALLS, CV);
const A2 = boolProd(A, A);
const A3 = boolProd(A2, A);
const A4 = boolProd(A3, A);
const APLUS = boolSum(A, A2, A3, A4);
expect(sameMat(A2, matOf(G2, CV)) && sameMat(A3, matOf(G3, CV)) && sameMat(APLUS, matOf(GPLUS, CV)), 'matrix powers match graph powers');
const ia = CV.indexOf('a');
const ib = CV.indexOf('b');
const ic = CV.indexOf('c');
expect(A[ia][ib] === 1 && A[ib][ic] === 1 && A2[ia][ic] === 1, 'the product entry (a, c) via b');
expect(APLUS[CV.indexOf('d')].every((x) => x === 0), 'd calls nothing');

// blanks-closure: H on p, q, r, s
const HV = ['p', 'q', 'r', 's'];
const H = rel([['p', 'q'], ['q', 'r'], ['r', 's'], ['s', 'q']]);
const H2 = power(H, 2);
const H3 = power(H, 3);
const HPLUS = closure(H, HV.length);
const H_POS = { p: [-320, 0], q: [-60, -150], r: [220, 0], s: [-60, 150] };
const yesNo = (b) => (b ? '\\text{yes}' : '\\text{no}');
expect(has(H3, 'q', 'q') && !has(HPLUS, 'p', 'p'), 'H loop questions');

// wo-reach: everything a function may end up calling
const FV = ['a', 'b', 'c', 'd', 'e'];
/** Vertices reachable from v by walks of length exactly 1, 2, …, n (each level as a set). */
const levels = (R, v, n) => Array.from({ length: n }, (_, k) => power(R, k + 1).filter(([x]) => x === v).map(([, y]) => y));
function reachItem({ E, from }) {
  const R = rel(E);
  const lv = levels(R, from, FV.length);
  const ans = [...new Set(lv.flat())].sort();
  const others = FV.filter((v) => !ans.includes(v));
  return {
    prompt: `A program has five functions $${FV.join(', ')}$. Let $(x, y) \\in R$ when $x$ calls $y$ directly:\n\n$$R = ${texRel(R)}$$\n\nList every function $z$ with $(${from}, z) \\in R^+$, that is, every function a call to $${from}$ can end up running. Separate them with commas.`,
    answer: { type: 'set', value: ans },
    hints: [
      `Start with what $${from}$ calls directly, then what those call, and so on: these are walks of length $1, 2, \\ldots$ in the call graph.`,
      `$${from}$ itself belongs in the list only if some walk of positive length comes back to $${from}$.`,
    ],
    solution: [
      `Walks of length $k$ from $${from}$, for $k = 1$ to $${FV.length}$: ${lv.map((L, k) => `$k = ${k + 1}$: $\\{${[...new Set(L)].sort().join(', ')}\\}$`).join('; ')}.`,
      `Five functions, so walks up to length $5$ are enough. The union is $\\{${ans.join(', ')}\\}$.`,
      others.length
        ? `${others.map((v) => `$${v}$`).join(', ')} ${others.length === 1 ? 'is' : 'are'} never reached from $${from}$${ans.includes(from) ? '' : `, and $${from}$ is not in the list because no walk returns to it`}.`
        : `Every function, $${from}$ included, can be reached.`,
    ],
  };
}
const REACH_FIXED = { E: [['a', 'b'], ['b', 'd'], ['d', 'a'], ['d', 'e'], ['c', 'b']], from: 'a' };
expect(reachItem(REACH_FIXED).answer.value.join() === 'a,b,d,e', 'fixed reach answer');

// wo-boolean: users × groups, then groups × files
function boolItem({ A: UA, B: UB }) {
  const P = boolProd(UA, UB);
  const rowWhy = UA.map((row, i) => {
    const ks = row.map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
    return ks.length
      ? `Row ${i + 1} of $A$ has $1$s in position${ks.length > 1 ? 's' : ''} ${ks.map((k) => `$${k + 1}$`).join(' and ')}, so row ${i + 1} of the product is ${ks.length > 1 ? 'the entrywise or of rows' : 'row'} ${ks.map((k) => `$${k + 1}$`).join(' and ')} of $B$: $[${P[i].join('\\ ')}]$.`
      : `Row ${i + 1} of $A$ is all $0$s, so row ${i + 1} of the product is all $0$s.`;
  });
  return {
    prompt: `Entry $(u, g)$ of $A$ is $1$ when user $u$ belongs to group $g$, and entry $(g, f)$ of $B$ is $1$ when group $g$ may read file $f$:\n\n$$A = ${texMat(UA)} \\qquad B = ${texMat(UB)}$$\n\nCompute the Boolean product $A \\odot B$, which records which user may read which file.`,
    answer: { type: 'matrix', value: P },
    hints: [
      'Entry $(i, j)$ of $A \\odot B$ is $1$ exactly when row $i$ of $A$ and column $j$ of $B$ have a $1$ in the same position.',
      'Shortcut: row $i$ of the product is the entrywise or of the rows of $B$ picked out by the $1$s in row $i$ of $A$.',
    ],
    solution: [...rowWhy, `So $A \\odot B = ${texMat(P)}$.`],
  };
}
const BOOL_FIXED = { A: [[1, 0, 1], [0, 1, 0], [0, 0, 1]], B: [[0, 1, 0], [1, 0, 0], [0, 1, 1]] };
expect(sameMat(boolProd(BOOL_FIXED.A, BOOL_FIXED.B), [[0, 1, 1], [1, 0, 0], [0, 1, 1]]), 'fixed Boolean product');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
/** The call graph, drawn at (x, y). */
const callGraph = (s, x, y, edges = CALLS, visible = false) => s.graph({ x, y, nodes: CALL_POS, edges, directed: true, visible });
const addEdges = (g, P, color) => Promise.all(P.map((p) => g.addEdge(p[0], p[1], edgeOpts(p, color))));
/** Row and column labels around a matrix of the call graph. */
function matLabels(s, m) {
  const rowL = CV.map((v, i) => {
    const b = m.cellBox(i, 0);
    return tc(s, v, b.x - 45, b.cy, { size: 30, color: C.muted });
  });
  const colL = CV.map((v, j) => {
    const b = m.cellBox(0, j);
    return tc(s, v, b.cx, b.y - 40, { size: 30, color: C.muted });
  });
  return [...rowL, ...colL];
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'relation-closure',
  title: 'Composition and transitive closure',
  goals: [
    'Compose two relations, $S \\circ R$, from ordered pairs, arrow diagrams or a rule, and decide which properties the composition keeps',
    'Relate the graph power $G^k$ to walks of length $k$ in $G$',
    'Compute the transitive closure $R^+$ as a union of powers and explain why it is the smallest transitive relation containing $R$',
    'Multiply Boolean matrices and use powers of an adjacency matrix to find walks and the transitive closure',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'two-hops',
      title: 'Two hops make a new relation',
      scene(s) {
        const g = s.graph({ x: TH_X, y: TH_Y, nodes: TH_NODES, labels: TH_LABELS, edges: [], directed: true, visible: false });
        const heads = [tc(s, 'R', TH_X - 85, 105, { color: C.blue }), tc(s, 'S', TH_X + 85, 105, { color: C.orange })];
        const cols = ['x', 'y', 'z'].map((c) => tc(s, c, TH_X + COL_X[c], 510, { size: 32, color: C.muted }));
        const legR = note(s, '$R$: a Wi-Fi link $x \\to y$', 500, 100, { width: 420, color: C.blue });
        const legS = note(s, '$S$: a cable link $y \\to z$', 500, 150, { width: 420, color: C.orange });
        const hop = tl(s, `${texPair([HOP[0], HOP[2]])} \\in S \\circ R`, 500, 230, { color: C.green });
        const card = s.defCard({
          x: 710,
          y: 420,
          width: 420,
          title: 'Composition',
          body: '$(x, z) \\in S \\circ R$ when some $y$ has $(x, y) \\in R$ and $(y, z) \\in S$.',
          visible: false,
        });
        return { g, heads, cols, legR, legS, hop, card };
      },
      steps: [
        {
          say: 'Four machines talk over two networks. Relation $R${R} holds the Wi-Fi links: $(x, y) \\in R${x y is in R} when machine $x${x} can send to $y${y} over Wi-Fi.',
          do: async (s, o) => {
            await s.all(o.g.build({ gap: 40 }), ...o.cols.map(show));
            await s.all(...R1.map(([x, y]) => o.g.addEdge(`x${x}`, `y${y}`, { color: 'blue' })), show(o.heads[0]), show(o.legR));
          },
        },
        {
          say: 'Relation $S${S} holds the cable links, drawn from the middle column to the right one.',
          do: async (s, o) => {
            await s.all(...S1.map(([y, z]) => o.g.addEdge(`y${y}`, `z${z}`, { color: 'orange' })), show(o.heads[1]), show(o.legS));
          },
        },
        {
          say: 'Machine two can reach machine one: a Wi-Fi hop to three, then a cable hop to one. So the pair $(2, 1)${two one} belongs to the composition $S \\circ R${S composed with R}.',
          do: async (s, o) => {
            await o.g.walk([`x${HOP[0]}`, `y${HOP[1]}`, `z${HOP[2]}`], { color: 'green' });
            await o.hop.write();
          },
        },
        {
          say: 'In general, $(x, z)${x z} is in $S \\circ R${S composed with R} when some middle element $y${y} has $(x, y)${x y} in $R${R} and $(y, z)${y z} in $S${S}. $R${R} acts first, just like $f${f} in $g \\circ f${g composed with f}.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'compose-pairs',
      title: 'Composing pair by pair',
      scene(s) {
        const r = tl(s, `R = ${texRel(R1)}`, 50, 90, { size: 32, color: C.blue });
        const sS = tl(s, `S = ${texRel(S1)}`, 50, 145, { size: 32, color: C.orange });
        const rows = PAIR_ROWS.map((t, i) => tl(s, t, 50, 235 + 60 * i, { size: 32 }));
        const res = tl(s, `S \\circ R = ${texRel(SR1)}`, 50, 440, { size: 32, color: C.green });
        const why = note(s, `Machine $${NO_WIFI[0]}$ has no Wi-Fi link, so no pair starts at $${NO_WIFI[0]}$.`, 50, 515, { width: 600 });
        const name = tc(s, 'S \\circ R', 790, 150, { color: C.green });
        const g = s.graph({ x: 790, y: 330, nodes: SQ_POS, edges: [], directed: true, visible: false });
        return { r, sS, rows, res, why, name, g };
      },
      steps: [
        {
          say: 'Here are both relations as sets of ordered pairs.',
          do: (s, o) => s.all(o.r.write(), o.sS.write()),
        },
        {
          say: 'Take each pair $(x, y)${x y} of $R${R} and look in $S${S} for pairs that start at $y${y}. The pair $(2, 3)${two three} meets two of them, so it gives two results.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => r.write()), 400),
        },
        {
          say: 'Collect the results: four pairs. As an arrow diagram, each arrow is a Wi-Fi hop followed by a cable hop.',
          do: async (s, o) => {
            await o.res.write();
            await s.all(o.g.build({ gap: 40 }), show(o.name));
            await Promise.all(SR1.map(([x, z]) => o.g.addEdge(x, z, { color: 'green' })));
          },
        },
        {
          say: 'Machine three has no Wi-Fi link at all, so nothing in $S \\circ R${S composed with R} starts at three, even though three has cables.',
          do: async (s, o) => {
            await s.all(show(o.why), o.g.highlightNodes(NO_WIFI, 'muted'));
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'described',
      title: 'Composing rules, and the order trap',
      scene(s) {
        const def = tl(s, 'R = \\{(x, x + 1)\\}, \\quad S = \\{(x, 2x)\\} \\quad \\text{on } \\mathbb{Z}', 60, 90);
        const sr = tl(s, 'S \\circ R = \\{(x, 2x + 2)\\}', 60, 180, { size: 32, color: C.blue });
        const srEx = tl(s, `x \\mapsto x + 1 \\mapsto 2(x + 1), \\qquad ${DX} \\mapsto ${inc(DX)} \\mapsto ${dbl(inc(DX))}`, 100, 240, { size: 32, color: C.muted });
        const rs = tl(s, 'R \\circ S = \\{(x, 2x + 1)\\}', 60, 320, { size: 32, color: C.orange });
        const rsEx = tl(s, `x \\mapsto 2x \\mapsto 2x + 1, \\qquad ${DX} \\mapsto ${dbl(DX)} \\mapsto ${inc(dbl(DX))}`, 100, 380, { size: 32, color: C.muted });
        const stamp = s.stamp('order matters', { x: 720, y: 310, color: 'red', size: 30 });
        const lt = tl(s, 'T = \\{(x, y) : x < y\\}: \\quad T \\circ T = \\{(x, z) : z \\ge x + 2\\}', 60, 490, { size: 32, color: C.teal });
        return { def, sr, srEx, rs, rsEx, stamp, lt };
      },
      steps: [
        {
          say: 'Relations given by rules compose the same way. On the integers, $R${R} adds one and $S${S} doubles, like an increment and a left shift.',
          do: (s, o) => o.def.write(),
        },
        {
          say: 'For $S \\circ R${S composed with R}, follow $R${R} first and then $S${S}: $x${x} goes to $x + 1${x plus one}, then to $2x + 2${two x plus two}. Three goes to four, then eight.',
          do: async (s, o) => {
            await o.sr.write();
            await show(o.srEx);
          },
        },
        {
          say: 'Swap the order: $R \\circ S${R composed with S} doubles first and adds one after, giving $2x + 1${two x plus one}. Three goes to six, then seven, so the two compositions are different relations.',
          do: async (s, o) => {
            await o.rs.write();
            await show(o.rsEx);
            await o.stamp.slam();
          },
        },
        {
          say: 'A relation need not be a function. With $T${T} meaning less than, $(x, z)${x z} is in $T \\circ T${T composed with T} when some integer fits strictly between them, so $z${z} is at least $x + 2${x plus two}.',
          do: (s, o) => o.lt.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-describe',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Decide which rule runs first.',
      prompt: 'On the integers, let $R = \\{(x, y) : y = x + 3\\}$ and $S = \\{(x, y) : y = x^2\\}$. Which rule describes $S \\circ R$?',
      answer: { type: 'choice', value: T_ANSWER },
      choices: T_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'In $S \\circ R$ the relation $R$ acts first. Follow $x = 1$ through both steps.',
      solution: [
        '$(x, z) \\in S \\circ R$ when some $y$ has $y = x + 3$ and $z = y^2$.',
        `Substituting, $z = (x + 3)^2$. For example $1 \\mapsto ${T_R(1)} \\mapsto ${T_S(T_R(1))}$.`,
        `The other order, $R \\circ S$, squares first: $z = x^2 + 3$, and $1 \\mapsto ${T_S(1)} \\mapsto ${T_R(T_S(1))}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'properties',
      title: 'What survives composition',
      scene(s) {
        const row = (str, y, color) => s.text(str, { x: 50, y, size: 30, width: 860, anchor: [0, 0.5], align: 'left', color, visible: false });
        const refl = row('**Reflexive survives.** If $R$ and $S$ are reflexive, pick $y = x$: $(x, x) \\in R$ and $(x, x) \\in S$, so $(x, x) \\in S \\circ R$.', 100, C.green);
        const sym = row(`**Symmetric can fail.** $R = ${texRel(SYM_R)}$ and $S = ${texRel(SYM_S)}$ give $S \\circ R = ${texRel(SYM_SR)}$, without $(3, 1)$.`, 215, C.ink);
        const ar = row(`**Anti-reflexive can fail.** $R = ${texRel(AR_R)}$ has no loops, but $R \\circ R = ${texRel(AR_RR)}$.`, 330, C.ink);
        const ta = row(`**Transitive and anti-symmetric can fail.** $R = ${texRel(TA_R)}$ and $S = ${texRel(TA_S)}$ are both, yet $S \\circ R = ${texRel(TA_SR)}$ is neither.`, 450, C.ink);
        return { refl, sym, ar, ta };
      },
      steps: [
        {
          say: 'Suppose $R${R} and $S${S} are both reflexive. For any $x${x}, use $y = x${y equals x} as the middle element: both pairs $(x, x)${x x} are there, so $S \\circ R${S composed with R} is reflexive too.',
          do: (s, o) => show(o.refl),
        },
        {
          say: 'Symmetry does not survive. Two symmetric relations can compose to a single pair, $(1, 3)${one three}, whose reverse is missing.',
          do: (s, o) => show(o.sym),
        },
        {
          say: 'Here is a trap: $R${R} has no loops, yet going there and back again gives $R \\circ R${R composed with R} two loops. Anti-reflexive does not survive.',
          do: (s, o) => show(o.ar),
        },
        {
          say: 'Transitive and anti-symmetric can both fail at once: the composition holds $(1, 3)${one three} and $(3, 1)${three one} but not $(1, 1)${one one}. One counterexample is enough to disprove a general claim.',
          do: (s, o) => show(o.ta),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'powers',
      title: 'Powers of a graph',
      scene(s) {
        const g = callGraph(s, 230, 310);
        const p = callGraph(s, 680, 310, []);
        const nameG = tc(s, 'G', 230, 70, { size: 36 });
        const nameP = tc(s, 'G^2 = G \\circ G', 680, 70, { size: 36, color: C.blue });
        const law = tc(s, '\\text{edge } (x, y) \\text{ in } G^2 \\iff \\text{walk of length 2 from } x \\text{ to } y \\text{ in } G', 480, 540, { size: 30 });
        return { g, p, nameG, nameP, law };
      },
      steps: [
        {
          say: 'A program has four functions, and $G${G} has an edge from $x${x} to $y${y} when $x${x} calls $y${y}. Compose the edge relation with itself to get the graph $G^2${G squared}: the walk from $a${a} to $b${b} to $c${c} gives it the edge from $a${a} to $c${c}.',
          do: async (s, o) => {
            await s.all(o.g.build({ gap: 60 }), show(o.nameG));
            await s.all(o.p.build({ gap: 40 }), show(o.nameP));
            await o.g.walk(WALK2['a,c'], { color: 'blue' });
            await o.p.addEdge('a', 'c', { color: 'blue' });
          },
        },
        {
          say: 'Every walk of length two in $G${G} becomes one edge of $G^2${G squared}, and nothing else does.',
          do: async (s, o) => {
            for (const e of G2.filter(([x, y]) => !(x === 'a' && y === 'c'))) {
              await o.g.clear();
              await o.g.walk(WALK2[pk(e)], { color: 'blue' });
              await o.p.addEdge(e[0], e[1], { color: 'blue' });
            }
            await o.g.clear();
            await o.law.write();
          },
        },
        {
          say: 'Compose once more for $G^3${G cubed}: walks of length three. Going around the cycle $a${a}, $b${b}, $c${c} returns home, so three loops appear.',
          do: async (s, o) => {
            await Promise.all(G2.map(([x, y]) => o.p.removeEdge(x, y)));
            await s.all(addEdges(o.p, G3, 'orange'), o.nameP.swap('G^3 = G \\circ G^2'), o.nameP.recolor(C.orange));
          },
        },
        {
          say: 'In general there is an edge from $x${x} to $y${y} in $G^k${G to the k} exactly when $G${G} has a walk of length $k${k} from $x${x} to $y${y}. A walk of length $k + 1${k plus one} is a walk of length $k${k} plus one more edge, which is how $G \\circ G^k${G composed with G to the k} is built.',
          do: async (s, o) => {
            await Promise.all(G3.map(([x, y]) => o.p.removeEdge(x, y)));
            await s.all(addEdges(o.p, G4, 'teal'), o.nameP.swap('G^4 = G'), o.nameP.recolor(C.teal));
            await o.law.swap('\\text{edge } (x, y) \\text{ in } G^k \\iff \\text{walk of length } k \\text{ from } x \\text{ to } y \\text{ in } G');
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'closure',
      title: 'The transitive closure',
      scene(s) {
        const g = callGraph(s, 250, 310, CALLS, true);
        const def = tl(s, 'G^+ = G \\cup G^2 \\cup G^3 \\cup G^4', 520, 110, { size: 32 });
        const why = note(s, 'A walk longer than $n$ repeats a vertex: cut out the cycle to get a shorter walk.', 520, 220, { width: 400 });
        const card = s.defCard({
          x: 720,
          y: 410,
          width: 400,
          title: 'Transitive closure',
          body: 'The smallest transitive relation that contains $R$.',
          visible: false,
        });
        const alt = note(s, 'Or keep adding $(x, z)$ whenever $(x, y)$ and $(y, z)$ are in, until nothing changes.', 520, 220, { width: 400, color: C.teal });
        return { g, def, why, card, alt };
      },
      steps: [
        {
          say: 'Which functions can a call end up running? Take the union of all the powers: $G^+${G plus} has an edge whenever there is a walk of any positive length. The squares add the blue edges, the cubes add the orange loops, and $G^4${G to the fourth} adds nothing new.',
          do: async (s, o) => {
            await o.def.write();
            await addEdges(o.g, NEW2, 'blue');
            await addEdges(o.g, NEW3, 'orange');
          },
        },
        {
          say: 'With $n${n} vertices, the powers up to $G^n${G to the n} are enough. A longer walk must repeat a vertex, and cutting out the cycle between the repeats leaves a shorter walk with the same ends.',
          do: (s, o) => show(o.why),
        },
        {
          say: 'For a relation $R${R}, the same union $R^+${R plus} is the transitive closure: it is transitive, it contains $R${R}, and any transitive relation that contains $R${R} must contain all of it.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'There is also a way without powers: whenever $(x, y)${x y} and $(y, z)${y z} are present, add the shortcut $(x, z)${x z}, and repeat until nothing changes. Notice that $d${d} gains no outgoing edges: it calls nothing.',
          do: async (s, o) => {
            await o.why.fadeOut();
            await s.all(show(o.alt), o.g.highlightNodes('d', 'muted'));
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-closure',
      kind: 'blanks',
      title: 'Powers and closure',
      say: 'Your turn. Trace walks in the drawing and count.',
      prompt: 'The drawing shows a directed graph $H$. Answer each question about its powers and its transitive closure $H^+$.',
      figure(s) {
        s.graph({ x: 480, y: 300, nodes: H_POS, edges: H, directed: true, nodeR: 46, size: 54 });
      },
      lines: [
        ['\\text{edges of } H^2: ', { id: 'b1', answer: { type: 'number', value: String(H2.length) } }],
        ['(q, q) \\in H^3?\\ ', { id: 'b2', chips: ['\\text{yes}', '\\text{no}'], answer: yesNo(has(H3, 'q', 'q')) }],
        ['(p, p) \\in H^+?\\ ', { id: 'b3', chips: ['\\text{yes}', '\\text{no}'], answer: yesNo(has(HPLUS, 'p', 'p')) }],
        ['\\text{edges of } H^+: ', { id: 'b4', answer: { type: 'number', value: String(HPLUS.length) } }],
        ['R, S \\text{ symmetric} \\Rightarrow S \\circ R \\text{ is}', { id: 'b5', chips: ['\\text{always symmetric}', '\\text{not always symmetric}'], answer: '\\text{not always symmetric}' }],
      ],
      solution: [
        `Walks of length $2$ give $H^2 = ${texRel(H2)}$: ${H2.length} edges.`,
        `Walks of length $3$ give $H^3 = ${texRel(H3)}$. The cycle $q \\to r \\to s \\to q$ has length $3$, so $(q, q) \\in H^3$.`,
        `No edge enters $p$, so no walk ever returns to $p$ and $(p, p) \\notin H^+$.`,
        `$H^+ = H \\cup H^2 \\cup H^3 \\cup H^4$: $p$ reaches $q, r, s$, and each of $q, r, s$ reaches all three of $q, r, s$. That is $3 + 3 \\cdot 3 = ${HPLUS.length}$ edges.`,
        `Composition can break symmetry: $R = ${texRel(SYM_R)}$ and $S = ${texRel(SYM_S)}$ are symmetric, but $S \\circ R = ${texRel(SYM_SR)}$ is not.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-reach',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper. Draw the call graph first, then follow the arrows.',
      ...reachItem(REACH_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const pairs = FV.flatMap((x) => FV.filter((y) => y !== x).map((y) => [x, y]));
          const E = rand.shuffle(pairs).slice(0, rand.int(5, 7));
          const from = rand.pick(FV);
          const item = reachItem({ E, from });
          const n = item.answer.value.length;
          if (n >= 2 && n <= 4) return item;
        }
        return reachItem(REACH_FIXED);
      },
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'bool-matrix',
      title: 'Boolean matrices',
      scene(s) {
        const g = callGraph(s, 230, 310, CALLS, true);
        const m = s.matrix(A, { x: 720, y: 290, size: 34, visible: false });
        const labels = matLabels(s, m);
        const info = (tex, color = C.ink) => tc(s, tex, 480, 530, { size: 32, color });
        const infos = [
          info('4 \\times 4: \\quad A_{ij} = 1 \\iff \\text{edge from } i \\text{ to } j', C.blue),
          info('1 + 1 = 1 \\ (\\text{or}), \\qquad 1 \\cdot 0 = 0 \\ (\\text{and})'),
          info('(A \\odot B)_{ij} = (A_{i1} \\wedge B_{1j}) \\vee \\cdots \\vee (A_{in} \\wedge B_{nj})'),
          info('(A \\odot A)_{ac} = 1 \\ \\text{ via } b: \\ a \\to b \\to c', C.green),
        ];
        return { g, m, labels, infos };
      },
      steps: [
        {
          say: 'A matrix with $m${m} rows and $n${n} columns is $m \\times n${m by n}, and $A_{ij}${A i j} is the entry in row $i${i} and column $j${j}. The adjacency matrix of a graph on four vertices is square, four by four: $A_{ij}${A i j} is one when there is an edge from $i${i} to $j${j}.',
          do: async (s, o) => {
            await s.all(show(o.m), ...o.labels.map(show));
            await s.all(o.m.highlightCell(ia, ib, C.blue), o.g.highlightEdges([['a', 'b']], 'blue'));
            await show(o.infos[0]);
          },
        },
        {
          say: 'The entries are bits, so we add and multiply them as Booleans: plus means or, and times means and. In particular one plus one is one.',
          do: async (s, o) => {
            await s.all(o.infos[0].fadeOut(), o.m.clearHighlights(), o.g.clear());
            await show(o.infos[1]);
          },
        },
        {
          say: 'The Boolean product $A \\odot B${A Boolean times B} takes row $i${i} of $A${A} against column $j${j} of $B${B}. The entry is one when some position holds a one in both.',
          do: async (s, o) => {
            await o.infos[1].fadeOut();
            await show(o.infos[2]);
          },
        },
        {
          say: 'Multiply $A${A} by itself. Row $a${a} has a one at $b${b}, and column $c${c} has a one at $b${b}: that match is the walk from $a${a} to $b${b} to $c${c}.',
          do: async (s, o) => {
            await o.infos[2].fadeOut();
            await s.all(o.m.highlightRow(ia, C.blue), o.m.highlightCol(ic, C.orange));
            await s.all(s.ring(o.m.cellBox(ia, ib), { color: 'green' }), s.ring(o.m.cellBox(ib, ic), { color: 'green' }));
            await s.all(o.g.walk(['a', 'b', 'c'], { color: 'green' }), show(o.infos[3]));
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'matrix-powers',
      title: 'Matrix powers find walks',
      scene(s) {
        const m = s.matrix(A2, { x: 730, y: 320, size: 34, visible: false });
        const labels = matLabels(s, m);
        const name = tc(s, 'A^{[2]}', 730, 90, { size: 38, color: C.blue });
        const lines = [
          tl(s, 'A^{[2]} = A \\odot A \\ \\text{ is the matrix of } G^2', 50, 140, { size: 30, color: C.blue }),
          tl(s, 'A^{[k]} \\ \\text{ is the matrix of } G^k', 50, 230, { size: 30, color: C.orange }),
          tl(s, 'G_1 \\cup G_2 \\ \\text{ has matrix } A_1 \\vee A_2', 50, 320, { size: 30 }),
          tl(s, 'A^+ = A \\vee A^{[2]} \\vee A^{[3]} \\vee A^{[4]}', 50, 410, { size: 30, color: C.green }),
        ];
        const dnote = note(s, 'Row $d$ is all zeros: $d$ calls nothing.', 50, 500, { width: 460 });
        return { m, labels, name, lines, dnote };
      },
      steps: [
        {
          say: 'Each entry of $A \\odot A${A times A} looks for a two-step walk, so the Boolean square $A^{[2]}${A square} is exactly the adjacency matrix of $G^2${G squared}.',
          do: async (s, o) => {
            await s.all(show(o.m), ...o.labels.map(show), show(o.name));
            await o.lines[0].write();
          },
        },
        {
          say: 'Multiply by $A${A} again for $A^{[3]}${A cubed}, the matrix of $G^3${G cubed}. The ones on the diagonal are the walks that come back to where they started.',
          do: async (s, o) => {
            await s.all(o.m.setRows(A3), o.name.swap('A^{[3]}'), o.name.recolor(C.orange));
            await s.all(o.lines[1].write(), ...[0, 1, 2].map((i) => o.m.highlightCell(i, i, C.yellow)));
          },
        },
        {
          say: 'The union of two graphs on the same vertices has an edge wherever either one does, so its matrix is the Boolean sum: or the matrices entry by entry.',
          do: (s, o) => s.all(o.lines[2].write(), o.m.clearHighlights()),
        },
        {
          say: 'So the transitive closure is one Boolean sum of powers: $A^+${A plus} is $A${A} or $A^{[2]}${A square} or $A^{[3]}${A cubed} or $A^{[4]}${A to the fourth}. Every function but $d${d} can end up calling every function.',
          do: async (s, o) => {
            await s.all(o.m.setRows(APLUS), o.name.swap('A^+'), o.name.recolor(C.green), o.lines[3].write());
            await s.all(o.m.highlightRow(CV.indexOf('d'), C.muted), show(o.dnote));
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-boolean',
      kind: 'workout',
      title: 'Who can read what',
      say: 'Grab paper. Work one row of the product at a time.',
      ...boolItem(BOOL_FIXED),
      generate(rand) {
        const bits = () => Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => (rand.int(0, 99) < 45 ? 1 : 0)));
        for (let tries = 0; tries < 200; tries++) {
          const UA = bits();
          const UB = bits();
          const ones = boolProd(UA, UB).flat().filter((x) => x).length;
          if (ones >= 3 && ones <= 7 && UA.every((r) => r.some((x) => x))) return boolItem({ A: UA, B: UB });
        }
        return boolItem(BOOL_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-closure',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the key argument into your own words.',
      prompt: 'Explain why an edge of $G^k$ means a walk of length $k$ in $G$. Then explain why $G \\cup G^2 \\cup \\cdots \\cup G^n$ is the transitive closure of a graph with $n$ vertices.',
      points: [
        '$G^{k+1} = G \\circ G^k$: an edge $(x, z)$ of $G^{k+1}$ needs a $y$ with an edge of $G^k$ from $x$ to $y$ and an edge of $G$ from $y$ to $z$, so by induction it is a walk of length $k$ followed by one more edge.',
        'The union is transitive: a walk from $x$ to $y$ followed by a walk from $y$ to $z$ is a walk from $x$ to $z$.',
        'It is the smallest: any transitive relation containing the edges contains every walk, shortcut by shortcut.',
        'Powers above $n$ add nothing: a walk longer than $n$ repeats a vertex, and removing the cycle between the repeats leaves a shorter walk with the same ends.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $(x, z) \\in S \\circ R$ when some $y$ has $(x, y) \\in R$ and $(y, z) \\in S$; order matters.', 85),
          recapItem(s, '• Reflexive survives composition; symmetric, anti-reflexive, anti-symmetric and transitive can fail.', 185),
          recapItem(s, '• An edge of $G^k$ is a walk of length $k$ in $G$.', 285),
          recapItem(s, '• $R^+ = R \\cup R^2 \\cup \\cdots \\cup R^n$ is the smallest transitive relation containing $R$; with matrices, $A^+ = A \\vee A^{[2]} \\vee \\cdots \\vee A^{[n]}$.', 385),
          recapItem(s, 'Next: which graphs can be drawn without crossings, and how to color them.', 500, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Composing $R${R} and then $S${S} chains a step of $R${R} with a step of $S${S}, and the order matters.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Two reflexive relations compose to a reflexive one, but the other properties can break.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Composing a graph with itself $k${k} times gives $G^k${G to the k}, whose edges are the walks of length $k${k}.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The union of the first $n${n} powers is the transitive closure, and Boolean matrix products compute it.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: graphs that can be drawn without crossings, and how many colors their vertices need.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
