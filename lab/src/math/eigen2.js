/**
 * 2 × 2 real matrices, numerically: everything the linear-map explorer reports. A matrix is [[a, b], [c, d]].
 *
 *   det2(A), trace2(A), mul2(A, B), apply2(A, v), transpose2(A)
 *   charPoly2(A) → [1, −tr A, det A]                    coefficients of λ² − (tr A) λ + det A
 *   eigen2(A) → { kind, disc, values, vectors, … }      kind: 'distinct' | 'repeated' | 'scalar' | 'complex'
 *        distinct  values [λ1 ≥ λ2], vectors [v1, v2]
 *        repeated  values [λ], vectors [v] (one eigen-direction: defective)
 *        scalar    values [λ], vectors [] (A = λI: every vector is an eigenvector)
 *        complex   values [{ re, im }, { re, −im }] (im > 0 first), vector { re, im } for re + i·im,
 *                  modulus |λ| = √det, angle arg λ
 *   inverse2(A) → [[…], […]] or null when det A = 0
 *   svd2(A) → { values: [σ1 ≥ σ2], V: [v1, v2] (unit, right), U: [u1, u2] (unit, left) }   A vᵢ = σᵢ uᵢ
 *   classify2(A) → { kind, … }   what the map does (see the kinds below)
 *   niceVec(v) → a short multiple of v (integers when its ratio is a small fraction, else largest entry 1)
 *
 * Comparisons are relative to the size of A, so typed decimals like 0.1 + 0.2 still count as exact.
 */
import { rational } from './sym.js';

