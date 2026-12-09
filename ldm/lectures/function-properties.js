/**
 * Lecture 20 · One-to-one, onto and bijections (ldm/PLAN.md). CSE 2400 schedule: Oct 1.
 *
 * Beat design:
 *   one-to-one          accounts → user IDs: no shared ID; the definition and its contrapositive; a clash breaks it
 *   onto                build jobs → CI runners: every runner busy; ∀y ∃x f(x) = y, range = codomain; an idle runner
 *   bijection           hosts ↔ addresses: both at once, a one-to-one correspondence; finite sides have equal size
 *   try-classify        classify an arrow diagram on equal-size sets (one collision forces a miss: neither)
 *   sizes               5 → 3 must collide, 3 → 5 must miss: |X| ≤ |Y| for one-to-one, |X| ≥ |Y| for onto
 *   prove-injective     f(n) = 3n + 7 on ℤ: assume f(a) = f(b), conclude a = b (two-column proof)
 *   prove-onto          the same formula misses 8 on ℤ, but on ℝ solve f(x) = y for x and check: a bijection
 *   blanks-preimage     solve g(x) = y for given targets, then pick the general preimage formula
 *   disprove            n² on ℤ fails both by counterexample; string length is onto but not one-to-one
 *   domain-matters      x² with four domain/target choices: neither, one-to-one, onto, bijection (computed)
 *   try-select          select the functions ℕ → ℕ that are onto but not one-to-one (checked on samples)
 *   wo-mod-map          f(x) = (ax + b) mod n: count the target elements the range misses (generate)
 *   explain-proofs      how to prove and how to disprove each property
 *   recap               the four ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- data (pure)

const idx = (n) => Array.from({ length: n }, (_, i) => i);
const toArrows = (of) => of.map((j, i) => [i, j]);
/** Codomain indices hit by some arrow (sorted, distinct). */
const hits = (arrows) => [...new Set(arrows.map(([, j]) => j))].sort((a, b) => a - b);
const isInj = (arrows) => hits(arrows).length === arrows.length;
const isOnto = (m, arrows) => hits(arrows).length === m;
const shared = (arrows) => hits(arrows).filter((j) => arrows.filter(([, k]) => k === j).length > 1);
const missed = (m, arrows) => idx(m).filter((j) => !arrows.some(([, k]) => k === j));
const texList = (xs) => `\\{${xs.join(', ')}\\}`;
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const mod = (a, n) => ((a % n) + n) % n;

// one-to-one: accounts → user IDs
const USERS = ['u_1', 'u_2', 'u_3', 'u_4'];
const IDS = ['101', '102', '103', '104', '105'];
const ID_OF = [2, 0, 4, 1];
const INJ_ARROWS = toArrows(ID_OF);
const CLASH_FROM = 3; // u_4 gets u_3's ID
const CLASH_OLD = ID_OF[CLASH_FROM];
const CLASH_NEW = ID_OF[2];
const CLASH_ARROWS = INJ_ARROWS.map(([i, j]) => [i, i === CLASH_FROM ? CLASH_NEW : j]);
const CLASH_SHARED = shared(CLASH_ARROWS);
const CLASH_IN = CLASH_ARROWS.filter(([, j]) => CLASH_SHARED.includes(j)).map(([i]) => USERS[i]);

// onto: build jobs → CI runners
const JOBS = ['j_1', 'j_2', 'j_3', 'j_4', 'j_5'];
const RUNNERS = ['r_1', 'r_2', 'r_3'];
const RUN_OF = [1, 0, 2, 0, 1];
const ONTO_ARROWS = toArrows(RUN_OF);
const MOVE_JOB = RUN_OF.findIndex((j) => RUN_OF.filter((k) => k === j).length === 1);
const MOVE_OLD = RUN_OF[MOVE_JOB];
const MOVE_NEW = 1;
const MOVED_ARROWS = ONTO_ARROWS.map(([i, j]) => [i, i === MOVE_JOB ? MOVE_NEW : j]);
const IDLE = missed(RUNNERS.length, MOVED_ARROWS);

// bijection: hosts ↔ addresses
const HOSTS = ['h_1', 'h_2', 'h_3', 'h_4'];
const ADDRS = ['a_1', 'a_2', 'a_3', 'a_4'];
const BIJ_ARROWS = toArrows([2, 3, 0, 1]);
const BIJ_OK = isInj(BIJ_ARROWS) && isOnto(ADDRS.length, BIJ_ARROWS);

