/**
 * Divide-and-conquer recurrences T(n) = a T(n/b) + f(n) and the master theorem, numerically.
 *
 *   growth(f) → { kind: 'poly' | 'super', k, p, clean, tmax }   f(n) ≈ C n^k (ln n)^p, estimated at huge n
 *   classify(a, b, f) → { c, g, case: 1 | 2 | 3 | null, sub, extended, why, theta, regularity }
 *   regularity(a, b, f, tmax) → { holds, c }                     sup a f(n/b) / f(n) over large n
 *   levels(a, b, f, k) → [{ i, nodes, size, each, cost }]         the recursion tree of n = b^k, level by level
 *   series(a, b, f, K) → [T(b^0), …, T(b^K)]                     T(1) = 1, T(b^j) = a T(b^(j−1)) + f(b^j)
 *   bound(theta, f) → (n) => number                              the Θ function a class stands for
 *   powTex({ k, p, loglog }, kTex?) → TeX of n^k log^p n;  expTex(c, a, b) → TeX of log_b a
 *   powText({ k, p, loglog }, a?, b?) → the same as plain text: "n log^2 n", "n^(log_2 3)", "n log log n"
 *
 * How growth works: with n = e^t, g(t) = ln f(e^t) ≈ ln C + k t + p ln t. g is sampled for t from tmax/4 to tmax (tmax
 * as large as f stays finite, up to n = e^400) and k, p come from a least-squares fit; the fit is "clean" when p is a
 * simple fraction, the residuals are tiny and the local slopes g′(t) ≈ k + p/t agree, which fails for factors such as
 * log log n or (2 + sin n) that are not powers of a logarithm.
 */
import { rational } from './sym.js';

const LADDER = [400, 300, 200, 150, 100, 60, 40, 20, 10, 5];
const H = 1e-4;

const lnF = (f, t) => {
  const v = f(Math.exp(t));
  return Number.isFinite(v) && v > 0 ? Math.log(v) : NaN;
};

/** g′(t) by a central difference, or NaN where f isn't finite and positive. */
const slope = (f, t) => (lnF(f, t * (1 + H)) - lnF(f, t * (1 - H))) / (2 * t * H);

/** x snapped to a fraction with denominator ≤ maxDen when within tol, else null. */
export function snap(x, maxDen, tol) {
  let best = null;
  for (let q = 1; q <= maxDen; q++) {
    const p = Math.round(x * q);
    const err = Math.abs(x - p / q);
    if (err <= tol && (!best || err < best.err - 1e-12)) best = { value: p / q, err };
  }
  return best ? best.value : null;
}

/**
 * The growth class of f (a function of n): kind 'poly' with f ≈ C n^k (ln n)^p (clean false when the fit is poor),
 * or kind 'super' (faster than every power of n, like 2^n). tmax: ln of the largest n used.
 */
