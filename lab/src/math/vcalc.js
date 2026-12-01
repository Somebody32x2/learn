/**
 * Vector calculus on parsed expressions (symbolic where it reads well, numeric where it must):
 *
 *   div(F, vars) / curl(F) / grad(f, vars)       symbolic nodes (simplified)
 *   cross(a, b) / dotN(a, b)                     symbolic vector algebra on node arrays
 *   patch({ Phi, U, V, F })                      numeric surface patch: Phi(u, v) → point, Pu, Pv (exact partials)
 *   flux(patch, F)                               ∬ F · (Φ_u × Φ_v) du dv
 *   area(patch)                                  ∬ |Φ_u × Φ_v| du dv
 *   circulation(patch, F)                        ∮ F · dr around the image of the parameter rectangle (Stokes)
 *   closedness(patch)                            { closed, edges } from comparing / collapsing the four edges
 *   enclosed(patch, g)                           ∭ g dV over the solid a closed, star-shaped patch bounds, or null
 *   plain(node) → text                           the node as typed text that read() parses back (published results)
 */
import { deriv, simplify, subst, fn, V } from './sym.js';
import { gauss, gauss2, nodes } from './quad.js';

const bin = (op, left, right) => ({ type: 'bin', op, left, right });

export const cross = (a, b) => [0, 1, 2].map((i) => {
  const j = (i + 1) % 3;
  const k = (i + 2) % 3;
  return simplify(bin('-', bin('*', a[j], b[k]), bin('*', a[k], b[j])));
});

/**
 * A node as plain typed text ("x*y^2 + sin(x)"), parenthesised only where precedence needs it, so read() gives the
 * same value back. Used for results an exercise compares (a potential, a tangent plane).
 */
export function plain(node) {
  return pl(node).s;
}
const numText = (v) => String(Number(v.toPrecision(10)));
function pl(n) {
  const wrap = (r, min) => (r.p >= min ? r.s : `(${r.s})`);
  switch (n.type) {
    case 'num':
      return { s: numText(n.value), p: 5 };
    case 'const':
      return { s: n.name, p: 5 };
    case 'var':
      return { s: n.name, p: 5 };
    case 'neg':
      return { s: `-${wrap(pl(n.arg), 2)}`, p: 1.5 };
    case 'fn': {
      const a = pl(n.arg).s;
      if (n.index) return { s: `(${a})^(1/${wrap(pl(n.index), 5)})`, p: 4 };
      if (n.base) return { s: `ln(${a})/ln(${pl(n.base).s})`, p: 2 };
      return { s: `${n.name}(${a})`, p: 5 };
    }
    case 'bin': {
      const L = pl(n.left);
      const R = pl(n.right);
      if (n.op === '+' && n.right.type === 'neg') return { s: `${L.s} - ${wrap(pl(n.right.arg), 2)}`, p: 1 };
      if (n.op === '+') return { s: `${L.s} + ${wrap(R, 1.5)}`, p: 1 };
      if (n.op === '-') return { s: `${L.s} - ${wrap(R, 2)}`, p: 1 };
      if (n.op === '*') return { s: `${wrap(L, 1.5)}*${wrap(R, 2)}`, p: 2 };
      if (n.op === '/') return { s: `${wrap(L, 2)}/${wrap(R, 4)}`, p: 2 };
      return { s: `${wrap(L, 5)}^${wrap(R, 5)}`, p: 4 };
    }
    default:
      return { s: '?', p: 5 };
  }
}

export const dotN = (a, b) => simplify(a.map((x, i) => bin('*', x, b[i])).reduce((s, t) => bin('+', s, t)));
export const div = (F, vars = ['x', 'y', 'z']) => simplify(F.map((c, i) => deriv(c, vars[i])).reduce((s, t) => bin('+', s, t)));
export const grad = (f, vars) => vars.map((v) => deriv(f, v));
export function curl([P, Q, R], [x, y, z] = ['x', 'y', 'z']) {
  return [simplify(bin('-', deriv(R, y), deriv(Q, z))), simplify(bin('-', deriv(P, z), deriv(R, x))), simplify(bin('-', deriv(Q, x), deriv(P, y)))];
}
/** 2D scalar curl Q_x − P_y. */
export const curl2 = ([P, Q], [x, y] = ['x', 'y']) => simplify(bin('-', deriv(Q, x), deriv(P, y)));
/** F(Φ(u, v)) as nodes in u, v. */
export const compose = (F, Phi, vars = ['x', 'y', 'z']) => F.map((c) => simplify(subst(c, Object.fromEntries(vars.map((v, i) => [v, Phi[i]])))));

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);

/**
 * A numeric patch from symbolic Φ (nodes in u, v, parameters already bound to numbers). Partials are the exact
 * symbolic derivatives, compiled.
 */
export function patch(PhiNodes, U, Vr, { u = 'u', v = 'v' } = {}) {
  const comp = (nodes) => {
    const fs = nodes.map((n) => fn(n, [u, v]));
    return (a, b) => [fs[0](a, b), fs[1](a, b), fs[2](a, b)];
  };
  const Pu = PhiNodes.map((n) => deriv(n, u));
  const Pv = PhiNodes.map((n) => deriv(n, v));
  return { Phi: comp(PhiNodes), Pu: comp(Pu), Pv: comp(Pv), U, V: Vr, nodes: { Phi: PhiNodes, Pu, Pv } };
}

