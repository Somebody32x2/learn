/**
 * Lecture 35 · Binary relations and their properties (ldm/PLAN.md). CSE 2400 schedule: Nov 12.
 *
 * Beat design:
 *   pairs              hosts and the network services they run: arrow diagram, R ⊆ H × S, x R y, any number of arrows
 *   matrix             the same relation as a 0/1 matrix: read a row, a column, count |R|, 2^16 relations
 *   one-set            a relation on A = {1, …, 5} by a rule (x + y = 6): one-copy arrow diagram, a self-loop, square matrix
 *   wo-matrix          write the matrix of a rule-defined relation on four numbers (generate)
 *   reflexive          every loop / no loop / some loops: reflexive, anti-reflexive, neither, with witnesses
 *   symmetric          friendship goes both ways; one one-way arrow (following) is the counterexample; x + y = 6 vs <
 *   antisymmetric      no two-way pair of distinct elements, loops allowed; ≤; the trap: neither and both
 *   try-props          select every property of a drawn relation (only anti-symmetric holds)
 *   transitive         every two-step route needs a shortcut; checking routes; the trap x = z (siblings)
 *   matrix-props       the diagonal, the mirror, mirrored pairs of ones, and a broken route in the matrix
 *   justify            prove for arbitrary elements, refute with one counterexample: |x − y| ≤ 1 on timestamps
 *   wo-properties      select every property of a relation given by its pairs (generate)
 *   blanks-justify     y = x² on ℤ⁺: decide each property and name the element that breaks transitivity
 *   explain-props      reading the four properties off an arrow diagram; neither and both
 *   recap              the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const range = (n) => Array.from({ length: n }, (_, i) => i);
const expect = (ok, what) => {
  if (!ok) throw new Error(`relations.js: ${what}`);
};
const texSet = (xs) => `\\{${xs.join(', ')}\\}`;
const rel = (x, y, holds = true) => `${x} ${holds ? '\\mathrel{R}' : '\\not\\mathrel{R}'} ${y}`;

/** n × n 0/1 matrix of a list of index pairs. */
const matrixOf = (n, pairs) => range(n).map((i) => range(n).map((j) => (pairs.some(([a, b]) => a === i && b === j) ? 1 : 0)));
/** Index pairs of a 0/1 matrix, row by row. */
const pairsOf = (M) => M.flatMap((row, i) => row.flatMap((v, j) => (v ? [[i, j]] : [])));

/** The five properties of a relation on {0, …, n − 1} (as a 0/1 matrix), each with the witness that breaks it. */
function props(M) {
  const n = M.length;
  const R = (i, j) => M[i][j] === 1;
  const noLoop = range(n).find((i) => !R(i, i));
  const loop = range(n).find((i) => R(i, i));
  let oneWay;
  let twoWay;
  let broken;
  for (const i of range(n)) {
    for (const j of range(n)) {
      if (!oneWay && R(i, j) && !R(j, i)) oneWay = [i, j];
      if (!twoWay && i !== j && R(i, j) && R(j, i)) twoWay = [i, j];
      for (const k of range(n)) if (!broken && R(i, j) && R(j, k) && !R(i, k)) broken = [i, j, k];
    }
  }
  return {
    refl: noLoop === undefined,
    irr: loop === undefined,
    sym: !oneWay,
    anti: !twoWay,
    trans: !broken,
    noLoop,
    loop,
    oneWay,
    twoWay,
    broken,
  };
}

const PROPS = [
  { id: 'refl', label: 'reflexive' },
  { id: 'irr', label: 'anti-reflexive' },
  { id: 'sym', label: 'symmetric' },
  { id: 'anti', label: 'anti-symmetric' },
  { id: 'trans', label: 'transitive' },
];

/** One sentence per property: why it holds, or the witness that breaks it. names[i] is element i as TeX. */
function propReasons(M, names) {
  const p = props(M);
  const nm = (i) => names[i];
  return {
    refl: p.refl ? 'Reflexive: every element has a self-loop.' : `Not reflexive: $${rel(nm(p.noLoop), nm(p.noLoop), false)}$.`,
    irr: p.irr ? 'Anti-reflexive: no element has a self-loop.' : `Not anti-reflexive: $${rel(nm(p.loop), nm(p.loop))}$.`,
    sym: p.sym
      ? 'Symmetric: every pair $(x, y)$ in $R$ has its reverse $(y, x)$ in $R$ too.'
      : `Not symmetric: $${rel(nm(p.oneWay[0]), nm(p.oneWay[1]))}$ but $${rel(nm(p.oneWay[1]), nm(p.oneWay[0]), false)}$.`,
    anti: p.anti
      ? 'Anti-symmetric: no two different elements are related in both directions.'
      : `Not anti-symmetric: $${rel(nm(p.twoWay[0]), nm(p.twoWay[1]))}$ and $${rel(nm(p.twoWay[1]), nm(p.twoWay[0]))}$, yet $${nm(p.twoWay[0])} \\neq ${nm(p.twoWay[1])}$.`,
    trans: p.trans
      ? 'Transitive: every two-step route $x \\to y \\to z$ has the shortcut $x \\to z$.'
      : `Not transitive: $${rel(nm(p.broken[0]), nm(p.broken[1]))}$ and $${rel(nm(p.broken[1]), nm(p.broken[2]))}$, but $${rel(nm(p.broken[0]), nm(p.broken[2]), false)}$.`,
  };
}

// pairs, matrix: hosts and the services they run
const HOSTS = ['h_1', 'h_2', 'h_3', 'h_4'];
const SERVICES = ['web', 'mail', 'ssh', 'dns'];
const SVC = SERVICES.map((w) => `\\text{${w}}`);
const RUNS = [[0, 0], [0, 2], [1, 2], [2, 0], [2, 1], [2, 2]];
const RUNS_M = HOSTS.map((_, i) => SERVICES.map((_, j) => (RUNS.some(([a, b]) => a === i && b === j) ? 1 : 0)));
const outOf = (i) => RUNS.filter(([a]) => a === i).map(([, b]) => b);
const into = (j) => RUNS.filter(([, b]) => b === j).map(([a]) => a);
const BUSY = 2; // h_3
const IDLE_HOST = HOSTS.findIndex((_, i) => outOf(i).length === 0);
const UNUSED = SERVICES.findIndex((_, j) => into(j).length === 0);
const SSH = 2;
const YES_PAIR = [2, 1]; // h_3 R mail
const NO_PAIR = [1, 0]; // h_2 not R web
const PRODUCT = HOSTS.length * SERVICES.length;
expect(outOf(BUSY).length === 3 && IDLE_HOST === 3 && UNUSED === 3, 'h_3 runs three services, h_4 none, nobody runs dns');
expect(into(SSH).length === 3 && RUNS.length === 6 && PRODUCT === 16, 'three hosts run ssh; six pairs of sixteen');
expect(RUNS_M[YES_PAIR[0]][YES_PAIR[1]] === 1 && RUNS_M[NO_PAIR[0]][NO_PAIR[1]] === 0, 'membership examples');
const RUNS_TEX = [0, 2, 4].map((k) => RUNS.slice(k, k + 2).map(([i, j]) => `(${HOSTS[i]}, ${SVC[j]})`).join(', '));
const PAIRS_TEX = `\\begin{aligned} R = \\{ & ${RUNS_TEX[0]},\\\\ & ${RUNS_TEX[1]},\\\\ & ${RUNS_TEX[2]} \\} \\end{aligned}`;

