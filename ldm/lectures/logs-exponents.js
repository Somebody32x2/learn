/**
 * Lecture 22 · Logarithms and exponents (ldm/PLAN.md). CSE 2400 schedule: Oct 8.
 *
 * Beat design:
 *   doubling            a hash table doubles its slots: bars 2⁰ … 2⁶; exp_b(x) = bˣ, base and exponent, b > 0, b ≠ 1, range ℝ⁺
 *   exponent-rules      product, quotient, power of a power, product base, zero and negative exponents, each checked on numbers
 *   exponent-trap       the trap: sums don't combine, towers aren't powers of powers, powers don't split over sums
 *   blanks-exponents    simplify six exponent expressions (typed)
 *   log-inverse         log_b y = x ⇔ bˣ = y; the graphs of 2ˣ and log₂ x mirror across y = x; inverse identities
 *   log-rules           each log rule read off an exponent rule: product, quotient, power, log 1 and log b
 *   change-of-base      derive log_b x = log_c x / log_c b; log₈ 4096; logs of any two bases differ by a constant factor
 *   try-logs            simplify log₃ 162 − log₃ 2 (subtracting inside, dividing logs as distractors)
 *   estimate-logs       a table of powers of 2 pins log₂ 1000 between 9 and 10; bit length ⌊log₂ n⌋ + 1; 2²⁰ ≈ a million
 *   halving             binary search on 1000 records: keep the bigger half each round, ⌈log₂ n⌉ rounds to reach 1
 *   growth              a table of log n, n, n log n, n², 2ⁿ at n = 16 … 2²⁰: the logarithm crawls, the exponential explodes
 *   wo-halving          how many halving rounds a binary search needs on n records (generate)
 *   explain-logs        logs as inverses, why halving costs about log₂ n rounds, why the base doesn't matter
 *   recap               the four ideas, and what comes next
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`logs-exponents data check failed: ${msg}`);
}
/** Exact integer log: k with b^k = x, or null. */
function ilog(b, x) {
  let k = 0;
  let v = 1;
  while (v < x) {
    v *= b;
    k++;
  }
  return v === x ? k : null;
}
/** Halving with the bigger half kept: [n, ⌈n/2⌉, …, 1]. */
function halvings(n) {
  const seq = [n];
  while (seq.at(-1) > 1) seq.push(Math.ceil(seq.at(-1) / 2));
  return seq;
}
/** Smallest k with 2^k ≥ n, i.e. ⌈log₂ n⌉. */
const ceilLog2 = (n) => {
  let k = 0;
  while (2 ** k < n) k++;
  return k;
};
const floorLog2 = (n) => n.toString(2).length - 1;
const thousands = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '{,}');

// doubling
const DOUBLE_K = [0, 1, 2, 3, 4, 5, 6];
const DOUBLE_V = DOUBLE_K.map((k) => 2 ** k);
const FIVE_TWOS = 2 ** 5;

// exponent-rules: [rule, check]; every check computed
const ER = (() => {
  const r = [];
  r.push({ rule: 'b^x \\cdot b^y = b^{x+y}', check: `2^3 \\cdot 2^4 = ${2 ** 3} \\cdot ${2 ** 4} = ${2 ** 3 * 2 ** 4} = 2^{${3 + 4}}` });
  expect(2 ** 3 * 2 ** 4 === 2 ** 7, 'product');
  r.push({ rule: '\\dfrac{b^x}{b^y} = b^{x-y}', check: `\\dfrac{3^5}{3^2} = \\dfrac{${3 ** 5}}{${3 ** 2}} = ${3 ** 5 / 3 ** 2} = 3^{${5 - 2}}` });
  r.push({ rule: '(b^x)^y = b^{xy}', check: `(2^3)^2 = ${2 ** 3}^2 = ${(2 ** 3) ** 2} = 2^{${3 * 2}}` });
  r.push({ rule: '(bc)^x = b^x c^x', check: `(2 \\cdot 5)^3 = ${10 ** 3} = ${2 ** 3} \\cdot ${5 ** 3}` });
  expect(10 ** 3 === 2 ** 3 * 5 ** 3, 'product base');
  r.push({ rule: 'b^0 = 1, \\quad b^{-x} = \\dfrac{1}{b^x}', check: `7^0 = ${7 ** 0}, \\quad 2^{-3} = \\dfrac{1}{${2 ** 3}}` });
  return r;
})();

