/**
 * Lecture · Growth of functions and algorithms (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   pseudocode      an algorithm written down: name, input, output, assignment, for, if, return; trace it
 *   loop-counts     how many times loops run: a for loop, a doubling while loop, a nested triangle
 *   blanks-loops    value of a variable after a loop, iterations of a while loop, a nested count (typed and chips)
 *   op-count        atomic operations, the count depends on the input, time complexity as the maximum
 *   growth-race     100n against n²: they tie at 100, then n² runs away; real times at n = 10⁶
 *   big-o           the definition, witnesses c = 4 and n₀ = 20 on a plot, the algebra, other witnesses
 *   try-witness     which (c, n₀) proves 5n + 40 is O(n) (each wrong pair has a computed failing n)
 *   omega-theta     lower bound and tight bound: 3n² ≤ f(n) ≤ 4n²; n is O(n²) but not Ω(n²)
 *   not-big-o       the trap: proving a bound fails needs every c and n₀; n² is not O(n)
 *   rules           polynomials, log bases, sums, and the ladder of common growth rates
 *   wo-threshold    the smallest n₀ that works for c = a + 1 on an² + bn + d (generate)
 *   worst-case      HasDuplicate: worst-case input, n(n − 1)/2 + 1 operations, Θ(n²) with both bounds
 *   explain-growth  what O, Ω, Θ say, why constants are dropped, what a worst case is
 *   recap           the ideas
 */
import { C } from '../../lectern/src/core/stage.js';

const expect = (ok, what) => {
  if (!ok) throw new Error(`algorithm-growth: ${what}`);
};
const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

// ---------------------------------------------------------------- pseudocode: Peak (largest value)

const PEAK_SRC = 'Peak\nInput:  r[1..n], n >= 1\nOutput: the largest r[i]\nbest := r[1]\nfor i := 2 to n\n    if r[i] > best\n        best := r[i]\nreturn best';
const PEAK_IN = [4, 9, 2, 11, 7];
const PEAK_ROWS = (() => {
  let best = PEAK_IN[0];
  return PEAK_IN.slice(1).map((v, k) => {
    const up = v > best;
    const row = { i: k + 2, v, before: best, up };
    if (up) best = v;
    row.after = best;
    return row;
  });
})();
const PEAK_OUT = PEAK_ROWS.at(-1).after;
expect(PEAK_OUT === Math.max(...PEAK_IN), 'Peak trace');
const peakRow = (r) => (r.up ? `i = ${r.i}:\\ ${r.v} > ${r.before},\\ \\text{best} := ${r.after}` : `i = ${r.i}:\\ ${r.v} > ${r.before} \\text{ is false}`);

// ---------------------------------------------------------------- loop-counts

const FOR_A = 3;
const FOR_B = 10;
const FOR_N = FOR_B - FOR_A + 1;
expect(range(FOR_A, FOR_B).length === FOR_N, 'for count');
/** Values of i in `i := 1; while i < n: i := 2i`, including the one that stops the loop. */
const doublings = (n) => {
  const out = [1];
  while (out.at(-1) < n) out.push(2 * out.at(-1));
  return out;
};
for (let n = 1; n <= 2000; n++) expect(doublings(n).length - 1 === Math.ceil(Math.log2(n)), `doubling count ${n}`);
const WH_N = 20;
const WH_I = doublings(WH_N);
const WH_K = WH_I.length - 1;
const NEST_N = 4;
const NEST_ROWS = range(1, NEST_N).map((i) => NEST_N - i + 1);
const NEST_TOTAL = NEST_ROWS.reduce((a, b) => a + b, 0);
expect(NEST_TOTAL === (NEST_N * (NEST_N + 1)) / 2, 'nested count');

// ---------------------------------------------------------------- blanks-loops

const BL_X0 = 2;
const BL_K = 4;
const BL_XS = range(1, BL_K).reduce((xs) => [...xs, 3 * xs.at(-1) - 1], [BL_X0]);
const BL_X = BL_XS.at(-1);
const BL_I0 = 100;
const BL_IS = (() => {
  const out = [BL_I0];
  while (out.at(-1) > 1) out.push(Math.floor(out.at(-1) / 3));
  return out;
})();
const BL_T = BL_IS.length - 1;
const BL_NEST = 5;
const BL_NEST_TOTAL = range(1, BL_NEST).reduce((a, i) => a + i, 0);
expect(BL_NEST_TOTAL === (BL_NEST * (BL_NEST + 1)) / 2, 'blanks nested');

// ---------------------------------------------------------------- op-count: CountOver

const CO_SRC = 'CountOver(a[1..n], t)\nc := 0\nfor i := 1 to n\n    if a[i] > t\n        c := c + 1\nreturn c';
/** Atomic operations of CountOver: c := 0 (1), one comparison per pass, add + assign per reading over t, return (1). */
const coOps = (a, t) => 1 + a.length + 2 * a.filter((x) => x > t).length + 1;
const CO_BEST = (n) => n + 2;
const CO_WORST = (n) => 3 * n + 2;
for (let n = 1; n <= 6; n++) {
  expect(coOps(Array(n).fill(0), 5) === CO_BEST(n), 'CountOver best');
  expect(coOps(Array(n).fill(9), 5) === CO_WORST(n), 'CountOver worst');
}

