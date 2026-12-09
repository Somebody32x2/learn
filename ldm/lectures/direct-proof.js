/**
 * Lecture 11 · Direct proof (ldm/PLAN.md). CSE 2400 schedule: Sep 15.
 *
 * Beat design:
 *   hyp-conclusion      one theorem in three phrasings: find the hypothesis (blue) and the conclusion (green); the
 *                       hidden "for every"; the p → c truth table says only rows with p true matter
 *   skeleton            first line (arbitrary n, hypothesis, goal), last line, then unpack and repack in between
 *   scratch-odd         two scratch panes: forward from "n is odd", backward from "4 | n² + 3"; they meet at the witness
 *   write-odd           the written proof, line by line with reasons, the witness checked to be an integer, 4 ≠ 0
 *   try-opening         try: the right first sentence of a direct proof (vs. converse, one example, goal as hypothesis)
 *   two-witnesses       a | b and c | d ⇒ ac | bd: two hypotheses, two fresh letters, a nonzero divisor
 *   rational-proof      r rational ⇒ r/(r² + 1) rational: unpack, compute, and argue the denominator is nonzero
 *   wo-parity           workout (generate): m, n of given parities ⇒ the parity of am + bn² + c, by direct proof
 *   scratch-inequality  n ≥ 5 ⇒ n² ≥ 4n + 5: a table of values, backward from the goal to (n − 5)(n + 1) ≥ 0, forward
 *                       from the hypothesis
 *   write-inequality    the same proof written forwards only
 *   naming-trap         four flawed openings struck out: one example, a letter already taken, the converse, one
 *                       witness for two hypotheses; the cure
 *   blanks-divides      blanks: a | b ⇒ a² | b² + ab (unpack, factor, nonzero, closure)
 *   exist-vs-all        ∃ by one example; the universal version killed by a counterexample; ∀∃ with a witness built
 *                       from the arbitrary element
 *   explain             explain: how a direct proof is organized, and where scratch work and fresh names come in
 *   recap               recap
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- number facts (pure)

const divides = (x, y) => x !== 0 && y % x === 0;
const mod2 = (v) => ((v % 2) + 2) % 2;
const must = (ok, msg) => {
  if (!ok) throw new Error(`direct-proof: ${msg}`);
};

// ---------------------------------------------------------------- integer polynomials (expand, factor, typeset)

/** Polynomials with integer coefficients in the named variables: Map 'e1,e2,…' → coefficient. */
function polyRing(names) {
  const zero = names.map(() => 0).join(',');
  const tidy = (m) => {
    for (const [k, c] of m) if (c === 0) m.delete(k);
    return m;
  };
  const num = (c) => tidy(new Map([[zero, c]]));
  const v = (name) => new Map([[names.map((n) => (n === name ? 1 : 0)).join(','), 1]]);
  const add = (...ps) => {
    const m = new Map();
    for (const p of ps) for (const [k, c] of p) m.set(k, (m.get(k) ?? 0) + c);
    return tidy(m);
  };
  const scale = (p, s) => tidy(new Map([...p].map(([k, c]) => [k, c * s])));
  const mul = (...ps) =>
    ps.reduce((p, q) => {
      const m = new Map();
      for (const [a, c] of p)
        for (const [b, d] of q) {
          const bs = b.split(',');
          const e = a.split(',').map((x, i) => Number(x) + Number(bs[i])).join(',');
          m.set(e, (m.get(e) ?? 0) + c * d);
        }
      return tidy(m);
    }, num(1));
  const div = (p, d) => {
    for (const c of p.values()) must(c % d === 0, `coefficient ${c} not divisible by ${d}`);
    return tidy(new Map([...p].map(([k, c]) => [k, c / d])));
  };
  /** Divides every term by the monomial with exponents `e` (each term must contain it). */
  const divMono = (p, e) =>
    new Map(
      [...p].map(([k, c]) => {
        const r = k.split(',').map((x, i) => Number(x) - e[i]);
        must(r.every((x) => x >= 0), 'monomial does not divide every term');
        return [r.join(','), c];
      }),
    );
  const constant = (p) => p.get(zero) ?? 0;
  const ev = (p, vals) => {
    let s = 0;
    for (const [k, c] of p) s += c * k.split(',').reduce((t, e, i) => t * vals[names[i]] ** Number(e), 1);
    return s;
  };
  const deg = (k) => k.split(',').reduce((s, e) => s + Number(e), 0);
  const mono = (k) =>
    k
      .split(',')
      .map((e, i) => (e === '0' ? '' : e === '1' ? names[i] : `${names[i]}^${e}`))
      .join('');
  const tex = (p) => {
    const terms = [...p].sort(([a], [b]) => deg(b) - deg(a) || (a < b ? 1 : a > b ? -1 : 0));
    if (!terms.length) return '0';
    return terms
      .map(([k, c], i) => {
        const m = mono(k);
        const a = Math.abs(c);
        const body = m === '' ? String(a) : a === 1 ? m : `${a}${m}`;
        if (i === 0) return c < 0 ? `-${body}` : body;
        return c < 0 ? ` - ${body}` : ` + ${body}`;
      })
      .join('');
  };
  return { num, v, add, scale, mul, div, divMono, constant, ev, tex };
}

// ---------------------------------------------------------------- data

