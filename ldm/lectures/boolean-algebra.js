/**
 * Lecture · Boolean algebra and circuits (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   two-values       0 and 1, product, sum and complement as tiny tables; precedence; one expression read two ways
 *   laws             the laws of Boolean algebra; simplify xy + xȳ; prove x + x̄y = x + y with the odd distributive law
 *   try-precedence   which expressions are 1 at one input (multi; misreadings of precedence named)
 *   minterms         a Boolean function as an input/output table (2-of-3 replica commit); one minterm per 1-row; sum
 *   normal-forms     DNF and CNF; sorting four expressions; CNF from the 0-rows; converting a product of sums to DNF
 *   blanks-forms     classify expressions as DNF / CNF / both / neither; count the clauses of a table's CNF
 *   complete         functional completeness: {+, ·, ¯} by DNF, De Morgan drops +, NAND alone; XOR from NANDs only
 *   try-complete     which operation set is not functionally complete (closure over 2-variable functions computed)
 *   sat-schedule     satisfiability; three meetings, two slots as CNF; no assignment works; at most 5 of 6 clauses
 *   wo-maxsat        the most clauses of a small CNF that can hold at once (generate)
 *   circuits         AND, OR and NOT gates; a circuit for x̄y + z; evaluate it; read its expression off the wires
 *   wo-circuit       design a circuit for a function given by its table (generate; written answer with a rubric)
 *   explain-boolean  minterms, completeness, satisfiability in your own words
 *   recap            the ideas
 */
import { C } from '../../lectern/src/core/stage.js';
import { svg } from '../../lectern/src/core/dom.js';

// ---------------------------------------------------------------- Boolean values (pure)

const must = (ok, msg) => {
  if (!ok) throw new Error(`boolean-algebra: ${msg}`);
};
const NOT = (a) => 1 - a;
const AND = (a, b) => a & b;
const OR = (a, b) => a | b;
const XOR = (a, b) => a ^ b;
const NAND = (a, b) => 1 - (a & b);
const NOR = (a, b) => 1 - (a | b);
const XYZ = ['x', 'y', 'z'];
/** Every assignment of 0/1 to vars, first variable slowest; `desc` lists 1…1 first (the truth-table order). */
const rows = (vars, desc = false) => {
  const n = vars.length;
  const out = Array.from({ length: 1 << n }, (_, i) => Object.fromEntries(vars.map((v, k) => [v, (i >> (n - 1 - k)) & 1])));
  return desc ? out.reverse() : out;
};
const same = (f, g, vars = XYZ) => rows(vars).every((e) => f(e) === g(e));
const bar = (v) => `\\overline{${v}}`;
const lit = (v, b) => (b ? v : bar(v));
const mintermTex = (e, vars = XYZ) => vars.map((v) => lit(v, e[v])).join('');
const maxtermTex = (e, vars = XYZ) => `(${vars.map((v) => lit(v, !e[v])).join(' + ')})`;
const isRow = (e, r, vars = XYZ) => (vars.every((v) => e[v] === r[v]) ? 1 : 0);
const ones = (f, vars = XYZ) => rows(vars, true).filter((e) => f(e));
const zeros = (f, vars = XYZ) => rows(vars, true).filter((e) => !f(e));
/** The sum of minterms of f, and a check that it really computes f. */
const sumOfMinterms = (f, vars = XYZ) => {
  const rs = ones(f, vars);
  must(same(f, (e) => (rs.some((r) => isRow(e, r, vars)) ? 1 : 0), vars), 'sum of minterms');
  return rs.map((r) => mintermTex(r, vars)).join(' + ');
};
/** The product of maxterms (one clause per 0-row), checked. */
const productOfMaxterms = (f, vars = XYZ) => {
  const rs = zeros(f, vars);
  must(same(f, (e) => (rs.every((r) => !isRow(e, r, vars)) ? 1 : 0), vars), 'product of maxterms');
  return rs.map((r) => maxtermTex(r, vars)).join('');
};
const bits = (e, vars = XYZ) => vars.map((v) => e[v]).join('');

// two-values: x + ȳz, read correctly and with the parentheses moved
const TV = { x: 1, y: 1, z: 0 };
const TV_RIGHT = OR(TV.x, AND(NOT(TV.y), TV.z));
const TV_WRONG = AND(OR(TV.x, NOT(TV.y)), TV.z);
must(TV_RIGHT !== TV_WRONG, 'precedence example must tell the readings apart');
const tbl = (head, body) => `\\begin{array}{${'c'.repeat(head.length - 1)}|c} ${head.join(' & ')} \\\\ \\hline ${body.map((r) => r.join(' & ')).join(' \\\\ ')} \\end{array}`;
const T_AND = tbl(['x', 'y', 'xy'], rows(['x', 'y']).map((e) => [e.x, e.y, AND(e.x, e.y)]));
const T_OR = tbl(['x', 'y', 'x + y'], rows(['x', 'y']).map((e) => [e.x, e.y, OR(e.x, e.y)]));
const T_NOT = tbl(['x', bar('x')], [0, 1].map((x) => [x, NOT(x)]));

