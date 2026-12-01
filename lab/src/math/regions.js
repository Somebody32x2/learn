/**
 * Iterated double and triple integrals with expression bounds, in five coordinate systems:
 *
 *   SYSTEMS[key]                     { dim, vars (outer → inner), d (TeX of the order), jac (TeX), map (TeX) }
 *     yx     dA = dy dx      x ∈ [a, b], y ∈ [g1(x), g2(x)]
 *     xy     dA = dx dy      y ∈ [c, d], x ∈ [h1(y), h2(y)]
 *     polar  dA = r dr dθ    θ ∈ [α, β], r ∈ [h1(θ), h2(θ)]
 *     rect3  dV = dz dy dx   x, y(x), z(x, y)
 *     cyl    dV = r dz dr dθ θ, r(θ), z(θ, r)
 *     sph    dV = ρ² sin φ dρ dφ dθ   θ, φ(θ), ρ(θ, φ)
 *
 *   bounds = { outer: [a, b], mid: (u) => [lo, hi], inner: (u, v) => [lo, hi] }   (inner only in 3D)
 *   f7(x, y, z, r, θ, φ, ρ)          the integrand, given every coordinate of the point
 *
 *   integrate(key, bounds, f7, { panels }) → { value, measure, average }   ∫ f dA|dV, area|volume, value / measure
 *   slice(key, bounds, f7, u, v?) → number                                   the inner integrals at a fixed outer value
 *                                                                            u (and middle value v in 3D), Jacobian included
 *   point(key, bounds) → (s, t, q) ∈ [0, 1]³ → [x, y, z]                    the region swept by unit parameters
 *   faces(key, bounds) → [{ key, map(s, t) → [x, y, z], edges }]            boundary pieces of a 3D region
 *   samples(key, bounds, n) → [[x, y, z], …]                                 points filling the region (for fitting)
 *   integrandNode(fNode, key) → node                                         f in the system's variables times the Jacobian
 *   jacobianNode(key), forbidden(fNode, key) → coordinates f may not use in this system (z, φ, ρ in 2D)
 */
import { nodes } from './quad.js';
import { read, simplify, subst, dependsOn } from './sym.js';

const ALL = ['x', 'y', 'z', 'r', 'theta', 'phi', 'rho'];
const TAU = 2 * Math.PI;

export const SYSTEMS = {
  yx: { dim: 2, vars: ['x', 'y'], d: 'dy\\,dx', jac: '1', map: '' },
  xy: { dim: 2, vars: ['y', 'x'], d: 'dx\\,dy', jac: '1', map: '' },
  polar: { dim: 2, vars: ['theta', 'r'], d: 'dr\\,d\\theta', jac: 'r', map: 'x = r\\cos\\theta,\\; y = r\\sin\\theta' },
  rect3: { dim: 3, vars: ['x', 'y', 'z'], d: 'dz\\,dy\\,dx', jac: '1', map: '' },
  cyl: { dim: 3, vars: ['theta', 'r', 'z'], d: 'dz\\,dr\\,d\\theta', jac: 'r', map: 'x = r\\cos\\theta,\\; y = r\\sin\\theta,\\; z = z' },
  sph: { dim: 3, vars: ['theta', 'phi', 'rho'], d: 'd\\rho\\,d\\phi\\,d\\theta', jac: '\\rho^{2}\\sin\\phi', map: 'x = \\rho\\sin\\phi\\cos\\theta,\\; y = \\rho\\sin\\phi\\sin\\theta,\\; z = \\rho\\cos\\phi' },
};

/** Point and Jacobian of system coordinates (u, v, w) in iteration order, written into `out` = [x, y, z, r, θ, φ, ρ, J]. */
const COORDS = {
  yx(u, v, w, o) {
    rect(u, v, 0, o);
  },
  xy(u, v, w, o) {
    rect(v, u, 0, o);
  },
  rect3(u, v, w, o) {
    rect(u, v, w, o);
  },
  polar(t, r, w, o) {
    o[0] = r * Math.cos(t);
    o[1] = r * Math.sin(t);
    o[2] = 0;
    o[3] = r;
    o[4] = t;
    o[5] = Math.PI / 2;
    o[6] = Math.abs(r);
    o[7] = r;
  },
  cyl(t, r, z, o) {
    o[0] = r * Math.cos(t);
    o[1] = r * Math.sin(t);
    o[2] = z;
    o[3] = r;
    o[4] = t;
    o[6] = Math.hypot(r, z);
    o[5] = o[6] ? Math.acos(z / o[6]) : 0;
    o[7] = r;
  },
  sph(t, p, rho, o) {
    const s = Math.sin(p);
    o[0] = rho * s * Math.cos(t);
    o[1] = rho * s * Math.sin(t);
    o[2] = rho * Math.cos(p);
    o[3] = rho * s;
    o[4] = t;
    o[5] = p;
    o[6] = rho;
    o[7] = rho * rho * s;
  },
};