// exponent-trap
const TRAPS = [
  { left: `2^3 + 2^4 = ${2 ** 3 + 2 ** 4}`, right: `2^{3+4} = ${2 ** 7}`, a: 2 ** 3 + 2 ** 4, b: 2 ** 7 },
  { left: `(2^3)^2 = ${(2 ** 3) ** 2}`, right: `2^{3^2} = ${2 ** (3 ** 2)}`, a: (2 ** 3) ** 2, b: 2 ** (3 ** 2) },
  { left: `(2 + 3)^2 = ${(2 + 3) ** 2}`, right: `2^2 + 3^2 = ${2 ** 2 + 3 ** 2}`, a: (2 + 3) ** 2, b: 2 ** 2 + 3 ** 2 },
].map((t) => ({ ...t, rel: t.a === t.b ? '=' : '\\neq' }));
expect(TRAPS.every((t) => t.a !== t.b), 'traps differ');

// blanks-exponents: [id, lhs, rhs with n or a value, key]
const EXP_ITEMS = [
  { id: 'a', tex: '2^{5} \\cdot 2^{7} = 2^n', v: 5 + 7, how: 'multiplying adds exponents' },
  { id: 'b', tex: '(3^{4})^{2} = 3^n', v: 4 * 2, how: 'a power of a power multiplies exponents' },
  { id: 'c', tex: '\\dfrac{5^{9}}{5^{11}} = 5^n', v: 9 - 11, how: 'dividing subtracts exponents' },
  { id: 'd', tex: '4^{3} = 2^n', v: ilog(2, 4 ** 3), how: `$4 = 2^2$, so $4^3 = (2^2)^3 = 2^{${2 * 3}}$` },
  { id: 'e', tex: '8^{2/3} = n', v: Math.round(Math.cbrt(8)) ** 2, how: `$8 = 2^3$, so $8^{2/3} = 2^{3 \\cdot 2/3} = 2^2$` },
  { id: 'f', tex: '2^{10} \\cdot 2^{-7} = n', v: 2 ** (10 - 7), how: `$2^{10 - 7} = 2^3$` },
];
expect(EXP_ITEMS[4].v === 4 && Math.abs(8 ** (2 / 3) - 4) < 1e-9, '8^(2/3)');

// log-rules
const LR = [
  { rule: '\\log_b(xy) = \\log_b x + \\log_b y', check: `\\log_2(8 \\cdot 32) = \\log_2 ${8 * 32} = ${ilog(2, 8 * 32)} = ${ilog(2, 8)} + ${ilog(2, 32)}` },
  { rule: '\\log_b \\tfrac{x}{y} = \\log_b x - \\log_b y', check: `\\log_3 (243 / 9) = \\log_3 ${243 / 9} = ${ilog(3, 27)} = ${ilog(3, 243)} - ${ilog(3, 9)}` },
  { rule: '\\log_b(x^p) = p \\log_b x', check: `\\log_2(16^3) = \\log_2 ${16 ** 3} = ${ilog(2, 16 ** 3)} = 3 \\cdot ${ilog(2, 16)}` },
  { rule: '\\log_b 1 = 0, \\quad \\log_b b = 1', check: `\\log_5 1 = ${ilog(5, 1)}, \\quad \\log_5 5 = ${ilog(5, 5)}` },
];
expect(ilog(2, 256) === ilog(2, 8) + ilog(2, 32) && ilog(3, 27) === 5 - 2 && ilog(2, 4096) === 3 * 4, 'log rules');

// change-of-base
const CB = { x: 4096, b: 8, c: 2 };
CB.top = ilog(CB.c, CB.x);
CB.bot = ilog(CB.c, CB.b);
CB.ans = CB.top / CB.bot;
expect(CB.b ** CB.ans === CB.x, 'change of base');
const LOG2_1000 = (Math.log(1000) / Math.log(2)).toFixed(2);

// try-logs
const TL = { b: 3, x: 162, y: 2 };
TL.q = TL.x / TL.y;
TL.ans = ilog(TL.b, TL.q);
expect(TL.ans === 4, 'try-logs');
const TL_CHOICES = [
  { id: 'a', label: `$${TL.ans}$` },
  { id: 'b', label: `$\\log_3 ${TL.x - TL.y}$` },
  { id: 'c', label: `$${TL.q}$` },
  { id: 'd', label: `$\\log_3 ${TL.x} \\,/\\, \\log_3 ${TL.y}$` },
];

// estimate-logs
const EST_N = 1000;
const EST_K = [6, 7, 8, 9, 10, 11];
const EST_LO = floorLog2(EST_N);
const EST_BITS = EST_N.toString(2).length;
expect(2 ** EST_LO <= EST_N && EST_N < 2 ** (EST_LO + 1), 'estimate bracket');
const MILLION_POW = 2 ** 20;

// halving
const HALF_N = 1000;
const HALF_SEQ = halvings(HALF_N);
const HALF_ROUNDS = HALF_SEQ.length - 1;
expect(HALF_ROUNDS === ceilLog2(HALF_N), 'halving rounds');
const MILLION_ROUNDS = ceilLog2(1e6);