export function growth(f) {
  let tmax = null;
  for (const t of LADDER) {
    if ([t / 4, (3 * t) / 8, t / 2, (3 * t) / 4, t].every((s) => Number.isFinite(lnF(f, s)))) {
      tmax = t;
      break;
    }
  }
  if (tmax === null) throw new Error('$f(n)$ has to be defined and positive for large $n$.');
  // faster than any power: the secant slope of g keeps climbing
  const sec = (u, v) => (lnF(f, v) - lnF(f, u)) / (v - u);
  const s1 = sec(tmax / 4, tmax / 2);
  const s2 = sec(tmax / 2, tmax);
  if (s2 > 1.5 * s1 + 1) return { kind: 'super', k: Infinity, p: 0, clean: true, tmax };

  // least squares on g(t) ≈ c0 + k t + p ln t
  const m = 25;
  const rows = [];
  for (let j = 0; j < m; j++) {
    const t = tmax / 4 + ((tmax * 3) / 4) * (j / (m - 1));
    const y = lnF(f, t);
    if (Number.isFinite(y)) rows.push([1, t, Math.log(t), y]);
  }
  const A = [0, 1, 2].map((r) => [0, 1, 2].map((c) => rows.reduce((s, x) => s + x[r] * x[c], 0)));
  const B = [0, 1, 2].map((r) => rows.reduce((s, x) => s + x[r] * x[3], 0));
  const [c0, k, p] = solve3(A, B);
  const resid = Math.max(...rows.map(([, t, lt, y]) => Math.abs(y - c0 - k * t - p * lt)));

  // local slopes at three points must fit k + p/t too
  const [t1, t3, t2] = [tmax / 4, tmax / 2, tmax];
  const [d1, d3, d2] = [slope(f, t1), slope(f, t3), slope(f, t2)];
  const pOf = (da, db, ta, tb) => (da - db) / (1 / ta - 1 / tb);
  const p13 = pOf(d1, d3, t1, t3);
  const p32 = pOf(d3, d2, t3, t2);
  const consistent = Math.abs(p13 - p32) <= 0.05 * Math.max(Math.abs(p), 0.5) && Math.abs(p13 - p) <= 0.1 * Math.max(Math.abs(p), 0.5);

  const kSnap = snap(k, 12, 5e-4);
  const pSnap = snap(p, 4, 0.03);
  return { kind: 'poly', k: kSnap ?? k, p: pSnap ?? p, clean: pSnap !== null && resid < 0.02 && consistent, tmax };
}

/** Solves a 3 × 3 system by Cramer's rule. */
function solve3(A, B) {
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  const D = det(A);
  return [0, 1, 2].map((c) => det(A.map((row, r) => row.map((x, j) => (j === c ? B[r] : x)))) / D);
}

/** sup over large n of a f(n/b) / f(n): case 3 needs it below 1. */
export function regularity(a, b, f, tmax) {
  const lo = Math.max(tmax / 4, Math.log(b) + 1);
  const m = 160;
  let c = 0;
  for (let i = 0; i <= m; i++) {
    // geometric samples with an irrational jitter, so periodic factors don't hide between them
    const t = lo + ((tmax - lo) * (i + 0.5 * ((i * 0.6180339887) % 1))) / (m + 0.5);
    const n = Math.exp(t);
    const r = (a * f(n / b)) / f(n);
    if (!Number.isFinite(r)) continue;
    c = Math.max(c, r);
  }
  return { holds: c < 1 - 1e-9, c };
}

/** How far k may be from log_b a and still count as equal: tight for clean fits, loose when f wobbles. */
const EPS_K = 1e-3;
const EPS_ROUGH = 0.05;

/**
 * The master theorem for T(n) = a T(n/b) + f(n), c = log_b a, in its extended form: case 2 covers every
 * f(n) = Θ(n^c log^p n), with sub 'a' (p > −1: Θ(n^c log^(p+1) n)), 'b' (p = −1: Θ(n^c log log n)) or
 * 'c' (p < −1: Θ(n^c)). extended: true when the answer needs that form (p < 0: the basic theorem's gap between
 * cases 1 and 2). Result:
 *   case 1 | 2 | 3, or null when it does not apply (why: 'shape' | 'regularity');
 *   theta: { k, p, loglog?, f? } with Θ = n^k log^p n (· log log n), or Θ(f) when f is set.
 * Factors that are not powers of log n (log log n, 2 + sin n) are 'shape': growth() fits n^k log^p n only, and over
 * the n it can reach a log log n factor is indistinguishable from a small change in p, so no case can be read off.
 */