// laws: every law on screen is checked over all inputs
const LAWS = [
  ['identity', 'x + 0 = x', 'x \\cdot 1 = x', (e) => [OR(e.x, 0), e.x, AND(e.x, 1), e.x]],
  ['domination', 'x + 1 = 1', 'x \\cdot 0 = 0', (e) => [OR(e.x, 1), 1, AND(e.x, 0), 0]],
  ['complement', `x + ${bar('x')} = 1`, `x${bar('x')} = 0`, (e) => [OR(e.x, NOT(e.x)), 1, AND(e.x, NOT(e.x)), 0]],
  ['idempotent', 'x + x = x', 'xx = x', (e) => [OR(e.x, e.x), e.x, AND(e.x, e.x), e.x]],
  ['absorption', 'x + xy = x', 'x(x + y) = x', (e) => [OR(e.x, AND(e.x, e.y)), e.x, AND(e.x, OR(e.x, e.y)), e.x]],
  ['distributive', 'x(y + z) = xy + xz', 'x + yz = (x + y)(x + z)', (e) => [AND(e.x, OR(e.y, e.z)), OR(AND(e.x, e.y), AND(e.x, e.z)), OR(e.x, AND(e.y, e.z)), AND(OR(e.x, e.y), OR(e.x, e.z))]],
  ['De Morgan', `${bar('x + y')} = ${bar('x')}\\,${bar('y')}`, `${bar('xy')} = ${bar('x')} + ${bar('y')}`, (e) => [NOT(OR(e.x, e.y)), AND(NOT(e.x), NOT(e.y)), NOT(AND(e.x, e.y)), OR(NOT(e.x), NOT(e.y))]],
];
for (const [name, , , f] of LAWS) {
  must(rows(XYZ).every((e) => {
    const [a, b, c, d] = f(e);
    return a === b && c === d;
  }), `law ${name}`);
}
// simplify xy + xȳ = x(y + ȳ) = x · 1 = x
must(same((e) => OR(AND(e.x, e.y), AND(e.x, NOT(e.y))), (e) => e.x), 'xy + xȳ = x');
// prove x + x̄y = x + y
must(same((e) => OR(e.x, AND(NOT(e.x), e.y)), (e) => OR(e.x, e.y)), 'x + x̄y = x + y');
const LAWS_TEX = `\\begin{array}{ll} ${LAWS.map(([, a, b]) => `${a} \\qquad & ${b}`).join(' \\\\[2pt] ')} \\end{array}`;
const SIMP = `\\begin{aligned} xy + x${bar('y')} &= x(y + ${bar('y')}) && \\text{distributive} \\\\ &= x \\cdot 1 && \\text{complement} \\\\ &= x && \\text{identity} \\end{aligned}`;
const PROVE = `\\begin{aligned} x + ${bar('x')}y &= \\part{dist}{(x + ${bar('x')})(x + y)} && \\text{distributive} \\\\ &= 1 \\cdot (x + y) && \\text{complement} \\\\ &= x + y && \\text{identity} \\end{aligned}`;

// try-precedence: which expressions are 1 at x = 1, y = 0, z = 1
const TP = { x: 1, y: 0, z: 1 };
const TP_CHOICES = [
  { id: 'a', tex: `${bar('x')}\\,y + z`, sub: `${bar('1')} \\cdot 0 + 1 = 0 + 1 = 1`, f: (e) => OR(AND(NOT(e.x), e.y), e.z), misread: `${bar('x')}(y + z)`, g: (e) => AND(NOT(e.x), OR(e.y, e.z)) },
  { id: 'b', tex: `x\\,${bar('y + z')}`, sub: `1 \\cdot ${bar('0 + 1')} = 1 \\cdot 0 = 0`, f: (e) => AND(e.x, NOT(OR(e.y, e.z))), misread: `x${bar('y')} + z`, g: (e) => OR(AND(e.x, NOT(e.y)), e.z) },
  { id: 'c', tex: 'yz + x', sub: '0 \\cdot 1 + 1 = 0 + 1 = 1', f: (e) => OR(AND(e.y, e.z), e.x), misread: 'y(z + x)', g: (e) => AND(e.y, OR(e.z, e.x)) },
  { id: 'd', tex: `${bar(`${bar('x')} + z`)}`, sub: `${bar(`${bar('1')} + 1`)} = ${bar('1')} = 0`, f: (e) => NOT(OR(NOT(e.x), e.z)), misread: `x + ${bar('z')}`, g: (e) => OR(e.x, NOT(e.z)) },
].map((c) => ({ ...c, v: c.f(TP), w: c.g(TP) }));
const TP_ANSWER = TP_CHOICES.filter((c) => c.v === 1).map((c) => c.id);
must(TP_CHOICES.every((c) => c.v !== c.w), 'every misreading flips the value');
must(TP_CHOICES.every((c) => c.sub.endsWith(`= ${c.v}`)), 'substitutions match the values');

// minterms, normal-forms: a write commits when at least two of three replicas acknowledge
const MAJ = (e) => (e.x + e.y + e.z >= 2 ? 1 : 0);
const MAJ_ONES = ones(MAJ);
const MAJ_ONE_IDX = rows(XYZ, true).flatMap((e, i) => (MAJ(e) ? [i] : []));
const MAJ_DNF = sumOfMinterms(MAJ);
const MAJ_CNF = productOfMaxterms(MAJ);
const N_FUNCS3 = 2 ** 2 ** 3;
// normal-forms: (x + y)(x̄ + z) to DNF
const CONV_A = (e) => AND(OR(e.x, e.y), OR(NOT(e.x), e.z));
const CONV_B = (e) => OR(OR(AND(e.x, NOT(e.x)), AND(e.x, e.z)), OR(AND(e.y, NOT(e.x)), AND(e.y, e.z)));
const CONV_C = (e) => OR(OR(AND(e.x, e.z), AND(NOT(e.x), e.y)), AND(e.y, e.z));
must(same(CONV_A, CONV_B) && same(CONV_B, CONV_C), 'DNF conversion');
const CONV = `\\begin{aligned} (x + y)(${bar('x')} + z) &= x${bar('x')} + xz + y${bar('x')} + yz \\\\ &= xz + ${bar('x')}y + yz \\end{aligned}`;
const FORMS = [
  { tex: `x${bar('y')} + z`, kind: 'DNF', color: C.blue },
  { tex: `(x + y)(${bar('x')} + z)`, kind: 'CNF', color: C.purple },
  { tex: `x + ${bar('y')}`, kind: 'both', color: C.green },
  { tex: `${bar('x + y')}\\,z`, kind: 'neither', color: C.red },
];

