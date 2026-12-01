/**
 * Green's theorem, numerically, for a plane field F(x, y) → [P, Q] and a closed parametric curve r(t), t ∈ [a, b]:
 *
 *   fieldSym([P, Q]) → { div, curl }        symbolic P_x + Q_y and Q_x − P_y (nodes)
 *   loop(r, dr, [a, b]) → C                 the curve: samples, box, size, closed?, signed area, centroid, length
 *   lineIntegrals(C, F) → { circulation, flux, scale }
 *        circulation ∮ F · dr, flux ∮ F · n ds with n ds = ⟨y′, −x′⟩ dt (outward when C runs counter-clockwise),
 *        scale ∮ |F| |r′| dt (the size the two can be compared at)
 *   regionIntegrals(C, gs) → { values, area, method, centre, simple }
 *        ∬ w g dA for each g, where w(x, y) is the winding number of C about (x, y): +1 inside a counter-clockwise
 *        loop, −1 inside a clockwise one, so Green's theorem ∮ F · dr = ∬ w (Q_x − P_y) dA holds for every closed C.
 *        method 'star': C is star-shaped about `centre`, filled by c + s (r(t) − c), dA = s (r − c) × r′ ds dt.
 *        method 'slices': any other closed curve, cut into horizontal slices at the crossings of C.
 *   blowup(C, F) → null | { at: [x, y], kind: 'undefined' | 'large' }   a point inside C where F breaks down
 *
 * Everything is fixed-cost Gauss–Legendre (quad.js), so a slider drag never waits.
 */
import { div as div3, curl2 } from './vcalc.js';
import { nodes } from './quad.js';

const ok = (v) => Number.isFinite(v);
const TAU = 2 * Math.PI;

export const fieldSym = ([P, Q]) => ({ div: div3([P, Q], ['x', 'y']), curl: curl2([P, Q]) });

/** The curve as numbers: r(t), r′(t) (both → [x, y]) on [a, b]. */
export function loop(r, dr, [a, b], { panels = 32, samples = 400 } = {}) {
  const ts = Array.from({ length: samples + 1 }, (_, i) => a + ((b - a) * i) / samples);
  const pts = ts.map((t) => r(t));
  const vel = ts.map((t) => dr(t));
  const box = [[Infinity, -Infinity], [Infinity, -Infinity]];
  for (const p of pts) {
    if (!ok(p[0]) || !ok(p[1])) continue;
    for (let k = 0; k < 2; k++) {
      box[k][0] = Math.min(box[k][0], p[k]);
      box[k][1] = Math.max(box[k][1], p[k]);
    }
  }
  const finite = ok(box[0][0]);
  const size = finite ? Math.max(box[0][1] - box[0][0], box[1][1] - box[1][0], 1e-9) : 1;
  const ends = [r(a), r(b)];
  const gap = Math.hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]);
  let area = 0;
  let mx = 0;
  let my = 0;
  let length = 0;
  for (const [t, w] of nodes(a, b, panels)) {
    const [x, y] = r(t);
    const [xp, yp] = dr(t);
    if (!ok(x) || !ok(y) || !ok(xp) || !ok(yp)) continue;
    area += (w * (x * yp - y * xp)) / 2;
    mx += (w * x * x * yp) / 2;
    my -= (w * y * y * xp) / 2;
    length += w * Math.hypot(xp, yp);
  }
  const good = pts.filter((p) => ok(p[0]) && ok(p[1]));
  const mean = good.length ? [0, 1].map((k) => good.reduce((s, p) => s + p[k], 0) / good.length) : [0, 0];
  const centroid = Math.abs(area) > 1e-9 * size * size ? [mx / area, my / area] : mean;
  return { r, dr, T: [a, b], panels, ts, pts, vel, box, size, gap, closed: finite && ok(gap) && gap <= 1e-6 * size, finite, area, centroid, mean, length };
}

export function lineIntegrals(C, F) {
  let circulation = 0;
  let flux = 0;
  let scale = 0;
  for (const [t, w] of nodes(C.T[0], C.T[1], C.panels)) {
    const [x, y] = C.r(t);
    const [xp, yp] = C.dr(t);
    const [P, Q] = F(x, y);
    const c = P * xp + Q * yp;
    const f = P * yp - Q * xp;
    if (ok(c)) circulation += w * c;
    if (ok(f)) flux += w * f;
    const m = Math.hypot(P, Q) * Math.hypot(xp, yp);
    if (ok(m)) scale += w * m;
  }
  return { circulation, flux, scale };
}

/** A point C is star-shaped about (every ray from it meets C once), or null. */
function starCentre(C) {
  const [[x0, x1], [y0, y1]] = C.box;
  for (const c of [C.centroid, C.mean, [(x0 + x1) / 2, (y0 + y1) / 2], [0, 0]]) {
    if (!ok(c[0]) || !ok(c[1])) continue;
    let pos = 0;
    let neg = 0;
    let M = 0;
    const J = C.pts.map((p, i) => (p[0] - c[0]) * C.vel[i][1] - (p[1] - c[1]) * C.vel[i][0]);
    for (const j of J) if (ok(j)) M = Math.max(M, Math.abs(j));
    if (!(M > 0)) continue;
    for (const j of J) {
      if (!ok(j)) continue;
      if (j > 1e-7 * M) pos++;
      else if (j < -1e-7 * M) neg++;
    }
    // the curve must also keep its distance from the centre (a curve through c has J = 0 there, not a fill)
    const near = C.pts.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-6 * C.size);
    if (!(pos && neg) && !near) return c;
  }
  return null;
}

