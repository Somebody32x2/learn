/**
 * Lecture 25 · Summations (ldm/PLAN.md). CSE 2400 schedule: Oct 15.
 *
 * Beat design:
 *   sigma-notation   a loop whose pass i costs 2i + 1 steps: expanded form → Σ form; index, limits, term; the index is
 *                    a placeholder; parentheses decide what is summed
 *   evaluate         Σ_{k=−2}^{2} (k³ + 2) term by term in a table; upper − lower + 1 terms; the cubes cancel
 *   peel-last        Σ_{i=1}^{6} i² = Σ_{i=1}^{5} i² + 6²; pull out the last (or first) term; a running total
 *   try-peel         select every expression equal to Σ_{j=0}^{n+1} (3j − 1) (checked by brute force)
 *   split-constant   split a sum of terms, pull out a constant factor, Σ 1 = n (the trap), split the index range
 *   change-index     Σ_{i=3}^{10} (i − 2)² with j = i − 2: new limits, new term, the same expanded form
 *   blanks-index     new limits and terms after a substitution, peel a last term, evaluate a short sum
 *   arith-sum        two staircases make an n × (n + 1) rectangle: Σ i = n(n + 1)/2; any arithmetic sum = n(first + last)/2
 *   geo-sum          exponential backoff 1 + 2 + ⋯ + 512: S and 2S, the middle cancels; a(rⁿ − 1)/(r − 1)
 *   standard-sums    the four standard closed forms, then Σ_{i=1}^{20} (3i² − i) by splitting and plugging in
 *   try-closed       Σ_{i=11}^{40} (2i + 3): range split and the constant counted per term (computed choices)
 *   apply            a nested loop's comparisons, a crawler's pages by depth
 *   wo-sum           evaluate Σ_{i=m}^{n} (p i + q) with closed forms (generate)
 *   explain-sums     why Σ c = cn, and how a change of index moves the limits
 *   recap            the notation, the moves, the closed forms
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import { expect, range, sigma, recapItem, traceTable } from './_sequences-lib.js';

// ---------------------------------------------------------------- data (pure)

const tri = (n) => (n * (n + 1)) / 2;
const sq = (n) => (n * (n + 1) * (2 * n + 1)) / 6;
/** TeX for p·i + q with a signed constant ('4i - 3'). */
const linTex = (p, q, v = 'i') => `${p === 1 ? '' : p}${v} ${q < 0 ? '-' : '+'} ${Math.abs(q)}`;

// sigma-notation: pass i costs 2i + 1
const COST = (i) => 2 * i + 1;
const COSTS = range(1, 5).map(COST);
const COST_SUM = sigma(1, 5, COST);
const NOPAR = sigma(1, 5, (i) => 2 * i) + 1;
expect(COST_SUM === 35 && NOPAR === 31, 'sigma-notation sums');

// evaluate: Σ_{k=-2}^{2} (k^3 + 2)
const EV_LO = -2;
const EV_HI = 2;
const EV_F = (k) => k ** 3 + 2;
const EV_ROWS = range(EV_LO, EV_HI).map((k) => [String(k), String(EV_F(k))]);
const EV_SUM = sigma(EV_LO, EV_HI, EV_F);
const EV_N = EV_HI - EV_LO + 1;
const EV_EXP = range(EV_LO, EV_HI).map((k, i) => (i === 0 ? String(EV_F(k)) : EV_F(k) < 0 ? `- ${-EV_F(k)}` : `+ ${EV_F(k)}`)).join(' ');
expect(EV_SUM === 10 && sigma(EV_LO, EV_HI, (k) => k ** 3) === 0 && EV_N === 5, 'evaluate');

// peel-last: Σ_{i=1}^{6} i^2
const P_ALL = sigma(1, 6, (i) => i * i);
const P_REST = sigma(1, 5, (i) => i * i);
expect(P_ALL === 91 && P_REST === 55 && P_ALL === P_REST + 36, 'peel-last');

// try-peel: Σ_{j=0}^{n+1} (3j - 1)
const pf = (j) => 3 * j - 1;
const PEEL_TARGET = (n) => sigma(0, n + 1, pf);
const PEEL_CHOICES = [
  {
    id: 'last',
    label: '$\\sum_{j=0}^{n} (3j - 1) + (3n + 2)$',
    g: (n) => sigma(0, n, pf) + 3 * n + 2,
    why: 'Equal: the last index is $j = n + 1$, and its term is $3(n + 1) - 1 = 3n + 2$. The remaining sum stops at $n$.',
  },
  {
    id: 'wrong-last',
    label: '$\\sum_{j=0}^{n} (3j - 1) + (3n - 1)$',
    g: (n) => sigma(0, n, pf) + 3 * n - 1,
    why: 'That adds the term for $j = n$, which the remaining sum already contains. The term pulled out is the one for $j = n + 1$.',
  },
  {
    id: 'first',
    label: '$-1 + \\sum_{j=1}^{n+1} (3j - 1)$',
    g: (n) => -1 + sigma(1, n + 1, pf),
    why: 'Equal: this pulls out the **first** term instead. At $j = 0$ the term is $3 \\cdot 0 - 1 = -1$, and the rest starts at $j = 1$.',
  },
  {
    id: 'drop-first',
    label: '$\\sum_{j=1}^{n+1} (3j - 1)$',
    g: (n) => sigma(1, n + 1, pf),
    why: 'Moving the lower limit from $0$ to $1$ drops the term for $j = 0$, which is $-1$, not $0$. The two sums differ by $1$.',
  },
];
const PEEL_ANSWER = PEEL_CHOICES.filter((c) => range(0, 9).every((n) => c.g(n) === PEEL_TARGET(n))).map((c) => c.id);
expect(PEEL_ANSWER.join() === 'last,first', 'try-peel answer');
expect(PEEL_CHOICES.filter((c) => !PEEL_ANSWER.includes(c.id)).every((c) => range(0, 9).some((n) => c.g(n) !== PEEL_TARGET(n))), 'try-peel wrong choices differ');