// blanks-forms
const BF = [
  { tex: `${bar('x')}y + x${bar('z')}`, kind: 'DNF' },
  { tex: `(x + ${bar('y')})\\,z`, kind: 'CNF' },
  { tex: `${bar('x')}\\,y\\,${bar('z')}`, kind: 'both' },
  { tex: `${bar('xy')} + z`, kind: 'neither' },
];
const BF_CHIPS = ['\\text{DNF}', '\\text{CNF}', '\\text{both}', '\\text{neither}'];
const BF_ONES = 3;
const BF_CLAUSES = 2 ** 3 - BF_ONES;

// complete: De Morgan and NAND, all checked
const xy = ['x', 'y'];
must(same((e) => OR(e.x, e.y), (e) => NOT(AND(NOT(e.x), NOT(e.y))), xy), 'x + y via product and complement');
must(same((e) => NOT(e.x), (e) => NAND(e.x, e.x), xy), 'not via NAND');
must(same((e) => AND(e.x, e.y), (e) => NAND(NAND(e.x, e.y), NAND(e.x, e.y)), xy), 'and via NAND');
must(same((e) => OR(e.x, e.y), (e) => NAND(NAND(e.x, e.x), NAND(e.y, e.y)), xy), 'or via NAND');
must(same((e) => XOR(e.x, e.y), (e) => NAND(NAND(e.x, NAND(e.y, e.y)), NAND(NAND(e.x, e.x), e.y)), xy), 'xor via NAND');
const UP = '\\uparrow';
const DOWN = '\\downarrow';

// try-complete: closure of the 2-variable functions (4-bit masks over xy = 00, 01, 10, 11)
const MX = 0b1100;
const MY = 0b1010;
const opMask = (op, a, b = a) => [0, 1, 2, 3].reduce((m, i) => m | (op((a >> i) & 1, (b >> i) & 1) << i), 0);
function closure(unary, binary, consts = []) {
  const seen = new Set([MX, MY, ...consts]);
  for (let grew = true; grew; ) {
    grew = false;
    const now = [...seen];
    const add = (m) => {
      if (!seen.has(m)) {
        seen.add(m);
        grew = true;
      }
    };
    for (const a of now) {
      for (const op of unary) add(opMask(op, a));
      for (const b of now) for (const op of binary) add(opMask(op, a, b));
    }
  }
  return seen;
}
const isComplete = (u, b, k) => closure(u, b, k).has(opMask(NAND, MX, MY));
const TC = [
  { id: 'a', label: `$\\{${DOWN}\\}$ (NOR)`, complete: isComplete([], [NOR]) },
  { id: 'b', label: `$\\{+,\\ ${bar('\\ \\ ')}\\}$`, complete: isComplete([NOT], [OR]) },
  { id: 'c', label: '$\\{+,\\ \\cdot\\}$', complete: isComplete([], [OR, AND]) },
  { id: 'd', label: '$\\{\\oplus,\\ \\cdot,\\ 1\\}$', complete: isComplete([], [XOR, AND], [0b1111]) },
];
const TC_ANSWER = TC.filter((c) => !c.complete);
must(TC_ANSWER.length === 1 && TC_ANSWER[0].id === 'c', 'exactly one incomplete set');

// sat-schedule: meetings A, B, C pairwise share a person; two slots (1 = morning, 0 = afternoon)
const ABC = ['a', 'b', 'c'];
const PAIRS = [['a', 'b'], ['b', 'c'], ['a', 'c']];
const SCHED = PAIRS.flatMap(([p, q]) => [[[p, 1], [q, 1]], [[p, 0], [q, 0]]]);
const clauseTex = (cl) => `(${cl.map(([v, b]) => lit(v, b)).join(' + ')})`;
const satCount = (cls, e) => cls.filter((cl) => cl.some(([v, b]) => e[v] === b)).length;
const SCHED_COUNTS = rows(ABC).map((e) => satCount(SCHED, e));
const SCHED_MAX = Math.max(...SCHED_COUNTS);
must(SCHED_MAX === SCHED.length - 1, 'schedule is unsatisfiable, one clause short');
const SCHED_BEST = rows(ABC).find((e) => satCount(SCHED, e) === SCHED_MAX);
const SMALL = [[['x', 1], ['y', 1]], [['x', 0], ['y', 1]], [['x', 1], ['y', 0]]];
const SMALL_SAT = rows(xy).filter((e) => satCount(SMALL, e) === SMALL.length);
must(SMALL_SAT.length === 1 && SMALL_SAT[0].x === 1 && SMALL_SAT[0].y === 1, 'small CNF satisfied only by x = y = 1');

// wo-maxsat: the most clauses that hold together
function maxSatItem(cls) {
  const all = rows(XYZ);
  const counts = all.map((e) => satCount(cls, e));
  const best = Math.max(...counts);
  const at = all[counts.indexOf(best)];
  const expr = cls.map(clauseTex).join('');
  const countRow = `\\begin{array}{c|${'c'.repeat(8)}} xyz & ${all.map((e) => `\\mathtt{${bits(e)}}`).join(' & ')} \\\\ \\hline \\text{true} & ${counts.join(' & ')} \\end{array}`;
  return {
    prompt: `Consider the CNF expression $$${expr}$$ with ${cls.length} clauses. What is the largest number of its clauses that one assignment of $x, y, z$ can make true at the same time?`,
    answer: { type: 'number', value: best },
    hints: [
      'A clause is true when at least one of its literals is $1$. Try to satisfy every clause first; if that fails, find the assignment that leaves the fewest clauses false.',
      `There are only $8$ assignments. Try $x = ${at.x}, y = ${at.y}, z = ${at.z}$ and count.`,
    ],
    solution: [
      `Count the true clauses under each of the $8$ assignments: $$${countRow}$$`,
      best === cls.length
        ? `The assignment $x = ${at.x}, y = ${at.y}, z = ${at.z}$ makes all ${best} clauses true, so the expression is satisfiable and the answer is $${best}$.`
        : `No assignment makes all ${cls.length} clauses true, so the expression is unsatisfiable. The best, for example $x = ${at.x}, y = ${at.y}, z = ${at.z}$, makes $${best}$ of them true.`,
    ],
  };
}
const MAXSAT_FIXED = [[['x', 1], ['y', 1]], [['x', 0], ['y', 1]], [['x', 1], ['y', 0]], [['x', 0], ['y', 0]], [['z', 1]]];
must(maxSatItem(MAXSAT_FIXED).answer.value === 4, 'fixed max-sat example');

