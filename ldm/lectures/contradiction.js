/**
 * Lecture 13 · Proof by contradiction (ldm/PLAN.md). CSE 2400 schedule: Sep 17.
 *
 * Beat design:
 *   assume-opposite   a log-audit argument as a proof (assume the opposite, reach r and ¬r), then the truth table of ¬t → (r ∧ ¬r)
 *   negate-theorem    step one is negating the theorem: quantifier rules, three theorems beside their negations
 *   no-solution       a pointer stepping by 4 and 10 never reaches offset 7: the number line, then the parity proof
 *   try-negation      (try) the right first line for “every nonempty finite list has a largest element”
 *   log-plan          is log₂ 3 (bits per ternary digit) a fraction? scratch pad reaches 2^a = 3^b; powers of 2 even, of 3 odd
 *   log-proof         the written proof that log₂ 3 is irrational
 *   fill-log          (blanks) the same argument for log₅ 2
 *   compressor        no lossless compressor shortens every 3-bit file: 8 files, 7 shorter strings, a forced collision
 *   primes-4k3-idea   odd primes split by remainder mod 4; the product fact; the experiment N = 4·3·7·11 − 1 = 13·71
 *   primes-4k3-proof  the written proof that there are infinitely many primes of the form 4k + 3
 *   try-proof-types   (try) which outline is a proof by contradiction
 *   types-compared    direct / contrapositive / contradiction side by side; contrapositive as a special contradiction
 *   trap-negation     a “proof” that negates “no pair” as “every pair”; struck, then the right negation
 *   wo-log            (workout, generate) prove log_b m irrational when b and m have opposite parity
 *   explain-contradiction (explain) what you assume, why a contradiction proves the theorem, how it differs
 *   recap             three lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { equivalent, evaluate, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- helpers

const mod = (a, m) => ((a % m) + m) % m;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const isPrime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d !== 0);
/** Prime factorization by trial division. */
function factor(n) {
  const out = [];
  for (let d = 2; d * d <= n; d++) while (n % d === 0) (out.push(d), (n /= d));
  if (n > 1) out.push(n);
  return out;
}
const parityWord = (n) => (mod(n, 2) ? '\\text{odd}' : '\\text{even}');

function expect(cond, msg) {
  if (!cond) throw new Error(`contradiction: ${msg}`);
}

// ---------------------------------------------------------------- data (computed, then checked)

// the shape: ¬t → (r ∧ ¬r) has the same column as t
expect(equivalent('~t -> (r & ~r)', 't', ['t', 'r']), 'contradiction form');

// steps of 4 and 10: every reachable offset is even, 7 never appears
const STEP = [4, 10];
const TARGET = 7;
const REACH = [...new Set(range(-8, 8).flatMap((x) => range(-8, 8).map((y) => STEP[0] * x + STEP[1] * y)))].filter((v) => v >= 0 && v <= 14).sort((a, b) => a - b);
expect(REACH.every((v) => mod(v, 2) === 0) && !REACH.includes(TARGET) && mod(TARGET, 2) === 1, 'reachable offsets are even');
expect(REACH.length === 8, 'every even offset from 0 to 14 is reachable');
const TARGET_HALF = Math.floor(TARGET / 2); // 7 = 2·3 + 1

// log₂ 3: the decimals on stage, and the parity of the powers
const LOG23 = Math.log2(3).toFixed(5);
const NEAR = (19 / 12).toFixed(5);
expect(LOG23 !== NEAR && Math.abs(Math.log2(3) - 19 / 12) < 0.002, '19/12 is close but not equal');
const POW2 = range(1, 5).map((k) => 2 ** k);
const POW3 = range(1, 5).map((k) => 3 ** k);
expect(POW2.every((v) => mod(v, 2) === 0) && POW3.every((v) => mod(v, 2) === 1), 'powers of 2 even, of 3 odd');

// the compressor: all 3-bit files against all shorter strings
const BITS = 3;
const strings = (n) => (n === 0 ? [''] : strings(n - 1).flatMap((s) => [`${s}0`, `${s}1`]));
const FILES = strings(BITS);
const SHORTER = range(0, BITS - 1).flatMap((n) => strings(n));
expect(FILES.length === 8 && SHORTER.length === 7 && SHORTER.length === 2 ** BITS - 1, '8 files, 7 shorter strings');
const SHORTER_LABELS = SHORTER.map((s) => (s === '' ? '\\varepsilon' : s));
// each file gets a fresh output while one is left; the last file must reuse the last output
const SEND = FILES.map((_, i) => Math.min(i, SHORTER.length - 1));
expect(new Set(SEND).size === SHORTER.length && SEND.length > SHORTER.length, 'a forced collision');
const COUNT_TEX = `${range(0, BITS - 1).map((n) => `2^${n}`).join(' + ')} = ${SHORTER.length} < ${FILES.length} = 2^${BITS}`;

