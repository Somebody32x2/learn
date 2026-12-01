/**
 * The matrix calculator's model: reading typed matrices, exact arithmetic on them, and the worked steps the tool
 * shows. Everything is exact (Frac from the lectern engine); square roots that Gram–Schmidt and QR need are kept
 * exact as surds k·√s (k a Frac, s a square-free bigint).
 *
 *   parseMatrix(text) → rows of Frac              rows on lines (or ';'), entries by spaces or commas
 *   parseVector(text) → [Frac]                    entries by spaces, commas, ';' or lines
 *   power(A, k)                                    A^k (k < 0 through the inverse; null when singular)
 *   cofactorSteps(A) → { value, along, index, terms, steps: [{ op, tex }] }   expansion along the best line
 *   gramSchmidt(A) → [{ x, v, coeffs, dropped }]   orthogonal basis of Col A with the subtracted projections
 *   qr(A) → { V, Q, R }                            Q, R as matrices of surds (A = QR)
 *   projection(A, b) → { p, z, coeffs, basis, dist }
 *   eigen(A) → { poly, roots, rest, restRoots, spaces, diag }
 *   texPoly, texFactored, texSurd, sqrtFrac
 */
import { F, Frac, ZERO, ONE, parseFrac } from '../../../lectern/src/core/frac.js';
import { charPoly, polyAt, eigenspace, inverse, identity, mul, dot, subVec, scaleVec, addVec, transpose, texMat } from '../../../lectern/src/core/linalg.js';

export class MatrixError extends Error {}

export const MAX = 6;

// ---------------------------------------------------------------- reading

/** One entry: integer, decimal, fraction of those ("-3/4", "1.5/2"), unicode minus allowed. */
export function parseEntry(token) {
  const t = String(token).trim().replace(/[\u2212\u2013]/g, '-');
  const direct = parseFrac(t);
  if (direct) return direct;
  const m = /^([+-]?[\d.]+)\/([+-]?[\d.]+)$/.exec(t);
  if (m) {
    const a = parseFrac(m[1]);
    const b = parseFrac(m[2]);
    if (a && b) {
      if (b.zero) throw new MatrixError(`"${t}" divides by zero.`);
      return a.div(b);
    }
  }
  if (/^[+-]?\d+\/0+$/.test(t)) throw new MatrixError(`"${t}" divides by zero.`);
  throw new MatrixError(`Can't read "${t}" as a number: use integers, decimals or fractions like -3/4.`);
}

const tokens = (line) => line.replace(/[[\](){}|]/g, ' ').split(/[\s,]+/).filter(Boolean);

/**
 * Rows on separate lines or separated by ';' (also "[[1, 2], [3, 4]]"); entries separated by spaces or commas.
 * Throws MatrixError with a plain sentence when the text isn't a matrix.
 */
export function parseMatrix(text, { max = MAX } = {}) {
  const src = String(text ?? '').replace(/\]\s*,\s*\[/g, '\n');
  const lines = src.split(/[\n;]/).map(tokens).filter((r) => r.length);
  if (!lines.length) throw new MatrixError('Type the entries: one row per line, entries separated by spaces or commas.');
  const n = lines[0].length;
  lines.forEach((r, i) => {
    if (r.length !== n) throw new MatrixError(`Row ${i + 1} has ${r.length} ${r.length === 1 ? 'entry' : 'entries'} but row 1 has ${n}.`);
  });
  if (lines.length > max || n > max) throw new MatrixError(`Keep it to at most ${max} rows and ${max} columns.`);
  return lines.map((r) => r.map(parseEntry));
}

export function parseVector(text, { max = MAX } = {}) {
  const xs = String(text ?? '').split(/[\n;]/).flatMap(tokens);
  if (!xs.length) throw new MatrixError('Type the entries of the vector, separated by spaces or commas.');
  if (xs.length > max) throw new MatrixError(`Keep it to at most ${max} entries.`);
  return xs.map(parseEntry);
}

/** Text a matrix can be typed back as (used by presets and for copying a result into A). */
export const matText = (A) => A.map((r) => r.map((x) => F(x).toString()).join(' ')).join('\n');

// ---------------------------------------------------------------- arithmetic

export const dims = (A) => [A.length, A[0].length];
export const isSquare = (A) => A.length === A[0].length;

export function plus(A, B, sign = 1) {
  const [m, n] = dims(A);
  const [p, q] = dims(B);
  if (m !== p || n !== q) throw new MatrixError(`A is ${m}×${n} and B is ${p}×${q}: adding needs the same size.`);
  return A.map((r, i) => r.map((x, j) => (sign > 0 ? x.add(B[i][j]) : x.sub(B[i][j]))));
}

