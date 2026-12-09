/**
 * Lecture 12 · Proof by contrapositive (ldm/PLAN.md). CSE 2400 schedule: Sep 15.
 *
 * Beat design:
 *   turn-around         a CI rule as an arrow; the arrow turns and both ends get ¬: the contrapositive; the converse is a different claim
 *   same-table          truth table: p → q and ¬q → ¬p agree in every row; the converse q → p does not
 *   proof-shape         definition card, then the skeleton: assume ¬Q(x), aim for ¬P(x), restate the theorem
 *   try-first-move      (try) what a contrapositive proof of “n³ + 5 odd ⇒ n even” assumes and shows
 *   stuck-direct        n² + 2n + 5 even ⇒ n odd: the direct pad stalls at n = ?, the contrapositive pad gets a formula
 *   write-proof         the written proof, line by line, with reasons
 *   fill-contrapositive (blanks) the proof that 5n² + 3 odd ⇒ n even
 *   or-conclusion       xy irrational ⇒ x or y irrational: De Morgan turns the “or” into two usable facts
 *   two-hypotheses      (H₁ ∧ H₂) → C ≡ (H₁ ∧ ¬C) → ¬H₂, checked by truth table; m odd and mn even ⇒ n even
 *   try-two-hyp         (try) which start is a valid contrapositive setup with two hypotheses (answer computed)
 *   trap-converse       a submitted proof assumes the conclusion: it proves the converse; struck and stamped
 *   choosing            three theorems sorted into direct / contrapositive, and the signals that decide
 *   wo-parity           (workout, generate) a quadratic parity theorem by contrapositive
 *   explain-contrapositive (explain) why it works and when to use it
 *   recap               three lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { assignments, evaluate, equivalent, tv, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- polynomial helpers (coefficients low → high)

const mod = (a, m) => ((a % m) + m) % m;
const padd = (p, q) => Array.from({ length: Math.max(p.length, q.length) }, (_, i) => (p[i] ?? 0) + (q[i] ?? 0));
const pscale = (p, c) => p.map((x) => x * c);
const pmul = (p, q) => {
  const r = Array(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (r[i + j] += a * b)));
  return r;
};
const ppow = (p, e) => (e === 0 ? [1] : pmul(p, ppow(p, e - 1)));
const pev = (p, x) => p.reduce((s, c, i) => s + c * x ** i, 0);
/** Coefficients (in k) of f(m·k + r), where f has coefficients `cs` in n. */
const subst = (cs, m, r) => cs.reduce((acc, c, d) => padd(acc, pscale(ppow([r, m], d), c)), [0]);

/** TeX of a polynomial with coefficients low → high in `v`: 4k^2 + 6k + 5. */
function ptex(p, v = 'k') {
  const terms = [];
  for (let d = p.length - 1; d >= 0; d--) {
    const c = p[d];
    if (!c) continue;
    const mon = d === 0 ? '' : d === 1 ? v : `${v}^${d}`;
    const abs = Math.abs(c);
    terms.push({ neg: c < 0, body: d === 0 ? String(abs) : abs === 1 ? mon : `${abs}${mon}` });
  }
  if (!terms.length) return '0';
  return terms.map((t, i) => (i === 0 ? `${t.neg ? '-' : ''}${t.body}` : `${t.neg ? '-' : '+'} ${t.body}`)).join(' ');
}

/** p = m·q + r with r the remainder of the constant term; null unless every other coefficient is a multiple of m. */
function divForm(p, m) {
  const r = mod(p[0], m);
  const q = p.map((c, i) => (i === 0 ? (c - r) / m : c / m));
  if (!q.every(Number.isInteger)) return null;
  return { q, r, tex: r ? `${m}(${ptex(q)}) + ${r}` : `${m}(${ptex(q)})` };
}

function expect(cond, msg) {
  if (!cond) throw new Error(`contrapositive: ${msg}`);
}

// ---------------------------------------------------------------- data (computed, then checked)

// truth tables: p → q against its contrapositive and its converse
const ROWS2 = assignments(['p', 'q']);
const rowsWhere = (pred) => ROWS2.map((e, i) => (pred(e) ? i : -1)).filter((i) => i >= 0);
const IMP_FALSE = rowsWhere((e) => !evaluate('p -> q', e));
const CONV_DIFF = rowsWhere((e) => evaluate('p -> q', e) !== evaluate('q -> p', e));
expect(equivalent('p -> q', '~q -> ~p'), 'contrapositive must be equivalent');
expect(IMP_FALSE.length === 1 && CONV_DIFF.length === 2, 'p → q false once, converse differs twice');

// try: n^3 + 5 odd ⇒ n even; contrapositive n = 2k + 1 ⇒ n^3 + 5 even
const CUBE = [5, 0, 0, 1];
const CUBE_SUB = subst(CUBE, 2, 1);
const CUBE_HALF = divForm(CUBE_SUB, 2);
expect(CUBE_HALF && CUBE_HALF.r === 0, 'n odd makes n^3 + 5 even');

// main example: n^2 + 2n + 5 even ⇒ n odd
const EX = [5, 2, 1];
const EX_TEX = ptex(EX, 'n');
const EX_EVEN = subst(EX, 2, 0); // n = 2k
const EX_ODD_FORM = divForm(EX_EVEN, 2);
expect(EX_ODD_FORM && EX_ODD_FORM.r === 1 && ptex(EX_ODD_FORM.q) === '2k^2 + 2k + 2', 'n even makes the expression 2(2k^2 + 2k + 2) + 1');
const EX_CONV = subst(EX, 2, 1); // the converse proof: n = 2k + 1
const EX_CONV_FORM = divForm(EX_CONV, 2);
expect(EX_CONV_FORM && EX_CONV_FORM.r === 0, 'n odd makes the expression even');