// split-constant
const SPL = sigma(1, 5, (i) => 4 * i + 1);
const SPL_I = sigma(1, 5, (i) => i);
const SPL_ONE = sigma(1, 5, () => 1);
expect(SPL === 4 * SPL_I + SPL_ONE && SPL === 65, 'split');
const RNG_ALL = sigma(1, 10, (i) => i);
const RNG_LOW = sigma(1, 4, (i) => i);
const RNG_HIGH = sigma(5, 10, (i) => i);
expect(RNG_HIGH === RNG_ALL - RNG_LOW && RNG_HIGH === 45, 'range split');

// change-index: Σ_{i=3}^{10} (i - 2)^2 = Σ_{j=1}^{8} j^2
const CI_LO = 3;
const CI_HI = 10;
const CI_SHIFT = 2;
const CI_A = sigma(CI_LO, CI_HI, (i) => (i - CI_SHIFT) ** 2);
const CI_B = sigma(CI_LO - CI_SHIFT, CI_HI - CI_SHIFT, (j) => j * j);
expect(CI_A === CI_B && CI_A === 204, 'change-index');

// blanks-index
const BI1 = { lo: 5, hi: 20, sh: 5 };
expect(sigma(BI1.lo, BI1.hi, (t) => 3 ** (t - BI1.sh)) === sigma(BI1.lo - BI1.sh, BI1.hi - BI1.sh, (s) => 3 ** s), 'blanks 1');
const BI2 = { lo: 0, hi: 9 };
expect(sigma(BI2.lo, BI2.hi, (i) => (i + 1) ** 2) === sigma(BI2.lo + 1, BI2.hi + 1, (j) => j * j), 'blanks 2');
const BI3_CHIPS = ['(n+1)^3', 'n^3', '(n+2)^3', 'k^3'];
expect(range(0, 8).every((n) => sigma(1, n + 1, (k) => k ** 3) === sigma(1, n, (k) => k ** 3) + (n + 1) ** 3), 'blanks 3');
const BI4_F = (m) => 2 * m - m * m;
const BI4 = sigma(-1, 3, BI4_F);
const BI4_EXP = range(-1, 3).map((m) => BI4_F(m)).map((v, i) => (i === 0 ? String(v) : v < 0 ? `- ${-v}` : `+ ${v}`)).join(' ');
expect(BI4 === -5, 'blanks 4');

// arith-sum
const ST_N = 5;
expect(sigma(1, ST_N, (i) => i) === tri(ST_N) && ST_N * (ST_N + 1) === 2 * tri(ST_N), 'staircase');
const GAUSS_N = 100;
expect(sigma(1, GAUSS_N, (i) => i) === 5050, 'gauss');
const AR = { a: 7, d: 4, last: 43 };
const AR_N = (AR.last - AR.a) / AR.d + 1;
const AR_SUM = sigma(0, AR_N - 1, (k) => AR.a + k * AR.d);
expect(AR_N === 10 && AR_SUM === (AR_N * (AR.a + AR.last)) / 2 && AR_SUM === 250, 'arithmetic example');

// geo-sum: backoff 1, 2, …, 2^9
const BO_N = 10;
const BO_SUM = sigma(0, BO_N - 1, (k) => 2 ** k);
expect(BO_SUM === 2 ** BO_N - 1 && BO_SUM === 1023, 'backoff');
const G3 = sigma(0, 4, (k) => 2 * 3 ** k);
expect(G3 === (2 * (3 ** 5 - 1)) / 2 && G3 === 242, 'geometric r = 3');

// standard-sums: Σ_{i=1}^{20} (3i^2 - i)
const SS_N = 20;
const SS = sigma(1, SS_N, (i) => 3 * i * i - i);
expect(sq(SS_N) === 2870 && tri(SS_N) === 210 && SS === 3 * sq(SS_N) - tri(SS_N) && SS === 8400, 'standard sums example');

// try-closed: Σ_{i=11}^{40} (2i + 3)
const TC = { m: 11, n: 40, p: 2, q: 3 };
const TC_TERMS = TC.n - TC.m + 1;
const TC_IS = tri(TC.n) - tri(TC.m - 1);
const TC_VAL = sigma(TC.m, TC.n, (i) => TC.p * i + TC.q);
expect(TC_VAL === TC.p * TC_IS + TC.q * TC_TERMS && TC_VAL === 1620, 'try-closed value');
const TC_OPTS = [
  { v: TC_VAL, why: `Right: $\\sum_{i=11}^{40} i = ${tri(TC.n)} - ${tri(TC.m - 1)} = ${TC_IS}$, so the sum is $2 \\cdot ${TC_IS} + 3 \\cdot ${TC_TERMS} = ${TC_VAL}$.` },
  { v: TC.p * TC_IS + TC.q, why: `The constant $3$ is added once **per term**, and there are $${TC_TERMS}$ terms: $\\sum_{i=11}^{40} 3 = ${TC.q * TC_TERMS}$, not $3$.` },
  { v: TC.p * TC_IS + TC.q * TC.n, why: `There are $40 - 11 + 1 = ${TC_TERMS}$ terms, not $40$: the constant contributes $3 \\cdot ${TC_TERMS}$.` },
  { v: TC.p * (tri(TC.n) - tri(TC.m)) + TC.q * TC_TERMS, why: `Subtracting $\\sum_{i=1}^{11} i$ removes the term $i = 11$, which belongs to the sum. Subtract only up to $i = 10$.` },
];
expect(new Set(TC_OPTS.map((o) => o.v)).size === TC_OPTS.length, 'try-closed choices distinct');
const TC_CHOICES = [...TC_OPTS].sort((x, y) => x.v - y.v).map((o, i) => ({ id: `c${i}`, label: `$${o.v}$`, v: o.v, why: o.why }));
const TC_ANSWER = TC_CHOICES.find((c) => c.v === TC_VAL).id;

