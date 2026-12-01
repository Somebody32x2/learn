/**
 * Electrostatics of point charges in the plane (SI units: charges in coulombs, positions in metres).
 *
 *   K = 8.99e9                                      Coulomb's constant, N·m²/C²
 *   field(charges, x, y) → [Ex, Ey]                 N/C, superposition of k q r̂ / r²
 *   potential(charges, x, y) → V                    volts, Σ k q / r
 *   force(charges, q0, x, y) → [Fx, Fy]             newtons on a test charge q0 at (x, y)
 *   energy(charges) → U                             joules, Σ_{i<j} k qᵢ qⱼ / rᵢⱼ (Infinity if two coincide)
 *   dipoleMoment(charges) → [px, py]                C·m, Σ q r
 *   fieldLines(charges, [x0, x1, y0, y1], opts) → [{ pts, from, to }]   RK4 field lines seeded around the charges
 *   potentialLevels(charges, view, count) → levels  evenly spaced round values of V for a contour map
 *   fitView(points, aspect) → { range, step }       a window around the charges with round ticks
 *
 * A charge is { q, x, y }.
 */
export const K = 8.99e9;

export function field(charges, x, y) {
  let ex = 0;
  let ey = 0;
  for (const c of charges) {
    const dx = x - c.x;
    const dy = y - c.y;
    const r2 = dx * dx + dy * dy;
    const s = (K * c.q) / (r2 * Math.sqrt(r2));
    ex += s * dx;
    ey += s * dy;
  }
  return [ex, ey];
}

export function potential(charges, x, y) {
  let v = 0;
  for (const c of charges) v += (K * c.q) / Math.hypot(x - c.x, y - c.y);
  return v;
}

export function force(charges, q0, x, y) {
  const [ex, ey] = field(charges, x, y);
  return [q0 * ex, q0 * ey];
}

export function energy(charges) {
  let u = 0;
  for (let i = 0; i < charges.length; i++) {
    for (let j = i + 1; j < charges.length; j++) {
      const a = charges[i];
      const b = charges[j];
      const r = Math.hypot(a.x - b.x, a.y - b.y);
      if (r === 0) return a.q * b.q === 0 ? u : Infinity * Math.sign(a.q * b.q);
      u += (K * a.q * b.q) / r;
    }
  }
  return u;
}

export function dipoleMoment(charges) {
  let px = 0;
  let py = 0;
  for (const c of charges) {
    px += c.q * c.x;
    py += c.q * c.y;
  }
  return [px, py];
}

/** The charge nearest (x, y) and its distance. */
function nearest(charges, x, y) {
  let best = -1;
  let d = Infinity;
  charges.forEach((c, i) => {
    const r = Math.hypot(x - c.x, y - c.y);
    if (r < d) {
      d = r;
      best = i;
    }
  });
  return [best, d];
}

/**
 * Field lines: `density` lines leave the largest charge, every other charge gets lines in proportion to |q| (at least
 * one). Lines from positive charges follow E until they reach a negative charge, leave the window or stall at a
 * point where E = 0. Lines from negative charges are traced backwards (against E) and kept only when they don't end
 * on a positive charge (those are already drawn from the positive end); they are returned pointing along E.
 * Each line is { pts: [[x, y], …], from: index of the start charge or null, to: index of the end charge or null }.
 */
