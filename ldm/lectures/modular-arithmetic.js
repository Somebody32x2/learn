/**
 * Lecture · Modular arithmetic and the gcd (ldm/PLAN.md). Supplementary · beyond the CSE 2400 schedule.
 *
 * Beat design:
 *   clock          a ring buffer of 8 slots as a mod clock: 6 + 5 lands on 3; integers wrap onto their remainder's spoke
 *   division       the division algorithm, div and mod, divisibility; the trap: −17 mod 7 = 4, not C's −3
 *   congruence     a ≡ b (mod n); arithmetic in Z_n, reduce first; a huge power collapses (2¹⁰⁰ mod 7)
 *   blanks-mod     remainders, a negative, precedence of mod, a large power, a congruent number (chips)
 *   primes         unique factorization; gcd and lcm from min / max exponents; counting divisors
 *   primality      brute-force trial division, the small factor theorem, 211 is prime, the prime number theorem
 *   try-trial      which divisors prove 397 prime (√397 computed)
 *   euclid         d | a, d | b ⇒ d | sa + tb, so gcd(a, b) = gcd(b, a mod b); the loop; gcd(391, 299)
 *   inverse        inverses mod n by inspection and by extended Euclid: 11⁻¹ mod 26
 *   wo-inverse     find a⁻¹ mod n with the extended algorithm (generate)
 *   linear         solve 11x ≡ 5 (mod 26); the trap: 2x ≡ 2 (mod 6) has two solutions; the algebra rules
 *   crt            two congruences by substitution, the Chinese remainder theorem, residue pairs and their arithmetic
 *   explain-euclid why Euclid works, inverses from it, when ax ≡ b is solvable, when CRT applies
 *   recap          the ideas, and what comes next
 */
import { C } from '../../lectern/src/core/stage.js';

// ---------------------------------------------------------------- number theory (pure)

const check = (ok, msg) => {
  if (!ok) throw new Error(`modular-arithmetic: ${msg}`);
};
/** The remainder in 0 … n − 1, also for negative a. */
const mod = (a, n) => ((a % n) + n) % n;
const quot = (a, n) => (a - mod(a, n)) / n;
const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** Euclid's division steps a = q·b + r until the remainder is 0. */
const euclidRows = (a, b) => {
  const rows = [];
  while (b !== 0) {
    rows.push({ a, b, q: Math.floor(a / b), r: a % b });
    [a, b] = [b, a % b];
  }
  return { rows, g: a };
};
/** [g, s, t] with s·a + t·b = g = gcd(a, b). */
const egcd = (a, b) => {
  if (b === 0) return [a, 1, 0];
  const [g, s, t] = egcd(b, a % b);
  return [g, t, s - Math.floor(a / b) * t];
};
const inverse = (a, n) => {
  const [g, s] = egcd(a, n);
  return g === 1 ? mod(s, n) : null;
};
const isPrime = (n) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const primesUpTo = (m) => Array.from({ length: Math.max(0, m - 1) }, (_, i) => i + 2).filter(isPrime);
/** Prime factorization as [[p, e], …], primes increasing. */
const factor = (n) => {
  const out = [];
  for (let p = 2; p * p <= n; p++) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
};
const texFactor = (fs) => fs.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join(' \\cdot ');
const powMod = (b, e, n) => Number(BigInt(b) ** BigInt(e) % BigInt(n));
const sg = (k) => (k < 0 ? `(${k})` : `${k}`);

// clock: a ring buffer of 8 slots
const RB_N = 8;
const RB_AT = 6;
const RB_ADD = 5;
const RB_LAND = mod(RB_AT + RB_ADD, RB_N);
check(RB_LAND === 3 && RB_AT + RB_ADD === 11, 'ring buffer');

// division
const DV = { n: 47, d: 9 };
const DV_Q = quot(DV.n, DV.d);
const DV_R = mod(DV.n, DV.d);
check(DV_Q === 5 && DV_R === 2, 'division example');
const DV_YES = 54;
check(DV_YES % DV.d === 0 && DV.n % DV.d !== 0, 'divisibility example');
const NEG = { n: -17, d: 7 };
const NEG_Q = quot(NEG.n, NEG.d);
const NEG_R = mod(NEG.n, NEG.d);
const NEG_C = NEG.n % NEG.d; // what C, Java and JavaScript's % return
check(NEG_Q === -3 && NEG_R === 4 && NEG_C === -3, 'negative remainder');

// congruence
const CG = { a: 38, b: 14, n: 8 };
check(mod(CG.a - CG.b, CG.n) === 0 && mod(CG.a, CG.n) === 6 && (CG.a - CG.b) / CG.n === 3, 'congruence example');
const RD = { x: 37, y: 58, z: 19, n: 7 };
const RD_PARTS = [RD.x, RD.y, RD.z].map((v) => mod(v, RD.n));
const RD_SMALL = RD_PARTS[0] * RD_PARTS[1] + RD_PARTS[2];
const RD_VAL = mod(RD.x * RD.y + RD.z, RD.n);
check(RD_PARTS.join() === '2,2,5' && RD_SMALL === 9 && mod(RD_SMALL, RD.n) === RD_VAL && RD_VAL === 2, 'reduce first');
check(powMod(2, 3, 7) === 1 && powMod(2, 100, 7) === 2 && 100 === 3 * 33 + 1, 'big power');

// blanks-mod
const BL = {
  m1: { n: 83, d: 6 },
  m2: { n: -23, d: 6 },
  p: { a: 4, b: 17, d: 5 },
  e: { b: 3, e: 40, n: 8 },
  c: { a: 52, n: 9, chips: ['2', '-2', '14', '-7'] },
};
const BL_M1 = mod(BL.m1.n, BL.m1.d);
const BL_M2 = mod(BL.m2.n, BL.m2.d);
const BL_P = BL.p.a + mod(BL.p.b, BL.p.d);
const BL_E = powMod(BL.e.b, BL.e.e, BL.e.n);
const BL_C = BL.c.chips.filter((c) => mod(BL.c.a - Number(c), BL.c.n) === 0);
check(BL_M1 === 5 && BL_M2 === 1 && BL_P === 6 && BL_E === 1 && BL_C.length === 1, 'blanks');

