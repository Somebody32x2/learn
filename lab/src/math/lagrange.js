/**
 * Lagrange multipliers in the plane: extremes of f(x, y) on the curve g(x, y) = c.
 *
 *   problem(fNode, gNode) → { sym: { fx, fy, gx, gy }, f, g, df, dg, hf, hg }   symbolic gradients, compiled
 *   crossings(P, c, [x0, x1, y0, y1], n) → { points, bounded }                points on g = c (grid edges where
 *                                                                              g − c changes sign); bounded when
 *                                                                              the curve never meets the box edge
 *   newton(P, c, [x, y, λ]) → [x, y, λ] | null                                Newton on ∇f = λ∇g, g = c
 *   classify(P, c, x, y, λ) → 'max' | 'min' | 'flat'                          bordered Hessian (local, on the curve)
 *   solve(fNode, gNode, c, box, { n }) → { P, candidates, bounded, fmax, fmin }
 *
 * Nodes must be free of parameters (bind them first). Candidates come sorted by f, largest first, each
 * { x, y, lambda, f, kind, isMax, isMin }; isMax / isMin mark the largest / smallest value found (the absolute
 * max and min on the curve when it is bounded, by the extreme value theorem).
 */
import { deriv, fn } from './sym.js';

const XY = ['x', 'y'];

export function problem(fNode, gNode) {
  const fx = deriv(fNode, 'x');
  const fy = deriv(fNode, 'y');
  const gx = deriv(gNode, 'x');
  const gy = deriv(gNode, 'y');
  const c = (n) => fn(n, XY);
  const [Fx, Fy, Gx, Gy] = [fx, fy, gx, gy].map(c);
  const [Fxx, Fxy, Fyy] = [deriv(fx, 'x'), deriv(fx, 'y'), deriv(fy, 'y')].map(c);
  const [Gxx, Gxy, Gyy] = [deriv(gx, 'x'), deriv(gx, 'y'), deriv(gy, 'y')].map(c);
  return {
    sym: { fx, fy, gx, gy },
    f: c(fNode),
    g: c(gNode),
    df: (x, y) => [Fx(x, y), Fy(x, y)],
    dg: (x, y) => [Gx(x, y), Gy(x, y)],
    hf: (x, y) => [Fxx(x, y), Fxy(x, y), Fyy(x, y)],
    hg: (x, y) => [Gxx(x, y), Gxy(x, y), Gyy(x, y)],
  };
}

/** Points where g − c changes sign along the edges of an n-cell grid over the box (linear interpolation). */
export function crossings(P, c, [x0, x1, y0, y1], n = 48) {
  const w = x1 - x0;
  const h = y1 - y0;
  const nx = w >= h ? n : Math.max(8, Math.round((n * w) / h));
  const ny = w >= h ? Math.max(8, Math.round((n * h) / w)) : n;
  const X = (i) => x0 + (w * i) / nx;
  const Y = (j) => y0 + (h * j) / ny;
  const v = new Float64Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = P.g(X(i), Y(j)) - c;
  const at = (i, j) => v[j * (nx + 1) + i];
  const points = [];
  let bounded = true;
  const edge = (i, j, di, dj) => {
    const a = at(i, j);
    const b = at(i + di, j + dj);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return;
    if (a !== 0 && b !== 0 && (a < 0) === (b < 0)) return;
    const t = a === b ? 0 : a / (a - b);
    points.push([X(i + di * t), Y(j + dj * t)]);
    const onRim = (dj === 0 && (j === 0 || j === ny)) || (di === 0 && (i === 0 || i === nx));
    if (onRim) bounded = false;
  };
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) edge(i, j, 1, 0);
  for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) edge(i, j, 0, 1);
  return { points, bounded };
}

const finite = (...a) => a.every(Number.isFinite);

/** Solves the 3×3 linear system A s = b (Gaussian elimination, partial pivoting); null when singular. */
function solve3(A, b) {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < 3; k++) {
    let p = k;
    for (let i = k + 1; i < 3; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) < 1e-300) return null;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < 3; i++) {
      const m = M[i][k] / M[k][k];
      for (let j = k; j < 4; j++) M[i][j] -= m * M[k][j];
    }
  }
  const s = [0, 0, 0];
  for (let i = 2; i >= 0; i--) {
    let t = M[i][3];
    for (let j = i + 1; j < 3; j++) t -= M[i][j] * s[j];
    s[i] = t / M[i][i];
  }
  return finite(...s) ? s : null;
}

/** Residual of ∇f − λ∇g = 0, g − c = 0. */
function residual(P, c, [x, y, l]) {
  const [fx, fy] = P.df(x, y);
  const [gx, gy] = P.dg(x, y);
  return [fx - l * gx, fy - l * gy, P.g(x, y) - c];
}
const norm = (r) => Math.hypot(...r);

