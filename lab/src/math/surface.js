/**
 * Graphs z = f(x, y): partial derivatives, the second-derivative test, critical points found numerically in a
 * window, the tangent plane and directional derivatives.
 *
 *   partials(node) → { fx, fy, fxx, fxy, fyy }          symbolic (sym.js deriv)
 *   compile({ f, fx, … }) → { f, fx, … }                 the same nodes as functions of (x, y)
 *   classify(fxx, fxy, fyy) → { D, kind }                kind: 'min' | 'max' | 'saddle' | 'inconclusive'
 *   criticalPoints(F, X, Y, { seeds, max }) → { points, more }   Newton from a grid of seeds, deduplicated
 *   heightRange(f, X, Y, n) → [lo, hi]                   z range of the graph, ignoring blow-ups
 *   tangentPlane(f0, fx, fy, x0, y0) → { a, b, c }        z = a x + b y + c
 *   directional(fx, fy, theta) → D_u f                   u = ⟨cos θ, sin θ⟩
 *   planeText({ a, b, c }) → "2*x + 1.2*y - 1.36"         z = a x + b y + c as typed text (6 significant digits)
 *   steepest(fx, fy) → { slope, angle }                  |∇f| and the direction of ∇f in degrees [0, 360) (null if flat)
 */
import { deriv, fn } from './sym.js';

export function partials(node) {
  const fx = deriv(node, 'x');
  const fy = deriv(node, 'y');
  return { fx, fy, fxx: deriv(fx, 'x'), fxy: deriv(fx, 'y'), fyy: deriv(fy, 'y') };
}

export function compile(nodes) {
  return Object.fromEntries(Object.entries(nodes).map(([k, n]) => [k, fn(n, ['x', 'y'])]));
}

/** The second-derivative test with D = f_xx f_yy − f_xy²; |D| within rounding of 0 is inconclusive. */
export function classify(fxx, fxy, fyy) {
  const D = fxx * fyy - fxy * fxy;
  const scale = Math.max(1e-3, Math.abs(fxx), Math.abs(fxy), Math.abs(fyy));
  if (!Number.isFinite(D)) return { D, kind: 'inconclusive' };
  if (Math.abs(D) <= 1e-7 * scale * scale) return { D, kind: 'inconclusive' };
  if (D < 0) return { D, kind: 'saddle' };
  return { D, kind: fxx > 0 ? 'min' : 'max' };
}

/**
 * Critical points of f in [x0, x1] × [y0, y1]: Newton's method on ∇f = 0 (damped least squares, so a singular
 * Hessian still steps) from a seeds × seeds grid of cell centres, kept when |∇f| is negligible and the point lies in
 * the window, merged when closer than 1/1000 of the window. F holds f, fx, fy, fxx, fxy, fyy as functions of (x, y).
 * `more` is true when more than `max` were found (a curve of critical points, or a constant function).
 */
export function criticalPoints(F, [x0, x1], [y0, y1], { seeds = 10, max = 24 } = {}) {
  const span = Math.max(x1 - x0, y1 - y0);
  const merge = 1e-3 * span;
  const found = [];
  for (let i = 0; i < seeds; i++) {
    for (let j = 0; j < seeds; j++) {
      const p = newton(F, x0 + ((x1 - x0) * (i + 0.5)) / seeds, y0 + ((y1 - y0) * (j + 0.5)) / seeds, span);
      if (!p) continue;
      if (p.x < x0 - merge || p.x > x1 + merge || p.y < y0 - merge || p.y > y1 + merge) continue;
      const twin = found.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < merge);
      if (!twin) found.push(p);
      else if (p.g < twin.g) Object.assign(twin, p);
    }
  }
  // snapped coordinates read better (0, not 3e-17), but a removable singularity there (sin r / r) falls back
  const snap = (v) => (Math.abs(v) < 1e-9 * span ? 0 : v);
  const at = (g, x, y, sx, sy) => {
    const v = g(sx, sy);
    return Number.isFinite(v) ? v : g(x, y);
  };
  const points = found
    .map(({ x, y }) => {
      const sx = snap(x);
      const sy = snap(y);
      const fxx = at(F.fxx, x, y, sx, sy);
      const fxy = at(F.fxy, x, y, sx, sy);
      const fyy = at(F.fyy, x, y, sx, sy);
      return { x: sx, y: sy, z: at(F.f, x, y, sx, sy), fxx, fxy, fyy, ...classify(fxx, fxy, fyy) };
    })
    .filter((p) => Number.isFinite(p.z));
  // over the cap, keep the classified points first (a ring of degenerate maxima shouldn't crowd out a minimum)
  const byKind = (p) => (p.kind === 'inconclusive' ? 1 : 0);
  const kept = points.sort((p, q) => byKind(p) - byKind(q)).slice(0, max);
  return { points: kept.sort((p, q) => p.x - q.x || p.y - q.y), more: points.length > max };
}