export function times(A, B) {
  const [m, n] = dims(A);
  const [p, q] = dims(B);
  if (n !== p) throw new MatrixError(`A is ${m}×${n} and B is ${p}×${q}: AB needs as many columns in A as rows in B.`);
  return mul(A, B);
}

export function power(A, k) {
  if (!isSquare(A)) throw new MatrixError('Powers need a square matrix.');
  let base = A;
  if (k < 0) {
    base = inverse(A);
    if (!base) return null;
    k = -k;
  }
  let out = identity(A.length);
  while (k > 0) {
    if (k & 1) out = mul(out, base);
    base = mul(base, base);
    k >>= 1;
  }
  return out;
}

// ---------------------------------------------------------------- determinants by cofactors

const det2 = (M) => M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0]));
const minorOf = (A, i, j) => A.filter((_, r) => r !== i).map((row) => row.filter((_, c) => c !== j));

/** The row or column with the most zeros (ties: rows first, then the lowest index). */
export function bestLine(A) {
  const n = A.length;
  let best = { along: 'row', index: 0, zeros: -1 };
  for (let i = 0; i < n; i++) {
    const z = A[i].filter((x) => x.zero).length;
    if (z > best.zeros) best = { along: 'row', index: i, zeros: z };
  }
  for (let j = 0; j < n; j++) {
    const z = A.filter((r) => r[j].zero).length;
    if (z > best.zeros) best = { along: 'col', index: j, zeros: z };
  }
  return best;
}

/** Exact determinant tree by cofactor expansion along the best line, recursively down to 2×2. */
export function cofactorTree(A) {
  const n = A.length;
  if (A.some((r) => r.length !== n)) throw new MatrixError('The determinant needs a square matrix.');
  if (n === 1) return { n, value: A[0][0], M: A };
  if (n === 2) return { n, value: det2(A), M: A };
  const { along, index, zeros } = bestLine(A);
  const terms = [];
  let value = ZERO;
  for (let t = 0; t < n; t++) {
    const [i, j] = along === 'row' ? [index, t] : [t, index];
    const entry = A[i][j];
    const sign = (i + j) % 2 ? -1 : 1;
    if (entry.zero) {
      terms.push({ i, j, entry, sign, zero: true });
      continue;
    }
    const minor = minorOf(A, i, j);
    const sub = cofactorTree(minor);
    const coef = sign > 0 ? entry : entry.neg();
    value = value.add(coef.mul(sub.value));
    terms.push({ i, j, entry, sign, coef, minor, sub });
  }
  return { n, value, M: A, along, index, zeros, terms };
}

const vm = (M) => texMat(M, { env: 'vmatrix' });
const par = (x) => (x.sign() < 0 ? `(${x.tex()})` : x.tex());
/** "c X" with the sign folded in: first term "-3X", later " - 3X" / " + 3X". */
const signed = (coef, body, first) => {
  const neg = coef.sign() < 0;
  const a = coef.abs();
  const c = a.eq(ONE) && body ? '' : a.tex();
  const lead = first ? (neg ? '-' : '') : neg ? ' - ' : ' + ';
  return `${lead}${c}${body}`;
};
/** "c1(d1) + c2(d2) …": each coefficient times its minor's determinant. */
const prodTerms = (live) => live.map((t, k) => signed(t.coef, `(${t.sub.value.tex()})`, k === 0)).join('');

/** TeX "= c1|M1| + c2|M2| … = c1(d1) + … = value" for one expansion (no left-hand side). */
function expansionTex(tree) {
  const live = tree.terms.filter((t) => !t.zero);
  if (!live.length) return '0';
  const a = live.map((t, k) => signed(t.coef, vm(t.minor), k === 0)).join('');
  const b = prodTerms(live);
  return `${a} = ${b} = ${tree.value.tex()}`;
}

const lineName = (along, index) => `${along === 'row' ? 'row' : 'column'} ${index + 1}`;
const zerosNote = (z) => (z === 0 ? '' : z === 1 ? ' (it has a zero, so that term drops out)' : ` (it has ${z} zeros, so those terms drop out)`);

/**
 * The worked cofactor expansion of a square matrix (meant for n ≤ 4): one step for the expansion itself, one for
 * every 3×3 minor that has to be expanded in turn (4×4), and the result.
 * Returns { value, along, index, terms, steps: [{ op, tex }] }.
 */