// primes
const PA = 360;
const PB = 84;
const FA = factor(PA);
const FB = factor(PB);
const P_LIST = [...new Set([...FA, ...FB].map(([p]) => p))].sort((x, y) => x - y);
const expOf = (fs, p) => fs.find(([q]) => q === p)?.[1] ?? 0;
const EA = P_LIST.map((p) => expOf(FA, p));
const EB = P_LIST.map((p) => expOf(FB, p));
const EMIN = EA.map((e, i) => Math.min(e, EB[i]));
const EMAX = EA.map((e, i) => Math.max(e, EB[i]));
const fromExps = (es) => es.reduce((acc, e, i) => acc * P_LIST[i] ** e, 1);
const P_GCD = fromExps(EMIN);
const P_LCM = fromExps(EMAX);
check(P_GCD === gcd(PA, PB) && P_GCD === 12 && P_LCM === 2520 && P_GCD * P_LCM === PA * PB, 'gcd and lcm');
const P_DIVS = FA.reduce((acc, [, e]) => acc * (e + 1), 1);
check(P_DIVS === Array.from({ length: PA }, (_, i) => i + 1).filter((d) => PA % d === 0).length && P_DIVS === 24, 'divisor count');
const P_TABLE = (() => {
  const row = (label, es, last = '') => `${label} & ${es.join(' & ')} & ${last}`;
  return `\\begin{array}{r|${'c'.repeat(P_LIST.length)}|r} p & ${P_LIST.join(' & ')} & \\\\ \\hline ${row(PA, EA, PA)} \\\\ ${row(PB, EB, PB)} \\\\ \\hline \\col{green}{\\min} & ${EMIN.map((e) => `\\col{green}{${e}}`).join(' & ')} & \\col{green}{${P_GCD}} \\\\ \\col{blue}{\\max} & ${EMAX.map((e) => `\\col{blue}{${e}}`).join(' & ')} & \\col{blue}{${P_LCM}} \\end{array}`;
})();

// primality
const PR_N = 211;
const PR_ROOT = Math.sqrt(PR_N);
const PR_TRY = primesUpTo(Math.floor(PR_ROOT));
const PR_REMS = PR_TRY.map((p) => PR_N % p);
check(isPrime(PR_N) && PR_REMS.every((r) => r !== 0) && PR_TRY.join() === '2,3,5,7,11,13', 'trial division');
const PR_TABLE = `\\begin{array}{c|${'c'.repeat(PR_TRY.length)}} d & ${PR_TRY.join(' & ')} \\\\ \\hline ${PR_N} \\bmod d & ${PR_REMS.join(' & ')} \\end{array}`;
const PNT_X = 1e6;
const PNT_COUNT = (() => {
  const sieve = new Uint8Array(PNT_X + 1);
  let count = 0;
  for (let i = 2; i <= PNT_X; i++) {
    if (sieve[i]) continue;
    count++;
    for (let j = i * i; j <= PNT_X; j += i) sieve[j] = 1;
  }
  return count;
})();
const PNT_EST = Math.round(PNT_X / Math.log(PNT_X));
const PNT_BITS = 1024;
const PNT_GAP = Math.round(PNT_BITS * Math.LN2);
check(PNT_COUNT === 78498 && PNT_EST === 72382 && PNT_GAP === 710, 'prime number theorem');
const thin = (k) => String(k).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');

// try-trial
const TT_N = 397;
const TT_ROOT = Math.sqrt(TT_N);
const TT_LIST = primesUpTo(Math.floor(TT_ROOT));
check(isPrime(TT_N) && TT_LIST.at(-1) === 19 && 17 * 23 === 391, 'try-trial');

// euclid
const EU = euclidRows(391, 299);
check(EU.g === 23 && EU.g === gcd(391, 299) && EU.rows.length === 3, 'euclid');
const euRow = ({ a, b, q, r }) => `${a} = ${q} \\cdot ${b} + ${r}`;

// inverse, linear
const IV = { a: 11, n: 26 };
const IV_ROWS = euclidRows(IV.n, IV.a);
const [IV_G, IV_T, IV_S] = egcd(IV.n, IV.a); // IV_T·26 + IV_S·11 = 1
const IV_INV = inverse(IV.a, IV.n);
check(IV_G === 1 && IV_T === 3 && IV_S === -7 && IV_INV === 19 && IV_ROWS.rows.map((r) => r.r).join() === '4,3,1,0', 'inverse');
check(inverse(3, 7) === 5, 'inverse by inspection');
const LN_B = 5;
const LN_X = mod(IV_INV * LN_B, IV.n);
check(LN_X === 17 && mod(IV.a * LN_X, IV.n) === LN_B && IV.a * LN_X === 187, 'linear congruence');
const LT = Array.from({ length: 6 }, (_, x) => x).filter((x) => mod(2 * x, 6) === 2);
check(LT.join() === '1,4' && inverse(2, 6) === null, 'linear trap');

function inverseItem({ a, n }) {
  const { rows, g } = euclidRows(n, a);
  check(g === 1, 'inverse item needs gcd 1');
  const [, t, s] = egcd(n, a);
  const inv = mod(s, n);
  check((a * inv) % n === 1 && s * a + t * n === 1, 'inverse item');
  const lines = rows.map(({ a: x, b: y, q, r }) => `${x} &= ${q} \\cdot ${y} + ${r}`).join(' \\\\ ');
  return {
    prompt: `Find the inverse of $${a}$ modulo $${n}$: the number $x$ in $\\{0, 1, \\dots, ${n - 1}\\}$ with $${a}x \\equiv 1 \\pmod{${n}}$.`,
    answer: { type: 'number', value: inv },
    hints: [
      `Run Euclid's algorithm on $${n}$ and $${a}$. The first step is $${n} = ${rows[0].q} \\cdot ${a} + ${rows[0].r}$.`,
      `Substitute the remainders back, bottom to top, to write $1 = s \\cdot ${a} + t \\cdot ${n}$. Then $s \\bmod ${n}$ is the inverse.`,
    ],
    solution: [
      `Euclid's algorithm: $$\\begin{aligned} ${lines} \\end{aligned}$$ The last nonzero remainder is $1$, so $\\gcd(${n}, ${a}) = 1$ and the inverse exists.`,
      `Substituting each remainder back into the line above it gives $1 = ${sg(s)} \\cdot ${a} + ${sg(t)} \\cdot ${n}$.`,
      `Modulo $${n}$ the multiple of $${n}$ vanishes, so $${a} \\cdot ${sg(s)} \\equiv 1$ and the inverse is $${s} \\bmod ${n} = ${inv}$. Check: $${a} \\cdot ${inv} = ${a * inv} = ${Math.floor((a * inv) / n)} \\cdot ${n} + 1$.`,
    ],
  };
}
const INV_FIXED = { a: 17, n: 60 };

