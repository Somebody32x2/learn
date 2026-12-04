import { prog, stations, lerp } from '../board.js';
import { mark, line, plot, circ, arrow, path, d, contours } from '../kit.js';

/* ---------- 1. a tangent plane riding f(x, y) = x e^(−x²−y²) ---------- */
// maths on [-2, 2]^2; the board shows X = x/2 and z = 1.1 f
const f = (x, y) => x * Math.exp(-x * x - y * y);
const fx = (x, y) => Math.exp(-x * x - y * y) * (1 - 2 * x * x);
const fy = (x, y) => -2 * x * y * Math.exp(-x * x - y * y);
const Z = 1.1;
const TP = Array.from({ length: 5 }, (_, k) => { const a = (2 * Math.PI * k) / 5 + 0.35; return [0.95 * Math.cos(a), 0.95 * Math.sin(a), a]; });
function tpAt(t) {
  const { k, next, s } = stations(t, 5, { start: 1.6, hold: 1.15, glide: 0.65, loop: true });
  const a = lerp(TP[k][2], TP[next][2] + (next === 0 ? 2 * Math.PI : 0), s);
  return { k, x: 0.95 * Math.cos(a), y: 0.95 * Math.sin(a) };
}
const tangent = {
  id: 'tangent-plane',
  name: 'A tangent plane riding a surface',
  tex: 'z = z_0 + f_x\\,(x - x_0) + f_y\\,(y - y_0)',
  src: { lecture: 'tangent-planes' },
  dur: 10.4,
  still: 3.2,
  mesh: {
    yaw: -0.5,
    pitch: 0.95,
    f: (X, Y) => Z * f(2 * X, 2 * Y),
    overlay(o, t) {
      const show = prog(t, 1.1, 1.8);
      if (!show) return;
      // the path the point keeps to, lifted onto the surface
      const ring = [];
      for (let i = 0; i <= 90; i++) { const a = (2 * Math.PI * i) / 90; const x = 0.95 * Math.cos(a), y = 0.95 * Math.sin(a); ring.push([x / 2, y / 2, Z * f(x, y) + 0.01]); }
      o.curve(ring, { c: 'c', w: 2, a: 0.8, p: show });
      const { x, y } = tpAt(t);
      const z0 = f(x, y), gx = fx(x, y), gy = fy(x, y);
      const r = 0.45; // half-width of the plane in maths units
      // biased toward the eye so the plane reads over the surface it touches; nearer slopes still hide it
      o.patch((u, v) => {
        const dx = (u - 0.5) * 2 * r, dy = (v - 0.5) * 2 * r;
        return [(x + dx) / 2, (y + dy) / 2, Z * (z0 + gx * dx + gy * dy)];
      }, 3, 3, { c: 'w', wash: 0.1, alpha: 0.82 * show, a: 0.55 * show, bias: 0.35 });
      // the normal (−z_x, −z_y, 1) in board units
      const nx = -Z * 2 * gx, ny = -Z * 2 * gy, nl = Math.hypot(nx, ny, 1);
      const P = [x / 2, y / 2, Z * z0];
      o.curve([P, [P[0] + (0.34 * nx) / nl, P[1] + (0.34 * ny) / nl, P[2] + 0.34 / nl]], { c: 'c', arrow: true, p: show, bias: 0.5 });
      o.point(P, { c: 'c', r: 4.5 });
    },
  },
  mark: (() => {
    const X = (x) => 30 + 12.5 * x, Y = (v) => 18 - 30 * v;
    const g = (x) => x * Math.exp(-x * x);
    const x0 = -1.05, m = (Math.exp(-x0 * x0) * (1 - 2 * x0 * x0) * -30) / 12.5;
    const P = [X(x0), Y(g(x0))];
    return mark(
      plot((x) => [X(x), Y(g(x))], -2.1, 2.1, 40),
      line([[P[0] - 11, P[1] - 11 * m], [P[0] + 11, P[1] + 11 * m]], 'w'),
      circ(P[0], P[1], 2.4, 'dot'),
    );
  })(),
};