function starFill(C, gs, c) {
  const sN = nodes(0, 1, 2);
  const values = gs.map(() => 0);
  let area = 0;
  let sweep = 0;
  for (const [t, wt] of nodes(C.T[0], C.T[1], C.panels)) {
    const [x, y] = C.r(t);
    const [xp, yp] = C.dr(t);
    const qx = x - c[0];
    const qy = y - c[1];
    const J = (qx * yp - qy * xp) * wt;
    if (!ok(J)) continue;
    sweep += J / (qx * qx + qy * qy);
    for (const [s, ws] of sN) {
      const w = J * s * ws;
      area += w;
      const px = c[0] + s * qx;
      const py = c[1] + s * qy;
      for (let k = 0; k < gs.length; k++) {
        const v = gs[k](px, py);
        if (ok(v)) values[k] += w * v;
      }
    }
  }
  return { values, area, method: 'star', centre: c, simple: Math.round(Math.abs(sweep) / TAU) === 1 };
}

/** Where C crosses the horizontal line at height y: [{ x, dir }] (dir +1 going up), from the sampled polyline. */
function crossings(C, y) {
  const out = [];
  const { pts, ts } = C;
  for (let i = 0; i + 1 < pts.length; i++) {
    const ya = pts[i][1];
    const yb = pts[i + 1][1];
    if (!((ya <= y && y < yb) || (yb <= y && y < ya))) continue;
    const lo = ts[i];
    const hi = ts[i + 1];
    let t = lo + ((y - ya) / (yb - ya)) * (hi - lo);
    // two Newton steps on the true curve, kept inside the sample interval
    for (let k = 0; k < 2; k++) {
      const d = C.dr(t)[1];
      const next = t - (C.r(t)[1] - y) / d;
      if (!ok(next) || next < lo || next > hi) break;
      t = next;
    }
    const x = C.r(t)[0];
    if (ok(x)) out.push({ x, dir: yb > ya ? 1 : -1 });
  }
  return out.sort((p, q) => p.x - q.x);
}

function slices(C, gs, { rows = 32 } = {}) {
  const [y0, y1] = C.box[1];
  const h = (y1 - y0) / 2;
  const values = gs.map(() => 0);
  let area = 0;
  let pos = false;
  let neg = false;
  let multi = false;
  // y = y0 + h (1 − cos φ): rows bunch up at the top and bottom, where the slices' widths change fastest
  for (const [phi, wp] of nodes(0, Math.PI, rows)) {
    const y = y0 + h * (1 - Math.cos(phi));
    const wy = wp * h * Math.sin(phi);
    const xs = crossings(C, y);
    let w = 0;
    for (let k = xs.length - 1; k >= 1; k--) {
      w += xs[k].dir;
      if (!w) continue;
      if (w > 0) pos = true;
      else neg = true;
      if (Math.abs(w) > 1) multi = true;
      const xa = xs[k - 1].x;
      const xb = xs[k].x;
      area += wy * w * (xb - xa);
      for (const [x, wx] of nodes(xa, xb, 2)) {
        for (let j = 0; j < gs.length; j++) {
          const v = gs[j](x, y);
          if (ok(v)) values[j] += wy * wx * w * v;
        }
      }
    }
  }
  return { values, area, method: 'slices', centre: null, simple: !(pos && neg) && !multi };
}

export function regionIntegrals(C, gs) {
  const c = starCentre(C);
  return c ? starFill(C, gs, c) : slices(C, gs);
}

/** Even–odd test against the sampled polyline. */
function inside(C, x, y) {
  let w = false;
  const { pts } = C;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [xa, ya] = pts[i];
    const [xb, yb] = pts[i + 1];
    if (ya > y !== yb > y && x < xa + ((y - ya) / (yb - ya)) * (xb - xa)) w = !w;
  }
  return w;
}

/** A point inside C where F is undefined, or where |F| is ten times anything on C (a singularity nearby). */
export function blowup(C, F, n = 40) {
  const [[x0, x1], [y0, y1]] = C.box;
  let onC = 0;
  for (const [x, y] of C.pts) {
    const m = Math.hypot(...F(x, y));
    if (ok(m)) onC = Math.max(onC, m);
  }
  let best = null;
  let top = 0;
  for (let i = 1; i < n; i++) {
    for (let j = 1; j < n; j++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * j) / n;
      if (!inside(C, x, y)) continue;
      const m = Math.hypot(...F(x, y));
      if (!ok(m)) return { at: [x, y], kind: 'undefined' };
      if (m > top) {
        top = m;
        best = [x, y];
      }
    }
  }
  return best && top > 10 * Math.max(onC, 1e-12) ? { at: best, kind: 'large' } : null;
}
