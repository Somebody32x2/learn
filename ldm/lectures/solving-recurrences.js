/**
 * Lecture · Solving recurrences (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   cost-recurrence    a recursive array sum: count operations, T(0) = 2, T(n) = T(n−1) + 6, unroll to 6n + 2
 *   simplify           constants become Θ, floors and ceilings go, the base case goes; the multiplier on T stays
 *   formula-check      p_n = 3p_{n−1}: substitute c·3^n into both sides, the initial value picks c; the definition
 *                      of a linear homogeneous recurrence of degree k
 *   blanks-classify    linear homogeneous, linear nonhomogeneous or nonlinear, and the degree (chips + typed)
 *   char-eq            guess x^n in a_n = a_{n−1} + 6a_{n−2}: x² − x − 6 = 0, roots 3 and −2, general solution;
 *                      a repeated root contributes n·r^n
 *   initial-values     a_0 = 3, a_1 = 4 give c₁ = 2, c₂ = 1; check a_2 against the recurrence; jump to a_10
 *   wo-solve           solve a degree-2 recurrence with two positive integer roots (generate)
 *   nonhom             Tower of Hanoi H_n = 2H_{n−1} + 1: homogeneous part c·2^n, particular −1, H_n = 2^n − 1
 *   particular-form    the guess has the shape of F(n); when s^n already solves the homogeneous part, multiply by n^m
 *   try-form           the form of the particular solution for a_n = 7a_{n−1} − 10a_{n−2} + 5^n
 *   tree               mergesort's recursion tree: n per level, log₂n + 1 levels; level i of aT(n/b) + n^d
 *                      contributes n^d (a/b^d)^i, a geometric sum
 *   master             the ratio r decides which term of the sum wins; the Master Theorem; mergesort, binary search
 *   blanks-master      four divide-and-conquer recurrences to classify with the Master Theorem (chips)
 *   explain-solve      the nonhomogeneous recipe, and why a versus b^d decides the case
 *   recap              the five ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const must = (cond, msg) => {
  if (!cond) throw new Error(`solving-recurrences: ${msg}`);
};
/** Terms a_0..a_n of a_n = Σ coefs[i]·a_{n−1−i} + extra(n), from the given initial terms. */
function iterate(coefs, init, n, extra = () => 0) {
  const a = [...init];
  for (let k = a.length; k <= n; k++) a.push(coefs.reduce((t, c, i) => t + c * a[k - 1 - i], 0) + extra(k));
  return a;
}

// cost-recurrence: SumTo(A, n) adds the first n entries of an array
const SUM_SRC = 'SumTo(A, n):\n    if n = 0: return 0\n    s := SumTo(A, n - 1)\n    return s + A[n]';
const SUM_BASE_OPS = ['test', 'return'];
const SUM_STEP_OPS = ['test', 'subtract', 'assign', 'index', 'add', 'return'];
const SUM_BASE = SUM_BASE_OPS.length;
const SUM_STEP = SUM_STEP_OPS.length;
const sumOps = (n) => (n === 0 ? SUM_BASE : sumOps(n - 1) + SUM_STEP);
for (let n = 0; n <= 12; n++) must(sumOps(n) === SUM_STEP * n + SUM_BASE, 'SumTo cost formula');

// simplify: two recursive calls instead of one
const twoCalls = iterate([2], [1], 10, () => 1);
const oneCall = iterate([1], [1], 10, () => 1);
must(twoCalls.every((t, n) => t === 2 ** (n + 1) - 1), 'T(n) = 2T(n-1) + 1 is 2^(n+1) - 1');
must(oneCall.every((t, n) => t === n + 1), 'T(n) = T(n-1) + 1 is n + 1');

// formula-check: p_n = 3 p_{n-1}, p_0 = 4
const P_R = 3;
const P_0 = 4;
const P_TERMS = iterate([P_R], [P_0], 3);
must(P_TERMS.every((t, n) => t === P_0 * P_R ** n), 'p_n = 4·3^n');

// char-eq and initial-values: a_n = a_{n-1} + 6 a_{n-2}
const CE = [1, 6];
const ROOTS = [3, -2];
must(ROOTS.every((r) => r * r === CE[0] * r + CE[1]), 'roots of x^2 = x + 6');
const A0 = 3;
const A1 = 4;
// c1 + c2 = A0, 3c1 - 2c2 = A1  →  5c1 = 2·A0 + A1
const C1 = (2 * A0 + A1) / (ROOTS[0] - ROOTS[1]);
const C2 = A0 - C1;
const closed = (n) => C1 * ROOTS[0] ** n + C2 * ROOTS[1] ** n;
const A_TERMS = iterate(CE, [A0, A1], 10);
must(C1 === 2 && C2 === 1, 'constants c1 = 2, c2 = 1');
must(A_TERMS.every((t, n) => t === closed(n)), 'closed form matches the recurrence');
const A2 = A_TERMS[2];
const A10 = A_TERMS[10];
// repeated root: a_n = 4a_{n-1} - 4a_{n-2}, (x - 2)^2; n·2^n solves it
must(iterate([4, -4], [0, 2], 8).every((t, n) => t === n * 2 ** n), 'n·2^n solves the repeated-root recurrence');

// nonhom: Tower of Hanoi, H_n = 2H_{n-1} + 1, H_1 = 1
const HANOI = iterate([2], [0], 12, () => 1);
must(HANOI.every((t, n) => t === 2 ** n - 1), 'H_n = 2^n - 1');
must(-1 === 2 * -1 + 1, 'particular solution A = -1');

// particular-form: a_n = 2a_{n-1} + 2^n has particular solution n·2^n
must(iterate([2], [0], 10, (n) => 2 ** n).every((t, n) => t === n * 2 ** n), 'n·2^n is a particular solution');