function rect(x, y, z, o) {
  o[0] = x;
  o[1] = y;
  o[2] = z;
  o[3] = Math.hypot(x, y);
  o[4] = Math.atan2(y, x);
  o[6] = Math.hypot(x, y, z);
  o[5] = o[6] ? Math.acos(z / o[6]) : 0;
  o[7] = 1;
}

const system = (key) => {
  const s = SYSTEMS[key];
  if (!s) throw new Error(`Unknown coordinate system ${key}.`);
  return s;
};

/** ∫ f dA or ∫ f dV over the iterated region, with the region's area or volume, by composite Gauss–Legendre. */
export function integrate(key, { outer: [a, b], mid, inner }, f7, { panels } = {}) {
  const sys = system(key);
  const coords = COORDS[key];
  const o = new Float64Array(8);
  let value = 0;
  let measure = 0;
  const add = (u, v, w, wt) => {
    coords(u, v, w, o);
    const J = o[7] * wt;
    if (!Number.isFinite(J)) return;
    measure += J;
    const fv = f7(o[0], o[1], o[2], o[3], o[4], o[5], o[6]);
    if (Number.isFinite(fv)) value += fv * J;
  };
  const n = panels ?? (sys.dim === 2 ? 12 : 5);
  for (const [u, wu] of nodes(a, b, n)) {
    const [lo, hi] = mid(u);
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) continue;
    for (const [v, wv] of nodes(lo, hi, n)) {
      if (sys.dim === 2) {
        add(u, v, 0, wu * wv);
        continue;
      }
      const [lo2, hi2] = inner(u, v);
      if (!Number.isFinite(lo2) || !Number.isFinite(hi2)) continue;
      for (const [w, ww] of nodes(lo2, hi2, n)) add(u, v, w, wu * wv * ww);
    }
  }
  return { value, measure, average: measure ? value / measure : NaN };
}

/**
 * The integrals left once the outer variable is fixed at u (and, in 3D, the middle one at v): the inner integral of
 * f times the Jacobian, A(u) = ∫ f J dv in 2D, A(u) = ∫∫ f J dw dv or B(u, v) = ∫ f J dw in 3D.
 */
export function slice(key, { mid, inner }, f7, u, v, { panels } = {}) {
  const sys = system(key);
  const coords = COORDS[key];
  const o = new Float64Array(8);
  const n = panels ?? (sys.dim === 2 ? 12 : 5);
  const term = (a, b, c) => {
    coords(a, b, c, o);
    const fv = f7(o[0], o[1], o[2], o[3], o[4], o[5], o[6]) * o[7];
    return Number.isFinite(fv) ? fv : 0;
  };
  const line = (lo, hi, g) => {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return 0;
    let s = 0;
    for (const [t, w] of nodes(lo, hi, n)) s += w * g(t);
    return s;
  };
  if (sys.dim === 2) return line(...mid(u), (t) => term(u, t, 0));
  if (v !== undefined) return line(...inner(u, v), (w) => term(u, v, w));
  return line(...mid(u), (t) => line(...inner(u, t), (w) => term(u, t, w)));
}

/** The region as the image of the unit square (2D) or cube (3D): s sweeps the outer variable, t the middle, q the inner. */
export function point(key, { outer: [a, b], mid, inner }) {
  const sys = system(key);
  const coords = COORDS[key];
  const o = new Float64Array(8);
  return (s, t, q = 0) => {
    const u = a + (b - a) * s;
    const [lo, hi] = mid(u);
    const v = lo + (hi - lo) * t;
    let w = 0;
    if (sys.dim === 3) {
      const [lo2, hi2] = inner(u, v);
      w = lo2 + (hi2 - lo2) * q;
    }
    coords(u, v, w, o);
    return [o[0], o[1], o[2]];
  };
}

/** True when the outer variable is θ and its range is a whole turn (the two end faces coincide inside the solid). */
export const fullTurn = (key, [a, b]) => system(key).vars[0] === 'theta' && b - a >= TAU - 1e-9;

/** Filling points of the region (n + 1 per parameter), for fitting a view around it. */
export function samples(key, bounds, n = 8) {
  const P = point(key, bounds);
  const out = [];
  const nq = system(key).dim === 3 ? n : 0;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= nq; k++) out.push(P(i / n, j / n, nq ? k / nq : 0));
  return out;
}