// try-classify
const XS = ['x_1', 'x_2', 'x_3', 'x_4'];
const YS = ['y_1', 'y_2', 'y_3', 'y_4'];
const TRY_ARROWS = toArrows([1, 3, 1, 0]);
const classify = (m, arrows) => {
  const inj = isInj(arrows);
  const onto = isOnto(m, arrows);
  return inj && onto ? 'c' : inj ? 'a' : onto ? 'b' : 'd';
};
const TRY_ANSWER = classify(YS.length, TRY_ARROWS);
const TRY_SHARED = shared(TRY_ARROWS).map((j) => YS[j]);
const TRY_MISSED = missed(YS.length, TRY_ARROWS).map((j) => YS[j]);

// sizes
const BIG = ['1', '2', '3', '4', '5'];
const SMALL = ['a', 'b', 'c'];
const SIZE_L = toArrows([0, 1, 2, 0, 1]);
const SIZE_R = toArrows([3, 0, 4]);

// prove-injective / prove-onto: f(n) = 3n + 7
const PA = 3;
const PB = 7;
const ONTO_MISS = idx(20).map((k) => PB + 1 + k).find((y) => mod(y - PB, PA) !== 0);
const lin = (a, b, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : a}${v}${b > 0 ? ` + ${b}` : b < 0 ? ` - ${-b}` : ''}`;
/** p/q in lowest terms with a positive denominator. */
const reduce = (p, q) => {
  const g = gcd(p, q) || 1;
  return q < 0 ? [-p / g, -q / g] : [p / g, q / g];
};
const fracTex = (p, q) => {
  const [n, d] = reduce(p, q);
  return d === 1 ? String(n) : `${n < 0 ? '-' : ''}\\tfrac{${Math.abs(n)}}{${d}}`;
};
const fracStr = (p, q) => {
  const [n, d] = reduce(p, q);
  return d === 1 ? String(n) : `${n}/${d}`;
};

// blanks-preimage: g(x) = 5x - 2 on ℝ
const GA = 5;
const GB = -2;
const PRE_Y = [13, 0, -12];
const PRE = PRE_Y.map((y) => ({ y, p: y - GB, q: GA }));

// disprove
const sq = (n) => n * n;
const SQ_W = 3;
const SQ_VAL = sq(SQ_W);
const SQ_COLLIDE = sq(-SQ_W) === SQ_VAL;
const SQ_MISS = idx(20).find((y) => y > 1 && !idx(20).some((n) => sq(n) === y));
const BITS = ['01', '10'];
const BITS_LEN = BITS[0].length;

// domain-matters: x² with different domains and targets, decided on samples
const SETS = {
  Z: { tex: '\\mathbb{Z}', ints: true, sample: idx(9).map((k) => k - 4) },
  N: { tex: '\\mathbb{N}', ints: true, sample: idx(9) },
  R: { tex: '\\mathbb{R}', ints: false, sample: [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2] },
  P: { tex: '[0, \\infty)', ints: false, sample: [0, 0.25, 0.5, 1, 2, 3] },
};
const hasRoot = (y, dom) => y >= 0 && (!dom.ints || Number.isInteger(Math.sqrt(y)));
const SQ_ROWS = [
  ['Z', 'Z'],
  ['N', 'N'],
  ['R', 'P'],
  ['P', 'P'],
].map(([d, t]) => {
  const dom = SETS[d];
  const imgs = dom.sample.map(sq);
  return {
    tex: `${dom.tex} \\to ${SETS[t].tex}`,
    inj: new Set(imgs).size === imgs.length,
    onto: SETS[t].sample.every((y) => hasRoot(y, dom)),
  };
});
const BIJ_ROW = SQ_ROWS.findIndex((r) => r.inj && r.onto);
const mark = (ok) => (ok ? '\\col{green}{\\checkmark}' : '\\col{red}{\\times}');

// try-select: ℕ → ℕ, onto but not one-to-one (checked on 0…60 hitting 0…20)
const SEL = [
  { id: 'a', label: '$s(n) = n + 1$', f: (n) => n + 1 },
  { id: 'b', label: '$h(n) = \\lfloor n / 2 \\rfloor$', f: (n) => Math.floor(n / 2) },
  { id: 'c', label: '$d(n) = 2n$', f: (n) => 2 * n },
  { id: 'd', label: '$t(n) = |n - 3|$', f: (n) => Math.abs(n - 3) },
  { id: 'e', label: '$m(n) = n \\bmod 4$', f: (n) => n % 4 },
].map((c) => {
  const imgs = idx(61).map(c.f);
  const collide = idx(61).find((n) => imgs.indexOf(imgs[n]) !== n);
  const miss = idx(21).find((y) => !imgs.includes(y));
  return { ...c, inj: collide === undefined, onto: miss === undefined, collide, partner: collide === undefined ? undefined : imgs.indexOf(imgs[collide]), miss };
});
const SEL_ANSWER = SEL.filter((c) => c.onto && !c.inj).map((c) => c.id);

// wo-mod-map: f(x) = (ax + b) mod n on {0, …, n − 1}
function modItem({ a, b, n }) {
  const xs = idx(n);
  const vals = xs.map((x) => mod(a * x + b, n));
  const range = [...new Set(vals)].sort((p, q) => p - q);
  const miss = xs.filter((y) => !range.includes(y));
  const g = gcd(a, n);
  const set = `\\{0, 1, \\dots, ${n - 1}\\}`;
  return {
    prompt: `Let $X = ${set}$ and $f: X \\to X$, $f(x) = (${a}x + ${b}) \\bmod ${n}$ (a simple hash). How many elements of the target are **not** in the range of $f$? Then decide whether $f$ is a bijection.`,
    answer: { type: 'number', value: String(miss.length) },
    hints: [
      `Make a table of $f(0), f(1), \\dots, f(${n - 1})$: multiply by $${a}$, add $${b}$, keep the remainder mod $${n}$.`,
      'Collect the distinct outputs. Domain and target have the same finite size, so one collision forces a missed value, and no collision means a bijection.',
    ],
    solution: [
      `The outputs are ${xs.map((x) => `$f(${x}) = ${vals[x]}$`).join(', ')}.`,
      `So the range is $${texList(range)}$, with $${range.length}$ of the $${n}$ elements.`,
      miss.length
        ? `Missed: $${texList(miss)}$, so the answer is $${miss.length}$. $f$ is neither onto nor one-to-one (outputs repeat), so it is not a bijection. The culprit: $${a}$ and $${n}$ share the factor $${g}$, so $${a}x$ only reaches multiples of $${g}$ before the shift.`
        : `Nothing is missed, so the answer is $0$: $f$ is onto, and since $X$ is finite and maps to itself, it is also one-to-one. A bijection. That happens because $${a}$ and $${n}$ share no factor.`,
    ],
  };
}
const MOD_FIXED = { a: 4, b: 3, n: 10 };

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });
const drawArrows = (s, d, arrows, gap = 300) => s.stagger(arrows.map(([i, j]) => () => d.addArrow(i, j)), gap);

// ---------------------------------------------------------------- lecture

export default {
  id: 'function-properties',
  title: 'One-to-one, onto and bijections',
  goals: [
    'Decide whether a function is one-to-one, onto, a bijection, or neither, from an arrow diagram or a formula',
    'Use the sizes of finite domain and target to rule properties in or out',
    'Prove one-to-one (assume $f(a) = f(b)$) and onto (solve $f(x) = y$), on infinite domains too',
    'Disprove either property with one concrete counterexample',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'one-to-one',
      title: 'One-to-one: no shared outputs',
      scene(s) {
        const d = s.mapDiagram({ x: 270, y: 310, domain: USERS, codomain: IDS, arrows: [], labels: ['A', 'I'], name: 'f', gap: 280, spacing: 66, visible: false });
        const head = note(s, 'one-to-one (injective)', 480, 120, { color: C.purple });
        const def = tl(s, 'x_1 \\neq x_2 \\Rightarrow f(x_1) \\neq f(x_2)', 480, 175);
        const cpL = note(s, 'contrapositive, used in proofs', 480, 245);
        const cp = tl(s, 'f(x_1) = f(x_2) \\Rightarrow x_1 = x_2', 480, 300, { color: C.blue });
        const bad = tl(s, `f(${CLASH_IN[0]}) = f(${CLASH_IN[1]}) = ${IDS[CLASH_NEW]}`, 480, 400, { color: C.red });
        const badL = note(s, 'two inputs, one output: not one-to-one', 480, 465, { width: 360, color: C.red });
        return { d, head, def, cpL, cp, bad, badL };
      },
      steps: [
        {
          say: 'Every account in a system gets a user ID. Draw four accounts on the left, five possible IDs on the right, and one arrow per account.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.d, INJ_ARROWS);
          },
        },
        {
          say: 'No two accounts share an ID: each ID has at most one arrow coming in. A function like this is called one-to-one, or injective.',
          do: async (s, o) => {
            await s.all(...hits(INJ_ARROWS).map((j) => o.d.highlightElement('cod', j, 'green')), o.head.fadeIn());
            await o.def.write();
          },
        },
        {
          say: 'Proofs usually use the contrapositive: if $f(x_1) = f(x_2)${f of x one equals f of x two}, then $x_1 = x_2${x one equals x two}. Equal outputs force equal inputs.',
          do: async (s, o) => {
            await o.cpL.fadeIn();
            await o.cp.write();
          },
        },
        {
          say: 'Now a careless scheme gives account four the same ID as account three. Two arrows land on one ID, so the function is not one-to-one.',
          do: async (s, o) => {
            await o.d.clear();
            await o.d.removeArrow(CLASH_FROM, CLASH_OLD);
            await o.d.addArrow(CLASH_FROM, CLASH_NEW);
            await o.d.showCollision();
            await s.all(o.bad.write(), o.badL.fadeIn());
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'onto',
      title: 'Onto: nothing missed',
      scene(s) {
        const d = s.mapDiagram({ x: 270, y: 310, domain: JOBS, codomain: RUNNERS, arrows: [], labels: ['J', 'R'], name: 'f', gap: 280, spacing: 66, visible: false });
        const head = note(s, 'onto (surjective)', 480, 120, { color: C.purple });
        const def = tl(s, '\\forall y \\in Y\\ \\exists x \\in X:\\ f(x) = y', 480, 175, { size: 30 });
        const rL = note(s, 'the range is the whole codomain', 480, 245);
        const r = tl(s, 'f(X) = Y', 480, 300, { color: C.blue });
        const bad = tl(s, `\\text{no } j \\text{ with } f(j) = ${RUNNERS[IDLE[0]]}`, 480, 400, { color: C.red });
        const badL = note(s, 'a missed element: not onto', 560, 465, { width: 360, color: C.red });
        return { d, head, def, rL, r, bad, badL };
      },
      steps: [
        {
          say: 'A build server sends each of five jobs to one of three runners. Some runners get two jobs, but every runner gets at least one.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.d, ONTO_ARROWS, 250);
            await s.all(...RUNNERS.map((_, j) => o.d.highlightElement('cod', j, 'green')));
          },
        },
        {
          say: 'A function that hits every element of its target is called onto, or surjective. For every $y${y} in $Y${Y} there is some $x${x} with $f(x) = y${f of x equals y}.',
          do: async (s, o) => {
            await o.head.fadeIn();
            await o.def.write();
          },
        },
        {
          say: 'Said another way, the range is the whole codomain.',
          do: async (s, o) => {
            await o.rL.fadeIn();
            await o.r.write();
          },
        },
        {
          say: 'Move job three over to runner two. Now runner three sits idle: nothing maps to it, so the function is no longer onto.',
          do: async (s, o) => {
            await o.d.clear();
            await o.d.removeArrow(MOVE_JOB, MOVE_OLD);
            await o.d.addArrow(MOVE_JOB, MOVE_NEW);
            await o.d.showMissed();
            await s.all(o.bad.write(), o.badL.fadeIn());
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'bijection',
      title: 'Bijections: both at once',
      scene(s) {
        const d = s.mapDiagram({ x: 270, y: 300, domain: HOSTS, codomain: ADDRS, arrows: [], labels: ['H', 'A'], name: 'f', gap: 280, spacing: 72, visible: false });
        const card = s.defCard({
          x: 705,
          y: 220,
          width: 400,
          body: 'A **bijection** is a function that is both one-to-one and onto: a **one-to-one correspondence** between $X$ and $Y$.',
          visible: false,
        });
        const size = tc(s, '|X| = |Y|', 705, 410, { size: 40, color: C.green });
        const sizeL = s.text('when X and Y are finite', { x: 705, y: 470, size: 30, color: C.muted, visible: false });
        return { d, card, size, sizeL };
      },
      steps: [
        {
          say: 'A router hands each of four hosts its own address, and every address is in use.',
          do: async (s, o) => {
            await o.d.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.d, BIJ_ARROWS);
          },
        },
        {
          say: 'Check both properties. No address has two arrows in, so it is one-to-one. Every address has an arrow in, so it is onto.',
          do: (s, o) => s.stagger(ADDRS.map((_, j) => () => o.d.highlightElement('cod', j, BIJ_OK ? 'green' : 'red')), 250),
        },
        {
          say: 'A function with both properties is a bijection, also called a one-to-one correspondence. It pairs every element on the left with exactly one element on the right.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'So when both sets are finite, a bijection forces them to have the same size.',
          do: async (s, o) => {
            await o.size.write();
            await o.sizeL.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-classify',
      kind: 'try',
      title: 'Read the diagram',
      say: 'Your turn. Look for shared targets and for missed targets.',
      prompt: 'The arrow diagram shows a function $f: X \\to Y$. Which description fits?',
      figure(s) {
        s.mapDiagram({ x: 480, y: 330, domain: XS, codomain: YS, arrows: TRY_ARROWS, labels: ['X', 'Y'], name: 'f', gap: 440, spacing: 100, size: 52 });
      },
      answer: { type: 'choice', value: TRY_ANSWER },
      choices: [
        { id: 'a', label: 'one-to-one, not onto' },
        { id: 'b', label: 'onto, not one-to-one' },
        { id: 'c', label: 'a bijection' },
        { id: 'd', label: 'neither one-to-one nor onto' },
      ].map((c) => ({
        ...c,
        why: {
          a: `Two arrows end at $${TRY_SHARED[0]}$, so $f$ is not one-to-one.`,
          b: `Nothing reaches $${TRY_MISSED[0]}$, so $f$ is not onto.`,
          c: 'A bijection needs both properties, and this diagram has a collision and a gap.',
          d: `Right: $${TRY_SHARED[0]}$ has two arrows in (not one-to-one) and $${TRY_MISSED[0]}$ has none (not onto).`,
        }[c.id],
      })),
      hint: 'Count the arrows arriving at each element on the right: two or more means a collision, zero means a miss.',
      solution: [
        `Arrows arriving: ${YS.map((y, j) => `$${y}$: ${TRY_ARROWS.filter(([, k]) => k === j).length}`).join(', ')}.`,
        `$${TRY_SHARED[0]}$ is hit twice, so $f$ is not one-to-one; $${TRY_MISSED[0]}$ is never hit, so $f$ is not onto.`,
        'With four inputs and four outputs, one collision uses up an output, so some output must be missed. On equal finite sets, one-to-one and onto stand or fall together.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'sizes',
      title: 'Sizes decide what is possible',
      scene(s) {
        const opts = { y: 255, gap: 200, spacing: 54, arrows: [], labels: ['X', 'Y'], visible: false };
        const left = s.mapDiagram({ ...opts, x: 245, domain: BIG, codomain: SMALL, name: 'f' });
        const right = s.mapDiagram({ ...opts, x: 715, domain: SMALL, codomain: BIG, name: 'g' });
        const lL = tc(s, '|X| > |Y|:\\ \\text{a collision}', 245, 470, { size: 32, color: C.red });
        const rL = tc(s, '|X| < |Y|:\\ \\text{a miss}', 715, 470, { size: 32, color: C.red });
        const rule = tc(s, '\\text{one-to-one} \\Rightarrow |X| \\le |Y|, \\qquad \\text{onto} \\Rightarrow |X| \\ge |Y|', 480, 535, { size: 32, color: C.blue });
        return { left, right, lL, rL, rule };
      },
      steps: [
        {
          say: 'Five inputs, three outputs. However you draw the arrows, two of them must land together.',
          do: async (s, o) => {
            await o.left.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.left, SIZE_L, 200);
            await o.left.showCollision();
            await o.lL.fadeIn();
          },
        },
        {
          say: 'Three inputs, five outputs. Three arrows reach at most three elements, so something is always missed.',
          do: async (s, o) => {
            await o.right.fadeIn({ shift: [0, 0] });
            await drawArrows(s, o.right, SIZE_R, 200);
            await o.right.showMissed();
            await o.rL.fadeIn();
          },
        },
        {
          say: 'So for finite sets, one-to-one needs $|X| \\le |Y|${the size of X at most the size of Y}, and onto needs $|X| \\ge |Y|${the size of X at least the size of Y}. A bijection needs equal sizes, and then either property gives the other.',
          do: (s, o) => o.rule.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'prove-injective',
      title: 'Proving one-to-one',
      scene(s) {
        const head = tc(s, `f: \\mathbb{Z} \\to \\mathbb{Z},\\quad f(n) = ${lin(PA, PB, 'n')}`, 480, 70, { size: 40 });
        const goal = tc(s, '\\text{goal: } f(a) = f(b) \\Rightarrow a = b', 480, 128, { size: 32, color: C.muted });
        const p = s.proof({ x: 480, y: 170, width: 820, size: 30 });
        return { head, goal, p };
      },
      steps: [
        {
          say: 'Is $f(n) = 3n + 7${f of n equals three n plus seven} one-to-one on the integers? Start from two inputs with the same output, and show they are the same input.',
          do: async (s, o) => {
            await o.head.write();
            await o.goal.fadeIn();
          },
        },
        {
          say: 'Suppose $f(a) = f(b)${f of a equals f of b}. Unfold the definition: $3a + 7 = 3b + 7${three a plus seven equals three b plus seven}.',
          do: async (s, o) => {
            await o.p.add('Let $a, b \\in \\mathbb{Z}$ with $f(a) = f(b)$.', { kind: 'assume', why: 'assumption' });
            await o.p.add(`${lin(PA, PB, 'a')} = ${lin(PA, PB, 'b')}`, { why: 'definition of $f$' });
          },
        },
        {
          say: 'Subtract seven from both sides, then divide by three: $a = b${a equals b}.',
          do: async (s, o) => {
            await o.p.add(`${PA}a = ${PA}b`, { why: `subtract $${PB}$` });
            await o.p.add('a = b', { why: `divide by $${PA}$` });
          },
        },
        {
          say: 'Equal outputs forced equal inputs, so $f${f} is one-to-one. The proof never picked particular numbers: $a${a} and $b${b} were arbitrary.',
          do: async (s, o) => {
            await o.p.add('So $f$ is one-to-one.', { kind: 'conclude' });
            await o.p.qed();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'prove-onto',
      title: 'Proving onto, or not',
      scene(s) {
        const zH = tl(s, `f: \\mathbb{Z} \\to \\mathbb{Z},\\ \\ f(n) = ${lin(PA, PB, 'n')}`, 60, 80, { color: C.blue });
        const zT = tl(s, `${lin(PA, PB, 'n')} = ${ONTO_MISS} \\iff n = ${fracTex(ONTO_MISS - PB, PA)} \\notin \\mathbb{Z}`, 100, 140, { color: C.red });
        const zN = note(s, `nothing maps to ${ONTO_MISS}: not onto`, 100, 200, { color: C.red });
        const rH = tl(s, `f: \\mathbb{R} \\to \\mathbb{R},\\ \\ f(x) = ${lin(PA, PB)}`, 60, 290, { color: C.blue });
        const rS = tl(s, `\\text{given any } y \\in \\mathbb{R},\\ \\text{let } x = \\frac{y ${PB > 0 ? '-' : '+'} ${Math.abs(PB)}}{${PA}}`, 100, 360);
        const rC = tl(s, `f(x) = ${PA} \\cdot \\frac{y ${PB > 0 ? '-' : '+'} ${Math.abs(PB)}}{${PA}} ${PB > 0 ? '+' : '-'} ${Math.abs(PB)} = y`, 100, 450, { color: C.green });
        const rN = note(s, 'onto (and one-to-one): a bijection', 100, 520, { color: C.green });
        return { zH, zT, zN, rH, rS, rC, rN };
      },
      steps: [
        {
          say: 'Is the same $f${f} onto the integers? Try to hit eight: $3n + 7 = 8${three n plus seven equals eight} needs $n = \\tfrac{1}{3}${n equals one third}, which is not an integer.',
          do: async (s, o) => {
            await o.zH.write();
            await o.zT.write();
          },
        },
        {
          say: 'Nothing maps to eight, so $f${f} is not onto the integers. One missed value is the whole disproof.',
          do: (s, o) => o.zN.fadeIn(),
        },
        {
          say: 'Now use the same formula on the real numbers. To prove onto, take any target $y${y} and solve $f(x) = y${f of x equals y} for $x${x}: $x = \\frac{y - 7}{3}${x equals y minus seven, over three}.',
          do: async (s, o) => {
            await o.rH.write();
            await o.rS.write();
          },
        },
        {
          say: 'Then check that this $x${x} really works: $f(x)${f of x} comes out to exactly $y${y}. On the reals, $f${f} is onto, and one-to-one as before, so it is a bijection.',
          do: async (s, o) => {
            await o.rC.write();
            await o.rN.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-preimage',
      kind: 'blanks',
      title: 'Find the input',
      say: 'Onto is about solving for the input. Do it for a few targets, then in general.',
      prompt: `Let $g: \\mathbb{R} \\to \\mathbb{R}$, $g(x) = ${lin(GA, GB)}$. For each target, type the $x$ with $g(x)$ equal to it (fractions like 3/4 are fine). Then choose the general formula.`,
      lines: [
        ...PRE.map((r, k) => [`g(x) = ${r.y} \\text{ when } x =`, { id: `p${k}`, answer: { type: 'number', value: fracStr(r.p, r.q) }, hint: `Solve $${lin(GA, GB)} = ${r.y}$.` }]),
        [
          'g(x) = y \\text{ when } x =',
          { id: 'gen', chips: ['\\frac{y + 2}{5}', '\\frac{y - 2}{5}', '5y - 2', '\\frac{y}{5} + 2'], answer: '\\frac{y + 2}{5}', hint: 'Undo the steps of $g$ in reverse: add first, then divide.' },
        ],
      ],
      solution: [
        ...PRE.map((r) => `$${lin(GA, GB)} = ${r.y} \\Rightarrow ${GA}x = ${r.p} \\Rightarrow x = ${fracTex(r.p, r.q)}$.`),
        `In general $${lin(GA, GB)} = y$ gives $x = \\frac{y + ${-GB}}{${GA}}$, a real number for every real $y$. So $g$ is onto $\\mathbb{R}$.`,
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'disprove',
      title: 'Disproving takes one example',
      scene(s) {
        const qH = tl(s, 'q: \\mathbb{Z} \\to \\mathbb{Z},\\ \\ q(n) = n^2', 60, 80, { color: C.blue });
        const q1 = tl(s, `q(${-SQ_W}) = q(${SQ_W}) = ${SQ_COLLIDE ? SQ_VAL : '?'}`, 100, 140, { color: C.red });
        const q1N = note(s, 'not one-to-one', 600, 140, { color: C.red });
        const q2 = tl(s, `\\text{no } n \\in \\mathbb{Z} \\text{ with } n^2 = ${SQ_MISS}`, 100, 200, { color: C.red });
        const q2N = note(s, 'not onto', 600, 200, { color: C.red });
        const lH = tl(s, 'L: \\{0, 1\\}^* \\to \\mathbb{N},\\ \\ L(w) = \\text{length of } w', 60, 290, { color: C.blue });
        const l1 = tl(s, `L(\\mathtt{${BITS[0]}}) = L(\\mathtt{${BITS[1]}}) = ${BITS_LEN}`, 100, 350, { color: C.red });
        const l1N = note(s, 'not one-to-one', 600, 350, { color: C.red });
        const l2 = tl(s, 'L(\\mathtt{0}^n) = n \\text{ for every } n \\in \\mathbb{N}', 100, 410, { color: C.green });
        const l2N = note(s, 'onto', 600, 410, { color: C.green });
        const moral = s.text('Disprove: one specific counterexample. Prove: an argument for every element.', { x: 480, y: 510, size: 30, width: 840, color: C.yellow, visible: false });
        return { qH, q1, q1N, q2, q2N, lH, l1, l1N, l2, l2N, moral };
      },
      steps: [
        {
          say: 'Squaring on the integers is not one-to-one: three and minus three both go to nine. One pair of inputs with the same output settles it.',
          do: async (s, o) => {
            await o.qH.write();
            await s.all(o.q1.write(), o.q1N.fadeIn());
          },
        },
        {
          say: 'It is not onto either. No integer squares to two, so two is missed.',
          do: (s, o) => s.all(o.q2.write(), o.q2N.fadeIn()),
        },
        {
          say: 'Now the length of a bit string. Zero one and one zero both have length two, so it is not one-to-one. But it is onto: a string of $n${n} zeros has length $n${n}.',
          do: async (s, o) => {
            await o.lH.write();
            await s.all(o.l1.write(), o.l1N.fadeIn());
            await s.all(o.l2.write(), o.l2N.fadeIn());
          },
        },
        {
          say: 'To disprove a property, one specific counterexample is enough. To prove one, you need an argument that covers every element.',
          do: (s, o) => o.moral.fadeIn(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'domain-matters',
      title: 'The same rule, different sets',
      scene(s) {
        const cols = [250, 600, 780];
        const rowY = (i) => 175 + 72 * i;
        const header = [
          tc(s, 'x \\mapsto x^2', cols[0], 105, { size: 34, color: C.muted }),
          s.text('one-to-one', { x: cols[1], y: 105, size: 30, color: C.muted, visible: false }),
          s.text('onto', { x: cols[2], y: 105, size: 30, color: C.muted, visible: false }),
        ];
        const rows = SQ_ROWS.map((r, i) => [tc(s, r.tex, cols[0], rowY(i), { size: 36 }), tc(s, mark(r.inj), cols[1], rowY(i), { size: 38 }), tc(s, mark(r.onto), cols[2], rowY(i), { size: 38 })]);
        const box = { x: 90, y: rowY(BIJ_ROW) - 32, w: 780, h: 64 };
        const moral = s.text('Shrinking the domain can fix one-to-one; shrinking the target can fix onto.', { x: 480, y: 500, size: 30, width: 800, color: C.blue, visible: false });
        return { header, rows, box, moral };
      },
      steps: [
        {
          say: 'A function is its rule together with its domain and target. Squaring from the integers to the integers is neither one-to-one nor onto.',
          do: async (s, o) => {
            await s.all(...o.header.map((m) => m.fadeIn()));
            await s.stagger(o.rows[0].map((m) => () => m.fadeIn()), 300);
          },
        },
        {
          say: 'Keep only the natural numbers as inputs, and the collisions between $n${n} and $-n${minus n} are gone. Now it is one-to-one, but still not onto.',
          do: (s, o) => s.stagger(o.rows[1].map((m) => () => m.fadeIn()), 300),
        },
        {
          say: 'Go back to all real inputs but shrink the target to the nonnegative reals. Every target now has a square root, so it is onto, though not one-to-one.',
          do: (s, o) => s.stagger(o.rows[2].map((m) => () => m.fadeIn()), 300),
        },
        {
          say: 'Do both, and squaring from the nonnegative reals to the nonnegative reals is a bijection.',
          do: async (s, o) => {
            await s.stagger(o.rows[3].map((m) => () => m.fadeIn()), 300);
            await s.ring(o.box, { shape: 'box', color: 'green' });
            await o.moral.fadeIn();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-select',
      kind: 'try',
      title: 'Onto but not one-to-one',
      say: 'Choose functions with a given pair of properties. For each candidate, hunt for a collision and for a miss.',
      prompt: 'Each function maps $\\mathbb{N} \\to \\mathbb{N}$ (with $0 \\in \\mathbb{N}$). Select every one that is **onto but not one-to-one**.',
      answer: { type: 'multi', value: SEL_ANSWER },
      choices: SEL.map((c) => ({
        id: c.id,
        label: c.label,
        why:
          c.onto && !c.inj
            ? `Yes: every $m$ is reached, and $${c.collide}$ and $${c.partner}$ share the output $${c.f(c.collide)}$.`
            : c.inj
              ? `One-to-one, so it fails the "not one-to-one" half${c.onto ? '' : `; it also misses $${c.miss}$`}.`
              : `Not onto: nothing maps to $${c.miss}$.`,
      })),
      hint: 'To show onto, name an input for each target $m$. To show not one-to-one, name two inputs with the same output.',
      solution: [
        `${SEL.filter((c) => c.onto && !c.inj).map((c) => c.label).join(' and ')} work. For $\\lfloor n/2 \\rfloor$, the input $2m$ reaches $m$; for $|n - 3|$, the input $m + 3$ does. Both repeat outputs (for example $\\lfloor 4/2 \\rfloor = \\lfloor 5/2 \\rfloor$ and $|2 - 3| = |4 - 3|$).`,
        '$n + 1$ and $2n$ are one-to-one but miss $0$ (and, for $2n$, every odd number). $n \\bmod 4$ repeats outputs and never reaches $4$.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-mod-map',
      kind: 'workout',
      title: 'Does the hash miss anything?',
      say: 'Grab paper. Tabulate the function, then read the properties off the table.',
      ...modItem(MOD_FIXED),
      generate(rand) {
        const n = rand.int(6, 12);
        const a = rand.int(2, n - 1);
        const b = rand.int(1, n - 1);
        return modItem({ a, b, n });
      },
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-proofs',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the proof strategies in your own words.',
      prompt: 'For a function $f: X \\to Y$, describe how you would prove that $f$ is one-to-one and how you would prove it is onto. Then describe what it takes to show that $f$ is **not** one-to-one, or **not** onto.',
      points: [
        'One-to-one: take arbitrary $a, b \\in X$ with $f(a) = f(b)$ and derive $a = b$ (the contrapositive of the definition).',
        'Onto: take an arbitrary $y \\in Y$, find (often by solving $f(x) = y$) an $x \\in X$, and check that $f(x) = y$, including that $x$ lies in the domain.',
        'Not one-to-one: name two specific different inputs with the same output.',
        'Not onto: name one specific $y \\in Y$ and show no $x \\in X$ maps to it.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• One-to-one: different inputs give different outputs; prove it from $f(a) = f(b)$ to $a = b$.', 95),
          recapItem(s, '• Onto: every $y$ in the target is $f(x)$ for some $x$; prove it by solving for $x$.', 185),
          recapItem(s, '• Bijection: both. Finite sets need $|X| = |Y|$, and then either property gives the other.', 275),
          recapItem(s, '• One counterexample disproves; the domain and target are part of the function.', 365),
          recapItem(s, 'Next: inverses, which exist exactly for bijections, and composition.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A one-to-one function never sends two inputs to the same output. Prove it by assuming $f(a) = f(b)${f of a equals f of b} and deriving $a = b${a equals b}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'An onto function hits every element of its target. Prove it by solving for an input, then checking it.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A bijection has both properties. Between finite sets it needs equal sizes, and then either property brings the other.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'One counterexample is enough to disprove a property, and changing the domain or target can change the answer.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: inverse functions, which exist exactly for bijections, and composing functions.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
