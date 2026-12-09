/**
 * Lecture 14 · Proof by cases and biconditional proofs (ldm/PLAN.md). CSE 2400 schedule: Sep 17.
 *
 * Beat design:
 *   split-domain     n² + 3n + 5 is odd for every tested n, but n has no formula; split the integers into even and odd
 *   two-cases        the written proof: Case 1 (n = 2k), Case 2 (n = 2k + 1), and why the cases cover ℤ
 *   three-cases      keys hashed to bucket n² mod 3: bucket 2 stays empty; cases n = 3k, 3k + 1, 3k + 2
 *   try-valid-split  (try) which division into cases misses part of the domain (answer computed by sampling)
 *   overlap-ok       max(x, 4 − x) ≥ 2 for two servers: cases x ≥ 2 and x ≤ 2 on a number line; overlap is fine
 *   wlog             opposite parity ⇒ m² + n² odd: the two cases are mirror images, so “without loss of generality”
 *   wlog-trap        a WLOG “proof” that m + 2n is odd; the skipped case is a counterexample; WLOG needs symmetry
 *   fill-cases       (blanks) both cases of “3n² + n + 4 is even”, and why they cover ℤ
 *   iff-structure    truth table: p ↔ q ≡ (p → q) ∧ (q → p) ≡ (p → q) ∧ (¬p → ¬q); the two-part plan
 *   iff-proof        n odd ⇔ n² + 4n odd: (→) direct, (←) by contrapositive
 *   try-direction    (try) 6 | n ? 3 | n: one direction, the other, or both (answer computed)
 *   iff-chain        5x − 3 > 2x + 9 ⇔ x > 4 in one reversible chain; squaring is one-way; definitions are iffs
 *   wo-cases         (workout, generate) a quadratic parity claim by cases
 *   wo-iff           (workout, generate) n odd ⇔ an + b has a given parity, both directions
 *   explain-cases-iff (explain) valid cases, WLOG, two directions
 *   recap            three lines
 */
import { C } from '../../lectern/src/core/stage.js';
import { equivalent, evaluate, recapItem } from './_logic-lib.js';

// ---------------------------------------------------------------- polynomial helpers (coefficients low → high)

const mod = (a, m) => ((a % m) + m) % m;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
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
const parity = (n) => (mod(n, 2) ? 'odd' : 'even');
/** a·n + b as TeX. */
const linTex = (a, b) => `${a === 1 ? '' : a}n ${b < 0 ? '-' : '+'} ${Math.abs(b)}`;

function expect(cond, msg) {
  if (!cond) throw new Error(`cases-iff: ${msg}`);
}

// ---------------------------------------------------------------- data (computed, then checked)

// n^2 + 3n + 5 is odd: two cases
const E1 = [5, 3, 1];
const E1_TEX = ptex(E1, 'n');
const E1_NS = range(-3, 4);
const E1_VALS = E1_NS.map((n) => pev(E1, n));
expect(E1_VALS.every((v) => mod(v, 2) === 1), 'the sample values are odd');
const E1_EVEN = subst(E1, 2, 0);
const E1_ODD = subst(E1, 2, 1);
const E1_EVEN_F = divForm(E1_EVEN, 2);
const E1_ODD_F = divForm(E1_ODD, 2);
expect(E1_EVEN_F?.r === 1 && E1_ODD_F?.r === 1, 'both cases odd');

// n^2 mod 3: hash buckets and three cases
const KEYS = range(0, 8);
const BUCKET = KEYS.map((n) => mod(n * n, 3));
const BUCKETS = [0, 1, 2].map((b) => KEYS.filter((_, i) => BUCKET[i] === b));
expect(BUCKETS[2].length === 0, 'bucket 2 stays empty');
const SQ = [0, 0, 1];
const SQ_CASES = [0, 1, 2].map((r) => {
  const sq = subst(SQ, 3, r);
  const f = divForm(sq, 3);
  return { r, form: r ? `3k + ${r}` : '3k', sq: ptex(sq), f };
});
expect(SQ_CASES.every((c) => c.f && c.f.r !== 2), 'no square leaves remainder 2');

// try: valid divisions into cases, checked on sample points
const INTS = range(-30, 30);
const REALS = [...new Set(range(-60, 60).flatMap((k) => [k, k / 2, k / 3]))];
const SPLITS = {
  a: { dom: INTS, cases: [(n) => n <= 4, (n) => n >= 5] },
  b: { dom: REALS, cases: [(x) => x < 1, (x) => x > 1] },
  c: { dom: REALS, cases: [(x) => x <= 0, (x) => x >= 0] },
  d: { dom: INTS, cases: [(n) => mod(n, 3) === 0, (n) => mod(n, 3) === 1, (n) => mod(n + 1, 3) === 0] },
};
const MISSED = Object.fromEntries(Object.entries(SPLITS).map(([k, sp]) => [k, sp.dom.filter((v) => !sp.cases.some((c) => c(v)))]));
const INVALID = Object.keys(MISSED).filter((k) => MISSED[k].length);
expect(INVALID.length === 1, 'exactly one invalid split');
const MISSED_PT = MISSED[INVALID[0]][0];

// max(x, 4 - x) >= 2, with the cases x >= 2 and x <= 2 (overlapping at 2)
const SPLIT_AT = 2;
for (let x = -5; x <= 9; x += 0.25) expect(Math.max(x, 4 - x) >= 2 && (x >= SPLIT_AT || x <= SPLIT_AT), 'max claim');