// crt
const CR = { r1: 3, n1: 4, r2: 1, n2: 5 };
const CR_N = CR.n1 * CR.n2;
const CR_SOL = Array.from({ length: CR_N }, (_, x) => x).filter((x) => mod(x, CR.n1) === CR.r1 && mod(x, CR.n2) === CR.r2);
const CR_RHS = mod(CR.r2 - CR.r1, CR.n2); // 4k ≡ RHS (mod 5)
const CR_INV = inverse(CR.n1, CR.n2);
const CR_K = mod(CR_INV * CR_RHS, CR.n2);
check(CR_SOL.length === 1 && CR_SOL[0] === CR.r1 + CR.n1 * CR_K && CR_SOL[0] === 11 && CR_RHS === 3 && CR_INV === 4 && CR_K === 2, 'crt');
check(Array.from({ length: 24 }, (_, x) => x).every((x) => !(mod(x, 4) === 1 && mod(x, 6) === 2)), 'crt needs coprime moduli');
const pair = (x) => [mod(x, CR.n1), mod(x, CR.n2)];
const CR_X = 11;
const CR_Y = 7;
const CR_SUM = CR_X + CR_Y;
const CR_PROD = mod(CR_X * CR_Y, CR_N);
check(pair(CR_X).join() === '3,1' && pair(CR_Y).join() === '3,2', 'residue pairs');
check(pair(CR_SUM).join() === [mod(3 + 3, 4), mod(1 + 2, 5)].join() && pair(CR_SUM).join() === '2,3' && CR_SUM === 18, 'pair sum');
check(pair(CR_PROD).join() === [mod(3 * 3, 4), mod(1 * 2, 5)].join() && pair(CR_PROD).join() === '1,2' && CR_PROD === 17, 'pair product');
const tp = (x) => `(${pair(x).join(', ')})`;

// ---------------------------------------------------------------- scene helpers

const tc = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 36, visible: false, ...o });
const tl = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, anchor: [0, 0.5], visible: false, ...o });
const note = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, anchor: [0, 0.5], align: 'left', visible: false, ...o });
const mid = (s, str, x, y, o = {}) => s.text(str, { x, y, size: 30, color: C.muted, visible: false, ...o });
const recapItem = (s, str, y, color = C.ink) => s.text(str, { x: 70, y, size: 32, anchor: [0, 0.5], width: 830, align: 'left', color, visible: false });

// ---------------------------------------------------------------- lecture

