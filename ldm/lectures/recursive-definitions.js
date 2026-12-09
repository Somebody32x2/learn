/**
 * Lecture 29 · Recursive definitions and structural induction (ldm/PLAN.md). CSE 2400 schedule: Oct 27.
 *
 * Beat design:
 *   recursive-function   bits(n) = 1 + bits(⌊n/2⌋), bits(1) = 1: the calls for 13 go down, the values come back up
 *   recursive-set        basis 3, rule x, y ∈ S ⇒ x + y ∈ S: elements appear round by round on a number line; 7 never does
 *   strings              Σ* from λ by appending one symbol; abb in three steps; length and reverse defined on that structure
 *   try-function         h(λ) = 0, h(w0) = 2h(w), h(w1) = 2h(w) + 1: the value of h(1101) (wrong readings computed)
 *   formulas             propositional formulas from p, q, r with ¬, ∧, ∨: a parse tree built bottom-up; non-members
 *   trees                full binary trees: a single vertex, or a new root over two of them; leaves vs internal vertices
 *   blanks-build         last rule of a formula, number of rule applications, sizes of a combined tree, membership in S
 *   structural-induction the principle (base case per basis element, one inductive step per rule); S ⊆ multiples of 3
 *   tree-proof           every full binary tree has L = I + 1, by structural induction (s.proof)
 *   converse-trap        vars = bin + 1 for every formula; the ¬ rule needs its own case; p ∧ q and 0 show the converse fails
 *   try-step             the inductive hypothesis in the (φ ∧ ψ) case
 *   wo-members           list the elements of a recursively defined set up to N (generate)
 *   explain-structural   why a base case and one case per rule prove a property for the whole set
 *   recap                definitions with a basis and rules; structural induction
 */
import { C } from '../../lectern/src/core/stage.js';
import { expect, range, recapItem, traceTable } from './_sequences-lib.js';

// ---------------------------------------------------------------- data (pure)

// recursive-function: bits(1) = 1, bits(n) = 1 + bits(⌊n/2⌋)
const bits = (n) => (n === 1 ? 1 : 1 + bits(Math.floor(n / 2)));
range(1, 300).forEach((n) => expect(bits(n) === n.toString(2).length, `bits(${n})`));
const B_N = 13;
const B_CALLS = [];
for (let n = B_N; ; n = Math.floor(n / 2)) {
  B_CALLS.push(n);
  if (n === 1) break;
}
const B_VALS = B_CALLS.map(bits);
expect(B_CALLS.join() === '13,6,3,1' && B_VALS.join() === '4,3,2,1', 'bits(13) calls');

// recursive-set: basis 3, rule x, y ∈ S ⇒ x + y ∈ S
function sumRounds(basis, max, rounds) {
  const out = [basis.filter((x) => x <= max)];
  let have = new Set(out[0]);
  for (let k = 1; k <= rounds; k++) {
    const add = new Set();
    for (const x of have) for (const y of have) if (x + y <= max && !have.has(x + y)) add.add(x + y);
    out.push([...add].sort((a, b) => a - b));
    have = new Set([...have, ...add]);
  }
  return { rounds: out, all: [...have].sort((a, b) => a - b) };
}
const SR = sumRounds([3], 24, 3);
expect(SR.rounds.map((r) => r.join(' ')).join('|') === '3|6|9 12|15 18 21 24', 'rounds of S');
const S30 = sumRounds([3], 30, 6).all;
expect(S30.join() === range(1, 10).map((k) => 3 * k).join(), 'S up to 30 = positive multiples of 3');

// strings over {a, b}: build, length, reverse
const STR = 'abb';
const len = (w) => (w === '' ? 0 : len(w.slice(0, -1)) + 1);
const rev = (w) => (w === '' ? '' : w.at(-1) + rev(w.slice(0, -1)));
expect(len(STR) === 3 && rev(STR) === 'bba', 'length and reverse');

// try-function: h(λ) = 0, h(w0) = 2h(w), h(w1) = 2h(w) + 1
const h = (w) => (w === '' ? 0 : 2 * h(w.slice(0, -1)) + Number(w.at(-1)));
const H_W = '1101';
const H_OPTS = [
  { v: h(H_W), why: `Right: $h(1) = 1$, $h(11) = 3$, $h(110) = 6$, $h(1101) = 13$. The function reads the string as a binary number.` },
  { v: h(rev(H_W)), why: 'That reads the string from the right. The rule peels off the **last** symbol, so the last symbol is the ones digit.' },
  { v: [...H_W].filter((c) => c === '1').length, why: 'That counts the ones. The rule doubles before it adds, so earlier symbols are worth more.' },
  { v: len(H_W), why: 'That is the length of the string, the number of times the rule is applied, not the value of $h$.' },
];
expect(H_OPTS[0].v === 13 && new Set(H_OPTS.map((o) => o.v)).size === 4, 'try-function choices');
const H_STEPS = range(1, H_W.length).map((k) => [H_W.slice(0, k), h(H_W.slice(0, k))]);
const H_CHOICES = [...H_OPTS].sort((x, y) => x.v - y.v).map((o, i) => ({ id: `h${i}`, label: `$${o.v}$`, v: o.v, why: o.why }));
const H_ANSWER = H_CHOICES.find((c) => c.v === h(H_W)).id;