// main theorem: n odd ⇒ 4 | n² + 3
const RK = polyRing(['k']);
const ODD_N = RK.add(RK.scale(RK.v('k'), 2), RK.num(1));
const A_SQ = RK.mul(ODD_N, ODD_N);
const A_EXPR = RK.add(A_SQ, RK.num(3));
const A_W = RK.div(A_EXPR, 4);
const A = { sq: RK.tex(A_SQ), expr: RK.tex(A_EXPR), w: RK.tex(A_W) };
const CHK = (() => {
  const n = 7;
  const k = (n - 1) / 2;
  return { n, k, v: n * n + 3, w: RK.ev(A_W, { k }) };
})();
must(CHK.v === 4 * CHK.w, 'check value for n = 7');
for (let n = -21; n <= 21; n += 2) must(divides(4, n * n + 3), `4 | n^2 + 3 fails at ${n}`);

// try-opening: x > 3 ⇒ x² − 3x > 0
const q = (x) => x * x - 3 * x;
const OPEN = { ex: 4, exV: q(4), conv: -1, convV: q(-1) };
must(OPEN.convV > 0 && OPEN.conv <= 3, 'the converse needs a counterexample');

// two-witnesses: a numeric instance with different quotients
const TW = { a: 3, b: 12, c: 5, d: 35 };
TW.k = TW.b / TW.a;
TW.j = TW.d / TW.c;
TW.ac = TW.a * TW.c;
TW.bd = TW.b * TW.d;
must(divides(TW.a, TW.b) && divides(TW.c, TW.d) && TW.k !== TW.j && TW.bd === TW.k * TW.j * TW.ac, 'two-witnesses instance');

// scratch-inequality: n ≥ 5 ⇒ n² ≥ 4n + 5
const RN = polyRing(['n']);
const NV = RN.v('n');
const INEQ_LHS = RN.add(RN.mul(NV, NV), RN.scale(NV, -4), RN.num(-5));
const INEQ_F = RN.mul(RN.add(NV, RN.num(-5)), RN.add(NV, RN.num(1)));
must(RN.tex(INEQ_LHS) === RN.tex(INEQ_F), 'factorization of n^2 - 4n - 5');
const INEQ = { lhs: RN.tex(INEQ_LHS) };
const INEQ_ROWS = [3, 4, 5, 6, 7].map((n) => ({ n, sq: n * n, lin: 4 * n + 5 }));
const TIE = INEQ_ROWS.find((r) => r.sq === r.lin).n;
for (let n = 5; n <= 1000; n++) must(n * n >= 4 * n + 5, `inequality fails at ${n}`);
const cell = (r, v) => (r.n === TIE ? `\\col{yellow}{${v}}` : r.n < TIE ? `\\col{muted}{${v}}` : `${v}`);
const INEQ_TABLE = `\\begin{array}{r|${'c'.repeat(INEQ_ROWS.length)}} n & ${INEQ_ROWS.map((r) => cell(r, r.n)).join(' & ')} \\\\ \\hline n^2 & ${INEQ_ROWS.map((r) => cell(r, r.sq)).join(' & ')} \\\\ 4n + 5 & ${INEQ_ROWS.map((r) => cell(r, r.lin)).join(' & ')} \\end{array}`;

// naming-trap
const TRAP_N = 7;
const TRAP_V = TRAP_N * TRAP_N + 3;
must(divides(4, TRAP_V), 'trap example');
const CLASH = -1; // the only solution of n = 2n + 1
must(CLASH === 2 * CLASH + 1, 'n = 2n + 1');

// blanks-divides: a | b ⇒ a² | b² + ab
const RA = polyRing(['a', 'k']);
const B_OF = RA.mul(RA.v('k'), RA.v('a'));
const BD_EXPR = RA.add(RA.mul(B_OF, B_OF), RA.mul(RA.v('a'), B_OF));
const BD_W = RA.divMono(BD_EXPR, [2, 0]);
const BD = { expr: RA.tex(BD_EXPR), w: RA.tex(BD_W) };
must(BD.w === 'k^2 + k', 'a^2 witness');

// exist-vs-all
const FIRST_DIV = (() => {
  for (let n = 2; n < 40; n++) if ((2 ** n + 1) % n === 0) return { n, v: 2 ** n + 1 };
  return null;
})();
const FIRST_ODD_FAIL = (() => {
  for (let n = 3; n < 40; n += 2) if ((2 ** n + 1) % n !== 0) return { n, v: 2 ** n + 1 };
  return null;
})();
must(FIRST_DIV && FIRST_ODD_FAIL, 'exist-vs-all searches');
const SAMPLE = { n: -4 };
SAMPLE.m = SAMPLE.n + 1;
SAMPLE.sum = SAMPLE.n + SAMPLE.m;
must(SAMPLE.m > SAMPLE.n && mod2(SAMPLE.sum) === 1, 'sample of the ∀∃ witness');

// ---------------------------------------------------------------- wo-parity: parity of am + bn² + c

const RJK = polyRing(['j', 'k']);
const word = (p) => (p ? 'odd' : 'even');
const coef = (a) => (a === 1 ? '' : String(a));
const signed = (c) => (c === 0 ? '' : c > 0 ? ` + ${c}` : ` - ${-c}`);

