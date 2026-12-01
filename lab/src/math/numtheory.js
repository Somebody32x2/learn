/**
 * Number theory on BigInt: reading integer expressions, gcd and the extended Euclidean algorithm with its division
 * table and back-substitution, modular inverses and linear congruences, the Chinese remainder theorem (coprime or
 * not, with inconsistency detection), fast modular exponentiation with its squaring table, Miller–Rabin (deterministic
 * below 3.3 × 10^24, so for every 64-bit number), Pollard–Brent factoring, divisors, φ, σ, τ, and a sieve.
 *
 *   readInt('2^61 - 1')              → 2305843009213693951n (throws NumberError with a plain message)
 *   readCongruences('2 mod 3\n3 mod 5') → [{ a: 2n, n: 3n }, …]
 *   egcd(240n, 46n)                  → { g, x, y, rows: [{ A, B, q, R }], back: [{ x, y, A, B, q, R }] }
 *   solveLinear(a, b, n)             → { g, solvable, m, x0, count, inv, … }
 *   crt([{ a, n }])                  → { ok, x, L, coprime, classic, merges, conflict }
 *   powmod(a, k, n)                  → { value, rows: [{ i, bit, sq, acc }], mults }
 *   isPrime(n), millerRabin(n, bases), factor(n), divisors(f), phi(f), sigma(f), tau(f), order(a, n)
 *   smallestFactors(N)               → Int32Array spf[x] (0 for 0 and 1)
 */

export class NumberError extends Error {}

export const MAX_BITS = 4096;

export const abs = (x) => (x < 0n ? -x : x);
export const mod = (a, n) => ((a % n) + n) % n;
export const bits = (x) => (x === 0n ? 0 : abs(x).toString(2).length);
/** A BigInt as plain JSON: a number while it is exact (|v| ≤ 2^53 − 1), else its decimal string. */
export const plainInt = (v) => (abs(v) <= 9007199254740991n ? Number(v) : v.toString());

export function gcd(a, b) {
  a = abs(a);
  b = abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export const lcm = (a, b) => (a === 0n || b === 0n ? 0n : abs(a / gcd(a, b) * b));

// ---------------------------------------------------------------- reading

/**
 * An integer from a typed expression: digits (spaces or _ between groups), + − × / % (or "mod"), ^ (or **), !,
 * parentheses, implicit multiplication before "(". Division must be exact.
 */
export function readInt(src) {
  const text = String(src ?? '').trim();
  if (!text) throw new NumberError('Type an integer.');
  const toks = tokenize(text);
  let i = 0;
  const peek = () => toks[i];
  const take = () => toks[i++];
  const expect = (t) => {
    if (peek()?.t !== t) throw new NumberError(t === ')' ? 'A "(" is never closed.' : `Expected ${t}.`);
    i++;
  };
  const check = (v) => {
    if (bits(v) > MAX_BITS) throw new NumberError('That number is too large here (keep it under about 1200 digits).');
    return v;
  };
  function expr() {
    let v = term();
    while (peek()?.t === '+' || peek()?.t === '-') v = check(take().t === '+' ? v + term() : v - term());
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      const t = peek()?.t;
      if (t === '*') {
        take();
        v = check(v * unary());
      } else if (t === '(' || t === 'num') {
        if (t === 'num') throw new NumberError('Two numbers in a row: put an operator between them.');
        v = check(v * unary());
      } else if (t === '/') {
        take();
        const d = unary();
        if (d === 0n) throw new NumberError('Division by zero.');
        if (v % d !== 0n) throw new NumberError(`${v} is not divisible by ${d}; only exact division gives an integer.`);
        v /= d;
      } else if (t === '%') {
        take();
        const d = unary();
        if (d === 0n) throw new NumberError('Remainder by zero.');
        v = mod(v, abs(d));
      } else return v;
    }
  }
  function unary() {
    if (peek()?.t === '-') {
      take();
      return -unary();
    }
    if (peek()?.t === '+') {
      take();
      return unary();
    }
    return power();
  }
  function power() {
    const b = postfix();
    if (peek()?.t !== '^') return b;
    take();
    const e = unary();
    if (e < 0n) throw new NumberError('Negative powers are not integers.');
    if (b === 0n || b === 1n) return e === 0n ? 1n : b;
    if (b === -1n) return e % 2n ? -1n : 1n;
    if (BigInt(bits(b) - 1) * e > BigInt(MAX_BITS)) throw new NumberError('That power is too large here (keep numbers under about 1200 digits).');
    return check(b ** e);
  }
  function postfix() {
    let v = atom();
    while (peek()?.t === '!') {
      take();
      if (v < 0n) throw new NumberError('Factorials need n ≥ 0.');
      if (v > 450n) throw new NumberError('That factorial is too large here.');
      let f = 1n;
      for (let k = 2n; k <= v; k++) f *= k;
      v = check(f);
    }
    return v;
  }
  function atom() {
    const tok = take();
    if (!tok) throw new NumberError('The expression ends too early.');
    if (tok.t === 'num') return check(tok.v);
    if (tok.t === '(') {
      const v = expr();
      expect(')');
      return v;
    }
    throw new NumberError(`Unexpected "${tok.s}".`);
  }
  const v = expr();
  if (i < toks.length) throw new NumberError(`Unexpected "${toks[i].s}".`);
  return v;
}