/**
 * Boundary pieces of a 3D iterated region, each a map of the unit square (s, t): the inner bounds (`inner-lo`,
 * `inner-hi`: bottom and top in z, say), the middle bounds (`mid-lo`, `mid-hi`) and the outer ends (`outer-lo`,
 * `outer-hi`). Pieces that collapse to a curve or a point (r = 0, φ = 0, ρ = 0) are left out, and so are the outer ends
 * of a full turn in θ. `edges` lists the sides of each piece that are real edges of the solid.
 */
export function faces(key, bounds) {
  const P = point(key, bounds);
  const turn = fullTurn(key, bounds.outer);
  const list = [
    { key: 'inner-lo', map: (s, t) => P(s, t, 0), edges: turn ? ['v0', 'v1'] : ['u0', 'u1', 'v0', 'v1'] },
    { key: 'inner-hi', map: (s, t) => P(s, t, 1), edges: turn ? ['v0', 'v1'] : ['u0', 'u1', 'v0', 'v1'] },
    { key: 'mid-lo', map: (s, t) => P(s, 0, t), edges: turn ? ['v0', 'v1'] : ['u0', 'u1', 'v0', 'v1'] },
    { key: 'mid-hi', map: (s, t) => P(s, 1, t), edges: turn ? ['v0', 'v1'] : ['u0', 'u1', 'v0', 'v1'] },
  ];
  if (!turn) {
    list.push({ key: 'outer-lo', map: (s, t) => P(0, s, t), edges: ['u0', 'u1', 'v0', 'v1'] });
    list.push({ key: 'outer-hi', map: (s, t) => P(1, s, t), edges: ['u0', 'u1', 'v0', 'v1'] });
  }
  const pts = samples(key, bounds, 4);
  let span = 0;
  for (let k = 0; k < 3; k++) {
    const vals = pts.map((p) => p[k]).filter(Number.isFinite);
    if (vals.length) span = Math.max(span, Math.max(...vals) - Math.min(...vals));
  }
  const tiny = 1e-6 * Math.max(span * span, 1e-12);
  return list.filter((f) => faceArea(f.map) > tiny);
}

/** Rough area of a unit-square map (8 × 8 cells, two triangles each). */
function faceArea(map, n = 8) {
  let A = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const p = map(i / n, j / n);
      const q = map((i + 1) / n, j / n);
      const r = map(i / n, (j + 1) / n);
      const s = map((i + 1) / n, (j + 1) / n);
      A += tri(p, q, s) + tri(p, s, r);
    }
  }
  return Number.isFinite(A) ? A : 0;
}

function tri(p, q, r) {
  const a = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const b = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  return Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2;
}

// ---------------------------------------------------------------- symbolic

const N = (text) => read(text, { vars: ALL, params: false }).node;

/** How each coordinate is written in a system's own variables (θ stays θ in rectangular coordinates). */
const SUBST = {
  rect: { r: 'sqrt(x^2 + y^2)', rho: 'sqrt(x^2 + y^2 + z^2)', phi: 'arccos(z/sqrt(x^2 + y^2 + z^2))' },
  polar: { x: 'r cos(theta)', y: 'r sin(theta)' },
  cyl: { x: 'r cos(theta)', y: 'r sin(theta)', rho: 'sqrt(r^2 + z^2)', phi: 'arccos(z/sqrt(r^2 + z^2))' },
  sph: { x: 'rho sin(phi) cos(theta)', y: 'rho sin(phi) sin(theta)', z: 'rho cos(phi)', r: 'rho sin(phi)' },
};
const JAC = { yx: '1', xy: '1', rect3: '1', polar: 'r', cyl: 'r', sph: 'rho^2 sin(phi)' };
const substFor = (key) => SUBST[key === 'yx' || key === 'xy' || key === 'rect3' ? 'rect' : key];

export const jacobianNode = (key) => N(JAC[key]);

/** f written in the system's variables (every other coordinate substituted), times the Jacobian, simplified. */
export function integrandNode(fNode, key) {
  system(key);
  const map = Object.fromEntries(Object.entries(substFor(key)).map(([k, t]) => [k, N(t)]));
  const g = simplify(subst(fNode, map));
  if (JAC[key] === '1') return g;
  return simplify({ type: 'bin', op: '*', left: g, right: jacobianNode(key) });
}

/** Coordinates f uses that make no sense in this system (z, φ, ρ in a double integral). */
export function forbidden(fNode, key) {
  if (system(key).dim === 3) return [];
  return ['z', 'phi', 'rho'].filter((v) => dependsOn(fNode, v));
}