// blanks: 5n^2 + 3 odd ⇒ n even; contrapositive with n = 2k + 1
const BL = [3, 0, 5];
const BL_SUB = subst(BL, 2, 1);
const BL_HALF = divForm(BL_SUB, 2);
expect(BL_HALF && BL_HALF.r === 0, 'n odd makes 5n^2 + 3 even');
const BL_NO_CROSS = padd(pscale([1, 0, 4], 5), [3]); // (2k + 1)^2 expanded as 4k^2 + 1
const BL_NO_DIST = padd(padd([1, 4, 4], [0, 0, 16]), [3]); // 5 applied to 4k^2 only
const BL_EXP_CHIPS = [ptex(BL_SUB), ptex(BL_NO_CROSS), ptex(BL_NO_DIST)];
const BL_INNER_CHIPS = [ptex(BL_HALF.q), ptex(padd(BL_HALF.q, [4])), ptex(BL_SUB)];
expect(new Set(BL_EXP_CHIPS).size === 3 && new Set(BL_INNER_CHIPS).size === 3, 'blank chips are distinct');

// two hypotheses: (H1 ∧ H2) → C ≡ (H1 ∧ ¬C) → ¬H2 ≡ ¬C → (¬H1 ∨ ¬H2)
const H_VARS = ['h1', 'h2', 'c'];
const TWO_HYP = '(h1 & h2) -> c';
expect(equivalent(TWO_HYP, '(h1 & ~c) -> ~h2', H_VARS) && equivalent(TWO_HYP, '~c -> (~h1 | ~h2)', H_VARS), 'two-hypothesis forms');
const H_FALSE = assignments(H_VARS).filter((e) => !evaluate(TWO_HYP, e));
expect(H_FALSE.length === 1, 'one false row');
const H_FALSE_TEX = `H_1 = ${tv(H_FALSE[0].h1)},\\ H_2 = ${tv(H_FALSE[0].h2)},\\ C = ${tv(H_FALSE[0].c)}`;
// mn = (2a + 1)(2b + 1) = 2(2ab + a + b) + 1, checked on a grid
for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) expect((2 * a + 1) * (2 * b + 1) === 2 * (2 * a * b + a + b) + 1, 'odd times odd');

// try: x even and x + y odd ⇒ y odd. Which starts are equivalent to the theorem?
const TRY2 = '(h1 & h2) -> c'; // h1: x even, h2: x + y odd, c: y odd
const TRY2_FORMS = {
  a: '(h1 & ~c) -> ~h2', // x even, y even ⇒ x + y even
  b: '~c -> (~h1 & ~h2)', // y even ⇒ x odd and x + y even
  c: '(~h1 & ~h2) -> ~c', // x odd, x + y even ⇒ y even
  d: '(h1 & c) -> h2', // x even, y odd ⇒ x + y odd
};
const TRY2_OK = Object.keys(TRY2_FORMS).filter((k) => equivalent(TRY2, TRY2_FORMS[k], H_VARS));
expect(TRY2_OK.length === 1, 'exactly one valid start');
for (let x = -9; x <= 9; x++) for (let y = -9; y <= 9; y++) if (mod(x, 2) === 0 && mod(x + y, 2) === 1) expect(mod(y, 2) === 1, 'the try theorem is true');

// choosing: 7n + 2 with n = 2k + 1
const SEVEN = divForm(subst([2, 7], 2, 1), 2);
expect(SEVEN && SEVEN.r === 1, '7n + 2 odd for odd n');

// ---------------------------------------------------------------- workout item

/**
 * a n^2 + b n + c with a + b odd and c odd: the value is odd exactly when n is even.
 * Variant 'A': “if it is even, then n is odd” (contrapositive: n = 2k gives 2(…) + 1).
 * Variant 'B': “if it is odd, then n is even” (contrapositive: n = 2k + 1 gives 2(…)).
 */