// apply
const NEST_N = 100;
expect(range(1, NEST_N).reduce((acc, i) => acc + range(1, i).length, 0) === tri(NEST_N), 'nested loop count');
const CRAWL = sigma(0, 5, (d) => 3 ** d);
expect(CRAWL === (3 ** 6 - 1) / 2 && CRAWL === 364, 'crawler');

// wo-sum: Σ_{i=m}^{n} (p i + q)
function sumItem({ m, n, p, q }) {
  const terms = n - m + 1;
  const sI = tri(n) - tri(m - 1);
  const val = sigma(m, n, (i) => p * i + q);
  expect(val === p * sI + q * terms, 'wo-sum closed form');
  const qs = q < 0 ? `(${q})` : String(q);
  return {
    prompt: `Evaluate $$\\sum_{i=${m}}^{${n}} (${linTex(p, q)})$$ with closed forms, not by adding the terms one by one.`,
    answer: { type: 'number', value: String(val) },
    hints: [
      `Split it: $\\sum_{i=${m}}^{${n}} (${linTex(p, q)}) = ${p}\\sum_{i=${m}}^{${n}} i + \\sum_{i=${m}}^{${n}} ${qs}$. The second sum has one copy of $${q}$ per term.`,
      `The sum does not start at $1$: $\\sum_{i=${m}}^{${n}} i = \\sum_{i=1}^{${n}} i - \\sum_{i=1}^{${m - 1}} i$, and there are $${n} - ${m} + 1 = ${terms}$ terms.`,
    ],
    solution: [
      `Split the sum and pull out the constant factor: $\\sum_{i=${m}}^{${n}} (${linTex(p, q)}) = ${p}\\sum_{i=${m}}^{${n}} i + \\sum_{i=${m}}^{${n}} ${qs}$.`,
      `Split the range: $\\sum_{i=${m}}^{${n}} i = \\frac{${n} \\cdot ${n + 1}}{2} - \\frac{${m - 1} \\cdot ${m}}{2} = ${tri(n)} - ${tri(m - 1)} = ${sI}$.`,
      `Count the terms: $${n} - ${m} + 1 = ${terms}$, so $\\sum_{i=${m}}^{${n}} ${qs} = ${terms} \\cdot ${qs} = ${q * terms}$.`,
      `Total: $${p} \\cdot ${sI} ${q < 0 ? '-' : '+'} ${Math.abs(q * terms)} = ${val}$.`,
    ],
  };
}
const SUM_FIXED = { m: 6, n: 25, p: 4, q: -3 };
expect(sumItem(SUM_FIXED).answer.value === '1180', 'wo-sum fixed');

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 40, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 38, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });

// ---------------------------------------------------------------- lecture

