/**
 * Lecture 10 · Definitions and proofs (ldm/PLAN.md). CSE 2400 schedule: Sep 10.
 *
 * Beat design:
 *   even-odd            a remainder test in code vs. the equations that define even and odd; witnesses; parity
 *   rational-divides    rational (nonzero denominator) and divides (nonzero divisor); multiple / factor; a | b vs a / b
 *   primes              prime and composite read off the list of positive divisors; 1 is neither
 *   try-definitions     try: which statement is true under the exact definitions
 *   inequalities        exactly one of <, =, > on a number line; negating an inequality; positive vs nonnegative;
 *                       no integer between n and n + 1
 *   theorem-shapes      theorem, proof, axiom; universal vs existential statements, hidden quantifiers, two domains
 *   exhaustion          proof by exhaustion (an x-or identity on four bit pairs); an arbitrary element for infinite domains
 *   counterexamples     3…31 is prime seven times in a row, then not: one counterexample disproves ∀, examples never prove it
 *   try-counterexample  try: a counterexample to a conditional makes the hypotheses true and the conclusion false
 *   existence           constructive existence (2^4 = 4^2); disproving ∃ by proving ∀ of the negation
 *   wo-hunt             workout (generate): the first n where a loop's value an + b is not prime
 *   proof-language      the facts a proof may use; a model proof read keyword by keyword (Let, We will show, By
 *                       definition, gives, Since, Therefore)
 *   errors              four flawed proofs, each named and struck: examples, one name for two witnesses, circular,
 *                       skipped step; then the repair
 *   blanks-keywords     blanks: keywords, a fresh witness letter and the factored form in a short proof
 *   explain             explain: what examples can and cannot do for ∀ and ∃ claims
 *   recap               recap
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- number facts (pure)

const divides = (x, y) => x !== 0 && y % x === 0;
const smallestFactor = (n) => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
};
const isPrime = (n) => n > 1 && smallestFactor(n) === n;
const isEven = (n) => n % 2 === 0;
const isOdd = (n) => !isEven(n);
const divisors = (n) => {
  const out = [];
  for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
  return out;
};
const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
const paren = (v) => (v < 0 ? `(${v})` : `${v}`);
const must = (ok, msg) => {
  if (!ok) throw new Error(`definitions-proofs: ${msg}`);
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
  return { num, v, add, scale, mul, div, constant, ev, tex };
}

// ---------------------------------------------------------------- data

// even-odd: witnesses for the examples, parity of three numbers
const EVEN_N = 0;
const ODD_N = -37;
const EVEN_K = EVEN_N / 2;
const ODD_K = (ODD_N - 1) / 2;
must(Number.isInteger(EVEN_K) && Number.isInteger(ODD_K) && 2 * ODD_K + 1 === ODD_N, 'even/odd witnesses');
const EX_TEX = `${EVEN_N} = 2 \\cdot \\part{w1}{${EVEN_K}} \\ \\text{even} \\qquad ${ODD_N} = 2 \\cdot \\part{w2}{${paren(ODD_K)}} + 1 \\ \\text{odd}`;
const PAR_A = [14, ODD_N];
const PAR_B = [3, ODD_N];
const sameParity = ([x, y]) => isEven(x) === isEven(y);
const PAR_TEXT = `$${PAR_A[0]}$ and $${PAR_A[1]}$: ${sameParity(PAR_A) ? 'same' : 'opposite'} parity  ·  $${PAR_B[0]}$ and $${PAR_B[1]}$: ${sameParity(PAR_B) ? 'same' : 'opposite'} parity`;

// rational: decimals that stop, as fractions (reduced)
function fracOf(str) {
  const [, frac = ''] = str.split('.');
  const num = Number(str.replace('.', ''));
  const den = 10 ** frac.length;
  const g = gcd(num, den);
  return { str, num, den, rn: num / g, rd: den / g };
}
const RAT = ['0.375', '-2.4', '7'].map(fracOf);
// the first decimal shows both the raw and the reduced fraction (not unique); the others only the reduced one
const RAT_TEX = RAT.map((f, i) => (f.den === 1 ? `${f.str} = \\frac{${f.num}}{1}` : i === 0 ? `${f.str} = \\frac{${f.num}}{${f.den}} = \\frac{${f.rn}}{${f.rd}}` : `{${f.str}} = \\frac{${f.rn}}{${f.rd}}`)).join(' \\qquad ');

// divides examples
const DIV = [
  [6, 42],
  [-4, 28],
  [9, 30],
].map(([x, y]) => ({ x, y, ok: divides(x, y), k: y / x }));
// a divisor shows y = kx with its witness k; a non-divisor sits strictly between two consecutive multiples of x
const DIV_TEX_YES = DIV.filter((d) => d.ok)
  .map((d) => `{${d.x}} \\mid ${d.y}\\ \\ (${d.y} = ${paren(d.k)} \\cdot ${paren(d.x)})`)
  .join(' \\qquad ');
const DIV_TEX_NO = DIV.filter((d) => !d.ok)
  .map((d) => {
    const lo = Math.floor(d.y / d.x);
    must(d.x > 0 && lo * d.x < d.y && d.y < (lo + 1) * d.x, 'non-divisor between multiples');
    return `${d.x} \\nmid ${d.y}\\ \\ (${lo} \\cdot ${d.x} < ${d.y} < ${lo + 1} \\cdot ${d.x}\\text{, so no integer } k \\text{ works})`;
  })
  .join(' \\qquad ');
const SN = { x: 6, y: 42, ok: divides(6, 42), q: 42 / 6 };

// primes: divisor lists and verdicts
const PRIME_ROWS = [2, 31, 51, 91, 1].map((n) => {
  const ds = divisors(n);
  const kind = n <= 1 ? 'neither' : isPrime(n) ? 'prime' : 'composite';
  return { n, ds, kind, m: kind === 'composite' ? smallestFactor(n) : null };
});

// try-definitions: exactly one true statement
const F51 = smallestFactor(51);
const TRY_DEF = [
  { id: 'a', label: '$0 \\mid 12$', truth: divides(0, 12), reason: 'the definition of divides requires a nonzero divisor, so $0$ divides nothing.' },
  { id: 'b', label: '$-6 \\mid 0$', truth: divides(-6, 0), reason: '$-6 \\ne 0$ and $0 = 0 \\cdot (-6)$, with witness $k = 0$.' },
  { id: 'c', label: '$1$ is prime', truth: isPrime(1), reason: 'a prime must be greater than $1$; $1$ is neither prime nor composite.' },
  { id: 'd', label: '$51$ is prime', truth: isPrime(51), reason: `$51 = ${F51} \\cdot ${51 / F51}$, so it is composite.` },
];
must(TRY_DEF.filter((c) => c.truth).length === 1, 'try-definitions needs exactly one true statement');
const TRY_DEF_ANSWER = TRY_DEF.find((c) => c.truth).id;

// inequalities
const CUT = 4;

// theorem-shapes: the first power of 2 that ends in 6
const POW6 = (() => {
  for (let n = 0; n < 20; n++) if ((2 ** n) % 10 === 6) return { n, v: 2 ** n };
  return null;
})();

// exhaustion: x-or vs x + y - 2xy on every pair of bits
const bit = (b) => (b ? 1 : 0);
const XOR_ROWS = [true, false].flatMap((x) => [true, false].map((y) => ({ x, y, xor: x !== y, alg: bit(x) + bit(y) - 2 * bit(x) * bit(y) })));
must(XOR_ROWS.every((r) => r.alg === bit(r.xor)), 'x-or identity');
const XOR_ARITH = XOR_ROWS.map((r) => `${bit(r.x)} + ${bit(r.y)} - 2 \\cdot ${bit(r.x)} \\cdot ${bit(r.y)} = ${r.alg}`);

// counterexamples: k threes followed by a 1
const THREES = [];
for (let k = 1; k <= 12; k++) {
  const v = Number(`${'3'.repeat(k)}1`);
  const f = smallestFactor(v);
  THREES.push({ k, v, prime: f === v, f, q: v / f });
  if (f !== v) break;
}
must(THREES.length === 8 && !THREES[7].prime, 'the 3…31 table is laid out for a first failure at k = 8');
const FAIL = THREES.at(-1);

// try-counterexample: claim "a odd and a | b ⇒ b odd"
const TRY_CE = [
  [3, 12],
  [2, 6],
  [5, 15],
  [3, 7],
].map(([a, b], i) => {
  const h1 = isOdd(a);
  const h2 = divides(a, b);
  const concl = isOdd(b);
  const ce = h1 && h2 && !concl;
  let why;
  if (ce) why = `$${a}$ is odd and $${b} = ${b / a} \\cdot ${a}$, so both hypotheses hold, yet $${b}$ is even. That is a counterexample.`;
  else if (!h1) why = `$${a}$ is even, so the first hypothesis fails. A pair that breaks a hypothesis says nothing about the claim.`;
  else if (!h2) why = `$${a} \\nmid ${b}$, so the hypothesis $a \\mid b$ fails. A counterexample must make every hypothesis true.`;
  else why = `Both hypotheses hold, but $${b}$ is odd, so the conclusion holds too. This pair agrees with the claim.`;
  return { id: 'abcd'[i], a, b, ce, label: `$a = ${a},\\ b = ${b}$`, why };
});
must(TRY_CE.filter((c) => c.ce).length === 1, 'try-counterexample needs exactly one counterexample');
const TRY_CE_ANSWER = TRY_CE.find((c) => c.ce);

// existence: a ≠ b with a^b = b^a, found by search
const POWPAIR = (() => {
  for (let a = 1; a <= 10; a++) for (let b = a + 1; b <= 10; b++) if (a ** b === b ** a) return { a, b, v: a ** b };
  return null;
})();
must(POWPAIR !== null, 'a^b = b^a pair');

// wo-hunt: the first n with an + b not prime
function hunt(a, b) {
  const rows = [];
  for (let n = 0; n <= 60; n++) {
    const v = a * n + b;
    const f = smallestFactor(v);
    rows.push({ n, v, prime: v > 1 && f === v, f });
    if (!(v > 1 && f === v)) return { a, b, rows, n };
  }
  return null;
}
// a value v > 1 is prime when no c with 2 ≤ c and c·c ≤ v divides it (if v = cd with 1 < c ≤ d, then c·c ≤ v)
function primeWhy(v) {
  const m = Math.floor(Math.sqrt(v));
  for (let c = 2; c <= m; c++) must(v % c !== 0, `${v} is not prime`);
  if (m < 2) return `its only positive divisors are $1$ and $${v}$`;
  if (m === 2) return `$2 \\nmid ${v}$, and $3 \\cdot 3 > ${v}$`;
  return `no $c$ from $2$ to $${m}$ divides it, and $${m + 1} \\cdot ${m + 1} > ${v}$`;
}
function huntItem({ a, b }) {
  const h = hunt(a, b);
  const last = h.rows.at(-1);
  const list = h.rows
    .map((r) =>
      r.prime
        ? `- $n = ${r.n}$: $${a} \\cdot ${r.n} + ${b} = ${r.v}$, prime: ${primeWhy(r.v)}`
        : `- $n = ${r.n}$: $${a} \\cdot ${r.n} + ${b} = ${r.v} = ${r.f} \\cdot ${r.v / r.f}$, **not prime**`,
    )
    .join('\n');
  return {
    prompt: `A loop starts at $${b}$ and adds $${a}$ on every pass, so on pass $n$ it prints $${a}n + ${b}$ ($n = 0, 1, 2, \\dots$). A tester claims: *every number it prints is prime.* Find the smallest $n$ that is a counterexample.`,
    answer: { type: 'number', value: h.n },
    hints: [
      'Compute the printed values in order and test each one for a divisor other than $1$ and itself.',
      'If $v = cd$ with $1 < c \\le d$, then $c \\cdot c \\le v$. So only divisors $c \\ge 2$ with $c \\cdot c \\le v$ need testing.',
    ],
    solution: [
      `Check the values in order:\n${list}`,
      `The smallest counterexample is $n = ${h.n}$: $${last.v} = ${last.f} \\cdot ${last.v / last.f}$. The ${h.n} values before it were all prime, which is exactly why a run of examples proves nothing about every $n$.`,
    ],
  };
}
const HUNT = { a: 30, b: 7 };
must(hunt(HUNT.a, HUNT.b).n === 6, 'fixed hunt problem');

// errors: product of two evens, examples
const ERR_EX = [
  [2, 6],
  [4, 10],
].map(([m, n]) => ({ m, n, p: m * n, q: (m * n) / 4 }));
must(ERR_EX.every((e) => divides(4, e.p)), 'error examples');

// blanks-keywords: n odd ⇒ n² + n even
const RK = polyRing(['k']);
const ODD_K_POLY = RK.add(RK.scale(RK.v('k'), 2), RK.num(1));
const SQ_PLUS = RK.add(RK.mul(ODD_K_POLY, ODD_K_POLY), ODD_K_POLY);
const SQ_PLUS_W = RK.div(SQ_PLUS, 2);
const BK = {
  odd: RK.tex(ODD_K_POLY),
  square: RK.tex(RK.mul(ODD_K_POLY, ODD_K_POLY)),
  expanded: RK.tex(SQ_PLUS),
  w: RK.tex(SQ_PLUS_W),
  wrong1: RK.tex(RK.add(SQ_PLUS_W, RK.num(1))),
  wrong2: RK.tex(SQ_PLUS),
};

// ---------------------------------------------------------------- small scene helpers

const leftText = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [0, 0.5], align: 'left', visible: false, ...opts });
const rightText = (s, str, x, y, opts = {}) => s.text(str, { x, y, size: 30, anchor: [1, 0.5], align: 'right', visible: false, ...opts });

// ---------------------------------------------------------------- lecture

export default {
  id: 'definitions-proofs',
  title: 'Definitions and proofs',
  goals: [
    'Use the exact definitions of even, odd, rational, divides, prime and composite to check a claim about a given number',
    'Read and negate inequalities, and use the words positive, negative, nonnegative and nonpositive precisely',
    'Tell universal from existential theorems, and prove or disprove each the right way: exhaustion, an arbitrary element, an example, a counterexample',
    'Write proofs with the standard keywords and best practices, and spot the common errors',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'even-odd',
      title: 'Even and odd, by definition',
      scene(s) {
        const code = s.code('int is_even(int n) { return n % 2 == 0; }', { lang: 'c', x: 480, y: 68, size: 30, visible: false });
        const even = s.defCard({ y: 183, width: 840, body: 'An integer $n$ is **even** if $n = 2k$ for $\\part{ex}{\\text{some integer } k}$.', visible: false });
        const odd = s.defCard({ y: 325, width: 840, body: 'An integer $n$ is **odd** if $n = 2k + 1$ for $\\part{ex}{\\text{some integer } k}$.', visible: false });
        const ex = s.tex(EX_TEX, { y: 448, size: 34, visible: false });
        const par = s.text(PAR_TEXT, { y: 528, size: 30, color: C.muted, visible: false });
        return { code, even, odd, ex, par };
      },
      steps: [
        {
          say: 'In code you test evenness with a remainder: `n % 2 == 0`{n mod two equals zero}. A proof needs something it can calculate with, so we define even by an equation.',
          do: (s, o) => o.code.fadeIn(),
        },
        {
          say: 'An integer $n${n} is even if $n = 2k${n equals two k} for some integer $k${k}.',
          do: (s, o) => o.even.reveal(),
          hold: 2500,
        },
        {
          say: 'It is odd if $n = 2k + 1${n equals two k plus one} for some integer $k${k}. Both definitions say that an integer exists; that integer is called the witness.',
          do: async (s, o) => {
            await o.odd.reveal();
            await s.all(s.ring([o.even, 'ex'], { color: 'yellow', shape: 'box' }), s.ring([o.odd, 'ex'], { color: 'yellow', shape: 'box' }));
          },
          hold: 2500,
        },
        {
          say: 'Zero is even, with witness zero. Minus thirty-seven is odd, with witness minus nineteen, because $2(-19) + 1 = -37${two times minus nineteen, plus one, is minus thirty-seven}.',
          do: async (s, o) => {
            await o.ex.write();
            await s.all(s.ring([o.ex, 'w1'], { color: 'blue' }), s.ring([o.ex, 'w2'], { color: 'blue' }));
          },
          hold: 2500,
        },
        {
          say: 'The parity of an integer is whether it is even or odd. Fourteen and minus thirty-seven have opposite parity; three and minus thirty-seven have the same parity.',
          do: (s, o) => o.par.fadeIn(),
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'rational-divides',
      title: 'Rational numbers and divisibility',
      scene(s) {
        const rat = s.defCard({ y: 90, width: 860, title: false, body: 'A real number $r$ is **rational** if $r = x/y$ for some integers $x$ and $y$ with $\\part{nz}{y \\ne 0}$.', visible: false });
        const ratEx = s.tex(RAT_TEX, { y: 200, size: 32, visible: false });
        const div = s.defCard({ y: 90, width: 860, title: false, body: 'For integers $x$ and $y$: $x \\mid y$ ($x$ **divides** $y$) if $\\part{nz}{x \\ne 0}$ and $y = kx$ for some integer $k$.', visible: false });
        const divYes = s.tex(DIV_TEX_YES, { y: 215, size: 32, visible: false });
        const divNo = s.tex(DIV_TEX_NO, { y: 280, size: 32, visible: false });
        const vocab = s.text(`$${SN.y}$ is a **multiple** of $${SN.x}$;  $${SN.x}$ is a **factor** (divisor) of $${SN.y}$.`, { y: 365, size: 30, visible: false });
        const sn = s.text(`$${SN.x} \\mid ${SN.y}$ is a statement (${SN.ok ? 'true' : 'false'}).   $${SN.y} / ${SN.x}$ is a number ($${SN.q}$).`, { y: 450, size: 30, color: C.yellow, visible: false });
        return { rat, ratEx, div, divYes, divNo, vocab, sn };
      },
      steps: [
        {
          say: 'A real number $r${r} is rational if it equals $x / y${x over y} for some integers $x${x} and $y${y}, with $y${y} not zero.',
          do: async (s, o) => {
            await o.rat.reveal();
            o.ratRing = await s.ring([o.rat, 'nz'], { color: 'yellow' });
          },
          hold: 2500,
        },
        {
          say: 'Decimals that stop are rational: $0.375${zero point three seven five} is three hundred seventy-five thousandths, or three eighths. The fraction is not unique, and every integer is rational, since $7 = 7/1${seven equals seven over one}.',
          do: (s, o) => o.ratEx.write({ duration: 1400 }),
          hold: 2500,
        },
        {
          say: 'For integers, $x \\mid y${x divides y} means $x${x} is not zero and $y = kx${y equals k x} for some integer $k${k}.',
          do: async (s, o) => {
            await s.all(o.rat.fadeOut(), o.ratEx.fadeOut(), o.ratRing.fadeOut());
            await o.div.reveal();
            await s.ring([o.div, 'nz'], { color: 'yellow' });
          },
          hold: 2500,
        },
        {
          say: 'So six divides forty-two, since $42 = 7 \\cdot 6${forty-two equals seven times six}; minus four divides twenty-eight, with witness minus seven; but nine does not divide thirty. We call forty-two a multiple of six, and six a factor, or divisor, of forty-two.',
          do: async (s, o) => {
            await o.divYes.write({ duration: 1200 });
            await o.divNo.write({ duration: 1000 });
            await o.vocab.fadeIn();
          },
          hold: 3000,
        },
        {
          say: 'Careful with the symbols: $6 \\mid 42${six divides forty-two} is a statement, true or false, while $42 / 6${forty-two over six} is a number, seven.',
          do: (s, o) => o.sn.fadeIn(),
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'primes',
      title: 'Prime and composite',
      scene(s) {
        const card = s.defCard({
          y: 126,
          width: 880,
          body: 'An integer $\\part{gt}{n > 1}$ is **prime** if its only positive divisors are $1$ and $n$, and **composite** if some integer $m$ with $1 < m < n$ divides it.',
          visible: false,
        });
        const X = [130, 430, 760];
        const head = ['$n$', 'positive divisors', 'verdict'].map((t, i) => s.text(t, { x: X[i], y: 250, size: 30, color: C.muted, visible: false }));
        const rows = PRIME_ROWS.map((r, i) => {
          const y = 305 + i * 58;
          const ds = r.ds.map((d) => (d === r.m ? `\\part{m}{${d}}` : String(d))).join(', ');
          const verdict = r.kind === 'prime' ? '\\col{green}{\\text{prime}}' : r.kind === 'composite' ? `\\col{red}{\\text{composite}}\\ (${r.m} \\mid ${r.n})` : '\\col{yellow}{\\text{neither}}';
          return {
            n: s.tex(String(r.n), { x: X[0], y, size: 32, visible: false }),
            ds: s.tex(ds, { x: X[1], y, size: 32, visible: false }),
            v: s.tex(verdict, { x: X[2], y, size: 32, visible: false }),
          };
        });
        return { card, head, rows };
      },
      steps: [
        {
          say: 'An integer greater than one is prime when its only positive divisors are one and itself. It is composite when some integer strictly between one and itself divides it.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'So list the positive divisors. Two has only one and two, and thirty-one has only one and thirty-one: both are prime.',
          do: async (s, o) => {
            await s.all(o.head.map((h) => h.fadeIn()));
            for (const r of o.rows.slice(0, 2)) await s.all(r.n.fadeIn(), r.ds.write({ duration: 600 }), r.v.fadeIn({ delay: 300 }));
          },
        },
        {
          say: 'Fifty-one looks prime, but three divides it, since it is three times seventeen. Ninety-one is seven times thirteen. Both are composite.',
          do: async (s, o) => {
            for (const r of o.rows.slice(2, 4)) {
              await s.all(r.n.fadeIn(), r.ds.write({ duration: 600 }), r.v.fadeIn({ delay: 300 }));
              await s.ring([r.ds, 'm'], { color: 'red' });
            }
          },
        },
        {
          say: 'And one is neither prime nor composite: both definitions demand $n > 1${n greater than one}. Every integer above one is exactly one of the two.',
          do: async (s, o) => {
            const r = o.rows[4];
            await s.all(r.n.fadeIn(), r.ds.write({ duration: 500 }), r.v.fadeIn({ delay: 300 }));
            await s.ring([o.card, 'gt'], { color: 'yellow' });
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'try-definitions',
      kind: 'try',
      title: 'Read the definitions exactly',
      say: 'Quick check. Only one of these statements is true when you apply the definitions exactly. Which one?',
      prompt: 'Apply the definitions exactly. Which statement is **true**?',
      answer: { type: 'choice', value: TRY_DEF_ANSWER },
      choices: TRY_DEF.map((c) => ({ id: c.id, label: c.label, why: `${c.truth ? 'True' : 'False'}: ${c.reason}` })),
      hint: 'Check the side conditions: a divisor must be nonzero, and a prime must be greater than $1$.',
      solution: [
        `${TRY_DEF.find((c) => c.truth).label} is the true one: ${TRY_DEF.find((c) => c.truth).reason}`,
        'The others fail on a side condition or a hidden factor: $0$ divides nothing, $1$ is not prime, and ' + `$51 = ${F51} \\cdot ${51 / F51}$.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'inequalities',
      title: 'Reading inequalities',
      scene(s) {
        const nl = s.numberLine({ x: 480, y: 175, width: 760, range: [CUT - 5, CUT + 5], ticks: 1, size: 32 });
        const X = (v) => 480 + (v - CUT) * 76;
        const lt = s.tex(`x < ${CUT}`, { x: X(CUT - 2.5), y: 112, size: 32, color: C.blue, visible: false });
        const eq = s.tex(`x = ${CUT}`, { x: X(CUT), y: 112, size: 32, color: C.teal, visible: false });
        const gt = s.tex(`x > ${CUT}`, { x: X(CUT + 2.5), y: 112, size: 32, color: C.red, visible: false });
        const nl2 = s.numberLine({ x: 480, y: 330, width: 760, range: [CUT - 5, CUT + 5], ticks: 1, size: 32, visible: false });
        const neg = s.tex(`\\neg(x < ${CUT}) \\;\\equiv\\; x \\ge ${CUT}`, { x: X(CUT + 2.2), y: 270, size: 32, color: C.green, visible: false });
        const vocab = [
          '\\text{positive: } x > 0 \\qquad \\text{negative: } x < 0',
          '\\text{nonnegative: } x \\ge 0 \\qquad \\text{nonpositive: } x \\le 0',
        ].map((t, i) => s.tex(t, { y: 420 + i * 50, size: 30, visible: false }));
        const gap = s.tex('n \\text{ an integer and } n > 0 \\;\\Longrightarrow\\; n \\ge 1', { y: 535, size: 32, color: C.teal, visible: false });
        return { nl, lt, eq, gt, nl2, neg, vocab, gap };
      },
      steps: [
        {
          say: 'For a real number $x${x}, exactly one of three things holds: $x < 4${x is less than four}, $x = 4${x equals four}, or $x > 4${x is greater than four}.',
          do: async (s, o) => {
            o.iLt = o.nl.interval(-Infinity, CUT, { openB: true, color: 'blue' });
            await s.all(o.iLt, o.lt.fadeIn());
            await s.all(o.nl.point(CUT, { color: 'teal' }), o.eq.fadeIn());
            await s.all(o.nl.interval(CUT, Infinity, { openA: true, color: 'red' }), o.gt.fadeIn());
          },
          hold: 2000,
        },
        {
          say: 'So if $x < 4${x less than four} is false, one of the other two holds, and together they say $x \\ge 4${x is at least four}. The negation of a strict inequality is a non-strict one, pointing the other way.',
          do: async (s, o) => {
            await s.strike(o.lt);
            await o.iLt.fadeOut();
            await o.nl2.fadeIn();
            await s.all(o.nl2.interval(CUT, Infinity, { color: 'green' }), o.neg.fadeIn());
          },
          hold: 2500,
        },
        {
          say: 'Words matter too. Positive means $x > 0${x greater than zero}, but nonnegative means $x \\ge 0${x at least zero}, so zero is nonnegative without being positive. And not positive means $x \\le 0${x at most zero}, which is weaker than negative.',
          do: (s, o) => s.stagger(o.vocab.map((v) => () => v.fadeIn()), 700),
          hold: 3000,
        },
        {
          say: 'For integers there is one more fact: no integer lies strictly between $n${n} and $n + 1${n plus one}. So an integer that is positive is at least one.',
          do: (s, o) => o.gap.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'theorem-shapes',
      title: 'Universal or existential?',
      scene(s) {
        const card = s.defCard({
          kind: 'note',
          title: false,
          y: 110,
          width: 880,
          body: 'A **theorem** is a statement with a proof: a chain of steps, each justified by a hypothesis, a definition, an axiom (a fact taken as true) or an earlier theorem.',
          visible: false,
        });
        const rows = [
          ['Any even integer squared is a multiple of $4$.', '\\forall n\\ (n \\text{ even} \\to 4 \\mid n^2)', 'universal', 'blue'],
          [`Some power of $2$ ends in the digit $6$.`, `\\exists n\\ (2^n \\text{ ends in } 6) \\qquad 2^{${POW6.n}} = ${POW6.v}`, 'existential', 'teal'],
          ['For real $x > 0$ and integer $n \\ge 1$: $x^n > 0$.', '\\forall x\\, \\forall n\\, \\big((x > 0 \\land n \\ge 1) \\to x^n > 0\\big)', 'universal', 'blue'],
        ].map(([en, logic, kind, color], i) => {
          const y = 225 + i * 112;
          return {
            en: leftText(s, en, 60, y),
            logic: s.tex(logic, { x: 80, y: y + 45, size: 30, anchor: [0, 0.5], color: C.muted, visible: false }),
            stamp: s.stamp(kind, { x: 805, y: y + 40, color, size: 30 }),
          };
        });
        return { card, rows };
      },
      steps: [
        {
          say: 'A theorem is a statement with a proof: a chain of steps, each one justified by a hypothesis, a definition, an axiom, or an earlier theorem. We open a proof with the word Proof and close it with a small square.',
          do: (s, o) => o.card.reveal(),
          hold: 3000,
        },
        {
          say: 'This sentence never says "for all", yet it is universal: it makes a claim about every even integer.',
          do: async (s, o) => {
            const r = o.rows[0];
            await r.en.fadeIn();
            await r.logic.write();
            await r.stamp.slam();
          },
          hold: 2500,
        },
        {
          say: 'This one is existential: it claims that one example exists. Two to the fourth, sixteen, is one.',
          do: async (s, o) => {
            const r = o.rows[1];
            await r.en.fadeIn();
            await r.logic.write();
            await r.stamp.slam();
          },
          hold: 2500,
        },
        {
          say: 'A theorem may range over several domains at once: here $x${x} is any positive real and $n${n} any positive integer. Which kind of statement you have decides how the proof must start.',
          do: async (s, o) => {
            const r = o.rows[2];
            await r.en.fadeIn();
            await r.logic.write();
            await r.stamp.slam();
          },
          hold: 2500,
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'exhaustion',
      title: 'Small domains and arbitrary elements',
      scene(s) {
        const claim = s.text('**Claim.** For all bits $x$ and $y$ (each $0$ or $1$):  $x \\oplus y = x + y - 2xy$.', { y: 55, size: 30, visible: false });
        const xorNote = s.text('$\\oplus$: exclusive or', { y: 98, size: 28, color: C.muted, visible: false });
        const t = s.truthTable({
          x: 320,
          y: 255,
          size: 30,
          T: '1',
          F: '0',
          vars: ['x', 'y'],
          cols: [
            { tex: 'x \\oplus y', key: 'xor', fn: (v) => v.x !== v.y },
            { tex: 'x + y - 2xy', key: 'alg', fn: (v) => bit(v.x) + bit(v.y) - 2 * bit(v.x) * bit(v.y) === 1 },
          ],
          visible: false,
        });
        const side = s.text(`domain: ${XOR_ROWS.length} pairs, so check them all`, { x: 765, y: 190, size: 30, width: 280, visible: false });
        const stamp = s.stamp('by exhaustion', { x: 760, y: 150, color: 'green', size: 30 });
        const ug = leftText(s, '**Proof.** Let $m$ and $n$ be **arbitrary** even integers. We will show $4 \\mid mn$. …', 60, 455, { width: 840 });
        const ugNote = leftText(s, 'assume nothing more: not $m = 2$, not $m = n$', 60, 528, { color: C.muted });
        return { claim, xorNote, t, side, stamp, ug, ugNote };
      },
      steps: [
        {
          say: 'Here is a claim about bits: $x \\oplus y${x x-or y} equals $x + y - 2xy${x plus y minus two x y}. The domain has only four pairs, so we can simply check every one.',
          do: async (s, o) => {
            await o.claim.fadeIn();
            await o.xorNote.fadeIn();
            await o.t.fadeIn();
            await o.side.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Compute both sides, row by row. They agree in all four rows.',
          do: async (s, o) => {
            await s.all(o.t.fillColumn('xor', { gap: 200 }), o.side.fadeOut());
            const x0 = 610;
            o.arith = XOR_ARITH.map((t, i) => s.tex(t, { x: x0, y: o.t.cellBox(i, 0).cy, size: 30, anchor: [0, 0.5], visible: false }));
            await s.stagger(o.arith.map((a) => () => a.write({ duration: 500 })), 450);
            await o.t.fillColumn('alg', { gap: 200 });
            for (let i = 0; i < XOR_ROWS.length; i++) await o.t.markRow(i, XOR_ROWS[i].alg === bit(XOR_ROWS[i].xor) ? '✓' : '✗');
          },
          hold: 3000,
        },
        {
          say: 'That is a proof by exhaustion: every element of a finite domain, checked. It is only practical when the domain is small.',
          do: (s, o) => o.stamp.slam(),
        },
        {
          say: 'For an infinite domain, like all even integers, we prove the claim for an arbitrary element: one we know nothing about beyond the hypotheses. Whatever we prove about it then holds for every element.',
          do: async (s, o) => {
            await o.ug.fadeIn({ shift: [-12, 0] });
            await o.ugNote.fadeIn();
          },
        },
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'counterexamples',
      title: 'When examples mislead',
      scene(s) {
        const claim = s.text('**Claim.** $3\\cdots31$ ($k$ threes, then a $1$) is prime for every $k \\ge 1$.', { y: 75, size: 32, width: 700, visible: false });
        const rows = THREES.map((r, i) => {
          const x = i < 4 ? 250 : 680;
          const y = 160 + (i % 4) * 62;
          const tex = r.prime ? `${r.v} \\ \\ \\col{green}{\\text{prime}}` : `\\col{red}{${r.v} = ${r.f} \\cdot ${r.q}}`;
          return s.tex(tex, { x, y, size: 32, visible: false });
        });
        const lesson = s.text('However many examples agree, they prove nothing about every $k$; one counterexample disproves the claim.', { y: 455, size: 30, width: 840, visible: false });
        const law = s.tex('\\neg\\,\\forall k\\, P(k) \\;\\equiv\\; \\exists k\\, \\neg P(k)', { y: 535, size: 34, color: C.blue, visible: false });
        return { claim, rows, lesson, law };
      },
      steps: [
        {
          say: 'Try a claim on examples. Thirty-one is prime, three hundred thirty-one is prime, and so are the next two.',
          do: async (s, o) => {
            await o.claim.write();
            await s.stagger(o.rows.slice(0, 4).map((r) => () => r.fadeIn()), 450);
          },
        },
        {
          say: 'The pattern keeps going: with five, six and seven threes, still prime. Seven checks in a row is tempting evidence.',
          do: (s, o) => s.stagger(o.rows.slice(4, 7).map((r) => () => r.fadeIn()), 500),
        },
        {
          say: 'With eight threes it breaks: the number is seventeen times a large integer, so it is not prime. That single value of $k${k} is a counterexample.',
          do: async (s, o) => {
            await o.rows[7].write();
            await s.ring(o.rows[7], { color: 'red', shape: 'box' });
          },
        },
        {
          say: 'So examples never prove a universal claim, while one counterexample disproves it. That is the quantifier law: not for all is the same as there exists a not.',
          do: async (s, o) => {
            await o.lesson.fadeIn();
            await o.law.write();
          },
          hold: 3000,
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'try-counterexample',
      kind: 'try',
      title: 'Counterexample to a conditional',
      say: 'A counterexample to an if-then claim has a job description. Pick the pair that does the job.',
      prompt: 'Claim: for all integers $a$ and $b$, if $a$ is odd and $a \\mid b$, then $b$ is odd. Which pair is a **counterexample**? (Recall: $a \\mid b$ means $a \\ne 0$ and $b = ka$ for some integer $k$.)',
      answer: { type: 'choice', value: TRY_CE_ANSWER.id },
      choices: TRY_CE.map((c) => ({ id: c.id, label: c.label, why: c.why })),
      hint: 'Every hypothesis must be true and the conclusion false.',
      solution: [
        `A counterexample to $\\forall a\\, \\forall b\\, (H(a, b) \\to C(a, b))$ is a pair that makes $H$ true and $C$ false, because that is the only way an implication is false.`,
        `$a = ${TRY_CE_ANSWER.a}$, $b = ${TRY_CE_ANSWER.b}$ works: $${TRY_CE_ANSWER.a}$ is odd, $${TRY_CE_ANSWER.a} \\mid ${TRY_CE_ANSWER.b}$, and $${TRY_CE_ANSWER.b}$ is even. A pair that breaks a hypothesis, or keeps the conclusion, is consistent with the claim.`,
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'existence',
      title: 'Proving and disproving existence',
      scene(s) {
        const c1 = s.text('**Claim.** There are positive integers $a \\ne b$ with $a^b = b^a$.', { y: 55, size: 30, visible: false });
        const w = s.tex(`${POWPAIR.a}^{${POWPAIR.b}} = ${POWPAIR.v} = ${POWPAIR.b}^{${POWPAIR.a}}`, { y: 120, size: 40, color: C.green, visible: false });
        const note = s.text('one example proves it (constructive); some proofs show existence without naming the object (nonconstructive)', { y: 190, size: 30, width: 860, color: C.muted, visible: false });
        const divider = s.line(60, 248, 900, 248, { color: C.muted, width: 2, visible: false });
        const c2 = s.text('**Claim.** There is a real number $x$ with $x^2 + 4 < 4x$.', { y: 285, size: 30, visible: false });
        const neg1 = s.tex('\\text{prove the negation: }\\ \\neg\\,\\exists x\\,(x^2 + 4 < 4x)', { y: 337, size: 32, color: C.blue, visible: false });
        const neg2 = s.tex('\\equiv\\; \\forall x\\;\\neg(x^2 + 4 < 4x) \\;\\equiv\\; \\forall x\\;(x^2 + 4 \\ge 4x)', { y: 390, size: 32, color: C.blue, visible: false });
        const pf = s.tex('(x - 2)^2 \\ge 0 \\;\\Longrightarrow\\; x^2 - 4x + 4 \\ge 0 \\;\\Longrightarrow\\; x^2 + 4 \\ge 4x', { y: 455, size: 32, visible: false });
        const stamp = s.stamp('the claim is false', { x: 480, y: 530, color: 'red', size: 30 });
        return { c1, w, note, divider, c2, neg1, neg2, pf, stamp };
      },
      steps: [
        {
          say: 'An existence claim is proved by one good example. Are there two different positive integers with $a^b = b^a${a to the b equal to b to the a}? Yes: two to the fourth is sixteen, and so is four squared.',
          do: async (s, o) => {
            await o.c1.fadeIn();
            await o.w.write();
          },
        },
        {
          say: 'Showing the object is a constructive proof. Some existence proofs are nonconstructive: they show the object must exist without ever naming it.',
          do: async (s, o) => {
            await o.note.fadeIn();
            await o.divider.draw({ duration: 500 });
          },
        },
        {
          say: 'To disprove an existence claim, one failed example is not enough. By De Morgan, not exists becomes for all not: every real $x${x} must fail.',
          do: async (s, o) => {
            await o.c2.fadeIn();
            await o.neg1.write();
            await o.neg2.write();
          },
          hold: 3000,
        },
        {
          say: 'And every one does. A square is never negative, so $(x - 2)^2 \\ge 0${x minus two, squared, is at least zero}; expanding and adding $4x${four x} gives $x^2 + 4 \\ge 4x${x squared plus four is at least four x}, for every $x${x}.',
          do: async (s, o) => {
            await o.pf.write({ duration: 1500 });
            await o.stamp.slam();
          },
          hold: 3000,
        },
      ],
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-hunt',
      kind: 'workout',
      title: 'Hunt for the counterexample',
      say: 'Your turn to hunt. A tester believes a loop only prints primes; find the first value that proves them wrong.',
      ...huntItem(HUNT),
      generate(rand) {
        const AS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 30];
        const BS = [3, 5, 7, 11, 13, 17, 19, 23, 29];
        for (let tries = 0; tries < 500; tries++) {
          const a = rand.pick(AS);
          const b = rand.pick(BS);
          const h = hunt(a, b);
          if (h && h.n >= 3 && h.n <= 10 && h.rows.at(-1).v <= 600) return huntItem({ a, b });
        }
        return huntItem(HUNT);
      },
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'proof-language',
      title: 'The language of proof',
      scene(s) {
        const tools = [
          '• the rules of algebra',
          '• integers are closed under $+$, $-$ and $\\times$',
          '• every integer is even or odd',
          '• no integer lies strictly between $n$ and $n + 1$',
          '• $x^2 \\ge 0$ for every real $x$',
          '• for reals, exactly one of $x < y$, $x = y$, $x > y$',
          '• $a > b$ and $c > 0$ give $ac > bc$ (if $c < 0$, it flips)',
        ].map((t, i) => leftText(s, t, 70, 70 + i * 66));
        const p = s.proof({ y: 50, width: 900, height: 520, size: 30, visible: false });
        return { tools, p };
      },
      steps: [
        {
          say: 'Every step of a proof needs a reason. Besides definitions and earlier theorems, these basic facts may be used without proof in this course.',
          do: (s, o) => s.stagger(o.tools.map((t) => () => t.fadeIn({ shift: [-12, 0] })), 350),
          hold: 4000,
        },
        {
          say: 'Here is a model proof that if $r${r} is rational, then $3r - 1${three r minus one} is rational. Let introduces each variable before it is used, and we will show tells the reader where the proof is going.',
          do: async (s, o) => {
            await s.all(o.tools.map((t) => t.fadeOut()));
            o.p.show();
            await o.p.add('**Proof.** **Let** $r$ be a rational number. **We will show** that $3r - 1$ is rational.', { kind: 'assume', why: 'hypothesis; roadmap' });
          },
        },
        {
          say: 'By definition names the reason for unpacking. Gives introduces a computation, so the equations sit inside an English sentence.',
          do: async (s, o) => {
            await o.p.add('**By definition**, $r = \\dfrac{a}{b}$ for some integers $a$ and $b$ with $b \\ne 0$.', { why: 'definition of rational' });
            await o.p.add('Substituting **gives** $3r - 1 = \\dfrac{3a}{b} - \\dfrac{b}{b} = \\dfrac{3a - b}{b}$.', { why: 'algebra' });
          },
          hold: 3000,
        },
        {
          say: 'Since reminds the reader of a fact already established, right before it is used.',
          do: async (s, o) => {
            o.since = o.p.add('**Since** $a$ and $b$ are integers, $3a - b$ is an integer, and $b \\ne 0$.', { why: 'closure of the integers' });
            await o.since;
            await o.p.highlight(o.since, 'yellow');
          },
        },
        {
          say: 'Therefore marks the conclusion, stated in the words of the theorem, and the square ends the proof. Complete sentences, every variable introduced, every step justified.',
          do: async (s, o) => {
            await o.p.unhighlight(o.since);
            await o.p.add('**Therefore** $3r - 1$ is a ratio of integers with a nonzero denominator, so it is rational.', { kind: 'conclude', why: 'definition of rational' });
            await o.p.qed();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'errors',
      title: 'Four ways to get it wrong',
      scene(s) {
        const thm = s.text('**Theorem.** If $m$ and $n$ are even integers, then $4 \\mid mn$.', { y: 46, size: 30, visible: false });
        const divNote = s.text('$x \\mid y$: $x \\ne 0$ and $y = kx$ for some integer $k$', { y: 86, size: 28, color: C.muted, visible: false });
        const [e1, e2] = ERR_EX;
        const frags = [
          [`$${e1.m} \\cdot ${e1.n} = 4 \\cdot ${e1.q}$, $${e2.m} \\cdot ${e2.n} = 4 \\cdot ${e2.q}$, so $4 \\mid mn$.`, 'just examples'],
          ['$m = 2k$ and $n = 2k$, so $mn = 4k^2$.', 'one name, two numbers'],
          ['Let $mn = 4j$ for some integer $j$. So $4 \\mid mn$.', 'circular'],
          ['$m = 2a$ and $n = 2b$. Therefore $4 \\mid mn$.', 'skipped steps'],
        ].map(([f, why], i) => {
          const y = 140 + i * 75;
          return { frag: leftText(s, f, 60, y), why: rightText(s, why, 905, y, { color: C.red }) };
        });
        const fix = s.tex('\\text{Fix: } m = 2a,\\ n = 2b \\;\\Rightarrow\\; mn = (2a)(2b) = 4ab', { y: 455, size: 32, color: C.green, visible: false });
        const fixNote = s.tex('ab \\text{ is an integer and } 4 \\ne 0 \\;\\Rightarrow\\; 4 \\mid mn', { y: 515, size: 32, color: C.green, visible: false });
        return { thm, divNote, frags, fix, fixNote };
      },
      steps: [
        {
          say: 'Here are four attempts at this theorem, all wrong. The first checks two examples and declares victory, but examples cannot prove a claim about every even integer.',
          do: async (s, o) => {
            await o.thm.fadeIn();
            await o.divNote.fadeIn();
            const f = o.frags[0];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'The second uses one letter, $k${k}, for both witnesses. That quietly assumes $m = n${m equals n}, so it only covers squares. Every use of a definition needs a fresh name.',
          do: async (s, o) => {
            const f = o.frags[1];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'The third writes $mn = 4j${m n equals four j} without deriving it. That is the conclusion, assumed: circular reasoning.',
          do: async (s, o) => {
            const f = o.frags[2];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'The fourth unpacks correctly, then jumps. The reader cannot see why four divides the product; quoting an unproven fact such as "even times even is a multiple of four" leaves the same gap.',
          do: async (s, o) => {
            const f = o.frags[3];
            await f.frag.fadeIn();
            await f.why.fadeIn();
            await s.strike(f.frag);
          },
        },
        {
          say: 'The repair: two fresh letters, the product computed, the witness $ab${a b} shown to be an integer, and the divisor four nonzero.',
          do: async (s, o) => {
            await o.fix.write({ duration: 1000 });
            await o.fixNote.write({ duration: 900 });
          },
          hold: 3000,
        },
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'blanks-keywords',
      kind: 'blanks',
      title: 'Finish the proof',
      say: 'Fill in the keywords, the witness and the factored form of this short proof.',
      prompt: 'Complete the proof that if $n$ is an odd integer, then $n^2 + n$ is even.',
      lines: [
        ['\\textbf{Proof.}\\ ', { id: 'let', chips: ['\\text{Therefore}', '\\text{Let}', '\\text{Since}'], answer: '\\text{Let}', hint: 'A new variable is introduced with this word.' }, '\\ n \\text{ be an odd integer.}'],
        [
          { id: 'def', chips: ['\\text{Clearly}', '\\text{By assumption}', '\\text{By definition}'], answer: '\\text{By definition}', hint: 'The equation comes from the meaning of odd.' },
          ',\\ n = 2',
          { id: 'w', chips: ['n', 'k', 'n^2'], answer: 'k', hint: 'The letter $n$ is already taken.' },
          '{} + 1 \\text{ for some integer } k.',
        ],
        [`\\text{Then } n^2 + n = (${BK.odd})^2 + (${BK.odd}) = (${BK.square}) + (${BK.odd})`],
        ['{} = ' + BK.expanded + ' = 2(', { id: 'f', chips: [BK.wrong1, BK.w, BK.wrong2], answer: BK.w, hint: 'Halve every term, the constant too.' }, ').'],
        [{ id: 'since', chips: ['\\text{Suppose}', '\\text{Let}', '\\text{Since}'], answer: '\\text{Since}', hint: 'This word recalls a known fact before using it.' }, '\\ \\text{that factor is an integer, } n^2 + n \\text{ is even.}\\ \\blacksquare'],
      ],
      solution: [
        '**Proof.** Let $n$ be an odd integer. By definition, $n = 2k + 1$ for some integer $k$ (a new letter: $n = 2n + 1$ would say something false about $n$).',
        `Then $n^2 + n = (${BK.odd})^2 + (${BK.odd}) = (${BK.square}) + (${BK.odd}) = ${BK.expanded} = 2(${BK.w})$.`,
        `Since $${BK.w}$ is an integer (sums and products of integers are integers), $n^2 + n$ is even. ∎`,
      ],
    },

    // 15 -----------------------------------------------------------------------------------------------
    {
      id: 'explain',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, explain in your own words what examples can and cannot do.',
      prompt: 'One student checks a claim about all integers on twenty examples and calls it proved. Another finds one example for a "there exists" claim and calls it proved. Who is right, and why? And what exactly must a counterexample to "for all $x$, if $H(x)$ then $C(x)$" do?',
      points: [
        'A universal claim covers every element; examples cover only the ones checked, so they never prove it, unless the domain is finite and every element is checked (exhaustion).',
        'An existence claim needs only one element, so one verified example proves it.',
        'One counterexample disproves a universal claim, since $\\neg\\forall x\\, P(x) \\equiv \\exists x\\, \\neg P(x)$.',
        'A counterexample to a conditional makes every hypothesis true and the conclusion false; an element that fails a hypothesis proves nothing.',
        'To disprove an existence claim, prove its universal negation for an arbitrary element.',
      ],
    },

    // 16 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          '• Definitions are equations with a witness: even $2k$, odd $2k + 1$, rational $x / y$ with $y \\ne 0$, $x \\mid y$ when $y = kx$ with $x \\ne 0$.',
          '• For all: exhaustion or an arbitrary element. There exists: one example. One counterexample disproves a for-all claim.',
          '• Proofs start with Proof and end with ∎, in full sentences, every variable introduced, every step justified, every witness freshly named.',
          'Next: direct proofs, from hypothesis to conclusion.',
        ].map((t, i) => leftText(s, t, 70, 110 + i * 120, { width: 820, color: i === 3 ? C.blue : C.ink }));
        return { items };
      },
      steps: [
        {
          say: 'Definitions turn words into equations with a witness: that is what lets us calculate with even, odd, rational and divides.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Universal claims need exhaustion or an arbitrary element; existence claims need one example; and one counterexample sinks a universal claim.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'A proof is written for a reader: marked start and end, full sentences, every name introduced, every step justified.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time we put it all together in direct proofs.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