/** Newton's method on the Lagrange system from [x, y, λ]; null when it doesn't converge. */
export function newton(P, c, start, { iters = 40, maxStep = Infinity } = {}) {
  let z = start.slice();
  let r = residual(P, c, z);
  if (!finite(...r)) return null;
  for (let it = 0; it < iters; it++) {
    const [x, y, l] = z;
    const [fxx, fxy, fyy] = P.hf(x, y);
    const [gxx, gxy, gyy] = P.hg(x, y);
    const [gx, gy] = P.dg(x, y);
    const J = [
      [fxx - l * gxx, fxy - l * gxy, -gx],
      [fxy - l * gxy, fyy - l * gyy, -gy],
      [gx, gy, 0],
    ];
    const s = solve3(J, r.map((v) => -v));
    if (!s) return null;
    const len = Math.hypot(s[0], s[1]);
    let scale = len > maxStep ? maxStep / len : 1;
    // backtrack until the residual shrinks (or the step is tiny)
    let next = null;
    let rn = null;
    for (let k = 0; k < 12; k++) {
      const cand = [x + scale * s[0], y + scale * s[1], l + scale * s[2]];
      const rc = residual(P, c, cand);
      if (finite(...rc) && norm(rc) < norm(r) * (1 - 1e-4 * scale) + 1e-300) {
        next = cand;
        rn = rc;
        break;
      }
      scale /= 2;
    }
    if (!next) {
      // no decrease: accept if we're already at the floor of rounding error
      break;
    }
    const moved = Math.hypot(next[0] - x, next[1] - y);
    z = next;
    r = rn;
    if (moved < 1e-13 * (1 + Math.hypot(x, y)) && norm(r) < 1e-8) break;
  }
  const [x, y] = z;
  const [fx, fy] = P.df(x, y);
  const [gx, gy] = P.dg(x, y);
  const scale = 1 + Math.hypot(fx, fy) + Math.abs(z[2]) * Math.hypot(gx, gy);
  if (!finite(...z) || norm(r) > 1e-8 * scale) return null;
  if (Math.hypot(gx, gy) < 1e-12) return null;
  return z;
}

/** Local type on the curve from the bordered Hessian of L = f − λ(g − c): det > 0 max, det < 0 min. */
export function classify(P, c, x, y, l) {
  const [fxx, fxy, fyy] = P.hf(x, y);
  const [gxx, gxy, gyy] = P.hg(x, y);
  const [gx, gy] = P.dg(x, y);
  const Lxx = fxx - l * gxx;
  const Lxy = fxy - l * gxy;
  const Lyy = fyy - l * gyy;
  const det = -gx * (gx * Lyy - Lxy * gy) + gy * (gx * Lxy - Lxx * gy);
  const size = (gx * gx + gy * gy) * (Math.abs(Lxx) + Math.abs(Lxy) + Math.abs(Lyy) + 1e-300);
  if (!Number.isFinite(det) || Math.abs(det) <= 1e-7 * size) return 'flat';
  return det > 0 ? 'max' : 'min';
}

/** Every candidate in (about) the box: Newton from points along the curve, deduplicated. */
export function solve(fNode, gNode, c, box, { n = 48, maxSeeds = 240 } = {}) {
  const P = problem(fNode, gNode);
  const [x0, x1, y0, y1] = box;
  const span = Math.max(x1 - x0, y1 - y0);
  const { points, bounded } = crossings(P, c, box, n);
  const stride = Math.max(1, Math.ceil(points.length / maxSeeds));
  const found = [];
  const tol = 1e-6 * span;
  const inside = (x, y) => x >= x0 - 0.5 * (x1 - x0) && x <= x1 + 0.5 * (x1 - x0) && y >= y0 - 0.5 * (y1 - y0) && y <= y1 + 0.5 * (y1 - y0);
  for (let k = 0; k < points.length; k += stride) {
    const [x, y] = points[k];
    const [fx, fy] = P.df(x, y);
    const [gx, gy] = P.dg(x, y);
    const gg = gx * gx + gy * gy;
    if (!finite(fx, fy, gg) || gg === 0) continue;
    const z = newton(P, c, [x, y, (fx * gx + fy * gy) / gg], { maxStep: 0.2 * span });
    if (!z || !inside(z[0], z[1])) continue;
    if (found.some((p) => Math.hypot(p.x - z[0], p.y - z[1]) < tol)) continue;
    const f = P.f(z[0], z[1]);
    if (!Number.isFinite(f)) continue;
    found.push({ x: clean(z[0], span), y: clean(z[1], span), lambda: clean(z[2], 1), f: clean(f, 1), kind: classify(P, c, ...z) });
  }
  found.sort((a, b) => b.f - a.f || a.x - b.x || a.y - b.y);
  let fmax = null;
  let fmin = null;
  if (found.length) {
    fmax = found[0].f;
    fmin = found[found.length - 1].f;
    const near = (a, b) => Math.abs(a - b) <= 1e-8 * (1 + Math.abs(a));
    for (const p of found) {
      p.isMax = found.length > 1 && near(p.f, fmax) && !near(fmax, fmin);
      p.isMin = found.length > 1 && near(p.f, fmin) && !near(fmax, fmin);
    }
  }
  return { P, candidates: found, bounded, fmax, fmin, seeds: points.length };
}

/** Rounds values that are zero up to rounding error (so tables don't show 3 × 10^-17). */
const clean = (v, scale) => (Math.abs(v) < 1e-10 * Math.max(1, scale) ? 0 : v);