// growth
const GROW_K = [4, 6, 10, 20]; // n = 2^k
/** TeX for an integer: exact with thousands separators below 10^7, else ≈ 10^d. */
const big = (v) => (v < 10n ** 7n ? thousands(v) : `\\approx 10^{${String(v).length - 1}}`);
const pow2Tex = (n) => (n <= 64 ? big(2n ** BigInt(n)) : `\\approx 10^{${Math.floor(n * Math.log10(2))}}`);
const GROW_ROWS = [
  { label: '\\log_2 n', cells: GROW_K.map((k) => String(k)), color: C.green },
  { label: 'n', cells: GROW_K.map((k) => big(2n ** BigInt(k))), color: C.ink },
  { label: 'n \\log_2 n', cells: GROW_K.map((k) => big(2n ** BigInt(k) * BigInt(k))), color: C.ink },
  { label: 'n^2', cells: GROW_K.map((k) => big(2n ** BigInt(2 * k))), color: C.ink },
  { label: '2^n', cells: GROW_K.map((k) => pow2Tex(2 ** k)), color: C.red },
];
const GROW_HEAD = GROW_K.map((k) => (k <= 10 ? String(2 ** k) : `2^{${k}}`));

// wo-halving
function halvingItem(n) {
  const seq = halvings(n);
  const k = seq.length - 1;
  expect(k === ceilLog2(n) && 2 ** (k - 1) < n && n <= 2 ** k, `halving ${n}`);
  return {
    prompt: `A sorted array holds $${thousands(n)}$ records. Each round of a binary search compares with the middle record and keeps one half; in the worst case it keeps the bigger half, so $m$ records become $\\lceil m/2 \\rceil$. How many rounds until a single record is left?`,
    answer: { type: 'number', value: String(k) },
    hints: [
      'After $k$ rounds at most $\\lceil n / 2^k \\rceil$ records remain, so you need the smallest $k$ with $2^k \\ge n$: that is $\\lceil \\log_2 n \\rceil$.',
      `Find the two powers of $2$ around $${thousands(n)}$.`,
    ],
    solution: [
      `$2^{${k - 1}} = ${thousands(2 ** (k - 1))} < ${thousands(n)} \\le ${thousands(2 ** k)} = 2^{${k}}$, so $\\lceil \\log_2 ${thousands(n)} \\rceil = ${k}$.`,
      `Round by round: $${seq.map(thousands).join(' \\to ')}$, which is $${k}$ rounds.`,
      'Doubling the array would add just one more round.',
    ],
  };
}
const HALF_FIXED = 3000;

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

/** Rule on the left, numeric check on the right, one row per rule. */
function ruleRows(s, rows, y0, dy, below = false) {
  return rows.map((r, i) => ({
    rule: tl(s, r.rule, 60, y0 + dy * i, { size: 34 }),
    check: below
      ? tl(s, r.check, 110, y0 + dy * i + 48, { size: 32, color: C.green })
      : tl(s, r.check, 500, y0 + dy * i, { size: 30, color: C.green }),
  }));
}
const showRow = async (s, r) => {
  await r.rule.write();
  await r.check.fadeIn({ shift: [-12, 0] });
};

// ---------------------------------------------------------------- lecture