// try-form: a_n = 7a_{n-1} - 10a_{n-2} + 5^n, roots 2 and 5
const TF_ROOTS = [2, 5];
must(TF_ROOTS.every((r) => r * r === 7 * r - 10), 'roots of x^2 - 7x + 10');
// with B·n·5^n: B·n·5^n = 7B(n-1)5^(n-1) - 10B(n-2)5^(n-2) + 5^n  →  B = 5/3; B·5^n alone gives 0 = 5^n
const TF_B = 5 / 3;
must(iterate([7, -10], [0, TF_B * 5], 8, (n) => 5 ** n).every((t, n) => Math.abs(t - TF_B * n * 5 ** n) < 1e-6 * (1 + t)), 'B·n·5^n works');

// tree: mergesort T(n) = 2T(n/2) + n, T(1) = 1
const mergeT = (n) => (n === 1 ? 1 : 2 * mergeT(n / 2) + n);
for (let k = 0; k <= 10; k++) must(mergeT(2 ** k) === 2 ** k * (k + 1), 'mergesort T(n) = n(log n + 1)');

// master: the Master Theorem as a TeX string
const powN = (d) => (d === 0 ? '' : d === 1 ? 'n' : `n^${d}`);
function master(a, b, d) {
  const bd = b ** d;
  if (a < bd) return d === 0 ? '\\Theta(1)' : `\\Theta(${powN(d)})`;
  if (a === bd) return d === 0 ? '\\Theta(\\log n)' : `\\Theta(${powN(d)} \\log n)`;
  const k = Math.log(a) / Math.log(b);
  return Number.isInteger(Math.round(k * 1e9) / 1e9) ? `\\Theta(${powN(Math.round(k))})` : `\\Theta(n^{\\log_${b} ${a}})`;
}
must(master(2, 2, 1) === '\\Theta(n \\log n)', 'mergesort');
must(master(1, 2, 0) === '\\Theta(\\log n)', 'binary search');

// blanks-master
const BM_CHIPS = ['\\Theta(\\log n)', '\\Theta(n \\log n)', '\\Theta(n^2)', '\\Theta(n^2 \\log n)', '\\Theta(n^{\\log_2 3})'];
const BM = [
  { a: 1, b: 2, d: 0, what: 'binary search' },
  { a: 3, b: 2, d: 1, what: 'Karatsuba multiplication' },
  { a: 2, b: 2, d: 2, what: 'two halves, quadratic merge' },
  { a: 4, b: 2, d: 2, what: 'four halves, quadratic merge' },
].map((r) => ({ ...r, tex: `T(n) = ${r.a === 1 ? '' : r.a}T(n/${r.b}) + \\Theta(${r.d === 0 ? '1' : powN(r.d)})`, ans: master(r.a, r.b, r.d) }));
must(BM.every((r) => BM_CHIPS.includes(r.ans)), 'every Master answer is a chip');
const bmCase = (r) => (r.a < r.b ** r.d ? '<' : r.a === r.b ** r.d ? '=' : '>');