// one-set: x R y iff x + y = 6 on {1, …, 5}
const A5 = [1, 2, 3, 4, 5];
const SUM = 6;
const SUM_PAIRS = A5.flatMap((x, i) => A5.flatMap((y, j) => (x + y === SUM ? [[i, j]] : [])));
const SUM_M = matrixOf(5, SUM_PAIRS);
const SUM_LOOPS = SUM_PAIRS.filter(([i, j]) => i === j).map(([i]) => i);
expect(SUM_LOOPS.length === 1 && A5[SUM_LOOPS[0]] === 3, 'the only self-loop of x + y = 6 is at 3');
expect(2 + 4 === SUM && 2 + 3 !== SUM && props(SUM_M).sym, 'x + y = 6: 2 R 4, not 2 R 3, symmetric');

// wo-matrix: write the matrix of a rule
const MRULES = {
  lt: { tex: () => 'x < y', fn: (x, y) => x < y },
  sum: { tex: (c) => `x + y \\le ${c}`, fn: (x, y, c) => x + y <= c },
  dist: { tex: (c) => `|x - y| = ${c}`, fn: (x, y, c) => Math.abs(x - y) === c },
  mul3: { tex: () => 'x + y \\text{ is a multiple of } 3', fn: (x, y) => (x + y) % 3 === 0 },
  gap: { tex: (c) => `y - x \\ge ${c}`, fn: (x, y, c) => y - x >= c },
  dbl: { tex: () => 'y \\ge 2x', fn: (x, y) => y >= 2 * x },
};
const bmatrix = (M) => `\\begin{bmatrix} ${M.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{bmatrix}`;
function matrixItem({ start, rule, c }) {
  const A = range(4).map((k) => start + k);
  const R = MRULES[rule];
  const M = A.map((x) => A.map((y) => (R.fn(x, y, c) ? 1 : 0)));
  const pairs = pairsOf(M).map(([i, j]) => `(${A[i]}, ${A[j]})`);
  const row0 = A.filter((y) => R.fn(A[0], y, c));
  return {
    prompt:
      `Let $A = ${texSet(A)}$ and define the relation $R$ on $A$ by $x \\mathrel{R} y \\iff ${R.tex(c)}$.\n\n` +
      'Write the matrix of $R$: rows are $x$ and columns are $y$, both in increasing order, with $1$ where $x \\mathrel{R} y$ and $0$ elsewhere.',
    answer: { type: 'matrix', value: M },
    hints: [
      'Work one row at a time: fix $x$, then test the rule on every $y$ in $A$, including $y = x$.',
      `Row $x = ${A[0]}$: the rule holds for $y \\in ${texSet(row0)}$${row0.length ? '' : ' (no $y$ at all)'}, so that row is $${A.map((y) => (row0.includes(y) ? 1 : 0)).join('\\ ')}$.`,
    ],
    solution: [
      `Test each of the $16$ pairs against $${R.tex(c)}$. The ones that pass: $R = ${texSet(pairs)}$, ${pairs.length} pairs.`,
      `Each pair $(x, y)$ puts a $1$ in row $x$, column $y$: $$M_R = ${bmatrix(M)}$$`,
      `The diagonal entries are the pairs $(x, x)$: ${M.some((r, i) => r[i]) ? `here $${A.filter((_, i) => M[i][i]).map((x) => `(${x}, ${x})`).join(', ')}$, the self-loops` : 'here none of them is in $R$'}.`,
    ],
  };
}
const MATRIX_FIXED = { start: 1, rule: 'mul3' };
const matrixOk = ({ start, rule, c }) => {
  const A = range(4).map((k) => start + k);
  const ones = A.flatMap((x) => A.filter((y) => MRULES[rule].fn(x, y, c))).length;
  return ones >= 3 && ones <= 10;
};
expect(matrixOk(MATRIX_FIXED), 'the fixed matrix problem should be a good one');

// reflexive: p, q, r, s
const PQRS = ['p', 'q', 'r', 's'];
const R_BASE = [[0, 1], [1, 2], [3, 2]];
const R_LOOPS_ALL = range(4).map((i) => [i, i]);
const R_LOOPS_SOME = [[0, 0], [2, 2]];
const R_SOME = props(matrixOf(4, [...R_BASE, ...R_LOOPS_SOME]));
expect(props(matrixOf(4, [...R_BASE, ...R_LOOPS_ALL])).refl && props(matrixOf(4, R_BASE)).irr, 'all loops: reflexive; none: anti-reflexive');
expect(!R_SOME.refl && !R_SOME.irr, 'some loops: neither');
expect(1 * 1 > 0 && !(0 * 0 > 0), 'xy > 0 is neither on the integers');

// symmetric: friends, then one follow
const FRIENDS = [[0, 1], [1, 0], [1, 2], [2, 1], [0, 3], [3, 0], [2, 2]];
const FOLLOW = [2, 3];
const S_AFTER = props(matrixOf(4, [...FRIENDS, FOLLOW]));
expect(props(matrixOf(4, FRIENDS)).sym && !S_AFTER.sym && S_AFTER.oneWay.join() === FOLLOW.join(), 'friends symmetric; the follow is the witness');

