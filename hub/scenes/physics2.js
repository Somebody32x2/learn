import { prog, lerp, clamp, stations } from '../board.js';
import { mark, line, circ, arrow, plot, path, d, fmt } from '../kit.js';

/* ---------- 1. a dipole's potential, and a test charge rolling down a field line ---------- */
const QA = 0.42; // the charges sit at (±a, 0)
const SOFT = 0.004;
const Vp = (x, y) => 1 / Math.sqrt((x - QA) ** 2 + y * y + SOFT) - 1 / Math.sqrt((x + QA) ** 2 + y * y + SOFT); // in units of kq
const zOf = (x, y) => 0.5 * Math.tanh(0.16 * Vp(x, y));
const E = (x, y) => {
  const r1 = ((x - QA) ** 2 + y * y + SOFT) ** 1.5, r2 = ((x + QA) ** 2 + y * y + SOFT) ** 1.5;
  return [(x - QA) / r1 - (x + QA) / r2, y / r1 - y / r2];
};
function fieldLine(a0) {
  let x = QA + 0.07 * Math.cos(a0), y = 0.07 * Math.sin(a0);
  const pts = [[x, y]];
  for (let i = 0; i < 600; i++) {
    const [ex, ey] = E(x, y), l = Math.hypot(ex, ey);
    x += (0.012 * ex) / l; y += (0.012 * ey) / l;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) break;
    pts.push([x, y]);
    if (Math.hypot(x + QA, y) < 0.07) break;
  }
  return pts;
}
const LINES = Array.from({ length: 12 }, (_, i) => fieldLine((2 * Math.PI * (i + 0.5)) / 12));
const RIDE = fieldLine(Math.PI * 0.62); // leaves +q up and to the left, bows over and lands on −q
const rideAt = (t) => stations(t, 6, { start: 2.0, hold: 0.9, glide: 0.5 });
const rideIdx = (t) => { const { k, next, s } = rideAt(t); return Math.round(lerp((k / 5) * (RIDE.length - 1), (next / 5) * (RIDE.length - 1), s)); };
const dipole = {
  id: 'dipole',
  name: 'A test charge rolling down a dipole’s potential',
  tex: 'V = \\frac{kq}{r_1} - \\frac{kq}{r_2}',
  src: { topic: 'Electric fields' },
  dur: 10.6,
  still: 5.6,
  mesh: {
    yaw: -0.35,
    pitch: 0.7,
    f: (x, y) => zOf(x, y),
    overlay(o, t) {
      const fz = o.floorZ, show = prog(t, 1.0, 2.0);
      // field lines drawn on the surface itself: each one runs straight downhill
      for (const L of LINES) o.curve(L.map(([x, y]) => [x, y, zOf(x, y) + 0.01]), { c: 'w', w: 2, p: show, a: 0.45 });
      const n = rideIdx(t);
      o.curve(RIDE.map(([x, y]) => [x, y, zOf(x, y) + 0.015]), { c: 'w', w: 2, p: show, a: 0.6 });
      o.curve(RIDE.slice(0, n + 1).map(([x, y]) => [x, y, zOf(x, y) + 0.015]), { c: 'w' });
      const [x, y] = RIDE[n];
      o.point([x, y, zOf(x, y) + 0.015], { c: 'w' });
      o.label([QA, 0, zOf(QA, 0)], '+q', { a: show, dx: 8, dy: -6 });
      o.label([-QA, 0, zOf(-QA, 0)], '\u2212q', { a: show, dx: 8, dy: 6 });
    },
  },
  mark: (() => {
    const A = [14, 18], B = [46, 18];
    const arcs = [-12, -6, 6, 12].map((h) => path(d(Array.from({ length: 17 }, (_, i) => { const s = i / 16; return [lerp(A[0] + 4, B[0] - 4, s), 18 + h * 4 * s * (1 - s) * (Math.abs(h) > 8 ? 1.15 : 1)]; })), 't w'));
    return mark(...arcs, line([[2, 18], [10, 18]], 't w'), line([[50, 18], [58, 18]], 't w'), circ(A[0], A[1], 4.2, 'dot'), circ(B[0], B[1], 4.2), line([[43.5, 18], [48.5, 18]], 't'));
  })(),
};

