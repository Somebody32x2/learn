/**
 * Figure helpers shared by the tools: fitting a 3D space or a 2D plane around what will be drawn.
 *
 *   niceStep(span, target = 5) → 1, 2, 5 × 10^k                  a tick step giving about `target` ticks
 *   bounds(points) → [[x0, x1], [y0, y1], [z0, z1]]                of finite points
 *   fitSpace(s, points, { pad = 0.12, origin = true, ...space3d opts }) → sp   a canvas space around the points
 *   fitRange([lo, hi], { pad, origin }) → [lo, hi]                 one padded axis range
 */
export function niceStep(span, target = 5) {
  const raw = Math.abs(span) / target || 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

export function bounds(points) {
  const b = [[Infinity, -Infinity], [Infinity, -Infinity], [Infinity, -Infinity]];
  for (const p of points) {
    if (!p.every(Number.isFinite)) continue;
    for (let k = 0; k < p.length; k++) {
      b[k][0] = Math.min(b[k][0], p[k]);
      b[k][1] = Math.max(b[k][1], p[k]);
    }
  }
  return b.map(([lo, hi]) => (Number.isFinite(lo) ? [lo, hi] : [-1, 1]));
}

export function fitRange([lo, hi], { pad = 0.12, origin = true, min = 1 } = {}) {
  if (origin) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  let span = hi - lo;
  if (span < min) {
    const m = (lo + hi) / 2;
    lo = m - min / 2;
    hi = m + min / 2;
    span = min;
  }
  return [lo - pad * span, hi + pad * span];
}

/** A canvas 3D space whose box holds every point (equal aspect), with ticks every nice step; sized so a tall box
 *  still has room for the z-axis name above it. */
export function fitSpace(s, points, { pad = 0.12, origin = true, x = 480, y = 324, size = 440, ...opts } = {}) {
  const b = bounds(points);
  const spans = b.map(([lo, hi]) => hi - lo);
  const big = Math.max(...spans, 1e-6);
  const range = b.map((r) => fitRange(r, { pad, origin, min: big * 0.25 }));
  const step = niceStep(Math.max(...range.map(([lo, hi]) => hi - lo)), 4);
  return s.space3d({ x, y, size, range, ticks: step, floor: false, ...opts });
}

/** Samples f(u, v) on an n × n grid of [a, b] × [c, d] (cell corners). */
export function grid([a, b], [c, d], f, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) out.push(f(a + ((b - a) * i) / n, c + ((d - c) * j) / n));
  return out;
}