/* ---------- 2. steepest ascent crosses every level curve at right angles ---------- */
const hill = (x, y) => 0.72 * Math.exp(-((x - 0.3) ** 2 + (y - 0.2) ** 2) / 0.3) + 0.4 * Math.exp(-((x + 0.52) ** 2 + (y + 0.5) ** 2) / 0.1) - 0.3;
const grad = (x, y, e = 1e-4) => [(hill(x + e, y) - hill(x - e, y)) / (2 * e), (hill(x, y + e) - hill(x, y - e)) / (2 * e)];
const CLIMB = (() => {
  let x = -0.82, y = 0.8;
  const pts = [[x, y]];
  for (let i = 0; i < 400; i++) {
    const [gx, gy] = grad(x, y), gl = Math.hypot(gx, gy);
    if (gl < 0.004) break;
    x += (0.02 * gx) / gl; y += (0.02 * gy) / gl;
    pts.push([x, y]);
    if (hill(x, y) <= hill(...pts[pts.length - 2])) { pts.pop(); break; }
  }
  return pts;
})();
const LEVELS = [-0.2, -0.1, 0, 0.1, 0.2, 0.3];
const ISO = contours(hill, LEVELS, 44);
const climbP = (t) => prog(t, 2.2, 7.6);
const ascent = {
  id: 'steepest-ascent',
  name: 'Climbing straight up the gradient',
  tex: '\\nabla f \\perp \\{\\, f = c \\,\\}',
  src: { lecture: 'gradient-geometry' },
  dur: 10.2,
  still: 8.6,
  mesh: {
    yaw: 2.25,
    pitch: 0.78,
    f: hill,
    overlay(o, t) {
      const fz = o.floorZ, show = prog(t, 1.0, 2.0);
      // the level curves drawn on the surface at their own height, so the climb visibly cuts across them
      for (const [a, b, c] of ISO) o.curve([[a[0], a[1], c + 0.008], [b[0], b[1], c + 0.008]], { c: 'w', w: 2, a: 0.55 * show, bias: 0.02 });
      const p = climbP(t);
      const n = Math.max(1, Math.round(p * (CLIMB.length - 1)));
      const path3 = CLIMB.slice(0, n + 1).map(([x, y]) => [x, y, hill(x, y) + 0.012]);
      o.curve(path3, { c: 'w' });
      o.curve(CLIMB.slice(0, n + 1).map(([x, y]) => [x, y, fz]), { c: 'w', w: 2, floor: true, arrow: n > 4 });
      const [x, y] = CLIMB[n];
      o.point([x, y, hill(x, y) + 0.012], { c: 'w', r: 4.5 });
    },
  },
  mark: (() => {
    const c = [40, 18];
    const dir = [-0.86, 0.51];
    return mark(
      circ(c[0], c[1], 5, 't'), circ(c[0], c[1], 10, 't'), circ(c[0], c[1], 15, 't'),
      arrow(c[0] + dir[0] * 27, c[1] + dir[1] * 27, c[0] + dir[0] * 3.5, c[1] + dir[1] * 3.5, 'w'),
      circ(c[0], c[1], 2.2, 'dot'),
    );
  })(),
};

