/**
 * Space curves r(t) = ⟨x(t), y(t), z(t)⟩: symbolic derivatives, the Frenet frame, curvature, torsion, the
 * osculating circle and arc length.
 *
 *   curveOf(r, { v = 't', params = [] }) → { nodes: { r, d1, d2, d3 }, at(values) → curve }
 *       r: three nodes; d1, d2, d3 their derivatives in v (simplified). at(values) binds the parameters (in the
 *       order of `params`) and returns { r, d1, d2, d3 }: t → [x, y, z].
 *   frenet(curve, t) → { p, v, a, j, speed, vxa, T, N, B, kappa, tau, aT, aN, radius, center, straight, singular, finite }
 *       vxa = r′ × r″ (B is it normalised; |vxa| / speed³ = κ).
 *       κ = |r′ × r″| / |r′|³, τ = (r′ × r″) · r‴ / |r′ × r″|²; where r′ ∥ r″ (straight) κ = 0 and N, B, τ are null.
 *   arcLength(curve, a, b, panels = 16) → ∫_a^b |r′(t)| dt (negative when b < a)
 *   oscCircle(f, n = 96) → n + 1 points of the osculating circle, starting and ending at r(t)
 *   sample(curve, [a, b], n = 200) → n + 1 points of r
 *   planarity(curve, [a, b], n = 40) → { line, plane }: κ = 0 everywhere / τ = 0 wherever κ ≠ 0, at n sample points
 */
import { deriv, fn } from './sym.js';
import { gauss } from './quad.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const finite = (a) => a.every(Number.isFinite);

export function curveOf(r, { v = 't', params = [] } = {}) {
  const d1 = r.map((n) => deriv(n, v));
  const d2 = d1.map((n) => deriv(n, v));
  const d3 = d2.map((n) => deriv(n, v));
  const vars = [v, ...params];
  const [F0, F1, F2, F3] = [r, d1, d2, d3].map((ns) => ns.map((n) => fn(n, vars)));
  return {
    nodes: { r, d1, d2, d3 },
    params,
    at(values = []) {
      const ev = ([fx, fy, fz]) => (values.length ? (t) => [fx(t, ...values), fy(t, ...values), fz(t, ...values)] : (t) => [fx(t), fy(t), fz(t)]);
      return { r: ev(F0), d1: ev(F1), d2: ev(F2), d3: ev(F3) };
    },
  };
}

export function frenet(c, t) {
  const p = c.r(t);
  const v = c.d1(t);
  const a = c.d2(t);
  const j = c.d3(t);
  const ok = finite(p) && finite(v) && finite(a) && finite(j);
  const speed = norm(v);
  const vxa = cross(v, a);
  const cn = norm(vxa);
  const singular = !ok || !(speed > 1e-12);
  const out = { t, p, v, a, j, speed, vxa, finite: ok, singular, T: null, N: null, B: null, kappa: NaN, tau: NaN, aT: NaN, aN: NaN, radius: NaN, center: null, straight: false };
  if (singular) return out;
  out.T = scale(v, 1 / speed);
  out.aT = dot(v, a) / speed;
  out.aN = cn / speed;
  out.straight = cn <= 1e-9 * speed * norm(a);
  if (out.straight) {
    out.kappa = 0;
    out.aN = 0;
    out.radius = Infinity;
    return out;
  }
  out.kappa = cn / speed ** 3;
  out.B = scale(vxa, 1 / cn);
  out.N = cross(out.B, out.T);
  out.tau = dot(vxa, j) / (cn * cn);
  out.radius = 1 / out.kappa;
  out.center = add(p, scale(out.N, out.radius));
  return out;
}

export const arcLength = (c, a, b, panels = 16) => gauss((t) => norm(c.d1(t)), a, b, panels);

export function oscCircle(f, n = 96) {
  if (!f.center) return [];
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const th = (2 * Math.PI * i) / n;
    // θ = 0 at r(t): center − R N; turning toward T
    pts.push(add(f.center, add(scale(f.N, -f.radius * Math.cos(th)), scale(f.T, f.radius * Math.sin(th)))));
  }
  return pts;
}

export function sample(c, [a, b], n = 200) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(c.r(a + ((b - a) * i) / n));
  return pts;
}

export function planarity(c, [a, b], n = 40) {
  let line = true;
  let plane = true;
  let seen = 0;
  for (let i = 0; i <= n; i++) {
    const f = frenet(c, a + ((b - a) * (i + 0.37)) / (n + 1));
    if (f.singular) continue;
    seen++;
    if (f.straight) continue;
    line = false;
    if (Math.abs(f.tau) > 1e-7 * Math.max(1, f.kappa)) plane = false;
  }
  return seen ? { line, plane } : { line: false, plane: false };
}
