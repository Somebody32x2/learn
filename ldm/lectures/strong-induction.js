/**
 * Lecture 27 · Strong induction and well-ordering (ldm/PLAN.md). CSE 2400 schedule: Oct 22.
 *
 * Beat design:
 *   one-step-short           aₙ = aₙ₋₁ + 2aₙ₋₂ and the claim aₙ < 2ⁿ: the step needs aₖ₋₁, which P(k) alone does not give
 *   strong-principle         the strong induction theorem card; dominoes with two pushed by hand, each felled by the whole row
 *   bound-proof              aₙ < 2ⁿ by strong induction with two base cases, line by line (s.proof)
 *   try-base-count           a step that reaches back to P(k − 2): how many base cases (computed)
 *   making-change            chunks of 4 and 5: every total ≥ 12; four base cases because the step reaches back four
 *   binary                   every n ≥ 1 is a sum of distinct powers of 2: the step reaches back to about n/2
 *   blanks-change            chunks of 3 and 7: the last impossible total, a base case, the count, which case the step uses
 *   well-ordering            every nonempty set of naturals has a least element; ℤ and ℚ⁺ do not; why loops terminate
 *   smallest-counterexample  every n ≥ 2 has a prime divisor, by a least counterexample (s.proof)
 *   equivalent               ordinary, strong and well-ordering prove each other; when to use which
 *   wo-change                for coin values a, b: the smallest N from which every amount can be paid, with base cases (generate)
 *   explain-strong           ordinary vs strong induction, and how to count base cases
 *   recap                    the three tools and the base-case rule
 */
import { C, FILL } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

function expect(cond, msg) {
  if (!cond) throw new Error(`strong-induction data check failed: ${msg}`);
}
const range = (a, b) => (b < a ? [] : Array.from({ length: b - a + 1 }, (_, i) => a + i));
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

// one-step-short, bound-proof: a_1 = 1, a_2 = 3, a_n = a_{n-1} + 2 a_{n-2}
const SEQ_N = 7;
const SEQ = [1, 3];
while (SEQ.length < 30) SEQ.push(SEQ.at(-1) + 2 * SEQ.at(-2));
const seq = (n) => SEQ[n - 1];
expect(SEQ.every((v, i) => v < 2 ** (i + 1)), 'a_n < 2^n');
expect(seq(3) === 5 && seq(4) === 11, 'terms named in narration');

// try-base-count: the step proves P(k + 1) from P(k) and P(k − 2), cases start at 0
const LOOKBACK = 3; // k + 1 − (k − 2)
const FIRST = 0;
const BASE_COUNT = LOOKBACK; // the step needs k − 2 ≥ FIRST, so it first produces FIRST + 3
const BASE_LIST = range(FIRST, FIRST + BASE_COUNT - 1);
const BC_CHOICES = [
  { id: 'a', label: 'One: $P(0)$', count: 1 },
  { id: 'b', label: 'Two: $P(0)$ and $P(1)$', count: 2 },
  { id: 'c', label: 'Three: $P(0)$, $P(1)$ and $P(2)$', count: 3 },
  { id: 'd', label: 'None: strong induction assumes every earlier case', count: 0 },
];
const BC_ANSWER = BC_CHOICES.find((c) => c.count === BASE_COUNT).id;

// change making: which totals are sums of a's and b's
function rep(n, a, b) {
  for (let y = 0; y * b <= n; y++) if ((n - y * b) % a === 0) return [(n - y * b) / a, y];
  return null;
}
function changeData(a, b) {
  const bad = range(1, a * b).filter((n) => !rep(n, a, b));
  const N = (bad.at(-1) ?? 0) + 1;
  const bases = range(N, N + a - 1).map((n) => ({ n, r: rep(n, a, b) }));
  return { a, b, N, last: N - 1, bases };
}
const repTex = (n, [x, y], a, b) => {
  const parts = [...Array(x).fill(String(a)), ...Array(y).fill(String(b))];
  return `${n} = ${parts.join(' + ')}`;
};
const CH = changeData(4, 5);
expect(CH.N === 12 && CH.bases.length === 4, 'chunks of 4 and 5 start at 12 with four base cases');
const CH_ROW = range(1, 19);