// circuits: f = x̄y + z
const CIR = { x: 0, y: 1, z: 0 };
const CIR_NOT = NOT(CIR.x);
const CIR_AND = AND(CIR_NOT, CIR.y);
const CIR_OUT = OR(CIR_AND, CIR.z);
must(same((e) => OR(AND(NOT(e.x), e.y), e.z), (e) => (e.z || (!e.x && e.y) ? 1 : 0)), 'circuit expression');

// wo-circuit: a circuit from a table
function circuitItem({ name, f }) {
  const rs = rows(XYZ);
  const table = `\\begin{array}{ccc|c} x & y & z & f \\\\ \\hline ${rs.map((e) => `${e.x} & ${e.y} & ${e.z} & ${f(e)}`).join(' \\\\ ')} \\end{array}`;
  const one = ones(f);
  const dnf = sumOfMinterms(f);
  const negs = XYZ.filter((v) => one.some((r) => !r[v]));
  const gates = negs.length + one.length + (one.length > 1 ? 1 : 0);
  return {
    prompt: `Design a circuit of AND, OR and NOT gates (AND and OR gates may have three inputs) whose output is the function $f$ ${name}: $$${table}$$ Write its Boolean expression and describe the gates and how they are wired.`,
    answer: { type: 'proof', noun: 'circuit' },
    hints: [
      'Find the rows where $f = 1$. Each one becomes a product of all three variables, with a bar over the variables that are $0$ in that row.',
      `There are ${one.length} such rows, so ${one.length} AND gates, and one OR gate collects their outputs.`,
    ],
    solution: [
      `The 1-rows are ${one.map((r) => `$\\mathtt{${bits(r)}}$`).join(', ')}, so $$f = ${dnf}.$$`,
      `Circuit: ${negs.length ? `${negs.length} NOT gate${negs.length > 1 ? 's' : ''} make${negs.length > 1 ? '' : 's'} ${negs.map((v) => `$${bar(v)}$`).join(', ')}; ` : ''}one three-input AND gate per product (${one.length} in all); ${one.length > 1 ? 'one OR gate with ' + one.length + ' inputs adds the products' : 'the single AND gate is the output'}. That is ${gates} gates.`,
      'The laws can shrink it: two products that differ in one variable combine, as in $xy\\overline{z} + xyz = xy$, which saves gates.',
    ],
    rubric: [
      'The expression equals $1$ on exactly the rows where $f = 1$ (check at least one 1-row and one 0-row).',
      'Each product contains every variable once, plain or barred, matching its row (or a correct simplification).',
      'Every barred variable comes from a NOT gate, every product from an AND gate, and the sum from an OR gate.',
      'The wiring is stated: which signal enters which gate, and which gate gives the output.',
    ],
  };
}
const CIRCUIT_FAMILIES = [
  { name: 'that is $1$ when an odd number of the inputs are $1$ (a parity bit)', f: (e) => (e.x ^ e.y ^ e.z) },
  { name: 'that is $1$ when exactly one input is $1$', f: (e) => (e.x + e.y + e.z === 1 ? 1 : 0) },
  { name: 'that is $1$ when $x$ is $1$ and $y$ and $z$ disagree', f: (e) => AND(e.x, XOR(e.y, e.z)) },
  { name: 'that is $1$ when $z$ is $1$ and at most one of $x, y$ is $1$', f: (e) => AND(e.z, NAND(e.x, e.y)) },
];

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const fade = (m) => m.fadeIn({ shift: [0, 0] });

/** A gate symbol centred at (x, y), 80 × 64; returns the mob and its ports. */
function gate(s, kind, x, y) {
  const h = 32;
  const w = 40;
  const style = { stroke: C.ink, fill: 'none' };
  let d;
  let out;
  if (kind === 'and') {
    d = `M ${x - w} ${y - h} H ${x} A ${h} ${h} 0 0 1 ${x} ${y + h} H ${x - w} Z`;
    out = x + h;
  } else if (kind === 'or') {
    d = `M ${x - w} ${y - h} Q ${x + 5} ${y - h} ${x + w} ${y} Q ${x + 5} ${y + h} ${x - w} ${y + h} Q ${x - w + 18} ${y} ${x - w} ${y - h} Z`;
    out = x + w;
  } else {
    d = `M ${x - 30} ${y - 28} L ${x + 22} ${y} L ${x - 30} ${y + 28} Z`;
    out = x + 38;
  }
  const node = svg('g', {}, svg('path', { d, 'stroke-width': 3, 'stroke-linejoin': 'round', style }), kind === 'not' && svg('circle', { cx: x + 30, cy: y, r: 8, 'stroke-width': 3, style }));
  const mob = s.svgMob(node, { layer: 'front', x: 0, y: 0, visible: false });
  const inX = kind === 'or' ? x - 33 : kind === 'not' ? x - 30 : x - w;
  return { mob, out, inX };
}
/** A wire as a polyline of s.line segments; points [[x, y], …]. */
const wire = (s, pts) => pts.slice(1).map((p, i) => s.line(pts[i][0], pts[i][1], p[0], p[1], { color: C.muted, width: 3, visible: false }));

// ---------------------------------------------------------------- lecture