export default {
  id: 'modular-arithmetic',
  title: 'Modular arithmetic and the gcd',
  goals: [
    'Compute quotients and remainders with the division algorithm, and work with divisibility and congruence mod $n$',
    'Factor integers into primes, read off the gcd and lcm, and test primality by trial division up to $\\sqrt{n}$',
    'Run Euclid’s algorithm and its extended form to find gcds and inverses mod $n$',
    'Solve linear congruences, and systems of congruences with the Chinese remainder theorem',
  ],
  beats: [
    // 1 ------------------------------------------------------------------------------------------------
    {
      id: 'clock',
      title: 'Arithmetic that wraps around',
      scene(s) {
        const m = s.modClock({ x: 300, y: 300, n: RB_N, r: 120, nodeR: 30, size: 34, visible: false });
        const sum = tl(s, `${RB_AT} + ${RB_ADD} = ${RB_AT + RB_ADD} = 1 \\cdot ${RB_N} + ${RB_LAND}`, 565, 180, { size: 32 });
        const same = note(s, `Same spoke, same remainder: $${RB_LAND}$ and $${RB_LAND + RB_N}$ both leave $${RB_LAND}$ when divided by $${RB_N}$.`, 590, 300, { width: 320, color: C.ink });
        const plan = note(s, 'Keep only the remainder: that is arithmetic mod $n$.', 590, 465, { width: 320, color: C.blue });
        return { m, sum, same, plan };
      },
      steps: [
        {
          say: 'A log buffer keeps its entries in a ring of eight slots, numbered zero to seven. The write pointer moves one slot per entry, and after slot seven it wraps back to slot zero.',
          do: (s, o) => o.m.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'The pointer sits at slot six when five entries arrive. Six plus five is eleven, one full lap of eight plus three, so it lands on slot three.',
          do: async (s, o) => {
            await o.m.step(RB_AT, 1, { count: RB_ADD, duration: 420 });
            await o.sum.write();
          },
        },
        {
          say: 'Write the integers zero to fifteen around the ring. Each one sits on the spoke of its remainder, so three and eleven share a spoke.',
          do: async (s, o) => {
            await o.m.wrap(2 * RB_N, { gap: 90 });
            await o.m.highlight(RB_LAND, 'yellow');
            await o.same.fadeIn();
          },
        },
        {
          say: 'Arithmetic that keeps only the remainder is called modular arithmetic. Hash tables, ring buffers, clocks and checksums all run on it.',
          do: async (s, o) => {
            await o.m.classes({ mod: RB_N });
            await o.plan.fadeIn();
          },
        },
      ],
    },

    // 2 ------------------------------------------------------------------------------------------------
    {
      id: 'division',
      title: 'Quotient and remainder',
      scene(s) {
        const card = s.defCard({
          y: 122,
          width: 860,
          kind: 'theorem',
          title: 'Division algorithm',
          body: 'For integers $n$ and $d > 0$, exactly one pair $q, r$ has $n = qd + r$ and $0 \\le r < d$: we write $q = n \\operatorname{div} d$ and $r = n \\bmod d$.',
          visible: false,
        });
        const ex = tc(s, `${DV.n} = ${DV_Q} \\cdot ${DV.d} + \\part{r}{${DV_R}}`, 250, 270, { size: 40 });
        const dm = tc(s, `\\begin{aligned} ${DV.n} \\operatorname{div} ${DV.d} &= ${DV_Q} \\\\ ${DV.n} \\bmod ${DV.d} &= ${DV_R} \\end{aligned}`, 250, 360, { size: 32 });
        const dv = tc(s, `${DV.d} \\mid ${DV_YES} \\qquad ${DV.d} \\nmid ${DV.n}`, 250, 455, { size: 36 });
        const dvn = mid(s, '$d \\mid n$: $n \\bmod d = 0$', 250, 515);
        const neg = tc(s, `${NEG.n} = (${NEG_Q}) \\cdot ${NEG.d} + ${NEG_R}`, 700, 270, { size: 38, color: C.orange });
        const negm = tc(s, `${NEG.n} \\bmod ${NEG.d} = ${NEG_R}`, 700, 340, { size: 36 });
        const warn = mid(s, `In C and Java, $${NEG.n} \\,\\%\\, ${NEG.d}$ gives $${NEG_C}$, outside $0 \\le r < ${NEG.d}$. Python gives $${NEG_R}$.`, 700, 455, { width: 380, color: C.ink });
        return { card, ex, dm, dv, dvn, neg, negm, warn };
      },
      steps: [
        {
          say: 'Dividing one integer by another gives a quotient and a remainder. For any integer n and positive d there is exactly one way to write $n = qd + r${n as q times d plus r} with r from zero up to d minus one.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'A hash table with nine buckets stores key 47. Since 47 is five nines plus two, the quotient is five, and the key goes to bucket 47 mod 9, which is two.',
          do: async (s, o) => {
            await o.ex.write();
            await s.ring([o.ex, 'r'], { color: 'yellow' });
            await o.dm.write();
          },
        },
        {
          say: 'When the remainder is zero, d divides n, written with a vertical bar. Nine divides 54, but nine does not divide 47.',
          do: async (s, o) => {
            await o.dv.write();
            await o.dvn.fadeIn();
          },
        },
        {
          say: 'Careful with negative numbers: the remainder must still land between zero and six. So negative 17 is negative three sevens plus four, and negative 17 mod 7 is four, while the percent operator in C and Java returns negative three.',
          do: async (s, o) => {
            await o.neg.write();
            await o.negm.write();
            await o.warn.fadeIn();
          },
        },
      ],
    },

    // 3 ------------------------------------------------------------------------------------------------
    {
      id: 'congruence',
      title: 'Congruence mod n',
      scene(s) {
        const card = s.defCard({
          y: 124,
          width: 860,
          body: '$a \\equiv b \\pmod{n}$, read "$a$ is congruent to $b$ mod $n$", means $n \\mid (a - b)$. Equivalently, $a \\bmod n = b \\bmod n$.',
          visible: false,
        });
        const c1 = tc(s, `${CG.a} \\equiv ${CG.b} \\pmod{${CG.n}}`, 240, 262, { size: 38 });
        const c2 = tc(s, `${CG.a} - ${CG.b} = ${CG.a - CG.b} = ${(CG.a - CG.b) / CG.n} \\cdot ${CG.n}`, 240, 318, { size: 32 });
        const c3 = tc(s, `${CG.a} \\bmod ${CG.n} = ${mod(CG.a, CG.n)} = ${CG.b} \\bmod ${CG.n}`, 240, 366, { size: 32 });
        const r1 = tc(s, `(${RD.x} \\cdot ${RD.y} + ${RD.z}) \\bmod ${RD.n}`, 700, 262, { size: 36 });
        const r2 = tc(s, `\\equiv ${RD_PARTS[0]} \\cdot ${RD_PARTS[1]} + ${RD_PARTS[2]} = ${RD_SMALL} \\equiv ${RD_VAL}`, 700, 318, { size: 36, color: C.blue });
        const r3 = mid(s, 'In $\\mathbb{Z}_7$: reduce each piece first.', 700, 370);
        const p1 = tc(s, '2^{100} = (2^3)^{33} \\cdot 2 \\equiv 1^{33} \\cdot 2 = 2 \\pmod{7}', 480, 460, { size: 38, color: C.green });
        const p2 = mid(s, 'Because $2^3 = 8 \\equiv 1$, the huge power collapses.', 480, 525);
        return { card, c1, c2, c3, r1, r2, r3, p1, p2 };
      },
      steps: [
        {
          say: 'Two integers are congruent mod n when n divides their difference. Equivalently, they leave the same remainder: they sit on the same spoke of the clock.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'For example, $38 \\equiv 14 \\pmod{8}${38 is congruent to 14 mod 8}: the difference is 24, three eights, and both leave remainder six.',
          do: (s, o) => s.stagger([() => o.c1.write(), () => o.c2.write(), () => o.c3.write()], 700),
        },
        {
          say: 'In $\\mathbb{Z}_7${Z seven}, the remainders zero to six, you add or multiply and then reduce, and reducing early gives the same answer. Here 37 and 58 are each two and 19 is five, so the value is two times two plus five, nine, which is two.',
          do: async (s, o) => {
            await o.r1.write();
            await o.r2.write();
            await o.r3.fadeIn();
          },
        },
        {
          say: 'This tames huge numbers. Two cubed is eight, which is one mod seven, so two to the hundredth is thirty-three copies of one times one more two: just two.',
          do: async (s, o) => {
            await o.p1.write({ duration: 1600 });
            await o.p2.fadeIn();
          },
        },
      ],
    },

    // 4 ------------------------------------------------------------------------------------------------
    {
      id: 'blanks-mod',
      kind: 'blanks',
      title: 'Remainders by hand',
      say: 'Your turn. Keep every remainder between zero and n minus one, and watch which operation happens first.',
      prompt: 'Compute each value. A remainder mod $n$ always lies in $\\{0, 1, \\dots, n - 1\\}$, and $\\bmod$ binds as tightly as multiplication.',
      lines: [
        [`${BL.m1.n} \\bmod ${BL.m1.d} =`, { id: 'b1', answer: { type: 'number', value: BL_M1 }, hint: `Find the largest multiple of $${BL.m1.d}$ that is at most $${BL.m1.n}$.` }],
        [`${BL.m2.n} \\bmod ${BL.m2.d} =`, { id: 'b2', answer: { type: 'number', value: BL_M2 }, hint: 'The quotient must be negative enough that the remainder is not negative.' }],
        [`${BL.p.a} + ${BL.p.b} \\bmod ${BL.p.d} =`, { id: 'b3', answer: { type: 'number', value: BL_P }, hint: 'The mod applies to the number just before it, then you add.' }],
        [`${BL.e.b}^{${BL.e.e}} \\bmod ${BL.e.n} =`, { id: 'b4', answer: { type: 'number', value: BL_E }, hint: `Start with $${BL.e.b}^2 \\bmod ${BL.e.n}$.` }],
        [`${BL.c.a} \\equiv`, { id: 'b5', chips: BL.c.chips, answer: BL_C[0] }, `\\pmod{${BL.c.n}}`],
      ],
      solution: [
        `$${BL.m1.n} = ${quot(BL.m1.n, BL.m1.d)} \\cdot ${BL.m1.d} + ${BL_M1}$, so the remainder is $${BL_M1}$.`,
        `$${BL.m2.n} = (${quot(BL.m2.n, BL.m2.d)}) \\cdot ${BL.m2.d} + ${BL_M2}$, so the remainder is $${BL_M2}$, not $${BL.m2.n % BL.m2.d}$.`,
        `$\\bmod$ comes first: $${BL.p.a} + (${BL.p.b} \\bmod ${BL.p.d}) = ${BL.p.a} + ${mod(BL.p.b, BL.p.d)} = ${BL_P}$. The sum is not reduced, because no $\\bmod$ applies to it.`,
        `$${BL.e.b}^2 = 9 \\equiv 1 \\pmod{${BL.e.n}}$, so $${BL.e.b}^{${BL.e.e}} = (${BL.e.b}^2)^{${BL.e.e / 2}} \\equiv 1^{${BL.e.e / 2}} = ${BL_E}$.`,
        `$${BL.c.a} - (${BL_C[0]}) = ${BL.c.a - Number(BL_C[0])} = ${(BL.c.a - Number(BL_C[0])) / BL.c.n} \\cdot ${BL.c.n}$, so $${BL.c.a} \\equiv ${BL_C[0]} \\pmod{${BL.c.n}}$. The other choices leave differences that $${BL.c.n}$ does not divide.`,
      ],
    },

    // 5 ------------------------------------------------------------------------------------------------
    {
      id: 'primes',
      title: 'Prime factorization',
      scene(s) {
        const card = s.defCard({
          y: 128,
          width: 860,
          body: 'A **prime** is an integer $p > 1$ whose only positive divisors are $1$ and $p$. Each $n > 1$ factors into primes in one way, up to order.',
          visible: false,
        });
        const f1 = tl(s, `${PA} = ${texFactor(FA)}`, 60, 270, { size: 36 });
        const f2 = tl(s, `${PB} = ${texFactor(FB)}`, 60, 335, { size: 36 });
        const table = tc(s, P_TABLE, 690, 365, { size: 32 });
        const lab = mid(s, '$\\gcd$ takes the min, lcm the max', 250, 430, { width: 360 });
        const divs = tc(s, `\\#\\{\\text{divisors of } ${PA}\\} = ${FA.map(([, e]) => e + 1).join(' \\cdot ')} = ${P_DIVS}`, 480, 535, { size: 34, color: C.purple });
        return { card, f1, f2, table, lab, divs };
      },
      steps: [
        {
          say: 'A prime has exactly two positive divisors, one and itself. Every integer above one splits into primes in only one way, apart from the order of the factors.',
          do: (s, o) => o.card.reveal(),
        },
        {
          say: 'List the primes in increasing order with exponents: 360 is two cubed times three squared times five, and 84 is two squared times three times seven.',
          do: (s, o) => s.stagger([() => o.f1.write(), () => o.f2.write()], 900),
        },
        {
          say: 'Line up the exponents. The greatest common divisor takes the smaller exponent of each prime, giving 12, and the least common multiple takes the larger, giving 2520.',
          do: async (s, o) => {
            await o.table.write({ duration: 1600 });
            await o.lab.fadeIn();
          },
        },
        {
          say: 'The factorization also lists every divisor. A divisor of 360 picks an exponent of two from zero to three, of three from zero to two, and of five from zero to one, so 360 has four times three times two, 24 divisors.',
          do: (s, o) => o.divs.write(),
        },
      ],
    },

    // 6 ------------------------------------------------------------------------------------------------
    {
      id: 'primality',
      title: 'Is it prime?',
      scene(s) {
        const bf = tc(s, '\\text{brute force: try } d = 2, 3, \\dots, n - 1', 480, 55, { size: 34 });
        const card = s.defCard({
          y: 178,
          width: 860,
          kind: 'theorem',
          title: 'Small factor theorem',
          body: 'If an integer $n > 1$ is not prime, then $n$ has a prime divisor $p$ with $p \\le \\sqrt{n}$.',
          visible: false,
        });
        const why = tc(s, 'n = ab, \\ 1 < a \\le b \\implies a^2 \\le ab = n', 480, 305, { size: 34 });
        const root = tc(s, `\\sqrt{${PR_N}} \\approx ${PR_ROOT.toFixed(1)}`, 160, 400, { size: 34 });
        const table = tc(s, PR_TABLE, 615, 400, { size: 32 });
        const verdict = s.stamp('prime', { x: 480, y: 510, color: 'green' });
        const pnt = tc(s, '\\pi(x) \\approx \\dfrac{x}{\\ln x}', 220, 420, { size: 44, color: C.blue });
        const real = tl(s, `\\pi(10^6) = ${thin(PNT_COUNT)}`, 470, 340, { size: 34 });
        const est = tl(s, `10^6 / \\ln 10^6 \\approx ${thin(PNT_EST)}`, 470, 410, { size: 34 });
        const key = note(s, `Near $2^{${PNT_BITS}}$, about 1 integer in ${PNT_GAP} is prime.`, 470, 495, { width: 430, color: C.ink });
        return { bf, card, why, root, table, verdict, pnt, real, est, key };
      },
      steps: [
        {
          say: 'The brute-force primality test divides n by every d from two up to n minus one. If no remainder is zero, n is prime, but for large n that is far too many divisions.',
          do: (s, o) => o.bf.write(),
        },
        {
          say: 'You can stop much earlier. If n is a times b with a at most b, then a squared is at most n, so a number that is not prime has a factor no bigger than its square root, and a prime factor of that factor works too.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.why.write();
          },
        },
        {
          say: 'Test 211. Its square root is about 14.5, so only the primes two, three, five, seven, eleven and thirteen need checking, and none of them leaves remainder zero: 211 is prime.',
          do: async (s, o) => {
            await o.root.write();
            await o.table.write({ duration: 1500 });
            await o.verdict.slam();
          },
        },
        {
          say: 'How common are primes? The prime number theorem says the number of primes up to x, $\\pi(x)${pi of x}, is roughly x over the natural log of x. Near a 1024-bit number about one integer in 710 is prime, so a random search for a cryptographic prime ends quickly.',
          do: async (s, o) => {
            await s.all(o.why.fadeOut(), o.root.fadeOut(), o.table.fadeOut(), o.verdict.fadeOut());
            await o.pnt.write();
            await s.stagger([() => o.real.write(), () => o.est.write(), () => o.key.fadeIn()], 800);
          },
        },
      ],
    },

    // 7 ------------------------------------------------------------------------------------------------
    {
      id: 'try-trial',
      kind: 'try',
      title: 'How far must you check?',
      say: 'Pause and try this. Work out the square root first.',
      prompt: `You want to prove that $${TT_N}$ is prime by trial division, using the small factor theorem to check as few divisors as possible. Which divisors must you try?`,
      answer: { type: 'choice', value: 'b' },
      choices: [
        { id: 'a', label: `every integer from $2$ to $${TT_N - 1}$`, why: `That proves it, but it is the brute-force test: the small factor theorem lets you stop at $\\sqrt{${TT_N}} \\approx ${TT_ROOT.toFixed(1)}$.` },
        { id: 'b', label: `the primes $${TT_LIST.join(', ')}$`, why: `Right: $${TT_LIST.at(-1)}^2 = ${TT_LIST.at(-1) ** 2} \\le ${TT_N} < 23^2 = 529$, so these are exactly the primes up to $\\sqrt{${TT_N}}$.` },
        { id: 'c', label: `the primes up to $${Math.floor(TT_N / 2)}$`, why: `Half of $n$ is the bound for any divisor, but a composite $n$ has a factor up to $\\sqrt{n}$, which is far smaller.` },
        { id: 'd', label: '$2, 3, 5, 7, 11, 13$', why: `$\\sqrt{${TT_N}} \\approx ${TT_ROOT.toFixed(1)}$, so $17$ and $19$ are still possible: $391 = 17 \\cdot 23$ has no prime factor up to $13$.` },
      ],
      hint: `Find the largest prime $p$ with $p^2 \\le ${TT_N}$.`,
      solution: [
        `If $${TT_N}$ were composite it would have a prime divisor $p \\le \\sqrt{${TT_N}} \\approx ${TT_ROOT.toFixed(1)}$.`,
        `So it is enough to try the primes $${TT_LIST.join(', ')}$. Composite candidates such as $4$ or $9$ are unnecessary: if they divided $${TT_N}$, their prime factors would too.`,
        `None of them divides $${TT_N}$, so $${TT_N}$ is prime.`,
      ],
    },

    // 8 ------------------------------------------------------------------------------------------------
    {
      id: 'euclid',
      title: 'Euclid’s algorithm',
      scene(s) {
        const lin = tc(s, 'd \\mid a \\ \\text{and}\\ d \\mid b \\implies d \\mid sa + tb', 480, 60, { size: 36 });
        const key = tc(s, '\\gcd(a, b) = \\gcd(b,\\ a \\bmod b)', 480, 135, { size: 40, color: C.blue });
        const code = s.code('def gcd(a, b):\n    while b != 0:\n        a, b = b, a % b\n    return a', { lang: 'plain', x: 690, y: 315, size: 30, visible: false });
        const rows = EU.rows.map((r, i) => tl(s, euRow(r), 60, 245 + 62 * i, { size: 36 }));
        const res = tl(s, `\\gcd(391, 299) = ${EU.g}`, 60, 445, { size: 38, color: C.green });
        const fast = mid(s, 'The remainders at least halve every two steps: at most about $2 \\log_2 b$ steps.', 480, 530, { width: 840 });
        return { lin, key, code, rows, res, fast };
      },
      steps: [
        {
          say: 'Euclid’s algorithm rests on one fact: anything that divides a and b also divides every combination s a plus t b. Since a mod b is a minus q times b, the pair a, b and the pair b, a mod b have exactly the same common divisors, so the same greatest common divisor.',
          do: async (s, o) => {
            await o.lin.write();
            await o.key.write();
          },
        },
        {
          say: 'So replace the pair by b and a mod b, again and again, until the second number is zero. The first number is then the greatest common divisor.',
          do: (s, o) => o.code.fadeIn({ shift: [0, 0] }),
        },
        {
          say: 'Run it on 391 and 299. The remainders are 92, 23 and then zero, so the greatest common divisor is 23, the last nonzero remainder.',
          do: async (s, o) => {
            await s.stagger(o.rows.map((m) => () => m.write()), 900);
            await o.res.write();
          },
        },
        {
          say: 'No factoring is needed, and the remainders at least halve every two steps. Even numbers with hundreds of digits take only a few thousand steps at most.',
          do: (s, o) => o.fast.fadeIn(),
        },
      ],
    },

    // 9 ------------------------------------------------------------------------------------------------
    {
      id: 'inverse',
      title: 'Running Euclid backwards',
      scene(s) {
        const card = s.defCard({
          y: 124,
          width: 860,
          body: 'An **inverse** of $a$ mod $n$ is an $s$ with $as \\equiv 1 \\pmod{n}$, written $a^{-1}$. It exists exactly when $\\gcd(a, n) = 1$.',
          visible: false,
        });
        const insp = tc(s, '3 \\cdot 5 = 15 \\equiv 1 \\pmod{7} \\implies 3^{-1} \\equiv 5', 480, 248, { size: 34 });
        const eu = IV_ROWS.rows.filter((r) => r.r !== 0).map((r, i) => tl(s, euRow(r), 50, 315 + 52 * i, { size: 34 }));
        const back = [
          '1 = 4 - 3',
          '\\phantom{1} = 4 - (11 - 2 \\cdot 4) = 3 \\cdot 4 - 11',
          '\\phantom{1} = 3 (26 - 2 \\cdot 11) - 11',
          `\\phantom{1} = ${IV_T} \\cdot 26 - ${-IV_S} \\cdot 11`,
        ].map((t, i) => tl(s, t, 380, 315 + 52 * i, { size: 32, color: i === 3 ? C.blue : C.ink }));
        const res = tc(s, `11^{-1} \\equiv ${IV_S} \\equiv ${IV_INV} \\pmod{26}`, 480, 540, { size: 36, color: C.green });
        return { card, insp, eu, back, res };
      },
      steps: [
        {
          say: 'An inverse of a mod n is a number s with a times s congruent to one. For small n you can spot it: three times five is fifteen, which is one mod seven, so the inverse of three mod seven is five.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.insp.write();
          },
        },
        {
          say: 'For larger n, run Euclid. On 26 and 11 the remainders are four, three and one, so the greatest common divisor is one and 11 has an inverse mod 26.',
          do: (s, o) => s.stagger(o.eu.map((m) => () => m.write()), 800),
        },
        {
          say: 'Now run it backwards. Write one as four minus three, replace three by eleven minus two fours, then replace four by 26 minus two elevens: one is three times 26 minus seven times 11.',
          do: (s, o) => s.stagger(o.back.map((m) => () => m.write()), 1000),
        },
        {
          say: 'Mod 26 the multiple of 26 vanishes, so 11 times negative seven is one, and the inverse is negative seven, which is 19. Check: 11 times 19 is 209, eight 26s plus one.',
          do: (s, o) => o.res.write(),
        },
      ],
    },

    // 10 -----------------------------------------------------------------------------------------------
    {
      id: 'wo-inverse',
      kind: 'workout',
      title: 'Find the inverse',
      say: 'Grab paper. Run Euclid down, then substitute back up.',
      ...inverseItem(INV_FIXED),
      generate(rand) {
        const n = rand.int(20, 70);
        let a = rand.int(3, n - 2);
        while (gcd(a, n) !== 1) a = a + 1 < n - 1 ? a + 1 : 3;
        return inverseItem({ a, n });
      },
    },

    // 11 -----------------------------------------------------------------------------------------------
    {
      id: 'linear',
      title: 'Solving linear congruences',
      scene(s) {
        const eq = tc(s, `${IV.a}x \\equiv ${LN_B} \\pmod{${IV.n}}`, 250, 70, { size: 40 });
        const l1 = tl(s, `x \\equiv ${IV.a}^{-1} \\cdot ${LN_B} \\equiv ${IV_INV} \\cdot ${LN_B}`, 50, 160, { size: 34 });
        const l2 = tl(s, `\\phantom{x} = ${IV_INV * LN_B} \\equiv ${LN_X} \\pmod{${IV.n}}`, 50, 220, { size: 34, color: C.blue });
        const l3 = tl(s, `${IV.a} \\cdot ${LN_X} = ${IV.a * LN_X} = ${(IV.a * LN_X - LN_B) / IV.n} \\cdot ${IV.n} + ${LN_B}`, 50, 285, { size: 30, color: C.green });
        const t1 = tc(s, '2x \\equiv 2 \\pmod{6}', 720, 70, { size: 40, color: C.orange });
        const t2 = tc(s, 'x \\equiv 1 \\ \\text{only?}', 720, 155, { size: 34 });
        const t3 = tc(s, `x \\in \\{${LT.join(', ')}\\}`, 720, 220, { size: 36 });
        const t4 = mid(s, '$\\gcd(2, 6) = 2$: no inverse, no cancelling', 720, 285, { width: 380, color: C.red });
        const card = s.defCard({
          y: 455,
          width: 860,
          kind: 'theorem',
          body: 'If $\\gcd(a, n) = 1$, then $ax \\equiv b \\pmod{n}$ has exactly one solution mod $n$, namely $x \\equiv a^{-1} b$. Never divide: multiply by an inverse.',
          visible: false,
        });
        return { eq, l1, l2, l3, t1, t2, t3, t4, card };
      },
      steps: [
        {
          say: 'A toy cipher turns letter number x into 11 x mod 26. To decrypt the letter numbered five, solve the linear congruence $11x \\equiv 5 \\pmod{26}${11 x is congruent to 5 mod 26}.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'Multiply both sides by the inverse of 11, which is 19. Then x is congruent to 95, which is 17 mod 26, and indeed 11 times 17 is 187, which is five mod 26.',
          do: (s, o) => s.stagger([() => o.l1.write(), () => o.l2.write(), () => o.l3.write()], 900),
        },
        {
          say: 'The trap: you cannot simply divide. In $2x \\equiv 2 \\pmod{6}${2 x congruent to 2 mod 6}, cancelling the two suggests x is one, but four works too, because two has no inverse mod six.',
          do: async (s, o) => {
            await o.t1.write();
            await o.t2.write();
            await o.t3.write();
            await s.strike(o.t2, { color: 'red', dim: false });
            await o.t4.fadeIn();
          },
        },
        {
          say: 'So the rules are: add, subtract or multiply both sides by the same number, swap any number for a congruent one, and divide only through an inverse. When a and n are relatively prime there is exactly one solution mod n.',
          do: (s, o) => o.card.reveal(),
        },
      ],
    },

    // 12 -----------------------------------------------------------------------------------------------
    {
      id: 'crt',
      title: 'The Chinese remainder theorem',
      scene(s) {
        const sys = tc(s, `x \\equiv ${CR.r1} \\pmod{${CR.n1}}, \\quad x \\equiv ${CR.r2} \\pmod{${CR.n2}}`, 480, 55, { size: 38 });
        const sub = [
          `x = ${CR.r1} + ${CR.n1}k`,
          `${CR.r1} + ${CR.n1}k \\equiv ${CR.r2} \\pmod{${CR.n2}} \\implies ${CR.n1}k \\equiv ${CR_RHS}`,
          `k \\equiv ${CR_INV} \\cdot ${CR_RHS} = ${CR_INV * CR_RHS} \\equiv ${CR_K} \\pmod{${CR.n2}}`,
          `x = ${CR.r1} + ${CR.n1} \\cdot ${CR_K} = ${CR_SOL[0]}, \\quad x \\equiv ${CR_SOL[0]} \\pmod{${CR_N}}`,
        ].map((t, i) => tl(s, t, 60, 130 + 55 * i, { size: 34, color: i === 3 ? C.green : C.ink }));
        const card = s.defCard({
          y: 300,
          width: 860,
          kind: 'theorem',
          title: 'Chinese remainder theorem',
          body: 'If $n_1, \\dots, n_k$ are pairwise relatively prime, the system $x \\equiv a_i \\pmod{n_i}$ has exactly one solution modulo $n_1 n_2 \\cdots n_k$.',
          visible: false,
        });
        const bad = mid(s, 'Not coprime: $x \\equiv 1 \\pmod 4$, $x \\equiv 2 \\pmod 6$ has no solution.', 480, 490, { width: 840, color: C.red });
        const rep = [
          `${CR_X} \\leftrightarrow (${CR_X} \\bmod ${CR.n1},\\ ${CR_X} \\bmod ${CR.n2}) = ${tp(CR_X)}`,
          `${CR_Y} \\leftrightarrow ${tp(CR_Y)}`,
        ].map((t, i) => tc(s, t, 480, 150 + 65 * i, { size: 36 }));
        const ops = [
          `${CR_X} + ${CR_Y} \\leftrightarrow (6 \\bmod ${CR.n1},\\ 3 \\bmod ${CR.n2}) = ${tp(CR_SUM)} \\leftrightarrow ${CR_SUM}`,
          `${CR_X} \\cdot ${CR_Y} \\leftrightarrow (9 \\bmod ${CR.n1},\\ 2 \\bmod ${CR.n2}) = ${tp(CR_PROD)} \\leftrightarrow ${CR_PROD}`,
        ].map((t, i) => tc(s, t, 480, 310 + 65 * i, { size: 36, color: i === 0 ? C.blue : C.purple }));
        const chk = mid(s, `Check: $${CR_X * CR_Y} \\bmod ${CR_N} = ${CR_PROD}$.`, 480, 470);
        return { sys, sub, card, bad, rep, ops, chk };
      },
      steps: [
        {
          say: 'One job fires at times congruent to three mod four, another at times congruent to one mod five. When do both fire? Write x as three plus four k, put that into the second congruence and solve: k is two, so x is 11, repeating every 20.',
          do: async (s, o) => {
            await o.sys.write();
            await s.stagger(o.sub.map((m) => () => m.write()), 1000);
          },
        },
        {
          say: 'This always works when the moduli are pairwise relatively prime: the Chinese remainder theorem gives exactly one solution modulo their product. Without that condition it can fail; x congruent to one mod four and two mod six is impossible, since the first makes x odd and the second makes it even.',
          do: async (s, o) => {
            await s.all(...o.sub.slice(0, 3).map((m) => m.fadeOut()));
            await o.sub[3].shift(0, -165);
            await o.card.reveal();
            await o.bad.fadeIn();
          },
        },
        {
          say: 'So every number from zero to 19 is pinned down by its pair of remainders mod four and mod five. 11 becomes the pair three, one, and seven becomes three, two.',
          do: async (s, o) => {
            await s.all(o.sys.fadeOut(), ...o.sub.map((m) => m.fadeOut()), o.card.fadeOut(), o.bad.fadeOut());
            await s.stagger(o.rep.map((m) => () => m.write()), 900);
          },
        },
        {
          say: 'Arithmetic works one coordinate at a time: add or multiply the pairs and reduce each part. 11 plus 7 gives two, three, which is 18, and 11 times 7 gives one, two, which is 17, the remainder of 77 mod 20.',
          do: async (s, o) => {
            await s.stagger(o.ops.map((m) => () => m.write()), 1100);
            await o.chk.fadeIn();
          },
        },
      ],
    },

    // 13 -----------------------------------------------------------------------------------------------
    {
      id: 'explain-euclid',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before the recap, put the main ideas into your own words.',
      prompt: 'Explain why Euclid’s algorithm finds $\\gcd(a, b)$, how running it backwards gives an inverse mod $n$, when $ax \\equiv b \\pmod{n}$ can be solved by multiplying by an inverse, and when the Chinese remainder theorem applies.',
      points: [
        'If $d \\mid a$ and $d \\mid b$, then $d$ divides every $sa + tb$; since $a \\bmod b = a - qb$, the pairs $(a, b)$ and $(b, a \\bmod b)$ have the same common divisors, so the same gcd.',
        'The remainders shrink to $0$, and the last nonzero remainder is the gcd.',
        'Substituting the remainders back writes $\\gcd(a, n) = sa + tn$; when that gcd is $1$, $sa \\equiv 1 \\pmod{n}$, so $s \\bmod n$ is $a^{-1}$.',
        'If $\\gcd(a, n) = 1$, multiplying $ax \\equiv b$ by $a^{-1}$ gives the one solution $x \\equiv a^{-1}b$; without an inverse you cannot cancel $a$.',
        'The Chinese remainder theorem needs pairwise relatively prime moduli, and then gives exactly one solution modulo their product.',
      ],
    },

    // 14 -----------------------------------------------------------------------------------------------
    {
      id: 'recap',
      title: 'Recap',
      scene(s) {
        const items = [
          recapItem(s, '• $n = qd + r$ with $0 \\le r < d$; $a \\equiv b \\pmod{n}$ means $n \\mid a - b$, so reduce early.', 85),
          recapItem(s, '• Primes factor every integer uniquely; test divisors only up to $\\sqrt{n}$.', 175),
          recapItem(s, '• Euclid: $\\gcd(a, b) = \\gcd(b, a \\bmod b)$; run backwards for $a^{-1} \\bmod n$.', 265),
          recapItem(s, '• Solve $ax \\equiv b$ with $a^{-1}$; coprime moduli combine by the CRT.', 355),
          recapItem(s, 'Next: fast exponentiation and RSA, built from exactly these pieces.', 470, C.blue),
        ];
        return { items };
      },
      steps: [
        {
          say: 'Every integer division gives a quotient and a remainder from zero to d minus one, and congruent numbers share a remainder, so you may reduce at every step.',
          do: (s, o) => o.items[0].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Every integer above one factors into primes in one way, and a primality test only needs divisors up to the square root.',
          do: (s, o) => o.items[1].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Euclid’s algorithm finds the greatest common divisor fast, and run backwards it gives inverses mod n.',
          do: (s, o) => o.items[2].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Inverses solve linear congruences, and the Chinese remainder theorem combines congruences with relatively prime moduli.',
          do: (s, o) => o.items[3].fadeIn({ shift: [-16, 0] }),
        },
        {
          say: 'Next time: fast exponentiation and RSA, which are built from exactly these pieces.',
          do: (s, o) => o.items[4].fadeIn({ shift: [-16, 0] }),
        },
      ],
    },
  ],
};