export default {
  id: 'summations',
  title: 'Summations',
  goals: [
    'Read and write sigma notation: index, lower and upper limit, summation form and expanded form',
    'Evaluate a summation term by term and count its terms',
    'Pull the first or last term out of a sum and adjust the limits',
    'Change the index of a sum and find the new limits and term',
    'Split sums and use the closed forms for arithmetic, geometric and other standard sums',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'sigma-notation',
      title: 'Sigma notation',
      scene(s) {
        const top = note(s, 'pass $i$ of a loop costs $2i + 1$ steps, for $i = 1, \\ldots, 5$', 480, 60);
        const expd = tc(s, `${COSTS.join(' + ')} = ${COST_SUM}`, 480, 130, { size: 42 });
        const expL = note(s, 'expanded form', 480, 180);
        const sig = tc(s, `\\sum_{\\part{lo}{i=1}}^{\\part{hi}{5}} \\part{term}{(2i + 1)} = ${COST_SUM}`, 300, 320, { size: 52 });
        const lHi = note(s, 'upper limit: $5$', 640, 255, { color: C.blue, anchor: [0, 0.5] });
        const lTerm = note(s, 'term: $2i + 1$', 640, 320, { color: C.teal, anchor: [0, 0.5] });
        const lLo = note(s, 'index $i$, lower limit $1$', 640, 385, { color: C.orange, anchor: [0, 0.5] });
        const dummy = tc(s, `\\sum_{j=1}^{5} (2j + 1) = ${COST_SUM}`, 480, 490, { size: 38 });
        const nopar = tc(s, `\\sum_{i=1}^{5} 2i \\; + 1 = ${NOPAR} \\ne ${COST_SUM}`, 480, 490, { size: 38, color: C.yellow });
        return { top, expd, expL, sig, lHi, lTerm, lLo, dummy, nopar };
      },
      steps: [
        {
          say: 'A loop runs five times, and pass $i${i} costs $2i + 1${two i plus one} steps. The total is three plus five plus seven plus nine plus eleven, which is thirty-five.',
          do: async (s, o) => {
            await o.top.fadeIn();
            await o.expd.write();
            await o.expL.fadeIn();
          },
        },
        {
          say: 'Sigma notation packs that into one symbol. The capital sigma means add up, the term says what to add, and the index $i${i} runs from the lower limit, one, to the upper limit, five.',
          do: async (s, o) => {
            await o.sig.write();
            await s.all(o.sig.color('hi', C.blue), o.lHi.fadeIn());
            await s.all(o.sig.color('term', C.teal), o.lTerm.fadeIn());
            await s.all(o.sig.color('lo', C.orange), o.lLo.fadeIn());
          },
        },
        {
          say: 'The index is only a placeholder. Call it $j${j} instead and nothing changes: the same five terms, the same total.',
          do: (s, o) => o.dummy.write(),
        },
        {
          say: 'Parentheses matter. Without them, only $2i${two i} is summed and the one is added once at the end, giving thirty-one.',
          do: async (s, o) => {
            await o.dummy.fadeOut();
            await o.nopar.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'evaluate',
      title: 'Evaluating a sum',
      scene(s) {
        const hero = tc(s, `\\sum_{k=${EV_LO}}^{${EV_HI}} (k^3 + 2)`, 230, 150, { size: 48 });
        const t = traceTable(s, { x: 540, y: 70, cols: ['k', 'k^3 + 2'], colW: [120, 200], rowH: 48, rows: EV_ROWS, size: 34 });
        const total = tc(s, `${EV_EXP} = ${EV_SUM}`, 480, 395, { size: 40, color: C.green });
        const count = tl(s, `${EV_HI} - (${EV_LO}) + 1 = ${EV_N} \\text{ terms}`, 60, 290, { size: 34 });
        const cancel = tc(s, `\\textstyle \\sum_{k=${EV_LO}}^{${EV_HI}} k^3 = 0, \\qquad \\sum_{k=${EV_LO}}^{${EV_HI}} 2 = ${EV_N} \\cdot 2 = ${EV_SUM}`, 480, 495, { size: 36, color: C.teal });
        return { hero, t, total, count, cancel };
      },
      steps: [
        {
          say: 'To evaluate a sum, plug in each index from the lower limit to the upper limit. Here $k${k} runs from minus two up to two.',
          do: async (s, o) => {
            await o.hero.write();
            await o.t.showHeader();
            await s.stagger(EV_ROWS.map((_, i) => () => o.t.showRow(i)), 350);
          },
        },
        {
          say: 'Then add the terms: minus six, plus one, plus two, plus three, plus ten. The sum is ten.',
          do: (s, o) => o.total.write({ duration: 1200 }),
        },
        {
          say: 'How many terms were there? Upper limit minus lower limit, plus one: two minus minus two, plus one, is five.',
          do: (s, o) => o.count.write(),
        },
        {
          say: 'A shortcut hides here. The cubes cancel in pairs, minus eight against eight and minus one against one, so only five copies of two are left.',
          do: async (s, o) => {
            await s.all(o.t.cells[0][1].flash({ color: C.teal }), o.t.cells[4][1].flash({ color: C.teal }));
            await o.cancel.write();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'peel-last',
      title: 'Pulling out a term',
      scene(s) {
        const hero = tc(s, `\\sum_{i=1}^{6} i^2 = \\part{rest}{\\sum_{i=1}^{5} i^2} + \\part{last}{6^2}`, 245, 125, { size: 38 });
        const nums = tc(s, `${P_ALL} = \\col{blue}{${P_REST}} + \\col{orange}{36}`, 245, 245, { size: 38 });
        const gen = tc(s, '\\sum_{i=1}^{n} a_i = \\sum_{i=1}^{n-1} a_i + a_n', 690, 125, { size: 36 });
        const first = tc(s, '\\sum_{i=0}^{n} a_i = a_0 + \\sum_{i=1}^{n} a_i', 690, 310, { size: 36 });
        const run = tc(s, 'S_n = S_{n-1} + a_n', 480, 470, { size: 40, color: C.green });
        return { hero, nums, gen, first, run };
      },
      steps: [
        {
          say: 'The sum of the first six squares is the sum of the first five squares, plus the last one, $6^2${six squared}. Ninety-one is fifty-five plus thirty-six.',
          do: async (s, o) => {
            await o.hero.write();
            await s.all(o.hero.color('rest', C.blue), o.hero.color('last', C.orange));
            await o.nums.write();
          },
        },
        {
          say: 'In general, pull out the term for the upper limit and lower the upper limit by one. The sum to $n${n} is the sum to $n - 1${n minus one}, plus $a_n${a n}.',
          do: (s, o) => o.gen.write(),
        },
        {
          say: 'The first term comes out the same way: take the term for the lower limit, and start the rest one index later.',
          do: (s, o) => o.first.write(),
        },
        {
          say: 'Pulling out the last term is what a loop with a running total does. After pass $n${n}, the total is the old total plus the new value.',
          do: (s, o) => o.run.write(),
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-peel',
      kind: 'try',
      title: 'Which ones are equal?',
      say: 'Check the limits and the term that comes out. More than one answer can be right.',
      prompt: 'Select **every** expression that equals $$\\sum_{j=0}^{n+1} (3j - 1)$$ for every integer $n \\ge 0$.',
      answer: { type: 'multi', value: PEEL_ANSWER },
      choices: PEEL_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'The upper limit is $n + 1$ and the lower limit is $0$. What is the term at each end?',
      solution: [
        'Pulling out the **last** term: the term for $j = n + 1$ is $3(n + 1) - 1 = 3n + 2$, and the remaining sum runs from $0$ to $n$. So $\\sum_{j=0}^{n+1} (3j - 1) = \\sum_{j=0}^{n} (3j - 1) + (3n + 2)$.',
        'Pulling out the **first** term: the term for $j = 0$ is $-1$, and the rest runs from $1$ to $n + 1$. So the sum also equals $-1 + \\sum_{j=1}^{n+1} (3j - 1)$.',
        'Adding $3n - 1$ counts the term for $j = n$ twice, and starting at $j = 1$ without the $-1$ loses a term.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'split-constant',
      title: 'Splitting sums and constants',
      scene(s) {
        const rules = tc(s, '\\sum (a_i + b_i) = \\sum a_i + \\sum b_i \\qquad \\sum c\\,a_i = c \\sum a_i', 480, 85, { size: 34, color: C.purple });
        const ex = tc(s, '\\textstyle \\sum_{i=1}^{5} (4i + 1) = 4\\sum_{i=1}^{5} i + \\part{one}{\\sum_{i=1}^{5} 1}', 480, 180, { size: 38 });
        const exv = tc(s, `= 4 \\cdot ${SPL_I} + ${SPL_ONE} = ${SPL}`, 480, 245, { size: 38 });
        const trap = tc(s, `\\textstyle \\sum_{i=1}^{5} 1 = 1 + 1 + 1 + 1 + 1 = ${SPL_ONE}, \\ \\text{not } 1`, 480, 330, { size: 36, color: C.yellow });
        const range2 = tc(s, `\\sum_{i=5}^{10} i = \\sum_{i=1}^{10} i - \\sum_{i=1}^{4} i = ${RNG_ALL} - ${RNG_LOW} = ${RNG_HIGH}`, 480, 450, { size: 38, color: C.green });
        return { rules, ex, exv, trap, range2 };
      },
      steps: [
        {
          say: 'Two rules come straight from regrouping the expanded form. A sum of two terms splits into two sums, and a constant factor moves out in front.',
          do: (s, o) => o.rules.write({ duration: 1200 }),
        },
        {
          say: 'So the sum of $4i + 1${four i plus one} becomes four times the sum of $i${i}, plus the sum of one. That is four times fifteen, plus five: sixty-five.',
          do: async (s, o) => {
            await o.ex.write();
            await o.exv.write();
          },
        },
        {
          say: 'Here is the trap. The sum of the constant one is not one: the one is added once for every index, so five terms give five. In general, a constant $c${c} summed $n${n} times is $c n${c times n}.',
          do: async (s, o) => {
            await s.ring([o.ex, 'one'], { color: 'yellow' });
            await o.trap.write();
          },
        },
        {
          say: 'The range splits too. A sum that starts at five is the sum from one, minus the part below five: fifty-five minus ten, which is forty-five.',
          do: (s, o) => o.range2.write({ duration: 1200 }),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'change-index',
      title: 'Changing the index',
      scene(s) {
        const orig = tc(s, `\\sum_{i=${CI_LO}}^{${CI_HI}} (i - ${CI_SHIFT})^2`, 220, 140, { size: 46, color: C.blue });
        const sub = tc(s, `j = i - ${CI_SHIFT}`, 480, 140, { size: 38, color: C.orange });
        const arrow = s.arrow(400, 175, 570, 175, { color: C.muted, width: 3, visible: false });
        const res = tc(s, `\\sum_{j=${CI_LO - CI_SHIFT}}^{${CI_HI - CI_SHIFT}} j^2`, 730, 140, { size: 46, color: C.green });
        const lo = tl(s, `\\text{lower: } i = ${CI_LO} \\ \\Rightarrow\\ j = ${CI_LO} - ${CI_SHIFT} = ${CI_LO - CI_SHIFT}`, 120, 280, { size: 34 });
        const hi = tl(s, `\\text{upper: } i = ${CI_HI} \\ \\Rightarrow\\ j = ${CI_HI} - ${CI_SHIFT} = ${CI_HI - CI_SHIFT}`, 120, 340, { size: 34 });
        const term = tl(s, `\\text{term: } (i - ${CI_SHIFT})^2 = j^2`, 120, 400, { size: 34 });
        const check = tc(s, `\\text{both: } 1 + 4 + 9 + \\cdots + 64 = ${CI_A}`, 480, 505, { size: 36, color: C.teal });
        return { orig, sub, arrow, res, lo, hi, term, check };
      },
      steps: [
        {
          say: 'This sum looks awkward because the index is shifted inside the term. Substitute a new index, $j = i - 2${j equals i minus two}.',
          do: async (s, o) => {
            await o.orig.write();
            await s.all(o.sub.fadeIn(), o.arrow.draw());
          },
        },
        {
          say: 'The limits move with the substitution. When $i${i} is three, $j${j} is one; when $i${i} is ten, $j${j} is eight.',
          do: async (s, o) => {
            await o.lo.write();
            await o.hi.write();
          },
        },
        {
          say: 'Then rewrite the term in the new index: $i - 2${i minus two} is just $j${j}, so the term is $j^2${j squared}. The new sum is the sum of the first eight squares.',
          do: async (s, o) => {
            await o.term.write();
            await o.res.write();
          },
        },
        {
          say: 'Check by expanding both. Each one lists one, four, nine, up to sixty-four, so they are the same sum, two hundred and four.',
          do: (s, o) => o.check.write({ duration: 1200 }),
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-index',
      kind: 'blanks',
      title: 'Move the limits',
      say: 'Find the new limits first, then the new term. The last line is a plain evaluation.',
      prompt: 'Fill in the limits and terms so each equation holds for the substitution given, then evaluate the last sum.',
      lines: [
        [
          `\\sum_{t=${BI1.lo}}^{${BI1.hi}} 3^{t-${BI1.sh}} = \\sum_{s=\\ell}^{u} 3^{s} \\ \\text{with } s = t - ${BI1.sh}: \\quad \\ell = `,
          { id: 'lo1', answer: { type: 'number', value: String(BI1.lo - BI1.sh) }, hint: `At $t = ${BI1.lo}$, $s = ${BI1.lo} - ${BI1.sh}$.` },
          ',\\ u = ',
          { id: 'hi1', answer: { type: 'number', value: String(BI1.hi - BI1.sh) }, hint: `At $t = ${BI1.hi}$, $s = ${BI1.hi} - ${BI1.sh}$.` },
        ],
        [
          `\\sum_{i=${BI2.lo}}^{${BI2.hi}} (i + 1)^2 = \\sum_{j=\\ell}^{u} f(j) \\ \\text{with } j = i + 1: \\quad \\ell = `,
          { id: 'lo2', answer: { type: 'number', value: String(BI2.lo + 1) }, hint: `At $i = ${BI2.lo}$, $j = ${BI2.lo} + 1$.` },
          ',\\ u = ',
          { id: 'hi2', answer: { type: 'number', value: String(BI2.hi + 1) }, hint: `At $i = ${BI2.hi}$, $j = ${BI2.hi} + 1$.` },
          ',\\ f(j) = ',
          { id: 'f2', chips: ['j^2', '(j + 1)^2', '(j - 1)^2'], answer: 'j^2', hint: 'Replace $i + 1$ by $j$.' },
        ],
        [
          '\\sum_{k=1}^{n+1} k^3 = \\sum_{k=1}^{n} k^3 + {}',
          { id: 'peel', chips: BI3_CHIPS, answer: BI3_CHIPS[0], hint: 'The term pulled out is the one for the old upper limit, $k = n + 1$.' },
        ],
        ['\\sum_{m=-1}^{3} (2m - m^2) = ', { id: 'val', answer: { type: 'number', value: String(BI4) }, hint: `Five terms: $${BI4_EXP}$.` }],
      ],
      solution: [
        `With $s = t - ${BI1.sh}$: $t = ${BI1.lo}$ gives $s = ${BI1.lo - BI1.sh}$ and $t = ${BI1.hi}$ gives $s = ${BI1.hi - BI1.sh}$, so the sum is $\\sum_{s=${BI1.lo - BI1.sh}}^{${BI1.hi - BI1.sh}} 3^s$.`,
        `With $j = i + 1$: the limits become $${BI2.lo + 1}$ and $${BI2.hi + 1}$, and $(i + 1)^2 = j^2$, so the sum is $\\sum_{j=${BI2.lo + 1}}^{${BI2.hi + 1}} j^2$.`,
        'The last index is $k = n + 1$, so the term pulled out is $(n + 1)^3$.',
        `Plug in $m = -1, 0, 1, 2, 3$: $${BI4_EXP} = ${BI4}$.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'arith-sum',
      title: 'Adding 1 through n',
      scene(s) {
        const cell = 44;
        const x0 = 500;
        const yb = 420;
        const blue = [];
        const red = [];
        for (let i = 1; i <= ST_N; i++) {
          for (let r = 0; r <= ST_N; r++) {
            const sq2 = s.rect(x0 + (i - 1) * cell, yb - (r + 1) * cell, cell, cell, {
              color: r < i ? C.blue : C.red,
              fill: r < i ? FILL.blue : FILL.red,
              width: 2,
              visible: false,
            });
            (r < i ? blue : red).push({ sq: sq2, col: i });
          }
        }
        const wLab = note(s, `$n = ${ST_N}$`, x0 + (ST_N * cell) / 2, yb + 30);
        const hLab = note(s, `$n + 1 = ${ST_N + 1}$`, x0 + ST_N * cell + 16, yb - ((ST_N + 1) * cell) / 2, { anchor: [0, 0.5] });
        const q = tl(s, `S = ${range(1, ST_N).join(' + ')}`, 60, 95, { size: 40 });
        const twice = tl(s, `2S = ${ST_N} \\cdot ${ST_N + 1} = ${ST_N * (ST_N + 1)}`, 60, 165, { size: 40 });
        const one = tl(s, `S = ${tri(ST_N)}`, 60, 230, { size: 40, color: C.green });
        const law = tl(s, '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', 60, 345, { size: 44, color: C.green });
        const big = note(s, `$n = ${GAUSS_N}$: $${tri(GAUSS_N)}$`, 60, 455, { anchor: [0, 0.5], color: C.ink });
        const ar = tc(s, `${AR.a} + ${AR.a + AR.d} + \\cdots + ${AR.last} = ${AR_N} \\cdot \\tfrac{${AR.a} + ${AR.last}}{2} = ${AR_SUM}`, 480, 528, { size: 34, color: C.teal });
        return { blue, red, wLab, hLab, q, twice, one, law, big, ar };
      },
      steps: [
        {
          say: 'Add the numbers from one to five, and draw each number as a column of squares. The columns form a staircase.',
          do: async (s, o) => {
            await o.q.write();
            await s.stagger(range(1, ST_N).map((i) => () => s.all(...o.blue.filter((b) => b.col === i).map((b) => b.sq.fadeIn({ shift: [0, 0] })))), 220);
          },
        },
        {
          say: 'Now take a second copy, turned upside down, and fit it on top. Together they fill a five by six rectangle, thirty squares, so one staircase is fifteen.',
          do: async (s, o) => {
            await s.stagger(range(1, ST_N).map((i) => () => s.all(...o.red.filter((b) => b.col === i).map((b) => b.sq.fadeIn({ shift: [0, -10] })))), 200);
            await s.all(o.wLab.fadeIn(), o.hLab.fadeIn());
            await o.twice.write();
            await o.one.write();
          },
        },
        {
          say: 'The same picture works for any $n${n}: two staircases make an $n${n} by $n + 1${n plus one} rectangle. So the sum from one to $n${n} is $\\frac{n(n+1)}{2}${n times n plus one, over two}; for a hundred, that is five thousand and fifty.',
          do: async (s, o) => {
            await o.law.write();
            await o.big.fadeIn();
          },
        },
        {
          say: 'Any arithmetic sum works the same way: pair the first term with the last. Ten terms from seven to forty-three average twenty-five, so they add up to two hundred and fifty.',
          do: (s, o) => o.ar.write({ duration: 1300 }),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'geo-sum',
      title: 'Geometric sums',
      scene(s) {
        const top = note(s, 'retry waits, doubling: $1, 2, 4, \\ldots, 512$ ms', 480, 55);
        const sDef = tc(s, `S = \\sum_{k=0}^{${BO_N - 1}} 2^k`, 480, 162, { size: 38 });
        const al = tc(
          s,
          `\\begin{aligned} S &= 1 + \\part{a}{2 + 4 + \\cdots + 2^{${BO_N - 1}}} \\\\ 2S &= \\phantom{1 + {}} \\part{b}{2 + 4 + \\cdots + 2^{${BO_N - 1}}} + 2^{${BO_N}} \\end{aligned}`,
          480,
          300,
          { size: 36 },
        );
        const res = tc(s, `2S - S = 2^{${BO_N}} - 1 \\ \\Rightarrow\\ S = ${BO_SUM}`, 480, 405, { size: 38, color: C.green });
        const gen = tc(s, '\\sum_{k=0}^{n-1} a\\,r^k = \\frac{a\\,(r^n - 1)}{r - 1} \\quad (r \\ne 1)', 480, 505, { size: 34, color: C.purple });
        return { top, sDef, al, res, gen };
      },
      steps: [
        {
          say: 'A client that keeps failing waits one millisecond, then two, then four, doubling up to five hundred and twelve. What is the total wait over those ten retries?',
          do: async (s, o) => {
            await o.top.fadeIn();
            await o.sDef.write();
          },
        },
        {
          say: 'Write the sum, and under it the sum doubled. Doubling shifts every term one place along.',
          do: (s, o) => o.al.write({ duration: 1400 }),
        },
        {
          say: 'Subtract: everything in the middle cancels, and only the last term of the doubled sum and the first term of the original survive. So $S = 2^{10} - 1${S equals two to the ten, minus one}, which is one thousand and twenty-three.',
          do: async (s, o) => {
            await s.all(s.strike([o.al, 'a'], { color: 'red' }), s.strike([o.al, 'b'], { color: 'red' }));
            await o.res.write();
          },
        },
        {
          say: 'The same trick works for any ratio $r${r} other than one. A geometric sum of $n${n} terms starting at $a${a} equals $a${a} times $r^n - 1${r to the n, minus one}, over $r - 1${r minus one}.',
          do: (s, o) => o.gen.write({ duration: 1300 }),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'standard-sums',
      title: 'The standard closed forms',
      scene(s) {
        const f1 = tc(s, '\\sum_{i=1}^{n} 1 = n', 285, 108, { size: 34, color: C.blue });
        const f2 = tc(s, '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', 700, 108, { size: 34, color: C.blue });
        const f3 = tc(s, '\\sum_{i=1}^{n} i^2 = \\frac{n(n+1)(2n+1)}{6}', 285, 238, { size: 34, color: C.teal });
        const f4 = tc(s, '\\sum_{i=0}^{n-1} r^i = \\frac{r^n - 1}{r - 1}', 700, 238, { size: 34, color: C.teal });
        const ex = tc(s, `\\sum_{i=1}^{${SS_N}} (3i^2 - i) = 3\\sum_{i=1}^{${SS_N}} i^2 - \\sum_{i=1}^{${SS_N}} i`, 480, 378, { size: 34 });
        const plug = tc(s, `= 3 \\cdot \\frac{${SS_N} \\cdot ${SS_N + 1} \\cdot ${2 * SS_N + 1}}{6} - \\frac{${SS_N} \\cdot ${SS_N + 1}}{2} = 3 \\cdot ${sq(SS_N)} - ${tri(SS_N)} = ${SS}`, 480, 500, { size: 34, color: C.green });
        return { f1, f2, f3, f4, ex, plug };
      },
      steps: [
        {
          say: 'A closed form gives the value of a sum without the sigma. You have two already: a constant summed $n${n} times, and one plus two up to $n${n}.',
          do: async (s, o) => {
            await o.f1.write();
            await o.f2.write();
          },
        },
        {
          say: 'Two more complete the standard list: the sum of the first $n${n} squares, and the geometric sum with ratio $r${r}.',
          do: async (s, o) => {
            await o.f3.write();
            await o.f4.write();
          },
        },
        {
          say: 'To use them, first split the sum into pieces that match. Three $i^2${i squared} minus $i${i} splits into three times the sum of squares, minus the sum of $i${i}.',
          do: (s, o) => o.ex.write({ duration: 1300 }),
        },
        {
          say: 'Then plug in twenty. Three times two thousand eight hundred and seventy, minus two hundred and ten, gives eight thousand four hundred.',
          do: (s, o) => o.plug.write({ duration: 1400 }),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-closed',
      kind: 'try',
      title: 'A sum that starts late',
      say: 'Split the range, split the terms, and count how many times the constant is added.',
      prompt: `Evaluate $$\\sum_{i=${TC.m}}^{${TC.n}} (${linTex(TC.p, TC.q)}).$$`,
      answer: { type: 'choice', value: TC_ANSWER },
      choices: TC_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: `Use $\\sum_{i=${TC.m}}^{${TC.n}} i = \\sum_{i=1}^{${TC.n}} i - \\sum_{i=1}^{${TC.m - 1}} i$, and count the terms.`,
      solution: [
        `Split: $\\sum_{i=${TC.m}}^{${TC.n}} (${linTex(TC.p, TC.q)}) = ${TC.p}\\sum_{i=${TC.m}}^{${TC.n}} i + \\sum_{i=${TC.m}}^{${TC.n}} ${TC.q}$.`,
        `Range: $\\sum_{i=${TC.m}}^{${TC.n}} i = \\frac{${TC.n} \\cdot ${TC.n + 1}}{2} - \\frac{${TC.m - 1} \\cdot ${TC.m}}{2} = ${tri(TC.n)} - ${tri(TC.m - 1)} = ${TC_IS}$.`,
        `Terms: $${TC.n} - ${TC.m} + 1 = ${TC_TERMS}$, so the constant contributes $${TC.q} \\cdot ${TC_TERMS} = ${TC.q * TC_TERMS}$. Total: $${TC.p} \\cdot ${TC_IS} + ${TC.q * TC_TERMS} = ${TC_VAL}$.`,
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'apply',
      title: 'Sums that count work',
      scene(s) {
        const code = s.code('for i := 1 to n\n    for j := 1 to i\n        compare(i, j)', { lang: 'plain', x: 60, y: 140, size: 30, anchor: [0, 0.5], visible: false });
        const pass = note(s, 'pass $i$ of the outer loop: $i$ comparisons', 60, 265, { anchor: [0, 0.5], align: 'left', width: 400 });
        const tot = tc(s, '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}', 720, 140, { size: 40, color: C.green });
        const hund = note(s, `$n = ${NEST_N}$: $${tri(NEST_N)}$`, 720, 265, { color: C.ink });
        const crawl = note(s, 'a crawler: each page links to $3$ new pages, down to depth $5$', 480, 375, { color: C.ink });
        const pages = tc(s, `\\sum_{d=0}^{5} 3^d = \\frac{3^6 - 1}{3 - 1} = ${CRAWL}`, 480, 470, { size: 40, color: C.teal });
        return { code, pass, tot, hund, crawl, pages };
      },
      steps: [
        {
          say: 'Sums count work in programs. In this nested loop, pass $i${i} of the outer loop runs the inner loop $i${i} times.',
          do: async (s, o) => {
            await o.code.fadeIn({ shift: [0, 0] });
            await o.pass.fadeIn();
          },
        },
        {
          say: 'So the number of comparisons is the sum of $i${i} from one to $n${n}, which is $\\frac{n(n+1)}{2}${n times n plus one, over two}. With a hundred items, that is five thousand and fifty.',
          do: async (s, o) => {
            await o.tot.write();
            await o.hund.fadeIn();
          },
        },
        {
          say: 'A web crawler starts at one page, and every page links to three new ones. Fetching down to depth five takes a geometric sum: three hundred and sixty-four pages.',
          do: async (s, o) => {
            await o.crawl.fadeIn();
            await o.pages.write();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-sum',
      kind: 'workout',
      title: 'Evaluate with closed forms',
      say: 'Grab paper. Split the sum before you plug anything in.',
      ...sumItem(SUM_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 100; tries++) {
          const m = rand.int(3, 15);
          const d = { m, n: m + rand.int(10, 40), p: rand.int(2, 7), q: rand.pick([-1, 1]) * rand.int(1, 9) };
          if (d.n <= 60) return sumItem(d);
        }
        return sumItem(SUM_FIXED);
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-sums',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the two easiest things to get wrong into your own words.',
      prompt: 'Explain why $\\sum_{i=1}^{n} 5$ equals $5n$ and not $5$. Then explain how to rewrite $\\sum_{i=4}^{n} (i - 3)^2$ with the index $j = i - 3$: what happens to the limits and to the term, and how you could check the result.',
      points: [
        'The term is computed once for every index from the lower limit to the upper limit; a constant term is still added once per index.',
        'There are $n$ indices from $1$ to $n$, so the sum is $5 + 5 + \\cdots + 5 = 5n$.',
        'A substitution moves the limits: $i = 4$ gives $j = 1$ and $i = n$ gives $j = n - 3$.',
        'The term is rewritten in the new index: $(i - 3)^2 = j^2$, so the sum is $\\sum_{j=1}^{n-3} j^2$.',
        'Expanding both sums for a small $n$ gives the same list of terms, which checks the substitution.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $\\sum_{i=m}^{n} a_i$ adds the terms for $i = m, \\ldots, n$: that is $n - m + 1$ terms.', 110),
          recapItem(s, '• Pull out the last term: $\\sum_{i=m}^{n} a_i = \\sum_{i=m}^{n-1} a_i + a_n$. A substitution moves both limits and the term.', 220),
          recapItem(s, '• Split sums, pull out constant factors, and remember $\\sum_{i=1}^{n} c = cn$.', 335),
          recapItem(s, '• Closed forms: $n(n+1)/2$, $n(n+1)(2n+1)/6$, and $a(r^n - 1)/(r - 1)$ for $n$ geometric terms.', 445),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Sigma notation adds a term for every index from the lower limit to the upper limit, and there are upper minus lower, plus one, of them.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'You can pull out the last or first term, and a change of index moves both limits and rewrites the term.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Sums split over plus signs, constant factors move out, and a constant summed $n${n} times is $n${n} times the constant.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'And the closed forms turn whole sums into short formulas. Next time, induction proves formulas like these.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