export function cofactorSteps(A, name = 'A') {
  const tree = cofactorTree(A);
  const lhs = `\\det ${name}`;
  if (tree.n === 1) return { value: tree.value, steps: [{ op: 'A 1×1 determinant is its entry.', tex: `${lhs} = ${tree.value.tex()}` }] };
  if (tree.n === 2) {
    const [[a, b], [c, d]] = A;
    return { value: tree.value, steps: [{ op: '$ad - bc$', tex: `${lhs} = ${par(a)}\\cdot ${par(d)} - ${par(b)}\\cdot ${par(c)} = ${tree.value.tex()}` }] };
  }
  const steps = [];
  const live = tree.terms.filter((t) => !t.zero);
  const signs = tree.terms.map((t) => (t.sign > 0 ? '+' : '-')).join(' ');
  steps.push({
    op: `Expand along ${lineName(tree.along, tree.index)}${zerosNote(tree.zeros)}. Signs along it: $${signs}$.`,
    tex: live.length ? `${lhs} = ${live.map((t, k) => signed(t.coef, vm(t.minor), k === 0)).join('')}` : `${lhs} = 0`,
  });
  for (const t of live) {
    if (t.sub.n === 3) {
      steps.push({ op: `The minor without row ${t.i + 1} and column ${t.j + 1}, expanded along its ${lineName(t.sub.along, t.sub.index)}.`, tex: `${vm(t.minor)} = ${expansionTex(t.sub)}` });
    }
  }
  if (live.length) {
    const small = live.every((t) => t.sub.n === 2);
    steps.push({
      op: small ? 'Each $2\\times 2$ minor is $ad - bc$.' : 'Put the minors back.',
      tex: `${lhs} = ${prodTerms(live)} = ${tree.value.tex()}`,
    });
  }
  return { value: tree.value, along: tree.along, index: tree.index, terms: tree.terms, steps };
}

// ---------------------------------------------------------------- surds

/** Square-free part: n = m²·s (trial division, enough for the sizes typed here). */
export function squareFree(n) {
  if (n < 0n) throw new RangeError('negative');
  let m = 1n;
  let s = n;
  for (let d = 2n; d * d <= s && d < 20000n; d++) {
    const dd = d * d;
    while (s % dd === 0n) {
      s /= dd;
      m *= d;
    }
  }
  return { m, s };
}

/** √(p/q) = k√s with k a Frac and s square-free. */
export function sqrtFrac(x) {
  x = F(x);
  if (x.sign() < 0) throw new RangeError('sqrt of a negative');
  if (x.zero) return { k: ZERO, s: 1n };
  const { m, s } = squareFree(x.n * x.d);
  return { k: new Frac(m, x.d), s };
}

export const surdValue = ({ k, s }) => Number(k) * Math.sqrt(Number(s));

export function texSurd({ k, s }) {
  if (k.zero) return '0';
  if (s === 1n) return k.tex();
  const neg = k.sign() < 0 ? '-' : '';
  const n = k.n < 0n ? -k.n : k.n;
  const top = `${n === 1n ? '' : n}\\sqrt{${s}}`;
  return k.d === 1n ? `${neg}${top}` : `${neg}\\frac{${top}}{${k.d}}`;
}

// ---------------------------------------------------------------- orthogonality

export const columns = (A) => transpose(A);

/**
 * Gram–Schmidt on the columns of A: v_k = x_k − Σ (x_k·v_j / v_j·v_j) v_j. A column already in the span of the
 * earlier ones gives v = 0 and is dropped. Returns [{ x, v, coeffs: [{ j, c }], dropped, index }]; `index` is the
 * position among the kept vectors.
 */
export function gramSchmidt(A) {
  const out = [];
  const kept = [];
  for (const x of columns(A)) {
    let v = x;
    const coeffs = kept.map(({ v: u, j }) => {
      const c = dot(x, u).div(dot(u, u));
      v = subVec(v, scaleVec(c, u));
      return { j, c };
    });
    const dropped = v.every((t) => t.zero);
    const rec = { x, v, coeffs, dropped, index: dropped ? -1 : kept.length };
    if (!dropped) kept.push({ v, j: kept.length });
    out.push(rec);
  }
  return out;
}

/**
 * A = QR with Q's columns orthonormal (the normalized Gram–Schmidt vectors) and R = QᵀA upper triangular
 * (r × n when A's rank r is below n). Q and R entries are surds { k, s }; column j of Q and row j of R share s.
 */