// WLOG: m = 2a, n = 2b + 1 gives m^2 + n^2 = 2(2a^2 + 2b^2 + 2b) + 1; and the formula is symmetric
for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) expect((2 * a) ** 2 + (2 * b + 1) ** 2 === 2 * (2 * a * a + 2 * b * b + 2 * b) + 1, 'WLOG algebra');
// WLOG trap: the first counterexample to “opposite parity ⇒ m + 2n odd”
const CE = (() => {
  for (let m = 1; m <= 9; m++) for (let n = 1; n <= 9; n++) if (mod(m + n, 2) === 1 && mod(m + 2 * n, 2) === 0) return { m, n, v: m + 2 * n };
  return null;
})();
expect(CE && CE.m === 2 && CE.n === 1 && CE.v === 4, 'counterexample m = 2, n = 1');

// blanks: 3n^2 + n + 4 is even
const FC = [4, 1, 3];
const FC_EVEN = subst(FC, 2, 0);
const FC_ODD = subst(FC, 2, 1);
const FC_EVEN_F = divForm(FC_EVEN, 2);
const FC_ODD_F = divForm(FC_ODD, 2);
expect(FC_EVEN_F?.r === 0 && FC_ODD_F?.r === 0, 'both cases even');
const FC_C1_CHIPS = [ptex(FC_EVEN_F.q), ptex(padd(FC_EVEN_F.q, [2])), ptex(FC_EVEN)];
const FC_EXP_CHIPS = [ptex(FC_ODD), ptex(padd(padd(pscale([0, 0, 4], 3), [1, 4]), [5, 2])) /* the 3 on the k² term only */, ptex(padd(pscale([0, 4, 4], 3), [5, 2])) /* lost the +1 of the square */];
const FC_C2_CHIPS = [ptex(FC_ODD_F.q), ptex(padd(FC_ODD_F.q, [4])), ptex(FC_ODD)];
expect([FC_C1_CHIPS, FC_EXP_CHIPS, FC_C2_CHIPS].every((cs) => new Set(cs).size === cs.length), 'distinct chips');

// biconditional: n odd ⇔ n^2 + 4n odd
const E6 = [0, 4, 1];
const E6_TEX = ptex(E6, 'n');
const E6_ODD = subst(E6, 2, 1);
const E6_EVEN = subst(E6, 2, 0);
const E6_ODD_F = divForm(E6_ODD, 2);
const E6_EVEN_F = divForm(E6_EVEN, 2);
expect(E6_ODD_F?.r === 1 && E6_EVEN_F?.r === 0, 'n^2 + 4n has the parity of n');
expect(equivalent('p <-> q', '(p -> q) & (q -> p)') && equivalent('p <-> q', '(p -> q) & (~p -> ~q)'), 'biconditional forms');

// try: 6 | n  ?  3 | n
const NS = range(-60, 60);
const FWD = NS.every((n) => mod(n, 6) !== 0 || mod(n, 3) === 0);
const BWD = NS.every((n) => mod(n, 3) !== 0 || mod(n, 6) === 0);
const BWD_CE = NS.find((n) => n > 0 && mod(n, 3) === 0 && mod(n, 6) !== 0);
const DIR = FWD && BWD ? 'both' : FWD ? 'fwd' : BWD ? 'bwd' : 'none';

// a reversible chain: 5x − 3 > 2x + 9 ⇔ 3x − 3 > 9 ⇔ 3x > 12 ⇔ x > 4
const CHAIN = [(x) => 5 * x - 3 > 2 * x + 9, (x) => 3 * x - 3 > 9, (x) => 3 * x > 12, (x) => x > 4];
for (let x = -10; x <= 10; x += 0.125) expect(CHAIN.every((f) => f(x) === CHAIN[0](x)), 'the chain is an equivalence');
const SQ_CE = -3;
expect(SQ_CE ** 2 === 9 && SQ_CE !== 3, 'squaring is one-way');

// ---------------------------------------------------------------- workout items

/** a n^2 + b n + c with a + b even: the parity is c's in both cases. */
function casesItem(a, b, c) {
  expect(mod(a + b, 2) === 0, 'a + b must be even');
  const cs = [c, b, a];
  const P = ptex(cs, 'n');
  const target = parity(c);
  for (let n = -12; n <= 12; n++) expect(parity(pev(cs, n)) === target, `${P} is always ${target}`);
  const ev = subst(cs, 2, 0);
  const od = subst(cs, 2, 1);
  const evF = divForm(ev, 2);
  const odF = divForm(od, 2);
  const shape = target === 'odd' ? '2m + 1' : '2m';
  return {
    prompt: `Prove by cases: for every integer $n$, $${P}$ is ${target}.`,
    answer: { type: 'proof' },
    hints: ['Every integer is even or odd: two cases, each with its own formula for $n$.', `In each case substitute, expand, and write the result as $${shape}$ with $m$ an integer.`],
    solution: [
      '**Proof.** Let $n$ be an integer. Every integer is even or odd, so we consider two cases.',
      `**Case 1: $n$ is even.** Then $n = 2k$ for some integer $k$, and $${P} = ${ptex(ev)} = ${evF.tex}$. Since $${ptex(evF.q)}$ is an integer, $${P}$ is ${target}.`,
      `**Case 2: $n$ is odd.** Then $n = 2k + 1$ for some integer $k$, and $${P} = ${ptex(od)} = ${odF.tex}$. Since $${ptex(odF.q)}$ is an integer, $${P}$ is ${target}.`,
      `The two cases cover every integer, so $${P}$ is ${target} for every integer $n$. ∎`,
    ],
    rubric: [
      'Names the cases (even, odd) and says why they cover every integer.',
      'Unpacks each case with its own formula: $n = 2k$ and $n = 2k + 1$.',
      `Correct expansions, each written as $${shape}$ with $m$ an integer.`,
      'Concludes for every integer, after both cases.',
    ],
  };
}
const WO_CASES = casesItem(5, 1, 2);