// formulas: AST, TeX, counts, and a membership parser (~ not, & and, | or)
const V = (x) => ({ v: x });
const NOT = (a) => ({ op: 'not', a });
const AND = (a, b) => ({ op: 'and', a, b });
const OR = (a, b) => ({ op: 'or', a, b });
const fTex = (f) => (f.v ? f.v : f.op === 'not' ? `\\neg ${fTex(f.a)}` : `(${fTex(f.a)} \\${f.op === 'and' ? 'land' : 'lor'} ${fTex(f.b)})`);
const fAscii = (f) => (f.v ? f.v : f.op === 'not' ? `~${fAscii(f.a)}` : `(${fAscii(f.a)}${f.op === 'and' ? '&' : '|'}${fAscii(f.b)})`);
const vars = (f) => (f.v ? 1 : f.op === 'not' ? vars(f.a) : vars(f.a) + vars(f.b));
const bin = (f) => (f.v ? 0 : f.op === 'not' ? bin(f.a) : bin(f.a) + bin(f.b) + 1);
const conns = (f) => (f.v ? 0 : f.op === 'not' ? 1 + conns(f.a) : 1 + conns(f.a) + conns(f.b));
/** Is the string (ASCII form) in F? Recursive descent that must use the whole string. */
function isFormula(str) {
  let i = 0;
  const parse = () => {
    const c = str[i];
    if ('pqr'.includes(c) && c !== undefined) return ++i, true;
    if (c === '~') return ++i, parse();
    if (c === '(') {
      i++;
      if (!parse()) return false;
      if (str[i] !== '&' && str[i] !== '|') return false;
      i++;
      if (!parse()) return false;
      if (str[i] !== ')') return false;
      i++;
      return true;
    }
    return false;
  };
  return parse() && i === str.length;
}
const F1 = AND(NOT(V('p')), OR(V('q'), V('r')));
const F2 = AND(OR(V('p'), V('q')), NOT(V('r')));
expect(fTex(F1) === '(\\neg p \\land (q \\lor r))' && isFormula(fAscii(F1)) && isFormula(fAscii(F2)), 'formula examples');
const NON = [
  { tex: '\\neg\\neg p', ascii: '~~p' },
  { tex: 'p \\land q', ascii: 'p&q' },
  { tex: '(p \\lor)', ascii: '(p|)' },
];
NON.forEach((x) => (x.member = isFormula(x.ascii)));
expect(NON.map((x) => x.member).join() === 'true,false,false', 'members and non-members');
const TABLE_F = [V('p'), NOT(V('p')), AND(V('p'), V('q')), F1, F2];
TABLE_F.forEach((f) => expect(vars(f) === bin(f) + 1, `vars = bin + 1 for ${fAscii(f)}`));
const TABLE_ROWS = TABLE_F.map((f) => [fTex(f), String(vars(f)), String(bin(f))]);
expect(isFormula('(p&q)') && !isFormula('p&q') && vars(AND(V('p'), V('q'))) === 2, 'p ∧ q without parentheses');

// full binary trees: null = single vertex, [l, r] = new root over l and r
const leaves = (t) => (t === null ? 1 : leaves(t[0]) + leaves(t[1]));
const internal = (t) => (t === null ? 0 : 1 + internal(t[0]) + internal(t[1]));
let FBT = [null];
for (let round = 0; round < 3; round++) {
  const next = [...FBT];
  for (const a of FBT) for (const b of FBT) next.push([a, b]);
  FBT = next;
}
expect(FBT.length === 42 && FBT.every((t) => leaves(t) === internal(t) + 1), 'L = I + 1 on every tree built in 3 rounds');
const T0 = null;
const T1 = [null, null];
const T2 = [T1, null];
const TREE_COUNTS = [T0, T1, T2].map((t) => ({ L: leaves(t), I: internal(t) }));
expect(TREE_COUNTS.map((c) => `${c.L}${c.I}`).join() === '10,21,32', 'tree counts');

// blanks-build
const LAST_RULE = { and: '(\\varphi \\land \\psi)', or: '(\\varphi \\lor \\psi)', not: '\\neg\\varphi' };
const BB_RULE = LAST_RULE[F2.op];
const BB_APPS = conns(F2);
expect(BB_APPS === 3, 'rule applications');
const BT1 = [[null, null], [null, null]];
const BT2 = [null, null];
const BT = [BT1, BT2];
const vtx = (t) => leaves(t) + internal(t);
expect(vtx(BT1) === 7 && leaves(BT1) === 4 && vtx(BT2) === 3 && leaves(BT2) === 2, 'blanks trees');
const BB_V = vtx(BT);
const BB_L = leaves(BT);
expect(BB_V === 11 && BB_L === 6, 'combined tree');
const BB_IN = 20;
const BB_MEMBER = S30.includes(BB_IN);
expect(!BB_MEMBER, '20 is not in S');