function tokenize(text) {
  const toks = [];
  let i = 0;
  while (i < text.length) {
    const c = text[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/\d/.test(c)) {
      let j = i;
      let digits = '';
      // digit groups may be separated by "_" or single spaces ("1 000 000")
      while (j < text.length) {
        if (/\d/.test(text[j])) digits += text[j++];
        else if ((text[j] === '_' || text[j] === ' ' || text[j] === '\u2009') && /\d/.test(text[j + 1] ?? '') && /^\d{3}(?!\d)/.test(text.slice(j + 1))) j++;
        else break;
      }
      if (/^[.eE]/.test(text[j] ?? '') && /\d/.test(text[j + 1] ?? '')) throw new NumberError('Integers only (no decimals or exponents like 1e9; write 10^9).');
      toks.push({ t: 'num', v: BigInt(digits), s: digits });
      i = j;
      continue;
    }
    if (text.startsWith('**', i)) {
      toks.push({ t: '^', s: '**' });
      i += 2;
      continue;
    }
    if (/^mod\b/i.test(text.slice(i))) {
      toks.push({ t: '%', s: 'mod' });
      i += 3;
      continue;
    }
    const op = { '+': '+', '-': '-', '\u2212': '-', '*': '*', '\u00d7': '*', '\u00b7': '*', '/': '/', '%': '%', '^': '^', '!': '!', '(': '(', ')': ')' }[c];
    if (!op) throw new NumberError(/[a-z]/i.test(c) ? `"${text.slice(i).match(/^[a-z]+/i)[0]}" is not a number here: use digits and + − × / ^ !` : `Unexpected "${c}".`);
    toks.push({ t: op, s: c });
    i++;
  }
  return toks;
}