/** n odd ⇔ a n + b has the parity it has when n is odd (a odd). */
function iffItem(a, b) {
  expect(mod(a, 2) === 1 && b !== 0, 'a odd, b nonzero');
  const L = linTex(a, b);
  const target = parity(a + b); // its parity when n is odd
  const other = target === 'odd' ? 'even' : 'odd';
  const fw = divForm([a + b, 2 * a], 2);
  const bw = divForm([b, 2 * a], 2);
  expect(parity(fw.r) === target && parity(bw.r) === other, 'the two directions');
  for (let n = -12; n <= 12; n++) expect((parity(n) === 'odd') === (parity(a * n + b) === target), `n odd iff ${L} ${target}`);
  return {
    prompt: `Prove: for every integer $n$, $n$ is odd if and only if $${L}$ is ${target}.`,
    answer: { type: 'proof' },
    hints: ['Two directions. Forwards: assume $n$ is odd and compute.', `Backwards: prove the contrapositive, “if $n$ is even, then $${L}$ is ${other}”.`],
    solution: [
      '**Proof.** Let $n$ be an integer. We prove both directions.',
      `**($\\rightarrow$)** Suppose $n$ is odd, so $n = 2k + 1$ for some integer $k$. Then $${L} = ${a}(2k + 1) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${ptex([a + b, 2 * a])} = ${fw.tex}$, and $${ptex(fw.q)}$ is an integer, so $${L}$ is ${target}.`,
      `**($\\leftarrow$)** We prove the contrapositive: suppose $n$ is even, so $n = 2k$. Then $${L} = ${ptex([b, 2 * a])} = ${bw.tex}$, and $${ptex(bw.q)}$ is an integer, so $${L}$ is ${other}, not ${target}.`,
      `Both directions hold, so $n$ is odd if and only if $${L}$ is ${target}. ∎`,
    ],
    rubric: [
      'Splits the proof into two labelled directions.',
      `($\\rightarrow$) assumes $n$ odd and shows $${L}$ is ${target}, with a named integer.`,
      `($\\leftarrow$) either assumes $${L}$ ${target} and shows $n$ odd, or (contrapositive) assumes $n$ even and shows $${L}$ ${other}.`,
      'Neither direction assumes what it is proving; concludes the biconditional.',
    ],
  };
}
const WO_IFF = iffItem(5, 8);

// ---------------------------------------------------------------- lecture

