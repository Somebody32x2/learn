/**
 * Lecture 26 · Mathematical induction (ldm/PLAN.md). CSE 2400 schedule: Oct 20.
 *
 * Beat design:
 *   dominoes            an infinite row of statements P(1), P(2), …: push the first, each knocks the next, all fall
 *   principle           the principle as a theorem card; base case, inductive hypothesis, inductive step named
 *   sum-proof           2⁰ + 2¹ + ⋯ + 2ⁿ = 2ⁿ⁺¹ − 1 (an all-ones bit string) proved line by line with s.proof
 *   try-hypothesis      which line is the inductive hypothesis (not the theorem, not the goal, not the base case)
 *   odd-sum             1 + 3 + ⋯ + (2n − 1) = n²: squares grow by L-shaped layers, the L is the inductive step
 *   inequality          2ⁿ > n² from n = 5 on: a table finds the base, the step uses k ≥ 5 to bridge the gap
 *   missing-base        3 ∣ 4ⁿ + 1 has a valid step and is false for every n: the base case is not optional
 *   blanks-inequality   n! > 3ⁿ: the smallest base case, its values, the factor that closes the step (typed + chips)
 *   divisibility        4 ∣ 5ⁿ − 1: write the hypothesis with a witness, make the old expression appear in the new
 *   recurrence          Towers of Hanoi moves T(n) = 2T(n − 1) + 1: guess 2ⁿ − 1 from a table, prove it
 *   beyond-numbers      induction on sets and formulas: |P(A)| doubles per element; De Morgan for n disjuncts
 *   wo-divisibility     prove d ∣ aⁿ − 1 when a leaves remainder 1 mod d (generate)
 *   explain-induction   why induction is not circular, and why the base case matters
 *   recap               the template and the three kinds of step
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`induction data check failed: ${msg}`);
}
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
const sigma = (lo, hi, f) => range(lo, hi).reduce((acc, k) => acc + f(k), 0);
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));

// sum-proof: Σ_{i=0}^{n} 2^i = 2^{n+1} − 1
const GEO_OK = range(0, 20).every((n) => sigma(0, n, (i) => 2 ** i) === 2 ** (n + 1) - 1);
expect(GEO_OK, 'geometric sum identity');
expect(2 ** 0 === 1 && 2 ** 1 - 1 === 1, 'geometric base case');

// try-hypothesis: Σ_{i=1}^{n} i·2^i = (n − 1)·2^{n+1} + 2
const WSUM_OK = range(1, 20).every((n) => sigma(1, n, (i) => i * 2 ** i) === (n - 1) * 2 ** (n + 1) + 2);
expect(WSUM_OK, 'weighted sum identity');
const HYP_CHOICES = [
  { id: 'a', label: 'Assume $\\sum_{i=1}^{n} i\\,2^i = (n-1)\\,2^{n+1} + 2$ for every integer $n \\ge 1$.' },
  { id: 'b', label: 'Assume $\\sum_{i=1}^{k} i\\,2^i = (k-1)\\,2^{k+1} + 2$ for an arbitrary integer $k \\ge 1$.' },
  { id: 'c', label: 'Assume $\\sum_{i=1}^{k+1} i\\,2^i = k\\,2^{k+2} + 2$ for an arbitrary integer $k \\ge 1$.' },
  { id: 'd', label: 'Show that $1 \\cdot 2^1 = (1-1)\\,2^{2} + 2$.' },
];
const HYP_ANSWER = 'b';

// odd-sum: 1 + 3 + ⋯ + (2n − 1) = n²
const ODD_MAX = 5;
const oddSum = (n) => sigma(1, n, (i) => 2 * i - 1);
expect(range(1, 30).every((n) => oddSum(n) === n * n), 'odd sums are squares');
const ODD_ROWS = range(1, 3).map((n) => `${range(1, n).map((i) => 2 * i - 1).join(' + ')} = ${n}^2`);

// inequality: 2^n > n^2 from the computed base on
const holdsPow = (n) => 2 ** n > n * n;
const INEQ_NS = range(1, 8);
const INEQ_BASE = range(1, 30).find((n) => range(n, 30).every(holdsPow));
expect(INEQ_BASE === 5, 'the base case of 2^n > n^2 is 5 (narration)');
expect(holdsPow(1) && !holdsPow(2) && !holdsPow(3) && !holdsPow(4), 'pattern 1 true, 2–4 false (narration)');

// missing-base: 3 | 4^n + 1 is false for every n, though the step works
const MB_NS = range(0, 5);
const MB_VALS = MB_NS.map((n) => 4 ** n + 1);
expect(MB_VALS.every((v) => v % 3 === 2), '4^n + 1 always leaves remainder 2 mod 3');

// blanks-inequality: n! > 3^n
const holdsFact = (n) => fact(n) > 3 ** n;
const FACT_BASE = range(0, 20).find((n) => range(n, 20).every(holdsFact));
expect(range(0, FACT_BASE - 1).every((n) => !holdsFact(n)), 'n! > 3^n fails below the base');
const FACT_VAL = fact(FACT_BASE);
const POW3_VAL = 3 ** FACT_BASE;
const FACT_CHIPS = ['3 \\cdot 3^k', 'k \\cdot 3^k', '3^k', '(k+1) \\cdot 3^{k+1}'];

// divisibility: 4 | 5^n − 1
expect(range(0, 12).every((n) => (5 ** n - 1) % 4 === 0), '4 divides 5^n - 1');

// recurrence: Towers of Hanoi
const HANOI = range(1, 6).map((n) => ({ n, t: 0 }));
HANOI.forEach((r, i) => { r.t = i === 0 ? 1 : 2 * HANOI[i - 1].t + 1; });
expect(HANOI.every((r) => r.t === 2 ** r.n - 1), 'Hanoi closed form');

// beyond-numbers: subsets of {a, b}, then with c
function subsets(xs) {
  return xs.reduce((acc, x) => [...acc, ...acc.map((s) => [...s, x])], [[]]);
}
const setTex = (s) => (s.length ? `\\{${s.join(', ')}\\}` : '\\emptyset');
const OLD_SUBS = subsets(['a', 'b']);
const NEW_SUBS = OLD_SUBS.map((s) => [...s, 'c']);
expect(subsets(['a', 'b', 'c']).length === 2 * OLD_SUBS.length, 'adding an element doubles the subsets');

// wo-divisibility: d | a^n − 1 when a = q·d + 1
const powBig = (a, n) => BigInt(a) ** BigInt(n);
function divItem({ d, q }) {
  const a = q * d + 1;
  expect(range(0, 10).every((n) => (powBig(a, n) - 1n) % BigInt(d) === 0n), `${d} | ${a}^n - 1`);
  const rest = q === 1 ? `${d}` : `${q} \\cdot ${d}`;
  return {
    prompt: `Prove by induction that $${d} \\mid ${a}^n - 1$ for every integer $n \\ge 0$.`,
    answer: { type: 'proof' },
    hints: [
      `Base case: $n = 0$ gives $${a}^0 - 1 = 0$. Does $${d}$ divide $0$?`,
      `Write the hypothesis with a witness, $${a}^k - 1 = ${d}m$. Then rewrite $${a}^{k+1} - 1$ so that $${a}^k - 1$ appears in it: $${a}^{k+1} - 1 = ${a}(${a}^k - 1) + ${a - 1}$.`,
    ],
    solution: [
      `**Proof** by induction on $n \\ge 0$. Let $P(n)$ be the statement $${d} \\mid ${a}^n - 1$.`,
      `**Base case** ($n = 0$): $${a}^0 - 1 = 0 = ${d} \\cdot 0$, so $${d} \\mid ${a}^0 - 1$.`,
      `**Inductive step.** Let $k \\ge 0$ and assume $P(k)$: $${a}^k - 1 = ${d}m$ for some integer $m$. Then`,
      `$$${a}^{k+1} - 1 = ${a} \\cdot ${a}^k - ${a} + ${a - 1} = ${a}\\,(${a}^k - 1) + ${a - 1} = ${a} \\cdot ${d}m + ${rest} = ${d}\\,(${a}m + ${q}).$$`,
      `Since $${a}m + ${q}$ is an integer, $${d} \\mid ${a}^{k+1} - 1$, which is $P(k+1)$. By induction, $${d} \\mid ${a}^n - 1$ for every $n \\ge 0$. ∎`,
    ],
    rubric: [
      'States $P(n)$ and that the induction is on $n \\ge 0$.',
      'Checks the base case $n = 0$ explicitly.',
      'States the inductive hypothesis for an arbitrary $k$ as an equation with an integer witness.',
      `Rewrites $${a}^{k+1} - 1$ so that $${a}^k - 1$ appears, uses the hypothesis there, and factors out $${d}$.`,
      'Concludes $P(k+1)$ and then $P(n)$ for every $n \\ge 0$.',
    ],
  };
}
const DIV_FIXED = { d: 3, q: 2 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const theorem = (s, str) => s.text(str, { x: 480, y: 50, size: 30, visible: false });
const proofBox = (s, y = 92) => s.proof({ y, width: 900, height: 565 - y, size: 30 });

// odd-sum grid: layer k (1-based) is every cell with max(row, col) = k − 1
const OX = 90;
const OY = 120;
const CELL = 64;
const LAYER_FILL = [FILL.blue, FILL.teal, FILL.purple, FILL.yellow, FILL.green];
const LAYER_COL = [C.blue, C.teal, C.purple, C.yellow, C.green];
const layerCells = (k) => range(0, k - 1).flatMap((i) => range(0, k - 1).filter((j) => Math.max(i, j) === k - 1).map((j) => [i, j]));

// ---------------------------------------------------------------- lecture

export default {
  id: 'induction',
  title: 'Mathematical induction',
  goals: [
    'Name the parts of an inductive proof: base case, inductive hypothesis, inductive step',
    'Write induction proofs for sums and closed forms in the standard format',
    'Prove inequalities by induction, choosing the right base case',
    'Prove divisibility statements and formulas for recurrences by induction',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'dominoes',
      title: 'Infinitely many claims, two facts',
      scene(s) {
        const row = tc(s, 'P(1),\\ P(2),\\ P(3),\\ \\dots', 480, 85, { size: 40 });
        const d = s.dominoes({ x: 480, y: 270, n: 8, start: 1, visible: false });
        const base = note(s, 'base case: $P(1)$ is true', 80, 470, { color: C.green, size: 32 });
        const step = note(s, 'step: $P(k) \\to P(k+1)$', 520, 470, { color: C.blue, size: 32 });
        const all = tc(s, '\\text{so } P(n) \\text{ is true for every } n \\ge 1', 480, 535, { size: 34, color: C.green });
        return { row, d, base, step, all };
      },
      steps: [
        {
          say: 'A claim about every positive integer is really an infinite row of claims: $P(1)${P of one}, $P(2)${P of two}, and so on. Checking them one at a time would never end.',
          do: async (s, o) => {
            await o.row.write();
            await o.d.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Two facts are enough. First, the first domino falls: $P(1)${P of one} is true.',
          do: async (s, o) => {
            await o.d.push(0);
            await o.base.fadeIn();
          },
        },
        {
          say: 'Second, whenever any domino falls, it knocks over the next one: $P(k)${P of k} implies $P(k+1)${P of k plus one}.',
          do: async (s, o) => {
            await o.d.highlight(3, 'blue');
            await o.step.fadeIn();
          },
        },
        {
          say: 'Together they topple the whole row. No domino is left standing, so every statement is true.',
          do: async (s, o) => {
            await o.d.topple(0);
            await o.all.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'principle',
      title: 'The principle of induction',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Principle of mathematical induction',
          x: 480,
          y: 140,
          width: 880,
          body: 'Let $P(n)$ be a statement about integers $n$. If $\\part{base}{P(b)}$ is true, and $\\part{step}{P(k) \\to P(k+1)}$ for every integer $k \\ge b$, then $P(n)$ is true for every integer $n \\ge b$.',
          visible: false,
        });
        const terms = [
          { head: 'base case', body: 'prove $P(b)$ directly', color: C.green },
          { head: 'inductive hypothesis', body: 'assume $P(k)$ for an arbitrary $k \\ge b$', color: C.blue },
          { head: 'inductive step', body: 'use it to prove $P(k+1)$', color: C.teal },
        ].map((t, i) => ({
          head: note(s, t.head, 70, 310 + 80 * i, { color: t.color, size: 32 }),
          body: note(s, t.body, 400, 310 + 80 * i, { color: C.ink, size: 32 }),
        }));
        return { card, terms };
      },
      steps: [
        {
          say: 'Here is the principle. If a statement holds at a starting value $b${b}, and each case implies the next one from $b${b} on, then it holds for every integer from $b${b} on.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Proving $P(b)${P of b} directly is the base case. Often $b${b} is zero or one, but any starting integer works.',
          do: async (s, o) => {
            await s.ring([o.card, 'base'], { color: 'green' });
            await showAll(s, [o.terms[0].head, o.terms[0].body]);
          },
        },
        {
          say: 'For the second part, take an arbitrary $k${k} at least $b${b} and assume $P(k)${P of k}. That assumption is the inductive hypothesis.',
          do: async (s, o) => {
            await s.ring([o.card, 'step'], { color: 'blue' });
            await showAll(s, [o.terms[1].head, o.terms[1].body]);
          },
        },
        {
          say: 'Then use it to prove $P(k+1)${P of k plus one}: that is the inductive step. You never assume what you want to prove; you assume one case and earn the next.',
          do: (s, o) => showAll(s, [o.terms[2].head, o.terms[2].body]),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'sum-proof',
      title: 'A first proof: all ones in binary',
      scene(s) {
        const thm = theorem(s, 'Theorem. For all $n \\ge 0$, $\\ 2^0 + 2^1 + \\dots + 2^n = 2^{n+1} - 1$.');
        const p = proofBox(s);
        return { thm, p };
      },
      steps: [
        {
          say: 'In binary, a row of ones is one less than the next power of two. Claim: the sum of $2^i${two to the i}, for $i${i} from zero to $n${n}, is $2^{n+1} - 1${two to the n plus one, minus one}.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('Let $P(n)$ be $\\sum_{i=0}^{n} 2^i = 2^{n+1} - 1$. We use induction on $n \\ge 0$.', { why: 'set up' });
          },
        },
        {
          say: 'Base case, $n = 0${n equals zero}. The left side is $2^0${two to the zero}, which is one, and the right side is two minus one, also one.',
          do: (s, o) => o.p.add('$P(0)$: $\\ 2^0 = 1$ and $2^{1} - 1 = 1$.', { why: 'base case' }),
        },
        {
          say: 'Now take any $k${k} at least zero and assume $P(k)${P of k}. Write down exactly what you must show: the same identity with $k + 1${k plus one} in place of $n${n}.',
          do: async (s, o) => {
            await o.p.add('Let $k \\ge 0$ and assume $\\sum_{i=0}^{k} 2^i = 2^{k+1} - 1$.', { kind: 'assume', why: 'inductive hypothesis' });
            await o.p.add('Show: $\\sum_{i=0}^{k+1} 2^i = 2^{k+2} - 1$.', { why: 'goal' });
          },
        },
        {
          say: 'Split off the last term, so the old sum appears, and replace it using the hypothesis. Two copies of $2^{k+1}${two to the k plus one} make $2^{k+2}${two to the k plus two}, which is the goal.',
          do: async (s, o) => {
            await o.p.add('\\sum_{i=0}^{k+1} 2^i = \\sum_{i=0}^{k} 2^i + 2^{k+1} = (2^{k+1} - 1) + 2^{k+1}', { tex: true, why: 'split, then hypothesis' });
            await o.p.add('= 2 \\cdot 2^{k+1} - 1 = 2^{k+2} - 1', { tex: true, why: 'algebra' });
            await o.p.add('So $P(k+1)$ holds. By induction, $P(n)$ holds for every $n \\ge 0$.', { kind: 'conclude', why: 'induction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-hypothesis',
      kind: 'try',
      title: 'Which line is the hypothesis?',
      say: 'Your turn. Pick out the inductive hypothesis.',
      prompt: 'Theorem: for every integer $n \\ge 1$, $\\ \\sum_{i=1}^{n} i\\,2^i = (n-1)\\,2^{n+1} + 2$. In a proof by induction, which statement is the **inductive hypothesis**?',
      answer: { type: 'choice', value: HYP_ANSWER },
      choices: HYP_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'That is the whole theorem. Assuming it for every $n$ is circular: it assumes what the proof is supposed to show.',
          b: 'Yes: one case, for an arbitrary $k$ at least the base value. The step then uses it to prove the case $k + 1$.',
          c: 'That is $P(k+1)$, the goal of the inductive step. You prove it; you do not assume it.',
          d: 'That is the base case $P(1)$, checked directly. It is a separate part of the proof.',
        }[c.id],
      })),
      hint: 'The hypothesis is one case, for an arbitrary $k$, and it is the case just before the one you want.',
      solution: [
        'The proof has two parts. The **base case** checks $P(1)$: $1 \\cdot 2^1 = 2 = 0 \\cdot 2^2 + 2$.',
        'The **inductive step** fixes an arbitrary $k \\ge 1$, **assumes** $P(k)$, that is $\\sum_{i=1}^{k} i\\,2^i = (k-1)\\,2^{k+1} + 2$, and proves $P(k+1)$: $\\sum_{i=1}^{k+1} i\\,2^i = k\\,2^{k+2} + 2$.',
        'Assuming the statement for every $n$ would be circular, and assuming $P(k+1)$ would assume the goal.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'odd-sum',
      title: 'Odd numbers build squares',
      scene(s) {
        const layers = range(1, ODD_MAX).map((k) =>
          layerCells(k).map(([i, j]) => s.rect(OX + j * CELL + 3, OY + i * CELL + 3, CELL - 6, CELL - 6, { radius: 6, color: LAYER_COL[k - 1], width: 3, fill: LAYER_FILL[k - 1], visible: false })),
        );
        const sums = ODD_ROWS.map((t, i) => tl(s, t, 470, 150 + 65 * i, { size: 34 }));
        const claim = tl(s, '1 + 3 + \\dots + (2n - 1) = n^2', 440, 140, { size: 32 });
        const base = tl(s, 'P(1):\\ \\ 1 = 1^2', 460, 205, { size: 34, color: C.green });
        const step = tl(s, 'k^2 + (2k + 1) = (k + 1)^2', 460, 300, { size: 34, color: C.orange });
        const lNote = note(s, 'the L: $k$ cells, $k$ cells, one corner', 460, 368, { width: 460 });
        const done = note(s, 'so the identity holds for every $n \\ge 1$', 460, 450, { width: 440, color: C.green, size: 32 });
        return { layers, sums, claim, base, step, lNote, done };
      },
      steps: [
        {
          say: 'Add up odd numbers. One is one; one plus three is four; one plus three plus five is nine. Every total so far is a perfect square.',
          do: async (s, o) => {
            for (let k = 0; k < 3; k++) {
              await s.all(...o.layers[k].map((r) => r.fadeIn({ shift: [0, 0] })), o.sums[k].write());
            }
          },
        },
        {
          say: 'Claim: the first $n${n} odd numbers add up to $n^2${n squared}. The base case, one equals one squared, is the single square in the corner.',
          do: async (s, o) => {
            await s.all(...o.sums.map((m) => m.fadeOut()));
            await o.claim.write();
            await s.all(o.base.write(), ...o.layers[0].map((r) => r.flash({ color: C.green })));
          },
        },
        {
          say: 'For the step, assume the first $k${k} odd numbers make a $k${k} by $k${k} square. The next odd number is $2k + 1${two k plus one}, an L of cells wrapped around two sides, and it completes the next square.',
          do: async (s, o) => {
            await s.stagger(o.layers[3].map((r) => () => r.fadeIn({ shift: [0, 0] })), 80);
            await o.step.write();
            await o.lNote.fadeIn();
          },
        },
        {
          say: 'The same L works for every $k${k}, so the identity holds for every positive $n${n}. The picture is the inductive step.',
          do: async (s, o) => {
            await s.stagger(o.layers[4].map((r) => () => r.fadeIn({ shift: [0, 0] })), 60);
            await o.done.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'inequality',
      title: 'An inequality, and where to start',
      scene(s) {
        const cx = (i) => 250 + 80 * i;
        const ys = [85, 135, 185];
        const labels = ['n', '2^n', 'n^2'].map((t, r) => tc(s, t, 130, ys[r], { size: 32 }));
        const cols = INEQ_NS.map((n, i) => ({
          n: tc(s, String(n), cx(i), ys[0], { size: 32, color: C.muted }),
          p: tc(s, String(2 ** n), cx(i), ys[1], { size: 32 }),
          q: tc(s, String(n * n), cx(i), ys[2], { size: 32 }),
        }));
        const claim = tl(s, '\\text{Claim: } 2^n > n^2 \\text{ for every } n \\ge 5', 70, 255);
        const base = tl(s, `P(5):\\ \\ 2^5 = ${2 ** INEQ_BASE} > ${INEQ_BASE ** 2} = 5^2`, 70, 310, { color: C.green });
        const l1 = tl(s, '\\text{Assume } 2^k > k^2,\\ k \\ge 5:\\quad 2^{k+1} = 2 \\cdot 2^k > 2k^2', 70, 375);
        const l2 = tl(s, '2k^2 = k^2 + k \\cdot k \\part{use}{\\ge k^2 + 5k}', 70, 440);
        const l3 = tl(s, '> k^2 + 2k + 1 = (k + 1)^2', 375, 500);
        const why = note(s, 'because $k \\ge 5$', 640, 440, { color: C.yellow, size: 32 });
        return { labels, cols, claim, base, l1, l2, l3, why };
      },
      steps: [
        {
          say: 'Compare $2^n${two to the n} with $n^2${n squared}. The power wins at one, then ties or loses at two, three and four, and from five on it wins every time we check.',
          do: async (s, o) => {
            await showAll(s, o.labels);
            await s.stagger(o.cols.map((c) => () => showAll(s, [c.n, c.p, c.q])), 180);
            await s.all(...o.cols.map((c, i) => c.p.recolor(holdsPow(INEQ_NS[i]) ? C.green : C.red)));
          },
        },
        {
          say: 'So the claim starts at five: $2^n > n^2${two to the n is greater than n squared} for every $n${n} at least five. The base case is thirty two greater than twenty five.',
          do: async (s, o) => {
            await o.claim.write();
            await o.base.write();
          },
        },
        {
          say: 'Assume it for some $k${k} at least five. Doubling both sides gives $2^{k+1} > 2k^2${two to the k plus one greater than two k squared}.',
          do: (s, o) => o.l1.write(),
        },
        {
          say: 'Now bridge the gap. Since $k \\ge 5${k is at least five}, $2k^2${two k squared} is at least $k^2 + 5k${k squared plus five k}, which beats $(k+1)^2${k plus one, squared}. The bound on $k${k} in the step is why the base had to be five.',
          do: async (s, o) => {
            await o.l2.write();
            await s.all(o.why.fadeIn(), s.ring([o.l2, 'use'], { color: 'yellow' }));
            await o.l3.write();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'missing-base',
      title: 'The trap: a step with no start',
      scene(s) {
        const claim = tc(s, '\\text{Claim: } 3 \\mid 4^n + 1 \\text{ for every } n \\ge 0', 480, 80);
        const step = tc(s, '4^{k+1} + 1 = 4 \\cdot 4^k + 1 = 4\\,(\\part{old}{4^k + 1}) - 3', 480, 160);
        const ok = note(s, 'if $3$ divides $4^k + 1$, it divides both terms: the step is valid', 480, 225, { anchor: [0.5, 0.5], align: 'center', color: C.green });
        const vx = (i) => 330 + 105 * i;
        const lab1 = tl(s, '4^n + 1:', 90, 320, { size: 32 });
        const lab2 = tl(s, '\\bmod 3:', 90, 380, { size: 32 });
        const vals = MB_VALS.map((v, i) => tc(s, String(v), vx(i), 320, { size: 32 }));
        const rems = MB_VALS.map((v, i) => tc(s, String(v % 3), vx(i), 380, { size: 32, color: C.red }));
        const stamp = s.stamp('no base case', { x: 480, y: 460, color: 'red' });
        const lesson = note(s, 'A valid step proves nothing until a base case is true.', 480, 535, { anchor: [0.5, 0.5], align: 'center', color: C.yellow, size: 32 });
        return { claim, step, ok, lab1, lab2, vals, rems, stamp, lesson };
      },
      steps: [
        {
          say: 'Here is a claim: three divides $4^n + 1${four to the n plus one}. Watch the inductive step: four to the $k + 1${k plus one}, plus one, is four times the old expression, minus three.',
          do: async (s, o) => {
            await o.claim.write();
            await o.step.write();
            await s.ring([o.step, 'old'], { color: 'blue' });
          },
        },
        {
          say: 'If three divides the old expression, it divides four times it, and it divides three. So the step really is valid.',
          do: (s, o) => o.ok.fadeIn(),
        },
        {
          say: 'Now check the start. At zero the value is two, at one it is five, and every value leaves remainder two. Three divides none of them: the claim is false everywhere.',
          do: async (s, o) => {
            await showAll(s, [o.lab1, o.lab2]);
            await s.stagger(o.vals.map((v, i) => () => s.all(v.fadeIn({ shift: [0, 0] }), o.rems[i].fadeIn({ shift: [0, 0] }))), 200);
            await o.stamp.slam();
          },
        },
        {
          say: 'Dominoes that would knock each other over still need a first push. Without a true base case, the step proves nothing.',
          do: (s, o) => o.lesson.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-inequality',
      kind: 'blanks',
      title: 'Factorials outgrow powers of three',
      say: 'Find where the inequality starts, then finish its inductive step.',
      prompt: 'We prove $n! > 3^n$ for every $n \\ge n_0$ by induction. Find the smallest base case $n_0$ for which the claim then holds from there on, evaluate both sides there, and complete the inductive step.',
      lines: [
        ['n_0 = ', { id: 'base', answer: { type: 'number', value: String(FACT_BASE) }, hint: 'Tabulate $n!$ and $3^n$ for $n = 1, 2, 3, \\dots$ until the factorial pulls ahead.' }],
        [`${FACT_BASE}! = `, { id: 'fv', answer: { type: 'number', value: String(FACT_VAL) } }, `{}, \\quad 3^{${FACT_BASE}} = `, { id: 'pv', answer: { type: 'number', value: String(POW3_VAL) } }],
        ['(k+1)! = (k+1) \\cdot k! > (k+1) \\cdot 3^k \\ge {}', { id: 'chip', chips: FACT_CHIPS, answer: FACT_CHIPS[0], hint: 'You want to end at $3^{k+1}$.' }, '{} = 3^{k+1}'],
        ['\\text{the last step uses } k + 1 \\ge {}', { id: 'need', answer: { type: 'number', value: '3' }, hint: 'Which factor turns $3^k$ into $3^{k+1}$?' }],
      ],
      solution: [
        `The values of $n!$ and $3^n$: ${range(1, FACT_BASE).map((n) => `$${fact(n)}$ vs $${3 ** n}$`).join(', ')}. The factorial first wins at $n_0 = ${FACT_BASE}$: $${FACT_BASE}! = ${FACT_VAL} > ${POW3_VAL} = 3^{${FACT_BASE}}$.`,
        `Step: assume $k! > 3^k$ for some $k \\ge ${FACT_BASE}$. Then $(k+1)! = (k+1)\\,k! > (k+1)\\,3^k \\ge 3 \\cdot 3^k = 3^{k+1}$.`,
        `The last inequality needs $k + 1 \\ge 3$, which certainly holds for $k \\ge ${FACT_BASE}$. The base case is where the work is: the step alone would work from $k = 2$ on, but the claim is false there.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'divisibility',
      title: 'Divisibility by induction',
      scene(s) {
        const thm = theorem(s, 'Theorem. For every integer $n \\ge 0$, $\\ 4 \\mid 5^n - 1$.');
        const p = proofBox(s);
        return { thm, p };
      },
      steps: [
        {
          say: 'Divisibility claims follow the same template. Claim: four divides $5^n - 1${five to the n minus one}. Base case: five to the zero minus one is zero, and four divides zero.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('$P(0)$: $\\ 5^0 - 1 = 0 = 4 \\cdot 0$.', { why: 'base case' });
          },
        },
        {
          say: 'Write the hypothesis as an equation with a witness: $5^k - 1 = 4m${five to the k minus one equals four m} for some integer $m${m}. An equation is something you can substitute.',
          do: (s, o) => o.p.add('Let $k \\ge 0$ and assume $5^k - 1 = 4m$ for some integer $m$.', { kind: 'assume', why: 'inductive hypothesis' }),
        },
        {
          say: 'The trick is to make the old expression appear inside the new one. Take five to the $k + 1${k plus one}, subtract five and add it back: that is five times the old expression, plus four.',
          do: async (s, o) => {
            o.key = o.p.add('5^{k+1} - 1 = 5 \\cdot 5^k - 5 + 4 = 5\\,(5^k - 1) + 4', { tex: true, why: 'subtract and add $5$' });
            await o.key;
            await o.p.highlight(o.key, 'yellow');
          },
        },
        {
          say: 'Substitute four $m${m}, and four factors out of everything. Five $m${m} plus one is an integer, so four divides the new expression, and induction finishes the proof.',
          do: async (s, o) => {
            await o.p.add('= 5 \\cdot 4m + 4 = 4\\,(5m + 1)', { tex: true, why: 'hypothesis' });
            await o.p.add('$5m + 1 \\in \\mathbb{Z}$, so $4 \\mid 5^{k+1} - 1$. By induction, $4 \\mid 5^n - 1$ for all $n \\ge 0$.', { kind: 'conclude', why: 'definition of divides' });
            await o.p.qed();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'recurrence',
      title: 'Guess from a recurrence, then prove it',
      scene(s) {
        const def = tc(s, 'T(1) = 1, \\qquad T(n) = 2\\,T(n-1) + 1 \\ \\ (n \\ge 2)', 480, 70);
        const why = note(s, 'Hanoi: $n - 1$ disks aside, the largest across, $n - 1$ back on top', 480, 128, { anchor: [0.5, 0.5], align: 'center' });
        const cx = (i) => 300 + 95 * i;
        const labs = ['n', 'T(n)'].map((t, r) => tc(s, t, 150, 200 + 52 * r, { size: 32 }));
        const ns = HANOI.map((r, i) => tc(s, String(r.n), cx(i), 200, { size: 32, color: C.muted }));
        const ts = HANOI.map((r, i) => tc(s, String(r.t), cx(i), 252, { size: 32, color: C.blue }));
        const guess = tc(s, 'T(n) \\overset{?}{=} 2^n - 1', 480, 325, { color: C.yellow });
        const base = tl(s, '\\text{Base: } T(1) = 1 = 2^1 - 1', 80, 395);
        const step = tl(s, '\\text{Step: } T(k+1) = 2\\,T(k) + 1 = 2\\,(2^k - 1) + 1', 80, 455);
        const step2 = tl(s, '= 2^{k+1} - 2 + 1 = 2^{k+1} - 1', 290, 515);
        const proved = tc(s, 'T(n) = 2^n - 1', 480, 325, { color: C.green });
        return { def, why, labs, ns, ts, guess, base, step, step2, proved };
      },
      steps: [
        {
          say: 'A recursive procedure for the Towers of Hanoi moves $n - 1${n minus one} disks aside, moves the largest disk, then moves the $n - 1${n minus one} disks back. Its move count satisfies this recurrence.',
          do: async (s, o) => {
            await o.def.write();
            await o.why.fadeIn();
          },
        },
        {
          say: 'Compute a few values: one, three, seven, fifteen. Each is one less than a power of two.',
          do: async (s, o) => {
            await showAll(s, o.labs);
            await s.stagger(o.ns.map((m, i) => () => showAll(s, [m, o.ts[i]])), 200);
          },
        },
        {
          say: 'So guess $T(n) = 2^n - 1${T of n equals two to the n minus one}. A pattern in a table is not a proof, but it is exactly what induction can confirm. The base case checks out at one.',
          do: async (s, o) => {
            await o.guess.write();
            await o.base.write();
          },
        },
        {
          say: 'For the step, the recurrence gives $T(k+1)${T of k plus one} from $T(k)${T of k}; substitute the hypothesis and simplify to $2^{k+1} - 1${two to the k plus one, minus one}. The guess is now a theorem.',
          do: async (s, o) => {
            await o.step.write();
            await o.step2.write();
            await s.all(o.guess.fadeOut(), o.proved.fadeIn({ shift: [0, 0] }));
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'beyond-numbers',
      title: 'Induction beyond formulas',
      scene(s) {
        const old = tl(s, `P(\\{a, b\\}):\\ \\ ${OLD_SUBS.map(setTex).join(',\\ ')}`, 70, 95, { size: 32, color: C.blue });
        const add = tl(s, `\\text{with } c:\\ \\ ${NEW_SUBS.map(setTex).join(',\\ ')}`, 70, 150, { size: 32, color: C.teal });
        const pow = tl(s, '|P(A \\cup \\{x\\})| = 2\\,|P(A)| = 2 \\cdot 2^k = 2^{k+1}', 70, 215, { size: 32, color: C.green });
        const claim = tl(s, '\\neg(p_1 \\lor \\dots \\lor p_n) \\equiv \\neg p_1 \\land \\dots \\land \\neg p_n', 70, 310, { size: 32 });
        const d1 = tl(s, '\\neg(p_1 \\lor \\dots \\lor p_k \\lor p_{k+1}) \\equiv \\neg\\big((p_1 \\lor \\dots \\lor p_k) \\lor p_{k+1}\\big)', 70, 375, { size: 32 });
        const d2 = tl(s, '\\equiv \\neg(p_1 \\lor \\dots \\lor p_k) \\land \\neg p_{k+1}', 120, 435, { size: 32 });
        const d3 = tl(s, '\\equiv \\neg p_1 \\land \\dots \\land \\neg p_k \\land \\neg p_{k+1}', 120, 495, { size: 32, color: C.green });
        const r2 = note(s, 'De Morgan, two parts', 600, 435, { color: C.blue });
        const r3 = note(s, 'hypothesis', 600, 495, { color: C.blue });
        return { old, add, pow, claim, d1, d2, d3, r2, r3 };
      },
      steps: [
        {
          say: 'Induction proves facts about sets too. A set with two elements has four subsets. Add a new element $c${c}, and each old subset appears twice: once without $c${c}, once with it.',
          do: async (s, o) => {
            await o.old.write();
            await o.add.write();
          },
        },
        {
          say: 'That is the inductive step for the power set: one more element doubles the count, so a set of $n${n} elements has $2^n${two to the n} subsets.',
          do: (s, o) => o.pow.write(),
        },
        {
          say: 'And facts about formulas. De Morgan\'s law for two parts extends to any number $n${n} of parts. For the step, group the first $k${k} parts together, so only two parts remain.',
          do: async (s, o) => {
            await o.claim.write();
            await o.d1.write();
          },
        },
        {
          say: 'Apply the two-part law, then the hypothesis to the group of $k${k}. The induction runs on the number of parts.',
          do: async (s, o) => {
            await s.all(o.d2.write(), o.r2.fadeIn());
            await s.all(o.d3.write(), o.r3.fadeIn());
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-divisibility',
      kind: 'workout',
      title: 'Prove a divisibility claim',
      say: 'Grab paper and write the whole proof: base case, hypothesis with a witness, step, conclusion.',
      ...divItem(DIV_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 50; tries++) {
          const d = rand.int(3, 9);
          const q = rand.int(1, 3);
          if (!(d === 4 && q === 1) && q * d + 1 <= 25) return divItem({ d, q });
        }
        return divItem(DIV_FIXED);
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-induction',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words why this way of proving things is sound.',
      prompt: 'A classmate says: "Induction is circular: you assume the statement in order to prove it." Explain what is actually assumed in the inductive step, what is proved, and why the base case cannot be skipped.',
      points: [
        'The inductive step assumes $P(k)$ for one arbitrary $k \\ge b$, not the statement for all $n$.',
        'What the step proves is the implication $P(k) \\to P(k+1)$ for every $k \\ge b$; it never claims $P(k)$ is true by itself.',
        'The base case supplies one true statement, $P(b)$; the implications then carry the truth to $b + 1$, $b + 2$, and so on.',
        'Without a true base case, a valid step proves nothing: $3 \\mid 4^n + 1$ has a valid step and is false for every $n$.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Induction: prove $P(b)$, then $P(k) \\to P(k+1)$ for an arbitrary $k \\ge b$.', 95),
          recapItem(s, '• Sums: split off the last term so the old sum appears, then use the hypothesis.', 180),
          recapItem(s, '• Inequalities: find the right base case; the step may need $k$ large enough.', 265),
          recapItem(s, '• Divisibility: write the hypothesis with a witness and make the old expression appear.', 350),
          recapItem(s, 'Next: strong induction, for steps that reach further back than one case.', 460, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Induction proves a statement for every integer from $b${b} on: prove the base case, then show each case implies the next.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For sums, split off the last term so the old sum appears, and replace it with the hypothesis.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'For inequalities, choose the base case with care, since the step may need $k${k} large enough. For divisibility, write the hypothesis with a witness and make the old expression appear in the new one.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0] })),
        },
        {
          say: 'Next time: strong induction, for steps that need more than the one case just before.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