export default {
  id: 'boolean-algebra',
  title: 'Boolean algebra and circuits',
  goals: [
    'Evaluate and simplify Boolean expressions with product, sum and complement, and prove equivalences with the laws',
    'Write any Boolean function from its table as a sum of minterms, in DNF or CNF',
    'Show a set of operations is functionally complete, and rebuild a function from NAND alone',
    'Decide satisfiability, encode a scheduling problem as SAT, and design and read logic circuits',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'two-values',
      title: 'Arithmetic with two values',
      scene(s) {
        const head = s.text('Values $0$ and $1$: $0$ plays false, $1$ plays true.', { x: 480, y: 60, size: 32, visible: false });
        const tA = tc(s, T_AND, 190, 225, { size: 32 });
        const tO = tc(s, T_OR, 470, 225, { size: 32 });
        const tN = tc(s, T_NOT, 750, 225, { size: 32 });
        const prec = note(s, 'Order: complement, then product, then sum.', 80, 390, { color: C.ink });
        const e1 = tl(s, `x + ${bar('y')}\\,z = 1 + 0 \\cdot 0 = ${TV_RIGHT}`, 80, 450, { color: C.green });
        const e2 = tl(s, `(x + ${bar('y')})\\,z = (1 + 0) \\cdot 0 = ${TV_WRONG}`, 80, 520, { color: C.red });
        const at = note(s, 'at $x = 1, y = 1, z = 0$', 600, 450);
        return { head, tA, tO, tN, prec, e1, e2, at };
      },
      steps: [
        {
          say: 'This lecture goes beyond the 2400 schedule, into the algebra inside every chip. Boolean algebra works with just two values, zero and one, where zero plays false and one plays true.',
          do: (s, o) => fade(o.head),
        },
        {
          say: 'Three operations. The product $xy${x y} is one only when both are one, like and. The sum $x + y${x plus y} is one when at least one is one, so one plus one is one. The complement $\\overline{x}${x bar} flips the value.',
          do: (s, o) => s.stagger([() => o.tA.write(), () => o.tO.write(), () => o.tN.write()], 900),
        },
        {
          say: 'As in ordinary algebra there is an order: complements first, then products, then sums. So at $x = 1, y = 1, z = 0${x one, y one, z zero}, the expression $x + \\overline{y}z${x plus y bar z} is one plus zero, which is one.',
          do: async (s, o) => {
            await fade(o.prec);
            await s.all(o.e1.write(), fade(o.at));
          },
        },
        {
          say: 'Move the parentheses and the meaning changes: $(x + \\overline{y})z${the quantity x plus y bar, times z} is zero at the same input. Precedence decides which expression you wrote.',
          do: (s, o) => o.e2.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'laws',
      title: 'The laws of Boolean algebra',
      scene(s) {
        const laws = tc(s, LAWS_TEX, 480, 250, { size: 30 });
        const simp = tc(s, SIMP, 480, 175, { size: 36 });
        const prove = tc(s, PROVE, 480, 420, { size: 36 });
        const odd = note(s, 'Sums distribute over products too.', 480, 545, { anchor: [0.5, 0.5], color: C.yellow });
        return { laws, simp, prove, odd };
      },
      steps: [
        {
          say: 'Each law below is an identity that holds for every choice of zeros and ones; you can check each with a small table. Most look like ordinary algebra, with a few twists, such as $x + x = x${x plus x equals x}.',
          do: (s, o) => o.laws.write({ duration: 2200 }),
        },
        {
          say: 'Laws let you simplify. In $xy + x\\overline{y}${x y plus x y bar}, factor out $x${x}; then $y + \\overline{y}${y plus y bar} is one, and $x${x} times one is $x${x}. Whatever $y${y} is, the answer is $x${x}.',
          do: async (s, o) => {
            await o.laws.fadeOut();
            await o.simp.write({ duration: 1800 });
          },
        },
        {
          say: 'Laws also prove two expressions equal. To show $x + \\overline{x}y = x + y${x plus x bar y equals x plus y}, distribute the sum over the product, a move ordinary numbers never allow, and the complement law finishes it.',
          do: async (s, o) => {
            await o.prove.write({ duration: 1800 });
            await s.ring([o.prove, 'dist'], { color: 'yellow' });
            await fade(o.odd);
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'try-precedence',
      kind: 'try',
      title: 'Read it right',
      say: 'Your turn. Apply complements first, then products, then sums.',
      prompt: `Let $x = ${TP.x}$, $y = ${TP.y}$, $z = ${TP.z}$. Which of these expressions evaluate to $1$? Select all that apply.`,
      answer: { type: 'multi', value: TP_ANSWER },
      choices: TP_CHOICES.map((c) => ({
        id: c.id,
        label: `$${c.tex}$`,
        why: c.v
          ? `Yes, it is $1$. Reading it as $${c.misread}$ instead would give $${c.w}$.`
          : `It is $0$. You get $${c.w}$ only by misreading it as $${c.misread}$; a bar covers everything under it, and products bind before sums.`,
      })),
      hint: 'A long bar is a pair of parentheses: evaluate what is under it, then flip.',
      solution: TP_CHOICES.map((c) => `$${c.tex} = ${c.sub}$.`).concat([`So the expressions equal to $1$ are ${TP_ANSWER.map((id) => `(${id})`).join(' and ')}. Each wrong value comes from moving an implicit parenthesis.`]),
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'minterms',
      title: 'From a table to an expression',
      scene(s) {
        const t = s.truthTable({ x: 210, y: 315, size: 30, T: '1', F: '0', vars: XYZ, cols: [{ key: 'f', tex: 'f', fn: (v) => MAJ({ x: +v.x, y: +v.y, z: +v.z }) === 1 }], visible: false });
        const sig = tl(s, 'f : \\{0,1\\}^3 \\to \\{0,1\\}', 420, 70, { size: 34 });
        const count = note(s, `There are $2^{8} = ${N_FUNCS3}$ such functions.`, 420, 150, { width: 480 });
        const mins = MAJ_ONES.map((r, i) => tl(s, `\\mathtt{${bits(r)}} \\;\\to\\; ${mintermTex(r)}`, 470, 230 + 58 * i, { size: 34, color: C.green }));
        const sum = tl(s, `f = ${MAJ_DNF}`, 420, 500, { size: 34, color: C.blue });
        return { t, sig, count, mins, sum };
      },
      steps: [
        {
          say: 'A replicated database commits a write when at least two of its three replicas acknowledge. That rule is a Boolean function: three inputs, one output, fully described by an input and output table.',
          do: async (s, o) => {
            await s.all(fade(o.t), o.sig.write());
            await o.t.fillColumn('f');
          },
        },
        {
          say: 'With three inputs the table has eight rows, and each row can output zero or one, so there are $2^8${two to the eighth}, or two hundred fifty-six, different functions of three inputs.',
          do: (s, o) => fade(o.count),
        },
        {
          say: 'For each row where the output is one, write a minterm: the product of all three variables, with a bar on each one that is zero in that row. The minterm is one on that row and zero everywhere else.',
          do: async (s, o) => {
            await s.all(o.count.fadeOut(), o.t.highlightRows(MAJ_ONE_IDX, 'green'));
            await s.stagger(o.mins.map((m) => () => m.write()), 600);
          },
        },
        {
          say: 'Add the minterms. The sum is one exactly on the rows where some minterm is one, which are the rows where the function is one. Every table can be written this way.',
          do: (s, o) => o.sum.write({ duration: 1600 }),
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'normal-forms',
      title: 'Two standard shapes',
      scene(s) {
        const card = s.defCard({
          y: 120,
          width: 860,
          body: 'A **literal** is a variable or its complement. **DNF**: a sum of products of literals. **CNF**: a product of sums of literals.',
          visible: false,
        });
        const forms = FORMS.map((f, i) => [
          tl(s, f.tex, 220, 270 + 70 * i, { size: 34 }),
          note(s, f.kind, 560, 270 + 70 * i, { color: f.color }),
        ]);
        const cnfHead = note(s, 'One clause per $0$-row, each false only on its row:', 70, 280, { color: C.ink, width: 820 });
        const cnf = tc(s, `f = ${MAJ_CNF}`, 480, 350, { size: 34, color: C.purple });
        const conv = tc(s, CONV, 480, 480, { size: 34 });
        return { card, forms, cnfHead, cnf, conv };
      },
      steps: [
        {
          say: 'Programs that manipulate expressions want a standard shape. A sum of products of literals is in disjunctive normal form, D N F; a product of sums of literals is in conjunctive normal form, C N F.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'A single literal counts as a product of one literal or a sum of one, so $x + \\overline{y}${x plus y bar} is in both forms. But a bar over a whole sum is in neither, until De Morgan pushes it inward.',
          do: (s, o) => s.stagger(o.forms.map(([a, b]) => () => s.all(a.write(), fade(b))), 500),
        },
        {
          say: 'A table also gives a CNF. For each row where the output is zero, write a sum that is zero only on that row; the product of these clauses is zero exactly on the zero rows.',
          do: async (s, o) => {
            await s.all(...o.forms.flat().map((m) => m.fadeOut()));
            await fade(o.cnfHead);
            await o.cnf.write({ duration: 1600 });
          },
        },
        {
          say: 'The laws convert between forms. Multiply out $(x + y)(\\overline{x} + z)${the product of x plus y and x bar plus z}, then drop $x\\overline{x}${x x bar}, which is zero. What remains is in DNF.',
          do: (s, o) => o.conv.write({ duration: 2000 }),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-forms',
      kind: 'blanks',
      title: 'Which form is it?',
      say: 'Your turn. Look at what sits on top: a sum, a product, or a bar over something bigger than a variable.',
      prompt: 'Classify each expression as DNF, CNF, both or neither. Then count clauses.',
      lines: [
        ...BF.map((b, i) => [`${b.tex} \\text{ is in}`, { id: `f${i}`, chips: BF_CHIPS, answer: `\\text{${b.kind}}` }]),
        [`\\text{a function of } x, y, z \\text{ that is 1 on ${BF_ONES} rows: clauses in its table CNF}`, { id: 'n', answer: { type: 'number', value: BF_CLAUSES }, hint: 'One clause for each row where the output is 0.' }],
      ],
      solution: [
        `$${BF[0].tex}$ is a sum of products of literals: DNF.`,
        `$${BF[1].tex}$ is a product of the sums $(x + ${bar('y')})$ and $z$: CNF. It is not a sum of products.`,
        `$${BF[2].tex}$ is one product of literals, and also a product of one-literal sums: both.`,
        `$${bar('xy')} + z$ has a bar over a product, which is not a literal: neither. De Morgan turns it into $${bar('x')} + ${bar('y')} + z$, which is both.`,
        `The table CNF has one clause per $0$-row: $8 - ${BF_ONES} = ${BF_CLAUSES}$ clauses.`,
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'complete',
      title: 'How few operations do you need?',
      scene(s) {
        const card = s.defCard({
          y: 115,
          width: 860,
          body: 'A set of operations is **functionally complete** if every Boolean function can be written using only operations from the set.',
          visible: false,
        });
        const base = tl(s, `\\{+,\\ \\cdot,\\ ${bar('\\ \\ ')}\\} \\text{ is: every table has a sum of minterms}`, 70, 240, { size: 32 });
        const dm = tl(s, `x + y = ${bar(`${bar('x')}\\,${bar('y')}`)} \\;\\Rightarrow\\; \\{\\cdot,\\ ${bar('\\ \\ ')}\\} \\text{ is too}`, 70, 310, { size: 32, color: C.blue });
        const nand = tl(s, `x ${UP} y = ${bar('xy')}`, 70, 390, { size: 34, color: C.orange });
        const via = tl(s, `${bar('x')} = x ${UP} x \\qquad xy = (x ${UP} y) ${UP} (x ${UP} y)`, 70, 450, { size: 32 });
        const xor = tl(s, `x${bar('y')} + ${bar('x')}y = \\bigl(x ${UP} (y ${UP} y)\\bigr) ${UP} \\bigl((x ${UP} x) ${UP} y\\bigr)`, 70, 520, { size: 32, color: C.green });
        return { card, base, dm, nand, via, xor };
      },
      steps: [
        {
          say: 'Hardware is cheaper when every part is the same. So ask: which sets of operations can build every Boolean function? Such a set is called functionally complete.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Sum, product and complement are complete, because every table has a sum of minterms. De Morgan rewrites a sum as a complemented product, so product and complement alone are already enough.',
          do: (s, o) => s.stagger([() => o.base.write(), () => o.dm.write()], 1200),
        },
        {
          say: 'Go further. NAND, written $x \\uparrow y${x nand y}, is the complement of the product. NAND of $x${x} with itself is $\\overline{x}${x bar}, and a NAND of a NAND gives back the product, so NAND alone is complete.',
          do: (s, o) => s.stagger([() => o.nand.write(), () => o.via.write()], 1200),
        },
        {
          say: 'Any table converts the same way: write its sum of minterms, then replace each piece by NANDs. Here is exclusive or from NAND gates only. NOR, the complement of a sum, is complete for the same reason.',
          do: (s, o) => o.xor.write({ duration: 1800 }),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-complete',
      kind: 'try',
      title: 'The odd one out',
      say: 'Your turn. For each set, ask whether it can produce the complement of a variable.',
      prompt: 'Exactly one of these sets of operations is **not** functionally complete. Which one? ($\\downarrow$ is NOR, $\\oplus$ is exclusive or, and $1$ means the constant may be used.)',
      answer: { type: 'choice', value: TC_ANSWER[0].id },
      choices: TC.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'NOR is complete: $x \\downarrow x = \\overline{x}$, and a NOR of NORs gives back the sum, so sum and complement follow.',
          b: 'Sum and complement are complete: De Morgan gives the product, $xy = \\overline{\\overline{x} + \\overline{y}}$.',
          c: 'Right: if every input is $1$, any expression built from sums and products is $1$ as well, so $\\overline{x}$ can never be built.',
          d: 'This one is complete: $x \\oplus 1 = \\overline{x}$, and product with complement is complete.',
        }[c.id],
      })),
      hint: 'Set every variable to $1$. What can sums and products of ones ever be?',
      solution: [
        'Sum and product never turn ones into a zero: with every input $1$, every expression built from them is $1$.',
        'The complement $\\overline{x}$ is $0$ when $x = 1$, so no expression using only $+$ and $\\cdot$ equals it. The set is not complete.',
        'The other three sets each build the complement and the product (or the sum), and the set $\\{\\cdot, \\overline{\\ \\ }\\}$ is complete, so they are complete.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'sat-schedule',
      title: 'Can it ever be true?',
      scene(s) {
        const card = s.defCard({ y: 110, width: 860, body: 'An expression is **satisfiable** if some assignment of its variables makes it $1$.', visible: false });
        const small = tc(s, `${SMALL.map(clauseTex).join('')} \\;\\text{ at } x = y = 1`, 480, 230, { size: 34, color: C.green });
        const brute = note(s, 'Checking all $2^n$ assignments: hopeless for $n = 100$.', 480, 300, { anchor: [0.5, 0.5], color: C.ink });
        const g = s.graph({ x: 200, y: 340, nodes: { A: [-100, 80], B: [100, 80], C: [0, -90] }, edges: [['A', 'B'], ['B', 'C'], ['A', 'C']], nodeR: 36, size: 32, visible: false });
        const key = note(s, '$a = 1$: A in the morning', 380, 190, { color: C.ink });
        const cl = PAIRS.map(([p, q], i) => tl(s, `${p} \\ne ${q}:\\ ${clauseTex(SCHED[2 * i])}${clauseTex(SCHED[2 * i + 1])}`, 400, 270 + 62 * i, { size: 34 }));
        const verdict = tl(s, `\\text{best: } ${SCHED_MAX} \\text{ of } ${SCHED.length} \\text{ clauses}`, 400, 470, { size: 34, color: C.red });
        return { card, small, brute, g, key, cl, verdict };
      },
      steps: [
        {
          say: 'An expression is satisfiable if some assignment makes it one. This product of three clauses is satisfied by $x = 1, y = 1${x and y both one}, and by nothing else. Deciding this in general is the SAT problem.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.small.write();
          },
        },
        {
          say: 'You can always try every assignment, but with $n${n} variables there are $2^n${two to the n} of them. No one knows a method that is fast for every expression.',
          do: (s, o) => fade(o.brute),
        },
        {
          say: 'SAT is useful because many problems translate into it. Three meetings, A, B and C, every pair shares a person, and there are two slots. Let $a = 1${a equals one} mean A is in the morning, and likewise for $b${b} and $c${c}.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.small.fadeOut(), o.brute.fadeOut());
            await o.g.build();
            await fade(o.key);
          },
        },
        {
          say: 'Meetings that share a person need different slots: $(a + b)(\\overline{a} + \\overline{b})${a plus b, times a bar plus b bar} says not both afternoon and not both morning. Six clauses in all, and no assignment of the eight satisfies them: the best leaves one clause false.',
          do: async (s, o) => {
            await s.stagger(o.cl.map((m) => () => m.write()), 700);
            await o.g.highlightEdges([['A', 'B']], 'red');
            await o.verdict.write();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-maxsat',
      kind: 'workout',
      title: 'As many as possible',
      say: 'Grab paper. When not every clause can hold, find the assignment that breaks the fewest.',
      ...maxSatItem(MAXSAT_FIXED),
      generate(rand) {
        const n = rand.int(4, 6);
        const cls = Array.from({ length: n }, () => {
          const vs = rand.shuffle([...XYZ]).slice(0, rand.int(1, 3) === 1 ? 1 : 2);
          return vs.map((v) => [v, rand.int(0, 1)]);
        });
        return maxSatItem(cls);
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'circuits',
      title: 'Gates and circuits',
      scene(s) {
        const shapes = [gate(s, 'and', 190, 200), gate(s, 'or', 480, 200), gate(s, 'not', 760, 200)];
        const names = [
          tc(s, '\\text{AND: } xy', 190, 300, { size: 32 }),
          tc(s, '\\text{OR: } x + y', 480, 300, { size: 32 }),
          tc(s, `\\text{NOT: } ${bar('x')}`, 760, 300, { size: 32 }),
        ];
        // the circuit for x̄y + z
        const n = gate(s, 'not', 250, 180);
        const a = gate(s, 'and', 470, 230);
        const r = gate(s, 'or', 690, 320);
        const wires = [
          ...wire(s, [[120, 180], [n.inX, 180]]),
          ...wire(s, [[n.out, 180], [380, 180], [380, 214], [a.inX, 214]]),
          ...wire(s, [[120, 270], [380, 270], [380, 246], [a.inX, 246]]),
          ...wire(s, [[a.out, 230], [600, 230], [600, 304], [r.inX, 304]]),
          ...wire(s, [[120, 400], [600, 400], [600, 336], [r.inX, 336]]),
          ...wire(s, [[r.out, 320], [800, 320]]),
        ];
        const ins = [['x', 180], ['y', 270], ['z', 400]].map(([v, y]) => tc(s, v, 90, y, { size: 34 }));
        const out = tc(s, 'f', 830, 320, { size: 34 });
        const vals = [
          tc(s, `${CIR.x}`, 160, 150, { size: 30, color: C.blue }),
          tc(s, `${CIR.y}`, 160, 240, { size: 30, color: C.blue }),
          tc(s, `${CIR.z}`, 160, 370, { size: 30, color: C.blue }),
          tc(s, `${CIR_NOT}`, 330, 150, { size: 30, color: C.green }),
          tc(s, `${CIR_AND}`, 560, 200, { size: 30, color: C.green }),
          tc(s, `${CIR_OUT}`, 770, 290, { size: 30, color: C.green }),
        ];
        const exprs = [
          tc(s, bar('x'), 330, 150, { size: 30, color: C.orange }),
          tc(s, `${bar('x')}y`, 545, 200, { size: 30, color: C.orange }),
        ];
        const final = tc(s, `f = ${bar('x')}y + z`, 480, 500, { size: 38, color: C.orange });
        return { shapes, names, n, a, r, wires, ins, out, vals, exprs, final };
      },
      steps: [
        {
          say: 'In hardware, each operation is a gate: a small device that reads input signals and outputs one. The AND gate computes the product, the OR gate the sum, and the NOT gate, or inverter, the complement.',
          do: (s, o) => s.stagger(o.shapes.map((g, i) => () => s.all(fade(g.mob), o.names[i].write())), 600),
        },
        {
          say: 'Wire gates together and you get a circuit: an output can feed another gate, or branch to several. Here $x${x} goes through an inverter, then an AND gate with $y${y}, then an OR gate with $z${z}.',
          do: async (s, o) => {
            await s.all(...o.shapes.map((g) => g.mob.fadeOut()), ...o.names.map((m) => m.fadeOut()));
            await s.all(...o.wires.map(fade), ...o.ins.map(fade), fade(o.out), fade(o.n.mob), fade(o.a.mob), fade(o.r.mob));
          },
        },
        {
          say: 'To evaluate, push values left to right. With $x = 0, y = 1, z = 0${x zero, y one, z zero}, the inverter gives one, the AND gate gives one, and the OR gate outputs one.',
          do: (s, o) => s.stagger(o.vals.map((m) => () => fade(m)), 500),
        },
        {
          say: 'To read the expression, label each wire with what it computes: $\\overline{x}${x bar}, then $\\overline{x}y${x bar y}, and the output is $\\overline{x}y + z${x bar y plus z}. Run backwards, the same idea designs a circuit from any expression.',
          do: async (s, o) => {
            await s.all(...o.vals.slice(3).map((m) => m.fadeOut()));
            await s.stagger(o.exprs.map((m) => () => m.write()), 600);
            await o.final.write();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-circuit',
      kind: 'workout',
      title: 'Design a circuit',
      say: 'Now build one. Start from the rows where the output is one.',
      ...circuitItem(CIRCUIT_FAMILIES[0]),
      generate(rand) {
        return circuitItem(rand.pick(CIRCUIT_FAMILIES));
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-boolean',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain how to turn any input/output table into a Boolean expression, why that makes NAND alone functionally complete, and what it means for an expression to be satisfiable.',
      points: [
        'Each row with output $1$ gives a minterm: the product of all variables, barred where the row has a $0$. The sum of these minterms equals the function (a DNF); one clause per $0$-row gives a CNF instead.',
        'Since every function has a sum of minterms, $\\{+, \\cdot, \\overline{\\ \\ }\\}$ is functionally complete; De Morgan removes the sum.',
        'NAND builds the complement ($x \\uparrow x$) and the product ($(x \\uparrow y) \\uparrow (x \\uparrow y)$), so it alone is complete.',
        'An expression is satisfiable when some assignment makes it $1$; trying all $2^n$ assignments works but grows exponentially, and problems like scheduling can be written as SAT.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Product, sum and complement on $\\{0, 1\\}$; the laws simplify and prove equalities.', 95),
          recapItem(s, '• Any table is a sum of minterms (DNF), or a product of clauses (CNF).', 185),
          recapItem(s, '• $\\{\\cdot, \\overline{\\ \\ }\\}$, NAND alone and NOR alone are functionally complete.', 275),
          recapItem(s, '• SAT: is some assignment a $1$? Scheduling and many other problems encode into it.', 365),
          recapItem(s, '• Gates compute the operations; circuits and expressions translate both ways.', 455),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Boolean algebra has product, sum and complement on zero and one, and its laws simplify expressions and prove them equal.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Any table becomes a sum of minterms, which is in DNF, or a product of clauses, which is in CNF.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Product with complement is functionally complete, and so is NAND on its own, or NOR.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Satisfiability asks whether any assignment makes an expression one, and problems like scheduling translate into it.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And gates turn all of this into hardware: circuits and expressions translate in both directions.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