export default {
  id: 'cases-iff',
  title: 'Proof by cases and biconditional proofs',
  goals: [
    'Structure a proof by cases and check that the cases cover the whole domain',
    'Choose useful cases: parity, remainders, signs and order',
    'Use “without loss of generality” only when the cases are symmetric',
    'Prove an “if and only if” in two directions, or by one chain of reversible steps',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'split-domain',
      title: 'Split the domain',
      scene(s) {
        const thm = s.text(`**Claim.** For every integer $n$, $${E1_TEX}$ is odd.`, { y: 50, size: 32, visible: false });
        const labN = s.tex('n', { x: 125, y: 130, size: 32, visible: false });
        const labV = s.tex(E1_TEX, { x: 125, y: 195, size: 30, visible: false });
        const xs = E1_NS.map((_, i) => 265 + i * 88);
        const ns = E1_NS.map((n, i) => s.tex(String(n), { x: xs[i], y: 130, size: 32, visible: false }));
        const vs = E1_VALS.map((v, i) => s.tex(String(v), { x: xs[i], y: 195, size: 32, visible: false }));
        const ev = s.text('$n$ even: $n = 2k$', { x: 290, y: 285, size: 32, color: C.blue, visible: false });
        const od = s.text('$n$ odd: $n = 2k + 1$', { x: 670, y: 285, size: 32, color: C.orange, visible: false });
        const card = s.defCard({
          y: 345,
          anchor: [0.5, 0],
          width: 860,
          title: 'Proof by cases',
          body: 'Split the domain into classes that together **cover every element**, and prove the claim separately in each class.',
          visible: false,
        });
        return { thm, labN, labV, ns, vs, ev, od, card };
      },
      steps: [
        {
          say: 'Claim: for every integer $n${n}, $n^2 + 3n + 5${n squared plus three n plus five} is odd. Test a few values: every one is odd. But a proof needs a formula for $n${n}, and an arbitrary integer has none.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await s.all(o.labN.fadeIn(), o.labV.fadeIn());
            await s.stagger(o.ns.map((m, i) => () => s.all(m.fadeIn(), o.vs[i].fadeIn({ delay: 120 }))), 160);
            await s.all(...o.vs.map((m) => m.recolor(C.green)));
          },
        },
        {
          say: 'So split the integers into classes you can describe. Every integer is even or odd, and each class comes with a formula: $n = 2k${n equals two k}, or $n = 2k + 1${n equals two k plus one}.',
          do: async (s, o) => {
            await s.all(...o.ns.map((m, i) => m.recolor(mod(E1_NS[i], 2) ? C.orange : C.blue)));
            await o.ev.fadeIn();
            await o.od.fadeIn();
          },
        },
        {
          say: 'Prove the claim separately in each class. Because the classes cover every integer, the claim then holds for all of them. That is a proof by cases.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'two-cases',
      title: 'Two cases, written out',
      scene(s) {
        const p = s.proof({ y: 40, width: 900, height: 525, size: 30 });
        return { p };
      },
      steps: [
        {
          say: 'Start by naming the split and why it covers everything: every integer is even or odd.',
          do: async (s, o) => {
            await o.p.add(`**Proof.** Let $n$ be an integer. Then $n$ is even or $n$ is odd.`, { kind: 'assume', why: 'every integer' });
          },
        },
        {
          say: 'Case one: $n${n} is even, so $n = 2k${n equals two k}. Substitute: the result is two times an integer, plus one. Odd.',
          do: async (s, o) => {
            await o.p.add('**Case 1:** $n$ is even, so $n = 2k$ for some $k \\in \\mathbb{Z}$.', { why: 'definition of even', kind: 'assume' });
            await o.p.add(`$${E1_TEX} = ${ptex(E1_EVEN)} = ${E1_EVEN_F.tex}$, which is odd.`, { indent: 1, why: 'algebra' });
          },
        },
        {
          say: 'Case two: $n${n} is odd, so $n = 2k + 1${n equals two k plus one}. Substitute and regroup: again two times an integer, plus one.',
          do: async (s, o) => {
            await o.p.add('**Case 2:** $n$ is odd, so $n = 2k + 1$ for some $k \\in \\mathbb{Z}$.', { why: 'definition of odd', kind: 'assume' });
            await o.p.add(`$${E1_TEX} = ${ptex(E1_ODD)} = ${E1_ODD_F.tex}$, which is odd.`, { indent: 1, why: 'algebra' });
          },
        },
        {
          say: 'Close by saying that the cases cover every integer, so the claim holds for every integer.',
          do: async (s, o) => {
            await o.p.add(`In both cases $${E1_TEX}$ is odd, and the cases cover every integer.`, { kind: 'conclude', why: 'proof by cases' });
            await o.p.qed();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'three-cases',
      title: 'Three cases: squares in a hash table',
      scene(s) {
        const bx = [250, 480, 710];
        const boxes = bx.map((x) => s.rect(x - 95, 130, 190, 105, { color: C.muted, width: 2, radius: 12, visible: false }));
        const bl = bx.map((x, b) => s.text(`bucket ${b}`, { x, y: 258, size: 30, color: C.muted, visible: false }));
        const slot = KEYS.map((_, i) => {
          const b = BUCKET[i];
          const j = BUCKETS[b].indexOf(KEYS[i]);
          return [bx[b] - 55 + (j % 3) * 55, 160 + Math.floor(j / 3) * 46];
        });
        const keys = KEYS.map((n, i) => s.tex(String(n), { x: 120 + i * 90, y: 70, size: 32, visible: false }));
        const lefts = SQ_CASES.map((c, i) => s.tex(`n = ${c.form}`, { x: 60, y: 320 + i * 62, size: 32, anchor: [0, 0.5], visible: false }));
        const rights = SQ_CASES.map((c, i) => s.tex(`n^2 = ${c.sq} = ${c.f.tex}`, { x: 255, y: 320 + i * 62, size: 30, anchor: [0, 0.5], visible: false }));
        const note = s.text('No case leaves remainder $2$: bucket $2$ is never used.', { y: 520, size: 30, color: C.green, visible: false });
        return { boxes, bl, slot, keys, lefts, rights, note };
      },
      steps: [
        {
          say: 'A hash function puts the key $n${n} in bucket $n^2 \\bmod 3${n squared mod three}: the remainder when $n^2${n squared} is divided by three. Hash the keys zero to eight, and bucket two stays empty.',
          do: async (s, o) => {
            await s.all(...o.boxes.map((b) => b.fadeIn()), ...o.bl.map((t) => t.fadeIn()));
            await s.stagger(o.keys.map((k) => () => k.fadeIn({ shift: [0, 8] })), 80);
            await s.stagger(o.keys.map((k, i) => () => k.moveTo(o.slot[i][0], o.slot[i][1], { duration: 600 })), 140);
            await s.ring(o.boxes[2], { color: 'yellow', shape: 'box' });
          },
        },
        {
          say: 'To prove that bucket two is never used, split by the remainder of $n${n} itself: $n${n} is $3k${three k}, $3k + 1${three k plus one}, or $3k + 2${three k plus two}. Every integer is exactly one of these.',
          do: (s, o) => s.stagger(o.lefts.map((m) => () => m.fadeIn({ shift: [-10, 0] })), 300),
        },
        {
          say: 'Square each form. The first is three times an integer: remainder zero. The other two are three times an integer, plus one: remainder one.',
          do: (s, o) => s.stagger(o.rights.map((m) => () => m.write()), 700),
        },
        {
          say: 'Three cases cover every integer, and none of them lands in bucket two. Parity is not the only split: choose the classes that hand you formulas.',
          do: async (s, o) => {
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-valid-split',
      kind: 'try',
      title: 'Do the cases cover everything?',
      say: 'Check the coverage. Which split leaves a gap?',
      prompt: 'Which of these is **not** a valid set of cases for a proof by cases?',
      answer: { type: 'choice', value: INVALID[0] },
      choices: [
        { id: 'a', label: '$n$ an integer. Case 1: $n \\le 4$. Case 2: $n \\ge 5$.', why: 'Valid: no integer lies strictly between $4$ and $5$.' },
        { id: 'b', label: '$x$ a real number. Case 1: $x < 1$. Case 2: $x > 1$.', why: `Not valid: $x = ${MISSED_PT}$ is in neither case. Use $x \\le 1$ in one of them.` },
        { id: 'c', label: '$x$ a real number. Case 1: $x \\le 0$. Case 2: $x \\ge 0$.', why: 'Valid: every real number is in a case. Zero is in both, and overlap is allowed.' },
        { id: 'd', label: '$n$ an integer. Case 1: $n = 3k$. Case 2: $n = 3k + 1$. Case 3: $n = 3k - 1$.', why: 'Valid: $3k - 1 = 3(k - 1) + 2$, so these are the three remainders mod $3$ in disguise.' },
      ],
      hint: 'Look for a single value of the domain that no case contains.',
      solution: [
        `The cases $x < 1$ and $x > 1$ both leave out $x = ${MISSED_PT}$, so a proof using them says nothing about that value.`,
        'The other splits each cover their whole domain: integers have no gap between $4$ and $5$, the cases $x \\le 0$ and $x \\ge 0$ overlap at $0$ (allowed), and $3k$, $3k + 1$, $3k - 1$ are the remainders $0$, $1$, $2$.',
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'overlap-ok',
      title: 'Cases may overlap',
      scene(s) {
        const story = s.text('Split $4$ units of work: $x$ on one server, $4 - x$ on the other.', { y: 55, size: 30, visible: false });
        const claim = s.tex('\\textbf{Claim: } \\max(x,\\, 4 - x) \\ge 2 \\text{ for every real } x', { y: 103, size: 34, visible: false });
        const nl = s.numberLine({ x: 480, y: 210, width: 760, range: [-1, 5], ticks: 1, labels: true, size: 30, visible: false });
        const c1 = s.text('Case 1: $x \\ge 2$', { x: 740, y: 158, size: 30, color: C.blue, visible: false });
        const c2 = s.text('Case 2: $x \\le 2$', { x: 220, y: 158, size: 30, color: C.orange, visible: false });
        const p = s.proof({ y: 262, width: 900, height: 303, size: 30 });
        return { story, claim, nl, c1, c2, p };
      },
      steps: [
        {
          say: 'Split four units of work between two servers: $x${x} on one, and $4 - x${four minus x} on the other. Claim: the busier server carries at least two, that is, $\\max(x, 4 - x) \\ge 2${the max of x and four minus x is at least two}.',
          do: async (s, o) => {
            await o.story.fadeIn();
            await o.claim.write();
            await o.nl.fadeIn();
          },
        },
        {
          say: 'Case one: $x \\ge 2${x at least two}. The max is at least $x${x}, which is at least two.',
          do: async (s, o) => {
            await s.all(o.nl.interval(SPLIT_AT, Infinity, { color: 'blue' }), o.c1.fadeIn());
            await o.p.add('**Case 1:** $x \\ge 2$. Then $\\max(x, 4 - x) \\ge x \\ge 2$.', { why: 'max ≥ each entry' });
          },
        },
        {
          say: 'Case two: $x \\le 2${x at most two}. Then $4 - x \\ge 2${four minus x is at least two}, and the max is at least that.',
          do: async (s, o) => {
            await s.all(o.nl.interval(-Infinity, SPLIT_AT, { color: 'orange' }), o.c2.fadeIn());
            await o.p.add('**Case 2:** $x \\le 2$. Then $4 - x \\ge 2$, so $\\max(x, 4 - x) \\ge 4 - x \\ge 2$.', { why: 'subtract from 4' });
          },
        },
        {
          say: 'The point $x = 2${x equals two} sits in both cases, and that is fine. Cases must cover everything; they are allowed to overlap.',
          do: async (s, o) => {
            await o.nl.point(SPLIT_AT, { color: 'yellow' });
            await o.p.add('Every real $x$ is in a case ($x = 2$ is in both), so the claim holds.', { kind: 'conclude', why: 'cases cover $\\mathbb{R}$' });
            await o.p.qed();
          },
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'wlog',
      title: 'Without loss of generality',
      scene(s) {
        const thm = s.text('**Claim.** If integers $m$ and $n$ have opposite parity, then $m^2 + n^2$ is odd.', { y: 72, size: 30, width: 880, visible: false });
        const h1 = s.text('**Case 1:** $m$ even, $n$ odd.', { x: 60, y: 140, size: 30, anchor: [0, 0.5], color: C.blue, visible: false });
        const b1 = s.tex('m = 2a,\\, n = 2b + 1:\\; m^2 + n^2 = 2(2a^2 + 2b^2 + 2b) + 1', { x: 60, y: 190, size: 30, anchor: [0, 0.5], visible: false });
        const h2 = s.text('**Case 2:** $m$ odd, $n$ even.', { x: 60, y: 258, size: 30, anchor: [0, 0.5], color: C.orange, visible: false });
        const b2 = s.tex('m = 2b + 1,\\, n = 2a:\\; m^2 + n^2 = 2(2a^2 + 2b^2 + 2b) + 1', { x: 60, y: 308, size: 30, anchor: [0, 0.5], visible: false });
        const swap = s.text('swap the names $m \\leftrightarrow n$: the claim reads the same', { y: 372, size: 30, color: C.teal, visible: false });
        const wlog = s.text('**Proof.** Without loss of generality, $m$ is even and $n$ is odd. Then $m = 2a$, $n = 2b + 1$, and $m^2 + n^2 = 2(2a^2 + 2b^2 + 2b) + 1$ is odd. ∎', { y: 482, size: 30, width: 860, color: C.green, visible: false });
        return { thm, h1, b1, h2, b2, swap, wlog };
      },
      steps: [
        {
          say: 'Claim: if integers $m${m} and $n${n} have opposite parity, then $m^2 + n^2${m squared plus n squared} is odd. There are two cases: $m${m} even and $n${n} odd, or the other way round.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.h1.fadeIn({ shift: [-10, 0] });
            await o.h2.fadeIn({ shift: [-10, 0] });
          },
        },
        {
          say: 'Case one: $m = 2a${m equals two a} and $n = 2b + 1${n equals two b plus one}. Expanding gives two times an integer, plus one: odd.',
          do: (s, o) => o.b1.write({ duration: 1200 }),
        },
        {
          say: 'Case two is the same computation with the letters swapped, because $m^2 + n^2${m squared plus n squared} doesn’t change when you swap $m${m} and $n${n}.',
          do: async (s, o) => {
            await o.b2.write({ duration: 1200 });
            await o.swap.fadeIn();
            await s.all(o.h2.recolor(C.muted), o.b2.recolor(C.muted));
          },
        },
        {
          say: 'So write only one case: without loss of generality, $m${m} is even and $n${n} is odd. The phrase promises the reader that the other case is identical up to renaming.',
          do: async (s, o) => {
            await o.wlog.fadeIn();
            await s.ring(o.wlog, { color: 'green', shape: 'box' });
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'wlog-trap',
      title: 'When “without loss of generality” lies',
      scene(s) {
        const thm = s.text('**Claim?** If $m, n$ have opposite parity, then $m + 2n$ is odd.', { y: 50, size: 30, visible: false });
        const p = s.proof({ y: 95, width: 880, height: 150, size: 30 });
        const test = s.tex(`m = ${CE.m},\\ n = ${CE.n}:\\quad m + 2n = ${CE.v} \\text{ is even}`, { y: 300, size: 34, color: C.red, visible: false });
        const stamp = s.stamp('false claim', { x: 480, y: 375, size: 30, color: 'red' });
        const why = s.text('Swapping $m$ and $n$ turns $m + 2n$ into $n + 2m$: the skipped case is a different computation. WLOG needs a statement that reads the same after the swap.', { y: 490, size: 30, width: 860, visible: false });
        return { thm, p, test, stamp, why };
      },
      steps: [
        {
          say: 'Here is a claim with a slick proof: if $m${m} and $n${n} have opposite parity, then $m + 2n${m plus two n} is odd. Without loss of generality, $m${m} is odd and $n${n} is even, so the sum is odd plus even: odd.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('**Proof.** Without loss of generality, $m$ is odd and $n$ is even.', { kind: 'assume' });
            await o.p.add('Then $m + 2n$ is odd plus even, so it is odd. ∎', { kind: 'conclude' });
          },
        },
        {
          say: 'Test the case it skipped: $m = 2${m equals two} and $n = 1${n equals one} give $m + 2n = 4${m plus two n equals four}, which is even. The claim is false.',
          do: async (s, o) => {
            await o.test.write();
            await o.stamp.slam();
            await s.all(o.p.strike(0), o.p.strike(1));
          },
        },
        {
          say: 'Swapping $m${m} and $n${n} turns $m + 2n${m plus two n} into $n + 2m${n plus two m}, a different expression, so the skipped case was not the same proof. Use without loss of generality only when the statement is symmetric in the roles you swap.',
          do: (s, o) => o.why.fadeIn(),
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'fill-cases',
      kind: 'blanks',
      title: 'Fill in both cases',
      say: 'Fill in both cases of this proof.',
      prompt: `Claim: for every integer $n$, $${ptex(FC, 'n')}$ is even. Complete the proof by cases.`,
      lines: [
        [`\\textbf{Case 1: } n = 2k. \\quad ${ptex(FC, 'n')} = ${ptex(FC_EVEN)}`],
        [`\\phantom{\\textbf{Case 1: } n = 2k. \\quad ${ptex(FC, 'n')}} = 2\\,(`, { id: 'c1', chips: FC_C1_CHIPS, answer: FC_C1_CHIPS[0], hint: 'Halve every coefficient.' }, ')'],
        ['\\textbf{Case 2: } n = ', { id: 'form', chips: ['2k + 1', '2k', 'k + 1'], answer: '2k + 1' }, '.'],
        [`${ptex(FC, 'n')} = `, { id: 'exp', chips: FC_EXP_CHIPS, answer: FC_EXP_CHIPS[0], hint: '$3(2k + 1)^2 = 3(4k^2 + 4k + 1)$; then add $2k + 1$ and $4$.' }],
        [`\\phantom{${ptex(FC, 'n')}} = 2\\,(`, { id: 'c2', chips: FC_C2_CHIPS, answer: FC_C2_CHIPS[0] }, ')'],
        ['\\text{The cases cover } \\mathbb{Z} \\text{ because every integer is }', { id: 'cover', chips: ['\\text{even or odd}', '\\text{positive or negative}', '\\text{prime or composite}'], answer: '\\text{even or odd}' }, '.'],
      ],
      solution: [
        `Case 1: $n = 2k$ gives $${ptex(FC, 'n')} = ${ptex(FC_EVEN)} = ${FC_EVEN_F.tex}$, which is even.`,
        `Case 2: $n = 2k + 1$ gives $3(4k^2 + 4k + 1) + (2k + 1) + 4 = ${ptex(FC_ODD)} = ${FC_ODD_F.tex}$, which is even. The other expansions apply the $3$ to only one term or drop the $+1$ of $(2k + 1)^2$.`,
        'Every integer is even or odd, so the two cases cover $\\mathbb{Z}$. “Positive or negative” misses $0$, and “prime or composite” misses $0$, $1$ and the negative integers.',
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'iff-structure',
      title: 'If and only if: two arrows',
      scene(s) {
        const t = s.truthTable({
          x: 480,
          y: 195,
          size: 30,
          vars: ['p', 'q'],
          visible: false,
          cols: [
            { tex: 'p \\leftrightarrow q', key: 'iff', fn: (v) => evaluate('p <-> q', v) },
            { tex: 'p \\to q', key: 'fw', fn: (v) => evaluate('p -> q', v) },
            { tex: 'q \\to p', key: 'bw', fn: (v) => evaluate('q -> p', v) },
            { tex: '(p \\to q) \\land (q \\to p)', key: 'both', fn: (v) => evaluate('(p -> q) & (q -> p)', v) },
          ],
        });
        const alt = s.tex('p \\leftrightarrow q \\;\\equiv\\; (p \\to q) \\land (\\neg p \\to \\neg q)', { y: 395, size: 34, visible: false });
        const plan1 = s.text('$(\\rightarrow)$ assume $p$, show $q$', { x: 230, y: 490, size: 30, color: C.blue, visible: false });
        const plan2 = s.text('$(\\leftarrow)$ assume $q$, show $p$; or assume $\\neg p$, show $\\neg q$', { x: 650, y: 490, size: 30, width: 440, color: C.teal, visible: false });
        return { t, alt, plan1, plan2 };
      },
      steps: [
        {
          say: 'An if and only if makes two promises at once. Fill in $p \\leftrightarrow q${p if and only if q}, then each arrow on its own.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('iff', { gap: 180 });
            await o.t.fillColumn('fw', { gap: 160 });
            await o.t.fillColumn('bw', { gap: 160 });
          },
        },
        {
          say: 'Now and the two arrows together: the column matches the biconditional in every row. So a proof of an if and only if has two parts, one per direction.',
          do: async (s, o) => {
            await o.t.fillColumn('both', { gap: 180 });
            await s.all(o.t.highlightCol('iff', 'green'), o.t.highlightCol('both', 'green'));
          },
        },
        {
          say: 'The backward arrow may be replaced by its contrapositive: if not $p${p}, then not $q${q}. Same meaning, and sometimes an easier second half.',
          do: (s, o) => o.alt.write(),
        },
        {
          say: 'So the plan: forwards, assume $p${p} and show $q${q}. Backwards, assume $q${q} and show $p${p}, or assume not $p${p} and show not $q${q}.',
          do: async (s, o) => {
            await o.plan1.fadeIn({ shift: [-10, 0] });
            await o.plan2.fadeIn({ shift: [-10, 0] });
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'iff-proof',
      title: 'Proving both directions',
      scene(s) {
        const thm = s.text(`**Theorem.** For $n \\in \\mathbb{Z}$: $n$ is odd if and only if $${E6_TEX}$ is odd.`, { y: 48, size: 30, visible: false });
        const p = s.proof({ y: 85, width: 900, height: 480, size: 30 });
        return { thm, p };
      },
      steps: [
        {
          say: 'Theorem: for every integer $n${n}, $n${n} is odd if and only if $n^2 + 4n${n squared plus four n} is odd. Announce the two directions up front.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('**Proof.** Let $n$ be an integer. We prove both directions.', { kind: 'assume', why: 'two parts' });
          },
        },
        {
          say: 'Forwards, directly: $n${n} odd means $n = 2k + 1${n equals two k plus one}, and the expression comes out as two times an integer, plus one.',
          do: async (s, o) => {
            await o.p.add('**($\\rightarrow$)** Suppose $n$ is odd: $n = 2k + 1$ for some $k \\in \\mathbb{Z}$.', { why: 'direct' });
            await o.p.add(`$${E6_TEX} = ${ptex(E6_ODD)} = ${E6_ODD_F.tex}$, which is odd.`, { indent: 1, why: 'algebra' });
          },
        },
        {
          say: 'Backwards, the hypothesis would be about $n^2 + 4n${n squared plus four n}, so use the contrapositive: if $n${n} is even, the expression is even.',
          do: async (s, o) => {
            await o.thm.fadeOut();
            await o.p.add('**($\\leftarrow$)** By contrapositive: suppose $n$ is even, $n = 2k$.', { why: 'contrapositive' });
            await o.p.add(`$${E6_TEX} = ${ptex(E6_EVEN)} = ${E6_EVEN_F.tex}$, which is even.`, { indent: 1, why: 'algebra' });
          },
        },
        {
          say: 'Both directions are done, so the biconditional holds. Label each direction, and make sure neither one assumes what it is proving.',
          do: async (s, o) => {
            await o.p.add(`Both directions hold: $n$ is odd if and only if $${E6_TEX}$ is odd.`, { kind: 'conclude', why: 'both directions' });
            await o.p.qed();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'try-direction',
      kind: 'try',
      title: 'One direction or both?',
      say: 'Which arrow belongs between these two statements?',
      prompt: 'For integers $n$, which arrow is true?\n\n$$6 \\text{ divides } n \\quad \\square \\quad 3 \\text{ divides } n$$',
      answer: { type: 'choice', value: DIR },
      choices: [
        { id: 'fwd', label: '$\\rightarrow$ only', why: `Right: $n = 6k = 3(2k)$, so $6 \\mid n$ gives $3 \\mid n$. The converse fails at $n = ${BWD_CE}$.` },
        { id: 'bwd', label: '$\\leftarrow$ only', why: `Backwards fails: $3 \\mid ${BWD_CE}$ but $6 \\nmid ${BWD_CE}$. And forwards holds, since $6k = 3(2k)$.` },
        { id: 'both', label: '$\\leftrightarrow$', why: `Only one direction holds: $n = ${BWD_CE}$ is divisible by $3$ but not by $6$.` },
        { id: 'none', label: 'neither', why: 'Forwards holds: every multiple of $6$ is $3$ times an even number.' },
      ],
      hint: 'Prove one direction from the definition of divides; for the other, look for a small counterexample.',
      solution: [
        '($\\rightarrow$) If $6 \\mid n$, then $n = 6k = 3(2k)$ with $2k \\in \\mathbb{Z}$, so $3 \\mid n$.',
        `($\\leftarrow$) fails: $${BWD_CE}$ is divisible by $3$ but not by $6$. So only $\\rightarrow$ holds, and an “if and only if” here would be false.`,
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'iff-chain',
      title: 'A chain of equivalences',
      scene(s) {
        const p = s.proof({ y: 40, width: 860, height: 235, size: 32, numbered: false });
        const trap1 = s.tex('x = 3 \\;\\Longrightarrow\\; x^2 = 9', { x: 300, y: 335, size: 34, visible: false });
        const trap2 = s.tex(`x^2 = 9 \\;\\not\\Longrightarrow\\; x = 3 \\quad (x = ${SQ_CE})`, { x: 300, y: 395, size: 34, color: C.red, visible: false });
        const tag = s.text('a one-way step proves only one direction', { x: 720, y: 365, size: 30, width: 320, color: C.yellow, visible: false });
        const def = s.text('Definitions are equivalences: $n$ is even **if and only if** $n = 2k$ for some integer $k$.', { y: 500, size: 30, width: 860, color: C.purple, visible: false });
        return { p, trap1, trap2, tag, def };
      },
      steps: [
        {
          say: 'Sometimes both directions come at once. For real $x${x}: $5x - 3 > 2x + 9${five x minus three is greater than two x plus nine} if and only if $x > 4${x is greater than four}. Each step below can be read in both directions.',
          do: async (s, o) => {
            await o.p.add('5x - 3 > 2x + 9', { tex: true });
            o.c1 = o.p.add('\\iff 3x - 3 > 9', { tex: true, why: 'subtract $2x$' });
            await o.c1;
            o.c2 = o.p.add('\\iff 3x > 12', { tex: true, why: 'add $3$' });
            await o.c2;
            o.c3 = o.p.add('\\iff x > 4', { tex: true, why: 'divide by $3 > 0$' });
            await o.c3;
          },
        },
        {
          say: 'Every step can be undone: subtracting by adding back, and dividing by three, a positive number, by multiplying. So one chain proves both directions.',
          do: (s, o) => s.all(o.p.highlight(o.c1, 'green'), o.p.highlight(o.c2, 'green'), o.p.highlight(o.c3, 'green')),
        },
        {
          say: 'Here’s the trap: squaring is not reversible. $x = 3${x equals three} gives $x^2 = 9${x squared equals nine}, but $x^2 = 9${x squared equals nine} also holds for $x = -3${x equals minus three}. A chain with a one-way step proves only one direction.',
          do: async (s, o) => {
            await o.trap1.write();
            await o.trap2.write();
            await o.tag.fadeIn();
          },
        },
        {
          say: 'Definitions are equivalences too: $n${n} is even means exactly that $n = 2k${n equals two k} for some integer $k${k}. So unpacking a definition is a legal step in either direction.',
          do: (s, o) => o.def.fadeIn(),
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-cases',
      kind: 'workout',
      title: 'Work it out: cases',
      say: 'Grab paper. Prove this claim by cases.',
      prompt: WO_CASES.prompt,
      answer: WO_CASES.answer,
      hints: WO_CASES.hints,
      solution: WO_CASES.solution,
      rubric: WO_CASES.rubric,
      generate(rand) {
        for (;;) {
          const a = rand.int(1, 5);
          const b = rand.int(-7, 7);
          const c = rand.int(-9, 9);
          if (mod(a + b, 2) !== 0 || c === 0) continue;
          if ((a === 1 && b === 3 && c === 5) || (a === 3 && b === 1 && c === 4) || (a === 5 && b === 1 && c === 2)) continue; // shown in the lecture or fixed
          return casesItem(a, b, c);
        }
      },
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-iff',
      kind: 'workout',
      title: 'Work it out: both directions',
      say: 'One more. Prove both directions of this biconditional.',
      prompt: WO_IFF.prompt,
      answer: WO_IFF.answer,
      hints: WO_IFF.hints,
      solution: WO_IFF.solution,
      rubric: WO_IFF.rubric,
      generate(rand) {
        for (;;) {
          const a = rand.pick([3, 5, 7, 9, 11, 13]);
          const b = rand.int(-15, 15);
          if (b === 0 || (a === 5 && b === 8)) continue;
          return iffItem(a, b);
        }
      },
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-cases-iff',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain both techniques in your own words.',
      prompt: 'What makes a set of cases valid, and when may you write “without loss of generality”? What does a proof of “$p$ if and only if $q$” have to contain?',
      points: [
        'The cases must together cover every element of the domain; they may overlap.',
        'Each case gets its own assumption and its own argument, and the proof ends by noting that the cases cover everything.',
        '“Without loss of generality” is allowed only when the skipped cases are the same argument after renaming, which needs a statement symmetric in the swapped roles.',
        'An “if and only if” needs both $p \\to q$ and $q \\to p$ (or its contrapositive $\\neg p \\to \\neg q$), or one chain in which every step is reversible.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• Cases: split the domain into classes that cover it (overlap is fine), prove each case, say why they cover everything.', 120),
          recapItem(s, '• Without loss of generality: only when the other case is the same proof after renaming.', 260),
          recapItem(s, '• If and only if: prove → and ←, or one chain of reversible steps.', 400, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Proof by cases: split the domain into classes that cover it, overlap allowed, prove the claim in each, and say why the cases cover everything.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Without loss of generality saves writing a case only when that case is the same proof after renaming.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'An if and only if needs both directions, or one chain of reversible steps. That completes our toolkit of proof methods.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