// primes of the form 4k + 3
for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) expect((4 * a + 1) * (4 * b + 1) === 4 * (4 * a * b + a + b) + 1, 'the 4k + 1 product fact');
const ODD_PRIMES = range(3, 47).filter(isPrime);
const LIST = [3, 7, 11];
expect(LIST.every((p) => isPrime(p) && p % 4 === 3), 'the experiment list');
const PROD = LIST.reduce((a, b) => a * b, 1);
const N = 4 * PROD - 1;
const N_FACT = factor(N);
const N_NEW = N_FACT.filter((p) => p % 4 === 3 && !LIST.includes(p));
expect(N === 923 && N % 4 === 3 && N_FACT.join(',') === '13,71' && N_NEW.join(',') === '71', 'N = 923 = 13 · 71, and 71 is new');
const factTex = (p) => `\\col{${p % 4 === 1 ? 'teal' : 'orange'}}{${p}}`;

// trap: 6x + 9y = 4 has no integer solutions because 3 ∤ 4
expect(mod(4, 3) !== 0, '3 does not divide 4');

// blanks: log₅ 2 (5 odd, 2 even)
expect(parityWord(5) !== parityWord(2), 'log₅ 2 has bases of opposite parity');

// ---------------------------------------------------------------- workout item

/** log_b m with b, m ≥ 2 of opposite parity: b^r = m^s is even = odd. */
function logItem(b, m) {
  expect(b >= 2 && m >= 2 && mod(b + m, 2) === 1, `log_${b} ${m} needs opposite parity`);
  for (let r = 1n; r <= 8n; r++) for (let s = 1n; s <= 8n; s++) expect(BigInt(b) ** r !== BigInt(m) ** s, 'no small rational value');
  const L = `\\log_{${b}} ${m}`;
  const bEven = mod(b, 2) === 0;
  const evenSide = bEven ? `${b}^r` : `${m}^s`;
  const oddSide = bEven ? `${m}^s` : `${b}^r`;
  const evenBase = bEven ? b : m;
  const oddBase = bEven ? m : b;
  const evenExp = bEven ? 'r' : 's';
  return {
    prompt: `Prove by contradiction that $${L}$ is irrational.`,
    answer: { type: 'proof' },
    hints: [`Suppose $${L} = r/s$. Why can you take $r$ and $s$ positive?`, `Turn the log into a power and raise both sides to the power $s$: compare the parity of the two sides.`],
    solution: [
      `**Proof.** Suppose, for contradiction, that $${L}$ is rational. Since $${m} > 1$ and $${b} > 1$, $${L} > 0$, so $${L} = r/s$ for some positive integers $r$ and $s$.`,
      `By the definition of the logarithm, $${b}^{r/s} = ${m}$. Raising both sides to the power $s$ gives $${b}^r = ${m}^s$.`,
      `Since $${evenExp} \\ge 1$ and $${evenBase}$ is even, $${evenSide}$ is even. Since $${oddBase}$ is odd, $${oddSide}$ is a product of odd numbers, so it is odd.`,
      `So the integer $${b}^r = ${m}^s$ is both even and odd, which is impossible. Therefore $${L}$ is irrational. ∎`,
    ],
    rubric: [
      `Starts with the correct negation: suppose $${L}$ is rational, $${L} = r/s$ with integers $r, s$, $s \\ne 0$.`,
      'Justifies positive $r$ and $s$ (the log is positive), or otherwise handles the signs.',
      `Derives $${b}^r = ${m}^s$ correctly from the definition of the logarithm.`,
      'Shows one side is even and the other odd, and names that as the contradiction before concluding.',
    ],
  };
}
const WO = logItem(3, 10);

// ---------------------------------------------------------------- lecture