export const det2 = ([[a, b], [c, d]]) => a * d - b * c;
export const trace2 = ([[a], [, d]]) => a + d;
export const transpose2 = ([[a, b], [c, d]]) => [
  [a, c],
  [b, d],
];
export const mul2 = (A, B) => [
  [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
  [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
];
export const apply2 = (A, [x, y]) => [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y];
export const charPoly2 = (A) => [1, -trace2(A), det2(A)];

/** The size of A (largest |entry|, at least 1): the scale tolerances are taken against. */
const scaleOf = (A) => Math.max(1, ...A.flat().map(Math.abs));
const EPS = 1e-9;
const close = (A, B, s) => A.every((r, i) => r.every((x, j) => Math.abs(x - B[i][j]) <= EPS * s));
const I2 = [
  [1, 0],
  [0, 1],
];

const unit = (v) => {
  const L = Math.hypot(v[0], v[1]);
  return L ? [v[0] / L, v[1] / L] : [0, 0];
};

/** First nonzero entry positive. */
const signFix = (v) => (v[0] < -1e-12 || (Math.abs(v[0]) <= 1e-12 && v[1] < 0) ? [-v[0], -v[1]] : v);

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

export function niceVec(v) {
  const m = Math.max(Math.abs(v[0]), Math.abs(v[1]));
  if (!(m > 0)) return [0, 0];
  const w = signFix([v[0] / m, v[1] / m]).map((x) => (Math.abs(x) < 1e-12 ? 0 : x));
  const r = w.map((x) => rational(x, 12));
  if (r.every(Boolean)) {
    const den = r.reduce((l, [, q]) => (l * q) / gcd(l, q), 1);
    const ints = r.map(([p, q]) => (p * den) / q);
    const g = gcd(Math.abs(ints[0]), Math.abs(ints[1])) || 1;
    return ints.map((x) => x / g + 0);
  }
  return w;
}

/** A nonzero vector v with (A − λI) v = 0, from whichever row of A − λI is larger; null if A − λI ≈ 0. */
function nullVec([[a, b], [c, d]], lambda, s) {
  const v1 = [b, lambda - a];
  const v2 = [lambda - d, c];
  const n1 = Math.hypot(...v1);
  const n2 = Math.hypot(...v2);
  if (Math.max(n1, n2) <= 1e-7 * s) return null;
  return n1 >= n2 ? v1 : v2;
}

export function eigen2(A) {
  const s = scaleOf(A);
  const tr = trace2(A);
  const det = det2(A);
  const disc = tr * tr - 4 * det;
  const half = tr / 2;
  if (Math.abs(disc) <= 1e-9 * s * s) {
    const v = nullVec(A, half, s);
    if (!v) return { kind: 'scalar', disc: 0, values: [half], vectors: [] };
    return { kind: 'repeated', disc: 0, values: [half], vectors: [niceVec(v)] };
  }
  if (disc > 0) {
    const r = Math.sqrt(disc) / 2;
    // The larger-magnitude root without cancellation; the other from λ1 λ2 = det.
    const big = half + Math.sign(half || 1) * r;
    const small = big ? det / big : half - r;
    const values = [big, small].sort((x, y) => y - x);
    return { kind: 'distinct', disc, values, vectors: values.map((l) => niceVec(nullVec(A, l, s))) };
  }
  const im = Math.sqrt(-disc) / 2;
  const [[a, b], [c, d]] = A;
  // For λ = half + i·im: (A − λI) v = 0 with v = (b, λ − a), or (λ − d, c); bc < 0 here, so neither vanishes.
  const vector = Math.abs(b) >= Math.abs(c) ? { re: [b, half - a], im: [0, im] } : { re: [half - d, c], im: [im, 0] };
  return {
    kind: 'complex',
    disc,
    values: [
      { re: half, im },
      { re: half, im: -im },
    ],
    vector,
    modulus: Math.sqrt(det),
    angle: Math.atan2(im, half),
  };
}

export function inverse2(A) {
  const det = det2(A);
  const s = scaleOf(A);
  if (Math.abs(det) <= 1e-12 * s * s) return null;
  const [[a, b], [c, d]] = A;
  return [
    [d / det, -b / det],
    [-c / det, a / det],
  ].map((r) => r.map((x) => x + 0));
}

export function svd2(A) {
  const [[a, b], [c, d]] = A;
  const p = a * a + c * c;
  const q = a * b + c * d;
  const r = b * b + d * d;
  const m = (p + r) / 2;
  const rad = Math.hypot((p - r) / 2, q);
  const s1 = Math.sqrt(m + rad);
  const s2 = s1 > 0 ? Math.abs(det2(A)) / s1 : 0;
  const phi = 0.5 * Math.atan2(2 * q, p - r);
  const V = [
    [Math.cos(phi), Math.sin(phi)],
    [-Math.sin(phi), Math.cos(phi)],
  ];
  const U = V.map((v, i) => {
    const sv = [s1, s2][i];
    if (sv > 1e-12) return apply2(A, v).map((x) => x / sv);
    // σ2 = 0: any unit vector perpendicular to u1 completes the basis.
    const u1 = s1 > 1e-12 ? unit(apply2(A, V[0])) : [1, 0];
    return i === 0 ? u1 : [-u1[1], u1[0]];
  });
  return { values: [s1, s2], V, U };
}

/**
 * What the map does, in the order a textbook would name it:
 *   zero · identity · scaling { k } (A = kI) · rotation { angle } · reflection { angle (of the mirror line) }
 *   rotation-scaling { angle, scale } · reflection-scaling { angle, scale }
 *   projection { orthogonal, onto, along } (A² = A, rank 1) · collapse { onto } (rank 1, not a projection)
 *   oblique-reflection { fixed, flipped } (A² = I, not orthogonal) · shear { lambda, dir } (one eigen-direction)
 *   spiral { modulus, angle } (complex eigenvalues) · stretch { orthogonal, values, vectors } (two real directions)
 * Every result also has invertible, orientation ('keeps' | 'reverses' | 'collapses') and rank.
 */
export function classify2(A) {
  const s = scaleOf(A);
  const det = det2(A);
  const zero = A.every((r) => r.every((x) => Math.abs(x) <= EPS * s));
  const singular = Math.abs(det) <= 1e-9 * s * s;
  const rank = zero ? 0 : singular ? 1 : 2;
  const base = { invertible: rank === 2, rank, orientation: singular ? 'collapses' : det > 0 ? 'keeps' : 'reverses' };
  const out = (kind, more = {}) => ({ kind, ...base, ...more });
  if (zero) return out('zero');
  const [[a, b], [c, d]] = A;
  if (close(A, I2, s)) return out('identity');
  if (Math.abs(b) <= EPS * s && Math.abs(c) <= EPS * s && Math.abs(a - d) <= EPS * s) return out('scaling', { k: a });
  const AtA = mul2(transpose2(A), A);
  const symmetric = Math.abs(b - c) <= EPS * s;
  if (rank === 1) {
    // Image: the line along a nonzero column; kernel: a nonzero solution of A x = 0.
    const onto = niceVec(Math.hypot(a, c) >= Math.hypot(b, d) ? [a, c] : [b, d]);
    const along = niceVec(Math.hypot(a, b) >= Math.hypot(c, d) ? [-b, a] : [-d, c]);
    if (close(mul2(A, A), A, s)) return out('projection', { orthogonal: symmetric, onto, along });
    return out('collapse', { onto, kernel: along });
  }
  // A^T A = k² I: angles are kept, so A is a rotation or a reflection, times k.
  if (Math.abs(AtA[0][1]) <= EPS * s * s && Math.abs(AtA[0][0] - AtA[1][1]) <= EPS * s * s) {
    const k = Math.sqrt(AtA[0][0]);
    const theta = Math.atan2(c, a);
    if (det > 0) return Math.abs(k - 1) <= EPS * s ? out('rotation', { angle: theta }) : out('rotation-scaling', { angle: theta, scale: k });
    // [[k cos φ, k sin φ], [k sin φ, −k cos φ]]: mirror line at angle φ/2.
    const angle = theta / 2;
    return Math.abs(k - 1) <= EPS * s ? out('reflection', { angle }) : out('reflection-scaling', { angle, scale: k });
  }
  const e = eigen2(A);
  if (close(mul2(A, A), I2, s) && e.kind === 'distinct') return out('oblique-reflection', { fixed: e.vectors[0], flipped: e.vectors[1] });
  if (e.kind === 'repeated') return out('shear', { lambda: e.values[0], dir: e.vectors[0] });
  if (e.kind === 'complex') return out('spiral', { modulus: e.modulus, angle: e.angle });
  return out('stretch', { orthogonal: symmetric, values: e.values, vectors: e.vectors });
}