function parityItem(a, b, c, variant) {
  const P = ptex([c, b, a], 'n');
  for (let n = -12; n <= 12; n++) expect((mod(pev([c, b, a], n), 2) === 1) === (mod(n, 2) === 0), `parity pattern of ${P}`);
  const A = variant === 'A';
  const sub = subst([c, b, a], 2, A ? 0 : 1);
  const form = divForm(sub, 2);
  expect(form && form.r === (A ? 1 : 0), 'workout form');
  const inner = A ? '2k' : '2k + 1';
  const subLine = `${a === 1 ? '' : a}(${inner})^2${b === 0 ? '' : ` ${b < 0 ? '-' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}(${inner})`} + ${c}`;
  const hyp = A ? 'even' : 'odd';
  const concl = A ? 'odd' : 'even';
  return {
    prompt: `Prove by contrapositive: for every integer $n$, if $${P}$ is ${hyp}, then $n$ is ${concl}.`,
    answer: { type: 'proof' },
    hints: [
      `The contrapositive is: if $n$ is ${hyp === 'even' ? 'even' : 'odd'}, then $${P}$ is ${concl === 'odd' ? 'odd' : 'even'}. Assume that and unpack it.`,
      A ? `Substitute $n = 2k$ and regroup the result as $2(\\dots) + 1$.` : `Substitute $n = 2k + 1$, expand, and factor out a $2$.`,
    ],
    solution: [
      `**Proof.** Let $n$ be an integer. We prove the contrapositive: if $n$ is ${A ? 'even' : 'odd'}, then $${P}$ is ${A ? 'odd' : 'even'}. So suppose $n$ is ${A ? 'even' : 'odd'}: $n = ${A ? '2k' : '2k + 1'}$ for some integer $k$.`,
      `Then $${P} = ${subLine} = ${ptex(sub)} = ${form.tex}$.`,
      `Since $k$ is an integer and integers are closed under addition and multiplication, $${ptex(form.q)}$ is an integer, so $${P}$ is ${A ? 'odd' : 'even'}.`,
      `This proves the contrapositive, and therefore: if $${P}$ is ${hyp}, then $n$ is ${concl}. ∎`,
    ],
    rubric: [
      `States the contrapositive correctly: assumes $n$ is ${A ? 'even' : 'odd'} (the negated conclusion) and aims to show $${P}$ is ${A ? 'odd' : 'even'} (the negated hypothesis).`,
      `Unpacks the assumption with a named integer: $n = ${A ? '2k' : '2k + 1'}$.`,
      `Correct algebra, regrouped as $${A ? '2m + 1' : '2m'}$ with $m = ${ptex(form.q)}$, and says why $m$ is an integer.`,
      'Concludes the original theorem (not just the contrapositive) and does not assume the conclusion anywhere.',
    ],
  };
}
const WO = parityItem(3, 2, 7, 'A');

// ---------------------------------------------------------------- lecture