export default {
  id: 'contradiction',
  title: 'Proof by contradiction',
  goals: [
    'Explain why reaching a contradiction from ¬t proves t',
    'Write the negation of a theorem as the first line of a proof by contradiction',
    'Prove irrationality and infinitude results by contradiction',
    'Tell direct proof, contrapositive and contradiction apart by what they assume and what they reach',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'assume-opposite',
      title: 'Assume the opposite',
      scene(s) {
        const claim = s.text('**Claim.** User 7 never logged in.', { y: 50, size: 34, visible: false });
        const p = s.proof({ y: 95, width: 880, height: 465, size: 30 });
        const t = s.truthTable({
          x: 480,
          y: 285,
          size: 32,
          vars: ['t', 'r'],
          visible: false,
          cols: [
            { tex: '\\neg t', key: 'nt', fn: (v) => evaluate('~t', v) },
            { tex: 'r \\land \\neg r', key: 'rr', fn: (v) => evaluate('r & ~r', v) },
            { tex: '\\neg t \\to (r \\land \\neg r)', key: 'imp', fn: (v) => evaluate('~t -> (r & ~r)', v) },
          ],
        });
        const form = s.tex('\\neg t \\to (r \\land \\neg r) \\;\\equiv\\; t', { y: 500, size: 38, color: C.green, visible: false });
        return { claim, p, t, form };
      },
      steps: [
        {
          say: 'Suppose you claim that user seven never logged in. You can’t watch every moment, so argue like a detective: suppose they did log in.',
          do: async (s, o) => {
            await o.claim.fadeIn();
            await o.p.add('Suppose, for contradiction, that user 7 logged in.', { kind: 'assume', why: 'the opposite' });
          },
        },
        {
          say: 'Every login writes a line to the audit log, so the log has a line for user seven. But you checked, and the log has no such line. Both can’t be true.',
          do: async (s, o) => {
            await o.p.add('Every login is logged, so the log has a line for user 7.', { why: 'how logins work' });
            await o.p.add('The log has no line for user 7.', { why: 'we checked' });
            await o.p.add('Lines 2 and 3 contradict each other.', { kind: 'contradiction', why: '$r$ and $\\neg r$' });
          },
        },
        {
          say: 'The assumption led to something impossible, so the assumption is false: user seven never logged in. That is proof by contradiction.',
          do: async (s, o) => {
            await o.p.add('So user 7 never logged in.', { kind: 'conclude', why: 'assumption false' });
            await o.p.qed();
          },
        },
        {
          say: 'In symbols: to prove $t${t}, assume not $t${t} and derive some $r${r} together with not $r${r}. The table shows why that works: the implication is true exactly in the rows where $t${t} is true.',
          do: async (s, o) => {
            await s.all(o.p.fadeOut(), o.claim.fadeOut());
            await o.t.fadeIn();
            await o.t.fillColumn('nt', { gap: 160 });
            await o.t.fillColumn('rr', { gap: 160 });
            await o.t.fillColumn('imp', { gap: 200 });
            await s.all(o.t.highlightCol('t', 'green'), o.t.highlightCol('imp', 'green'));
            await o.form.write();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'negate-theorem',
      title: 'Step one: negate the theorem',
      scene(s) {
        const rules = s.tex('\\neg\\,\\forall x\\, P(x) \\equiv \\exists x\\, \\neg P(x) \\qquad \\neg\\,\\exists x\\, P(x) \\equiv \\forall x\\, \\neg P(x)', { y: 60, size: 34, visible: false });
        const headL = s.text('Theorem', { x: 245, y: 135, size: 30, weight: 600, color: C.muted, visible: false });
        const headR = s.text('Suppose, for contradiction, …', { x: 705, y: 135, size: 30, weight: 600, color: C.muted, visible: false });
        const rows = [
          ['No integers $x, y$ satisfy $4x + 10y = 7$.', 'Some integers $x, y$ satisfy $4x + 10y = 7$.'],
          ['$\\log_2 3$ is irrational.', '$\\log_2 3$ is rational: $\\log_2 3 = a/b$.'],
          ['If $p$, then $q$.', '$p$ and $\\neg q$.'],
        ].map(([l, r], i) => {
          const y = 215 + i * 95;
          return {
            l: s.text(l, { x: 245, y, size: 30, width: 380, visible: false }),
            arrow: s.arrow(447, y, 503, y, { color: C.muted, width: 3, visible: false }),
            r: s.text(r, { x: 705, y, size: 30, width: 380, color: C.blue, visible: false }),
          };
        });
        const note = s.text('The negation is your **assumption**: it hands you an object to work with.', { y: 515, size: 30, width: 860, color: C.green, visible: false });
        return { rules, headL, headR, rows, note };
      },
      steps: [
        {
          say: 'A proof by contradiction starts from the negation of the theorem, so negate it precisely. Recall the quantifier rules: not for all becomes there exists, not; and not there exists becomes for all, not.',
          do: async (s, o) => {
            await o.rules.write({ duration: 1200 });
            await s.all(o.headL.fadeIn(), o.headR.fadeIn());
          },
        },
        {
          say: 'No integers $x${x} and $y${y} satisfy $4x + 10y = 7${four x plus ten y equals seven}. Its negation: some integers do. Now you hold two concrete numbers.',
          do: async (s, o) => {
            const r = o.rows[0];
            await r.l.fadeIn();
            await r.arrow.draw({ duration: 400 });
            await r.r.fadeIn();
          },
        },
        {
          say: 'The number $\\log_2 3${log base two of three} is irrational. Negation: it is rational, so it equals some fraction $a/b${a over b}.',
          do: async (s, o) => {
            const r = o.rows[1];
            await r.l.fadeIn();
            await r.arrow.draw({ duration: 400 });
            await r.r.fadeIn();
          },
        },
        {
          say: 'And an implication, if $p${p} then $q${q}, fails only when $p${p} holds and $q${q} does not. So to prove an implication by contradiction, assume both: $p${p}, and not $q${q}.',
          do: async (s, o) => {
            const r = o.rows[2];
            await r.l.fadeIn();
            await r.arrow.draw({ duration: 400 });
            await r.r.fadeIn();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'no-solution',
      title: 'Steps of 4 and 10 never reach 7',
      scene(s) {
        const hook = s.text('Steps of $\\pm 4$ and $\\pm 10$ bytes: can a pointer reach offset $7$?', { y: 50, size: 30, visible: false });
        const nl = s.numberLine({ x: 480, y: 150, width: 800, range: [0, 14], ticks: 1, labels: true, size: 30, visible: false });
        const p = s.proof({ y: 220, width: 900, height: 345, size: 30 });
        return { hook, nl, p };
      },
      steps: [
        {
          say: 'A pointer moves forward or back in steps of four bytes and ten bytes. Which offsets can it reach? Every one we find is even, and seven never shows up.',
          do: async (s, o) => {
            await s.all(o.hook.fadeIn(), o.nl.fadeIn());
            await s.stagger(REACH.map((v) => () => o.nl.point(v, { color: 'green' })), 150);
            await o.nl.marker(TARGET, { label: '?', color: 'red' });
          },
        },
        {
          say: 'Claim: no integers $x${x} and $y${y} satisfy $4x + 10y = 7${four x plus ten y equals seven}. Suppose, for contradiction, that some do.',
          do: async (s, o) => {
            await o.p.add(`**Proof.** Suppose, for contradiction, that integers $x, y$ satisfy $${STEP[0]}x + ${STEP[1]}y = ${TARGET}$.`, { kind: 'assume', why: 'negation' });
          },
        },
        {
          say: 'Factor out two: seven equals two times, $2x + 5y${two x plus five y}. That is an integer, so seven is even.',
          do: async (s, o) => {
            await o.p.add(`Then $${TARGET} = 2(${STEP[0] / 2}x + ${STEP[1] / 2}y)$.`, { why: 'factor out 2' });
            await o.p.add(`$${STEP[0] / 2}x + ${STEP[1] / 2}y \\in \\mathbb{Z}$, so $${TARGET}$ is even.`, { why: 'definition of even' });
          },
        },
        {
          say: 'But seven is two times three, plus one, so it is odd, and no integer is both. The assumption was false: no such integers exist.',
          do: async (s, o) => {
            await s.all(o.hook.fadeOut(), o.nl.fadeOut());
            await o.p.add(`But $${TARGET} = 2 \\cdot ${TARGET_HALF} + 1$ is odd; no integer is both.`, { kind: 'contradiction', why: 'parity' });
            await o.p.add(`Therefore no integers satisfy $${STEP[0]}x + ${STEP[1]}y = ${TARGET}$.`, { kind: 'conclude', why: 'contradiction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-negation',
      kind: 'try',
      title: 'The first line',
      say: 'Your turn. Pick the right first line for this proof by contradiction.',
      prompt: 'Theorem: every nonempty finite list of integers has a largest element.\n\nWhich sentence correctly starts a proof by contradiction?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '“Suppose some nonempty finite list of integers has no largest element.”', why: 'Right: “not every list has one” means “some list has none”, with the same kind of list.' },
        { id: 'b', label: '“Suppose every nonempty finite list of integers has no largest element.”', why: 'The negation of “for all” is “there exists … not”, not “for all … not”. This assumes far too much.' },
        { id: 'c', label: '“Suppose some list of integers has no largest element.”', why: 'The negation keeps the domain: nonempty and finite. Without them the assumption is simply true (the list of all integers) and no contradiction will come.' },
        { id: 'd', label: '“Suppose some nonempty finite list of integers has a smallest element.”', why: 'That is not a negation of the theorem at all; it is a different (true) statement.' },
      ],
      hint: '$\\neg \\forall L\\, P(L) \\equiv \\exists L\\, \\neg P(L)$, with $L$ ranging over the same domain.',
      solution: [
        'The theorem is $\\forall L\\, P(L)$, where $L$ ranges over nonempty finite lists of integers and $P(L)$ says “$L$ has a largest element”. Its negation is $\\exists L\\, \\neg P(L)$: some nonempty finite list has no largest element.',
        'From there the proof can go on: compare the elements one by one, keeping the larger; after finitely many comparisons the survivor is at least every element, which contradicts the assumption.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'log-plan',
      title: 'Is $\\log_2 3$ a fraction?',
      scene(s) {
        const top = s.text('One ternary digit carries $\\log_2 3$ bits of information.', { y: 50, size: 30, visible: false });
        const dec = s.tex(`\\log_2 3 = ${LOG23}\\ldots \\qquad \\tfrac{19}{12} = ${NEAR}\\ldots`, { y: 110, size: 36, visible: false });
        const pad = s.scratch({ x: 40, y: 160, w: 470, h: 390, title: 'suppose it is a fraction', visible: false });
        const h2 = s.text('powers of 2', { x: 730, y: 215, size: 30, weight: 600, color: C.blue, visible: false });
        const p2 = s.tex(`${POW2.join(',\\ ')},\\ \\ldots`, { x: 730, y: 265, size: 34, color: C.blue, visible: false });
        const n2 = s.text('all even', { x: 730, y: 312, size: 30, color: C.muted, visible: false });
        const h3 = s.text('powers of 3', { x: 730, y: 390, size: 30, weight: 600, color: C.red, visible: false });
        const p3 = s.tex(`${POW3.join(',\\ ')},\\ \\ldots`, { x: 730, y: 440, size: 34, color: C.red, visible: false });
        const n3 = s.text('all odd', { x: 730, y: 487, size: 30, color: C.muted, visible: false });
        return { top, dec, pad, h2, p2, n2, h3, p3, n3 };
      },
      steps: [
        {
          say: 'A ternary digit, one of three values, carries $\\log_2 3${log base two of three} bits of information: about one point five eight five. That is close to $19/12${nineteen twelfths}. Is it exactly some fraction?',
          do: async (s, o) => {
            await o.top.fadeIn();
            await o.dec.write();
          },
        },
        {
          say: 'Suppose, for contradiction, that it is: $\\log_2 3 = a/b${log base two of three equals a over b}. Three is bigger than one, so the log is positive, and we may take $a${a} and $b${b} to be positive integers.',
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add('\\log_2 3 = a/b', { color: 'blue' });
            await o.pad.add('$a, b$ positive integers', { color: 'blue' });
          },
        },
        {
          say: 'Undo the log: two to the power $a/b${a over b} equals three. Raise both sides to the power $b${b}: $2^a = 3^b${two to the a equals three to the b}.',
          do: async (s, o) => {
            await o.pad.add('2^{a/b} = 3');
            o.key = o.pad.add('2^a = 3^b', { color: 'yellow' });
            await o.key;
          },
        },
        {
          say: 'Now compare the two sides. Every power of two is even, and every power of three is odd. One integer cannot be both.',
          do: async (s, o) => {
            await s.all(o.h2.fadeIn(), o.p2.fadeIn({ delay: 150 }), o.n2.fadeIn({ delay: 400 }));
            await s.all(o.h3.fadeIn(), o.p3.fadeIn({ delay: 150 }), o.n3.fadeIn({ delay: 400 }));
            await s.ring(o.key, { color: 'red', shape: 'box' });
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'log-proof',
      title: 'The proof, written',
      scene(s) {
        const p = s.proof({ y: 40, width: 900, height: 525, size: 30 });
        return { p };
      },
      steps: [
        {
          say: 'Write it up. Announce the assumption, then name the fraction: since three is bigger than one, the log is positive, so $a${a} and $b${b} are positive integers.',
          do: async (s, o) => {
            await o.p.add('**Proof.** Suppose, for contradiction, that $\\log_2 3$ is rational.', { kind: 'assume', why: 'negation' });
            await o.p.add('Since $3 > 1$, $\\log_2 3 > 0$, so $\\log_2 3 = a/b$ with $a, b \\in \\mathbb{Z}^+$.', { why: 'definition of rational' });
          },
        },
        {
          say: 'Rewrite the log as a power, then clear the fraction in the exponent: $2^a = 3^b${two to the a equals three to the b}.',
          do: async (s, o) => {
            await o.p.add('Then $2^{a/b} = 3$, so $2^a = 3^b$.', { why: 'definition of log' });
          },
        },
        {
          say: 'Two to a positive power is two times an integer, so it is even. Three to the $b${b} is a product of odd numbers, so it is odd.',
          do: async (s, o) => {
            o.l4 = o.p.add('Since $a \\ge 1$, $2^a = 2 \\cdot 2^{a-1}$ is even.', { why: 'definition of even' });
            await o.l4;
            await o.p.add('$3^b$ is a product of odd numbers, so it is odd.', { why: 'odd times odd is odd' });
            await o.p.note(o.l4, 'this is where $a > 0$ matters', { color: 'yellow' });
          },
        },
        {
          say: 'The same integer is even and odd: a contradiction. So $\\log_2 3${log base two of three} is irrational.',
          do: async (s, o) => {
            await o.p.add('So the integer $2^a = 3^b$ is both even and odd.', { kind: 'contradiction', why: 'lines 4 and 5' });
            await o.p.add('Therefore $\\log_2 3$ is irrational.', { kind: 'conclude', why: 'contradiction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'fill-log',
      kind: 'blanks',
      title: 'Fill in the proof',
      say: 'Run the same argument for log base five of two.',
      prompt: 'Complete the proof by contradiction that $\\log_5 2$ is irrational.',
      lines: [
        ['\\text{Suppose } \\log_5 2 = \\tfrac{r}{s},\\ r, s \\in \\mathbb{Z}^+. \\text{ Then }', { id: 'eq', chips: ['5^r = 2^s', '5^s = 2^r', '2^r = 5^s'], answer: '5^r = 2^s', hint: 'From $5^{r/s} = 2$, raise both sides to the power $s$.' }, '.'],
        ['5^r \\text{ is }', { id: 'p1', chips: ['\\text{odd}', '\\text{even}'], answer: parityWord(5) }, '\\text{ and } 2^s \\text{ is }', { id: 'p2', chips: ['\\text{odd}', '\\text{even}'], answer: parityWord(2) }, '\\text{ because } s \\ge ', { id: 's1', answer: { type: 'number', value: 1 }, hint: 'Why is $2^s$ a multiple of $2$?' }, '.'],
        ['\\text{No integer is }', { id: 'why', chips: ['\\text{both even and odd}', '\\text{both positive and negative}', '\\text{irrational}'], answer: '\\text{both even and odd}' }, '\\text{, so } \\log_5 2 \\text{ is }', { id: 'c', chips: ['\\text{irrational}', '\\text{rational}', '\\text{negative}'], answer: '\\text{irrational}' }, '.'],
      ],
      solution: [
        'From $\\log_5 2 = r/s$ we get $5^{r/s} = 2$, and raising both sides to the power $s$ gives $5^r = 2^s$. (We may take $r, s$ positive because $2 > 1$ makes the log positive.)',
        '$5^r$ is a product of odd numbers, so it is odd. Since $s \\ge 1$, $2^s = 2 \\cdot 2^{s-1}$ is even.',
        'One integer cannot be both even and odd: that contradiction shows $\\log_5 2$ is irrational.',
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'compressor',
      title: 'No compressor shrinks every file',
      scene(s) {
        const map = s.mapDiagram({ domain: FILES, codomain: SHORTER_LABELS, labels: ['files', 'outputs'], x: 270, y: 315, gap: 280, spacing: 54, size: 34, visible: false });
        const claim = s.text('**Claim.** No lossless compressor makes every 3-bit file shorter.', { x: 730, y: 95, size: 30, width: 360, visible: false });
        const count = s.tex(COUNT_TEX, { x: 730, y: 215, size: 30, visible: false });
        const concl = s.text('Two files share an output, so one cannot be recovered: **contradiction**.', { x: 730, y: 345, size: 30, width: 360, color: C.red, visible: false });
        const general = s.text('Any length $n$: $2^n$ files, only $2^n - 1$ shorter strings.', { x: 730, y: 480, size: 30, width: 360, color: C.green, visible: false });
        return { map, claim, count, concl, general };
      },
      steps: [
        {
          say: 'A lossless compressor must be undoable, so different files need different outputs. Claim: no lossless compressor makes every three-bit file shorter.',
          do: async (s, o) => {
            await o.map.fadeIn();
            await o.claim.fadeIn();
          },
        },
        {
          say: 'Suppose, for contradiction, that one does. There are eight three-bit files, but only seven shorter strings: the empty string, two of length one, and four of length two.',
          do: async (s, o) => {
            await o.count.write();
          },
        },
        {
          say: 'Send the files to outputs, each to a fresh one. After seven files every output is taken, so the eighth must share.',
          do: async (s, o) => {
            await s.stagger(SEND.map((j, i) => () => o.map.addArrow(i, j, { duration: 420 })), 260);
            await o.map.showCollision();
          },
        },
        {
          say: 'Two files with the same output can’t both be recovered, so the compressor isn’t lossless: a contradiction. The count works for any length $n${n}: $2^n${two to the n} files, but only $2^n - 1${two to the n, minus one} shorter strings.',
          do: async (s, o) => {
            await o.concl.fadeIn();
            await o.general.fadeIn();
          },
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'primes-4k3-idea',
      title: 'Primes of the form 4k + 3',
      scene(s) {
        const step = 840 / (ODD_PRIMES.length - 1);
        const primes = ODD_PRIMES.map((p, i) => s.tex(String(p), { x: 60 + i * step, y: 65, size: 30, visible: false }));
        const leg1 = s.text('$4k + 1$', { x: 330, y: 118, size: 30, color: C.teal, visible: false });
        const leg3 = s.text('$4k + 3$', { x: 630, y: 118, size: 30, color: C.orange, visible: false });
        const fact = s.defCard({ kind: 'note', title: 'Fact', y: 160, anchor: [0.5, 0], width: 860, body: 'A product of numbers of the form $4k + 1$ has that form too: $(4a + 1)(4b + 1) = 4(4ab + a + b) + 1$.', visible: false });
        const e1 = s.tex(`N = 4 \\cdot ${LIST.join(' \\cdot ')} - 1 = ${N} = 4 \\cdot ${(N - 3) / 4} + 3`, { y: 385, size: 34, visible: false });
        const e2 = s.tex(`${N} = ${N_FACT.map(factTex).join(' \\cdot ')}`, { y: 452, size: 34, visible: false });
        const e3 = s.text(`$${N_NEW[0]}$ has the form $4k + 3$, and it is not on the list.`, { y: 520, size: 30, color: C.green, visible: false });
        return { primes, leg1, leg3, fact, e1, e2, e3 };
      },
      steps: [
        {
          say: 'Every odd prime is one more or three more than a multiple of four: five and thirteen are the first kind, three, seven and eleven the second. Claim: there are infinitely many of the second kind.',
          do: async (s, o) => {
            await s.stagger(o.primes.map((m) => () => m.fadeIn({ shift: [0, 8] })), 70);
            await s.all(...o.primes.map((m, i) => m.recolor(ODD_PRIMES[i] % 4 === 1 ? C.teal : C.orange)), o.leg1.fadeIn(), o.leg3.fadeIn());
          },
        },
        {
          say: 'First a fact: multiply numbers of the first kind, and you stay in the first kind. Expanding $(4a + 1)(4b + 1)${four a plus one, times four b plus one} gives four times an integer, plus one.',
          do: (s, o) => o.fact.reveal(),
        },
        {
          say: 'Now an experiment. Take the list three, seven, eleven, multiply, times four, minus one: nine hundred twenty-three, which is three more than a multiple of four.',
          do: async (s, o) => {
            await o.e1.write({ duration: 1300 });
          },
        },
        {
          say: 'Factor it: thirteen times seventy-one. Not every factor can be of the first kind, and indeed seventy-one is of the second kind, and it is not on our list.',
          do: async (s, o) => {
            await o.e2.write();
            await o.e3.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'primes-4k3-proof',
      title: 'Infinitely many primes of the form 4k + 3',
      scene(s) {
        const p = s.proof({ y: 35, width: 900, height: 530, size: 30 });
        return { p };
      },
      steps: [
        {
          say: 'Now the proof. Suppose, for contradiction, that only finitely many primes have the form $4k + 3${four k plus three}, and list them all: $p_1${p one} through $p_m${p m}.',
          do: async (s, o) => {
            await o.p.add('**Proof.** Suppose, for contradiction, that $p_1, \\dots, p_m$ are all the primes of the form $4k + 3$.', { kind: 'assume', why: 'negation' });
          },
        },
        {
          say: 'Build $N${N}: four times their product, minus one. Like nine hundred twenty-three, $N${N} is odd and three more than a multiple of four.',
          do: async (s, o) => {
            await o.p.add('Let $N = 4p_1 p_2 \\cdots p_m - 1 = 4(p_1 \\cdots p_m - 1) + 3$.', { why: 'build a number' });
            await o.p.add('$N$ is odd, so each prime factor of $N$ is odd: of the form $4k + 1$ or $4k + 3$.', { why: 'odd numbers' });
          },
        },
        {
          say: 'If every prime factor had the form $4k + 1${four k plus one}, the fact says $N${N} would too. So some prime factor $q${q} has the form $4k + 3${four k plus three}, and since the list is complete, $q${q} is on it.',
          do: async (s, o) => {
            await o.p.add('If all had the form $4k + 1$, so would $N$. So some prime $q \\mid N$ has the form $4k + 3$.', { why: 'the fact' });
            await o.p.add('Then $q = p_i$ for some $i$, so $q \\mid 4p_1 \\cdots p_m$.', { why: 'list complete' });
          },
        },
        {
          say: 'So $q${q} divides both $N${N} and four times the product, hence their difference, which is one. No prime divides one: contradiction.',
          do: async (s, o) => {
            await o.p.add('So $q \\mid 4p_1 \\cdots p_m - N = 1$. But $q > 1$.', { kind: 'contradiction', why: 'divides both' });
            await o.p.add('Therefore there are infinitely many primes of the form $4k + 3$.', { kind: 'conclude', why: 'contradiction' });
            await o.p.qed();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-proof-types',
      kind: 'try',
      title: 'Which method is this?',
      say: 'Tell the methods apart by how they start and how they end.',
      prompt: 'Four outlines for proving $p \\to q$. Which one is a proof by contradiction?',
      answer: { type: 'choice', value: 'c' },
      choices: [
        { id: 'a', label: 'Assume $p$. … Therefore $q$.', why: 'That is a direct proof.' },
        { id: 'b', label: 'Assume $\\neg q$. … Therefore $\\neg p$.', why: 'That is a proof by contrapositive: a direct proof of $\\neg q \\to \\neg p$.' },
        { id: 'c', label: 'Assume $p$ and $\\neg q$. … Therefore $r$ and $\\neg r$, for some statement $r$.', why: 'Right: assume the negation of $p \\to q$, which is $p \\land \\neg q$, and reach an impossibility.' },
        { id: 'd', label: 'Assume $q$. … Therefore $p$.', why: 'That proves the converse, $q \\to p$, which is a different statement.' },
      ],
      hint: 'What is the negation of $p \\to q$?',
      solution: [
        '$\\neg(p \\to q) \\equiv p \\land \\neg q$. A proof by contradiction assumes exactly that and derives a contradiction $r \\land \\neg r$.',
        'Direct: assume $p$, reach $q$. Contrapositive: assume $\\neg q$, reach $\\neg p$. Assuming $q$ and reaching $p$ proves the converse instead.',
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'types-compared',
      title: 'Three ways to prove p → q',
      scene(s) {
        const head = ['method', 'assume', 'derive'].map((t, i) => s.text(t, { x: [190, 500, 760][i], y: 60, size: 30, weight: 600, color: C.muted, visible: false }));
        const rows = [
          ['direct', 'p', 'q', C.blue],
          ['contrapositive', '\\neg q', '\\neg p', C.teal],
          ['contradiction', 'p \\land \\neg q', 'r \\land \\neg r', C.red],
        ].map(([m, a, d, color], i) => {
          const y = 125 + i * 65;
          return [s.text(m, { x: 190, y, size: 32, weight: 600, color, visible: false }), s.tex(a, { x: 500, y, size: 34, visible: false }), s.tex(d, { x: 760, y, size: 34, visible: false })];
        });
        const recast = s.tex('\\underbrace{p \\land \\neg q}_{\\text{assume}} \\;\\Longrightarrow\\; \\underbrace{\\neg p}_{\\text{from } \\neg q} \\;\\Longrightarrow\\; \\col{red}{p \\land \\neg p}', { y: 390, size: 34, visible: false });
        const reach = s.text('Contradiction also proves statements that are not implications: $\\log_2 3 \\notin \\mathbb{Q}$, infinitely many primes $4k + 3$.', { y: 505, size: 30, width: 860, color: C.green, visible: false });
        return { head, rows, recast, reach };
      },
      steps: [
        {
          say: 'Line up the three methods for proving if $p${p} then $q${q}. Direct: assume $p${p}, reach $q${q}. Contrapositive: assume not $q${q}, reach not $p${p}.',
          do: async (s, o) => {
            await s.all(...o.head.map((m) => m.fadeIn()));
            for (const r of o.rows.slice(0, 2)) await s.all(r[0].fadeIn({ shift: [-10, 0] }), r[1].fadeIn({ delay: 150 }), r[2].fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'Contradiction: assume $p${p} and not $q${q}, and reach any statement together with its negation. You get two assumptions, but no fixed target.',
          do: (s, o) => {
            const r = o.rows[2];
            return s.all(r[0].fadeIn({ shift: [-10, 0] }), r[1].fadeIn({ delay: 150 }), r[2].fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'A contrapositive proof is a special case. Assume $p${p} and not $q${q}; the contrapositive argument turns not $q${q} into not $p${p}; and now you hold $p${p} and not $p${p} at once.',
          do: async (s, o) => {
            await o.recast.write({ duration: 1300 });
          },
        },
        {
          say: 'And contradiction reaches further: it proves statements that are not implications at all, like an irrational logarithm, or infinitely many primes.',
          do: (s, o) => o.reach.fadeIn(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'trap-negation',
      title: 'The trap: the wrong negation',
      scene(s) {
        const thm = s.text('**Claim.** No integers $x, y$ satisfy $6x + 9y = 4$.', { y: 50, size: 32, visible: false });
        const p = s.proof({ y: 95, width: 880, height: 210, size: 30 });
        const stamp = s.stamp('wrong negation', { x: 740, y: 365, size: 30, color: 'red' });
        const fix = s.text('Correct start: suppose **some** integers $x, y$ satisfy $6x + 9y = 4$. Then $4 = 3(2x + 3y)$, so $3$ divides $4$, which is false.', { y: 470, size: 30, width: 840, color: C.green, visible: false });
        return { thm, p, stamp, fix };
      },
      steps: [
        {
          say: 'Here is a short proof of a true claim: no integers $x${x} and $y${y} satisfy $6x + 9y = 4${six x plus nine y equals four}. Read its first line.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            o.l1 = o.p.add('**Proof.** Suppose, for contradiction, that **every** pair of integers satisfies $6x + 9y = 4$.', { kind: 'assume' });
            await o.l1;
            await o.p.add('Take $x = y = 0$: then $0 = 4$.');
            await o.p.add('That is impossible, so the claim holds. ∎', { kind: 'contradiction' });
            await o.p.highlight(o.l1, 'yellow');
          },
        },
        {
          say: 'The claim says no pair works. Its negation is that some pair works, not that every pair does. With some pair, you don’t get to choose the numbers, so zero and zero prove nothing.',
          do: async (s, o) => {
            await o.p.unhighlight(o.l1);
            for (let i = 0; i < 3; i++) await o.p.strike(i);
            await o.stamp.slam();
          },
        },
        {
          say: 'Assume what the negation really gives you: some integers with $6x + 9y = 4${six x plus nine y equals four}. Then four is three times an integer, so three divides four, which is false.',
          do: (s, o) => o.fix.fadeIn(),
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-log',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper. Prove this one by contradiction, and name the contradiction at the end.',
      prompt: WO.prompt,
      answer: WO.answer,
      hints: WO.hints,
      solution: WO.solution,
      rubric: WO.rubric,
      generate(rand) {
        for (;;) {
          const b = rand.int(2, 12);
          const m = rand.int(2, 30);
          if (mod(b + m, 2) !== 1) continue;
          if ((b === 2 && m === 3) || (b === 5 && m === 2) || (b === 3 && m === 10)) continue; // shown in the lecture or fixed
          return logItem(b, m);
        }
      },
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-contradiction',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain the method in your own words.',
      prompt: 'What exactly do you assume at the start of a proof by contradiction, and why does reaching a contradiction prove the theorem? How is it different from a proof by contrapositive?',
      points: [
        'You assume the negation of the theorem, stated precisely (for “for all”, there exists a counterexample; for $p \\to q$, $p$ and $\\neg q$).',
        'You derive some statement together with its negation; a true assumption can never lead to that, so the assumption is false and the theorem is true.',
        'A contrapositive proof assumes only $\\neg q$ and has a fixed target, $\\neg p$; a contradiction proof may use both $p$ and $\\neg q$ and may contradict anything.',
        'Contradiction also proves statements that are not implications, such as irrationality or “infinitely many”.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Assume the negation of the theorem, negated precisely: ∀ becomes ∃, “if $p$ then $q$” becomes $p \\land \\neg q$.', 120),
          recapItem(s, '• Reach some $r$ and $\\neg r$, and say what was contradicted. Then the theorem holds.', 260),
          recapItem(s, '• Natural for negative claims: irrational, no solution, infinitely many, impossible.', 400, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Start from the negation of the theorem, and negate it precisely: for all becomes there exists, and an implication becomes $p${p} and not $q${q}.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Reason until a statement and its negation both hold, and say what was contradicted. The assumption was false, so the theorem is true.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Reach for it when the claim is negative: irrational, no solution, infinitely many, impossible. Next: proofs by cases, and if and only if.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