// antisymmetric
const ANTI_EDGES = [[0, 1], [1, 2], [0, 2], [3, 2], [0, 0], [3, 3]];
const NEITHER = [[0, 1], [1, 0], [1, 2]];
const BOTH = [[0, 0], [1, 1]];
const verdict = (p) => (p.sym && p.anti ? 'both' : p.sym ? 'symmetric' : p.anti ? 'anti-symmetric' : 'neither');
const NEITHER_V = verdict(props(matrixOf(3, NEITHER)));
const BOTH_V = verdict(props(matrixOf(3, BOTH)));
expect(props(matrixOf(4, ANTI_EDGES)).anti && NEITHER_V === 'neither' && BOTH_V === 'both', 'anti-symmetric examples');

// try-props
const TRY_EDGES = [[0, 0], [0, 1], [1, 2], [2, 0], [3, 3], [3, 1]];
const TRY_NAMES = ['1', '2', '3', '4'];
const TRY_M = matrixOf(4, TRY_EDGES);
const TRY_P = props(TRY_M);
const TRY_ANSWER = PROPS.filter((q) => TRY_P[q.id]).map((q) => q.id);
const TRY_WHY = propReasons(TRY_M, TRY_NAMES);
expect(TRY_ANSWER.join() === 'anti', 'try-props: only anti-symmetric holds');

// transitive
const T_BASE = [[0, 1], [1, 2]];
const T_SHORT = [0, 2];
const T_NEW = [2, 3];
const T_EDGES = [...T_BASE, T_SHORT, T_NEW];
const T_M = matrixOf(4, T_EDGES);
const T_ROUTES = range(4).flatMap((i) => range(4).flatMap((j) => range(4).flatMap((k) => (T_M[i][j] && T_M[j][k] ? [{ i, j, k, ok: T_M[i][k] === 1 }] : []))));
const T_BAD = T_ROUTES.find((r) => !r.ok);
expect(props(matrixOf(4, [...T_BASE, T_SHORT])).trans && !props(T_M).trans, 'shortcut makes it transitive; the new arrow breaks it');
expect(T_ROUTES.length === 3 && T_BAD.i === 0 && T_BAD.j === 2 && T_BAD.k === 3, 'three routes; p → r → s is the first broken one');
const routeTex = (r) => `${PQRS[r.i]} \\to ${PQRS[r.j]} \\to ${PQRS[r.k]}:\\ ${rel(PQRS[r.i], PQRS[r.k], r.ok)}\\ ${r.ok ? '\\col{green}{\\checkmark}' : '\\col{red}{\\times}'}`;

// matrix-props
const MP = [
  [1, 1, 0, 0],
  [1, 1, 1, 0],
  [0, 1, 1, 0],
  [0, 0, 0, 1],
];
const MP_P = props(MP);
expect(MP_P.refl && MP_P.sym && !MP_P.anti && !MP_P.trans, 'matrix-props: reflexive, symmetric, neither anti-symmetric nor transitive');
expect(MP_P.twoWay.join() === '0,1' && MP_P.broken.join() === '0,1,2', 'matrix-props witnesses: p, q and p → q → r');
const MP_MIRROR = pairsOf(MP).filter(([i, j]) => i < j);

// justify: |x − y| ≤ 1
const close = (x, y) => Math.abs(x - y) <= 1;
const INTS = range(7).map((k) => k - 3);
const J_ANTI = INTS.flatMap((x) => INTS.map((y) => [x, y])).find(([x, y]) => x === 0 && x < y && close(x, y) && close(y, x));
const J_TRANS = INTS.flatMap((x) => INTS.flatMap((y) => INTS.map((z) => [x, y, z]))).find(([x, y, z]) => x === 0 && x < y && y < z && close(x, y) && close(y, z) && !close(x, z));
expect(J_ANTI.join() === '0,1', 'the antisymmetry witness is 0, 1');
expect(J_TRANS.join() === '0,1,2', 'the transitivity witness is 0, 1, 2');
expect(close(0, 1) && close(1, 0), 'zero and one are close both ways');

// wo-properties
const pairsTex = (M) => texSet(pairsOf(M).map(([i, j]) => `(${i + 1}, ${j + 1})`));
function propsItem(M) {
  const p = props(M);
  const why = propReasons(M, ['1', '2', '3', '4']);
  return {
    prompt: `On $A = \\{1, 2, 3, 4\\}$, let $$R = ${pairsTex(M)}.$$ Select every property that $R$ has.`,
    answer: { type: 'multi', value: PROPS.filter((q) => p[q.id]).map((q) => q.id) },
    solution: [
      'Sketch the arrow diagram first: loops decide the first two properties, two-way arrows the next two, two-step routes the last.',
      ...PROPS.map((q) => why[q.id]),
    ],
  };
}
const PROPS_FIXED = matrixOf(4, [[0, 0], [1, 1], [2, 2], [3, 3], [0, 1], [1, 2], [0, 2], [3, 2]]);
const propsOk = (M) => {
  const p = props(M);
  const count = PROPS.filter((q) => p[q.id]).length;
  const size = pairsOf(M).length;
  return count >= 1 && count <= 3 && size >= 3 && size <= 9;
};
expect(propsOk(PROPS_FIXED), 'the fixed properties problem should be a good one');
function closeTransitive(M) {
  const T = M.map((r) => [...r]);
  for (const k of range(4)) for (const i of range(4)) for (const j of range(4)) if (T[i][k] && T[k][j]) T[i][j] = 1;
  return T;
}

// blanks-justify: x R y iff y = x² on the positive integers (brute force on 1..40)
const SQ_N = range(40).map((k) => k + 1);
const sq = (x, y) => y === x * x;
const SQ = {
  refl: SQ_N.every((x) => sq(x, x)),
  irr: SQ_N.every((x) => !sq(x, x)),
  sym: SQ_N.every((x) => SQ_N.every((y) => !sq(x, y) || sq(y, x))),
  anti: SQ_N.every((x) => SQ_N.every((y) => !(sq(x, y) && sq(y, x)) || x === y)),
  trans: SQ_N.every((x) => SQ_N.every((y) => SQ_N.every((z) => !(sq(x, y) && sq(y, z)) || sq(x, z)))),
};
const SQ_Z = 2 ** 4;
expect(!SQ.refl && !SQ.irr && !SQ.sym && SQ.anti && !SQ.trans, 'y = x²: only anti-symmetric');
expect(sq(2, 4) && sq(4, SQ_Z) && !sq(2, SQ_Z) && sq(1, 1) && !sq(2, 2), 'y = x² witnesses');
const YN = ['\\text{yes}', '\\text{no}'];
const yn = (b) => YN[b ? 0 : 1];

// ---------------------------------------------------------------- scene helpers