// wo-members: basis b; rules x ⇒ x + p, x ⇒ q·x; elements ≤ N
function closure(b, p, q, N) {
  const have = new Set([b]);
  const rounds = [[b]];
  let frontier = [b];
  while (frontier.length) {
    const next = [];
    for (const x of frontier) for (const y of [x + p, q * x]) if (y <= N && !have.has(y)) {
      have.add(y);
      next.push(y);
    }
    if (next.length) rounds.push(next.sort((u, v) => u - v));
    frontier = next;
  }
  return { all: [...have].sort((u, v) => u - v), rounds };
}
function memItem({ b, p, q, N }) {
  const { all, rounds } = closure(b, p, q, N);
  return {
    prompt: `A set $S$ of integers is defined recursively.\n\n- **Basis:** $${b} \\in S$.\n- **Rules:** if $x \\in S$, then $x + ${p} \\in S$ and $${q}x \\in S$.\n\nList every element of $S$ that is at most $${N}$, separated by commas.`,
    answer: { type: 'set', value: all.map(String) },
    hints: [
      `Start from $${b}$ and apply both rules to every element you have, round by round. Both rules make positive numbers bigger, so anything above $${N}$ can be dropped.`,
      `The first round gives $${b + p}$ and $${q * b}$. Keep going until a round adds nothing new at most $${N}$.`,
    ],
    solution: [
      rounds.map((r, k) => `- round ${k}: $${r.join(', ')}$`).join('\n'),
      `By the exclusion rule nothing else is in $S$, so the elements up to $${N}$ are $\\{${all.join(', ')}\\}$: ${all.length} numbers.`,
    ],
  };
}
const MEM_FIXED = { b: 2, p: 5, q: 3, N: 30 };
expect(closure(2, 5, 3, 30).all.join() === '2,6,7,11,12,16,17,18,21,22,23,26,27,28', 'wo-members fixed');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const proofBox = (s, y = 40, height = 520) => s.proof({ y, width: 900, height, size: 30 });

/** Node offsets for drawing a full binary tree (null = leaf) centered on its root. */
function treeLayout(t, { dx = 140, dy = 90 } = {}) {
  const nodes = [];
  const edges = [];
  let n = 0;
  const walk = (u, x, y, spread) => {
    const id = `v${n++}`;
    nodes.push([id, x, y]);
    if (u !== null) {
      const l = walk(u[0], x - spread, y + dy, spread / 2);
      const r = walk(u[1], x + spread, y + dy, spread / 2);
      edges.push([id, l], [id, r]);
    }
    return id;
  };
  walk(t, 0, 0, dx / 2);
  return { nodes, edges };
}
const blankLabels = (nodes) => Object.fromEntries(nodes.map(([id]) => [id, ' ']));

// ---------------------------------------------------------------- lecture