// ---------------------------------------------------------------- growth-race

const RACE_A = (n) => 100 * n;
const RACE_B = (n) => n * n;
const RACE_TIE = 100;
expect(RACE_A(RACE_TIE) === RACE_B(RACE_TIE) && RACE_A(RACE_TIE - 1) > RACE_B(RACE_TIE - 1) && RACE_A(RACE_TIE + 1) < RACE_B(RACE_TIE + 1), 'race tie');
const BIG_N = 1e6;
const RATE = 1e9;
const secs = (ops) => ops / RATE;
const T_LIN = secs(RACE_A(BIG_N));
const T_NLOG = secs(BIG_N * Math.log2(BIG_N));
const T_SQ = secs(RACE_B(BIG_N));
expect(T_LIN === 0.1 && Math.abs(T_NLOG - 0.02) < 0.001 && T_SQ === 1000 && Math.round(T_SQ / 60) === 17, 'race times');

// ---------------------------------------------------------------- big-o, omega-theta: f(n) = 3n² + 20n

const F = (n) => 3 * n * n + 20 * n;
const G = (n) => n * n;
const C_HI = 4;
const C_LO = 3;
/** Smallest n₀ with F(n) ≤ c·G(n) from n₀ on (checked up to a bound; the inequality is monotone past its root). */
const firstFrom = (ok, limit = 5000) => {
  let n0 = null;
  for (let n = limit; n >= 1; n--) {
    if (!ok(n)) break;
    n0 = n;
  }
  return n0;
};
const N0 = firstFrom((n) => F(n) <= C_HI * G(n));
expect(N0 === 20, 'big-o n0');
expect(firstFrom((n) => F(n) <= 23 * G(n)) === 1, 'big-o alt witness');
expect(firstFrom((n) => F(n) >= C_LO * G(n)) === 1, 'omega witness');

// ---------------------------------------------------------------- try-witness: 5n + 40 is O(n)

const TW = (n) => 5 * n + 40;
const TW_PAIRS = [
  { id: 'a', c: 5, n0: 1 },
  { id: 'b', c: 6, n0: 10 },
  { id: 'c', c: 6, n0: 40 },
  { id: 'd', c: 1, n0: 1000 },
].map((p) => ({ ...p, fail: range(p.n0, p.n0 + 20000).find((n) => TW(n) > p.c * n) }));
const TW_ANSWER = TW_PAIRS.filter((p) => p.fail === undefined);
expect(TW_ANSWER.length === 1, 'try-witness has one answer');

// ---------------------------------------------------------------- not-big-o

const TRAP_N = 10;
expect(1000 * TRAP_N > TRAP_N * TRAP_N && range(1, 3000).every((n) => 1000 * n <= 1000 * n * n), 'trap example');

// ---------------------------------------------------------------- rules

expect(Math.abs(1 / Math.log10(2) - 3.32) < 0.005, 'log base factor');

// ---------------------------------------------------------------- wo-threshold: an² + bn + d ≤ (a + 1)n² iff (n − r)(n + s) ≥ 0

function thresholdItem({ a, r, s }) {
  const b = r - s;
  const d = r * s;
  const f = (n) => a * n * n + b * n + d;
  const n0 = firstFrom((n) => f(n) <= (a + 1) * n * n);
  expect(n0 === r, 'threshold n0');
  const fTex = `${a}n^2 + ${b === 1 ? '' : b}n + ${d}`;
  return {
    prompt: `To show $f(n) = ${fTex}$ is $O(n^2)$, take $c = ${a + 1}$. What is the smallest positive integer $n_0$ such that $f(n) \\le ${a + 1}n^2$ for every $n \\ge n_0$?`,
    answer: { type: 'number', value: String(n0) },
    hints: [`Subtract $${a}n^2$ from both sides: you need $${b === 1 ? '' : b}n + ${d} \\le n^2$.`, `Move everything to one side and factor $n^2 - ${b === 1 ? '' : b}n - ${d}$.`],
    solution: [
      `$${fTex} \\le ${a + 1}n^2$ is the same as $n^2 - ${b === 1 ? '' : b}n - ${d} \\ge 0$, that is, $(n - ${r})(n + ${s}) \\ge 0$.`,
      `For a positive integer $n$ the factor $n + ${s}$ is positive, so the inequality holds exactly when $n \\ge ${r}$.`,
      `So $n_0 = ${r}$. Check: at $n = ${r}$ both sides are $${f(r)}$, and at $n = ${r - 1}$ the left side $${f(r - 1)}$ is bigger than $${(a + 1) * (r - 1) ** 2}$.`,
    ],
  };
}
const TH_FIXED = { a: 2, r: 10, s: 3 };

// ---------------------------------------------------------------- worst-case: HasDuplicate