/* ---------- 2. an RC circuit charging ---------- */
const R = 10e3, Cf = 100e-6, TAU = R * Cf; // 1 s
const TS = 1.15; // board seconds per τ
const T0 = 1.6;
const charge = (t) => (t < T0 ? 0 : 1 - Math.exp(-(t - T0) / TS));
const rcAt = (t) => clamp(Math.floor((t - T0) / TS), -1, 5);
const rc = {
  id: 'rc',
  name: 'A capacitor charging through a resistor',
  tex: 'V_C = \\varepsilon\\,(1 - e^{-t/RC})',
  src: { topic: 'Circuits' },
  dur: T0 + 5 * TS + 2.2,
  still: T0 + 5 * TS + 1.4,
  draw(g, t) {
    const p = prog(t, 0, 1.2);
    // the loop: battery left, resistor top, capacitor right, switch bottom
    const x0 = 10, x1 = 62, y0 = 28, y1 = 86;
    g.line(x0, y0, 24, y0, { c: 'w', w: 2, p });
    g.path(Array.from({ length: 9 }, (_, i) => [24 + i * 2.5, y0 + (i === 0 || i === 8 ? 0 : i % 2 ? -3.5 : 3.5)]), { c: 'w', w: 2, p });
    g.line(44, y0, x1, y0, { c: 'w', w: 2, p });
    g.text('R', 34, y0 - 8, { size: 4.4, c: 'd', p, font: 'sans' });
    g.line(x1, y0, x1, 52, { c: 'w', w: 2, p });
    g.line(x1 - 8, 52, x1 + 8, 52, { c: 'c', p });
    g.line(x1 - 8, 58, x1 + 8, 58, { c: 'c', p });
    g.text('C', x1 + 12, 55, { size: 4.4, c: 'd', p, font: 'sans' });
    g.line(x1, 58, x1, y1, { c: 'w', w: 2, p });
    g.line(x1, y1, 44, y1, { c: 'w', w: 2, p });
    const closed = t >= T0 ? 1 : 0;
    const sw = closed ? 0 : -0.5;
    g.line(44, y1, 44 - 14 * Math.cos(sw), y1 + 14 * Math.sin(sw), { c: 'w', w: 2, p });
    g.line(30, y1, x0, y1, { c: 'w', w: 2, p });
    g.line(x0, y1, x0, 60, { c: 'w', w: 2, p });
    g.line(x0 - 8, 60, x0 + 8, 60, { c: 'w', p });
    g.line(x0 - 4.5, 54, x0 + 4.5, 54, { c: 'w', p });
    g.line(x0, 54, x0, y0, { c: 'w', w: 2, p });
    g.text('\u03b5', x0 + 11, 57, { size: 4.6, c: 'd', p });
    // current: dots flowing round the loop, slower as the capacitor fills
    if (t >= T0) {
      const loopPts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
      const per = 2 * (x1 - x0 + y1 - y0);
      const flow = (TS * (1 - Math.exp(-(t - T0) / TS))) * 40;
      for (let i = 0; i < 8; i++) {
        let u = ((flow + (i * per) / 8) % per);
        let q = loopPts[0];
        for (let e = 0; e < 4; e++) {
          const a = loopPts[e], b = loopPts[(e + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (u <= L) { q = [a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L]; break; }
          u -= L;
        }
        if (Math.abs(q[1] - 55) < 4 && Math.abs(q[0] - x1) < 1) continue;
        g.circle(q[0], q[1], 1.6, { c: 'c', fill: 1 - charge(t), noStroke: true });
      }
    }
    // the curve
    const X0 = 82, X1 = 172, Y0 = 92, Y1 = 18;
    const X = (u) => X0 + (u / 5) * (X1 - X0), Y = (v) => Y0 + v * (Y1 - Y0);
    g.line(X0, Y0, X1, Y0, { c: 'd', w: 2, p });
    g.line(X0, Y0, X0, Y1 - 4, { c: 'd', w: 2, p });
    g.line(X0, Y(1), X1, Y(1), { c: 'w', w: 2, dash: [3, 4], p });
    g.text('\u03b5', X0 - 4, Y(1), { size: 4.6, align: 'right', p });
    const u = clamp((t - T0) / TS, 0, 5);
    if (u > 0) g.curve((s) => [X(s), Y(1 - Math.exp(-s))], 0, u, { c: 'c', n: 60 });
    for (let k = 1; k <= Math.min(3, rcAt(t)); k++) {
      const v = 1 - Math.exp(-k);
      g.line(X(k), Y0, X(k), Y(v), { c: 'd', w: 2, dash: [2, 3] });
      g.node(X(k), Y(v), 1.8, { c: 'c', fill: 1 });
      g.text(`${k}\u03c4`, X(k), Y0 + 6, { size: 4, c: 'd' });
      g.text(`${fmt(v * 100, 0)}%`, X(k) + 2, Y(v) + 6, { size: 4, c: 'c', align: 'left' });
    }
  },
  mark: mark(
    line([[5, 6], [56, 6]], 't w dash'),
    plot((u) => [5 + u * 10, 32 - 26 * (1 - Math.exp(-u))], 0, 5.1, 40),
    line([[15, 32], [15, 32 - 26 * (1 - Math.exp(-1))]], 't w'),
    circ(15, 32 - 26 * (1 - Math.exp(-1)), 2.2, 'dot'),
  ),
};

/* ---------- 3. a proton spiralling round a magnetic field ---------- */
const mP = 1.6726e-27, qE = 1.6022e-19, Bt = 0.5, vPerp = 1.0e5, vPar = 0.12e5;
const rMM = ((mP * vPerp) / (qE * Bt)) * 1e3;
const Tns = ((2 * Math.PI * mP) / (qE * Bt)) * 1e9;
const pitchMM = vPar * Tns * 1e-9 * 1e3;
// drawn to scale: the board's pitch per turn over its radius is the real pitch over r
const HR = 0.46, HP = (HR * pitchMM) / rMM, TURNS = 1.5 / HP;
// a positive charge turns clockwise seen from the tip of B, so the angle runs backwards
const helixAt = (u) => { const a = -u * TURNS * 2 * Math.PI; return [HR * Math.cos(a), HR * Math.sin(a), -0.75 + u * TURNS * HP]; };
const helix = {
  id: 'helix',
  name: 'A proton spiralling round B',
  tex: 'r = \\frac{m v_\\perp}{qB}',
  src: { topic: 'Magnetism' },
  dur: 10.4,
  still: 6.4,
  mesh: {
    yaw: -0.4,
    pitch: 0.32,
    floor: -0.82,
    sway: 0.6,
    overlay(o, t) {
      const show = prog(t, 0.2, 1.2);
      for (const x of [-0.85, 0, 0.85]) for (const y of [-0.85, 0, 0.85]) {
        if (!x && !y) continue;
        o.curve([[x, y, -0.8], [x, y, 0.9]], { c: 'd', w: 2, p: show, arrow: true, floor: true });
      }
      o.label([-0.85, 0, 0.9], 'B', { a: show, dx: 8 });
      const u = prog(t, 1.4, 8.6);
      const n = Math.max(2, Math.round(u * 240));
      const pts = Array.from({ length: n }, (_, i) => helixAt((i / (n - 1)) * u));
      o.curve(pts, { c: 'c' });
      const ring = Array.from({ length: 49 }, (_, i) => [HR * Math.cos((i / 48) * 2 * Math.PI), HR * Math.sin((i / 48) * 2 * Math.PI), -0.82]);
      o.curve(ring, { c: 'd', w: 2, dash: [3, 4], p: show, floor: true });
      if (u > 0) {
        const P = helixAt(u), a = -u * TURNS * 2 * Math.PI;
        o.point(P, { c: 'w' });
        // v along the path, F = qv × B toward the axis
        const v = [Math.sin(a), -Math.cos(a), HP / (2 * Math.PI * HR)];
        const vl = Math.hypot(...v);
        o.curve([P, [P[0] + (0.32 * v[0]) / vl, P[1] + (0.32 * v[1]) / vl, P[2] + (0.32 * v[2]) / vl]], { c: 'w', arrow: true, bias: 0.3 });
        o.curve([P, [P[0] * 0.45, P[1] * 0.45, P[2]]], { c: 'c', w: 2, arrow: true, bias: 0.3 });
        o.label([P[0] + (0.32 * v[0]) / vl, P[1] + (0.32 * v[1]) / vl, P[2] + (0.32 * v[2]) / vl], 'v', { dx: 6 });
        o.label([P[0] * 0.45, P[1] * 0.45, P[2]], 'F', { c: 'c', dx: 6, dy: 8 });
      }
    },
  },
  mark: mark(
    arrow(6, 33, 6, 4, 't w', 3.4),
    plot((a) => [32 + 12 * Math.sin(a), 32 - a * 1.3 + 3.2 * Math.cos(a)], 0, 6.2 * Math.PI, 120),
  ),
};

/* ---------- 4. two slits, and the fringes on the screen ---------- */
const LAMS = [450, 532, 633]; // nm
const slitAt = (t) => stations(t, 3, { start: 1.4, hold: 2.6, glide: 0.6 });
const slits = {
  id: 'double-slit',
  name: 'Two slits and their fringes',
  tex: 'd\\sin\\theta = m\\lambda',
  src: { topic: 'Light & optics' },
  dur: 10.6,
  still: 5.4,
  draw(g, t) {
    const { k, next, s } = slitAt(t);
    const nm = lerp(LAMS[k], LAMS[next], s);
    const lam = nm / 70; // board units
    const bx = 36, sy = [45, 65], sx = 140, cy = 55, Ld = sx - bx, dd = sy[1] - sy[0];
    const p = prog(t, 0, 1.0);
    const phase = ((t * 9) % lam);
    // plane waves arriving
    for (let x = bx - phase; x > 6; x -= lam) g.line(x, 22, x, 88, { c: 'd', w: 2, p, a: 0.7 });
    // the barrier with its two slits
    g.line(bx, 8, bx, sy[0] - 2.5, { c: 'w', p });
    g.line(bx, sy[0] + 2.5, bx, sy[1] - 2.5, { c: 'w', p });
    g.line(bx, sy[1] + 2.5, bx, 102, { c: 'w', p });
    // circular wavelets from each slit
    g.clip([[bx + 1, 4], [sx - 1, 4], [sx - 1, 106], [bx + 1, 106]]);
    for (const y0 of sy) for (let r = phase; r < Ld + 30; r += lam) {
      g.curve((a) => [bx + r * Math.cos(a), y0 + r * Math.sin(a)], -1.25, 1.25, { c: 'c', w: 2, a: 0.5 * p * (1 - r / (Ld + 40)), n: 24 });
    }
    g.unclip();
    // the screen and its intensity: cos² of the path difference, small angles
    g.line(sx, 6, sx, 104, { c: 'w', p });
    const I = (y) => Math.cos((Math.PI * dd * (y - cy)) / (lam * Ld)) ** 2;
    g.curve((y) => [sx + 4 + 30 * I(y), y], 6, 104, { c: 'c', n: 160, p });
    const D = (lam * Ld) / dd;
    for (let m = -3; m <= 3; m++) { const y = cy + m * D; if (y > 6 && y < 104) g.node(sx, y, 1.9, { c: 'c', fill: 1, p }); }
    g.text(`${Math.round(nm)} nm`, 18, 100, { size: 4.4, c: 'c', p });
  },
  mark: mark(
    line([[8, 3], [8, 13]], 'w'), line([[8, 17], [8, 19]], 'w'), line([[8, 23], [8, 33]], 'w'),
    ...[6, 12, 18].map((r) => path(d(Array.from({ length: 9 }, (_, i) => { const a = -1 + (2 * i) / 8; return [8 + r * Math.cos(a), 15 + r * Math.sin(a)]; })), 't')),
    ...[6, 12, 18].map((r) => path(d(Array.from({ length: 9 }, (_, i) => { const a = -1 + (2 * i) / 8; return [8 + r * Math.cos(a), 21 + r * Math.sin(a)]; })), 't')),
    line([[44, 3], [44, 33]], 'w'),
    plot((y) => [46 + 10 * Math.cos(((y - 18) / 30) * 3 * Math.PI) ** 2, y], 3, 33, 50),
  ),
};

export default [dipole, rc, helix, slits];