export default {
  id: 'recursive-definitions',
  title: 'Recursive definitions and structural induction',
  goals: [
    'Evaluate a recursively defined function by unwinding it to the base case',
    'Read a recursive definition of a set: basis, rules, and the exclusion rule',
    'Define sets of strings, formulas and trees recursively, and show that an element is (or is not) in such a set',
    'Prove a property of every element of a recursively defined set by structural induction',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'recursive-function',
      title: 'A function defined by itself',
      scene(s) {
        const base = tl(s, '\\text{bits}(1) = 1', 60, 75, { color: C.blue });
        const rule = tl(s, '\\text{bits}(n) = 1 + \\text{bits}(\\lfloor n/2 \\rfloor) \\quad (n \\ge 2)', 60, 140, { color: C.teal });
        const ys = B_CALLS.map((_, k) => 240 + 68 * k);
        const calls = B_CALLS.map((n, k) => tl(s, k === B_CALLS.length - 1 ? `\\text{bits}(${n}) = 1` : `\\text{bits}(${n}) = 1 + \\text{bits}(${B_CALLS[k + 1]})`, 80, ys[k], { size: 32, color: k === B_CALLS.length - 1 ? C.blue : C.ink }));
        const vals = B_VALS.map((v, k) => tc(s, `= ${v}`, 640, ys[k], { size: 32, color: C.green }));
        const up = s.arrow(720, ys.at(-1), 720, ys[0], { color: C.green, width: 3, visible: false });
        const down = s.arrow(52, ys[0] - 20, 52, ys.at(-1) + 20, { color: C.muted, width: 3, visible: false });
        const check = tl(s, `${B_N} = 1101_2: \\ ${B_VALS[0]} \\text{ bits}`, 560, 530, { size: 32, color: C.green });
        return { base, rule, calls, vals, up, down, check };
      },
      steps: [
        {
          say: 'How many binary digits does a positive integer need? One needs one bit. A bigger number needs one bit more than half of it, rounded down.',
          do: async (s, o) => {
            await o.base.write();
            await o.rule.write();
          },
        },
        {
          say: 'That is a recursive definition: a base case, and a rule that gives the value from the value at a smaller input. To find bits of thirteen, the calls go down: six, three, then one.',
          do: async (s, o) => {
            await o.down.draw();
            await s.stagger(o.calls.map((c) => () => c.write()), 500);
          },
        },
        {
          say: 'The base case answers directly, and the values come back up: one, two, three, four.',
          do: async (s, o) => {
            await o.up.draw();
            await s.stagger([...o.vals].reverse().map((v) => () => v.fadeIn({ shift: [0, 8] })), 350);
          },
        },
        {
          say: 'Thirteen is one one zero one in binary: four bits. The input shrinks at every call, so the calls always reach the base case.',
          do: (s, o) => o.check.write(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'recursive-set',
      title: 'A set built from rules',
      scene(s) {
        const basis = note(s, 'Basis: $3 \\in S$.', 60, 70, { color: C.blue, size: 32 });
        const rule = note(s, 'Rule: if $x \\in S$ and $y \\in S$, then $x + y \\in S$.', 60, 125, { color: C.teal, size: 32 });
        const excl = note(s, 'Exclusion: nothing else is in $S$.', 60, 180, { color: C.purple, size: 32 });
        const nl = s.numberLine({ x: 480, y: 330, width: 800, range: [0, 24], ticks: 1, labels: 3, size: 32, visible: false });
        const roundLab = SR.rounds.map((_, k) => note(s, `round ${k}`, 820, 250, { anchor: [1, 0.5], color: C.muted }));
        const seven = s.text('$7$ is never built', { x: 480, y: 440, size: 30, color: C.red, visible: false });
        const mult = s.text('every element is a multiple of $3$', { x: 480, y: 510, size: 32, color: C.green, visible: false });
        return { basis, rule, excl, nl, roundLab, seven, mult };
      },
      steps: [
        {
          say: 'Sets can be defined recursively too. The basis says three is in $S${S}, and the rule says the sum of two elements is again in $S${S}.',
          do: async (s, o) => {
            await o.basis.fadeIn();
            await o.rule.fadeIn();
          },
        },
        {
          say: 'The third part, often left unsaid, is the exclusion rule: an element is in $S${S} only if the basis and the rules produce it.',
          do: (s, o) => o.excl.fadeIn(),
        },
        {
          say: 'Build it round by round. Three gives six; three and six give nine and twelve; then fifteen up to twenty-four.',
          do: async (s, o) => {
            await o.nl.fadeIn({ shift: [0, 0] });
            const colors = ['blue', 'teal', 'orange', 'green'];
            for (let k = 0; k < SR.rounds.length; k++) {
              if (k > 0) await s.all(o.roundLab[k - 1].fadeOut(), o.roundLab[k].fadeIn());
              else await o.roundLab[0].fadeIn();
              await s.all(...SR.rounds[k].map((v) => o.nl.point(v, { color: colors[k] })));
            }
          },
        },
        {
          say: 'Seven never appears, and by the exclusion rule that means seven is not in $S${S}. Every element is a multiple of three; soon you will prove it.',
          do: async (s, o) => {
            await o.nl.marker(7, { label: '7', color: 'red' });
            await o.seven.fadeIn();
            await o.mult.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'strings',
      title: 'Strings, one symbol at a time',
      scene(s) {
        const base = tl(s, '\\text{basis: } \\lambda \\in \\Sigma^*', 60, 75, { color: C.blue });
        const rule = tl(s, '\\text{rule: } w \\in \\Sigma^*, \\ x \\in \\Sigma \\ \\Rightarrow\\ wx \\in \\Sigma^*', 60, 135, { color: C.teal });
        const sig = note(s, '$\\Sigma = \\{a, b\\}$', 720, 75);
        const tape = s.tape({ x: 300, y: 245, cells: ['', '', ''], cell: 64, size: 36, ends: false, visible: false });
        const chain = tl(s, '\\lambda \\to a \\to ab \\to abb', 520, 245, { size: 36 });
        const lenDef = tl(s, '|\\lambda| = 0, \\quad |wx| = |w| + 1', 60, 360, { size: 34, color: C.purple });
        const lenEx = tl(s, '|abb| = 3', 640, 360, { size: 34, color: C.green });
        const revDef = tl(s, '\\text{rev}(\\lambda) = \\lambda, \\quad \\text{rev}(wx) = x\\,\\text{rev}(w)', 60, 445, { size: 34, color: C.purple });
        const revEx = tl(s, `\\text{rev}(abb) = b\\,\\text{rev}(ab) = bb\\,\\text{rev}(a) = bba\\,\\text{rev}(\\lambda) = ${rev(STR)}`, 60, 525, { size: 32, color: C.green });
        return { base, rule, sig, tape, chain, lenDef, lenEx, revDef, revEx };
      },
      steps: [
        {
          say: 'Every string over an alphabet can be built the same way. The basis is the empty string, $\\lambda${lambda}, and the rule appends one symbol to a string you already have.',
          do: async (s, o) => {
            await s.all(o.base.write(), o.sig.fadeIn());
            await o.rule.write();
          },
        },
        {
          say: 'To build $abb${a b b}, start from the empty string and apply the rule three times: append $a${a}, then $b${b}, then $b${b}.',
          do: async (s, o) => {
            await o.tape.fadeIn({ shift: [0, 0] });
            for (let i = 0; i < STR.length; i++) await o.tape.write(i, STR[i], { color: 'teal' });
            await o.chain.write();
          },
        },
        {
          say: 'Functions on strings follow the same structure. The empty string has length zero, and appending a symbol adds one.',
          do: async (s, o) => {
            await o.lenDef.write();
            await o.lenEx.fadeIn();
          },
        },
        {
          say: 'The reverse works the same way: the last symbol moves to the front, and the rest is reversed. Unwinding it, $abb${a b b} reverses to $bba${b b a}.',
          do: async (s, o) => {
            await o.revDef.write();
            await o.revEx.write({ duration: 1400 });
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-function',
      kind: 'try',
      title: 'Evaluate a string function',
      say: 'Unwind it from the empty string up. Keep track of which end the rule works on.',
      prompt: 'A function $h$ on binary strings is defined by $h(\\lambda) = 0$, $\\ h(w0) = 2h(w)$ and $h(w1) = 2h(w) + 1$. What is $h(1101)$?',
      answer: { type: 'choice', value: H_ANSWER },
      choices: H_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Compute $h(1)$, then $h(11)$, then $h(110)$, each from the one before.',
      solution: [
        H_STEPS.map(([w, v], k) => `- $h(${w}) = ${k === 0 ? `2h(\\lambda) + ${w.at(-1)}` : `2h(${H_STEPS[k - 1][0]}) + ${w.at(-1)} = 2 \\cdot ${H_STEPS[k - 1][1]} + ${w.at(-1)}`} = ${v}$`).join('\n'),
        `So $h(1101) = ${h(H_W)}$: $h$ is the value of the string read as a binary number.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'formulas',
      title: 'Formulas as a recursive set',
      scene(s) {
        const base = note(s, 'Basis: $p$, $q$, $r$ are formulas.', 60, 70, { color: C.blue, size: 32 });
        const rule = note(s, 'Rules: if $\\varphi$, $\\psi$ are formulas, so are $\\neg\\varphi$, $(\\varphi \\land \\psi)$, $(\\varphi \\lor \\psi)$.', 60, 125, { color: C.teal, size: 32, width: 840 });
        const g = s.graph({
          x: 300,
          y: 330,
          nodes: [['p', -140, 110], ['q', 60, 110], ['r', 200, 110], ['n', -140, 0], ['o', 130, 0], ['a', -10, -110]],
          labels: { p: 'p', q: 'q', r: 'r', n: '¬', o: '∨', a: '∧' },
          edges: [['n', 'p'], ['o', 'q'], ['o', 'r'], ['a', 'n'], ['a', 'o']],
          nodeR: 26,
          visible: false,
        });
        const built = tc(s, fTex(F1), 300, 530, { size: 36, color: C.green });
        const nonTitle = note(s, 'in the set?', 640, 250, { color: C.muted });
        const non = NON.map((x, k) => tl(s, `${x.tex} \\ \\ ${x.member ? '\\col{green}{\\checkmark}' : '\\col{red}{\\times}'}`, 660, 315 + 70 * k, { size: 34 }));
        return { base, rule, g, built, nonTitle, non };
      },
      steps: [
        {
          say: 'The formulas of propositional logic are a recursive set. Variables are formulas, and the connectives build bigger formulas from smaller ones. The binary rules add parentheses.',
          do: async (s, o) => {
            await o.base.fadeIn();
            await o.rule.fadeIn();
          },
        },
        {
          say: 'Building a formula leaves a tree behind. Start from $p${p}, $q${q} and $r${r}, apply not to $p${p}, or to $q${q} and $r${r}, then and on top.',
          do: async (s, o) => {
            await o.g.fadeIn({ shift: [0, 0] });
            await o.g.highlightNodes(['p', 'q', 'r'], 'blue');
            await o.g.highlightNodes(['n', 'o'], 'teal');
            await o.g.highlightNodes(['a'], 'green');
          },
        },
        {
          say: 'Each connective is one rule application, and the formula at the root is the one you built.',
          do: (s, o) => o.built.write(),
        },
        {
          say: 'Not not $p${p} is a formula: the not rule, twice. But $p \\land q${p and q} without parentheses is not, because the and rule always adds them, and $(p \\lor)${p or, with nothing after it} is missing a formula.',
          do: async (s, o) => {
            await o.nonTitle.fadeIn();
            await s.stagger(o.non.map((x) => () => x.write()), 600);
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'trees',
      title: 'Full binary trees',
      scene(s) {
        const base = note(s, 'Basis: a single vertex is a full binary tree.', 60, 70, { color: C.blue, size: 32 });
        const rule = note(s, 'Rule: a new root over two full binary trees $T_1$, $T_2$.', 60, 125, { color: C.teal, size: 32 });
        const xs = [150, 380, 690];
        const trees = [T0, T1, T2].map((t, k) => {
          const L = treeLayout(t, { dx: k === 2 ? 200 : 140, dy: 85 });
          return s.graph({ x: xs[k], y: 250, nodes: L.nodes, edges: L.edges, labels: blankLabels(L.nodes), nodeR: 18, visible: false });
        });
        const counts = TREE_COUNTS.map((c, k) => tc(s, `L = ${c.L}, \\ I = ${c.I}`, xs[k], 470, { size: 32 }));
        const law = tc(s, 'L = I + 1', 480, 535, { size: 38, color: C.green });
        return { base, rule, trees, counts, law };
      },
      steps: [
        {
          say: 'Trees are built the same way. A single vertex is a full binary tree, and a new root over any two full binary trees is another one.',
          do: async (s, o) => {
            await o.base.fadeIn();
            await o.rule.fadeIn();
            await o.trees[0].fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Two single vertices under a new root give a tree with three vertices. Put that tree and a single vertex under another new root, and you get five.',
          do: async (s, o) => {
            await o.trees[1].fadeIn({ shift: [0, 0] });
            await o.trees[1].highlightNodes(['v0'], 'yellow');
            await o.trees[2].fadeIn({ shift: [0, 0] });
            await o.trees[2].highlightNodes(['v1', 'v2', 'v3'], 'blue');
            await o.trees[2].highlightNodes(['v0'], 'yellow');
          },
        },
        {
          say: 'Count the leaves, the vertices with no children, and the internal vertices, the ones with children. One and zero; two and one; three and two.',
          do: async (s, o) => {
            await s.stagger(o.counts.map((c) => () => c.fadeIn()), 400);
          },
        },
        {
          say: 'Every time, there is one more leaf than internal vertices. Is that true for every full binary tree? Recursive sets come with their own proof method.',
          do: (s, o) => o.law.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-build',
      kind: 'blanks',
      title: 'Build it, count it',
      say: 'Use the definitions: formulas from the last part, full binary trees, and the set built from three by adding.',
      prompt: `Formulas are built from $p, q, r$ with $\\neg\\varphi$, $(\\varphi \\land \\psi)$, $(\\varphi \\lor \\psi)$. Full binary trees are a single vertex, or a new root over two of them. $S$ has basis $3$ and the rule $x, y \\in S \\Rightarrow x + y \\in S$.`,
      lines: [
        [`\\text{last rule used to build } ${fTex(F2)}: \\ `, { id: 'rule', chips: Object.values(LAST_RULE), answer: BB_RULE, hint: 'Look at the outermost connective.' }],
        [`\\text{rule applications to build } ${fTex(F2)}: \\ `, { id: 'apps', answer: { type: 'number', value: String(BB_APPS) }, hint: 'One per connective.' }],
        [`T \\text{ = new root over } T_1 \\ (${vtx(BT1)} \\text{ vertices}, ${leaves(BT1)} \\text{ leaves}) \\text{ and } T_2 \\ (${vtx(BT2)} \\text{ vertices}, ${leaves(BT2)} \\text{ leaves}):`],
        ['\\text{vertices of } T = ', { id: 'verts', answer: { type: 'number', value: String(BB_V) }, hint: 'Both subtrees, plus the new root.' }, ',\\quad \\text{leaves of } T = ', { id: 'leaves', answer: { type: 'number', value: String(BB_L) }, hint: 'The new root has children, so it is not a leaf.' }],
        [`${BB_IN} \\in S? \\ `, { id: 'mem', chips: ['\\text{yes}', '\\text{no}'], answer: BB_MEMBER ? '\\text{yes}' : '\\text{no}', hint: 'What do all elements of $S$ have in common?' }],
      ],
      solution: [
        `The outermost connective of $${fTex(F2)}$ is $\\land$, so the last rule was $(\\varphi \\land \\psi)$ with $\\varphi = ${fTex(F2.a)}$ and $\\psi = ${fTex(F2.b)}$.`,
        `Each connective is one application: $\\lor$, $\\neg$, $\\land$, so ${BB_APPS} applications.`,
        `$T$ has $${vtx(BT1)} + ${vtx(BT2)} + 1 = ${BB_V}$ vertices. Its leaves are the leaves of $T_1$ and $T_2$: $${leaves(BT1)} + ${leaves(BT2)} = ${BB_L}$.`,
        `Every element of $S$ is a multiple of $3$ (the rounds give $3, 6, 9, \\ldots$), and $${BB_IN}$ is not, so $${BB_IN} \\notin S$.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'structural-induction',
      title: 'Structural induction',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Structural induction',
          y: 145,
          width: 880,
          body: '**Base case:** show $P$ for each basis element. **Inductive step:** for each rule, if $P$ holds for the elements it uses, show $P$ for the element it builds.',
          visible: false,
        });
        const p = proofBox(s, 262, 303);
        return { card, p };
      },
      steps: [
        {
          say: 'Every element of a recursive set is built from the basis by finitely many rule applications. So a proof can follow the building: check the basis, then show each rule keeps the property.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Prove that every element of $S${S} is a multiple of three. Base case: the only basis element is three, which is three times one.',
          do: async (s, o) => {
            await o.p.add('Claim: every $x \\in S$ is a multiple of $3$.', { why: 'claim' });
            await o.p.add('$3 = 3 \\cdot 1$.', { why: 'base case' });
          },
        },
        {
          say: 'Inductive step: the rule builds $x + y${x plus y} from elements $x${x} and $y${y} of $S${S}. Assume both are multiples of three; then so is their sum.',
          do: async (s, o) => {
            await o.p.add('Suppose $x = 3j$ and $y = 3k$ for integers $j, k$.', { kind: 'assume', why: 'inductive hypothesis' });
            await o.p.add('Then $x + y = 3(j + k)$.', { why: 'algebra' });
          },
        },
        {
          say: 'One rule, one case, and the proof is done. By structural induction, every element of $S${S} is a multiple of three.',
          do: async (s, o) => {
            await o.p.add('By structural induction, every element of $S$ is a multiple of $3$.', { kind: 'conclude', why: 'structural induction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'tree-proof',
      title: 'Proof: leaves and internal vertices',
      scene(s) {
        return { p: proofBox(s) };
      },
      steps: [
        {
          say: 'Now the tree pattern. Write $L(T)${L of T} for the leaves and $I(T)${I of T} for the internal vertices. Base case: a single vertex is one leaf and no internal vertex.',
          do: async (s, o) => {
            await o.p.add('Claim: every full binary tree $T$ has $L(T) = I(T) + 1$.', { why: 'claim' });
            await o.p.add('A single vertex: $L = 1$, $I = 0$, and $1 = 0 + 1$.', { why: 'base case' });
          },
        },
        {
          say: 'Inductive step: $T${T} is a new root over $T_1${T one} and $T_2${T two}, and the hypothesis says each of them has one more leaf than internal vertices.',
          do: (s, o) => o.p.add('Let $T$ be a new root over $T_1$, $T_2$ with $L(T_i) = I(T_i) + 1$.', { kind: 'assume', why: 'inductive hypothesis' }),
        },
        {
          say: 'The leaves of $T${T} are the leaves of the two subtrees, since the root has children. The internal vertices are theirs, plus the new root.',
          do: async (s, o) => {
            await o.p.add('L(T) = L(T_1) + L(T_2)', { tex: true, why: 'the root is not a leaf' });
            await o.p.add('I(T) = I(T_1) + I(T_2) + 1', { tex: true, why: 'the root is internal' });
          },
        },
        {
          say: 'Substitute the hypothesis: $L(T)${L of T} is $I(T_1) + 1${I of T one, plus one} plus $I(T_2) + 1${I of T two, plus one}, which is $I(T) + 1${I of T, plus one}.',
          do: async (s, o) => {
            await o.p.add('L(T) = (I(T_1) + 1) + (I(T_2) + 1) = I(T) + 1', { tex: true, why: 'hypothesis' });
            await o.p.add('By structural induction, $L(T) = I(T) + 1$ for every full binary tree.', { kind: 'conclude', why: 'structural induction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'converse-trap',
      title: 'Every rule, and only members',
      scene(s) {
        const t = traceTable(s, { x: 60, y: 70, cols: ['\\varphi', '\\text{vars}', '\\text{bin}'], colW: [420, 140, 140], rowH: 50, rows: TABLE_ROWS, size: 32 });
        const claim = tc(s, '\\text{vars}(\\varphi) = \\text{bin}(\\varphi) + 1', 480, 385, { size: 38, color: C.purple });
        const cases = s.text('the $\\neg$ rule changes neither count; each binary rule adds one connective and joins two formulas', { x: 480, y: 470, size: 30, width: 820, color: C.ink, visible: false });
        const trap1 = tl(s, 'p \\land q: \\ \\ 2 = 1 + 1, \\ \\text{but } p \\land q \\notin F', 120, 160, { size: 36, color: C.yellow });
        const trap2 = tl(s, '0 = 3 \\cdot 0, \\ \\text{but } 0 \\notin S', 120, 250, { size: 36, color: C.yellow });
        const moral = s.text('structural induction proves: member ⇒ property, never the converse', { x: 480, y: 510, size: 30, width: 820, color: C.green, visible: false });
        return { t, claim, cases, trap1, trap2, moral };
      },
      steps: [
        {
          say: 'For formulas, count the variable occurrences and the binary connectives. In every row there is one more variable than binary connectives.',
          do: async (s, o) => {
            await o.t.showHeader();
            await s.stagger(TABLE_ROWS.map((_, i) => () => o.t.showRow(i)), 350);
            await o.claim.write();
          },
        },
        {
          say: 'A structural proof needs a case for every rule, including not, which is easy to forget. Not leaves both counts alone; and, or adds one connective and joins two formulas that each have one extra variable.',
          do: (s, o) => o.cases.fadeIn(),
        },
        {
          say: 'Here is the trap. The string $p \\land q${p and q} satisfies the count, two equals one plus one, but it is not a formula. A property of all members does not make everything with the property a member.',
          do: async (s, o) => {
            await s.all(...o.t.header.map((x) => x.fadeOut()), o.t.rule.fadeOut(), ...o.t.cells.flat().map((c) => c.fadeOut()), o.cases.fadeOut());
            await o.trap1.write();
          },
        },
        {
          say: 'The same with numbers: zero is a multiple of three, but it is not in $S${S}. Structural induction proves that members have the property, never the converse.',
          do: async (s, o) => {
            await o.trap2.write();
            await o.moral.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-step',
      kind: 'try',
      title: 'Name the hypothesis',
      say: 'The hypothesis is about the pieces, not about the thing being built.',
      prompt: 'In the structural induction proof that $\\text{vars}(\\varphi) = \\text{bin}(\\varphi) + 1$ for every formula, take the case of the rule that builds $(\\varphi \\land \\psi)$. What is the inductive hypothesis?',
      answer: { type: 'choice', value: 'parts' },
      choices: [
        { id: 'parts', label: '$\\text{vars}(\\varphi) = \\text{bin}(\\varphi) + 1$ and $\\text{vars}(\\psi) = \\text{bin}(\\psi) + 1$', why: 'Right: the hypothesis is the property for the formulas the rule uses, here $\\varphi$ and $\\psi$.' },
        { id: 'goal', label: '$\\text{vars}((\\varphi \\land \\psi)) = \\text{bin}((\\varphi \\land \\psi)) + 1$', why: 'That is what this case has to **prove**. Assuming it would be circular.' },
        { id: 'base', label: '$\\text{vars}(p) = \\text{bin}(p) + 1$', why: 'That is the base case, for a variable. The inductive step assumes the property for the parts of the new formula.' },
        { id: 'count', label: '$\\text{vars}((\\varphi \\land \\psi)) = \\text{vars}(\\varphi) + \\text{vars}(\\psi)$', why: 'True, but that is a fact about counting, used in the step. It is not an assumption about $\\varphi$ and $\\psi$ having the property.' },
      ],
      hint: 'The rule takes two formulas as input. What do you get to assume about them?',
      solution: [
        'In the case for $(\\varphi \\land \\psi)$, assume the property for the inputs of the rule: $\\text{vars}(\\varphi) = \\text{bin}(\\varphi) + 1$ and $\\text{vars}(\\psi) = \\text{bin}(\\psi) + 1$.',
        'Then $\\text{vars}((\\varphi \\land \\psi)) = \\text{vars}(\\varphi) + \\text{vars}(\\psi) = \\text{bin}(\\varphi) + \\text{bin}(\\psi) + 2 = \\text{bin}((\\varphi \\land \\psi)) + 1$, since the new formula has one more binary connective.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-members',
      kind: 'workout',
      title: 'List the members',
      say: 'Grab paper. Work round by round from the basis, and drop anything that is too big.',
      ...memItem(MEM_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 200; tries++) {
          const d = { b: rand.int(1, 4), p: rand.int(3, 7), q: rand.pick([2, 3]), N: rand.int(25, 40) };
          const n = closure(d.b, d.p, d.q, d.N).all.length;
          if (n >= 7 && n <= 14) return memItem(d);
        }
        return memItem(MEM_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-structural',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why structural induction works.',
      prompt: 'Using full binary trees and the claim $L(T) = I(T) + 1$ as the example, explain why a base case plus one inductive step per rule proves a property for **every** element of a recursively defined set. Then explain why such a proof says nothing about objects outside the set.',
      points: [
        'Every element is built from the basis by finitely many rule applications (the exclusion rule says there is nothing else).',
        'The base case covers the basis elements; each inductive step shows a rule turns elements with the property into a new element with the property.',
        'Following the construction of any element, the property holds at every stage, so it holds for the element (this is induction on the number of rule applications).',
        'In the tree proof: the single vertex has $1 = 0 + 1$, and a new root over $T_1$, $T_2$ has $L = L_1 + L_2$ and $I = I_1 + I_2 + 1$.',
        'The proof only covers objects built by the rules, so something outside the set can have the property too (like $p \\land q$ for the formula count).',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A recursive function gives its value from values at smaller inputs, down to a base case.', 110),
          recapItem(s, '• A recursive set has a basis, rules, and the exclusion rule: nothing else is in it.', 215),
          recapItem(s, '• Strings, formulas and trees are built this way, and functions on them follow the same structure.', 320),
          recapItem(s, '• Structural induction: prove the basis, then one case per rule, assuming the property for the parts.', 435),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A recursive function computes its value from values at smaller inputs, until it reaches a base case.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A recursive set has a basis, rules that build new elements from old ones, and an exclusion rule.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Strings, formulas and trees are all built this way, and functions on them are defined along the same structure.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And structural induction proves a property for every element: the basis first, then one case per rule, assuming the property for the parts.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