/* ---------- 3. Lagrange: maximise f = xy on x² + y² = 2 ---------- */
// The board shows the maths plane turned −45° and halved, so the saddle xy = 2(X² − Y²) sits square to the grid.
const LZ = 0.2, R = Math.SQRT2;
const toBoard = (x, y) => [(x + y) / (2 * Math.SQRT2), (y - x) / (2 * Math.SQRT2)];
const LTH = [0, 15, 30, 45].map((a) => (a * Math.PI) / 180);
const lagAt = (t) => {
  const { k, next, s } = stations(t, 4, { start: 1.8, hold: 1.2, glide: 0.7 });
  return { k, th: lerp(LTH[k], LTH[next], s) };
};
const hyper = (c, sgn) => {
  // the branch of xy = c in the quadrant of sign sgn, clipped to the board
  const pts = [];
  for (let i = 0; i <= 60; i++) { const x = sgn * (c / 4) * 16 ** (i / 60); pts.push(toBoard(x, c / x)); }
  return pts.filter(([X, Y]) => Math.abs(X) <= 1.001 && Math.abs(Y) <= 1.001);
};
const lagrange = {
  id: 'lagrange',
  name: 'A level curve touching the constraint',
  tex: '\\nabla f = \\lambda\\,\\nabla g',
  src: { lecture: 'lagrange' },
  dur: 10.6,
  still: 8.8,
  mesh: {
    yaw: -0.62,
    pitch: 0.6,
    floor: -0.8,
    f: (X, Y) => LZ * 2 * (X * X - Y * Y),
    overlay(o, t) {
      const fz = o.floorZ, show = prog(t, 1.0, 1.9);
      const circle = [], lifted = [];
      for (let i = 0; i <= 96; i++) {
        const a = (2 * Math.PI * i) / 96, x = R * Math.cos(a), y = R * Math.sin(a), [X, Y] = toBoard(x, y);
        circle.push([X, Y, fz]);
        lifted.push([X, Y, LZ * x * y + 0.012]);
      }
      o.curve(circle, { c: 'c', p: show, floor: true });
      o.curve(lifted, { c: 'c', p: show });
      const { k, th } = lagAt(t);
      const at = k === 3 && th >= LTH[3] - 1e-6;
      // level curves f = c drawn on the surface at height c; f = 1 is the one the constraint touches
      for (const c of [0.5, 1, 2]) for (const sg of [1, -1]) {
        const pts = hyper(c, sg).map(([X, Y]) => [X, Y, LZ * c + 0.012]);
        o.curve(pts, { c: c === 1 && at ? 'w' : 'd', w: c === 1 && at ? 1 : 2, p: show });
      }
      const x = R * Math.cos(th), y = R * Math.sin(th), [X, Y] = toBoard(x, y);
      const top = [X, Y, LZ * x * y + 0.012], bot = [X, Y, fz];
      o.curve([top, bot], { c: 'd', w: 2, dash: [3, 4], bias: 0.1 });
      o.point(top, { c: 'w' });
      o.point(bot, { c: 'c', r: 4 });
      if (at) {
        const g = prog(t, 1.8 + 3 * 1.9 + 0.1, 1.8 + 3 * 1.9 + 0.9);
        // ∇g = (2x, 2y) = (2, 2) and ∇f = (y, x) = (1, 1): same direction, half the length, so λ = 1/2.
        // (1, 1) points along +X on the board.
        o.curve([top, [top[0] + 0.34 * g, top[1], top[2]]], { c: 'c', arrow: true, bias: 0.2 });
        o.curve([top, [top[0] + 0.17 * g, top[1], top[2]]], { c: 'w', arrow: true, bias: 0.25 });
        o.label([top[0] + 0.34, top[1], top[2]], '\u2207g = 2\u2207f', { a: g, dy: -10 });
      }
    },
  },
  mark: (() => {
    const c = [21, 21], r = 13;
    const T = [c[0] + r / Math.SQRT2, c[1] - r / Math.SQRT2];
    const k = (r * r) / 2;
    return mark(
      circ(c[0], c[1], r),
      plot((x) => [c[0] + x, c[1] - k / x], k / 19, 37, 30, 'w'),
      circ(T[0], T[1], 2.4, 'dot'),
    );
  })(),
};