const HD_SRC = 'HasDuplicate(a[1..n])\nfor i := 1 to n - 1\n    for j := i + 1 to n\n        if a[i] = a[j]\n            return true\nreturn false';
/** Comparisons and returns HasDuplicate performs on a. */
const hdOps = (a) => {
  let ops = 0;
  for (let i = 0; i < a.length - 1; i++) {
    for (let j = i + 1; j < a.length; j++) {
      ops++;
      if (a[i] === a[j]) return ops + 1;
    }
  }
  return ops + 1;
};
const HD_F = (n) => (n * (n - 1)) / 2 + 1;
for (let n = 1; n <= 7; n++) expect(hdOps(range(1, n)) === HD_F(n), 'HasDuplicate worst');
expect(hdOps([5, 5, 1, 2]) === 2, 'HasDuplicate best');
for (let n = 2; n <= 3000; n++) expect((n * n) / 4 <= HD_F(n) && HD_F(n) <= n * n, `HasDuplicate bounds ${n}`);

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const codeAt = (s, src, x, y, o = {}) => s.code(src, { lang: 'plain', x, y, size: 30, anchor: [0, 0.5], visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const fade = (m) => m.fadeIn({ shift: [0, 0] });
/** The f(n) = 3n² + 20n plot panel used by big-o and omega-theta. */
const fPanel = (s, y) => s.axes({ x: 270, y, width: 400, height: 260, range: [0, 40, 0, 6400], labels: false, names: ['n', ''], visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'algorithm-growth',
  title: 'Growth of functions and algorithms',
  goals: [
    'Read and write pseudocode with assignments, if statements and loops; trace variables and count loop iterations',
    'Count the atomic operations of an algorithm and find its worst-case time complexity',
    'Use $O$, $\\Omega$ and $\\Theta$ to describe growth rates, and prove a bound holds or fails',
    'Apply the rules for polynomials, logarithms and sums, and rank the common growth rates',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'pseudocode',
      title: 'Writing an algorithm down',
      scene(s) {
        const code = codeAt(s, PEAK_SRC, 60, 250);
        const input = tl(s, `r = ${PEAK_IN.join(', ')}`, 540, 80, { color: C.blue });
        const rows = PEAK_ROWS.map((r, k) => tl(s, peakRow(r), 540, 160 + 65 * k, { size: 30, color: r.up ? C.ink : C.muted }));
        const ret = tl(s, `\\text{return } ${PEAK_OUT}`, 540, 450, { color: C.green });
        return { code, input, rows, ret };
      },
      steps: [
        {
          say: 'An algorithm is a step by step method for a task. Its description gives a name, the input, the output, and then the steps, written as pseudocode: short indented lines, halfway between English and a programming language.',
          do: async (s, o) => {
            await fade(o.code);
            o.code.highlightLines([1, 2, 3]);
          },
        },
        {
          say: '`best := r[1]`{best gets r one} is an assignment: the variable best takes the first value. The for loop repeats its indented body for i from two to n, and the if statement runs its line only when the condition is true.',
          do: (s, o) => o.code.highlightLines([4, 5, 6, 7]),
        },
        {
          say: 'Trace it on the counts four, nine, two, eleven, seven. Best starts at four, becomes nine, ignores the two, becomes eleven, and ignores the seven.',
          do: async (s, o) => {
            o.code.highlightLines([6, 7]);
            await o.input.write();
            await s.stagger(o.rows.map((m) => () => m.write()), 700);
          },
        },
        {
          say: 'The return statement stops the algorithm and hands back its output: eleven, the largest count.',
          do: async (s, o) => {
            o.code.highlightLines([8]);
            await o.ret.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'loop-counts',
      title: 'How many times does a loop run?',
      scene(s) {
        const a = codeAt(s, `for i := ${FOR_A} to ${FOR_B}\n    send(i)`, 60, 95);
        const aN = tl(s, `${FOR_B} - ${FOR_A} + 1 = ${FOR_N} \\text{ iterations}`, 470, 75, { size: 32 });
        const aG = note(s, 'from $a$ to $b$: $b - a + 1$ times', 470, 125);
        const b = codeAt(s, 'i := 1\nwhile i < n\n    i := 2 * i', 60, 255);
        const bI = tl(s, `n = ${WH_N}:\\ i = ${WH_I.join(', ')}`, 470, 225, { size: 30 });
        const bN = tl(s, `${WH_K} = \\lceil \\log_2 ${WH_N} \\rceil \\text{ iterations}`, 470, 285, { size: 32 });
        const c = codeAt(s, 'for i := 1 to n\n    for j := i to n\n        compare(i, j)', 60, 435);
        const cN = tl(s, `n = ${NEST_N}:\\ ${NEST_ROWS.join(' + ')} = ${NEST_TOTAL}`, 470, 395, { size: 30 });
        const cG = tl(s, '\\text{in general: } \\frac{n(n+1)}{2}', 470, 480, { size: 32, color: C.green });
        return { a, aN, aG, b, bI, bN, c, cN, cG };
      },
      steps: [
        {
          say: `A for loop runs its body once for each value of the index. From three to ten that is ten minus three plus one: eight iterations.`,
          do: async (s, o) => {
            await fade(o.a);
            await o.aN.write();
            await o.aG.fadeIn();
          },
        },
        {
          say: 'A while loop runs as long as its condition holds, so trace the variable. With $n = 20${n equals twenty}, i doubles through one, two, four, eight, sixteen, and stops at thirty two: five iterations, which is log base two of n, rounded up.',
          do: async (s, o) => {
            await fade(o.b);
            await o.bI.write();
            await o.bN.write();
          },
        },
        {
          say: 'For nested loops, count the inner body once for each value of the outer index. The inner loop runs n minus i plus one times, so the total is n plus n minus one, down to one: n times n plus one, over two.',
          do: async (s, o) => {
            await fade(o.c);
            await o.cN.write();
            await o.cG.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-loops',
      kind: 'blanks',
      title: 'Trace the loops',
      say: 'Your turn. Trace each variable one iteration at a time, on paper.',
      prompt: `Fragment 1:\n\n\`\`\`\nx := ${BL_X0}\nfor k := 1 to ${BL_K}\n    x := 3 * x - 1\n\`\`\`\n\nFragment 2 (\`floor\` rounds down):\n\n\`\`\`\nt := 0\ni := ${BL_I0}\nwhile i > 1\n    i := floor(i / 3)\n    t := t + 1\n\`\`\`\n\nFragment 3:\n\n\`\`\`\nfor i := 1 to n\n    for j := 1 to i\n        s := s + j\n\`\`\``,
      lines: [
        ['\\text{Fragment 1 ends with } x = ', { id: 'x', answer: { type: 'number', value: BL_X }, hint: `After the first iteration $x = ${BL_XS[1]}$.` }],
        ['\\text{Fragment 2 ends with } t = ', { id: 't', answer: { type: 'number', value: BL_T }, hint: `The first iteration takes $i$ from $${BL_I0}$ to $${BL_IS[1]}$.` }],
        [`\\text{Fragment 3 with } n = ${BL_NEST} \\text{ runs its inner line}`, { id: 'n5', answer: { type: 'number', value: BL_NEST_TOTAL }, hint: 'The inner loop runs $i$ times for each $i$.' }],
        ['\\text{in general, Fragment 3 runs it}', { id: 'gen', chips: ['n', '2n', 'n^2', '\\frac{n(n+1)}{2}'], answer: '\\frac{n(n+1)}{2}' }],
      ],
      solution: [
        `Fragment 1: $x$ goes ${BL_XS.map((v) => `$${v}$`).join(' → ')}, so $x = ${BL_X}$.`,
        `Fragment 2: $i$ goes ${BL_IS.map((v) => `$${v}$`).join(' → ')}. The loop stops once $i = 1$, after $${BL_T}$ iterations, so $t = ${BL_T}$.`,
        `Fragment 3: the inner line runs $1 + 2 + \\dots + n = \\frac{n(n+1)}{2}$ times; for $n = ${BL_NEST}$ that is $${BL_NEST_TOTAL}$.`,
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'op-count',
      title: 'Counting operations',
      scene(s) {
        const code = codeAt(s, CO_SRC, 60, 175);
        const table = s.tex(
          '\\begin{array}{ll} c := 0 & 1 \\\\ a_i > t & n \\\\ c := c + 1 & 2 \\text{ per } a_i > t \\\\ \\text{return} & 1 \\end{array}',
          { x: 510, y: 175, size: 30, anchor: [0, 0.5], visible: false },
        );
        const total = tc(s, 'n + 2 \\ \\le \\ \\text{operations} \\ \\le \\ 3n + 2', 480, 335, { size: 34 });
        const worst = tc(s, '\\text{worst case: every } a_i > t, \\ \\ f(n) = 3n + 2', 480, 395, { size: 32, color: C.yellow });
        const card = s.defCard({
          y: 150,
          width: 860,
          body: 'The **time complexity** of an algorithm is the function $f(n)$: the largest number of atomic operations it performs on any input of size $n$.',
          visible: false,
        });
        return { code, table, total, worst, card };
      },
      steps: [
        {
          say: 'To measure an algorithm, count atomic operations: assignments, arithmetic, comparisons and returns. This one counts how many readings are above a threshold t; leave out the loop counter itself.',
          do: async (s, o) => {
            await fade(o.code);
            await o.table.write({ duration: 1400 });
          },
        },
        {
          say: 'The count depends on the input, not only on its size n. With no reading above t it is n plus two; with every reading above t it is three n plus two.',
          do: (s, o) => o.total.write(),
        },
        {
          say: 'So the time complexity is defined as the worst case: $f(n)${f of n} is the largest count over all inputs of size n.',
          do: async (s, o) => {
            await s.all(o.code.fadeOut(), o.table.fadeOut());
            await o.card.reveal();
          },
        },
        {
          say: 'The input that makes this algorithm work hardest has every reading above t, so $f(n) = 3n + 2${f of n equals three n plus two}.',
          do: (s, o) => o.worst.write(),
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'growth-race',
      title: 'Why constant factors fade',
      scene(s) {
        const intro = s.text('Algorithm A takes $100n$ steps; algorithm B takes $n^2$.', { x: 480, y: 60, size: 32, visible: false });
        const ax = s.axes({ x: 280, y: 330, width: 400, height: 300, range: [0, 200, 0, 40000], labels: false, names: ['n', ''], visible: false });
        const gA = ax.graph(RACE_A, { domain: [0, 200], color: C.blue, label: '100n', labelAt: 185, visible: false });
        const gB = ax.graph(RACE_B, { domain: [0, 200], color: C.red, label: 'n^2', labelAt: 150, visible: false });
        const tie = ax.marker(RACE_TIE, { graph: gA, color: C.yellow, label: `n = ${RACE_TIE}`, visible: false });
        const head = tl(s, `n = 10^6, \\ 10^9 \\text{ steps/s}`, 530, 180, { size: 32 });
        const t1 = tl(s, `100n: \\ ${T_LIN} \\text{ s}`, 530, 245, { size: 32, color: C.blue });
        const t2 = tl(s, `n \\log_2 n: \\ ${T_NLOG.toFixed(2)} \\text{ s}`, 530, 305, { size: 32 });
        const t3 = tl(s, `n^2: \\ ${T_SQ} \\text{ s} \\approx ${Math.round(T_SQ / 60)} \\text{ min}`, 530, 365, { size: 32, color: C.red });
        const t4 = tl(s, '2^n: \\ \\text{never finishes}', 530, 425, { size: 32, color: C.purple });
        const end = note(s, 'Growth rate beats constant factors.', 530, 510, { width: 380, color: C.ink });
        return { intro, ax, gA, gB, tie, head, t1, t2, t3, t4, end };
      },
      steps: [
        {
          say: 'Two algorithms solve the same problem: A takes one hundred n steps, B takes n squared. For small inputs, B is the faster one.',
          do: async (s, o) => {
            await o.intro.fadeIn();
            await fade(o.ax);
            await s.all(o.gA.draw(), o.gB.draw());
          },
        },
        {
          say: 'They tie at $n = 100${n equals one hundred}. Past that point n squared pulls ahead and never looks back, and a bigger constant in front of n would only move the crossing point.',
          do: (s, o) => o.tie.draw(),
        },
        {
          say: 'At a billion steps per second and a million inputs, one hundred n takes a tenth of a second, and n squared about seventeen minutes. Two to the n would never finish.',
          do: (s, o) => s.stagger([() => o.head.write(), () => o.t1.write(), () => o.t2.write(), () => o.t3.write(), () => o.t4.write()], 600),
        },
        {
          say: 'So to compare algorithms we ignore constant factors and small inputs, and keep only how fast the count grows.',
          do: (s, o) => o.end.fadeIn(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'big-o',
      title: 'Big O: an upper bound',
      scene(s) {
        const card = s.defCard({
          y: 122,
          width: 860,
          body: '$f$ is $O(g)$ if there are positive constants $c$ and $n_0$ with $f(n) \\le c\\,g(n)$ for every $n \\ge n_0$.',
          visible: false,
        });
        const ax = fPanel(s, 385);
        const gf = ax.graph(F, { domain: [0, 40], color: C.blue, label: 'f(n)', labelAt: 37, visible: false });
        const gc = ax.graph((n) => C_HI * G(n), { domain: [0, 40], color: C.red, label: '4n^2', labelAt: 18, visible: false });
        const mk = ax.marker(N0, { graph: gf, color: C.yellow, label: `n_0 = ${N0}`, visible: false });
        const def = tl(s, 'f(n) = 3n^2 + 20n', 490, 250, { size: 30 });
        const l1 = tl(s, '3n^2 + 20n \\le 4n^2', 490, 305, { size: 32 });
        const l2 = tl(s, '\\iff 20n \\le n^2', 490, 355, { size: 32 });
        const l3 = tl(s, '\\iff n \\ge 20', 490, 405, { size: 32 });
        const w = tl(s, `c = ${C_HI}, \\ n_0 = ${N0}`, 490, 462, { size: 32, color: C.green });
        const alt = tl(s, '3n^2 + 20n \\le 23n^2 \\ \\ (n \\ge 1)', 490, 525, { size: 30, color: C.muted });
        return { card, ax, gf, gc, mk, def, l1, l2, l3, w, alt };
      },
      steps: [
        {
          say: 'Big O makes "grows no faster than" precise. $f${f} is big O of $g${g} when some constant multiple of $g${g} eventually stays above $f${f}: there are positive constants $c${c} and $n_0${n zero} with $f(n) \\le c\\,g(n)${f of n at most c times g of n} for every $n \\ge n_0${n from n zero on}.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Take $f(n) = 3n^2 + 20n${f of n equals three n squared plus twenty n} and $g(n) = n^2${g of n equals n squared}. Try $c = 4${c equals four}: the curve four n squared starts below f, crosses it at n equals twenty, and stays above.',
          do: async (s, o) => {
            await s.all(fade(o.ax), o.def.write());
            await s.all(o.gf.draw(), o.gc.draw());
            await o.mk.draw();
          },
        },
        {
          say: 'A picture is not a proof. Give the constants, then check with algebra: subtracting three n squared leaves twenty n at most n squared, which holds exactly when n is at least twenty.',
          do: async (s, o) => {
            await o.l1.write();
            await o.l2.write();
            await o.l3.write();
            await o.w.write();
          },
        },
        {
          say: 'The constants are not unique. For n at least one, twenty n is at most twenty n squared, so $c = 23${c equals twenty three} with $n_0 = 1${n zero equals one} works too.',
          do: (s, o) => o.alt.write(),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'try-witness',
      kind: 'try',
      title: 'Pick the witnesses',
      say: 'Your turn. Check each pair against the definition, including the very first n it covers.',
      prompt: 'Which choice of constants proves that $f(n) = 5n + 40$ is $O(n)$, that is, $5n + 40 \\le c\\,n$ for every $n \\ge n_0$?',
      answer: { type: 'choice', value: TW_ANSWER[0].id },
      choices: TW_PAIRS.map((p) => ({
        id: p.id,
        label: `$c = ${p.c}, \\ n_0 = ${p.n0}$`,
        why:
          p.fail === undefined
            ? `Right: $5n + 40 \\le ${p.c}n$ is the same as $n \\ge 40$, so it holds for every $n \\ge ${p.n0}$.`
            : p.c === 5
              ? `With $c = 5$ you need $5n + 40 \\le 5n$, which never holds: the constant $40$ is never absorbed. Already at $n = ${p.fail}$, $${TW(p.fail)} > ${p.c * p.fail}$.`
              : p.c === 1
                ? `A large $n_0$ cannot rescue a small $c$: $5n + 40 > n$ for every $n$, for example $n = ${p.fail}$ gives $${TW(p.fail)} > ${p.c * p.fail}$.`
                : `The inequality must hold from $n_0$ on, and at $n = ${p.fail}$ it fails: $${TW(p.fail)} > ${p.c * p.fail}$.`,
      })),
      hint: 'Rewrite $5n + 40 \\le c\\,n$ as $40 \\le (c - 5)n$.',
      solution: [
        '$5n + 40 \\le c\\,n$ is the same as $40 \\le (c - 5)\\,n$. With $c \\le 5$ the right side is never more than $0$, so no $n_0$ works.',
        `With $c = 6$ the condition is $n \\ge 40$, so $n_0$ must be at least $40$: $n_0 = 10$ fails at $n = 10$, where $${TW(10)} > 60$.`,
        `So $c = 6$, $n_0 = 40$ is a valid pair.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'omega-theta',
      title: 'Lower bounds and tight bounds',
      scene(s) {
        const om = tl(s, 'f \\text{ is } \\Omega(g): \\ f(n) \\ge c\\,g(n) \\text{ for all } n \\ge n_0', 60, 70, { size: 32, color: C.green });
        const th = tl(s, 'f \\text{ is } \\Theta(g): \\ f \\text{ is both } O(g) \\text{ and } \\Omega(g)', 60, 130, { size: 32, color: C.purple });
        const ax = fPanel(s, 380);
        const gf = ax.graph(F, { domain: [0, 40], color: C.blue, label: 'f(n)', labelAt: 37, visible: false });
        const glo = ax.graph((n) => C_LO * G(n), { domain: [0, 40], color: C.green, label: '3n^2', labelAt: 31, visible: false });
        const ghi = ax.graph((n) => C_HI * G(n), { domain: [0, 40], color: C.red, label: '4n^2', labelAt: 18, visible: false });
        const mk = ax.marker(N0, { graph: gf, color: C.yellow, label: `n_0 = ${N0}`, visible: false });
        const lo = tl(s, '3n^2 \\le 3n^2 + 20n \\ \\ (n \\ge 1)', 500, 240, { size: 30, color: C.green });
        const sand = tl(s, '3n^2 \\le f(n) \\le 4n^2 \\ \\ (n \\ge 20)', 500, 300, { size: 30 });
        const res = tl(s, '3n^2 + 20n \\text{ is } \\Theta(n^2)', 500, 365, { size: 32, color: C.purple });
        const loose = note(s, '$n$ is $O(n^2)$ but not $\\Omega(n^2)$: an upper bound need not be tight.', 500, 470, { width: 400, color: C.ink });
        return { om, th, ax, gf, glo, ghi, mk, lo, sand, res, loose };
      },
      steps: [
        {
          say: 'Big Omega is the matching lower bound: $f(n) \\ge c\\,g(n)${f of n at least c times g of n} from some point on. Twenty n is never negative, so f of n is at least three n squared: $c = 3${c equals three}, $n_0 = 1${n zero equals one}.',
          do: async (s, o) => {
            await o.om.write();
            await fade(o.ax);
            await s.all(o.gf.draw(), o.glo.draw());
            await o.lo.write();
          },
        },
        {
          say: 'Big Theta means both at once: f is trapped between two multiples of g. From n equals twenty on, f sits between three n squared and four n squared, so f is Theta of n squared.',
          do: async (s, o) => {
            await o.th.write();
            await o.ghi.draw();
            await o.mk.draw();
            await o.sand.write();
            await o.res.write();
          },
        },
        {
          say: 'Theta is the tight statement. $n${n} is big O of n squared, because n is at most n squared, but it is not Omega of n squared: big O alone only caps the growth.',
          do: (s, o) => o.loose.fadeIn(),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'not-big-o',
      title: 'Proving that a bound fails',
      scene(s) {
        const lines = [
          tl(s, '\\text{Claim: } n^2 \\text{ is not } O(n).', 60, 65, { size: 32, color: C.blue }),
          tl(s, '\\text{Suppose } n^2 \\le c\\,n \\text{ for every } n \\ge n_0.', 60, 125, { size: 32 }),
          tl(s, '\\text{Divide by } n: \\ n \\le c \\text{ for every } n \\ge n_0.', 60, 185, { size: 32 }),
          tl(s, '\\text{But } n = n_0 + \\lceil c \\rceil \\text{ has } n \\ge n_0 \\text{ and } n > c.', 60, 245, { size: 32 }),
          tl(s, '\\text{Contradiction: no } c \\text{ and } n_0 \\text{ work.}', 60, 305, { size: 32, color: C.green }),
        ];
        const card = s.defCard({
          y: 460,
          width: 860,
          kind: 'warning',
          body: `One bad value proves nothing: $1000n > n^2$ at $n = ${TRAP_N}$, yet $1000n$ is $O(n^2)$ with $c = 1000$, $n_0 = 1$. To show $f$ is not $O(g)$, defeat **every** choice of $c$ and $n_0$.`,
          visible: false,
        });
        return { lines, card };
      },
      steps: [
        {
          say: 'To prove that f is not big O of g, you must show that no constants work. Claim: n squared is not big O of n. Suppose some $c${c} and $n_0${n zero} did work.',
          do: async (s, o) => {
            await o.lines[0].write();
            await o.lines[1].write();
          },
        },
        {
          say: 'Dividing by n gives n at most c for every n past n zero. But take n equal to n zero plus c rounded up: it is past n zero, and it is bigger than c.',
          do: async (s, o) => {
            await o.lines[2].write();
            await o.lines[3].write();
          },
        },
        {
          say: 'That contradicts the assumption, so no constants work, and n squared is not big O of n.',
          do: (s, o) => o.lines[4].write(),
        },
        {
          say: 'Here is the trap: one value where f is bigger proves nothing. A thousand n beats n squared at n equals ten, yet a thousand n is big O of n squared. A disproof has to defeat every choice of $c${c} and $n_0${n zero}.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'rules',
      title: 'Rules for growth rates',
      scene(s) {
        const p = tl(s, '7n^3 - 2n^2 + 50 \\text{ is } \\Theta(n^3)', 60, 70, { size: 32 });
        const pN = note(s, 'degree $k$: $\\Theta(n^k)$', 600, 70);
        const lg = tl(s, '\\log_2 n = \\frac{\\log_{10} n}{\\log_{10} 2} \\approx 3.32 \\log_{10} n', 60, 160, { size: 32 });
        const lgN = note(s, 'any base: $\\Theta(\\log n)$', 600, 160);
        const sum = tl(s, 'n^2 + 5n \\log n + 9 \\text{ is } \\Theta(n^2)', 60, 250, { size: 32 });
        const sumN = note(s, 'a sum: its fastest term', 600, 250);
        const ladder = tc(s, '1 \\prec \\log n \\prec \\sqrt{n} \\prec n \\prec n \\log n \\prec n^2 \\prec n^3 \\prec 2^n \\prec n!', 480, 370, { size: 32, color: C.blue });
        const lN = s.text('Each is $O$ of the next, but not $\\Omega$ of it.', { x: 480, y: 445, size: 30, color: C.muted, visible: false });
        const ex = tc(s, '2^n + n^{10} \\text{ is } \\Theta(2^n)', 480, 520, { size: 32, color: C.purple });
        return { p, pN, lg, lgN, sum, sumN, ladder, lN, ex };
      },
      steps: [
        {
          say: 'Drop constant factors, and keep only the fastest growing term. A polynomial of degree $k${k} with a positive leading coefficient is Theta of n to the k.',
          do: async (s, o) => {
            await o.p.write();
            await o.pN.fadeIn();
          },
        },
        {
          say: 'Logarithms in different bases differ only by a constant factor: log base two of n is about three point three two times log base ten of n. So the base does not matter, and every log of n is Theta of log n.',
          do: async (s, o) => {
            await o.lg.write();
            await o.lgN.fadeIn();
          },
        },
        {
          say: 'A sum grows like its fastest term. Five n log n grows slower than n squared, so the whole sum is Theta of n squared.',
          do: async (s, o) => {
            await o.sum.write();
            await o.sumN.fadeIn();
          },
        },
        {
          say: 'The common growth rates form a ladder: constant, logarithmic, square root, linear, n log n, quadratic, cubic, exponential, factorial. Each is big O of the next but never the other way round, so any exponential outgrows any polynomial.',
          do: async (s, o) => {
            await o.ladder.write({ duration: 1800 });
            await o.lN.fadeIn();
            await o.ex.write();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-threshold',
      kind: 'workout',
      title: 'Find the starting point',
      say: 'Grab paper. Turn the inequality into a polynomial that is at least zero, then factor it.',
      ...thresholdItem(TH_FIXED),
      generate(rand) {
        const s = rand.int(1, 4);
        return thresholdItem({ a: rand.int(2, 6), r: rand.int(s + 3, 15), s });
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'worst-case',
      title: 'The worst case of a nested loop',
      scene(s) {
        const code = codeAt(s, HD_SRC, 60, 175);
        const best = note(s, 'best case: $a_1 = a_2$, two operations', 540, 110, { width: 380 });
        const worst = note(s, 'worst case: no repeats at all', 540, 200, { width: 380, color: C.yellow });
        const count = tc(s, 'f(n) = (n-1) + (n-2) + \\dots + 1 + 1 = \\frac{n(n-1)}{2} + 1', 480, 375, { size: 32 });
        const bounds = tc(s, '\\frac{n^2}{4} \\le f(n) \\le n^2 \\quad (n \\ge 2)', 480, 460, { size: 32 });
        const res = tc(s, 'f(n) \\text{ is } \\Theta(n^2)', 480, 532, { size: 34, color: C.green });
        return { code, best, worst, count, bounds, res };
      },
      steps: [
        {
          say: 'This algorithm checks a list of user ids for a repeat, counting comparisons and returns. A match returns early, so a repeat in the first two places costs only two operations.',
          do: async (s, o) => {
            await fade(o.code);
            await o.best.fadeIn();
          },
        },
        {
          say: 'Which input of length n makes it work hardest? One with no repeats at all: then no comparison succeeds, and the loops run to the end.',
          do: async (s, o) => {
            o.code.highlightLines([2, 3, 4]);
            await o.worst.fadeIn();
          },
        },
        {
          say: 'Then each pair i before j is compared once: n minus one comparisons, then n minus two, down to one, plus the final return. That is n times n minus one over two, plus one.',
          do: (s, o) => o.count.write({ duration: 1600 }),
        },
        {
          say: 'For n at least two, n minus one is at least half of n, which gives the lower bound n squared over four; and the count is at most n squared. So the worst case time is Theta of n squared.',
          do: async (s, o) => {
            await o.bounds.write();
            await o.res.write();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-growth',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain what it means for $f$ to be $O(g)$, $\\Omega(g)$ and $\\Theta(g)$, why these notations ignore constant factors and small inputs, and how to find the worst-case time complexity of an algorithm.',
      points: [
        '$f$ is $O(g)$ when $f(n) \\le c\\,g(n)$ for every $n \\ge n_0$, for some positive constants $c$ and $n_0$; $\\Omega(g)$ is the same with $\\ge$; $\\Theta(g)$ means both.',
        'Proving a bound means giving $c$ and $n_0$ and checking the inequality; disproving it means showing that no $c$ and $n_0$ work, not just finding one bad value.',
        'Constant factors depend on the machine and the details of the code, and for large inputs the growth rate dominates them; that is also why the base of a logarithm does not matter.',
        'The time complexity $f(n)$ is the largest number of atomic operations over all inputs of size $n$: find the input that makes the algorithm work hardest, count its operations, and give a $\\Theta$ bound.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Pseudocode: assignments, if statements, for and while loops; trace values and count iterations.', 95),
          recapItem(s, '• Time complexity $f(n)$: the most atomic operations on any input of size $n$.', 195),
          recapItem(s, '• $O$, $\\Omega$, $\\Theta$: upper, lower and tight bounds, up to constants and small $n$.', 285),
          recapItem(s, '• Keep the fastest term, ignore the log base, and climb the ladder of rates.', 375),
          recapItem(s, '• A nested loop over all pairs costs $\\Theta(n^2)$ in the worst case.', 465),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Pseudocode spells out an algorithm with assignments, if statements and loops, and tracing it tells you the values and how many times each loop runs.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The time complexity of an algorithm is the largest number of atomic operations it performs on an input of a given size.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Big O, Omega and Theta give upper, lower and tight bounds on growth, ignoring constant factors and small inputs.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Keep the fastest growing term, ignore the base of a logarithm, and use the ladder of growth rates to compare algorithms. A loop over all pairs costs n squared.',
          do: (s, o) => s.all(o.items[3].fadeIn({ shift: [-16, 0] }), o.items[4].fadeIn({ shift: [-16, 0] })),
        },
      ],
    },
  ],
};