// binary: halving chain of 45
const BIN_N = 45;
const halvings = (n) => {
  const out = [];
  for (let m = n; m > 1; m = Math.floor(m / 2)) out.push({ m, h: Math.floor(m / 2), r: m % 2 });
  return out;
};
const BIN_CHAIN = halvings(BIN_N);
const BIN_POWERS = range(0, 10).filter((i) => (BIN_N >> i) & 1).reverse();
expect(BIN_POWERS.reduce((acc, i) => acc + 2 ** i, 0) === BIN_N, 'binary of 45');
const BIN_BITS = BIN_N.toString(2);

// blanks-change: chunks of 3 and 7
const B37 = changeData(3, 7);
const B37_MID = B37.bases[1];
const STEP_CHIPS = ['k', 'k - 1', 'k - 2', 'k - 3'];
const STEP_ANSWER = `k - ${B37.a - 1}`;
expect(STEP_CHIPS.includes(STEP_ANSWER), 'step chip present');

// well-ordering
const WO_SET = [3, 6, 8, 11];
const WO_MIN = Math.min(...WO_SET);
expect(WO_MIN === 3, 'least element named in narration');

// wo-change workout
function changeItem({ a, b }) {
  const d = changeData(a, b);
  const list = d.bases.map((x) => `$${repTex(x.n, x.r, a, b)}$`).join(', ');
  return {
    prompt: `A game sells tokens only in packs of $${a}$ and packs of $${b}$. What is the smallest $N$ such that **every** amount of tokens $n \\ge N$ can be bought exactly? Then write a strong induction proof for that $N$: list your base cases and the inductive step.`,
    answer: { type: 'number', value: String(d.N) },
    hints: [
      `List the amounts $1, 2, 3, \\dots$ that can be bought and find the last one that cannot. Once you find $${a}$ buyable amounts in a row, every larger amount is buyable: keep adding packs of $${a}$.`,
      `The step uses $P(k + 1 - ${a})$, so it reaches back $${a}$ places: you need $${a}$ base cases in a row.`,
    ],
    solution: [
      `The amounts that cannot be bought are ${range(1, d.last).filter((n) => !rep(n, a, b)).map((n) => `$${n}$`).join(', ')}. The last is $${d.last}$, so $N = ${d.N}$.`,
      `**Base cases** ($${a}$ of them, because the step reaches back $${a}$): ${list}.`,
      `**Inductive step.** Let $k \\ge ${d.N + a - 1}$ and assume every amount $j$ with $${d.N} \\le j \\le k$ can be bought. Then $${d.N} \\le k + 1 - ${a} \\le k$, so $k + 1 - ${a}$ can be bought; add one pack of $${a}$ to buy $k + 1$.`,
      `By strong induction every amount $n \\ge ${d.N}$ can be bought, and $${d.last}$ cannot, so $${d.N}$ is the smallest such $N$.`,
    ],
  };
}
const CHANGE_FIXED = { a: 3, b: 5 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const showAll = (s, mobs, opts = { shift: [0, 0] }) => s.all(...mobs.map((m) => m.fadeIn(opts)));
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const theorem = (s, str) => s.text(str, { x: 480, y: 50, size: 30, visible: false });
const proofBox = (s, y = 92) => s.proof({ y, width: 900, height: 565 - y, size: 30 });

// ---------------------------------------------------------------- lecture

export default {
  id: 'strong-induction',
  title: 'Strong induction and well-ordering',
  goals: [
    'Recognise when an inductive step needs more than the case just before',
    'Write strong induction proofs and decide how many base cases they need',
    'State the well-ordering principle and prove claims with a least counterexample',
    'See why ordinary induction, strong induction and well-ordering are equivalent',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'one-step-short',
      title: 'When one step back is not enough',
      scene(s) {
        const def = tc(s, 'a_1 = 1, \\quad a_2 = 3, \\quad a_n = a_{n-1} + 2\\,a_{n-2} \\ \\ (n \\ge 3)', 480, 75);
        const cx = (i) => 270 + 90 * i;
        const labs = ['n', 'a_n', '2^n'].map((t, r) => tc(s, t, 140, 160 + 52 * r, { size: 32 }));
        const ns = range(1, SEQ_N).map((n, i) => tc(s, String(n), cx(i), 160, { size: 32, color: C.muted }));
        const as = range(1, SEQ_N).map((n, i) => tc(s, String(seq(n)), cx(i), 212, { size: 32, color: C.blue }));
        const ps = range(1, SEQ_N).map((n, i) => tc(s, String(2 ** n), cx(i), 264, { size: 32, color: C.red }));
        const claim = tc(s, '\\text{Claim: } a_n < 2^n \\text{ for every } n \\ge 1', 480, 335, { color: C.green });
        const step = tc(s, 'a_{k+1} = \\part{a}{a_k} + 2\\,\\part{b}{a_{k-1}}', 480, 420, { size: 40 });
        const have = note(s, 'from $P(k)$', 70, 420, { color: C.green });
        const need = note(s, 'not from $P(k)$', 660, 420, { color: C.yellow });
        const fix = note(s, 'Strong induction: assume every earlier case, not just the last.', 480, 515, { anchor: [0.5, 0.5], align: 'center', color: C.blue, size: 32 });
        return { def, labs, ns, as, ps, claim, step, have, need, fix };
      },
      steps: [
        {
          say: 'Here is a sequence that looks back two steps. The first term is one, the second is three, and each later term is the one before plus twice the one before that.',
          do: async (s, o) => {
            await o.def.write();
            await showAll(s, [o.labs[0], o.labs[1]]);
            await s.stagger(o.ns.map((m, i) => () => showAll(s, [m, o.as[i]])), 160);
          },
        },
        {
          say: 'Put powers of two underneath. Every term so far sits below them, so claim: $a_n < 2^n${a sub n is less than two to the n} for every $n${n} at least one.',
          do: async (s, o) => {
            await o.labs[2].fadeIn({ shift: [0, 0] });
            await s.stagger(o.ps.map((m) => () => m.fadeIn({ shift: [0, 0] })), 120);
            await o.claim.write();
          },
        },
        {
          say: 'Try ordinary induction. To bound $a_{k+1}${a sub k plus one}, the hypothesis $P(k)${P of k} bounds $a_k${a sub k}, but the formula also needs a bound on $a_{k-1}${a sub k minus one}, and $P(k)${P of k} says nothing about it.',
          do: async (s, o) => {
            await o.step.write();
            o.step.color('a', C.green);
            await o.have.fadeIn();
            await s.all(s.ring([o.step, 'b'], { color: 'yellow' }), o.need.fadeIn());
          },
        },
        {
          say: 'One step back is not enough. Strong induction lets the step assume every earlier case, not just the last one.',
          do: (s, o) => o.fix.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'strong-principle',
      title: 'The principle of strong induction',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Strong induction',
          x: 480,
          y: 140,
          width: 880,
          body: 'If $\\part{base}{P(b), \\dots, P(b + j)}$ are true, and for every $k \\ge b + j$, $\\part{hyp}{P(b), \\dots, P(k)}$ together imply $P(k+1)$, then $P(n)$ is true for every integer $n \\ge b$.',
          visible: false,
        });
        const d = s.dominoes({ x: 480, y: 345, n: 7, h: 100, start: 1, visible: false });
        const q = note(s, 'ordinary induction on $Q(n)$: $P(b) \\land P(b+1) \\land \\dots \\land P(n)$', 480, 535, { anchor: [0.5, 0.5], align: 'center', color: C.teal });
        return { card, d, q };
      },
      steps: [
        {
          say: 'Strong induction changes only the hypothesis. To prove $P(k+1)${P of k plus one}, you may assume all of $P(b)${P of b} through $P(k)${P of k}, and the base may be several cases.',
          do: async (s, o) => {
            await o.card.reveal();
            await s.ring([o.card, 'hyp'], { color: 'blue' });
          },
        },
        {
          say: 'In the picture, the first few dominoes are pushed by hand. Those are the base cases.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await o.d.push(0);
            await o.d.push(1);
            await s.ring([o.card, 'base'], { color: 'green' });
          },
        },
        {
          say: 'After them, each domino falls because the whole row behind it has fallen, not only its neighbour.',
          do: (s, o) => o.d.topple(1),
        },
        {
          say: 'Strong induction proves nothing new. Let $Q(n)${Q of n} say that every case from $b${b} to $n${n} holds; ordinary induction on $Q${Q} is exactly strong induction on $P${P}.',
          do: (s, o) => o.q.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'bound-proof',
      title: 'The bound, proved',
      scene(s) {
        const thm = theorem(s, 'Theorem. If $a_1 = 1$, $a_2 = 3$, $a_n = a_{n-1} + 2a_{n-2}$, then $a_n < 2^n$.');
        const p = proofBox(s);
        return { thm, p };
      },
      steps: [
        {
          say: 'The step will use two earlier cases, so prove two base cases directly: $a_1${a sub one} is one, below two, and $a_2${a sub two} is three, below four.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('$a_1 = 1 < 2^1$ and $a_2 = 3 < 2^2$.', { why: 'base cases' });
          },
        },
        {
          say: 'Now take $k${k} at least two and assume the bound for every index from one up to $k${k}. That is the strong hypothesis.',
          do: async (s, o) => {
            o.hyp = o.p.add('Let $k \\ge 2$ and assume $a_j < 2^j$ for every $j$ with $1 \\le j \\le k$.', { kind: 'assume', why: 'strong hypothesis' });
            await o.hyp;
          },
        },
        {
          say: 'Apply the recurrence, then the hypothesis twice: once for $a_k${a sub k}, once for $a_{k-1}${a sub k minus one}. Twice $2^{k-1}${two to the k minus one} is $2^k${two to the k}, and two of those make $2^{k+1}${two to the k plus one}.',
          do: async (s, o) => {
            await o.p.add('a_{k+1} = a_k + 2\\,a_{k-1}', { tex: true, why: 'recurrence, $k + 1 \\ge 3$' });
            await o.p.add('< 2^k + 2 \\cdot 2^{k-1} = 2^k + 2^k = 2^{k+1}', { tex: true, why: 'hypothesis, $j = k$ and $j = k - 1$' });
            await o.p.add('So $a_{k+1} < 2^{k+1}$. By strong induction, $a_n < 2^n$ for all $n \\ge 1$.', { kind: 'conclude', why: 'strong induction' });
            await o.p.qed();
          },
        },
        {
          say: 'Why exactly two base cases? The step needs $k - 1${k minus one} to be at least one, so it only starts at $k = 2${k equals two} and first produces $a_3${a sub three}. Cases one and two must be proved by hand.',
          do: async (s, o) => {
            await o.p.highlight(o.hyp, 'yellow');
            await o.p.note(o.hyp, '$k \\ge 2$ keeps $k - 1 \\ge 1$: the step first proves $a_3$');
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-base-count',
      kind: 'try',
      title: 'How many base cases?',
      say: 'Count how far back the step reaches.',
      prompt: 'A statement $P(n)$ is claimed for every $n \\ge 0$. The inductive step proves $P(k+1)$ using $P(k)$ and $P(k-2)$, so it is valid only when $k - 2 \\ge 0$. Which base cases must the proof check directly?',
      answer: { type: 'choice', value: BC_ANSWER },
      choices: BC_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          a: 'With only $P(0)$, the first step would have to prove $P(1)$ from $P(-2)$, which is not a case at all.',
          b: 'The step can first run at $k = 2$, proving $P(3)$; nothing proves $P(2)$.',
          c: `Yes: the step needs $k \\ge 2$, so it first proves $P(3)$. Cases ${BASE_LIST.map((n) => `$${n}$`).join(', ')} come before it and must be checked by hand.`,
          d: 'The strong hypothesis is about cases already proved. With no base cases, nothing is ever proved.',
        }[c.id],
      })),
      hint: 'Find the smallest $k$ for which the step is valid. Which case does that step prove, and which come before it?',
      solution: [
        'The step uses $P(k - 2)$, so it needs $k - 2 \\ge 0$, that is $k \\ge 2$. Its first use proves $P(3)$.',
        `So $P(0)$, $P(1)$ and $P(2)$ are never produced by the step: all ${BASE_COUNT} must be base cases. In general, a step that reaches back $r$ places needs $r$ consecutive base cases.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'making-change',
      title: 'Chunks of four and five',
      scene(s) {
        const cx = (n) => 60 + 44 * (n - 1);
        const nums = CH_ROW.map((n) => tc(s, String(n), cx(n), 150, { size: 30, color: rep(n, CH.a, CH.b) ? C.green : C.red }));
        const intro = note(s, 'totals made from chunks of size $4$ and $5$:', 60, 68, { color: C.ink });
        const bases = CH.bases.map((x, i) => tc(s, repTex(x.n, x.r, CH.a, CH.b), 260 + 440 * (i % 2), 235 + 55 * Math.floor(i / 2), { size: 32, color: C.blue }));
        const arcs = CH.bases.map((x) => {
          const x1 = cx(x.n);
          const x2 = cx(x.n + CH.a);
          return s.path(`M ${x1} 128 Q ${(x1 + x2) / 2} 80 ${x2} 128`, { color: C.yellow, width: 3, visible: false });
        });
        const step = tc(s, 'k + 1 = (k + 1 - 4) + 4, \\qquad 12 \\le k - 3 \\le k', 480, 365, { size: 34 });
        const stepNote = note(s, 'for $k \\ge 15$: the strong hypothesis covers $k - 3$', 480, 420, { anchor: [0.5, 0.5], align: 'center' });
        const rule = note(s, 'The step reaches back 4, so it needs 4 base cases in a row.', 480, 510, { anchor: [0.5, 0.5], align: 'center', color: C.yellow, size: 32 });
        return { nums, intro, bases, arcs, step, stepNote, rule };
      },
      steps: [
        {
          say: 'A storage system hands out chunks of size four and five. Which totals can it fill exactly? Color them: eleven is the last total that cannot be made.',
          do: async (s, o) => {
            await o.intro.fadeIn();
            await s.stagger(o.nums.map((m) => () => m.fadeIn({ shift: [0, 0] })), 90);
          },
        },
        {
          say: 'Claim: every total of at least twelve can be made. Prove four base cases directly: twelve, thirteen, fourteen and fifteen.',
          do: (s, o) => s.stagger(o.bases.map((m) => () => m.write()), 400),
        },
        {
          say: 'For the step, take $k${k} at least fifteen and assume every total from twelve up to $k${k} can be made. Then $k + 1 - 4${k plus one minus four} lies in that range, so make it, and add one chunk of four.',
          do: async (s, o) => {
            await o.step.write();
            await o.stepNote.fadeIn();
          },
        },
        {
          say: 'Each total leans on the one four places back, so the step needs four base cases in a row. With fewer, the first step would land on a case nobody proved.',
          do: async (s, o) => {
            await s.stagger(o.arcs.map((a) => () => a.fadeIn({ shift: [0, 0] })), 250);
            await o.rule.fadeIn();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'binary',
      title: 'Every number has a binary form',
      scene(s) {
        const chain = BIN_CHAIN.map((c, i) => tl(s, `${c.m} = 2 \\cdot ${c.h}${c.r ? ' + 1' : ''}`, 90, 100 + 52 * i, { size: 32, color: c.r ? C.blue : C.ink }));
        const last = tl(s, '1 = 2^0', 90, 100 + 52 * BIN_CHAIN.length, { size: 32, color: C.green });
        const sum = tl(s, `${BIN_N} = ${BIN_POWERS.map((i) => `2^${i}`).join(' + ')} = ${BIN_BITS}_2`, 325, 160, { size: 34, color: C.green });
        const reach = note(s, 'each line leans on the next one down: about half its size, not $n - 1$', 380, 250, { width: 520 });
        const base = tl(s, '\\text{Base: } 1 = 2^0', 80, 90);
        const hyp = note(s, 'Assume every $j$ with $1 \\le j \\le k$ is a sum of distinct powers of $2$.', 80, 180, { width: 840, color: C.blue });
        const even = tl(s, 'k + 1 = 2m: \\ \\text{double each power of } m', 80, 265);
        const odd = tl(s, 'k + 1 = 2m + 1: \\ \\text{double, then add } 2^0', 80, 340);
        const why = note(s, 'Doubling keeps the powers distinct, and doubled powers are all at least $2^1$, so $2^0$ is new.', 80, 410, { width: 840 });
        const strong = note(s, 'Here $1 \\le m \\le k$, but $m$ is about half of $k + 1$: only the strong hypothesis covers it.', 80, 500, { width: 840, color: C.yellow });
        return { chain, last, sum, reach, base, hyp, even, odd, why, strong };
      },
      steps: [
        {
          say: 'Write forty five in binary by halving: forty five is twice twenty two plus one, twenty two is twice eleven, and so on down to one.',
          do: (s, o) => s.stagger([...o.chain, o.last].map((m) => () => m.write()), 350),
        },
        {
          say: 'Reading the remainders gives forty five as a sum of distinct powers of two. Notice that each line uses the number half its size, not the number just below.',
          do: async (s, o) => {
            await o.sum.write();
            await o.reach.fadeIn();
          },
        },
        {
          say: 'Claim: every $n${n} at least one is a sum of distinct powers of two. The base case is one equals $2^0${two to the zero}. Assume it for every $j${j} from one to $k${k}, then split on whether $k + 1${k plus one} is even or odd.',
          do: async (s, o) => {
            await s.all(...[...o.chain, o.last, o.sum, o.reach].map((m) => m.fadeOut()));
            await o.base.write();
            await o.hyp.fadeIn();
            await o.even.write();
            await o.odd.write();
          },
        },
        {
          say: 'Doubling the powers of $m${m} keeps them distinct, and adds no $2^0${two to the zero}, so the odd case can add one. The catch: $m${m} is about half of $k + 1${k plus one}, so only the strong hypothesis covers it.',
          do: async (s, o) => {
            await o.why.fadeIn();
            await o.strong.fadeIn();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-change',
      kind: 'blanks',
      title: 'Chunks of three and seven',
      say: 'Same question, new chunk sizes. Work it out on paper first.',
      prompt: `Chunks come in sizes $${B37.a}$ and $${B37.b}$. Fill in the facts a strong induction proof needs for the claim "every total $n \\ge N$ can be made".`,
      lines: [
        ['\\text{largest total that cannot be made: }', { id: 'last', answer: { type: 'number', value: String(B37.last) }, hint: 'List the totals you can make: $3, 6, 7, 9, 10, \\dots$' }],
        [`${B37_MID.n} = `, { id: 'x', answer: { type: 'number', value: String(B37_MID.r[0]) } }, `{} \\cdot ${B37.a} + {}`, { id: 'y', answer: { type: 'number', value: String(B37_MID.r[1]) } }, `{} \\cdot ${B37.b}`],
        ['\\text{number of base cases: }', { id: 'count', answer: { type: 'number', value: String(B37.bases.length) }, hint: 'How far back does the step reach?' }],
        ['P(k+1) \\text{ follows from } P(', { id: 'from', chips: STEP_CHIPS, answer: STEP_ANSWER, hint: `Remove one chunk of size $${B37.a}$ from $k + 1$.` }, ')'],
      ],
      solution: [
        `The totals that cannot be made are ${range(1, B37.last).filter((n) => !rep(n, B37.a, B37.b)).map((n) => `$${n}$`).join(', ')}, so $N = ${B37.N}$.`,
        `Base cases: ${B37.bases.map((x) => `$${repTex(x.n, x.r, B37.a, B37.b)}$`).join(', ')}. In particular $${B37_MID.n} = ${B37_MID.r[0]} \\cdot ${B37.a} + ${B37_MID.r[1]} \\cdot ${B37.b}$.`,
        `Step: for $k \\ge ${B37.N + B37.a - 1}$, $k + 1 = (k - ${B37.a - 1}) + ${B37.a}$ with $${B37.N} \\le k - ${B37.a - 1} \\le k$. It reaches back $${B37.a}$ places, so it needs $${B37.bases.length}$ base cases.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'well-ordering',
      title: 'Every set of naturals has a least element',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Well-ordering principle',
          x: 480,
          y: 96,
          width: 880,
          body: 'Every **nonempty** set of nonnegative integers has a **least element**.',
          visible: false,
        });
        const nl = s.numberLine({ x: 480, y: 220, width: 800, range: [0, 12], ticks: 1, size: 30, visible: false });
        const setLab = note(s, `$S = \\{${WO_SET.join(', ')}, \\dots\\}$`, 70, 310, { color: C.blue });
        const zNote = tl(s, '\\mathbb{Z}:\\ \\dots < -2 < -1 < 0 \\quad \\text{no least element}', 70, 368, { size: 32, color: C.red });
        const qNote = tl(s, '\\mathbb{Q}^+:\\ x > \\frac{x}{2} > \\frac{x}{4} > \\dots \\quad \\text{no least element}', 70, 432, { size: 32, color: C.red });
        const code = s.code('while (n > 0) {\n  n -= d;   // d >= 1\n}', { lang: 'c', x: 70, y: 495, size: 30, anchor: [0, 0.5], visible: false });
        const loop = note(s, 'the values of $n$ form a set of naturals: its least element ends the loop', 470, 500, { width: 440, color: C.green });
        return { card, nl, setLab, zNote, qNote, code, loop };
      },
      steps: [
        {
          say: 'Here is a principle that sounds obvious. Every nonempty set of nonnegative integers has a least element.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Pick any such set, even an infinite one, and there is a smallest member. Here it is three.',
          do: async (s, o) => {
            await o.nl.fadeIn({ shift: [0, 0] });
            o.pts = WO_SET.map((v) => o.nl.point(v, { color: 'blue' }));
            await Promise.all(o.pts);
            await o.setLab.fadeIn();
            await o.nl.point(WO_MIN, { color: 'green', label: '\\min' });
          },
        },
        {
          say: 'It fails for other sets. The integers have no least element, and neither do the positive rationals: half of any one is smaller.',
          do: async (s, o) => {
            await o.zNote.write();
            await o.qNote.write();
          },
        },
        {
          say: 'Programmers use it to show loops stop. If a counter in the natural numbers drops on every pass, its values have a least element, and the loop cannot run past it.',
          do: async (s, o) => {
            await s.all(o.zNote.fadeOut(), o.qNote.fadeOut());
            await o.code.fadeIn({ shift: [0, 0] });
            await o.loop.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'smallest-counterexample',
      title: 'Proof by a least counterexample',
      scene(s) {
        const thm = theorem(s, 'Theorem. Every integer $n \\ge 2$ has a prime divisor.');
        const p = proofBox(s);
        return { thm, p };
      },
      steps: [
        {
          say: 'Well-ordering gives a style of proof. Suppose the claim fails somewhere; then the failures form a nonempty set of naturals, so there is a least one.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('Suppose some integer $n \\ge 2$ has no prime divisor.', { kind: 'assume', why: 'for contradiction' });
            await o.p.add('Let $m$ be the least such integer.', { why: 'well-ordering' });
          },
        },
        {
          say: 'This $m${m} cannot be prime, because a prime divides itself. So it factors as $a${a} times $b${b}, with $a${a} strictly between one and $m${m}.',
          do: async (s, o) => {
            await o.p.add('$m$ is not prime, since a prime divides itself.', { why: '$m$ has no prime divisor' });
            await o.p.add('So $m = ab$ with $1 < a < m$.', { why: 'definition of composite' });
          },
        },
        {
          say: 'Now $a${a} is a smaller integer, at least two. Since $m${m} was the least failure, $a${a} does have a prime divisor $p${p}, and $p${p} then divides $m${m} too. That contradicts the choice of $m${m}.',
          do: async (s, o) => {
            await o.p.add('$2 \\le a < m$, so $a$ has a prime divisor $p$.', { why: '$m$ is least' });
            await o.p.add('$p \\mid a$ and $a \\mid m$, so $p \\mid m$.', { kind: 'contradiction', why: 'transitivity of $\\mid$' });
          },
        },
        {
          say: 'So no counterexample exists. The pattern: take the least counterexample and build a smaller one.',
          do: async (s, o) => {
            await o.p.add('Every integer $n \\ge 2$ has a prime divisor.', { kind: 'conclude', why: 'contradiction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'equivalent',
      title: 'Three tools, one idea',
      scene(s) {
        const xs = [170, 480, 790];
        const panels = [
          { title: 'induction', tex: 'P(k) \\Rightarrow P(k+1)', color: C.blue, use: 'step needs only the case before' },
          { title: 'strong induction', tex: 'P(b..k) \\Rightarrow P(k+1)', color: C.teal, use: 'step reaches further back' },
          { title: 'well-ordering', tex: '\\text{a least element}', color: C.purple, use: 'argue from a least counterexample' },
        ].map((p, i) => ({
          box: s.rect(xs[i] - 130, 110, 260, 160, { radius: 12, color: p.color, width: 3, fill: FILL[['blue', 'teal', 'purple'][i]], visible: false }),
          title: s.text(p.title, { x: xs[i], y: 150, size: 30, color: p.color, visible: false }),
          tex: tc(s, p.tex, xs[i], 220, { size: 30 }),
          use: s.text(p.use, { x: xs[i], y: 485, size: 30, width: 260, align: 'center', color: C.ink, visible: false }),
        }));
        const a12 = s.arrow(304, 190, 346, 190, { color: C.ink, width: 3, visible: false });
        const q = note(s, 'strong from ordinary: induct on $Q(n) = P(b) \\land \\dots \\land P(n)$', 480, 330, { anchor: [0.5, 0.5], align: 'center', color: C.teal });
        const w = note(s, 'ordinary from well-ordering: a least failing $n$ contradicts the step', 480, 385, { anchor: [0.5, 0.5], align: 'center', color: C.purple });
        return { panels, a12, q, w };
      },
      steps: [
        {
          say: 'Ordinary induction, strong induction and well-ordering look different, but each one can be proved from the others.',
          do: (s, o) => s.stagger(o.panels.map((p) => () => showAll(s, [p.box, p.title, p.tex])), 350),
        },
        {
          say: 'Strong induction from ordinary: run ordinary induction on $Q(n)${Q of n}, the statement that every case up to $n${n} holds.',
          do: async (s, o) => {
            await o.a12.draw();
            await o.q.fadeIn();
          },
        },
        {
          say: 'Induction from well-ordering: if some case failed, take the least failing $n${n}. It is not the base case, so $n - 1${n minus one} holds, and the step forces $n${n} to hold too.',
          do: (s, o) => o.w.fadeIn(),
        },
        {
          say: 'So choose by convenience. One step back: ordinary induction. Further back: strong induction. A smallest bad case: well-ordering.',
          do: (s, o) => s.stagger(o.panels.map((p) => () => p.use.fadeIn({ shift: [0, 8] })), 300),
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-change',
      kind: 'workout',
      title: 'Which amounts can be bought?',
      say: 'Grab paper. Find the threshold first, then prove it with the right number of base cases.',
      ...changeItem(CHANGE_FIXED),
      generate(rand) {
        for (let tries = 0; tries < 50; tries++) {
          const a = rand.int(3, 5);
          const b = rand.int(a + 1, a + 5);
          const taken = (a === 4 && b === 5) || (a === 3 && b === 7);
          if (gcd(a, b) === 1 && !taken) return changeItem({ a, b });
        }
        return changeItem(CHANGE_FIXED);
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-strong',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the difference into your own words.',
      prompt: 'Explain how strong induction differs from ordinary induction, when you would reach for it, and how you decide how many base cases a strong induction proof needs.',
      points: [
        'Ordinary induction assumes only $P(k)$; strong induction assumes all of $P(b), \\dots, P(k)$ to prove $P(k+1)$.',
        'Use it when the step needs an earlier case than $k$: a recurrence that looks back two terms, a total minus a chunk, or roughly half of $n$.',
        'If the step reaches back $r$ places, it only becomes valid once those cases exist, so the first $r$ cases must be base cases, checked directly.',
        'Strong induction proves nothing ordinary induction cannot: it is ordinary induction on "every case up to $n$ holds".',
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Strong induction: assume $P(b), \\dots, P(k)$ to prove $P(k+1)$.', 95),
          recapItem(s, '• A step that reaches back $r$ places needs $r$ base cases in a row.', 180),
          recapItem(s, '• Well-ordering: every nonempty set of naturals has a least element; argue from a least counterexample.', 265),
          recapItem(s, '• All three tools are equivalent: pick the one that fits the step.', 375),
          recapItem(s, 'Next: loop invariants, induction applied to programs.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Strong induction assumes every case from the base up to $k${k} to prove the case $k + 1${k plus one}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A step that reaches back $r${r} places needs $r${r} base cases in a row, proved directly.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Well-ordering says every nonempty set of naturals has a least element, which gives proofs by a least counterexample. All three tools are equivalent, so pick the one that fits.',
          do: (s, o) => s.all(o.items[2].fadeIn({ shift: [-16, 0] }), o.items[3].fadeIn({ shift: [-16, 0] })),
        },
        {
          say: 'Next time: loop invariants, where induction proves that programs do what they claim.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