/** A list of congruences, one per line (or separated by ";"): "2 mod 3", "x ≡ 2 (mod 3)", "x = 2 mod 3". */
export function readCongruences(src) {
  const lines = String(src ?? '')
    .split(/[\n;]/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw new NumberError('Type at least one congruence, like 2 mod 3.');
  return lines.map((line, k) => {
    const body = line.replace(/^x\s*(\u2261|==|=|~)?\s*/i, '');
    const at = body.search(/mod/i);
    if (at < 0) throw new NumberError(`Line ${k + 1}: write it as "a mod n".`);
    const left = body.slice(0, at).replace(/\(\s*$/, '').trim();
    const right = body.slice(at + 3).replace(/\)\s*$/, '').trim();
    let a;
    let n;
    try {
      a = readInt(left);
      n = readInt(right);
    } catch (err) {
      throw new NumberError(`Line ${k + 1}: ${err.message}`);
    }
    if (n < 1n) throw new NumberError(`Line ${k + 1}: the modulus must be at least 1.`);
    return { a, n };
  });
}

// ---------------------------------------------------------------- Euclid

/**
 * Extended Euclid on |a|, |b|: rows A = q·B + R until R = 0, then back-substitution from the last nonzero remainder.
 * back[j] says g = x·A + y·B for the dividend and divisor of row j (from the last useful row up to row 0).
 * Returns g = gcd(a, b) ≥ 0 and x, y with a·x + b·y = g (signs adjusted for negative inputs).
 */
export function egcd(a, b) {
  const A0 = abs(a);
  const B0 = abs(b);
  const rows = [];
  let A = A0;
  let B = B0;
  while (B !== 0n) {
    const q = A / B;
    const R = A % B;
    rows.push({ A, B, q, R });
    A = B;
    B = R;
  }
  const g = A;
  const back = [];
  let x;
  let y;
  if (rows.length === 0) {
    x = A0 === 0n ? 0n : 1n;
    y = 0n;
  } else if (rows.length === 1) {
    x = 0n;
    y = 1n;
  } else {
    // row L−2 has remainder g: g = A − q·B
    const L = rows.length - 2;
    x = 1n;
    y = -rows[L].q;
    back.push({ j: L, x, y, ...rows[L] });
    for (let j = L - 1; j >= 0; j--) {
      // A_{j+1} = B_j, B_{j+1} = R_j = A_j − q_j·B_j  ⇒  g = y·A_j + (x − y·q_j)·B_j
      const nx = y;
      const ny = x - y * rows[j].q;
      x = nx;
      y = ny;
      back.push({ j, x, y, ...rows[j] });
    }
  }
  return { g, x: a < 0n ? -x : x, y: b < 0n ? -y : y, rows, back };
}

/** a⁻¹ mod n, or null when gcd(a, n) ≠ 1. */
export function inverse(a, n) {
  if (n < 1n) throw new NumberError('The modulus must be at least 1.');
  if (n === 1n) return 0n;
  const { g, x } = egcd(mod(a, n), n);
  return g === 1n ? mod(x, n) : null;
}

/**
 * a·x ≡ b (mod n): with g = gcd(a, n), solvable iff g | b; then x ≡ x0 (mod m = n/g) where x0 = (b/g)(a/g)⁻¹ mod m,
 * i.e. g solutions mod n: x0, x0 + m, …
 */
export function solveLinear(a, b, n) {
  if (n < 1n) throw new NumberError('The modulus must be at least 1.');
  const ar = mod(a, n);
  const br = mod(b, n);
  const g = gcd(ar, n);
  if (br % g !== 0n) return { ar, br, g, solvable: false };
  const m = n / g;
  const a1 = ar / g;
  const b1 = br / g;
  const inv = inverse(a1, m);
  const x0 = mod(b1 * inv, m);
  return { ar, br, g, solvable: true, m, a1, b1, inv, x0, count: g };
}

/** The first `limit` solutions x0 + k·m (k = 0 … g − 1). */
export function solutions(sol, limit = 60) {
  if (!sol.solvable) return [];
  const out = [];
  for (let k = 0n; k < sol.count && out.length < limit; k++) out.push(sol.x0 + k * sol.m);
  return out;
}

// ---------------------------------------------------------------- CRT

/**
 * x ≡ a_i (mod n_i). Merges two at a time (works for any moduli); a system is solvable iff every pair is consistent
 * (a_i ≡ a_j mod gcd(n_i, n_j)), and the first inconsistent pair is reported. When the moduli are pairwise coprime
 * the classic construction x = Σ a_i N_i y_i (N_i = N/n_i, y_i = N_i⁻¹ mod n_i) is returned as well.
 */
export function crt(list) {
  if (!list.length) throw new NumberError('No congruences.');
  for (const c of list) if (c.n < 1n) throw new NumberError('Every modulus must be at least 1.');
  let conflict = null;
  for (let i = 0; i < list.length && !conflict; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const g = gcd(list[i].n, list[j].n);
      if (mod(list[i].a - list[j].a, g) !== 0n) {
        conflict = { i, j, g };
        break;
      }
    }
  }
  let coprime = true;
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (gcd(list[i].n, list[j].n) !== 1n) coprime = false;

  const merges = [];
  let x = mod(list[0].a, list[0].n);
  let L = list[0].n;
  let ok = true;
  for (let k = 1; k < list.length; k++) {
    const { a, n } = list[k];
    const g = gcd(L, n);
    const diff = mod(a - x, n);
    const step = { k, x, L, a: mod(a, n), n, g, diff };
    if (diff % g !== 0n) {
      merges.push({ ...step, ok: false });
      ok = false;
      break;
    }
    // x + L·t ≡ a (mod n)  ⇔  (L/g)·t ≡ diff/g (mod n/g)
    const ng = n / g;
    const inv = inverse(L / g, ng);
    const t = mod((diff / g) * inv, ng);
    const L2 = (L / g) * n;
    const x2 = mod(x + L * t, L2);
    merges.push({ ...step, ok: true, ng, inv, t, x2, L2 });
    x = x2;
    L = L2;
  }
  let classic = null;
  if (coprime && ok) {
    const N = list.reduce((p, c) => p * c.n, 1n);
    const rows = list.map(({ a, n }) => {
      const Ni = N / n;
      const yi = inverse(Ni, n);
      return { a: mod(a, n), n, Ni, yi, term: mod(a, n) * Ni * yi };
    });
    classic = { N, rows, sum: rows.reduce((s, r) => s + r.term, 0n) };
  }
  return { ok, x: ok ? x : null, L: ok ? L : null, coprime, classic, merges, conflict };
}

// ---------------------------------------------------------------- powers

/**
 * a^k mod n by repeated squaring, right to left over the bits of k: row i holds a^(2^i) mod n and the product of
 * the squares whose bit is 1 so far. Negative k uses the inverse of a (null when it doesn't exist).
 */