const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 32, anchor: [0, 0.5], visible: false, ...o });
const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
/** The relation graph on p, q, r, s used by the property beats. */
const pqrs = (s, edges, o = {}) => s.relationGraph({ x: 250, y: 330, nodes: PQRS, edges, radius: 125, ...o });
/** A property block in the right column: a colored heading, a formula, a muted line. */
function block(s, y, heading, color, tex, line) {
  return {
    head: note(s, heading, 480, y, { color }),
    tex: tl(s, tex, 480, y + 48),
    line: line ? note(s, line, 480, y + 96) : null,
  };
}
const showBlock = (s, b) => s.all(b.head.fadeIn(), b.tex.write(), b.line?.fadeIn());
const hideBlock = (s, b) => s.all(b.head.fadeOut(), b.tex.fadeOut(), b.line?.fadeOut());
/** Row and column labels around a matrix mob. */
function matrixLabels(s, m, rows, cols, o = {}) {
  const b00 = m.cellBox(0, 0);
  const top = b00.y - 34;
  const left = m.box().x - 24;
  return {
    rows: rows.map((t, i) => s.tex(t, { x: left, y: m.cellBox(i, 0).cy, size: 30, anchor: [1, 0.5], color: C.blue, visible: false, ...o })),
    cols: cols.map((t, j) => s.tex(t, { x: m.cellBox(0, j).cx, y: top, size: 30, color: C.teal, visible: false, ...o })),
  };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'relations',
  title: 'Binary relations and their properties',
  goals: [
    'Decide whether two elements are related and list the ordered pairs of a relation',
    'Draw a relation as an arrow diagram and as a 0/1 matrix, and read both',
    'Recognize reflexive, anti-reflexive, symmetric, anti-symmetric and transitive relations',
    'Prove a property for arbitrary elements, or refute it with one counterexample',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'pairs',
      title: 'A relation is a set of pairs',
      scene(s) {
        const d = s.mapDiagram({ x: 235, y: 330, domain: HOSTS, codomain: SVC, arrows: [], labels: ['H', 'S'], name: 'R', gap: 220, spacing: 72, size: 34, visible: false });
        const pairs = s.tex(PAIRS_TEX, { x: 455, y: 112, size: 30, anchor: [0, 0.5], visible: false });
        const card = s.defCard({
          x: 687,
          y: 310,
          width: 450,
          body: 'A **binary relation** from $X$ to $Y$ is a subset $R \\subseteq X \\times Y$. We write $x \\mathrel{R} y$ for $(x, y) \\in R$.',
          visible: false,
        });
        const yes = tl(s, rel(HOSTS[YES_PAIR[0]], SVC[YES_PAIR[1]]), 480, 465, { color: C.green });
        const no = tl(s, rel(HOSTS[NO_PAIR[0]], SVC[NO_PAIR[1]], false), 480, 525, { color: C.red });
        const any = note(s, 'Unlike a function: any number of arrows, even none.', 465, 485, { width: 440, color: C.ink });
        return { d, pairs, card, yes, no, any };
      },
      steps: [
        {
          say: 'Four hosts on the left, four network services on the right. Draw an arrow from a host to every service it runs.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await s.stagger(RUNS.map(([i, j]) => () => o.d.addArrow(i, j)), 300);
          },
        },
        {
          say: 'Each arrow is an ordered pair, host first and service second. The set of all six pairs is a relation $R${R} from $H${H} to $S${S}.',
          do: (s, o) => o.pairs.write({ duration: 1500 }),
        },
        {
          say: 'In general, a binary relation from $X${X} to $Y${Y} is any subset of $X \\times Y${X cross Y}. We write $x \\mathrel{R} y${x R y} when the pair is in it: $h_3${h three} runs mail, but $h_2${h two} does not run web.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.all(o.yes.write(), o.d.highlightElement('dom', YES_PAIR[0], 'green'), o.d.highlightElement('cod', YES_PAIR[1], 'green'));
            await s.all(o.no.write(), o.d.highlightElement('dom', NO_PAIR[0], 'red'), o.d.highlightElement('cod', NO_PAIR[1], 'red'));
          },
        },
        {
          say: 'Unlike a function, a relation allows any number of arrows. $h_3${h three} runs three services, $h_4${h four} runs nothing, and no host runs $\\text{dns}${D N S}.',
          do: async (s, o) => {
            await s.all(o.yes.fadeOut(), o.no.fadeOut(), o.d.clear());
            await s.all(o.any.fadeIn(), o.d.highlightElement('dom', BUSY, 'blue'));
            await s.all(o.d.highlightElement('dom', IDLE_HOST, 'yellow'), o.d.highlightElement('cod', UNUSED, 'yellow'));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'matrix',
      title: 'The matrix of a relation',
      scene(s) {
        const m = s.matrix(HOSTS.map(() => SERVICES.map(() => 0)), { x: 300, y: 340, size: 40, colGap: 52, visible: false });
        const lab = matrixLabels(s, m, HOSTS, SVC);
        const rowNote = note(s, `row $${HOSTS[BUSY]}$: ${outOf(BUSY).map((j) => SERVICES[j]).join(', ')}`, 560, 180, { color: C.blue });
        const colNote = note(s, `column ${SERVICES[SSH]}: $${into(SSH).map((i) => HOSTS[i]).join(', ')}$`, 560, 260, { color: C.teal });
        const emptyNote = note(s, `all zeros: idle $${HOSTS[IDLE_HOST]}$, unused ${SERVICES[UNUSED]}`, 560, 340, { width: 360 });
        const count = tl(s, `|R| = ${RUNS.length} \\text{ of } ${PRODUCT}`, 560, 430, { size: 34, color: C.green });
        const many = tl(s, `2^{${PRODUCT}} \\text{ relations } H \\to S`, 560, 495, { size: 32 });
        return { m, lab, rowNote, colNote, emptyNote, count, many };
      },
      steps: [
        {
          say: 'The same relation fits in a grid, its matrix: one row per host, one column per service. Put a $1${one} wherever the pair is in $R${R}, and $0${zero} everywhere else.',
          do: async (s, o) => {
            await s.all(o.m.fadeIn({ shift: [0, 0] }), ...o.lab.rows.map((t) => t.fadeIn()), ...o.lab.cols.map((t) => t.fadeIn()));
            await s.stagger(RUNS.map(([i, j]) => () => o.m.setEntry(i, j, 1)), 250);
          },
        },
        {
          say: 'A row lists everything one element is related to. Row $h_3${h three} has ones under web, mail and $\\text{ssh}${S S H}.',
          do: async (s, o) => {
            await o.m.highlightRow(BUSY, C.blue);
            await o.rowNote.fadeIn();
          },
        },
        {
          say: 'A column lists everything related to one element: three hosts run $\\text{ssh}${S S H}. A row or column of zeros is an idle host or an unused service.',
          do: async (s, o) => {
            await o.m.clearHighlights();
            await s.all(o.m.highlightCol(SSH, C.teal), o.colNote.fadeIn());
            await s.all(o.m.highlightRow(IDLE_HOST, C.yellow), o.m.highlightCol(UNUSED, C.yellow), o.emptyNote.fadeIn());
          },
        },
        {
          say: 'Counting the ones gives the size of the relation: six pairs out of sixteen. Each of the sixteen entries can be zero or one, so there are $2^{16}${two to the sixteenth} relations from $H${H} to $S${S}.',
          do: async (s, o) => {
            await o.m.clearHighlights();
            await o.count.write();
            await o.many.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'one-set',
      title: 'A relation on one set',
      scene(s) {
        const rule = tc(s, `A = ${texSet(A5)}, \\qquad x \\mathrel{R} y \\iff x + y = ${SUM}`, 480, 70, { size: 36 });
        const g = s.relationGraph({ x: 250, y: 330, nodes: A5.map(String), edges: [], radius: 140, visible: false });
        const t1 = tl(s, `2 + 4 = ${SUM},\\ \\text{so } ${rel(2, 4)}`, 560, 170, { color: C.green });
        const t2 = tl(s, `2 + 3 \\ne ${SUM},\\ \\text{so } ${rel(2, 3, false)}`, 560, 230, { color: C.red });
        const m = s.matrix(SUM_M, { x: 700, y: 345, size: 34, visible: false });
        const loopNote = note(s, `self-loop: $${rel(3, 3)}$`, 520, 545, { color: C.yellow });
        return { rule, g, t1, t2, m, loopNote };
      },
      steps: [
        {
          say: 'Often both sides are the same set: a relation on $A${A} is a subset of $A \\times A${A cross A}. Take the numbers one to five, with $x \\mathrel{R} y${x R y} when $x + y = 6${x plus y equals six}. So $2 \\mathrel{R} 4${two R four}, but two is not related to three.',
          do: async (s, o) => {
            await o.rule.write();
            await o.t1.write();
            await o.t2.write();
          },
        },
        {
          say: 'The arrow diagram now needs only one copy of each element. An arrow from $x${x} to $y${y} means $x \\mathrel{R} y${x R y}, and here every arrow has a partner going back.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await s.stagger(SUM_PAIRS.filter(([i, j]) => i !== j).map(([i, j]) => () => o.g.addEdge(i, j)), 300);
          },
        },
        {
          say: 'Three plus three is six, so three is related to itself. That arrow is a self-loop.',
          do: async (s, o) => {
            await s.all(...SUM_LOOPS.map((i) => o.g.addEdge(i, i, { color: 'yellow' })), o.g.highlightNodes(SUM_LOOPS, 'yellow'));
            await o.loopNote.fadeIn();
          },
        },
        {
          say: 'Its matrix is square, five by five. The diagonal holds the self-loops, and the other ones mirror each other across it.',
          do: async (s, o) => {
            await s.all(o.t1.fadeOut(), o.t2.fadeOut());
            await o.m.fadeIn({ shift: [0, 0] });
            await s.all(...A5.map((_, i) => o.m.highlightCell(i, i, SUM_M[i][i] ? C.yellow : C.muted)));
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-matrix',
      kind: 'workout',
      title: 'Write the matrix',
      say: 'Grab paper. Work row by row: fix $x${x}, then test every $y${y}.',
      ...matrixItem(MATRIX_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 100; tries++) {
          const rule = rand.pick(Object.keys(MRULES));
          const start = rand.int(0, 3);
          const c = { sum: 2 * start + rand.int(2, 5), dist: rand.int(1, 2), gap: rand.int(1, 2) }[rule];
          const item = { start, rule, c };
          if (matrixOk(item) && !(rule === MATRIX_FIXED.rule && start === MATRIX_FIXED.start)) return matrixItem(item);
        }
        return matrixItem(MATRIX_FIXED);
      },
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'reflexive',
      title: 'Reflexive and anti-reflexive',
      scene(s) {
        const g = pqrs(s, R_BASE, { visible: false });
        const b1 = block(s, 105, 'reflexive', C.green, '\\forall x \\in A:\\ x \\mathrel{R} x', '$\\le$ on $\\mathbb{Z}$: always $x \\le x$');
        const b2 = block(s, 255, 'anti-reflexive (irreflexive)', C.red, '\\forall x \\in A:\\ \\neg(x \\mathrel{R} x)', '$<$ on $\\mathbb{Z}$: never $x < x$');
        const b3 = block(
          s,
          405,
          'neither',
          C.yellow,
          `${rel(PQRS[R_SOME.noLoop], PQRS[R_SOME.noLoop], false)},\\ \\ ${rel(PQRS[R_SOME.loop], PQRS[R_SOME.loop])}`,
          '$xy > 0$: $1 \\cdot 1 > 0$, $0 \\cdot 0 = 0$',
        );
        return { g, b1, b2, b3 };
      },
      steps: [
        {
          say: 'Here every element has a self-loop. A relation like this is reflexive: $x \\mathrel{R} x${x R x} for every $x${x} in the set. Less than or equal is reflexive, since $x \\le x${x is at most x}.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await s.stagger(R_LOOPS_ALL.map(([i]) => () => o.g.addEdge(i, i, { color: 'green' })), 200);
            await showBlock(s, o.b1);
          },
        },
        {
          say: 'Remove every loop and you reach the opposite extreme, anti-reflexive, also called irreflexive: no element is related to itself. Strict less than is anti-reflexive.',
          do: async (s, o) => {
            await s.all(...R_LOOPS_ALL.map(([i]) => o.g.removeEdge(i, i)));
            await showBlock(s, o.b2);
          },
        },
        {
          say: 'Put back two loops and the relation is neither. $q${q} has no loop, so it is not reflexive; $p${p} has one, so it is not anti-reflexive. The rule $x y > 0${x times y is positive} on the integers is like this.',
          do: async (s, o) => {
            await s.all(...R_LOOPS_SOME.map(([i]) => o.g.addEdge(i, i, { color: 'yellow' })));
            await s.all(o.g.highlightNodes([R_SOME.noLoop], 'red'), o.g.highlightNodes([R_SOME.loop], 'yellow'));
            await showBlock(s, o.b3);
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'symmetric',
      title: 'Symmetric',
      scene(s) {
        const g = pqrs(s, [], { visible: false });
        const b1 = block(s, 105, 'symmetric', C.green, '\\forall x, y:\\ x \\mathrel{R} y \\to y \\mathrel{R} x', 'every arrow has a partner back');
        const w = S_AFTER.oneWay;
        const b2 = block(s, 255, 'not symmetric', C.red, `${rel(PQRS[w[0]], PQRS[w[1]])},\\ \\text{but } ${rel(PQRS[w[1]], PQRS[w[0]], false)}`, 'one counterexample is enough');
        const r1 = tl(s, `x + y = ${SUM}:\\ \\text{symmetric}`, 480, 420, { color: C.green });
        const r2 = tl(s, '1 < 2,\\ \\text{but } 2 \\not< 1', 480, 485, { color: C.red });
        return { g, b1, b2, r1, r2 };
      },
      steps: [
        {
          say: 'Friendship on a social network goes both ways, so every arrow has a partner coming back. That makes the relation symmetric: whenever $x \\mathrel{R} y${x R y}, also $y \\mathrel{R} x${y R x}. A self-loop is its own partner.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await s.stagger(FRIENDS.map(([i, j]) => () => o.g.addEdge(i, j)), 220);
            await showBlock(s, o.b1);
          },
        },
        {
          say: 'Following someone does not have to go both ways. One one-way arrow, from $r${r} to $s${s}, breaks symmetry: it is the counterexample.',
          do: async (s, o) => {
            await o.g.addEdge(FOLLOW[0], FOLLOW[1], { color: 'yellow' });
            await o.g.highlightNodes(FOLLOW, 'yellow');
            await showBlock(s, o.b2);
          },
        },
        {
          say: 'Rules work the same way. $x + y = 6${x plus y equals six} is symmetric, because swapping $x${x} and $y${y} leaves the sum alone. Less than is not: $1 < 2${one is less than two}, but two is not less than one.',
          do: async (s, o) => {
            await o.r1.write();
            await o.r2.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'antisymmetric',
      title: 'Anti-symmetric',
      scene(s) {
        const g = pqrs(s, [], { visible: false });
        const b1 = block(s, 105, 'anti-symmetric', C.green, 'x \\mathrel{R} y \\land y \\mathrel{R} x \\to x = y', 'no two-way pair; loops are fine');
        const ex1 = tl(s, 'x \\le y \\land y \\le x \\to x = y', 480, 300);
        const ex2 = note(s, '“is a prefix of”, on strings', 480, 360, { color: C.ink });
        const opts = { y: 265, nodes: PQRS.slice(0, 3), radius: 95, visible: false };
        const left = s.relationGraph({ ...opts, x: 250, edges: NEITHER });
        const right = s.relationGraph({ ...opts, x: 710, edges: BOTH });
        const stL = s.stamp(NEITHER_V, { x: 250, y: 440, color: 'red', size: 32 });
        const stR = s.stamp(BOTH_V, { x: 710, y: 440, color: 'teal', size: 32 });
        const trap = tc(s, '\\text{anti-symmetric} \\neq \\text{not symmetric}', 480, 530, { color: C.yellow });
        return { g, b1, ex1, ex2, left, right, stL, stR, trap };
      },
      steps: [
        {
          say: 'Anti-symmetric is about two different elements: they are never related in both directions. In symbols, if $x \\mathrel{R} y${x R y} and $y \\mathrel{R} x${y R x}, then $x = y${x equals y}. Loops are allowed.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await s.stagger(ANTI_EDGES.map(([i, j]) => () => o.g.addEdge(i, j)), 220);
            await showBlock(s, o.b1);
          },
        },
        {
          say: 'Less than or equal is anti-symmetric: $x \\le y${x at most y} and $y \\le x${y at most x} together force $x = y${x equals y}. So is “is a prefix of” for strings.',
          do: async (s, o) => {
            await o.ex1.write();
            await o.ex2.fadeIn();
          },
        },
        {
          say: 'Here is the trap: anti-symmetric does not mean not symmetric. The left relation has a two-way pair and a one-way arrow, so it is neither. The right one has only loops, so it is both.',
          do: async (s, o) => {
            await s.all(o.g.fadeOut(), hideBlock(s, o.b1), o.ex1.fadeOut(), o.ex2.fadeOut());
            await s.all(o.left.fadeIn({ shift: [0, 0] }), o.right.fadeIn({ shift: [0, 0] }));
            await o.left.highlightEdges(NEITHER.slice(0, 2), 'red');
            await o.stL.slam();
            await o.stR.slam();
            await o.trap.write();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-props',
      kind: 'try',
      title: 'Read the properties',
      say: 'Your turn. Check each property against the diagram, and find a witness for every one that fails.',
      prompt: 'The arrow diagram shows a relation $R$ on $\\{1, 2, 3, 4\\}$. Select every property that $R$ has.',
      figure(s) {
        s.relationGraph({ x: 480, y: 310, nodes: TRY_NAMES, edges: TRY_EDGES, radius: 165, nodeR: 42, size: 50 });
      },
      answer: { type: 'multi', value: TRY_ANSWER },
      choices: PROPS.map((q) => ({ id: q.id, label: q.label, why: TRY_WHY[q.id] })),
      hint: 'Loops decide reflexive and anti-reflexive, two-way arrows decide the symmetry properties, and two-step routes decide transitivity.',
      solution: [
        `Loops: ${TRY_NAMES.filter((_, i) => TRY_M[i][i]).map((x) => `$${x}$`).join(' and ')} have one, the others do not. So $R$ is neither reflexive nor anti-reflexive.`,
        `Arrows: ${TRY_WHY.sym} No arrow comes with its reverse, so ${TRY_WHY.anti.charAt(0).toLowerCase()}${TRY_WHY.anti.slice(1)}`,
        `Routes: ${TRY_WHY.trans}`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'transitive',
      title: 'Transitive',
      scene(s) {
        const g = pqrs(s, [], { visible: false });
        const b1 = block(s, 105, 'transitive', C.green, 'x \\mathrel{R} y \\land y \\mathrel{R} z \\to x \\mathrel{R} z', 'two steps ⇒ a one-step shortcut');
        const routes = T_ROUTES.map((r, k) => tl(s, routeTex(r), 480, 260 + 46 * k, { size: 30 }));
        const trapHead = note(s, 'the trap: $x$ and $z$ may be equal', 480, 425, { color: C.yellow });
        const trap = tl(s, 'x \\mathrel{R} y \\land y \\mathrel{R} x \\to x \\mathrel{R} x', 480, 475);
        const sib = note(s, '“is a sibling of” is not transitive', 480, 530, { color: C.ink });
        return { g, b1, routes, trapHead, trap, sib };
      },
      steps: [
        {
          say: 'Transitive means two steps can always be done in one: if $x \\mathrel{R} y${x R y} and $y \\mathrel{R} z${y R z}, then $x \\mathrel{R} z${x R z}. In the picture, every two-step route needs a direct shortcut.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await s.stagger(T_BASE.map(([i, j]) => () => o.g.addEdge(i, j)), 300);
            await o.g.addEdge(T_SHORT[0], T_SHORT[1], { color: 'green' });
            await showBlock(s, o.b1);
          },
        },
        {
          say: 'Add an arrow from $r${r} to $s${s} and check every route again. $p${p} to $r${r} to $s${s} has no shortcut from $p${p} to $s${s}, so the relation is not transitive any more.',
          do: async (s, o) => {
            await o.g.addEdge(T_NEW[0], T_NEW[1], { color: 'yellow' });
            await s.stagger(o.routes.map((r) => () => r.write()), 400);
            await o.g.highlightNodes([T_BAD.i, T_BAD.k], 'red');
          },
        },
        {
          say: 'The trap: $x${x} and $z${z} may be the same element. Sam is Lee’s sibling and Lee is Sam’s, but Sam is not Sam’s own sibling, so “is a sibling of” is not transitive.',
          do: async (s, o) => {
            await o.trapHead.fadeIn();
            await o.trap.write();
            await o.sib.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'matrix-props',
      title: 'Properties in the matrix',
      scene(s) {
        const m = s.matrix(MP, { x: 270, y: 330, size: 40, colGap: 40 });
        const lab = matrixLabels(s, m, PQRS, PQRS, { visible: true });
        const lines = [
          { str: 'diagonal all $1$: reflexive (all $0$: anti-reflexive)', color: C.green },
          { str: 'mirror image across the diagonal: symmetric', color: C.teal },
          { str: `a mirrored pair of $1$s: not anti-symmetric`, color: C.red },
          { str: `$1$s at $(${PQRS[0]}, ${PQRS[1]})$, $(${PQRS[1]}, ${PQRS[2]})$, but $0$ at $(${PQRS[0]}, ${PQRS[2]})$: not transitive`, color: C.yellow },
        ].map((l, k) => note(s, l.str, 500, 130 + 110 * k, { width: 410, color: l.color }));
        return { m, lab, lines };
      },
      steps: [
        {
          say: 'The properties show up in the matrix too. The diagonal holds the self-loops: all ones means reflexive, all zeros means anti-reflexive.',
          do: async (s, o) => {
            await s.stagger(PQRS.map((_, i) => () => o.m.highlightCell(i, i, C.green)), 150);
            await o.lines[0].fadeIn();
          },
        },
        {
          say: 'Symmetric means the matrix mirrors across its diagonal: row $x${x}, column $y${y} matches row $y${y}, column $x${x}. This one does.',
          do: async (s, o) => {
            await o.m.clearHighlights();
            await s.stagger(MP_MIRROR.map(([i, j]) => () => s.all(o.m.highlightCell(i, j, C.teal), o.m.highlightCell(j, i, C.teal))), 300);
            await o.lines[1].fadeIn();
          },
        },
        {
          say: 'Anti-symmetric means no mirrored pair of ones off the diagonal. Here $p${p} and $q${q} are related both ways, so this relation is not anti-symmetric.',
          do: async (s, o) => {
            await o.m.clearHighlights();
            const [i, j] = MP_P.twoWay;
            await s.all(o.m.highlightCell(i, j, C.red), o.m.highlightCell(j, i, C.red));
            await o.lines[2].fadeIn();
          },
        },
        {
          say: 'Transitivity is harder to spot: hunt for a one at $x, y${x y} and a one at $y, z${y z} with a zero at $x, z${x z}. Here $p \\mathrel{R} q${p R q} and $q \\mathrel{R} r${q R r}, but $p${p} is not related to $r${r}.',
          do: async (s, o) => {
            await o.m.clearHighlights();
            const [i, j, k] = MP_P.broken;
            await s.all(o.m.highlightCell(i, j, C.blue), o.m.highlightCell(j, k, C.blue));
            await o.m.highlightCell(i, k, C.yellow);
            await o.lines[3].fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'justify',
      title: 'Prove it or find a counterexample',
      scene(s) {
        const head = tc(s, 'x \\mathrel{T} y \\iff |x - y| \\le 1 \\qquad (\\text{timestamps } x, y \\in \\mathbb{R})', 480, 75, { size: 34 });
        const rule = note(s, 'to prove: arbitrary elements · to refute: one counterexample', 480, 135, { anchor: [0.5, 0.5], align: 'center', color: C.muted });
        const [a0, a1] = J_ANTI;
        const [x, y, z] = J_TRANS;
        const rows = [
          { name: 'reflexive ✓', color: C.green, tex: '|x - x| = 0 \\le 1' },
          { name: 'symmetric ✓', color: C.green, tex: '|y - x| = |x - y|' },
          { name: 'anti-symmetric ✗', color: C.red, tex: `${a0} \\mathrel{T} ${a1},\\ ${a1} \\mathrel{T} ${a0},\\ ${a0} \\ne ${a1}` },
          { name: 'transitive ✗', color: C.red, tex: `${x} \\mathrel{T} ${y},\\ ${y} \\mathrel{T} ${z},\\ \\text{but } |${x} - ${z}| = ${Math.abs(x - z)} > 1` },
        ].map((r, k) => ({
          name: note(s, r.name, 60, 210 + 80 * k, { color: r.color }),
          tex: tl(s, r.tex, 340, 210 + 80 * k),
        }));
        const moral = note(s, 'close to close is not always close', 480, 535, { anchor: [0.5, 0.5], align: 'center', color: C.yellow });
        return { head, rule, rows, moral };
      },
      steps: [
        {
          say: 'Each property is a for all statement. To prove one, argue for arbitrary elements; to refute it, one counterexample is enough. Take timestamps, with $x \\mathrel{T} y${x T y} when $|x - y| \\le 1${x and y are at most one second apart}.',
          do: async (s, o) => {
            await o.head.write();
            await o.rule.fadeIn();
          },
        },
        {
          say: 'Reflexive: any time is zero seconds from itself. Symmetric: $|y - x| = |x - y|${the distance from y to x equals the distance from x to y}, so closeness goes both ways.',
          do: async (s, o) => {
            await s.all(o.rows[0].name.fadeIn(), o.rows[0].tex.write());
            await s.all(o.rows[1].name.fadeIn(), o.rows[1].tex.write());
          },
        },
        {
          say: 'Not anti-symmetric: two different times one second apart are related in both directions.',
          do: (s, o) => s.all(o.rows[2].name.fadeIn(), o.rows[2].tex.write()),
        },
        {
          say: 'Not transitive: zero is close to one, and one is close to two, but zero and two are two seconds apart. Close to close is not always close.',
          do: async (s, o) => {
            await s.all(o.rows[3].name.fadeIn(), o.rows[3].tex.write());
            await o.moral.fadeIn();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-properties',
      kind: 'workout',
      title: 'Which properties?',
      say: 'Grab paper. For each property, either say why it holds or write down the witness that breaks it.',
      choices: PROPS.map((q) => ({ id: q.id, label: q.label })),
      hints: [
        'Draw the arrow diagram. Loops: every element, or none? Two-way arrows between different elements? Two-step routes without a shortcut?',
        'For transitivity, go through each arrow $x \\to y$ and each arrow leaving $y$; the shortcut from $x$ must be in $R$ (a loop when $z = x$).',
      ],
      ...propsItem(PROPS_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          let M = range(4).map((i) => range(4).map((j) => (i !== j && rand.int(0, 99) < 30 ? 1 : 0)));
          const loops = rand.pick(['all', 'none', 'some']);
          M = M.map((r, i) => r.map((v, j) => (i === j ? (loops === 'all' ? 1 : loops === 'none' ? 0 : rand.int(0, 1)) : v)));
          if (rand.int(0, 2) === 0) M = M.map((r, i) => r.map((v, j) => v || M[j][i]));
          if (rand.int(0, 2) === 0) M = closeTransitive(M);
          if (propsOk(M) && pairsTex(M) !== pairsTex(PROPS_FIXED)) return propsItem(M);
        }
        return propsItem(PROPS_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-justify',
      kind: 'blanks',
      title: 'Squares on the positive integers',
      say: 'Now a rule on all positive integers. Decide each property, then name the number that breaks transitivity.',
      prompt: 'On $\\mathbb{Z}^+$, let $x \\mathrel{R} y \\iff y = x^2$. Decide each property, then finish the counterexample.',
      lines: [
        ['\\text{reflexive?}\\ ', { id: 'refl', chips: YN, answer: yn(SQ.refl), hint: 'Is $2 = 2^2$?' }],
        ['\\text{anti-reflexive?}\\ ', { id: 'irr', chips: YN, answer: yn(SQ.irr), hint: 'Is there a positive integer with $x = x^2$?' }],
        ['\\text{symmetric?}\\ ', { id: 'sym', chips: YN, answer: yn(SQ.sym), hint: 'Compare $2 \\mathrel{R} 4$ with $4 \\mathrel{R} 2$.' }],
        ['\\text{anti-symmetric?}\\ ', { id: 'anti', chips: YN, answer: yn(SQ.anti), hint: 'If $y = x^2$ and $x = y^2$, then $x = x^4$.' }],
        [`2 \\mathrel{R} 4,\\ \\ 4 \\mathrel{R} z,\\ \\text{but } 2 \\not\\mathrel{R} z \\ \\text{ for } z = `, { id: 'z', answer: { type: 'number', value: String(SQ_Z) }, hint: '$4 \\mathrel{R} z$ means $z = 4^2$.' }],
      ],
      solution: [
        `Not reflexive: $2^2 = 4 \\ne 2$, so $${rel(2, 2, false)}$. Not anti-reflexive: $1^2 = 1$, so $${rel(1, 1)}$.`,
        `Not symmetric: $${rel(2, 4)}$ since $4 = 2^2$, but $${rel(4, 2, false)}$ since $4^2 = 16 \\ne 2$.`,
        'Anti-symmetric: if $y = x^2$ and $x = y^2$, then $x = x^4$, so $x^3 = 1$ and $x = 1 = y$. Different numbers are never related both ways.',
        `Not transitive: $${rel(2, 4)}$ and $${rel(4, SQ_Z)}$, but $${rel(2, SQ_Z, false)}$ because $2^2 = 4 \\ne ${SQ_Z}$. Squaring twice gives the fourth power, not the square.`,
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-props',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the four properties into your own words.',
      prompt:
        'Describe how to decide from an arrow diagram whether a relation on a set is reflexive, symmetric, anti-symmetric and transitive. Then explain how one relation can be neither symmetric nor anti-symmetric, and how another can be both.',
      points: [
        'Reflexive: every element has a self-loop (anti-reflexive: none does); one element without a loop refutes reflexive.',
        'Symmetric: every arrow $x \\to y$ comes with its reverse $y \\to x$; one one-way arrow refutes it.',
        'Anti-symmetric: no two different elements have arrows both ways; loops do not matter.',
        'Transitive: every two-step route $x \\to y \\to z$ has the direct arrow $x \\to z$, including $z = x$, where it is a loop.',
        'Neither: one two-way pair plus one one-way arrow. Both: a relation with only loops (or no arrows at all).',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A relation from $X$ to $Y$ is a set of pairs, a subset of $X \\times Y$; $x \\mathrel{R} y$ means $(x, y) \\in R$.', 95),
          recapItem(s, '• Arrow diagrams and $0/1$ matrices show the same pairs; on one set, loops sit on the diagonal.', 185),
          recapItem(s, '• Reflexive: every loop. Anti-reflexive: no loop. Symmetric: every arrow has its reverse.', 275),
          recapItem(s, '• Anti-symmetric: no two-way pair of different elements. Transitive: every two-step route has a shortcut.', 365),
          recapItem(s, 'Next: relations on one set as directed graphs, with walks, paths and cycles.', 475, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A relation is a set of ordered pairs, and $x \\mathrel{R} y${x R y} says the pair is in it.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Arrow diagrams and zero-one matrices show the same pairs, and on one set the self-loops sit on the diagonal.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Reflexive means every element has a loop, anti-reflexive means none does, and symmetric means every arrow comes back. Anti-symmetric forbids two-way pairs, and transitive asks for a shortcut on every two-step route.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0], delay: 600 })),
        },
        {
          say: 'Next time: a relation on one set is a directed graph, and we follow its arrows in walks, paths and cycles.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