export default {
  id: 'logs-exponents',
  title: 'Logarithms and exponents',
  goals: [
    'Simplify expressions with the rules of exponents, and avoid the rewrites that look right but are false',
    'Read $\\log_b x$ as the inverse of $b^x$ and simplify with the rules of logarithms and change of base',
    'Estimate a logarithm from a table of powers, and count halving rounds with $\\lceil \\log_2 n \\rceil$',
    'Compare how fast $\\log n$, $n$, $n \\log n$, $n^2$ and $2^n$ grow',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'doubling',
      title: 'Repeated multiplication',
      scene(s) {
        const base = 470;
        const bars = DOUBLE_K.map((k, i) => {
          const x = 110 + 62 * i;
          const h = 5 * DOUBLE_V[i];
          return {
            bar: s.rect(x - 18, base - h, 36, h, { radius: 4, color: C.blue, width: 3, fill: FILL.blue, visible: false }),
            val: tc(s, String(DOUBLE_V[i]), x, base - h - 24, { size: 30 }),
            exp: tc(s, `2^{${k}}`, x, base + 34, { size: 30, color: C.muted }),
          };
        });
        const cap = note(s, 'slots after $k$ doublings', 90, 70);
        const def = tl(s, '\\exp_b(x) = b^x', 580, 120, { size: 40, color: C.purple });
        const parts = note(s, '$b$: the base, $x$: the exponent', 580, 190, { width: 330 });
        const five = tl(s, `2^5 = 2 \\cdot 2 \\cdot 2 \\cdot 2 \\cdot 2 = ${FIVE_TWOS}`, 580, 265, { size: 30 });
        const cond = tl(s, 'b > 0, \\quad b \\neq 1', 580, 355, { size: 36 });
        const sig = tl(s, '\\exp_b : \\mathbb{R} \\to \\mathbb{R}^+', 580, 430, { size: 36 });
        const pos = note(s, 'every output is positive', 580, 500, { width: 330, color: C.green });
        return { bars, cap, def, parts, five, cond, sig, pos };
      },
      steps: [
        {
          say: 'A hash table that fills up doubles its number of slots. Start with one slot, and after six doublings there are sixty four.',
          do: async (s, o) => {
            await o.cap.fadeIn();
            await s.stagger(o.bars.map((b) => () => s.all(b.bar.fadeIn({ shift: [0, 12] }), b.val.fadeIn({ shift: [0, 0] }), b.exp.fadeIn({ shift: [0, 0] }))), 350);
          },
        },
        {
          say: 'Repeated multiplication is an exponential. The function $\\exp_b${exp b} sends $x${x} to $b^x${b to the x}: $b${b} is the base, $x${x} is the exponent, and two to the fifth is five twos multiplied together.',
          do: async (s, o) => {
            await o.def.write();
            await o.parts.fadeIn();
            await o.five.write();
          },
        },
        {
          say: 'The base must be positive and not one: a base of one goes nowhere, and a negative base has no square root. With that, $b^x${b to the x} makes sense for every real $x${x}, and it is always positive.',
          do: async (s, o) => {
            await o.cond.write();
            await o.sig.write();
            await o.pos.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'exponent-rules',
      title: 'The rules of exponents',
      scene(s) {
        const rows = ruleRows(s, ER, 100, 95);
        return { rows };
      },
      steps: [
        {
          say: 'Multiplying powers of the same base adds the exponents: three twos times four twos is seven twos. Dividing subtracts them.',
          do: async (s, o) => {
            await showRow(s, o.rows[0]);
            await showRow(s, o.rows[1]);
          },
        },
        {
          say: 'A power of a power multiplies the exponents: two cubed, squared, is two cubed times two cubed, six twos in all.',
          do: (s, o) => showRow(s, o.rows[2]),
        },
        {
          say: 'A power of a product splits into a product of powers. Ten cubed is two cubed times five cubed.',
          do: (s, o) => showRow(s, o.rows[3]),
        },
        {
          say: 'And the definitions that keep these rules true: $b^0 = 1${b to the zero is one}, and a negative exponent means one over the positive power.',
          do: (s, o) => showRow(s, o.rows[4]),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'exponent-trap',
      title: 'The trap: rules that are not rules',
      scene(s) {
        const rows = TRAPS.map((t, i) => {
          const y = 110 + 100 * i;
          return {
            left: s.tex(t.left, { x: 420, y, size: 36, anchor: [1, 0.5], visible: false }),
            rel: tc(s, t.rel, 460, y, { size: 40, color: C.red }),
            right: tl(s, t.right, 500, y, { size: 36 }),
          };
        });
        const safe = tc(s, '2^n + 2^n = 2 \\cdot 2^n = 2^{n+1}', 480, 430, { size: 38, color: C.green });
        const tip = s.text('Exponents combine across products, never across sums.', { x: 480, y: 510, size: 30, color: C.muted, visible: false });
        return { rows, safe, tip };
      },
      steps: [
        {
          say: 'Here is the trap. Adding powers does not add exponents: two cubed plus two to the fourth is twenty four, not one hundred twenty eight.',
          do: async (s, o) => {
            await s.all(o.rows[0].left.write(), o.rows[0].right.write());
            await o.rows[0].rel.fadeIn({ shift: [0, 0] });
            await s.ring(o.rows[0].rel, { color: 'yellow' });
          },
        },
        {
          say: 'A tower is not a power of a power. Two cubed, squared, is sixty four, but two to the three squared means two to the ninth.',
          do: async (s, o) => {
            await s.all(o.rows[1].left.write(), o.rows[1].right.write());
            await o.rows[1].rel.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'And a power does not split over a sum: five squared is twenty five, while four plus nine is thirteen.',
          do: async (s, o) => {
            await s.all(o.rows[2].left.write(), o.rows[2].right.write());
            await o.rows[2].rel.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'One sum that does simplify: two copies of $2^n${two to the n} make $2^{n+1}${two to the n plus one}, because the sum is really a product by two.',
          do: async (s, o) => {
            await o.safe.write();
            await o.tip.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-exponents',
      kind: 'blanks',
      title: 'Simplify the powers',
      say: 'Rewrite each one with a single exponent first, then read off the number.',
      prompt: 'Type the value of $n$ in each line.',
      lines: EXP_ITEMS.map((it) => [`${it.tex}, \\quad n = `, { id: it.id, answer: { type: 'number', value: String(it.v) }, hint: it.how }]),
      solution: EXP_ITEMS.map((it) => `$${it.tex}$ with $n = ${it.v}$: ${it.how}.`),
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'log-inverse',
      title: 'The logarithm undoes the exponential',
      scene(s) {
        const p = s.plane({ x: 280, y: 305, width: 430, range: [-2, 7, -2, 7], labelStep: 2, visible: false });
        const ex = p.graph((x) => 2 ** x, { domain: [-2, 2.8], color: C.blue, label: '2^x', labelAt: 2.4, visible: false });
        const lg = p.graph((x) => Math.log2(x), { domain: [0.02, 7], color: C.red, label: '\\log_2 x', labelAt: 6.8, visible: false });
        const diag = p.line({ through: [0, 0], dir: [1, 1] }, { color: C.muted, width: 2, dash: true, visible: false });
        const pa = p.point([2, 4], { color: C.blue, label: '(2, 4)', visible: false });
        const pb = p.point([4, 2], { color: C.red, visible: false });
        const pbL = p.label([4, 2], '(4, 2)', { color: C.red, anchor: 'below', visible: false });
        const def = tl(s, '\\log_b y = x \\iff b^x = y', 520, 110, { size: 34, color: C.purple });
        const ex64 = note(s, '$\\log_2 64 = 6$: six doublings take 1 to 64', 560, 180, { width: 360, color: C.ink });
        const sig = tl(s, '\\log_b : \\mathbb{R}^+ \\to \\mathbb{R}', 560, 275, { size: 34 });
        const id1 = tl(s, 'b^{\\log_b y} = y \\quad (y > 0)', 560, 350, { size: 34, color: C.green });
        const id2 = tl(s, '\\log_b(b^x) = x', 560, 420, { size: 34, color: C.green });
        const undef = note(s, '$\\log_b 0$ and the log of a negative are undefined', 560, 500, { width: 360 });
        return { p, ex, lg, diag, pa, pb, pbL, def, ex64, sig, id1, id2, undef };
      },
      steps: [
        {
          say: 'The exponential answers: start at one and double $x${x} times, where do you land? Its graph climbs faster and faster.',
          do: async (s, o) => {
            await o.p.fadeIn({ shift: [0, 0] });
            await o.ex.draw();
          },
        },
        {
          say: 'The logarithm asks the reverse: how many doublings reach sixty four? Six. In general, $\\log_b y = x${log base b of y equals x} exactly when $b^x = y${b to the x equals y}.',
          do: async (s, o) => {
            await o.def.write();
            await o.ex64.fadeIn();
          },
        },
        {
          say: 'Inverse functions swap inputs and outputs, so the graph of $\\log_2 x${log base two of x} is the mirror image of $2^x${two to the x} across the line $y = x${y equals x}. The point two, four becomes four, two.',
          do: async (s, o) => {
            await o.diag.draw();
            await o.pa.draw();
            await s.all(o.lg.draw(), o.pb.draw(), o.pbL.fadeIn());
          },
        },
        {
          say: 'Undoing one with the other gives back what you started with. The exponential only outputs positive numbers, so the logarithm only accepts positive inputs.',
          do: async (s, o) => {
            await o.sig.write();
            await s.all(o.id1.write(), o.id2.write());
            await o.undef.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'log-rules',
      title: 'The rules of logarithms',
      scene(s) {
        const rows = ruleRows(s, LR, 80, 112, true);
        const why = s.text('A logarithm is an exponent, so each rule is an exponent rule read backwards.', { x: 480, y: 535, size: 30, color: C.muted, width: 860, visible: false });
        return { rows, why };
      },
      steps: [
        {
          say: 'Multiplying adds exponents, so the log of a product is the sum of the logs. Eight is two cubed, thirty two is two to the fifth, and their product is two to the eighth.',
          do: (s, o) => showRow(s, o.rows[0]),
        },
        {
          say: 'Dividing subtracts exponents, so the log of a quotient is the difference of the logs.',
          do: (s, o) => showRow(s, o.rows[1]),
        },
        {
          say: 'A power of a power multiplies exponents, so an exponent inside the log comes out in front as a factor.',
          do: (s, o) => showRow(s, o.rows[2]),
        },
        {
          say: 'And since $b^0 = 1${b to the zero is one} and $b^1 = b${b to the one is b}, the log of one is zero and the log of the base is one.',
          do: async (s, o) => {
            await showRow(s, o.rows[3]);
            await o.why.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'change-of-base',
      title: 'Changing the base',
      scene(s) {
        const lines = [
          'y = \\log_b x',
          'b^y = x',
          'y \\log_c b = \\log_c x',
          '\\log_b x = \\dfrac{\\log_c x}{\\log_c b}',
        ].map((t, i) => tl(s, t, 70, 100 + 85 * i, { size: 36, color: i === 3 ? C.green : C.ink }));
        const why = ['name it', 'definition of log', 'take $\\log_c$, power rule', 'divide'].map((t, i) => note(s, t, 400, 100 + 85 * i, { width: 200 }));
        const ex = tl(s, `\\log_${CB.b} ${CB.x} = \\dfrac{\\log_${CB.c} ${CB.x}}{\\log_${CB.c} ${CB.b}} = \\dfrac{${CB.top}}{${CB.bot}} = ${CB.ans}`, 70, 460, { size: 34, color: C.blue });
        const chk = note(s, `check: $${CB.b}^${CB.ans} = ${CB.x}$`, 660, 460, { width: 250, color: C.green });
        const calc = tl(s, `\\log_2 1000 = \\dfrac{\\ln 1000}{\\ln 2} \\approx ${LOG2_1000}`, 70, 120, { size: 34 });
        const calcN = note(s, 'how a calculator does it', 560, 120, { width: 340 });
        const scale = tl(s, '\\log_4 n = \\tfrac{1}{2} \\log_2 n', 70, 220, { size: 34, color: C.orange });
        const scaleN = note(s, 'any two bases differ by a constant factor', 560, 220, { width: 340 });
        return { lines, why, ex, chk, calc, calcN, scale, scaleN };
      },
      steps: [
        {
          say: 'Suppose you can only compute logs in base $c${c}. To find $\\log_b x${log base b of x}, call it $y${y}: then $b^y = x${b to the y equals x}.',
          do: async (s, o) => {
            await s.all(o.lines[0].write(), o.why[0].fadeIn());
            await s.all(o.lines[1].write(), o.why[1].fadeIn());
          },
        },
        {
          say: 'Take the base $c${c} log of both sides; the power rule brings $y${y} down in front. Divide, and you have the change of base formula.',
          do: async (s, o) => {
            await s.all(o.lines[2].write(), o.why[2].fadeIn());
            await s.all(o.lines[3].write(), o.why[3].fadeIn());
          },
        },
        {
          say: 'For example, the log base eight of four thousand ninety six is twelve over three, which is four. Check: eight to the fourth is four thousand ninety six.',
          do: async (s, o) => {
            await o.ex.write();
            await o.chk.fadeIn();
          },
        },
        {
          say: 'A calculator does exactly this with natural logs. And the formula says the logs of two bases differ only by a constant factor, which is why running times write $\\log n${log n} without a base.',
          do: async (s, o) => {
            await s.all(o.lines[0].fadeOut(), o.lines[1].fadeOut(), o.lines[2].fadeOut(), ...o.why.map((w) => w.fadeOut()));
            await s.all(o.calc.write(), o.calcN.fadeIn());
            await s.all(o.scale.write(), o.scaleN.fadeIn());
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'try-logs',
      kind: 'try',
      title: 'Combine the logs',
      say: 'Use one rule to make this a single logarithm, then evaluate it.',
      prompt: `Simplify $\\log_${TL.b} ${TL.x} - \\log_${TL.b} ${TL.y}$.`,
      answer: { type: 'choice', value: 'a' },
      choices: TL_CHOICES.map((c) => ({
        ...c,
        why: {
          a: `Yes: the difference of logs is the log of the quotient, $\\log_3 \\tfrac{${TL.x}}{${TL.y}} = \\log_3 ${TL.q} = ${TL.ans}$, since $3^${TL.ans} = ${TL.q}$.`,
          b: 'The minus sign does not move inside the log. The difference of two logs is the log of a **quotient**, not of a difference.',
          c: `$${TL.q}$ is the quotient inside the log. The logarithm asks for the exponent: $3$ to which power gives $${TL.q}$?`,
          d: 'Dividing two logs is the change of base formula, a different thing. Subtracting logs divides the inputs.',
        }[c.id],
      })),
      hint: 'Which exponent rule turns into a rule about $\\log_b x - \\log_b y$?',
      solution: [
        `By the quotient rule, $\\log_3 ${TL.x} - \\log_3 ${TL.y} = \\log_3 \\tfrac{${TL.x}}{${TL.y}} = \\log_3 ${TL.q}$.`,
        `$${TL.q} = 3^${TL.ans}$, so the value is $${TL.ans}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'estimate-logs',
      title: 'Estimating a logarithm',
      scene(s) {
        const colX = (j) => 260 + 105 * j;
        const kRow = [tc(s, 'k', 150, 110, { size: 34, color: C.muted }), ...EST_K.map((k, j) => tc(s, String(k), colX(j), 110, { size: 34 }))];
        const pRow = [tc(s, '2^k', 150, 175, { size: 34, color: C.muted }), ...EST_K.map((k, j) => tc(s, thousands(2 ** k), colX(j), 175, { size: 34, color: C.blue }))];
        const rule = s.line(100, 143, 880, 143, { color: C.muted, width: 2, visible: false });
        const lo = EST_K.indexOf(EST_LO);
        const box = { x: colX(lo) - 50, y: 80, w: 210, h: 130 };
        const between = tl(s, `2^{${EST_LO}} = ${2 ** EST_LO} \\le ${EST_N} < ${thousands(2 ** (EST_LO + 1))} = 2^{${EST_LO + 1}}`, 90, 275, { size: 34 });
        const est = tl(s, `${EST_LO} \\le \\log_2 ${EST_N} < ${EST_LO + 1}, \\quad \\lfloor \\log_2 ${EST_N} \\rfloor = ${EST_LO}`, 90, 345, { size: 34, color: C.green });
        const bits = tl(s, `${EST_N} = ${EST_N.toString(2)}_2: \\ ${EST_BITS} \\text{ bits} = \\lfloor \\log_2 ${EST_N} \\rfloor + 1`, 90, 425, { size: 32, color: C.teal });
        const mil = tl(s, `2^{20} = ${thousands(MILLION_POW)} \\approx 10^6, \\quad \\log_2 10^6 \\approx 20`, 90, 505, { size: 32, color: C.orange });
        return { kRow, pRow, rule, box, between, est, bits, mil };
      },
      steps: [
        {
          say: 'Most logarithms are not whole numbers, but a table of powers of two pins them down.',
          do: async (s, o) => {
            await s.all(...o.kRow.map((m) => m.fadeIn({ shift: [0, 0] })), o.rule.fadeIn());
            await s.stagger(o.pRow.map((m) => () => m.fadeIn({ shift: [0, 8] })), 150);
          },
        },
        {
          say: 'One thousand sits between five hundred twelve and one thousand twenty four, so $\\log_2 1000${log base two of a thousand} is between nine and ten. Its floor is nine.',
          do: async (s, o) => {
            await s.ring(o.box, { shape: 'box', color: 'yellow' });
            await o.between.write();
            await o.est.write();
          },
        },
        {
          say: 'That floor counts digits: a positive integer $n${n} has $\\lfloor \\log_2 n \\rfloor + 1${the floor of log two of n, plus one} bits. One thousand needs ten.',
          do: (s, o) => o.bits.write(),
        },
        {
          say: 'One landmark worth memorising: two to the twentieth is just over a million, so the log base two of a million is about twenty.',
          do: (s, o) => o.mil.write(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'halving',
      title: 'Halving: where logs come from',
      scene(s) {
        const x0 = 70;
        const sc = 0.68;
        const rows = HALF_SEQ.map((m, i) => {
          const y = 95 + 40 * i;
          return {
            bar: s.rect(x0, y - 13, Math.max(4, m * sc), 26, { radius: 4, color: i === HALF_SEQ.length - 1 ? C.green : C.blue, width: 2, fill: i === HALF_SEQ.length - 1 ? FILL.green : FILL.blue, visible: false }),
            lab: tl(s, String(m), x0 + Math.max(4, m * sc) + 12, y, { size: 30 }),
          };
        });
        const mil = tl(s, `\\lceil \\log_2 10^6 \\rceil = ${MILLION_ROUNDS}`, 560, 200, { size: 32, color: C.orange });
        const cnt = tl(s, `${HALF_ROUNDS} \\text{ rounds}`, 560, 265, { size: 36, color: C.green });
        const why = tl(s, `2^{${HALF_ROUNDS - 1}} < ${HALF_N} \\le 2^{${HALF_ROUNDS}}`, 560, 325, { size: 34 });
        const card = s.defCard({
          kind: 'theorem',
          title: 'Halving',
          x: 685,
          y: 465,
          width: 450,
          body: 'Splitting $n$ items in half, keeping the bigger half, takes $\\lceil \\log_2 n \\rceil$ rounds to reach $1$.',
          visible: false,
        });
        return { rows, mil, cnt, why, card };
      },
      steps: [
        {
          say: 'Binary search looks for a key among a thousand sorted records. Each comparison throws away half, and in the worst case it keeps the bigger half.',
          do: (s, o) => s.stagger(o.rows.map((r) => () => s.all(r.bar.fadeIn({ shift: [-10, 0] }), r.lab.fadeIn({ shift: [0, 0] }))), 260),
        },
        {
          say: 'Count the rounds: ten halvings bring a thousand down to one. That is no accident: two to the ninth is too small and two to the tenth is enough.',
          do: async (s, o) => {
            await o.cnt.write();
            await o.why.write();
          },
        },
        {
          say: 'In general, $n${n} items need $\\lceil \\log_2 n \\rceil${the ceiling of log two of n} rounds of halving. Divide and conquer algorithms owe their speed to this.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Doubling the input adds only one round: a million records need just twenty.',
          do: (s, o) => o.mil.write(),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'growth',
      title: 'How fast they grow',
      scene(s) {
        const colX = (j) => 330 + 160 * j;
        const rowY = (i) => 175 + 60 * i;
        const head = [tc(s, 'n', 190, 110, { size: 32, color: C.muted }), ...GROW_HEAD.map((h, j) => tc(s, h, colX(j), 110, { size: 32, color: C.muted }))];
        const rule = s.line(90, 140, 900, 140, { color: C.muted, width: 2, visible: false });
        const rows = GROW_ROWS.map((r, i) => [tc(s, r.label, 190, rowY(i), { size: 32, color: r.color }), ...r.cells.map((c, j) => tc(s, c, colX(j), rowY(i), { size: 30, color: r.color }))]);
        const order = tc(s, '\\log n \\ll n \\ll n \\log n \\ll n^2 \\ll 2^n', 480, 510, { size: 38, color: C.blue });
        return { head, rule, rows, order };
      },
      steps: [
        {
          say: 'Here are five running times you will meet again and again, at four input sizes.',
          do: async (s, o) => {
            await s.all(...o.head.map((m) => m.fadeIn({ shift: [0, 0] })), o.rule.fadeIn());
            await s.stagger(o.rows.map((r) => () => s.all(...r.map((m) => m.fadeIn({ shift: [-10, 0] })))), 350);
          },
        },
        {
          say: 'The logarithm barely moves. Going from a thousand to a million inputs only doubles it, from ten to twenty.',
          do: async (s, o) => {
            await s.ring(o.rows[0][3], { color: 'green' });
            await s.ring(o.rows[0][4], { color: 'green' });
          },
        },
        {
          say: 'The exponential explodes. Two to the sixty four is already a twenty digit number, more steps than any computer will ever run.',
          do: async (s, o) => {
            await s.ring(o.rows[4][2], { color: 'red' });
            await s.all(...o.rows[4].map((m) => m.indicate()));
          },
        },
        {
          say: 'So the order, from slowest growing to fastest, is $\\log n${log n}, then $n${n}, then $n \\log n${n log n}, then $n^2${n squared}, then $2^n${two to the n}. For large inputs the class of the running time matters far more than any constant.',
          do: (s, o) => o.order.write(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-halving',
      kind: 'workout',
      title: 'How many rounds?',
      say: 'Grab paper. Bracket the size between two powers of two before you count anything.',
      ...halvingItem(HALF_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 50; tries++) {
          const k = rand.int(7, 17);
          const n = rand.int(2 ** (k - 1) + 1, 2 ** k);
          if (n % 100 !== 0 && n < 2 ** k) return halvingItem(n);
        }
        return halvingItem(HALF_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-logs',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, say in your own words what a logarithm measures.',
      prompt: 'Explain what $\\log_2 n$ means in terms of the exponential function, and use that to explain why repeatedly halving $n$ items takes about $\\log_2 n$ rounds. Then explain why computer scientists can write $\\log n$ without naming a base.',
      points: [
        '$\\log_b$ is the inverse of $b^x$: $\\log_2 n$ is the exponent $x$ with $2^x = n$, the number of doublings from $1$ to $n$.',
        'Halving undoes doubling: after $k$ rounds about $n / 2^k$ items remain, which reaches $1$ once $2^k \\ge n$, so after $\\lceil \\log_2 n \\rceil$ rounds.',
        'Change of base: $\\log_b n = \\log_2 n / \\log_2 b$, so logs in different bases differ by a constant factor.',
        'A constant factor does not change how fast a function grows, so the base can be left out of a running time.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Exponents add across products and multiply across powers; they never combine across sums.', 95),
          recapItem(s, '• $\\log_b y = x$ exactly when $b^x = y$: each log rule is an exponent rule read backwards.', 185),
          recapItem(s, '• $\\log_b x = \\log_c x / \\log_c b$; a table of powers brackets any log.', 275),
          recapItem(s, '• Halving $n$ down to $1$ takes $\\lceil \\log_2 n \\rceil$ rounds; $\\log n \\ll n \\ll n^2 \\ll 2^n$.', 365),
          recapItem(s, 'Next: comparing the sizes of infinite sets.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Exponents add when you multiply powers and multiply when you raise a power to a power, but they never combine across a sum.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'The logarithm is the inverse of the exponential, so every log rule is an exponent rule read backwards.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Change of base converts between bases, and a table of powers brackets any logarithm between two integers.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Halving down to one takes a logarithmic number of rounds, and logarithms grow slower than any of the other running times.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: sets so large that counting them needs bijections instead of numbers.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