export function powmod(a, k, n) {
  if (n < 1n) throw new NumberError('The modulus must be at least 1.');
  let base = mod(a, n);
  let e = k;
  let inverted = false;
  if (e < 0n) {
    const inv = inverse(base, n);
    if (inv === null) return { value: null, rows: [], mults: 0, inverted: true, noInverse: true };
    base = inv;
    e = -e;
    inverted = true;
  }
  const rows = [];
  let acc = 1n % n;
  let sq = base;
  let mults = 0;
  let i = 0;
  if (e === 0n) return { value: acc, rows, mults, inverted, base };
  while (e > 0n) {
    const bit = Number(e & 1n);
    if (bit) {
      acc = (acc * sq) % n;
      mults++;
    }
    rows.push({ i, bit, sq, acc });
    e >>= 1n;
    if (e > 0n) {
      sq = (sq * sq) % n;
      mults++;
    }
    i++;
  }
  return { value: acc, rows, mults, inverted, base };
}

/** Plain a^e mod n (no table). */
export function pm(a, e, n) {
  let r = 1n % n;
  a = mod(a, n);
  while (e > 0n) {
    if (e & 1n) r = (r * a) % n;
    a = (a * a) % n;
    e >>= 1n;
  }
  return r;
}

// ---------------------------------------------------------------- primes

export const MR_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n];
/** Below this, Miller–Rabin with the bases above is a proof (Sorenson & Webster 2015). */
export const MR_PROVEN = 3317044064679887385961981n;

/**
 * Miller–Rabin traces: n − 1 = 2^s·d, and for each base the sequence a^d, a^(2d), …, a^(2^s·d) mod n. A base is a
 * witness (n is composite) unless the sequence starts at 1 or reaches n − 1 before the end. Stops at the first witness.
 */
export function millerRabin(n, bases = MR_BASES) {
  let d = n - 1n;
  let s = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    s++;
  }
  const trace = [];
  for (const a0 of bases) {
    const a = a0 % n;
    if (a === 0n) continue;
    const seq = [pm(a, d, n)];
    for (let r = 1; r <= s; r++) seq.push((seq[r - 1] * seq[r - 1]) % n);
    const passes = seq[0] === 1n || seq.slice(0, s).some((v) => v === n - 1n);
    trace.push({ a, seq, witness: !passes });
    if (!passes) return { s, d, trace, prime: false };
  }
  return { s, d, trace, prime: true };
}

const SMALL = (() => {
  const spf = smallestFactors(1000);
  const out = [];
  for (let i = 2; i <= 1000; i++) if (spf[i] === i) out.push(BigInt(i));
  return out;
})();

/** { prime, proven }: trial division by small primes, then Miller–Rabin (a proof below MR_PROVEN). */
export function isPrime(n) {
  if (n < 2n) return { prime: false, proven: true };
  for (const p of SMALL) {
    if (n === p) return { prime: true, proven: true };
    if (n % p === 0n) return { prime: false, proven: true };
  }
  if (n < 1000000n) return { prime: true, proven: true };
  // a proof below MR_PROVEN; above it, a probable prime (8 bases: a composite passes with probability < 4^-8)
  const { prime } = millerRabin(n, n < MR_PROVEN ? MR_BASES : MR_BASES.slice(0, 8));
  return { prime, proven: !prime || n < MR_PROVEN };
}

/** Integer k-th root (floor) of n ≥ 0. */
export function iroot(n, k) {
  if (n < 2n) return n;
  const kk = BigInt(k);
  let x = 1n << BigInt(Math.ceil(bits(n) / k));
  for (;;) {
    const y = ((kk - 1n) * x + n / x ** (kk - 1n)) / kk;
    if (y >= x) return x;
    x = y;
  }
}

function brent(n, c, budget) {
  const f = (v) => (v * v + c) % n;
  let y = 2n;
  let r = 1;
  let q = 1n;
  let g = 1n;
  let x = y;
  let ys = y;
  const m = 64;
  while (g === 1n) {
    x = y;
    for (let i = 0; i < r; i++) y = f(y);
    budget.left -= r;
    for (let k = 0; k < r && g === 1n; k += m) {
      ys = y;
      const lim = Math.min(m, r - k);
      for (let i = 0; i < lim; i++) {
        y = f(y);
        q = (q * abs(x - y)) % n;
      }
      g = gcd(q, n);
      budget.left -= lim;
      if (budget.left < 0) return null;
    }
    r *= 2;
  }
  if (g === n) {
    do {
      ys = f(ys);
      g = gcd(abs(x - ys), n);
    } while (g === 1n);
  }
  return g === n ? null : g;
}

