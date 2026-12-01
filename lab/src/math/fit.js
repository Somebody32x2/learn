/**
 * Least-squares fitting: the best c for A c ≈ y, solved by Householder QR (A = QR, then R c = Qᵀy), which avoids
 * squaring the condition number the way forming AᵀA does. The normal equations are still computed, to show.
 *
 *   parseData(text) → { x, y }                     "x y" per line (spaces, commas, semicolons, tabs); # comments
 *   design(xs, fns) → A                            A[i][j] = fns[j](xs[i])
 *   normalEquations(A, y) → { AtA, Aty }
 *   lstsq(A, y) → { c, rank }                      Householder QR; throws FitError when columns are dependent
 *   fitBasis(xs, ys, fns) → { c, A, yhat, res, sse, sst, r2, rmse }
 *   polyFns(n) → [1, x, …, xⁿ] as functions         fitPoly(xs, ys, n)
 *   fitExp(xs, ys) → { a, b, lin, yhat, res, sse, sst, r2 }   y = a e^{bx} by a line through (x, ln y)
 */

export class FitError extends Error {}

export function parseData(text) {
  const x = [];
  const y = [];
  const lines = String(text).split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/#.*/, '').trim();
    if (!line) continue;
    const parts = line.split(/[\s,;]+/).filter(Boolean);
    if (parts.length !== 2) throw new FitError(`Line ${i + 1}: expected two numbers, x and y.`);
    const [a, b] = parts.map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b)) throw new FitError(`Line ${i + 1}: “${line}” is not two numbers.`);
    x.push(a);
    y.push(b);
  }
  return { x, y };
}

export const design = (xs, fns) => xs.map((x) => fns.map((f) => f(x)));

export function normalEquations(A, y) {
  const n = A[0]?.length ?? 0;
  const AtA = Array.from({ length: n }, () => new Array(n).fill(0));
  const Aty = new Array(n).fill(0);
  for (let i = 0; i < A.length; i++) {
    const row = A[i];
    for (let j = 0; j < n; j++) {
      Aty[j] += row[j] * y[i];
      for (let k = j; k < n; k++) AtA[j][k] += row[j] * row[k];
    }
  }
  for (let j = 0; j < n; j++) for (let k = 0; k < j; k++) AtA[j][k] = AtA[k][j];
  return { AtA, Aty };
}

/** Householder QR least squares. A: m × n rows (m ≥ n), y: m. */
export function lstsq(A, y) {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  if (!n) throw new FitError('The model has no basis functions.');
  if (m < n) throw new FitError(`This model has ${n} coefficients, so it needs at least ${n} data points (there ${m === 1 ? 'is' : 'are'} ${m}).`);
  for (const row of A) if (!row.every(Number.isFinite)) throw new FitError('A basis function is undefined at one of the data points.');
  // columns, so the reflections run along contiguous arrays
  const R = Array.from({ length: n }, (_, j) => Float64Array.from(A, (row) => row[j]));
  const b = Float64Array.from(y);
  const colNorm = R.map((col) => Math.hypot(...col));
  for (let k = 0; k < n; k++) {
    const col = R[k];
    let norm = 0;
    for (let i = k; i < m; i++) norm += col[i] * col[i];
    norm = Math.sqrt(norm);
    if (!(norm > 1e-10 * colNorm[k])) throw new FitError(dependent(k));
    const alpha = col[k] > 0 ? -norm : norm;
    const v = new Float64Array(m - k);
    for (let i = k; i < m; i++) v[i - k] = col[i];
    v[0] -= alpha;
    const vv = v.reduce((s, t) => s + t * t, 0);
    const reflect = (w) => {
      let d = 0;
      for (let i = k; i < m; i++) d += v[i - k] * w[i];
      const f = (2 * d) / vv;
      for (let i = k; i < m; i++) w[i] -= f * v[i - k];
    };
    for (let j = k; j < n; j++) reflect(R[j]);
    reflect(b);
    col[k] = alpha;
  }
  const c = new Array(n).fill(0);
  for (let k = n - 1; k >= 0; k--) {
    let s = b[k];
    for (let j = k + 1; j < n; j++) s -= R[j][k] * c[j];
    c[k] = s / R[k][k];
  }
  return { c, rank: n };
}

const dependent = (k) =>
  `The columns of $A$ are dependent (column ${k + 1} is a combination of the ones before it at these $x$ values), so $A^{\\mathsf T}A$ is singular and the best fit is not unique. Use fewer basis functions or more distinct $x$ values.`;

export function stats(ys, yhat) {
  const m = ys.length;
  const mean = ys.reduce((s, t) => s + t, 0) / m;
  const res = ys.map((t, i) => t - yhat[i]);
  const sse = res.reduce((s, r) => s + r * r, 0);
  const sst = ys.reduce((s, t) => s + (t - mean) ** 2, 0);
  const r2 = sst > 0 ? 1 - sse / sst : NaN;
  return { res, sse, sst, r2, mean, rmse: Math.sqrt(sse / m) };
}

export function fitBasis(xs, ys, fns) {
  const A = design(xs, fns);
  const { c } = lstsq(A, ys);
  const yhat = A.map((row) => row.reduce((s, a, j) => s + a * c[j], 0));
  return { c, A, yhat, ...stats(ys, yhat) };
}

export const polyFns = (n) => Array.from({ length: n + 1 }, (_, k) => (x) => x ** k);

export const fitPoly = (xs, ys, n) => fitBasis(xs, ys, polyFns(n));

export function fitExp(xs, ys) {
  if (!ys.every((t) => t > 0)) throw new FitError('An exponential $y = a e^{bx}$ fit takes $\\ln y$, so every $y$ must be positive.');
  const lin = fitBasis(xs, ys.map(Math.log), polyFns(1));
  const a = Math.exp(lin.c[0]);
  const b = lin.c[1];
  const yhat = xs.map((x) => a * Math.exp(b * x));
  return { a, b, lin, yhat, ...stats(ys, yhat) };
}