// wo-solve: a_n = (r1 + r2) a_{n-1} - r1 r2 a_{n-2}
const termTex = (c, r) => {
  if (r === 1) return String(c);
  const p = `${r}^n`;
  return c === 1 ? p : c === -1 ? `-${p}` : `${c} \\cdot ${p}`;
};
const sumTex = (parts) => parts.join(' + ').replace(/\+ -/g, '- ');
function solveItem({ r1, r2, c1, c2 }) {
  const P = r1 + r2;
  const Q = r1 * r2;
  const a0 = c1 + c2;
  const a1 = c1 * r1 + c2 * r2;
  must(iterate([P, -Q], [a0, a1], 8).every((t, n) => t === c1 * r1 ** n + c2 * r2 ** n), 'workout closed form');
  const rec = `a_n = ${P}\\,a_{n-1} - ${Q}\\,a_{n-2}`;
  return {
    prompt: `Solve the recurrence $${rec}$ for $n \\ge 2$, with $a_0 = ${a0}$ and $a_1 = ${a1}$. Give an explicit formula for $a_n$.`,
    answer: { type: 'expr', value: `(${c1})*(${r1})^n + (${c2})*(${r2})^n`, vars: ['n'], domain: [0, 4] },
    hints: [
      `Guess $a_n = x^n$ and divide by $x^{n-2}$: the characteristic equation is $x^2 - ${P}x + ${Q} = 0$.`,
      `Its roots are $${r1}$ and $${r2}$, so $a_n = c_1 \\cdot ${r1}^n + c_2 \\cdot ${r2}^n$. Plug in $n = 0$ and $n = 1$ and solve for $c_1, c_2$.`,
    ],
    solution: [
      `Characteristic equation: $x^2 - ${P}x + ${Q} = (x - ${r1})(x - ${r2}) = 0$, with roots $${r1}$ and $${r2}$.`,
      `General solution: $a_n = c_1 \\cdot ${r1}^n + c_2 \\cdot ${r2}^n$. From $n = 0$: $c_1 + c_2 = ${a0}$. From $n = 1$: $${r1}c_1 + ${r2}c_2 = ${a1}$.`,
      `Subtract $${r1}$ times the first equation from the second: $${r2 - r1}c_2 = ${a1 - r1 * a0}$, so $c_2 = ${c2}$ and $c_1 = ${c1}$.`,
      `So $a_n = ${sumTex([termTex(c1, r1), termTex(c2, r2)])}$. Check: $a_2 = ${P} \\cdot ${a1} - ${Q} \\cdot ${a0} = ${P * a1 - Q * a0}$, and the formula gives $${c1 * r1 * r1 + c2 * r2 * r2}$.`,
    ],
  };
}
const SOLVE_FIXED = { r1: 2, r2: 4, c1: 3, c2: -1 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const cnote = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const show = (m) => m.fadeIn({ shift: [0, 0] });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

// recursion tree geometry
const TREE = [
  { y: 100, w: 110, label: 'n', xs: [300] },
  { y: 190, w: 110, label: 'n/2', xs: [180, 420] },
  { y: 280, w: 100, label: 'n/4', xs: [120, 240, 360, 480] },
];
const BOX_H = 50;

// ---------------------------------------------------------------- lecture

export default {
  id: 'solving-recurrences',
  title: 'Solving recurrences',
  goals: [
    'Turn a recursive algorithm into a recurrence for its running time, and simplify it for growth rates',
    'Recognize linear homogeneous recurrences and solve them with the characteristic equation and initial values',
    'Solve linear nonhomogeneous recurrences as a homogeneous part plus a guessed particular solution',
    'Sum a divide-and-conquer recursion tree as a geometric sum and apply the Master Theorem',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'cost-recurrence',
      title: 'The cost of a recursive algorithm',
      scene(s) {
        const code = s.code(SUM_SRC, { lang: 'plain', x: 270, y: 150, size: 30, visible: false });
        const base = tl(s, `T(0) = ${SUM_BASE}`, 540, 100, { color: C.blue });
        const baseN = note(s, 'one test, one return', 540, 150, { width: 380 });
        const rec = tl(s, `T(n) = T(n-1) + ${SUM_STEP}`, 540, 220, { color: C.orange });
        const recN = note(s, 'test, subtract, assign, index, add, return', 540, 285, { width: 380 });
        const unroll = tc(s, `T(n) = T(n-2) + 2 \\cdot ${SUM_STEP} = \\cdots = T(0) + ${SUM_STEP}n`, 480, 400, { size: 32 });
        const final = tc(s, `T(n) = ${SUM_STEP}n + ${SUM_BASE}`, 480, 480, { size: 40, color: C.green });
        const cap = cnote(s, 'recursive definition → explicit formula', 480, 540);
        return { code, base, baseN, rec, recN, unroll, final, cap };
      },
      steps: [
        {
          say: 'This recursive function adds up the first $n${n} entries of an array. Let $T(n)${T of n} count the basic operations it performs, where each test, arithmetic step, assignment, array access and return costs one.',
          do: (s, o) => show(o.code),
        },
        {
          say: 'When $n${n} is zero, it does one test and one return, so $T(0) = 2${T of zero is two}. That is the initial value.',
          do: async (s, o) => {
            o.code.highlightLines([2]);
            await o.base.write();
            await show(o.baseN);
          },
        },
        {
          say: 'Otherwise the recursive call costs $T(n-1)${T of n minus one}, and six more operations happen outside it. So $T(n) = T(n-1) + 6${T of n equals T of n minus one, plus six}.',
          do: async (s, o) => {
            o.code.clearHighlights();
            o.code.highlightLines([2, 3, 4]);
            await o.rec.write();
            await show(o.recN);
          },
        },
        {
          say: 'Unroll it: every step back adds six, and after $n${n} steps we reach $T(0)${T of zero}. The recursive definition becomes an explicit formula, $T(n) = 6n + 2${T of n equals six n plus two}.',
          do: async (s, o) => {
            o.code.clearHighlights();
            await o.unroll.write({ duration: 1600 });
            await s.all(o.final.write(), show(o.cap));
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'simplify',
      title: 'Simplify for the growth rate',
      scene(s) {
        const r1 = tc(s, `T(n) = T(n-1) + ${SUM_STEP} \\;\\leadsto\\; T(n-1) + \\Theta(1)`, 480, 90, { size: 32 });
        const c1 = cnote(s, 'Extra work becomes $\\Theta$ of its order.', 480, 145);
        const r2 = tc(s, 'T(n) = 2T(\\lceil n/2 \\rceil) + 3n + 1 \\;\\leadsto\\; 2T(n/2) + \\Theta(n)', 480, 215, { size: 32 });
        const c2 = cnote(s, 'Floors and ceilings do not change the growth.', 480, 270);
        const r3 = cnote(s, `The base case costs $\\Theta(1)$: leave out $T(0) = ${SUM_BASE}$.`, 480, 340, { size: 32, color: C.ink });
        const card = s.defCard({
          kind: 'warning',
          title: 'Keep the multiplier',
          y: 460,
          width: 860,
          tex: '\\begin{aligned} \\text{two calls: } \\; T(n) &= 2T(n-1) + 1 \\;\\Rightarrow\\; \\Theta(2^n) \\\\ \\text{one call: } \\; T(n) &= T(n-1) + 1 \\;\\Rightarrow\\; \\Theta(n) \\end{aligned}',
          visible: false,
        });
        return { r1, c1, r2, c2, r3, card };
      },
      steps: [
        {
          say: 'For the growth rate, the exact six does not matter. Any constant amount of extra work becomes $\\Theta(1)${Theta of one}.',
          do: async (s, o) => {
            await o.r1.write();
            await show(o.c1);
          },
        },
        {
          say: 'A divide step with rounding, like two calls on the ceiling of $n/2${n over two} plus $3n + 1${three n plus one}, simplifies to $2T(n/2) + \\Theta(n)${two T of n over two, plus Theta of n}. Drop the rounding, and keep only the order of the extra work.',
          do: async (s, o) => {
            await o.r2.write({ duration: 1400 });
            await show(o.c2);
          },
        },
        {
          say: 'The base case does a constant amount of work, so its exact value is left out too.',
          do: (s, o) => show(o.r3),
        },
        {
          say: 'The trap: the multiplier in front of $T${T} must stay. Two recursive calls instead of one turn linear growth into exponential growth.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'formula-check',
      title: 'Guess, check, pin down',
      scene(s) {
        const rec = tc(s, `p_n = ${P_R}\\,p_{n-1}, \\quad p_0 = ${P_0}`, 480, 65, { size: 36 });
        const terms = tc(s, `${P_TERMS.join(',\\ ')},\\ \\dots \\quad\\Rightarrow\\quad p_n = c \\cdot ${P_R}^n \\,?`, 480, 130, { size: 32 });
        const check = tc(
          s,
          `\\begin{aligned} \\text{left: } \\; p_n &= c \\cdot ${P_R}^n \\\\ \\text{right: } \\; ${P_R}\\,p_{n-1} &= ${P_R} \\cdot c \\cdot ${P_R}^{n-1} = c \\cdot ${P_R}^n \\end{aligned}`,
          480,
          225,
          { size: 32 },
        );
        const init = tc(s, `p_0 = c \\cdot ${P_R}^0 = c = ${P_0} \\;\\Rightarrow\\; p_n = ${P_0} \\cdot ${P_R}^n`, 480, 320, { size: 34, color: C.green });
        const card = s.defCard({
          y: 460,
          width: 860,
          body: 'A **linear homogeneous** recurrence of **degree** $k$: $a_n = c_1 a_{n-1} + \\cdots + c_k a_{n-k}$, constants $c_i$, $c_k \\ne 0$.',
          visible: false,
        });
        return { rec, terms, check, init, card };
      },
      steps: [
        {
          say: 'Four processes start, and every round each one spawns two children, so the count triples: $p_n = 3p_{n-1}${p n equals three p n minus one}. The terms suggest a formula, $c \\cdot 3^n${c times three to the n}.',
          do: async (s, o) => {
            await o.rec.write();
            await o.terms.write({ duration: 1400 });
          },
        },
        {
          say: 'To check that a formula satisfies a recurrence, substitute it into both sides. Both sides come out to $c \\cdot 3^n${c times three to the n}, for every constant $c${c}.',
          do: (s, o) => o.check.write({ duration: 1600 }),
        },
        {
          say: 'So the recurrence alone has infinitely many solutions, and the initial value picks one: $c = 4${c equals four}. Finding the explicit formula that fits both is called solving the recurrence.',
          do: (s, o) => o.init.write(),
        },
        {
          say: 'This is the simplest linear homogeneous recurrence: each term is a fixed combination of earlier terms, with nothing else added. Its degree is how far back it reaches.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-classify',
      kind: 'blanks',
      title: 'Which kind is it?',
      say: 'Your turn. Look for products of terms, coefficients that change, and anything added on.',
      prompt: 'Classify each recurrence. For the linear homogeneous ones, also type the degree.',
      lines: [
        ['a_n = 4a_{n-1} - a_{n-3}: \\quad', { id: 'k1', chips: ['\\text{linear homogeneous}', '\\text{linear nonhomogeneous}', '\\text{nonlinear}'], answer: '\\text{linear homogeneous}' }, '\\quad \\text{degree } ', { id: 'd1', answer: { type: 'number', value: '3' } }],
        ['a_n = 2a_{n-1} + n^2: \\quad', { id: 'k2', chips: ['\\text{linear homogeneous}', '\\text{linear nonhomogeneous}', '\\text{nonlinear}'], answer: '\\text{linear nonhomogeneous}' }],
        ['a_n = a_{n-1}\\, a_{n-2}: \\quad', { id: 'k3', chips: ['\\text{linear homogeneous}', '\\text{linear nonhomogeneous}', '\\text{nonlinear}'], answer: '\\text{nonlinear}' }],
        ['a_n = 5a_{n-2}: \\quad', { id: 'k4', chips: ['\\text{linear homogeneous}', '\\text{linear nonhomogeneous}', '\\text{nonlinear}'], answer: '\\text{linear homogeneous}' }, '\\quad \\text{degree } ', { id: 'd4', answer: { type: 'number', value: '2' } }],
      ],
      solution: [
        '$a_n = 4a_{n-1} - a_{n-3}$ combines earlier terms with constant coefficients and adds nothing: linear homogeneous, reaching back $3$ places, so degree $3$.',
        '$a_n = 2a_{n-1} + n^2$ is linear, but the extra $n^2$ is not a multiple of an earlier term: nonhomogeneous.',
        '$a_n = a_{n-1} a_{n-2}$ multiplies two terms together: nonlinear.',
        '$a_n = 5a_{n-2}$ has no $a_{n-1}$ term (its coefficient is $0$), but it reaches back $2$ places: linear homogeneous of degree $2$.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'char-eq',
      title: 'The characteristic equation',
      scene(s) {
        const rec = tl(s, 'a_n = a_{n-1} + 6\\,a_{n-2}', 80, 70, { size: 36 });
        const guess = tl(s, 'x^n = x^{n-1} + 6\\,x^{n-2} \\;\\Rightarrow\\; x^2 = x + 6', 80, 145);
        const ceq = tl(s, 'x^2 - x - 6 = \\part{r1}{(x - 3)}\\part{r2}{(x + 2)} = 0', 80, 220);
        const ceqN = note(s, 'the characteristic equation', 680, 220, { width: 240 });
        const gen = tl(s, 'a_n = c_1\\, 3^n + c_2\\, (-2)^n', 80, 315, { size: 38, color: C.blue });
        const genN = note(s, 'the general solution', 580, 315, { width: 340 });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Repeated roots',
          y: 470,
          width: 860,
          body: 'A root $r$ of multiplicity $m$ gives $r^n, n r^n, \\dots, n^{m-1} r^n$. For $x^2 - 4x + 4 = (x - 2)^2$: $a_n = c_1 2^n + c_2\\, n\\, 2^n$.',
          visible: false,
        });
        return { rec, guess, ceq, ceqN, gen, genN, card };
      },
      steps: [
        {
          say: 'Try the same idea on $a_n = a_{n-1} + 6a_{n-2}${a n equals a n minus one, plus six a n minus two}: guess $a_n = x^n${a n equals x to the n}. Divide every term by $x^{n-2}${x to the n minus two}, and the guess works exactly when $x^2 = x + 6${x squared equals x plus six}.',
          do: async (s, o) => {
            await o.rec.write();
            await o.guess.write({ duration: 1400 });
          },
        },
        {
          say: 'That is the characteristic equation, $x^2 - x - 6 = 0${x squared minus x minus six equals zero}. It factors, so the roots are three and minus two, and both $3^n${three to the n} and $(-2)^n${minus two to the n} solve the recurrence.',
          do: async (s, o) => {
            await s.all(o.ceq.write(), show(o.ceqN));
            await s.all(s.ring([o.ceq, 'r1'], { color: 'orange' }), s.ring([o.ceq, 'r2'], { color: 'orange' }));
          },
        },
        {
          say: 'Because the recurrence is linear and homogeneous, any combination of solutions is again a solution. That gives the general solution, $c_1 3^n + c_2 (-2)^n${c one times three to the n, plus c two times minus two to the n}.',
          do: async (s, o) => {
            await o.gen.write();
            await show(o.genN);
          },
        },
        {
          say: 'When a root repeats, its second copy contributes $n${n} times $r^n${r to the n}. For $(x-2)^2${x minus two, squared}, the general solution is $c_1 2^n + c_2 n 2^n${c one two to the n, plus c two n two to the n}.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'initial-values',
      title: 'Initial values fix the constants',
      scene(s) {
        const top = tc(s, `a_n = c_1\\, 3^n + c_2\\, (-2)^n, \\qquad a_0 = ${A0}, \\ a_1 = ${A1}`, 480, 65, { size: 34 });
        const sys = tl(s, `\\begin{aligned} &n = 0{:}\\quad c_1 + c_2 = ${A0} \\\\ &n = 1{:}\\quad 3c_1 - 2c_2 = ${A1} \\end{aligned}`, 90, 170);
        const solve = tl(s, `\\begin{aligned} &5c_1 = ${2 * A0 + A1} \\\\ &c_1 = ${C1}, \\ c_2 = ${C2} \\end{aligned}`, 580, 170, { color: C.orange });
        const sol = tc(s, `a_n = ${C1} \\cdot 3^n + (-2)^n`, 480, 290, { size: 42, color: C.green });
        const chk1 = tc(s, `\\text{recurrence: } a_2 = a_1 + 6a_0 = ${A1} + ${6 * A0} = ${A2}`, 480, 385, { size: 32 });
        const chk2 = tc(s, `\\text{formula: } a_2 = ${C1} \\cdot 3^2 + (-2)^2 = ${C1 * 9} + ${4} = ${closed(2)} \\ \\checkmark`, 480, 440, { size: 32 });
        const jump = tc(s, `a_{10} = ${C1} \\cdot 3^{10} + (-2)^{10} = ${A10}`, 480, 520, { size: 32, color: C.blue });
        return { top, sys, solve, sol, chk1, chk2, jump };
      },
      steps: [
        {
          say: 'Now add initial values: $a_0 = 3${a zero is three} and $a_1 = 4${a one is four}. Plugging $n = 0${n equals zero} and $n = 1${n equals one} into the general solution gives two linear equations in the constants.',
          do: async (s, o) => {
            await o.top.write();
            await o.sys.write({ duration: 1400 });
          },
        },
        {
          say: 'Add twice the first equation to the second: $5c_1 = 10${five c one equals ten}. So $c_1 = 2${c one is two} and $c_2 = 1${c two is one}.',
          do: async (s, o) => {
            await o.solve.write();
            await o.sol.write();
          },
        },
        {
          say: 'Check one more term. The recurrence gives $a_2 = 22${a two equals twenty-two}, and so does the formula.',
          do: async (s, o) => {
            await o.chk1.write();
            await o.chk2.write();
          },
        },
        {
          say: 'And the formula jumps straight to any term without computing the ones before it, like $a_{10}${a ten}.',
          do: (s, o) => o.jump.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-solve',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper: characteristic equation, roots, then the two constants.',
      ...solveItem(SOLVE_FIXED),
      generate(rand) {
        const r1 = rand.int(1, 4);
        const r2 = rand.int(r1 + 1, 5);
        const cs = [-3, -2, -1, 1, 2, 3];
        return solveItem({ r1, r2, c1: rand.pick(cs), c2: rand.pick(cs) });
      },
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'nonhom',
      title: 'Nonhomogeneous: the Tower of Hanoi',
      scene(s) {
        const rec = tl(s, 'H_n = 2H_{n-1} + \\col{red}{1}, \\quad H_1 = 1', 80, 60, { size: 36 });
        const recN = note(s, 'move $n-1$ off, move the largest, move $n-1$ back', 80, 112, { width: 840 });
        const hom = tl(s, '\\text{homogeneous: } H_n = 2H_{n-1} \\;\\Rightarrow\\; c \\cdot 2^n', 80, 175);
        const par = tl(s, '\\text{particular: } A = 2A + 1 \\;\\Rightarrow\\; A = -1', 80, 245);
        const gen = tl(s, 'H_n = c \\cdot 2^n - 1, \\qquad H_1 = 2c - 1 = 1 \\;\\Rightarrow\\; c = 1', 80, 320);
        const sol = tc(s, 'H_n = 2^n - 1', 480, 410, { size: 44, color: C.green });
        const big = cnote(s, `$64$ disks: $2^{64} - 1$ moves, about $1.8 \\times 10^{19}$.`, 480, 495, { size: 32, color: C.ink });
        return { rec, recN, hom, par, gen, sol, big };
      },
      steps: [
        {
          say: 'To move $n${n} disks, move the top $n - 1${n minus one} out of the way, move the largest, and move the $n - 1${n minus one} back on top. So $H_n = 2H_{n-1} + 1${H n equals two H n minus one, plus one}, and that extra one makes it nonhomogeneous.',
          do: async (s, o) => {
            await o.rec.write();
            await show(o.recN);
          },
        },
        {
          say: 'Drop the extra term to get the associated homogeneous recurrence. Its general solution, $c \\cdot 2^n${c times two to the n}, is the homogeneous part.',
          do: (s, o) => o.hom.write(),
        },
        {
          say: 'For the particular part, guess something shaped like the extra term: a constant $A${A}. Then $A = 2A + 1${A equals two A plus one}, so $A = -1${A is minus one}.',
          do: (s, o) => o.par.write(),
        },
        {
          say: 'Add the two parts, then let the initial value fix $c${c}: $c = 1${c is one}. So $H_n = 2^n - 1${H n equals two to the n, minus one}, and sixty-four disks need about eighteen quintillion moves.',
          do: async (s, o) => {
            await o.gen.write({ duration: 1400 });
            await o.sol.write();
            await show(o.big);
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'particular-form',
      title: 'Guessing the particular solution',
      scene(s) {
        const table = tc(
          s,
          '\\begin{array}{ll} F(n) & \\text{guess} \\\\ \\hline 7 & A \\\\ 5n + 1 & An + B \\\\ n^2 & An^2 + Bn + C \\\\ 3^n & A \\cdot 3^n \\\\ n\\, 3^n & (An + B)\\, 3^n \\end{array}',
          240,
          245,
          { size: 32 },
        );
        const ex = tl(s, 'a_n = 2a_{n-1} + 2^n', 500, 95, { size: 32 });
        const bad1 = tl(s, 'A\\, 2^n = 2A\\, 2^{n-1} + 2^n', 500, 160, { size: 30 });
        const bad2 = tl(s, '\\Rightarrow\\; A = A + 1', 500, 210, { size: 30, color: C.red });
        const good1 = tl(s, 'An\\, 2^n = A(n-1)\\, 2^n + 2^n', 500, 290, { size: 30 });
        const good2 = tl(s, '\\Rightarrow\\; A = 1: \\ n\\, 2^n', 500, 340, { size: 30, color: C.green });
        const card = s.defCard({
          kind: 'warning',
          title: false,
          y: 490,
          width: 860,
          body: 'If $F(n)$ is a polynomial times $s^n$ and $s$ is a root of the characteristic equation of multiplicity $m$, multiply the guess by $n^m$.',
          visible: false,
        });
        return { table, ex, bad1, bad2, good1, good2, card };
      },
      steps: [
        {
          say: 'The particular guess copies the shape of the extra term $F(n)${F of n}: a constant for a constant, a polynomial of the same degree for a polynomial, and $A \\cdot 3^n${A times three to the n} for $3^n${three to the n}.',
          do: (s, o) => o.table.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'Now try $a_n = 2a_{n-1} + 2^n${a n equals two a n minus one, plus two to the n} with the guess $A \\cdot 2^n${A times two to the n}. Dividing by $2^n${two to the n} leaves $A = A + 1${A equals A plus one}, which no number satisfies.',
          do: async (s, o) => {
            await o.ex.write();
            await o.bad1.write();
            await o.bad2.write();
          },
        },
        {
          say: 'The guess failed because $2^n${two to the n} already solves the homogeneous part, so it can only ever produce zero. Multiply by $n${n}: the guess $An \\cdot 2^n${A n times two to the n} works with $A = 1${A equals one}.',
          do: async (s, o) => {
            await o.good1.write();
            await o.good2.write();
          },
        },
        {
          say: 'The rule: when the base of the exponential is a root of the characteristic equation, multiply the guess by $n${n} once for each time that root repeats.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-form',
      kind: 'try',
      title: 'Your turn',
      say: 'Pause and try this. Find the roots first.',
      prompt: 'What form should the particular solution of $a_n = 7a_{n-1} - 10a_{n-2} + 5^n$ have?',
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: '$B \\cdot 5^n$', why: 'The roots of $x^2 - 7x + 10$ are $2$ and $5$, so $B \\cdot 5^n$ already solves the homogeneous part: plugging it in leaves $0 = 5^n$.' },
        { id: 'b', label: '$Bn \\cdot 5^n$', why: 'Right: $5$ is a root of multiplicity $1$, so the guess $B \\cdot 5^n$ is multiplied by $n^1$.' },
        { id: 'c', label: '$Bn^2 \\cdot 5^n$', why: 'Multiply by $n^m$ where $m$ is the multiplicity. The roots $2$ and $5$ are distinct, so $5$ appears once and $m = 1$.' },
        { id: 'd', label: '$Bn + C$', why: 'The extra term $5^n$ is exponential, not a polynomial, so the guess is built from $5^n$.' },
      ],
      hint: 'Factor $x^2 - 7x + 10$ and check whether $5$ is one of its roots.',
      solution: [
        'The characteristic equation $x^2 - 7x + 10 = (x - 2)(x - 5) = 0$ has roots $2$ and $5$.',
        `The extra term is $5^n$, and $5$ is a root of multiplicity $1$, so the guess $B \\cdot 5^n$ becomes $Bn \\cdot 5^n$. Substituting gives $B = 5/3$.`,
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'tree',
      title: 'Divide and conquer: the recursion tree',
      scene(s) {
        const rec = tl(s, 'T(n) = 2T(n/2) + n', 560, 470, { size: 32, color: C.blue });
        const levels = TREE.map(({ y, w, label, xs }) => ({
          boxes: xs.map((x) => s.rect(x - w / 2, y - BOX_H / 2, w, BOX_H, { color: C.blue, radius: 8, visible: false })),
          labels: xs.map((x) => tc(s, label, x, y, { size: 30 })),
        }));
        const links = TREE.slice(1).flatMap(({ y, xs }, i) =>
          xs.map((x, j) => {
            const px = TREE[i].xs[Math.floor(j / 2)];
            return s.line(px, TREE[i].y + BOX_H / 2, x, y - BOX_H / 2, { color: C.muted, width: 2, visible: false });
          }),
        );
        const dots = tc(s, '\\vdots', 300, 340, { size: 32 });
        const leaves = tc(s, '1 \\quad 1 \\quad 1 \\quad \\cdots \\quad 1 \\quad 1', 300, 400, { size: 30 });
        const sums = [
          tc(s, 'n', 760, 100, { color: C.orange }),
          tc(s, '2 \\cdot n/2 = n', 760, 190, { color: C.orange }),
          tc(s, '4 \\cdot n/4 = n', 760, 280, { color: C.orange }),
          tc(s, 'n \\cdot 1 = n', 760, 400, { color: C.orange }),
        ];
        const total = tc(s, 'T(n) = n\\,(\\log_2 n + 1) = \\Theta(n \\log n)', 480, 535, { size: 34, color: C.green });
        const g1 = tc(s, 'T(n) = a\\,T(n/b) + n^d', 480, 80, { size: 36, color: C.blue });
        const g2 = cnote(s, 'Level $i$: $a^i$ subproblems, each of size $n/b^i$', 480, 160, { size: 32, color: C.ink });
        const g3 = tc(s, 'a^i \\left(\\frac{n}{b^i}\\right)^d = n^d \\left(\\frac{a}{b^d}\\right)^i', 480, 250, { size: 36 });
        const g4 = tc(s, 'T(n) \\approx n^d \\sum_{i=0}^{L} r^i, \\qquad r = \\frac{a}{b^d}, \\quad L = \\log_b n', 480, 380, { size: 36, color: C.orange });
        const g5 = cnote(s, 'A geometric sum: its ratio decides the growth.', 480, 490, { size: 32, color: C.ink });
        return { rec, levels, links, dots, leaves, sums, total, g: [g1, g2, g3, g4, g5] };
      },
      steps: [
        {
          say: 'Mergesort splits a list into two halves, sorts each recursively, and merges in linear time: $T(n) = 2T(n/2) + n${T of n equals two T of n over two, plus n}. Expand it as a tree, writing the work done outside the calls in each box.',
          do: async (s, o) => {
            await o.rec.write();
            for (const [i, lv] of o.levels.entries()) {
              const ls = i === 0 ? [] : o.links.slice(i === 1 ? 0 : 2, i === 1 ? 2 : 6);
              await s.all(...ls.map(show), ...lv.boxes.map(show), ...lv.labels.map(show));
            }
            await s.all(show(o.dots), show(o.leaves));
          },
        },
        {
          say: 'Every level does $n${n} work in total: twice as many problems, each half the size. Halving reaches size one after $\\log_2 n${log base two of n} levels, so the total is $\\Theta(n \\log n)${Theta of n log n}.',
          do: async (s, o) => {
            await s.stagger(o.sums.map((m) => () => m.write()), 400);
            await o.rec.fadeOut();
            await o.total.write();
          },
        },
        {
          say: 'In general, $T(n) = aT(n/b) + n^d${T of n equals a T of n over b, plus n to the d}. Level $i${i} has $a^i${a to the i} subproblems of size $n/b^i${n over b to the i}, and together they cost $n^d${n to the d} times $(a/b^d)^i${a over b to the d, to the i}.',
          do: async (s, o) => {
            await s.all(
              ...o.levels.flatMap((lv) => [...lv.boxes, ...lv.labels]).map((m) => m.fadeOut()),
              ...o.links.map((m) => m.fadeOut()),
              ...o.sums.map((m) => m.fadeOut()),
              o.dots.fadeOut(),
              o.leaves.fadeOut(),
              o.total.fadeOut(),
            );
            await o.g[0].write();
            await show(o.g[1]);
            await o.g[2].write({ duration: 1400 });
          },
        },
        {
          say: 'Adding the levels gives $n^d${n to the d} times a geometric sum with ratio $r = a/b^d${r equals a over b to the d}. The ratio decides how it grows.',
          do: async (s, o) => {
            await o.g[3].write({ duration: 1400 });
            await show(o.g[4]);
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'master',
      title: 'The Master Theorem',
      scene(s) {
        const head = tc(s, 'n^d\\,(1 + r + r^2 + \\cdots + r^L)', 480, 65, { size: 34 });
        const xs = [160, 460, 760];
        const cols = [
          { r: 'r < 1', sum: '\\Theta(1)', t: '\\Theta(n^d)', color: C.teal },
          { r: 'r = 1', sum: 'L + 1 = \\Theta(\\log n)', t: '\\Theta(n^d \\log n)', color: C.yellow },
          { r: 'r > 1', sum: '\\Theta(r^L)', t: '\\Theta(n^{\\log_b a})', color: C.red },
        ].map((c, i) => ({
          r: tc(s, c.r, xs[i], 140, { size: 34, color: c.color }),
          sum: tc(s, c.sum, xs[i], 210, { size: 32 }),
          t: tc(s, c.t, xs[i], 285, { size: 34, color: c.color }),
        }));
        const why = tc(s, 'n^d r^L = n^d \\cdot \\frac{a^L}{(b^L)^d} = a^L = a^{\\log_b n} = n^{\\log_b a}', 480, 375, { size: 32 });
        const map = cnote(s, '$r = a/b^d$, so the cases compare $a$ with $b^d$.', 480, 460, { size: 32, color: C.ink });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Master Theorem',
          y: 190,
          width: 760,
          tex: 'T(n) = aT(n/b) + \\Theta(n^d) \\;\\Rightarrow\\; T(n) = \\begin{cases} \\Theta(n^d) & a < b^d \\\\ \\Theta(n^d \\log n) & a = b^d \\\\ \\Theta(n^{\\log_b a}) & a > b^d \\end{cases}',
          visible: false,
        });
        const ex1 = tc(s, `\\text{mergesort: } a = 2 = 2^1 \\;\\Rightarrow\\; ${master(2, 2, 1)}`, 480, 420, { size: 32, color: C.blue });
        const ex2 = tc(s, `\\text{binary search: } a = 1 = 2^0 \\;\\Rightarrow\\; ${master(1, 2, 0)}`, 480, 500, { size: 32, color: C.blue });
        return { head, cols, why, map, card, ex1, ex2 };
      },
      steps: [
        {
          say: 'In a geometric sum, the ratio decides which term wins. If $r < 1${r is less than one} the first term dominates, if $r = 1${r equals one} all $L + 1${L plus one} terms are equal, and if $r > 1${r is greater than one} the last term dominates.',
          do: async (s, o) => {
            await o.head.write();
            await s.stagger(o.cols.map((c) => () => s.all(c.r.write(), c.sum.write())), 500);
          },
        },
        {
          say: 'Multiply by $n^d${n to the d}. In the last case the top level is swamped by the leaves, and the algebra turns $n^d r^L${n to the d times r to the L} into $n^{\\log_b a}${n to the log base b of a}.',
          do: async (s, o) => {
            await s.stagger(o.cols.map((c) => () => c.t.write()), 400);
            await o.why.write({ duration: 1600 });
            await show(o.map);
          },
        },
        {
          say: 'That is the Master Theorem: compare $a${a}, the number of calls, with $b^d${b to the d}, the factor by which the work per call shrinks.',
          do: async (s, o) => {
            await s.all(o.head.fadeOut(), o.why.fadeOut(), o.map.fadeOut(), ...o.cols.flatMap((c) => [c.r, c.sum, c.t]).map((m) => m.fadeOut()));
            await o.card.reveal();
          },
        },
        {
          say: 'Mergesort has $a = 2${a equals two} and $b^d = 2${b to the d equals two}: the middle case, $\\Theta(n \\log n)${Theta of n log n}. Binary search has one call and constant work, also the middle case: $\\Theta(\\log n)${Theta of log n}.',
          do: async (s, o) => {
            await o.ex1.write();
            await o.ex2.write();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-master',
      kind: 'blanks',
      title: 'Apply the Master Theorem',
      say: 'Your turn. For each one, compare a with b to the d.',
      prompt: `Pick the growth rate of each recurrence: ${BM.map((r, i) => `(${i + 1}) ${r.what}`).join(', ')}.`,
      lines: BM.map((r, i) => [`${r.tex}: \\quad`, { id: `m${i + 1}`, chips: BM_CHIPS, answer: r.ans }]),
      solution: BM.map((r) => `$${r.tex}$: $a = ${r.a}$ and $b^d = ${r.b}^${r.d} = ${r.b ** r.d}$, so $a ${bmCase(r)} b^d$ and $T(n) = ${r.ans}$.`),
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-solve',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two methods into your own words.',
      prompt: 'Explain the steps for solving a linear nonhomogeneous recurrence with initial values. Then explain why comparing $a$ with $b^d$ decides the answer for $T(n) = aT(n/b) + \\Theta(n^d)$.',
      points: [
        'Drop the extra term and solve the associated homogeneous recurrence with the characteristic equation: $c_1 r_1^n + c_2 r_2^n$, with $n r^n$ for a repeated root.',
        'Guess a particular solution with the same shape as the extra term, multiplied by $n^m$ if its base is a root of multiplicity $m$, and solve for its constants.',
        'Add the two parts, then use the initial values to solve for the remaining constants $c_i$; only after adding do the initial values apply.',
        'In the recursion tree, level $i$ costs $n^d (a/b^d)^i$, so the total is $n^d$ times a geometric sum with ratio $a/b^d$.',
        'Ratio below $1$: the top level wins, $\\Theta(n^d)$. Equal to $1$: all $\\log_b n + 1$ levels tie, $\\Theta(n^d \\log n)$. Above $1$: the leaves win, $\\Theta(n^{\\log_b a})$.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• A recursive algorithm costs its calls plus the work outside them. Keep the multiplier.', 75),
          recapItem(s, '• Linear homogeneous: characteristic equation, then $c_1 r_1^n + c_2 r_2^n$.', 167),
          recapItem(s, '• Initial values give linear equations for the constants.', 259),
          recapItem(s, '• Nonhomogeneous: homogeneous part plus a particular guess shaped like the extra term.', 351),
          recapItem(s, '• Divide and conquer: a geometric sum over the tree; compare $a$ with $b^d$.', 443),
          recapItem(s, 'Next: big O, Omega and Theta, made precise.', 530, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'The running time of a recursive algorithm is a recurrence: the cost of the calls plus the work outside them. For growth rates, constants become Theta, but the multiplier stays.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A linear homogeneous recurrence is solved by guessing powers, which leads to the characteristic equation, and combining its roots.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The initial values then pin down the constants.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A nonhomogeneous recurrence adds a particular solution, guessed from the shape of the extra term.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A divide-and-conquer recurrence sums to a geometric series over its tree, and the Master Theorem reads off the answer. Next time: big O, big Omega and big Theta, made precise.',
          do: async (s, o) => {
            await o.items[4].fadeIn({ shift: [-16, 0] });
            await o.items[5].fadeIn({ shift: [-16, 0] });
          },
        },
      ],
    },
  ],
};