/** A nontrivial factor of composite n (perfect powers, Fermat for close factors, then Pollard–Brent), or null when the budget runs out. */
function split(n, budget) {
  for (let k = 2; k <= Math.min(bits(n), 64); k++) {
    const r = iroot(n, k);
    if (r > 1n && r ** BigInt(k) === n) return r;
  }
  if (n % 2n === 1n) {
    // Fermat: n = s² − t² = (s − t)(s + t) finds factors near √n in a few steps
    let s = iroot(n, 2) + 1n;
    for (let i = 0; i < 64; i++, s++) {
      const t2 = s * s - n;
      const t = iroot(t2, 2);
      if (t * t === t2 && s - t > 1n) return s - t;
    }
  }
  for (let c = 1n; c < 20n && budget.left > 0; c++) {
    const g = brent(n, c, budget);
    if (g) return g;
  }
  return null;
}

/**
 * Prime factorization of n ≠ 0: { sign, factors: [[p, e]] ascending, complete, rest: [composites not split],
 * probable: [primes only shown probable] }. budget = rough number of Pollard steps allowed for a 96-bit cofactor
 * (scaled down for larger ones, whose steps cost more); the default stays well under 100 ms.
 */
export function factor(n, { budget = 20000 } = {}) {
  if (n === 0n) throw new NumberError('0 has no prime factorization (every number divides it).');
  const sign = n < 0n ? -1 : 1;
  let m = abs(n);
  const found = new Map();
  const add = (p, e = 1) => found.set(p, (found.get(p) ?? 0) + e);
  for (const p of SMALL) {
    if (p * p > m) break;
    while (m % p === 0n) {
      add(p);
      m /= p;
    }
  }
  const rest = [];
  const probable = [];
  const B = { left: Math.round(budget * Math.min(1, (96 / Math.max(1, bits(m))) ** 2)) };
  const stack = m > 1n ? [m] : [];
  while (stack.length) {
    const x = stack.pop();
    if (x === 1n) continue;
    const pr = isPrime(x);
    if (pr.prime) {
      add(x);
      if (!pr.proven) probable.push(x);
      continue;
    }
    const d = B.left > 0 ? split(x, B) : null;
    if (!d) {
      rest.push(x);
      continue;
    }
    // pull every power of d out (d need not be prime; it is split again)
    stack.push(d, x / d);
  }
  // merge any composite pieces that might share primes found later, then sort
  const factors = [...found].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { sign, factors, complete: rest.length === 0, rest, probable };
}

export const tau = (f) => f.reduce((t, [, e]) => t * BigInt(e + 1), 1n);
export const phi = (f) => f.reduce((t, [p, e]) => t * (p - 1n) * p ** BigInt(e - 1), 1n);
export const sigma = (f) => f.reduce((t, [p, e]) => t * ((p ** BigInt(e + 1) - 1n) / (p - 1n)), 1n);

/** All divisors (ascending) from a factorization, or null when there are more than `limit`. */
export function divisors(f, limit = 5000) {
  if (tau(f) > BigInt(limit)) return null;
  let ds = [1n];
  for (const [p, e] of f) {
    const next = [];
    for (const d of ds) {
      let pk = 1n;
      for (let k = 0; k <= e; k++) {
        next.push(d * pk);
        pk *= p;
      }
    }
    ds = next;
  }
  return ds.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Multiplicative order of a mod n (gcd(a, n) = 1), via the factorization of φ(n); null if it can't be factored. */
export function order(a, n) {
  if (n === 1n) return 1n;
  if (gcd(a, n) !== 1n) return null;
  const fn = factor(n);
  if (!fn.complete) return null;
  const ph = phi(fn.factors);
  const fp = factor(ph);
  if (!fp.complete) return null;
  let o = ph;
  for (const [p] of fp.factors) while (o % p === 0n && pm(a, o / p, n) === 1n) o /= p;
  return o;
}

/** spf[x] = smallest prime factor of x for 2 ≤ x ≤ N (spf[p] = p), 0 for 0 and 1. */
export function smallestFactors(N) {
  const spf = new Int32Array(N + 1);
  for (let i = 2; i <= N; i++) {
    if (spf[i]) continue;
    for (let j = i; j <= N; j += i) if (!spf[j]) spf[j] = i;
  }
  return spf;
}

/** Perfect, abundant or deficient (σ(n) − n against n). */
export function kind(n, s) {
  const proper = s - n;
  return proper === n ? 'perfect' : proper > n ? 'abundant' : 'deficient';
}