function newton(F, x, y, span) {
  const maxStep = 0.5 * span;
  for (let it = 0; it < 120; it++) {
    const gx = F.fx(x, y);
    const gy = F.fy(x, y);
    const a = F.fxx(x, y);
    const b = F.fxy(x, y);
    const d = F.fyy(x, y);
    if (![gx, gy, a, b, d].every(Number.isFinite)) return null;
    // (HᵀH + μI) δ = −Hᵀg with H = [[a, b], [b, d]] symmetric: plain Newton unless H is (nearly) singular
    const h11 = a * a + b * b;
    const h12 = a * b + b * d;
    const h22 = b * b + d * d;
    const mu = 1e-12 * (h11 + h22) + 1e-300;
    const r1 = -(a * gx + b * gy);
    const r2 = -(b * gx + d * gy);
    const det = (h11 + mu) * (h22 + mu) - h12 * h12;
    if (!(Math.abs(det) > 0)) {
      if (gx === 0 && gy === 0) return { x, y, g: 0 };
      return null;
    }
    let dx = (r1 * (h22 + mu) - r2 * h12) / det;
    let dy = (r2 * (h11 + mu) - r1 * h12) / det;
    const L = Math.hypot(dx, dy);
    if (!Number.isFinite(L)) return null;
    if (L > maxStep) {
      dx *= maxStep / L;
      dy *= maxStep / L;
    }
    x += dx;
    y += dy;
    if (Math.abs(x) > 1e3 * span + 1e3 || Math.abs(y) > 1e3 * span + 1e3) return null;
    if (L < 1e-13 * span) break;
  }
  const g = Math.hypot(F.fx(x, y), F.fy(x, y));
  const scale = Math.max(1, Math.abs(F.fxx(x, y)) + Math.abs(F.fyy(x, y)) + Math.abs(F.fxy(x, y))) * span;
  return g <= 1e-7 * scale ? { x, y, g } : null;
}

/**
 * [lo, hi] of f on an (n + 1)² grid of the window; when a few samples blow up (1/r near 0), the 2nd and 98th
 * percentiles stretched a little instead, so the graph isn't flattened by one spike.
 */
export function heightRange(f, [x0, x1], [y0, y1], n = 40) {
  const zs = [];
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const z = f(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * j) / n);
      if (Number.isFinite(z)) zs.push(z);
    }
  }
  if (!zs.length) return [-1, 1];
  zs.sort((p, q) => p - q);
  let lo = zs[0];
  let hi = zs[zs.length - 1];
  const qlo = zs[Math.floor(0.02 * (zs.length - 1))];
  const qhi = zs[Math.ceil(0.98 * (zs.length - 1))];
  const core = qhi - qlo;
  if (core > 0 && hi - lo > 6 * core) {
    lo = Math.max(lo, qlo - 0.5 * core);
    hi = Math.min(hi, qhi + 0.5 * core);
  }
  if (!(hi - lo > 1e-9)) {
    const m = (lo + hi) / 2;
    return [m - 1, m + 1];
  }
  return [lo, hi];
}

export function tangentPlane(f0, fx, fy, x0, y0) {
  return { a: fx, b: fy, c: f0 - fx * x0 - fy * y0 };
}

export const directional = (fx, fy, theta) => fx * Math.cos(theta) + fy * Math.sin(theta);

const sig = (x) => String(Number(x.toPrecision(6)));

/** The plane z = a x + b y + c as typed text, zero terms dropped (read() parses it back). */
export function planeText({ a, b, c }) {
  const terms = [];
  for (const [k, v] of [[a, 'x'], [b, 'y'], [c, '']]) {
    if (Math.abs(k) < 1e-12) continue;
    const m = Number(Math.abs(k).toPrecision(6));
    const body = v ? (m === 1 ? v : `${sig(m)}*${v}`) : sig(m);
    terms.push(terms.length ? `${k < 0 ? '-' : '+'} ${body}` : `${k < 0 ? '-' : ''}${body}`);
  }
  return terms.join(' ') || '0';
}

/** The steepest slope |∇f| and the compass angle of ∇f (degrees, counter-clockwise from +x); angle null when ∇f = 0. */
export function steepest(fx, fy) {
  const slope = Math.hypot(fx, fy);
  return { slope, angle: slope > 1e-9 ? (((Math.atan2(fy, fx) * 180) / Math.PI) + 360) % 360 : null };
}