export function qr(A) {
  const gs = gramSchmidt(A);
  const V = gs.filter((g) => !g.dropped).map((g) => g.v);
  if (!V.length) throw new MatrixError('Every column of A is zero, so there is nothing to orthogonalize.');
  const inv = V.map((v) => sqrtFrac(dot(v, v).inv()));
  const Qcols = V.map((v, j) => v.map((x) => ({ k: x.mul(inv[j].k), s: inv[j].s })));
  const xs = columns(A);
  const R = V.map((v, j) => xs.map((x) => ({ k: dot(v, x).mul(inv[j].k), s: inv[j].s })).map((e) => (e.k.zero ? { k: ZERO, s: 1n } : e)));
  return { gs, V, Q: transpose(Qcols), R, rank: V.length };
}

export const texSurdMat = (M) => `\\begin{bmatrix}${M.map((r) => r.map(texSurd).join(' & ')).join(' \\\\ ')}\\end{bmatrix}`;

/** Orthogonal projection of b onto Col A (through an orthogonal basis), residual z = b − p and its length. */
export function projection(A, b) {
  if (b.length !== A.length) throw new MatrixError(`$\\vec b$ needs ${A.length} entries, one per row of A (it has ${b.length}).`);
  const basis = gramSchmidt(A).filter((g) => !g.dropped).map((g) => g.v);
  let p = b.map(() => ZERO);
  const coeffs = basis.map((u) => {
    const c = dot(b, u).div(dot(u, u));
    p = addVec(p, scaleVec(c, u));
    return c;
  });
  const z = subVec(b, p);
  return { p, z, coeffs, basis, dist: sqrtFrac(dot(z, z)) };
}

// ---------------------------------------------------------------- polynomials and eigenvalues

/** Polynomial (highest degree first) divided by (x − r): the quotient (remainder assumed 0). */
const deflate = (cs, r) => {
  const q = [cs[0]];
  for (let i = 1; i < cs.length - 1; i++) q.push(cs[i].add(q[i - 1].mul(r)));
  return q;
};

/** All complex roots of a real polynomial (highest first) by Durand–Kerner: [[re, im], …]. */
export function numericRoots(cs) {
  const a = cs.map(Number);
  const n = a.length - 1;
  if (n < 1) return [];
  const c = a.map((x) => x / a[0]);
  const bound = 1 + Math.max(...c.slice(1).map(Math.abs));
  let z = Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n + 0.4;
    return [bound * 0.9 * Math.cos(t), bound * 0.9 * Math.sin(t)];
  });
  const cmul = (p, q) => [p[0] * q[0] - p[1] * q[1], p[0] * q[1] + p[1] * q[0]];
  const cdiv = (p, q) => {
    const d = q[0] * q[0] + q[1] * q[1] || 1e-300;
    return [(p[0] * q[0] + p[1] * q[1]) / d, (p[1] * q[0] - p[0] * q[1]) / d];
  };
  for (let it = 0; it < 600; it++) {
    let move = 0;
    z = z.map((zi, i) => {
      let p = [1, 0];
      for (let k = 1; k <= n; k++) p = [p[0] * zi[0] - p[1] * zi[1] + c[k], p[0] * zi[1] + p[1] * zi[0]];
      let d = [1, 0];
      for (let j = 0; j < n; j++) if (j !== i) d = cmul(d, [zi[0] - z[j][0], zi[1] - z[j][1]]);
      const step = cdiv(p, d);
      move = Math.max(move, Math.hypot(...step));
      return [zi[0] - step[0], zi[1] - step[1]];
    });
    if (move < 1e-14 * bound) break;
  }
  return z;
}

/** Continued-fraction convergents of x with denominators up to `maxDen`. */
function convergents(x, maxDen = 1e6) {
  const out = [];
  let [h0, h1, k0, k1] = [0, 1, 1, 0];
  let y = x;
  for (let i = 0; i < 30; i++) {
    const a = Math.floor(y);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    if (k1 > maxDen || !Number.isFinite(h1)) break;
    out.push(new Frac(BigInt(h1), BigInt(k1)));
    const f = y - a;
    if (Math.abs(f) < 1e-12) break;
    y = 1 / f;
  }
  return out;
}

/**
 * Rational roots of a polynomial with Frac coefficients (highest first), with multiplicity, found by refining
 * numeric roots into fractions and checking each one exactly. Returns { roots: [{ value, mult }] sorted
 * descending, rest: the remaining factor (no rational roots) }.
 */
