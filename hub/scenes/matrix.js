import { prog, stations, lerp } from '../board.js';
import { fmt, mark, line, plot, circ, arrow, poly } from '../kit.js';

/* ---------- 1. a quadratic form turning from a bowl into a saddle ---------- */
const PHI = Math.PI / 6; // principal axes turned 30°
const U1 = [Math.cos(PHI), Math.sin(PHI)], U2 = [-Math.sin(PHI), Math.cos(PHI)];
const L2 = [1, 0.5, 0, -0.5, -1];
const qfAt = (t) => { const { k, next, s } = stations(t, L2.length, { start: 1.8, hold: 1.1, glide: 0.8 }); return { k, l2: lerp(L2[k], L2[next], s) }; };
const QZ = 0.4;
// how far along u the board's square reaches
const reach = (u) => Math.min(Math.abs(1 / u[0]), Math.abs(1 / u[1]));
const quadratic = {
  id: 'quadratic-form',
  name: 'A quadratic form, bowl to saddle',
  tex: 'Q(\\mathbf x) = \\lambda_1 y_1^2 + \\lambda_2 y_2^2',
  src: { lecture: 'quadratic-forms' },
  dur: 11,
  still: 8.2,
  mesh: {
    yaw: -0.7,
    pitch: 0.6,
    f: (x, y, t) => {
      const { l2 } = qfAt(t);
      const y1 = x * U1[0] + y * U1[1], y2 = x * U2[0] + y * U2[1];
      return QZ * (y1 * y1 + l2 * y2 * y2) - 0.2;
    },
    overlay(o, t) {
      const show = prog(t, 1.1, 1.9), fz = o.floorZ;
      const { l2 } = qfAt(t);
      [[U1, 1, 'y\u2081'], [U2, l2, 'y\u2082']].forEach(([u, l, name], n) => {
        const r = reach(u), sec = [], flat = [];
        for (let i = 0; i <= 48; i++) {
          const s = -r + (2 * r * i) / 48;
          sec.push([s * u[0], s * u[1], QZ * l * s * s - 0.2 + 0.012]);
          flat.push([s * u[0], s * u[1], fz]);
        }
        o.curve(flat, { c: 'd', w: 2, dash: [4, 5], p: show, floor: true });
        o.curve(sec, { c: n ? 'w' : 'c', p: show });
        o.label([r * u[0], r * u[1], fz], name, { a: show, dx: 6, dy: 8 });
      });
    },
  },
  mark: mark(
    line([[6, 18], [54, 18]], 't w dash'),
    plot((u) => [30 + 22 * u, 18 - 13 * u * u], -1, 1, 30),
    plot((u) => [30 + 13 * u, 18 + 13 * u * u], -1, 1, 30, 'w'),
    circ(30, 18, 2.2, 'dot'),
  ),
};