export default {
  id: 'contrapositive',
  title: 'Proof by contrapositive',
  goals: [
    'Explain why $\\neg q \\to \\neg p$ proves $p \\to q$, and why the converse does not',
    'Set up a proof by contrapositive: the first assumption and the goal, including “or” conclusions and two hypotheses',
    'Write proofs by contrapositive about parity and rational numbers',
    'Decide when the contrapositive is easier than a direct proof',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'turn-around',
      title: 'Turning a conditional around',
      scene(s) {
        const rule = s.text('**CI rule:** if the build passes, then every test passed.', { y: 70, size: 32, visible: false });
        const chip = s.implication({ items: ['\\text{build passes}', '\\text{all tests pass}'], arrows: '\\longrightarrow', x: 480, y: 170, size: 40, visible: false });
        const eng = s.text('If some test fails, then the build does not pass.', { y: 262, size: 32, color: C.green, visible: false });
        const name = s.text('the **contrapositive**: $\\neg q \\to \\neg p$', { y: 312, size: 30, color: C.muted, visible: false });
        const bad = s.text('Both break in exactly one situation: the build passes **and** a test fails.', { y: 385, size: 30, width: 780, color: C.red, visible: false });
        const conv = s.text('Converse: if every test passes, then the build passes.', { x: 330, y: 490, size: 30, width: 520, visible: false });
        const stamp = s.stamp('different claim', { x: 760, y: 490, size: 30, color: 'red' });
        return { rule, chip, eng, name, bad, conv, stamp };
      },
      steps: [
        {
          say: 'A continuous integration server makes a promise: if the build passes, then every test passed. Call the hypothesis $p${p} and the conclusion $q${q}.',
          do: async (s, o) => {
            await o.rule.fadeIn();
            await o.chip.fadeIn();
            await o.chip.step(0);
          },
        },
        {
          say: 'Now turn the arrow around and negate both ends. If not every test passed, then the build did not pass.',
          do: async (s, o) => {
            await o.chip.reverse();
            await o.chip.negateAll();
            await o.eng.fadeIn();
            await o.name.fadeIn();
          },
        },
        {
          say: 'That is the contrapositive, and it makes the very same promise. The only event that breaks either one is a passing build with a failing test.',
          do: async (s, o) => {
            await o.bad.fadeIn();
            await s.ring(o.bad, { color: 'red', shape: 'box' });
          },
        },
        {
          say: 'Compare the converse, which only flips the arrow: if every test passed, then the build passes. That is a different claim; the build could still fail on a lint error.',
          do: async (s, o) => {
            await o.conv.fadeIn();
            await o.stamp.slam();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'same-table',
      title: 'Why the two are equivalent',
      scene(s) {
        const t = s.truthTable({
          x: 480,
          y: 210,
          size: 32,
          vars: ['p', 'q'],
          visible: false,
          cols: [
            { tex: 'p \\to q', key: 'imp', fn: (v) => evaluate('p -> q', v) },
            { tex: '\\neg q', key: 'nq', fn: (v) => evaluate('~q', v) },
            { tex: '\\neg p', key: 'np', fn: (v) => evaluate('~p', v) },
            { tex: '\\neg q \\to \\neg p', key: 'con', fn: (v) => evaluate('~q -> ~p', v) },
            { tex: 'q \\to p', key: 'conv', fn: (v) => evaluate('q -> p', v) },
          ],
        });
        const eq = s.tex('p \\to q \\;\\equiv\\; \\neg q \\to \\neg p', { y: 420, size: 40, color: C.green, visible: false });
        const note = s.text('converse: $q \\to p \\not\\equiv p \\to q$', { y: 500, size: 30, color: C.yellow, visible: false });
        return { t, eq, note };
      },
      steps: [
        {
          say: 'Check it with a truth table. Fill in $p \\to q${p implies q}: it is false in exactly one row, where $p${p} is true and $q${q} is false.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('imp');
            await o.t.highlightCell(IMP_FALSE[0], 'imp', 'red');
          },
        },
        {
          say: 'Now negate both letters and build $\\neg q \\to \\neg p${not q implies not p}. It is false in that same row, and nowhere else.',
          do: async (s, o) => {
            await o.t.fillColumn('nq', { gap: 160 });
            await o.t.fillColumn('np', { gap: 160 });
            await o.t.fillColumn('con', { gap: 200 });
            await o.t.highlightCell(IMP_FALSE[0], 'con', 'red');
          },
        },
        {
          say: 'The two columns agree in every row, so the statements are logically equivalent. Proving the contrapositive proves the original.',
          do: async (s, o) => {
            await s.all(o.t.highlightCol('imp', 'green'), o.t.highlightCol('con', 'green'));
            await o.eq.write();
          },
        },
        {
          say: 'The converse, $q \\to p${q implies p}, disagrees with the original in two rows. Proving it would prove a different statement.',
          do: async (s, o) => {
            await o.t.fillColumn('conv', { gap: 200 });
            await s.all(...CONV_DIFF.map((i) => o.t.highlightCell(i, 'conv', 'yellow')));
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'proof-shape',
      title: 'The shape of the proof',
      scene(s) {
        const card = s.defCard({
          y: 40,
          anchor: [0.5, 0],
          width: 860,
          kind: 'definition',
          title: 'Proof by contrapositive',
          body: 'To prove $p \\to q$, prove $\\neg q \\to \\neg p$: **assume the negated conclusion** and **derive the negated hypothesis**.',
          visible: false,
        });
        const p = s.proof({ y: 235, width: 880, height: 330, size: 30 });
        return { card, p };
      },
      steps: [
        {
          say: 'To prove if $p${p} then $q${q} by contrapositive, prove if not $q${q} then not $p${p} instead. Assume the negated conclusion, and derive the negated hypothesis.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'Most theorems speak about every $x${x} in a domain. Start with an arbitrary $x${x}, announce the method, and assume not $Q(x)${Q of x}.',
          do: async (s, o) => {
            await o.p.add('**Proof.** Let $x$ be arbitrary. We prove the contrapositive, so suppose $\\neg Q(x)$.', { kind: 'assume', why: 'negated conclusion' });
          },
        },
        {
          say: 'Write the target, not $P(x)${P of x}, before you fill the middle, so you always know where you are heading.',
          do: async (s, o) => {
            await o.p.add('$\\vdots$', { numbered: false });
            o.goal = o.p.add('So $\\neg P(x)$.', { why: 'negated hypothesis' });
            await o.goal;
            await o.p.highlight(o.goal, 'yellow');
          },
        },
        {
          say: 'Close by restating the theorem in its original form: the contrapositive has proved it.',
          do: async (s, o) => {
            await o.p.unhighlight(o.goal);
            await o.p.add('Therefore, for every $x$, if $P(x)$ then $Q(x)$.', { kind: 'conclude', why: 'equivalent forms' });
            await o.p.qed();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-first-move',
      kind: 'try',
      title: 'The first move',
      say: 'Your turn. Set up a proof by contrapositive: what do you assume, and what do you aim for?',
      prompt: 'Theorem: for every integer $n$, if $n^3 + 5$ is odd, then $n$ is even.\n\nA proof by contrapositive begins “Let $n$ be an integer.” What does it assume next, and what must it show?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'Assume $n$ is odd; show $n^3 + 5$ is even.', why: 'Right: the negated conclusion is “$n$ is odd”, and the negated hypothesis is “$n^3 + 5$ is even”.' },
        { id: 'b', label: 'Assume $n^3 + 5$ is even; show $n$ is odd.', why: 'That negates the hypothesis first: it is the inverse, $\\neg p \\to \\neg q$, which is equivalent to the converse, not to the theorem.' },
        { id: 'c', label: 'Assume $n$ is even; show $n^3 + 5$ is odd.', why: 'That assumes the conclusion and proves the converse, a different statement.' },
        { id: 'd', label: 'Assume $n^3 + 5$ is odd; show $n$ is even.', why: 'That is the direct proof. It is a legitimate plan, but not a proof by contrapositive, and here it stalls: you would have to take a cube root.' },
      ],
      hint: 'The contrapositive of $p \\to q$ is $\\neg q \\to \\neg p$: start from the negated conclusion.',
      solution: [
        'Here $p$ is “$n^3 + 5$ is odd” and $q$ is “$n$ is even”. The contrapositive $\\neg q \\to \\neg p$ reads: if $n$ is odd, then $n^3 + 5$ is even. So assume $n$ is odd and show $n^3 + 5$ is even.',
        `The rest: $n = 2k + 1$ gives $n^3 + 5 = ${ptex(CUBE_SUB)} = ${CUBE_HALF.tex}$, which is even because $${ptex(CUBE_HALF.q)}$ is an integer.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'stuck-direct',
      title: 'When the direct road stalls',
      scene(s) {
        const thm = s.tex(`n \\in \\mathbb{Z}:\\ \\text{if } \\part{h}{${EX_TEX} \\text{ is even}}\\text{, then } \\part{c}{n \\text{ is odd}}.`, { y: 60, size: 34, visible: false });
        const padL = s.scratch({ x: 40, y: 110, w: 430, h: 300, title: 'direct', visible: false });
        const padR = s.scratch({ x: 490, y: 110, w: 430, h: 300, title: 'contrapositive', visible: false });
        const contra = s.tex(`\\text{Prove instead: if } \\part{h}{n \\text{ is even}}\\text{, then } \\part{c}{${EX_TEX} \\text{ is odd}}.`, { y: 475, size: 32, visible: false });
        return { thm, padL, padR, contra };
      },
      steps: [
        {
          say: 'Here is a theorem: for every integer $n${n}, if $n^2 + 2n + 5${n squared plus two n plus five} is even, then $n${n} is odd. Try it directly first.',
          do: async (s, o) => {
            await o.thm.write();
            await s.all(o.thm.color('h', C.blue), o.thm.color('c', C.green));
            await o.padL.reveal();
            await o.padL.add('Suppose it is even:', { color: 'blue' });
            await o.padL.add(`${EX_TEX} = 2m`, { color: 'blue' });
          },
        },
        {
          say: 'Now what? To learn anything about $n${n}, you would have to solve a quadratic for it. The hypothesis hands you an equation about the wrong thing.',
          do: async (s, o) => {
            o.q = o.padL.add('n = \\;?', { color: 'red' });
            await o.q;
            await s.ring(o.q, { color: 'red', shape: 'box' });
          },
        },
        {
          say: 'Flip it instead. The negated conclusion, $n${n} is even, gives a formula for $n${n} itself: $n = 2k${n equals two k}. Substitute it, and the expression becomes a polynomial in $k${k}.',
          do: async (s, o) => {
            await o.padR.reveal();
            await o.padR.add('Suppose $n$ is even:', { color: 'blue' });
            await o.padR.add('n = 2k', { color: 'blue' });
            await o.padR.add(`${EX_TEX} = ${ptex(EX_EVEN)}`, { color: 'green' });
            await o.padR.add(`= ${EX_ODD_FORM.tex}`, { color: 'green', indent: 1 });
          },
        },
        {
          say: 'So we prove the contrapositive: if $n${n} is even, then $n^2 + 2n + 5${n squared plus two n plus five} is odd.',
          do: async (s, o) => {
            await o.contra.write();
            await s.all(o.contra.color('h', C.green), o.contra.color('c', C.blue));
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'write-proof',
      title: 'Writing it up',
      scene(s) {
        const strip = s.text(`Contrapositive: if $n$ is even, then $${EX_TEX}$ is odd.`, { y: 58, size: 30, color: C.muted });
        const p = s.proof({ y: 100, width: 880, height: 465, size: 30 });
        return { strip, p };
      },
      steps: [
        {
          say: 'Now write it up. The first line names an arbitrary integer, the method, and the assumption: the negated conclusion, $n${n} is even.',
          do: async (s, o) => {
            await o.p.add('**Proof.** Let $n \\in \\mathbb{Z}$. We prove the contrapositive, so suppose $n$ is even.', { kind: 'assume', why: 'negated conclusion' });
          },
        },
        {
          say: 'Unpack the definition: $n = 2k${n equals two k} for some integer $k${k}. Then substitute.',
          do: async (s, o) => {
            await o.p.add('Then $n = 2k$ for some $k \\in \\mathbb{Z}$.', { why: 'definition of even' });
            await o.p.add(`$${EX_TEX} = (2k)^2 + 2(2k) + 5 = ${ptex(EX_EVEN)}$`, { why: 'substitute' });
          },
        },
        {
          say: 'Regroup to show the shape of an odd number: two times an integer, plus one. Sums and products of integers are integers, so $2k^2 + 2k + 2${two k squared plus two k plus two} is an integer.',
          do: async (s, o) => {
            await o.p.add(`$\\phantom{${EX_TEX}} = ${EX_ODD_FORM.tex}$`, { why: 'factor out 2' });
            o.odd = o.p.add(`Since $${ptex(EX_ODD_FORM.q)} \\in \\mathbb{Z}$, $${EX_TEX}$ is odd.`, { why: 'definition of odd' });
            await o.odd;
            await o.p.highlight(o.odd, 'green');
          },
        },
        {
          say: 'That is the negated hypothesis. Finish with the theorem in its original words.',
          do: async (s, o) => {
            await o.p.unhighlight(o.odd);
            await o.p.add(`Therefore, if $${EX_TEX}$ is even, then $n$ is odd.`, { kind: 'conclude', why: 'contrapositive' });
            await o.p.qed();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'fill-contrapositive',
      kind: 'blanks',
      title: 'Fill in the proof',
      say: 'Fill in this proof by contrapositive, one piece at a time.',
      prompt: 'Theorem: for every integer $n$, if $5n^2 + 3$ is odd, then $n$ is even. Complete the proof by contrapositive.',
      lines: [
        ['\\text{Let } n \\in \\mathbb{Z} \\text{ and suppose } n \\text{ is }', { id: 'neg', chips: ['\\text{odd}', '\\text{even}'], answer: '\\text{odd}', hint: 'Negate the conclusion.' }, '.'],
        ['\\text{Then } n = ', { id: 'form', chips: ['2k + 1', '2k', '5k + 3'], answer: '2k + 1', hint: 'The definition of the assumption you just made.' }, '\\text{ for some } k \\in \\mathbb{Z}.'],
        ['5n^2 + 3 = ', { id: 'exp', chips: BL_EXP_CHIPS, answer: BL_EXP_CHIPS[0], hint: '$(2k + 1)^2 = 4k^2 + 4k + 1$; multiply all of it by $5$.' }],
        ['\\phantom{5n^2 + 3} = 2\\,(', { id: 'inner', chips: BL_INNER_CHIPS, answer: BL_INNER_CHIPS[0], hint: 'Halve every coefficient.' }, ')'],
        ['\\text{So } 5n^2 + 3 \\text{ is }', { id: 'par', chips: ['\\text{even}', '\\text{odd}'], answer: '\\text{even}' }, '\\text{, the negated hypothesis.}'],
      ],
      solution: [
        'The conclusion is “$n$ is even”, so the contrapositive assumes $n$ is odd: $n = 2k + 1$ for some integer $k$.',
        `Then $5n^2 + 3 = 5(4k^2 + 4k + 1) + 3 = ${BL_EXP_CHIPS[0]} = 2(${BL_INNER_CHIPS[0]})$. The other expansions forget the middle term of $(2k + 1)^2$ or apply the $5$ to only one term.`,
        `Since $${BL_INNER_CHIPS[0]}$ is an integer, $5n^2 + 3$ is even: the hypothesis fails. That proves “if $n$ is odd, then $5n^2 + 3$ is even”, which is equivalent to the theorem.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'or-conclusion',
      title: 'A conclusion with “or”',
      scene(s) {
        const thm = s.text('**Theorem.** For real numbers $x$ and $y$: if $xy$ is irrational, then $x$ is irrational or $y$ is irrational.', { y: 85, size: 32, width: 860, visible: false });
        const note = s.text('“irrational” says what $xy$ is **not**: no formula to compute with', { y: 180, size: 30, color: C.yellow, visible: false });
        const neg1 = s.tex('\\neg\\,(x \\notin \\mathbb{Q} \\;\\lor\\; y \\notin \\mathbb{Q})', { x: 285, y: 172, size: 36, visible: false });
        const neg2 = s.tex('\\equiv\\; x \\in \\mathbb{Q} \\;\\land\\; y \\in \\mathbb{Q}', { x: 690, y: 172, size: 36, color: C.blue, visible: false });
        const dm = s.text('De Morgan', { x: 480, y: 222, size: 30, color: C.muted, italic: true, visible: false });
        const p = s.proof({ y: 260, width: 880, height: 305, size: 30 });
        return { thm, note, neg1, neg2, dm, p };
      },
      steps: [
        {
          say: 'When the conclusion is an or, the contrapositive often wins. For real numbers $x${x} and $y${y}: if $xy${x y} is irrational, then $x${x} or $y${y} is irrational. Going direct, irrational only tells you what $xy${x y} is not.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.note.fadeIn();
          },
        },
        {
          say: 'Negate the conclusion with De Morgan: not, $x${x} irrational or $y${y} irrational, becomes $x${x} rational and $y${y} rational. Two facts, each with a formula.',
          do: async (s, o) => {
            await o.note.fadeOut();
            await o.neg1.write();
            await s.all(o.neg2.write(), o.dm.fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'So suppose $x = a/b${x equals a over b} and $y = c/d${y equals c over d}, with integers and nonzero denominators. Then $xy = ac/bd${x y equals a c over b d}, and $bd${b d} is not zero.',
          do: async (s, o) => {
            await o.p.add('**Proof.** We prove the contrapositive. Suppose $x$ and $y$ are rational.', { kind: 'assume', why: 'negated conclusion' });
            await o.p.add('$x = a/b$ and $y = c/d$ with $a, b, c, d \\in \\mathbb{Z}$, $b, d \\ne 0$.', { why: 'definition of rational' });
            await o.p.add('$xy = \\dfrac{ac}{bd}$, where $ac, bd \\in \\mathbb{Z}$ and $bd \\ne 0$.', { why: 'algebra' });
          },
        },
        {
          say: 'So $xy${x y} is rational: the negated hypothesis. The contrapositive is proved, and so is the theorem.',
          do: async (s, o) => {
            await o.p.add('So $xy$ is rational. Therefore, if $xy$ is irrational, then $x$ or $y$ is irrational.', { kind: 'conclude', why: 'contrapositive' });
            await o.p.qed();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'two-hypotheses',
      title: 'Two hypotheses',
      scene(s) {
        const l1 = s.tex('(H_1 \\land H_2) \\to C', { y: 60, size: 38, visible: false });
        const l2 = s.tex('\\equiv\\; \\neg C \\to (\\neg H_1 \\lor \\neg H_2)', { y: 115, size: 38, visible: false });
        const l3 = s.tex('\\equiv\\; (H_1 \\land \\neg C) \\to \\neg H_2', { y: 170, size: 38, color: C.green, visible: false });
        const badge = s.text(`each form is false only when $${H_FALSE_TEX}$`, { y: 222, size: 30, color: C.muted, visible: false });
        const ex = s.text('**Example.** For integers $m, n$: if $\\col{blue}{m \\text{ is odd}}$ and $\\col{teal}{mn \\text{ is even}}$, then $\\col{green}{n \\text{ is even}}$.', { y: 295, size: 32, width: 880, visible: false });
        const plan = s.text('Assume $\\col{blue}{m \\text{ odd}}$ and $\\col{green}{n \\text{ odd}}$ $(H_1,\\ \\neg C)$; show $\\col{teal}{mn \\text{ odd}}$ $(\\neg H_2)$.', { y: 365, size: 30, visible: false });
        const calc = s.tex('mn = (2a + 1)(2b + 1) = 2(2ab + a + b) + 1', { y: 440, size: 32, visible: false });
        const fin = s.text('so $mn$ is odd: $H_2$ fails, and the theorem holds', { y: 505, size: 30, color: C.green, visible: false });
        return { l1, l2, l3, badge, ex, plan, calc, fin };
      },
      steps: [
        {
          say: 'Many theorems have two hypotheses: if $H_1${H one} and $H_2${H two}, then $C${C}. Its contrapositive says: if not $C${C}, then not $H_1${H one} or not $H_2${H two}.',
          do: async (s, o) => {
            await o.l1.write();
            await o.l2.write();
          },
        },
        {
          say: 'An or is awkward to prove, so keep one hypothesis as an assumption: if $H_1${H one} holds and $C${C} fails, then $H_2${H two} fails. A truth table confirms that all three forms fail in the same single row.',
          do: async (s, o) => {
            await o.l3.write();
            await o.badge.fadeIn();
          },
        },
        {
          say: 'Example: for integers $m${m} and $n${n}, if $m${m} is odd and $mn${m n} is even, then $n${n} is even. So assume $m${m} odd and $n${n} odd, and show $mn${m n} is odd.',
          do: async (s, o) => {
            await o.ex.fadeIn();
            await o.plan.fadeIn();
          },
        },
        {
          say: 'Write $m = 2a + 1${m equals two a plus one} and $n = 2b + 1${n equals two b plus one}. Then $mn${m n} is two times an integer, plus one: odd. So $mn${m n} is not even, and the theorem holds.',
          do: async (s, o) => {
            await o.calc.write({ duration: 1300 });
            await o.fin.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'try-two-hyp',
      kind: 'try',
      title: 'Two hypotheses: the setup',
      say: 'Which of these is a valid start for a proof by contrapositive?',
      prompt: 'Theorem: for integers $x$ and $y$, if $x$ is even and $x + y$ is odd, then $y$ is odd.\n\nWhich plan is a valid proof by contrapositive?',
      answer: { type: 'choice', value: TRY2_OK[0] },
      choices: [
        { id: 'a', label: 'Assume $x$ is even and $y$ is even; show $x + y$ is even.', why: 'Valid: keep $H_1$ ($x$ even), negate the conclusion ($y$ even), and refute $H_2$ ($x + y$ even). That is $(H_1 \\land \\neg C) \\to \\neg H_2$.' },
        { id: 'b', label: 'Assume $y$ is even; show $x$ is odd and $x + y$ is even.', why: 'De Morgan gives “$x$ is odd **or** $x + y$ is even”, not “and”. This plan promises more than the theorem and cannot be done: $x = 2$, $y = 4$.' },
        { id: 'c', label: 'Assume $x$ is odd and $x + y$ is even; show $y$ is even.', why: 'That negates the hypotheses and the conclusion without turning the arrow around: it is the inverse, not the contrapositive.' },
        { id: 'd', label: 'Assume $x$ is even and $y$ is odd; show $x + y$ is odd.', why: 'That assumes the conclusion ($y$ odd). It proves a different statement.' },
      ],
      hint: 'With two hypotheses, keep one of them, negate the conclusion, and show the other hypothesis fails.',
      solution: [
        'Write $H_1$: $x$ is even, $H_2$: $x + y$ is odd, $C$: $y$ is odd. The theorem is $(H_1 \\land H_2) \\to C$, which is equivalent to $(H_1 \\land \\neg C) \\to \\neg H_2$.',
        'So assume $x$ is even and $y$ is even: $x = 2a$, $y = 2b$, and $x + y = 2(a + b)$ is even. That refutes $H_2$ and proves the theorem.',
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'trap-converse',
      title: 'The trap: proving the converse',
      scene(s) {
        const head = s.text(`Submitted for: if $${EX_TEX}$ is even, then $n$ is odd.`, { y: 58, size: 30, color: C.muted, visible: false });
        const p = s.proof({ y: 95, width: 880, height: 220, size: 30 });
        const chip = s.implication({ items: ['n \\text{ odd}', `${EX_TEX} \\text{ even}`], arrows: '\\longrightarrow', x: 400, y: 360, size: 36, visible: false });
        const stamp = s.stamp('converse', { x: 790, y: 360, size: 32, color: 'red' });
        const right = s.text('A contrapositive proof starts from “$n$ is even” (the negated conclusion) and ends with “the expression is odd” (the negated hypothesis).', { y: 480, size: 30, width: 840, color: C.green, visible: false });
        return { head, p, chip, stamp, right };
      },
      steps: [
        {
          say: 'Here is a proof a student handed in for our theorem. Every line of algebra is right. Now read the first and the last line.',
          do: async (s, o) => {
            await o.head.fadeIn();
            o.l1 = o.p.add('**Proof.** Suppose $n$ is odd, so $n = 2k + 1$.', { kind: 'assume' });
            await o.l1;
            await o.p.add(`Then $${EX_TEX} = ${ptex(EX_CONV)} = ${EX_CONV_FORM.tex}$.`);
            o.l3 = o.p.add(`So $${EX_TEX}$ is even. ∎`, { kind: 'conclude' });
            await o.l3;
            await s.all(o.p.highlight(o.l1, 'yellow'), o.p.highlight(o.l3, 'yellow'));
          },
        },
        {
          say: 'It assumes $n${n} is odd, which is the conclusion, and ends with the hypothesis. That proves if $n${n} is odd then the expression is even: the converse.',
          do: async (s, o) => {
            await o.chip.fadeIn();
            await o.chip.step(0, { color: 'red' });
            await o.stamp.slam();
          },
        },
        {
          say: 'The converse is a different statement, so this proves nothing about the theorem. A contrapositive proof starts from the negated conclusion and ends with the negated hypothesis: check your first and last lines against that.',
          do: async (s, o) => {
            await s.all(o.p.unhighlight(o.l1), o.p.unhighlight(o.l3));
            for (let i = 0; i < 3; i++) await o.p.strike(i);
            await o.right.fadeIn();
          },
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'choosing',
      title: 'Direct or contrapositive?',
      scene(s) {
        // each row: the theorem, the clue under it (measured, so a wrapped theorem pushes it down), the verdict beside both
        const row = (y, thm, clue, verdict, color) => {
          const t = s.text(thm, { x: 60, y, size: 30, anchor: [0, 0], width: 600, align: 'left', visible: false });
          const tb = t.box();
          const c = s.text(clue, { x: 60, y: tb.y + tb.h + 6, size: 30, anchor: [0, 0], width: 600, align: 'left', color: C.muted, visible: false });
          const cb = c.box();
          const v = s.text(verdict, { x: 795, y: (tb.y + cb.y + cb.h) / 2, size: 30, weight: 600, color, visible: false });
          return { thm: t, clue: c, verdict: v };
        };
        const rows = [
          row(40, 'If $n$ is odd, then $7n + 2$ is odd.', 'the hypothesis gives $n = 2k + 1$', 'direct', C.blue),
          row(160, 'If $n^2$ is not divisible by $4$, then $n$ is odd.', 'a “not” gives nothing; $n = 2k$ gives $n^2 = 4k^2$', 'contrapositive', C.teal),
          row(320, 'If $x^3$ is irrational, then $x$ is irrational.', '$x = a/b$ gives $x^3 = a^3/b^3$', 'contrapositive', C.teal),
        ];
        const signals = s.text('Signals for the contrapositive: a hypothesis that says **not** (irrational, not divisible), a conclusion with **or**, a conclusion simpler than the hypothesis.', { y: 490, size: 30, width: 860, color: C.yellow, visible: false });
        return { rows, signals };
      },
      steps: [
        {
          say: 'How do you choose? Ask which assumption hands you a formula. If $n${n} is odd, then $7n + 2${seven n plus two} is odd: the hypothesis gives $n = 2k + 1${n equals two k plus one}, so go direct.',
          do: async (s, o) => {
            const r = o.rows[0];
            await r.thm.fadeIn();
            await r.clue.fadeIn();
            await r.verdict.fadeIn({ shift: [-12, 0] });
          },
        },
        {
          say: 'If $n^2${n squared} is not divisible by four, then $n${n} is odd. A not gives you nothing to unpack, but the negated conclusion, $n${n} even, gives $n^2 = 4k^2${n squared equals four k squared}. Irrational works the same way.',
          do: async (s, o) => {
            for (const r of o.rows.slice(1)) {
              await r.thm.fadeIn();
              await r.clue.fadeIn();
              await r.verdict.fadeIn({ shift: [-12, 0] });
            }
          },
        },
        {
          say: 'So watch for these signals: a hypothesis that says not, a conclusion with an or, or a conclusion about something simpler than the hypothesis. Each points to the contrapositive.',
          do: async (s, o) => {
            await o.signals.fadeIn();
            await s.ring(o.signals, { color: 'yellow', shape: 'box' });
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-parity',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper. Prove this one by contrapositive, and write the first line carefully.',
      prompt: WO.prompt,
      answer: WO.answer,
      hints: WO.hints,
      solution: WO.solution,
      rubric: WO.rubric,
      generate(rand) {
        for (;;) {
          const a = rand.int(1, 6);
          const b = rand.int(-8, 8);
          const c = rand.pick([1, 3, 5, 7, 9, 11, 13]);
          if (mod(a + b, 2) !== 1) continue;
          if (a === 1 && b === 2 && c === 5) continue; // the lecture's own example
          if (a === 3 && b === 2 && c === 7) continue; // the fixed problem
          return parityItem(a, b, c, rand.pick(['A', 'B']));
        }
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-contrapositive',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the method in your own words.',
      prompt: 'Why does proving “if not $q$, then not $p$” prove “if $p$, then $q$”? Why doesn’t proving “if $q$, then $p$” do the same? And how do you decide that a theorem is easier by contrapositive?',
      points: [
        '$p \\to q$ and $\\neg q \\to \\neg p$ are logically equivalent: both are false only when $p$ is true and $q$ is false.',
        'The converse $q \\to p$ is not equivalent to $p \\to q$ (they differ in two rows), so proving it proves a different statement.',
        'The proof assumes the negated conclusion and derives the negated hypothesis; with two hypotheses, keep one, negate the conclusion, and refute the other.',
        'Choose it when the negated conclusion gives a formula (even, rational) and the hypothesis does not (a “not”, irrational), or when the conclusion is an “or”.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $p \\to q \\equiv \\neg q \\to \\neg p$: prove the contrapositive, and you have proved the theorem. The converse is a different claim.', 120),
          recapItem(s, '• First line: “We prove the contrapositive, so suppose ¬(conclusion).” Last line: ¬(hypothesis), then the theorem restated.', 260),
          recapItem(s, '• Use it when “not”, “irrational” or “or” makes the direct road stall.', 400, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'A conditional and its contrapositive are equivalent, so proving one proves the other. The converse is not.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Announce the method, assume the negated conclusion, derive the negated hypothesis, and restate the theorem at the end.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Reach for it when a not, an irrational, or an or makes the direct road stall. Next: proof by contradiction.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