export function fieldLines(charges, [x0, x1, y0, y1], { density = 16, maxSteps = 1600 } = {}) {
  const live = charges.filter((c) => c.q !== 0 && Number.isFinite(c.q));
  if (!live.length) return [];
  const span = Math.max(x1 - x0, y1 - y0);
  const qmax = Math.max(...live.map((c) => Math.abs(c.q)));
  // Seeds sit just outside each charge; closer neighbours shrink the circle so no seed starts past another charge.
  const gap = (i) => Math.min(...live.map((c, j) => (j === i ? Infinity : Math.hypot(c.x - live[i].x, c.y - live[i].y))));
  const hMax = span / 140;
  const hMin = span / 4000;
  const pad = 0.02 * span;
  const inside = (x, y) => x >= x0 - pad && x <= x1 + pad && y >= y0 - pad && y <= y1 + pad;
  const dir = (x, y, sign) => {
    const [ex, ey] = field(live, x, y);
    const m = Math.hypot(ex, ey);
    return m > 0 && Number.isFinite(m) ? [(sign * ex) / m, (sign * ey) / m] : null;
  };
  const out = [];
  live.forEach((src, i) => {
    const n = Math.max(1, Math.round((density * Math.abs(src.q)) / qmax));
    const sign = src.q > 0 ? 1 : -1;
    const r0 = Math.min(0.012 * span, 0.25 * gap(i));
    for (let k = 0; k < n; k++) {
      const th = (2 * Math.PI * k) / n;
      let x = src.x + r0 * Math.cos(th);
      let y = src.y + r0 * Math.sin(th);
      const pts = [[src.x, src.y], [x, y]];
      let to = null;
      let prev = null;
      for (let s = 0; s < maxSteps; s++) {
        const [j, d] = nearest(live, x, y);
        if (j !== i && d < Math.max(r0, 1.2 * hMin)) {
          to = j;
          pts.push([live[j].x, live[j].y]);
          break;
        }
        if (!inside(x, y)) break;
        const h = Math.min(hMax, Math.max(hMin, 0.25 * d));
        const k1 = dir(x, y, sign);
        if (!k1) break;
        if (prev && k1[0] * prev[0] + k1[1] * prev[1] < -0.2) break; // turned back: a point where E = 0
        const k2 = dir(x + (h / 2) * k1[0], y + (h / 2) * k1[1], sign);
        const k3 = k2 && dir(x + (h / 2) * k2[0], y + (h / 2) * k2[1], sign);
        const k4 = k3 && dir(x + h * k3[0], y + h * k3[1], sign);
        if (!k4) break;
        x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        prev = k1;
        pts.push([x, y]);
      }
      if (sign < 0 && to !== null && live[to].q > 0) continue;
      const line = thin(pts, span / 400);
      if (sign > 0) out.push({ pts: line, from: charges.indexOf(src), to: to === null ? null : charges.indexOf(live[to]) });
      else out.push({ pts: line.reverse(), from: to === null ? null : charges.indexOf(live[to]), to: charges.indexOf(src) });
    }
  });
  return out;
}

/** Drops points closer than `tol` to the last kept one (the ends are always kept). */
function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b] = out[out.length - 1];
    if (Math.hypot(pts[i][0] - a, pts[i][1] - b) >= tol) out.push(pts[i]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** 1, 2, 2.5, 5 × 10ⁿ at or above x. */
function roundUp(x) {
  const p = 10 ** Math.floor(Math.log10(x));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= x * 0.999);
}

/**
 * Evenly spaced round levels of V: the step is chosen so the levels reach out to about a tenth of the window from
 * the largest charge (equal steps of V crowd near the charges, as they should). 0 is included when both signs occur.
 */
export function potentialLevels(charges, [x0, x1, y0, y1], count = 6) {
  const live = charges.filter((c) => c.q !== 0 && Number.isFinite(c.q));
  if (!live.length) return [];
  const span = Math.max(x1 - x0, y1 - y0);
  const qmax = Math.max(...live.map((c) => Math.abs(c.q)));
  const vRef = (K * qmax) / (0.1 * span);
  const step = roundUp(vRef / count);
  const pos = live.some((c) => c.q > 0);
  const neg = live.some((c) => c.q < 0);
  const out = [];
  for (let k = -count; k <= count; k++) {
    if ((k > 0 && !pos) || (k < 0 && !neg) || (k === 0 && !(pos && neg))) continue;
    out.push(Number((k * step).toPrecision(12)));
  }
  return out;
}

/** A window of the given aspect (width / height) around the points, padded, with a round tick step. */
export function fitView(points, aspect = 1.6) {
  const xs = points.map((p) => p[0]).filter(Number.isFinite);
  const ys = points.map((p) => p[1]).filter(Number.isFinite);
  const [ax, bx] = xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 0];
  const [ay, by] = ys.length ? [Math.min(...ys), Math.max(...ys)] : [0, 0];
  const cx = (ax + bx) / 2;
  const cy = (ay + by) / 2;
  const reach = Math.max((bx - ax) / 2 / aspect, (by - ay) / 2);
  const hy = roundUp(Math.max(1, reach * 1.6 + 0.8));
  const hx = hy * aspect;
  const step = roundUp((2 * hy) / 10);
  const snap = (v) => Math.round(v / step) * step || 0;
  const mx = snap(cx);
  const my = snap(cy);
  return { range: [mx - hx, mx + hx, my - hy, my + hy], step };
}