function parityItem({ a, b, c, pm, pn }) {
  const m = RJK.add(RJK.scale(RJK.v('j'), 2), RJK.num(pm));
  const n = RJK.add(RJK.scale(RJK.v('k'), 2), RJK.num(pn));
  const nsq = RJK.mul(n, n);
  const E = RJK.add(RJK.scale(m, a), RJK.scale(nsq, b), RJK.num(c));
  const r = mod2(RJK.constant(E));
  const W = RJK.div(RJK.add(E, RJK.num(-r)), 2);
  for (let j = -3; j <= 3; j++)
    for (let k = -3; k <= 3; k++) {
      const mv = 2 * j + pm;
      const nv = 2 * k + pn;
      const val = a * mv + b * nv * nv + c;
      must(val === 2 * RJK.ev(W, { j, k }) + r && mod2(val) === r, 'parity workout self-check');
    }
  const ET = `${coef(a)}m + ${coef(b)}n^2${signed(c)}`;
  const mT = RJK.tex(m);
  const nT = RJK.tex(n);
  const sub = `${coef(a)}(${mT}) + ${coef(b)}(${nT})^2${signed(c)}`;
  const form = `2(${RJK.tex(W)})${r ? ' + 1' : ''}`;
  return {
    prompt: `Prove with a direct proof: if $m$ is an ${word(pm)} integer and $n$ is an ${word(pn)} integer, then $${ET}$ is ${word(r)}.`,
    answer: { type: 'proof' },
    hints: [
      'Unpack both hypotheses with two different letters: $m = 2j$ or $2j + 1$, and $n = 2k$ or $2k + 1$.',
      `Substitute, expand, and pull a $2$ out of every term you can. What is left over (${r ? '$1$' : '$0$'} here) decides the parity.`,
    ],
    solution: [
      `**Proof.** Let $m$ be an ${word(pm)} integer and $n$ an ${word(pn)} integer. We will show that $${ET}$ is ${word(r)}.`,
      `By the definitions of even and odd, $m = ${mT}$ and $n = ${nT}$ for some integers $j$ and $k$. (Two letters: $m$ and $n$ are unrelated.)`,
      `Then $n^2 = (${nT})^2 = ${RJK.tex(nsq)}$, and substituting gives $${ET} = ${sub} = ${RJK.tex(E)} = ${form}$.`,
      `Since $j$ and $k$ are integers, $${RJK.tex(W)}$ is an integer (sums and products of integers are integers). Therefore $${ET}$ is ${word(r)}. ∎`,
    ],
    rubric: [
      'Introduces $m$ and $n$ and states both parity hypotheses.',
      'Unpacks the hypotheses with two different witness letters.',
      `Expands correctly and reaches the form $${r ? '2(\\ldots) + 1' : '2(\\ldots)'}$.`,
      'Says why the expression in parentheses is an integer.',
      `Concludes that the expression is ${word(r)}, by the definition.`,
    ],
  };
}
const PARITY = { a: 3, b: 1, c: 4, pm: 0, pn: 1 };

// ---------------------------------------------------------------- small scene helpers

const leftText = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...opts });
const rightText = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [1, 0.5], align: 'right', visible: false, ...opts });
const THM_A = '**Theorem.** If $n$ is an odd integer, then $4 \\mid n^2 + 3$.';

// ---------------------------------------------------------------- lecture

