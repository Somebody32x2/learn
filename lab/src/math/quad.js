/**
 * Fixed-cost numeric integration for live calculators: composite Gauss–Legendre (8 nodes per panel), so a slider
 * drag never waits on an adaptive rule chasing a singularity. Exact for polynomials up to degree 15 per panel;
 * smooth integrands converge fast as panels are added.
 *
 *   gauss(f, a, b, panels = 16)                       ∫_a^b f
 *   gauss2(f, [a, b], [c, d], panels = 12)            ∫∫ f(u, v) over a rectangle (or [c(u), d(u)] bounds)
 *   gauss3(f, [a, b], [c, d], [e, g], panels = 6)     ∫∫∫ f(u, v, w); inner bounds may be functions of the outer ones
 *   nodes(a, b, panels) → [[x, w], …]                 the points and weights themselves
 */

// 8-point Gauss–Legendre on [-1, 1]
const X = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498, 0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363];
const W = [0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620, 0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763];

export function nodes(a, b, panels = 16) {
  const out = [];
  const h = (b - a) / panels;
  for (let p = 0; p < panels; p++) {
    const m = a + (p + 0.5) * h;
    for (let i = 0; i < 8; i++) out.push([m + (h / 2) * X[i], (h / 2) * W[i]]);
  }
  return out;
}

const finite = (v) => (Number.isFinite(v) ? v : 0);
const at = (bound, ...args) => (typeof bound === 'function' ? bound(...args) : bound);

/** ∫_a^b f(x) dx. Non-finite samples count as 0 (an integrable singularity at a node would otherwise poison the sum). */
export function gauss(f, a, b, panels = 16) {
  let s = 0;
  for (const [x, w] of nodes(a, b, panels)) s += w * finite(f(x));
  return s;
}

export function gauss2(f, [a, b], [c, d], panels = 12) {
  let s = 0;
  for (const [u, wu] of nodes(a, b, panels)) {
    const lo = at(c, u);
    const hi = at(d, u);
    for (const [v, wv] of nodes(lo, hi, panels)) s += wu * wv * finite(f(u, v));
  }
  return s;
}

export function gauss3(f, [a, b], [c, d], [e, g], panels = 6) {
  let s = 0;
  for (const [u, wu] of nodes(a, b, panels)) {
    const lo = at(c, u);
    const hi = at(d, u);
    for (const [v, wv] of nodes(lo, hi, panels)) {
      const lo2 = at(e, u, v);
      const hi2 = at(g, u, v);
      for (const [w, ww] of nodes(lo2, hi2, panels)) s += wu * wv * ww * finite(f(u, v, w));
    }
  }
  return s;
}