/* ---------- 4. Green's theorem: circulation round an n-gon closes in on 2π ---------- */
const NS = [4, 6, 8, 16, 64];
const loop = (n) => n * Math.sin((2 * Math.PI) / n); // ∮(−y dx + x dy) round the inscribed n-gon = 2 · its area
const greenAt = (t) => stations(t, NS.length, { start: 2.0, hold: 1.1, glide: 0.5 });
const green = {
  id: 'green',
  name: 'Circulation adding up cell by cell',
  tex: '\\oint_C \\mathbf F\\cdot d\\mathbf r = \\iint_D (Q_x - P_y)\\,dA',
  src: { lecture: 'green' },
  dur: 11,
  still: 9.4,
  box: [180, 110],
  draw(g, t) {
    const cx = 52, cy = 55, Rr = 40;
    // F = (−y, x): faint arrows on a lattice
    const a0 = prog(t, 0, 1.2);
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      const x = i / 3, y = -j / 3, L = Math.hypot(x, y);
      if (L < 0.2 || Math.hypot(i, j) * 15 < 40 + 4) continue; // the field outside the region; inside, the cells speak
      const px = cx + i * 15, py = cy + j * 15, k = 5.5;
      g.arrow(px - (-y * k) / 2, py - (-x * k) / 2, px + (-y * k) / 2, py + (-x * k) / 2, { c: 'd', w: 2, p: a0, head: 3.5 });
    }
    // the region's cells, each with its own little circulation
    const cells = prog(t, 0.8, 2.0);
    for (let j = -3; j < 3; j++) for (let i = -3; i < 3; i++) {
      const x = cx + (i + 0.5) * 12.5, y = cy + (j + 0.5) * 12.5;
      if (Math.hypot(x - cx, y - cy) > Rr - 7) continue;
      g.arrowPath(Array.from({ length: 13 }, (_, n) => { const a = 0.4 - (n / 12) * 5.2; return [x + 3 * Math.cos(a), y + 3 * Math.sin(a)]; }), { c: 'c', w: 2, p: cells, head: 3 });
    }
    // the boundary: the inscribed n-gon, n growing
    const { k, s } = greenAt(t);
    const n = Math.round(lerp(NS[k], NS[Math.min(k + 1, NS.length - 1)], s));
    const poly = Array.from({ length: n + 1 }, (_, i) => [cx + Rr * Math.cos((2 * Math.PI * i) / n), cy - Rr * Math.sin((2 * Math.PI * i) / n)]);
    g.path(poly, { c: 'c', p: prog(t, 1.2, 2.2) });
    g.circle(cx, cy, Rr, { c: 'd', w: 2, dash: [2, 5], p: prog(t, 1.2, 2.2) });
    g.text(`n = ${NS[k]}`, cx, cy + Rr + 9, { size: 5, c: 'c', p: prog(t, 1.8, 2.2) });

    // the sums, closing in on 2π
    const X0 = 112, X1 = 174, Y0 = 92, Y1 = 14, vmax = 7;
    const X = (n) => X0 + ((Math.log2(n) - 2) / 4) * (X1 - X0), Y = (v) => Y0 + (v / vmax) * (Y1 - Y0);
    const ax = prog(t, 0.4, 1.4);
    g.line(X0, Y0, X1, Y0, { c: 'd', w: 2, p: ax });
    g.line(X0, Y0, X0, Y1, { c: 'd', w: 2, p: ax });
    g.line(X0, Y(2 * Math.PI), X1, Y(2 * Math.PI), { c: 'w', w: 2, dash: [3, 4], p: ax });
    g.text('2\u03c0', X0 - 3, Y(2 * Math.PI), { size: 4.6, align: 'right', p: ax });
    g.text('0', X0 - 3, Y0, { size: 4.6, align: 'right', c: 'd', p: ax });
    const shown = NS.slice(0, k + 1);
    const pts = shown.map((m) => [X(m), Y(loop(m))]);
    if (pts.length > 1) g.path(pts, { c: 'c', w: 2 });
    shown.forEach((m, i) => {
      g.node(pts[i][0], pts[i][1], 2.2, { c: 'c', fill: 1 });
      g.text(String(m), pts[i][0], Y0 + 6, { size: 4.4, c: 'd' });
    });
  },
  mark: (() => {
    const c = [17, 18], r = 13;
    const arc = Array.from({ length: 25 }, (_, i) => { const a = 0.35 - (i / 24) * (2 * Math.PI - 0.9); return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
    const e = arc[24], p = arc[23];
    const L = Math.hypot(e[0] - p[0], e[1] - p[1]), ux = (e[0] - p[0]) / L, uy = (e[1] - p[1]) / L, h = 4;
    const ys = [27, 16.5, 12, 9.6];
    return mark(
      path(d(arc) + d([[e[0] - ux * h - uy * h * 0.6, e[1] - uy * h + ux * h * 0.6], e, [e[0] - ux * h + uy * h * 0.6, e[1] - uy * h - ux * h * 0.6]])),
      line([[38, 8], [57, 8]], 't w dash'),
      line(ys.map((y, i) => [40 + i * 5.3, y]), 't'),
      ...ys.map((y, i) => circ(40 + i * 5.3, y, 1.8, 'dot')),
    );
  })(),
};

export default [tangent, ascent, lagrange, green];