export default {
  id: 'direct-proof',
  title: 'Direct proof',
  goals: [
    'Identify the hypothesis and the conclusion of a theorem, however it is phrased',
    'Structure a direct proof: an arbitrary element, the hypothesis assumed, definitions unpacked, the conclusion repacked',
    'Find a proof with scratch work in both directions, then write it forwards only',
    'Choose names well: arbitrary objects, fresh witness letters, witnesses that may depend on earlier choices',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'hyp-conclusion',
      title: 'Hypothesis and conclusion',
      scene(s) {
        const rows = [
          '\\text{If } \\part{h}{n \\text{ is an odd integer}}\\text{, then } \\part{c}{4 \\mid n^2 + 3}.',
          '\\part{c}{4 \\text{ divides } n^2 + 3} \\text{ whenever } \\part{h}{n \\text{ is odd}}.',
          '\\text{For every } \\part{h}{\\text{odd integer } n}\\text{, } \\part{c}{n^2 + 3 \\text{ is a multiple of } 4}.',
        ].map((t, i) => s.tex(t, { y: 60 + i * 55, size: 30, visible: false }));
        const logic = s.tex('\\forall n \\in \\mathbb{Z}\\ \\big(\\part{h}{n \\text{ odd}} \\to \\part{c}{4 \\mid n^2 + 3}\\big)', { y: 245, size: 34, visible: false });
        const t = s.truthTable({ x: 230, y: 428, size: 30, vars: ['p', 'c'], cols: [{ tex: 'p \\to c', key: 'imp', fn: (v) => !v.p || v.c }], visible: false });
        const notes = [
          ['$p$ false: true anyway', C.muted],
          ['$p$ true: we need $c$', C.green],
          ['so: assume $p$, derive $c$', C.blue],
        ].map(([t2, color], i) => leftText(s, t2, 430, 365 + i * 75, { color }));
        return { rows, logic, t, notes };
      },
      steps: [
        {
          say: 'Most theorems are conditionals. Here the hypothesis, in blue, is that $n${n} is odd; the conclusion, in green, is that four divides $n^2 + 3${n squared plus three}.',
          do: async (s, o) => {
            await o.rows[0].write();
            await s.all(o.rows[0].color('h', C.blue), o.rows[0].color('c', C.green));
          },
        },
        {
          say: 'The same theorem hides in other phrasings: the conclusion can come first, and the "for every" can sit in the middle of the sentence. Find the hypothesis and the conclusion before anything else.',
          do: async (s, o) => {
            for (const r of o.rows.slice(1)) {
              await r.write({ duration: 800 });
              await s.all(r.color('h', C.blue), r.color('c', C.green));
            }
          },
        },
        {
          say: 'In logic it is a universal conditional: for every integer $n${n}, odd implies that four divides $n^2 + 3${n squared plus three}.',
          do: async (s, o) => {
            await o.logic.write();
            await s.all(o.logic.color('h', C.blue), o.logic.color('c', C.green));
          },
        },
        {
          say: 'Why is it enough to assume the hypothesis? An implication is automatically true when $p${p} is false, so only the rows with $p${p} true matter, and there we must show $c${c}.',
          do: async (s, o) => {
            await o.t.fadeIn();
            await o.t.fillColumn('imp', { gap: 200 });
            await o.t.highlightRows((v) => !v.p, 'muted');
            await o.notes[0].fadeIn();
            await o.t.highlightRows((v) => v.p, 'green');
            await o.notes[1].fadeIn();
            await o.notes[2].fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'skeleton',
      title: 'The shape of a direct proof',
      scene(s) {
        const thm = s.text(THM_A, { y: 50, size: 30, visible: false });
        const p = s.proof({ y: 95, width: 900, height: 470, size: 30 });
        return { thm, p };
      },
      steps: [
        {
          say: 'A direct proof starts by naming an arbitrary object and assuming the hypothesis about it. It also tells the reader where it is going.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            o.first = o.p.add('**Proof.** Let $n$ be an odd integer. We will show that $4 \\mid n^2 + 3$.', { kind: 'assume', why: 'hypothesis' });
            await o.first;
          },
        },
        {
          say: 'Next, write the last line: the conclusion, in the words of the theorem. Everything else goes in between.',
          do: async (s, o) => {
            o.dots = o.p.add('$\\vdots$', { numbered: false });
            await o.dots;
            await o.p.add('Therefore $4 \\mid n^2 + 3$.', { kind: 'conclude', why: 'the goal' });
            await o.p.qed();
          },
        },
        {
          say: 'The first middle line unpacks the hypothesis with the definition of odd, which introduces a witness, $k${k}.',
          do: async (s, o) => {
            const l = o.p.insertAfter(o.first, 'Since $n$ is odd, $n = 2k + 1$ for some integer $k$.', { why: 'definition of odd' });
            await l;
          },
        },
        {
          say: 'The last middle line must repack: $n^2 + 3${n squared plus three} as four times an integer, with four not zero. Finding that line is the real work, and scratch paper is where it happens.',
          do: async (s, o) => {
            await o.p.highlight(o.dots, 'yellow');
            await o.p.replace(o.dots, 'So $n^2 + 3 = 4 \\cdot (\\text{an integer})$, and $4 \\ne 0$.', { why: 'to be found', numbered: true });
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'scratch-odd',
      title: 'Scratch work from both ends',
      scene(s) {
        const fwd = s.scratch({ x: 40, y: 50, w: 430, h: 320, title: 'Forward from hypothesis', visible: false });
        const back = s.scratch({ x: 490, y: 50, w: 430, h: 320, title: 'Backward from goal', visible: false });
        const meet = s.tex(`n^2 + 3 = ${A.expr} = 4(\\part{m}{${A.w}})`, { y: 430, size: 36, color: C.yellow, visible: false });
        const wit = s.text(`witness $m = ${A.w}$, an integer because $k$ is`, { y: 505, size: 30, color: C.green, visible: false });
        return { fwd, back, meet, wit };
      },
      steps: [
        {
          say: 'Scratch work may run in both directions. Forward from the hypothesis: $n = 2k + 1${n equals two k plus one}, so $n^2 + 3${n squared plus three} expands to $4k^2 + 4k + 4${four k squared plus four k plus four}.',
          do: async (s, o) => {
            await o.fwd.reveal();
            await o.fwd.add('know: $n$ is odd', { color: 'blue' });
            await o.fwd.add('$n = 2k + 1$, $k \\in \\mathbb{Z}$', { color: 'blue' });
            await o.fwd.add('$n^2 + 3 = (2k + 1)^2 + 3$', { color: 'blue' });
            await o.fwd.add(`$\\phantom{n^2 + 3} = ${A.expr}$`, { color: 'blue' });
          },
        },
        {
          say: 'Backward from the goal: four divides $n^2 + 3${n squared plus three} means $n^2 + 3 = 4m${n squared plus three equals four m} for some integer $m${m}. So the real question is: what is $m${m}?',
          do: async (s, o) => {
            await o.back.reveal();
            await o.back.add('want: $4 \\mid n^2 + 3$', { color: 'green' });
            await o.back.add('means: $n^2 + 3 = 4m$', { color: 'green' });
            await o.back.add('with $m \\in \\mathbb{Z}$ and $4 \\ne 0$', { color: 'green' });
            await o.back.add('so: what is $m$?', { color: 'green' });
          },
        },
        {
          say: 'The two ends meet: every term on the forward side has a factor of four. Pull it out, and $m = k^2 + k + 1${m equals k squared plus k plus one}, an integer because $k${k} is.',
          do: async (s, o) => {
            await o.meet.write();
            await s.ring([o.meet, 'm'], { color: 'green' });
            await o.wit.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'write-odd',
      title: 'Writing it up',
      scene(s) {
        const strip = s.tex(`\\text{scratch: } n^2 + 3 = 4(${A.w})`, { y: 48, size: 30, color: C.muted, visible: false });
        const p = s.proof({ y: 85, width: 900, height: 485, size: 30 });
        return { strip, p };
      },
      steps: [
        {
          say: 'Now the written proof, forwards only. Name an arbitrary odd integer, say what we will show, and unpack the hypothesis.',
          do: async (s, o) => {
            await o.strip.fadeIn();
            await o.p.add('**Proof.** Let $n$ be an odd integer. We will show that $4 \\mid n^2 + 3$.', { kind: 'assume', why: 'hypothesis' });
            await o.p.add('Since $n$ is odd, $n = 2k + 1$ for some integer $k$.', { why: 'definition of odd' });
          },
        },
        {
          say: 'Substitute and compute; this is the line the scratch work found. A quick check with seven: fifty-two is four times thirteen, and $k = 3${k equals three} gives thirteen too.',
          do: async (s, o) => {
            await o.p.add(`Substituting gives $n^2 + 3 = (2k + 1)^2 + 3 = ${A.expr}$`, { why: 'algebra' });
            o.calc = o.p.add(`$\\phantom{n^2 + 3} = 4(${A.w})$.`, { why: 'factor out $4$', indent: 1 });
            await o.calc;
            await o.strip.indicate({ color: C.yellow });
            await o.p.note(o.calc, `check: $n = ${CHK.n}$, $k = ${CHK.k}$: $${CHK.v} = 4 \\cdot ${CHK.w}$`, { color: 'muted' });
          },
        },
        {
          say: 'Name the witness and say why it is an integer. Integers are closed under addition and multiplication. This is the line that is easiest to forget.',
          do: async (s, o) => {
            o.wit = o.p.add(`Let $m = ${A.w}$. Since $k \\in \\mathbb{Z}$, $m \\in \\mathbb{Z}$.`, { why: 'closure of $\\mathbb{Z}$' });
            await o.wit;
            await o.p.highlight(o.wit, 'yellow');
          },
        },
        {
          say: 'Repack with the definition of divides: four times an integer, and four is not zero. The proof ends exactly where the theorem said it would.',
          do: async (s, o) => {
            await o.p.unhighlight(o.wit);
            await o.p.add('So $n^2 + 3 = 4m$ with $m \\in \\mathbb{Z}$ and $4 \\ne 0$. Therefore $4 \\mid n^2 + 3$.', { kind: 'conclude', why: 'definition of divides' });
            await o.p.qed();
          },
        },
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'try-opening',
      kind: 'try',
      title: 'How does it start?',
      say: 'Quick check. Pick the right first sentence for a direct proof of this theorem.',
      prompt: 'Theorem: if $x$ is a real number with $x > 3$, then $x^2 - 3x > 0$. Which is the right **first sentence** of a direct proof?',
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: 'Let $x$ be a real number with $x > 3$. We will show that $x^2 - 3x > 0$.', why: 'Right: it names an arbitrary real, assumes exactly the hypothesis, and states the goal.' },
        {
          id: 'b',
          label: 'Let $x$ be a real number with $x^2 - 3x > 0$. We will show that $x > 3$.',
          why: `That assumes the conclusion and aims at the hypothesis: a proof of the converse. The converse is even false: $x = ${OPEN.conv}$ gives $x^2 - 3x = ${OPEN.convV} > 0$.`,
        },
        { id: 'c', label: `Let $x = ${OPEN.ex}$. Then $x^2 - 3x = ${OPEN.exV} > 0$.`, why: `One particular value says nothing about every $x > 3$; the object must be arbitrary.` },
        { id: 'd', label: 'Let $x$ be a real number. We will show that $x > 3$.', why: 'The hypothesis $x > 3$ is assumed, not proved; the goal is $x^2 - 3x > 0$.' },
      ],
      hint: 'A direct proof of "if $p$ then $c$" assumes $p$ about an arbitrary object and aims at $c$.',
      solution: [
        'The first one. A direct proof of "if $p$ then $c$" assumes $p$ for an arbitrary $x$ and derives $c$; stating the goal up front is good practice.',
        'To finish it: $x > 3$ gives $x - 3 > 0$ and $x > 0$. Multiplying $x - 3 > 0$ by the positive number $x$ gives $x(x - 3) > 0$, that is, $x^2 - 3x > 0$. ∎',
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'two-witnesses',
      title: 'Two hypotheses, two names',
      scene(s) {
        const thm = s.text('**Theorem.** For integers $a, b, c, d$: if $a \\mid b$ and $c \\mid d$, then $ac \\mid bd$.', { y: 50, size: 30, visible: false });
        const p = s.proof({ y: 90, width: 900, height: 480, size: 30 });
        return { thm, p };
      },
      steps: [
        {
          say: 'Two hypotheses this time. Introduce all four integers, assume both hypotheses, and state the goal.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('**Proof.** Let $a, b, c, d$ be integers with $a \\mid b$ and $c \\mid d$. We will show $ac \\mid bd$.', { kind: 'assume', why: 'hypotheses' });
          },
        },
        {
          say: 'Unpack each hypothesis with its own letter: $b = ka${b equals k a} and $d = jc${d equals j c}. Reusing $k${k} would assume the two quotients are equal, and they need not be: twelve over three is four, but thirty-five over five is seven.',
          do: async (s, o) => {
            await o.p.add('Since $a \\mid b$, $a \\ne 0$ and $b = ka$ for some integer $k$.', { why: 'definition of divides' });
            o.second = o.p.add('Since $c \\mid d$, $c \\ne 0$ and $d = jc$ for some integer $j$.', { why: 'definition of divides' });
            await o.second;
            await o.p.note(o.second, `a fresh letter: $${TW.b} = ${TW.k} \\cdot ${TW.a}$ but $${TW.d} = ${TW.j} \\cdot ${TW.c}$`, { color: 'yellow' });
          },
        },
        {
          say: 'Multiply and regroup: $bd = (kj)(ac)${b d equals k j times a c}. The integer $kj${k j} is our witness.',
          do: (s, o) => o.p.add('Then $bd = (ka)(jc) = (kj)(ac)$.', { why: 'substitution; algebra' }),
        },
        {
          say: 'The definition also needs the divisor $ac${a c} to be nonzero, and it is, because neither factor is zero. Now repack.',
          do: async (s, o) => {
            o.nz = o.p.add('$kj \\in \\mathbb{Z}$, and $ac \\ne 0$ because $a \\ne 0$ and $c \\ne 0$.', { why: 'closure; nonzero product' });
            await o.nz;
            await o.p.highlight(o.nz, 'yellow');
            await o.p.add('Therefore $ac \\mid bd$.', { kind: 'conclude', why: 'definition of divides' });
            await o.p.qed();
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'rational-proof',
      title: 'A rational number, rebuilt',
      scene(s) {
        const thm = s.text('**Theorem.** If $r$ is rational, then $r / (r^2 + 1)$ is rational.', { y: 50, size: 30, visible: false });
        const p = s.proof({ y: 90, width: 900, height: 480, size: 30 });
        return { thm, p };
      },
      steps: [
        {
          say: 'Assume $r${r} is rational and unpack: $r = a / b${r equals a over b} for integers $a${a} and $b${b}, with $b${b} not zero.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.p.add('**Proof.** Let $r$ be a rational number. We will show that $r / (r^2 + 1)$ is rational.', { kind: 'assume', why: 'hypothesis' });
            await o.p.add('By definition, $r = a / b$ for some integers $a$ and $b$ with $b \\ne 0$.', { why: 'definition of rational' });
          },
        },
        {
          say: 'Substitute, and clear the small fractions by multiplying top and bottom by $b^2${b squared}. That leaves $ab${a b} over $a^2 + b^2${a squared plus b squared}.',
          do: (s, o) => o.p.add('Then $\\dfrac{r}{r^2 + 1} = \\dfrac{a / b}{a^2 / b^2 + 1} = \\dfrac{ab}{a^2 + b^2}$.', { why: 'multiply by $b^2 / b^2$' }),
        },
        {
          say: 'Top and bottom are integers by closure. But a fraction also needs a nonzero denominator: $b^2${b squared} is positive because $b${b} is not zero, and adding $a^2${a squared}, which is never negative, keeps it positive.',
          do: async (s, o) => {
            await o.p.add('$ab$ and $a^2 + b^2$ are integers.', { why: 'closure of $\\mathbb{Z}$' });
            o.nz = o.p.add('$b \\ne 0$ gives $b^2 > 0$; with $a^2 \\ge 0$, $a^2 + b^2 > 0$, so $a^2 + b^2 \\ne 0$.', { why: 'squares are $\\ge 0$' });
            await o.nz;
            await o.p.highlight(o.nz, 'yellow');
          },
        },
        {
          say: 'Every requirement of the definition is now checked, so we can repack and conclude.',
          do: async (s, o) => {
            await o.p.unhighlight(o.nz);
            await o.p.add('Therefore $r / (r^2 + 1)$ is a ratio of integers with a nonzero denominator: it is rational.', { kind: 'conclude', why: 'definition of rational' });
            await o.p.qed();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'wo-parity',
      kind: 'workout',
      title: 'Work it out',
      say: 'Grab paper and prove this parity claim directly. Unpack both hypotheses with different letters.',
      ...parityItem(PARITY),
      generate(rand) {
        return parityItem({
          a: rand.int(1, 9),
          b: rand.int(1, 5),
          c: rand.int(-9, 9),
          pm: rand.int(0, 1),
          pn: rand.int(0, 1),
        });
      },
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'scratch-inequality',
      title: 'An inequality, found backwards',
      scene(s) {
        const table = s.tex(INEQ_TABLE, { y: 100, size: 30, visible: false });
        const fwd = s.scratch({ x: 40, y: 185, w: 430, h: 245, title: 'Forward from hypothesis', visible: false });
        const back = s.scratch({ x: 490, y: 185, w: 430, h: 245, title: 'Backward from goal', visible: false });
        const meet = s.tex('(n - 5)(n + 1) \\ge 0 \\qquad (\\text{nonnegative} \\times \\text{positive})', { y: 480, size: 32, color: C.yellow, visible: false });
        const warn = s.text('the backward chain starts from the goal: scratch, not proof', { y: 540, size: 30, color: C.muted, visible: false });
        return { table, fwd, back, meet, warn };
      },
      steps: [
        {
          say: 'A claim about running times: for every integer $n \\ge 5${n at least five}, $n^2 \\ge 4n + 5${n squared is at least four n plus five}. The table shows a tie at five, and after that the square pulls ahead.',
          do: (s, o) => o.table.write({ duration: 1400 }),
        },
        {
          say: 'It is not obvious where to start, so start from the goal. Move everything to one side and factor: it is enough to show $(n - 5)(n + 1) \\ge 0${n minus five, times n plus one, is at least zero}.',
          do: async (s, o) => {
            await o.back.reveal();
            await o.back.add('want: $n^2 \\ge 4n + 5$', { color: 'green' });
            await o.back.add(`enough: $${INEQ.lhs} \\ge 0$`, { color: 'green' });
            await o.back.add('enough: $(n - 5)(n + 1) \\ge 0$', { color: 'green' });
          },
        },
        {
          say: 'Now forward from the hypothesis: $n \\ge 5${n at least five} gives $n - 5 \\ge 0${n minus five at least zero}, and $n + 1${n plus one} is positive.',
          do: async (s, o) => {
            await o.fwd.reveal();
            await o.fwd.add('know: $n \\ge 5$', { color: 'blue' });
            await o.fwd.add('$n - 5 \\ge 0$', { color: 'blue' });
            await o.fwd.add('$n + 1 \\ge 6 > 0$', { color: 'blue' });
          },
        },
        {
          say: 'They meet: a nonnegative number times a positive number is nonnegative. But the backward chain started from what we want to prove, so it cannot be the written proof.',
          do: async (s, o) => {
            await o.meet.write();
            await o.warn.fadeIn();
          },
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'write-inequality',
      title: 'Written forwards',
      scene(s) {
        const strip = s.tex('\\text{scratch: } (n - 5)(n + 1) \\ge 0, \\text{ then expand}', { y: 48, size: 30, color: C.muted, visible: false });
        const p = s.proof({ y: 85, width: 900, height: 485, size: 30 });
        return { strip, p };
      },
      steps: [
        {
          say: 'Write it forwards. Introduce $n${n}, assume the hypothesis, and say where you are going.',
          do: async (s, o) => {
            await o.strip.fadeIn();
            await o.p.add('**Proof.** Let $n$ be an integer with $n \\ge 5$. We will show that $n^2 \\ge 4n + 5$.', { kind: 'assume', why: 'hypothesis' });
          },
        },
        {
          say: 'From $n \\ge 5${n at least five}, subtracting five and adding one give one fact about each factor.',
          do: (s, o) => o.p.add('Since $n \\ge 5$, we get $n - 5 \\ge 0$ and $n + 1 \\ge 6 > 0$.', { why: 'subtract $5$; add $1$' }),
        },
        {
          say: 'Multiplying an inequality by a positive number keeps its direction, so $(n - 5)(n + 1) \\ge 0${n minus five, times n plus one, is at least zero}. Expanding gives $n^2 - 4n - 5 \\ge 0${n squared minus four n minus five is at least zero}.',
          do: async (s, o) => {
            o.mult = o.p.add('Multiplying $n - 5 \\ge 0$ by $n + 1 > 0$ gives $(n - 5)(n + 1) \\ge 0$.', { why: 'multiply by a positive' });
            await o.mult;
            await o.strip.indicate({ color: C.yellow });
            await o.p.add(`Expanding gives $${INEQ.lhs} \\ge 0$.`, { why: 'algebra' });
          },
        },
        {
          say: 'Add $4n + 5${four n plus five} to both sides, and the conclusion appears exactly as stated. Every line follows from the lines above it.',
          do: async (s, o) => {
            await o.p.add('Adding $4n + 5$ to both sides gives $n^2 \\ge 4n + 5$.', { kind: 'conclude', why: 'add to both sides' });
            await o.p.qed();
          },
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'naming-trap',
      title: 'Traps in naming',
      scene(s) {
        const head = s.text('Openings and unpackings that go wrong:', { y: 50, size: 30, color: C.muted, visible: false });
        const frags = [
          [`Let $n = ${TRAP_N}$. Then $n^2 + 3 = ${TRAP_V} = 4 \\cdot ${TRAP_V / 4}$.`, 'not arbitrary'],
          ['Since $n$ is odd, $n = 2n + 1$.', 'letter already taken'],
          ['Suppose $4 \\mid n^2 + 3$. … So $n$ is odd.', 'the converse'],
          ['$a \\mid b$, $c \\mid d$, so $b = ka$ and $d = kc$.', 'one witness for two'],
        ].map(([f, why], i) => {
          const y = 120 + i * 78;
          return { frag: leftText(s, f, 60, y), why: rightText(s, why, 905, y, { color: C.red }) };
        });
        const fix = s.text('**Cure:** an arbitrary object, a fresh letter for every witness, and the hypothesis on the first line.', { y: 480, size: 30, width: 840, color: C.green, visible: false });
        return { head, frags, fix };
      },
      steps: [
        {
          say: 'Here are some traps in how proofs choose names. Starting with $n = 7${n equals seven} picks one particular number, so the proof covers only seven. The object must be arbitrary.',
          do: async (s, o) => {
            await o.head.fadeIn();
            const f = o.frags[0];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'Writing $n = 2n + 1${n equals two n plus one} reuses a letter that already has a meaning; that equation would force $n = -1${n equals minus one}. A witness needs a new letter.',
          do: async (s, o) => {
            const f = o.frags[1];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'Starting from four divides $n^2 + 3${n squared plus three} and ending with "$n${n} is odd" proves the converse, not the theorem. A direct proof starts from the hypothesis.',
          do: async (s, o) => {
            const f = o.frags[2];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'And one $k${k} for two different hypotheses assumes their witnesses are equal. For three divides twelve and five divides thirty-five, they are four and seven.',
          do: async (s, o) => {
            const f = o.frags[3];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'The cure is cheap: an arbitrary object, a fresh letter for each new witness, and the hypothesis on the first line.',
          do: (s, o) => o.fix.fadeIn(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-divides',
      kind: 'blanks',
      title: 'Fill in the proof',
      say: 'Fill in the gaps of this divisibility proof.',
      prompt: 'Complete the direct proof: for all integers $a$ and $b$, if $a \\mid b$, then $a^2 \\mid b^2 + ab$.',
      lines: [
        ['\\textbf{Proof.}\\ \\text{Let } a, b \\in \\mathbb{Z} \\text{ with } a \\mid b. \\text{ We will show } a^2 \\mid b^2 + ab.'],
        [
          '\\text{By definition, }',
          { id: 'nz', chips: ['b \\ne 0', 'a \\ne 0', 'k \\ne 0'], answer: 'a \\ne 0', hint: 'The definition of divides puts a condition on the divisor.' },
          '\\text{ and }',
          { id: 'un', chips: ['a = kb', 'b = a + k', 'b = ka'], answer: 'b = ka', hint: '$b$ is a multiple of $a$.' },
          '\\text{ for some } k \\in \\mathbb{Z}.',
        ],
        ['\\text{Then } b^2 + ab = ' + BD.expr + ' = a^2(', { id: 'w', chips: [BD.w, 'k^2 + 1', 'k + 1'], answer: BD.w, hint: 'Take $a^2$ out of both terms.' }, ').'],
        [
          '\\text{That factor is in }',
          { id: 'z', chips: ['\\mathbb{Q}', '\\mathbb{Z}', '\\mathbb{N}'], answer: '\\mathbb{Z}', hint: 'Divides needs an integer witness, and it may be negative.' },
          '\\text{, and } a^2 \\ne 0, \\text{ so } a^2 \\mid b^2 + ab.\\ \\blacksquare',
        ],
      ],
      solution: [
        'Since $a \\mid b$, the definition gives $a \\ne 0$ and $b = ka$ for some integer $k$.',
        `Then $b^2 + ab = (ka)^2 + a(ka) = ${BD.expr} = a^2(${BD.w})$.`,
        `$${BD.w} \\in \\mathbb{Z}$ by closure, and $a^2 \\ne 0$ because $a \\ne 0$. So $a^2 \\mid b^2 + ab$. ∎`,
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'exist-vs-all',
      title: 'Existence, and witnesses that depend',
      scene(s) {
        const c1 = s.text('**Claim.** Some integer $n > 1$ divides $2^n + 1$.', { y: 48, size: 30, visible: false });
        const w1 = s.tex(`n = ${FIRST_DIV.n}:\\quad 2^{${FIRST_DIV.n}} + 1 = ${FIRST_DIV.v} = ${FIRST_DIV.n} \\cdot ${FIRST_DIV.v / FIRST_DIV.n} \\quad \\col{green}{\\checkmark}`, { y: 100, size: 32, color: C.green, visible: false });
        const c2 = s.text('**Claim.** Every odd $n > 1$ divides $2^n + 1$.', { y: 160, size: 30, visible: false });
        const w2 = s.tex(`n = ${FIRST_ODD_FAIL.n}:\\quad 2^{${FIRST_ODD_FAIL.n}} + 1 = ${FIRST_ODD_FAIL.v},\\ \\ ${FIRST_ODD_FAIL.n} \\nmid ${FIRST_ODD_FAIL.v}`, { y: 212, size: 32, color: C.red, visible: false });
        const divider = s.line(60, 262, 900, 262, { color: C.muted, width: 2, visible: false });
        const c3 = s.tex('\\textbf{Claim.}\\ \\forall n \\in \\mathbb{Z}\\ \\exists m \\in \\mathbb{Z}\\ \\ (m > n \\,\\land\\, n + m \\text{ odd})', { y: 305, size: 32, visible: false });
        const pf = s.text('**Proof.** Let $n$ be an arbitrary integer, and let $m = n + 1$. Then $m > n$, and $n + m = 2n + 1$ is odd. ∎', { y: 385, size: 30, width: 860, visible: false });
        const sample = s.tex(`n = ${SAMPLE.n} \\;\\to\\; m = ${SAMPLE.m},\\quad n + m = ${SAMPLE.sum}`, { y: 470, size: 32, color: C.teal, visible: false });
        const note = s.text('$m$ is chosen after $n$, so it may depend on $n$', { y: 530, size: 30, color: C.muted, visible: false });
        return { c1, w1, c2, w2, divider, c3, pf, sample, note };
      },
      steps: [
        {
          say: 'An existence claim needs one example, checked. Is there an $n > 1${n greater than one} that divides $2^n + 1${two to the n, plus one}? Three does: two cubed plus one is nine.',
          do: async (s, o) => {
            await o.c1.fadeIn();
            await o.w1.write();
          },
        },
        {
          say: 'The universal version is a different claim, and the same example proves nothing about it. In fact five breaks it: thirty-three is not a multiple of five.',
          do: async (s, o) => {
            await o.c2.fadeIn();
            await o.w2.write();
          },
        },
        {
          say: 'Many claims mix the two: for every integer $n${n} there is a bigger $m${m} with $n + m${n plus m} odd. Start with an arbitrary $n${n}, then build the witness from it: $m = n + 1${m equals n plus one}.',
          do: async (s, o) => {
            await o.divider.draw({ duration: 500 });
            await o.c3.write();
            await o.pf.fadeIn();
          },
        },
        {
          say: 'Because $m${m} is chosen after $n${n}, it may depend on $n${n}: minus four gets minus three. Choosing $m${m} first, the same for every $n${n}, would prove a much stronger claim.',
          do: async (s, o) => {
            await o.sample.write();
            await o.note.fadeIn();
          },
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'explain',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words how a direct proof is put together.',
      prompt: 'How is a direct proof of "for every integer $n$, if $P(n)$ then $Q(n)$" organized? Where do scratch work and fresh names come in?',
      points: [
        'Start with an arbitrary $n$ and assume $P(n)$, the hypothesis; say what will be shown.',
        'Unpack the hypothesis with its definition, naming each witness with a fresh letter.',
        'Compute until the expression has the form the conclusion’s definition asks for, then repack: exhibit the witness and justify it (an integer, a nonzero divisor or denominator).',
        'Scratch work may run backwards from the goal to find the idea, but the written proof goes forwards; starting from the conclusion proves the converse.',
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          '• Direct proof of “if $p$ then $c$”: take an arbitrary object, assume $p$, derive $c$.',
          '• Unpack definitions with fresh letters; repack by exhibiting the witness and checking it (an integer, nonzero).',
          '• Scratch work may run backwards from the goal; the written proof runs forwards.',
          '• There exists: one example. For all: an arbitrary element. A witness may depend on what was chosen before it.',
          'Next: proof by contrapositive, for when the direct road is hard.',
        ].map((t, i) => leftText(s, t, 70, 95 + i * 105, { width: 820, color: i === 4 ? C.blue : C.ink }));
        return { items };
      },
      steps: [
        {
          say: 'A direct proof of if p then c takes an arbitrary object, assumes p about it, and derives c.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'In between, unpack the definitions with fresh letters, and repack by exhibiting a witness and checking every condition on it.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Scratch work may run in both directions; the written proof runs forwards only.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'An existence claim needs one example, a universal claim an arbitrary element, and a witness may depend on the objects chosen before it.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: proof by contrapositive, for when the direct road gets hard.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