/* ---------- 2. a linear map bending the plane; two lines stay put ---------- */
const A = [[1.5, 0.5], [0.5, 1.5]];
const mapAt = (s, [x, y]) => [x + s * ((A[0][0] - 1) * x + A[0][1] * y), y + s * (A[1][0] * x + (A[1][1] - 1) * y)];
const Av = (v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
// eigenvalues of the symmetric 2×2 and their directions
const EIG = (() => {
  const tr = A[0][0] + A[1][1], det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
  const disc = Math.sqrt(tr * tr / 4 - det);
  return [tr / 2 + disc, tr / 2 - disc].map((l) => { const v = [A[0][1], l - A[0][0]]; const n = Math.hypot(...v); return { l, v: [v[0] / n, v[1] / n] }; });
})();
const bendS = (t) => prog(t, 1.6, 4.0) * (1 - prog(t, 9.2, 10.4));
const eigen = {
  id: 'eigenvectors',
  name: 'The lines a matrix leaves in place',
  tex: 'A\\mathbf v = \\lambda\\mathbf v',
  src: { lecture: 'eigen' },
  dur: 11,
  still: 6,
  draw(g, t) {
    const O = [90, 55], u = 16.5;
    const P = ([x, y]) => [O[0] + x * u, O[1] - y * u];
    const s = bendS(t);
    const gp = prog(t, 0, 1.4);
    g.clip([[2, 2], [178, 2], [178, 108], [2, 108]]);
    for (let i = -8; i <= 8; i++) {
      g.path([P(mapAt(s, [i, -6])), P(mapAt(s, [i, 6]))], { c: 'd', w: 2, a: i ? 0.55 : 1, p: gp });
      g.path([P(mapAt(s, [-9, i])), P(mapAt(s, [9, i]))], { c: 'd', w: 2, a: i ? 0.55 : 1, p: gp });
    }
    // the eigenlines, dashed, never move
    const ep = prog(t, 0.8, 1.8);
    for (const { v } of EIG) g.line(...P([-8 * v[0], -8 * v[1]]), ...P([8 * v[0], 8 * v[1]]), { c: 'w', w: 2, dash: [3, 5], p: ep });
    g.unclip();
    // the unit circle becomes an ellipse; a fan of vectors turns, the eigenvectors only stretch
    g.curve((a) => P(mapAt(s, [Math.cos(a), Math.sin(a)])), 0, 2 * Math.PI, { c: 'c', p: prog(t, 0.6, 1.6), n: 80 });
    const fan = prog(t, 1.0, 1.6);
    for (let k = 0; k < 16; k++) {
      const a = (2 * Math.PI * k) / 16, v = [Math.cos(a), Math.sin(a)];
      const onEig = EIG.some((e) => Math.abs(e.v[0] * v[1] - e.v[1] * v[0]) < 1e-9);
      if (onEig) continue;
      g.arrow(...O, ...P(mapAt(s, v)), { c: 'd', w: 2, p: fan, head: 5 });
    }
    for (const { v } of EIG) for (const sg of [1, -1]) g.arrow(...O, ...P(mapAt(s, [sg * v[0], sg * v[1]])), { c: 'w', p: fan });
    EIG.forEach(({ l, v }, i) => {
      const q = P(mapAt(s, v));
      g.text(`\u03bb = ${fmt(l, 0)}`, q[0] + (i ? 6 : 4), q[1] + (i ? 7 : -7), { size: 5, align: 'left', p: prog(t, 3.6, 4.2) });
    });
  },
  mark: (() => {
    const c = [30, 18], u = 8;
    const P = ([x, y]) => [c[0] + x * u, c[1] - y * u];
    const e = P(Av([Math.SQRT1_2, Math.SQRT1_2]));
    return mark(
      line([P([-2, -2]), P([2, 2])], 't w dash'),
      plot((a) => P(Av([Math.cos(a), Math.sin(a)])), 0, 2 * Math.PI, 60),
      arrow(c[0], c[1], e[0], e[1], 'w'),
      circ(c[0], c[1], 1.8, 'dot'),
    );
  })(),
};

/* ---------- 3. the determinant as signed area, flipping through zero ---------- */
const A1 = [1.6, 0.45];
const PHI0 = Math.atan2(A1[1], A1[0]);
const DPHI = [115, 75, 40, (PHI0 * 180) / Math.PI, -30].map((a) => (a * Math.PI) / 180);
const detAt = (t) => { const { k, next, s } = stations(t, DPHI.length, { start: 1.8, hold: 1.1, glide: 0.8 }); const p = lerp(DPHI[k], DPHI[next], s); return { k, a2: [1.25 * Math.cos(p), 1.25 * Math.sin(p)] }; };
const det2 = (a, b) => a[0] * b[1] - a[1] * b[0];
const determinant = {
  id: 'determinant',
  name: 'Signed area flipping through zero',
  tex: '\\det A = a_{11}a_{22} - a_{12}a_{21}',
  src: { lecture: 'cramer-volume' },
  dur: 11,
  still: 9.7,
  draw(g, t) {
    const O = [56, 72], u = 26;
    const P = ([x, y]) => [O[0] + x * u, O[1] - y * u];
    const ax = prog(t, 0, 1.2);
    g.line(8, O[1], 128, O[1], { c: 'd', w: 2, p: ax });
    g.line(O[0], 106, O[0], 6, { c: 'd', w: 2, p: ax });
    g.rect(O[0], O[1] - u, u, u, { c: 'd', w: 2, dash: [2, 4], p: ax });
    const { a2 } = detAt(t);
    const D = det2(A1, a2);
    const shape = [P([0, 0]), P(A1), P([A1[0] + a2[0], A1[1] + a2[1]]), P(a2)];
    const sp = prog(t, 0.8, 1.8);
    if (D >= 0) g.path(shape, { c: 'c', fill: 0.22 * Math.min(1, D * 3), noStroke: true, p: sp });
    else {
      g.clip(shape);
      for (let k = -30; k < 30; k++) g.line(O[0] + k * 5, 0, O[0] + k * 5 + 70, 110, { c: 'w', w: 2, a: 0.55 * sp });
      g.unclip();
    }
    g.path([...shape, shape[0]], { c: D >= 0 ? 'c' : 'w', w: 2, p: sp });
    g.arrow(...O, ...P(A1), { c: 'c', p: sp });
    g.arrow(...O, ...P(a2), { c: 'w', p: sp });
    // which way a₁ turns to reach a₂: counterclockwise when det > 0
    const th1 = Math.atan2(A1[1], A1[0]), th2 = Math.atan2(a2[1], a2[0]);
    if (Math.abs(D) > 0.05) g.arrowPath(Array.from({ length: 16 }, (_, i) => { const a = lerp(th1, th2, i / 15); return [O[0] + 13 * Math.cos(a), O[1] - 13 * Math.sin(a)]; }), { c: 'w', w: 2, head: 4.5, p: sp });

    // the number line of det A
    const X = 152, Z0 = 55, k = 18;
    g.line(X - 12, Z0, X + 12, Z0, { c: 'd', w: 2, p: ax });
    g.line(X, Z0 - 2.2 * k, X, Z0 + 2.2 * k, { c: 'd', w: 2, p: ax });
    g.text('0', X - 15, Z0, { size: 4.6, c: 'd', align: 'right', p: ax });
    const top = Z0 - D * k;
    if (D >= 0) g.rect(X - 6, top, 12, Z0 - top, { c: 'c', fill: 0.3, p: sp });
    else { g.rect(X - 6, Z0, 12, top - Z0, { c: 'w', p: sp }); }
    g.text(`det A = ${fmt(D)}`, X, D >= 0 ? top - 7 : top + 7, { size: 5, c: D >= 0 ? 'c' : 'w', p: sp });
  },
  mark: (() => {
    const O = [7, 31], a1 = [29, -8], a2 = [10, -24];
    const pts = [O, [O[0] + a1[0], O[1] + a1[1]], [O[0] + a1[0] + a2[0], O[1] + a1[1] + a2[1]], [O[0] + a2[0], O[1] + a2[1]]];
    return mark(
      poly(pts, 't soft'),
      arrow(O[0], O[1], O[0] + a1[0], O[1] + a1[1]),
      arrow(O[0], O[1], O[0] + a2[0], O[1] + a2[1], 'w'),
    );
  })(),
};

/* ---------- 4. least squares: the line whose squared residuals add up least ---------- */
const XS = [0, 1, 2, 3, 4, 5, 6, 7];
const noise = [0.6, -0.5, 0.3, 0.9, -0.8, 0.2, -0.6, 0.4];
const YS = XS.map((x, i) => 0.55 * x + 1.1 + noise[i]);
const FIT = (() => {
  // normal equations AᵀA x̂ = Aᵀb for A = [x 1]
  const n = XS.length, sx = XS.reduce((a, b) => a + b), sxx = XS.reduce((a, x) => a + x * x), sy = YS.reduce((a, b) => a + b), sxy = XS.reduce((a, x, i) => a + x * YS[i], 0);
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { m, b: (sy - m * sx) / n };
})();
const START = { m: -0.2, b: 4.6 };
const LS = [0, 0.4, 0.75, 1];
const lsAt = (t) => { const { k, next, s } = stations(t, LS.length, { start: 1.8, hold: 1.2, glide: 0.9 }); const q = lerp(LS[k], LS[next], s); return { k, m: lerp(START.m, FIT.m, q), b: lerp(START.b, FIT.b, q) }; };
const sse = (m, b) => XS.reduce((a, x, i) => a + (YS[i] - (m * x + b)) ** 2, 0);
const leastSquares = {
  id: 'least-squares',
  name: 'The line with the least squared error',
  tex: 'A^{\\mathsf T}\\!A\\,\\hat{\\mathbf x} = A^{\\mathsf T}\\mathbf b',
  src: { lecture: 'least-squares' },
  dur: 10.4,
  still: 8.6,
  draw(g, t) {
    const O = [22, 100], u = 12.5;
    const P = (x, y) => [O[0] + x * u, O[1] - y * u];
    const ax = prog(t, 0, 1.0);
    g.line(...P(-0.5, 0), ...P(7.6, 0), { c: 'd', w: 2, p: ax });
    g.line(...P(0, -0.3), ...P(0, 7.4), { c: 'd', w: 2, p: ax });
    const { m, b } = lsAt(t);
    const lp = prog(t, 1.0, 1.8);
    // each residual drawn as an actual square: their total area is what the fit makes small
    XS.forEach((x, i) => {
      const r = YS[i] - (m * x + b);
      const [px, py] = P(x, YS[i]), q = P(x, m * x + b)[1];
      const side = Math.abs(r) * u;
      g.rect(px, Math.min(py, q), side, side, { c: 'c', fill: 0.16, w: 2, a: 0.7, p: lp });
      g.line(px, py, px, q, { c: 'w', w: 2, p: lp });
    });
    g.line(...P(-0.4, m * -0.4 + b), ...P(7.5, m * 7.5 + b), { c: 'c', p: lp });
    XS.forEach((x, i) => g.node(...P(x, YS[i]), 1.8, { c: 'w', fill: 1, p: prog(t, 0.3 + i * 0.08, 0.7 + i * 0.08) }));

    // Σr² as one bar beside the plot
    const X = 152, Y0 = 100, k = 80 / sse(START.m, START.b);
    const e = sse(m, b);
    g.line(X - 12, Y0, X + 12, Y0, { c: 'd', w: 2, p: ax });
    g.rect(X - 7, Y0 - e * k, 14, e * k, { c: 'c', fill: 0.3, p: lp });
    g.text('\u03a3r\u00b2', X, Y0 + 6, { size: 4.6, c: 'd', p: ax });
    g.text(fmt(e), X, Y0 - e * k - 6, { size: 5, c: 'c', p: lp });
  },
  mark: (() => {
    const pts = [[8, 27], [17, 25], [26, 17], [35, 18], [44, 10], [52, 9]];
    const m = -0.42, b = 30.5;
    return mark(
      line([[4, m * 4 + b], [56, m * 56 + b]]),
      ...pts.map(([x, y]) => line([[x, y], [x, m * x + b]], 't w')),
      ...pts.map(([x, y]) => circ(x, y, 2, 'wdot')),
    );
  })(),
};

export default [quadratic, eigen, determinant, leastSquares];