export function classify(a, b, f) {
  if (!(a >= 1)) throw new Error('The master theorem needs $a \\ge 1$.');
  if (!(b > 1)) throw new Error('The master theorem needs $b > 1$.');
  const c = Math.log(a) / Math.log(b);
  const g = growth(f);
  const out = { a, b, c, g, case: null, sub: null, extended: false, why: null, theta: null, regularity: null };
  const eps = g.clean ? EPS_K : EPS_ROUGH;
  if (g.kind === 'super' || g.k > c + eps) {
    out.regularity = regularity(a, b, f, g.tmax);
    if (!out.regularity.holds) {
      out.why = 'regularity';
      return out;
    }
    out.case = 3;
    out.theta = { f: true, k: g.k, p: g.p, clean: g.clean && g.kind === 'poly' };
    return out;
  }
  if (g.k < c - eps) {
    out.case = 1;
    out.theta = { k: c, p: 0 };
    return out;
  }
  // f has the same polynomial order as n^c: the log factor decides
  if (!g.clean) {
    out.why = 'shape';
    return out;
  }
  out.case = 2;
  out.extended = g.p < 0;
  if (g.p > -1) {
    out.sub = 'a';
    out.theta = { k: c, p: g.p + 1 };
  } else if (g.p === -1) {
    out.sub = 'b';
    out.theta = { k: c, p: 0, loglog: true };
  } else {
    out.sub = 'c';
    out.theta = { k: c, p: 0 };
  }
  return out;
}

/** Levels of the recursion tree for n = b^k: a^i nodes of size n/b^i, each costing f(n/b^i); the leaves cost 1 each. */
export function levels(a, b, f, k) {
  const out = [];
  for (let i = 0; i <= k; i++) {
    const nodes = a ** i;
    const size = b ** (k - i);
    const each = i === k ? 1 : f(size);
    out.push({ i, nodes, size, each, cost: nodes * each, leaf: i === k });
  }
  return out;
}

/** T(b^j) for j = 0…K by the recurrence itself (T(1) = 1); stops early where a value overflows. */
export function series(a, b, f, K) {
  const T = [1];
  for (let j = 1; j <= K; j++) {
    const v = a * T[j - 1] + f(b ** j);
    if (!Number.isFinite(v)) break;
    T.push(v);
  }
  return T;
}

/** The function n ↦ n^k (ln n)^p (· ln ln n) of a Θ class, or f itself for Θ(f). */
export function bound(theta, f) {
  if (theta.f) return f;
  const { k, p, loglog } = theta;
  return (n) => n ** k * (p ? Math.log(n) ** p : 1) * (loglog ? Math.log(Math.log(n)) : 1);
}

const numTex = (x) => {
  const r = rational(x, 12);
  if (r) return r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`;
  return String(Number(x.toFixed(3)));
};

/** TeX of log_b a: "2", "\log_2 3", with the decimal when it isn't rational. */
export function expTex(c, a, b) {
  const r = rational(c, 12);
  if (r && Math.abs(r[0] / r[1] - c) < 1e-9) return r[1] === 1 ? String(r[0]) : `${r[0]}/${r[1]}`;
  const aT = Number.isInteger(a) ? String(a) : numTex(a);
  const bT = Number.isInteger(b) ? String(b) : numTex(b);
  return `\\log_{${bT}} ${aT}`;
}

/** TeX of n^k log^p n (· log log n). kTex overrides how the exponent is written. */
export function powTex({ k, p = 0, loglog = false }, kTex = null) {
  const parts = [];
  const kt = kTex ?? numTex(k);
  if (kt !== '0') parts.push(kt === '1' ? 'n' : `n^{${kt}}`);
  if (p) parts.push(p === 1 ? '\\log n' : `\\log^{${numTex(p)}} n`);
  if (loglog) parts.push('\\log\\log n');
  return parts.length ? parts.join('\\,') : '1';
}

/** Plain text of n^k log^p n (· log log n), for published results: "n log n", "n^2", "n^(log_2 3)", "1". */
export function powText({ k, p = 0, loglog = false }, a = null, b = null) {
  const kTex = a !== null && b !== null ? expTex(k, a, b) : numTex(k);
  const kt = kTex.replace(/\\log_\{([^}]*)\} (\S+)/, 'log_$1 $2');
  const parts = [];
  if (kt !== '0') parts.push(kt === '1' ? 'n' : /^[\d.-]+$/.test(kt) ? `n^${kt}` : `n^(${kt})`);
  if (p) parts.push(p === 1 ? 'log n' : `log^${/^[\d.]+$/.test(numTex(p)) ? numTex(p) : `(${numTex(p)})`} n`);
  if (loglog) parts.push('log log n');
  return parts.length ? parts.join(' ') : '1';
}