export const normalAt = (S, a, b) => cross3(S.Pu(a, b), S.Pv(a, b));

export function flux(S, F, panels = 10) {
  return gauss2((a, b) => dot3(F(...S.Phi(a, b)), normalAt(S, a, b)), S.U, S.V, panels);
}

export function area(S, panels = 10) {
  return gauss2((a, b) => len3(normalAt(S, a, b)), S.U, S.V, panels);
}

/** ∬ g dS (scalar surface integral). */
export function surfaceIntegral(S, g, panels = 10) {
  return gauss2((a, b) => g(...S.Phi(a, b)) * len3(normalAt(S, a, b)), S.U, S.V, panels);
}

/** ∮ F · dr around Φ(∂R), R the parameter rectangle traversed counter-clockwise (the boundary Stokes pairs with Φ_u × Φ_v). */
export function circulation(S, F, panels = 16) {
  const [a, b] = S.U;
  const [c, d] = S.V;
  const along = (P, fixed, which) => (t) => {
    const [s, w] = which === 'u' ? [t, fixed] : [fixed, t];
    const p = S.Phi(s, w);
    return dot3(F(...p), which === 'u' ? S.Pu(s, w) : S.Pv(s, w));
  };
  return gauss(along(S, c, 'u'), a, b, panels) + gauss(along(S, b, 'v'), c, d, panels) - gauss(along(S, d, 'u'), a, b, panels) - gauss(along(S, a, 'v'), c, d, panels);
}

/**
 * Which edges of the parameter rectangle cancel: an edge is 'seam' when it is glued to the opposite edge (same
 * points, either direction), 'pole' when it collapses to a point, else 'free'. The patch is closed when no edge is free.
 */
export function closedness(S, n = 13) {
  const [a, b] = S.U;
  const [c, d] = S.V;
  const ts = (lo, hi) => Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  const us = ts(a, b);
  const vs = ts(c, d);
  const pts = [];
  for (const s of us) for (const t of vs) pts.push(S.Phi(s, t));
  const size = Math.max(1e-9, ...[0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])) - Math.min(...pts.map((p) => p[k]))));
  const tol = 1e-6 * size;
  const edge = (fixedU, value) => (fixedU ? vs.map((t) => S.Phi(value, t)) : us.map((s) => S.Phi(s, value)));
  const isPole = (E) => E.every((p) => len3(sub3(p, E[0])) < tol);
  const glued = (E, G) => E.every((p, i) => len3(sub3(p, G[i])) < tol) || E.every((p, i) => len3(sub3(p, G[G.length - 1 - i])) < tol);
  const u0 = edge(true, a);
  const u1 = edge(true, b);
  const v0 = edge(false, c);
  const v1 = edge(false, d);
  const kind = (E, G) => (isPole(E) ? 'pole' : glued(E, G) ? 'seam' : 'free');
  const edges = { u0: kind(u0, u1), u1: kind(u1, u0), v0: kind(v0, v1), v1: kind(v1, v0) };
  return { closed: Object.values(edges).every((k) => k !== 'free'), edges, size };
}

/**
 * ∭ g dV over the solid bounded by a closed patch that is star-shaped about the centre of its sample points,
 * filled by p(s, u, v) = c + s (Φ(u, v) − c), dV = s² |(Φ − c) · (Φ_u × Φ_v)| ds du dv. Returns
 * { value, volume, outward } (outward: whether Φ_u × Φ_v points away from c), or null when the patch is not
 * star-shaped about c (the fill would fold over itself).
 */
export function enclosed(S, g, panels = 8) {
  const [a, b] = S.U;
  const [c, d] = S.V;
  const N = 14;
  const pts = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) pts.push([a + ((b - a) * (i + 0.5)) / N, c + ((d - c) * (j + 0.5)) / N]);
  const center = [0, 1, 2].map((k) => pts.reduce((s, [u, v]) => s + S.Phi(u, v)[k], 0) / pts.length);
  let pos = 0;
  let neg = 0;
  for (const [u, v] of pts) {
    const r = dot3(sub3(S.Phi(u, v), center), normalAt(S, u, v));
    if (r > 1e-9) pos++;
    else if (r < -1e-9) neg++;
  }
  if (pos && neg) return null;
  const outward = pos > 0;
  // the surface point and |(Φ − c) · N| once per (u, v) node; only g is evaluated along each ray
  const sNodes = nodes(0, 1, 2);
  let value = 0;
  let volume = 0;
  for (const [u, wu] of nodes(a, b, panels)) {
    for (const [v, wv] of nodes(c, d, panels)) {
      const q = sub3(S.Phi(u, v), center);
      const J = Math.abs(dot3(q, normalAt(S, u, v))) * wu * wv;
      if (!Number.isFinite(J)) continue;
      for (const [s, ws] of sNodes) {
        const w = J * s * s * ws;
        volume += w;
        const val = g(center[0] + s * q[0], center[1] + s * q[1], center[2] + s * q[2]);
        if (Number.isFinite(val)) value += w * val;
      }
    }
  }
  return { value, volume, outward, center };
}

export { V };