export function rationalRoots(cs) {
  let poly = cs.map((x) => F(x));
  const found = [];
  for (let guard = 0; poly.length > 1 && guard < 12; guard++) {
    if (poly.at(-1).zero) {
      found.push(ZERO);
      poly = poly.slice(0, -1);
      continue;
    }
    let root = null;
    for (const [re, im] of numericRoots(poly)) {
      if (Math.abs(im) > 1e-3 * (1 + Math.abs(re))) continue;
      for (const cand of [...convergents(re), F(Math.round(re))]) {
        if (polyAt(poly, cand).zero) {
          root = cand;
          break;
        }
      }
      if (root) break;
    }
    if (!root) break;
    found.push(root);
    poly = deflate(poly, root);
  }
  const roots = [];
  for (const v of found) {
    const hit = roots.find((e) => e.value.eq(v));
    if (hit) hit.mult++;
    else roots.push({ value: v, mult: 1 });
  }
  roots.sort((a, b) => b.value.cmp(a.value));
  return { roots, rest: poly };
}

/** TeX of a polynomial (highest first) in `x`. */
export function texPoly(cs, x = '\\lambda') {
  const deg = cs.length - 1;
  let out = '';
  cs.forEach((c0, i) => {
    const c = F(c0);
    if (c.zero) return;
    const p = deg - i;
    const pow = p === 0 ? '' : p === 1 ? x : `${x}^{${p}}`;
    const a = c.abs();
    const coef = p > 0 && a.eq(ONE) ? '' : a.tex();
    const neg = c.sign() < 0;
    out += out ? (neg ? ' - ' : ' + ') : neg ? '-' : '';
    out += coef + pow;
  });
  return out || '0';
}

const linFactor = (r, x) => (r.zero ? x : `(${x} ${r.sign() < 0 ? '+' : '-'} ${r.abs().tex()})`);

/** (λ − 2)^2(λ + 1)(rest) */
export function texFactored(roots, rest, x = '\\lambda') {
  const parts = roots.map(({ value, mult }) => linFactor(value, x) + (mult > 1 ? `^{${mult}}` : ''));
  if (rest.length > 1) parts.push(parts.length ? `(${texPoly(rest, x)})` : texPoly(rest, x));
  return parts.join('') || '1';
}

/**
 * The non-rational roots of the leftover factor: exact for a quadratic (a ± b√s or a ± b√s i), decimals beyond.
 * Returns [{ tex, re, im }] (a ± pair is one entry with both signs in its TeX).
 */
export function restRoots(rest) {
  if (rest.length < 2) return [];
  if (rest.length === 3) {
    const [a, b, c] = rest;
    const h = b.div(a).div(F(-2));
    const D = h.mul(h).sub(c.div(a));
    const r = sqrtFrac(D.abs());
    const rad = texSurd(r);
    const radTex = D.sign() < 0 ? (rad === '1' ? 'i' : `${rad}\\,i`) : rad;
    const tex = `${h.zero ? '' : `${h.tex()} `}\\pm ${radTex}`;
    const w = surdValue(r);
    return [{ tex, re: Number(h), im: D.sign() < 0 ? w : 0, pair: true, real: D.sign() >= 0 }];
  }
  const dec = (x) => String(Number(x.toPrecision(5)));
  return numericRoots(rest).map(([re, im]) => {
    if (Math.abs(im) < 1e-9) return { tex: `\\approx ${dec(re)}`, re, im: 0, real: true };
    return { tex: `\\approx ${dec(re)} ${im < 0 ? '-' : '+'} ${dec(Math.abs(im))}\\,i`, re, im, real: false };
  });
}

/**
 * Everything about the eigenvalues of a square A: the characteristic polynomial det(λI − A), its rational roots
 * with algebraic multiplicity, the remaining factor and its roots, a basis of each rational eigenspace, and
 * A = P D P⁻¹ when the rational eigenvectors fill out a basis.
 */
export function eigen(A) {
  if (!isSquare(A)) throw new MatrixError('Eigenvalues need a square matrix.');
  const poly = charPoly(A);
  const { roots, rest } = rationalRoots(poly);
  const spaces = roots.map(({ value, mult }) => ({ value, mult, basis: eigenspace(A, value) }));
  const cols = spaces.flatMap((e) => e.basis);
  let diag = null;
  if (rest.length === 1 && cols.length === A.length) {
    const P = transpose(cols);
    const values = spaces.flatMap((e) => e.basis.map(() => e.value));
    const D = values.map((v, i) => values.map((_, j) => (i === j ? v : ZERO)));
    diag = { P, D, Pinv: inverse(P), values };
  }
  return { poly, roots, rest, restRoots: restRoots(rest), spaces, diag };
}

export { texMat };
