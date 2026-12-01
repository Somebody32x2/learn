/**
 * Surface explorer for z = f(x, y), typed or from presets, on a chosen window. A point (x₀, y₀) and a direction θ
 * come from sliders. The 3D view draws the graph coloured by height with the tangent plane, the gradient on the
 * floor and the slice along the direction; the contour map draws the level curves with ∇f, the unit vector u and
 * the projection D_u f. Results: the partial derivatives (symbolic and at the point), the gradient, the directional
 * derivative, the tangent plane and every critical point in the window with its second-derivative test.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { niceLevels } from '../../../lectern/src/viz/fields.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex } from '../ui.js';
import { tex, fn as compileNode } from '../math/sym.js';
import { partials, criticalPoints, heightRange, tangentPlane, directional } from '../math/surface.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: 'Paraboloid', values: { f: 'x^2 + y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [1, 0.6] },
  { label: 'Saddle', values: { f: 'x^2 - y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0.8, -0.6] },
  { label: 'Monkey saddle', values: { f: 'x^3 - 3x y^2', X: ['-1.5', '1.5'], Y: ['-1.5', '1.5'] }, point: [0.7, 0.4] },
  { label: 'Ripple', values: { f: 'cos(k sqrt(x^2 + y^2)) e^(-(x^2 + y^2)/8)', X: ['-5', '5'], Y: ['-5', '5'] }, params: { k: 2 }, point: [1.2, 0.8] },
  { label: 'Gaussian bump', values: { f: 'e^(-(x^2 + y^2))', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0.6, 0.4] },
  { label: 'Egg crate', values: { f: 'sin x sin y', X: ['-4', '4'], Y: ['-4', '4'] }, point: [0.8, 2] },
  { label: '$xy\\,e^{-(x^2+y^2)}$', values: { f: 'x y e^(-(x^2 + y^2))', X: ['-2', '2'], Y: ['-2', '2'] }, point: [1, -0.4] },
  { label: '$x^3 - 3x + y^2$', values: { f: 'x^3 - 3x + y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0, 0.8] },
  { label: 'Two wells', values: { f: 'x^4 + y^4 - 4x y', X: ['-2', '2'], Y: ['-2', '2'] }, point: [-0.4, 0.9] },
  { label: 'Peaks', values: { f: '3(1 - x)^2 e^(-x^2 - (y + 1)^2) - 10(x/5 - x^3 - y^5) e^(-x^2 - y^2) - 1/3 e^(-(x + 1)^2 - y^2)', X: ['-3', '3'], Y: ['-3', '3'] }, point: [0.5, 1] },
];

const SECOND = [
  ['fx', 'f_x'],
  ['fy', 'f_y'],
  ['fxx', 'f_{xx}'],
  ['fxy', 'f_{xy}'],
  ['fyy', 'f_{yy}'],
];
const KIND = {
  min: { text: 'local minimum', why: '$D > 0$, $f_{xx} > 0$', color: C.blue },
  max: { text: 'local maximum', why: '$D > 0$, $f_{xx} < 0$', color: C.red },
  saddle: { text: 'saddle point', why: '$D < 0$', color: C.purple },
  inconclusive: { text: 'test inconclusive', why: '$D = 0$: look at the graph', color: C.muted },
};
const HEIGHT_COLORS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red'];
const MAX_TEX = 420;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dec = (x) => decTex(x, 4);
const short = (t) => (t.length <= MAX_TEX ? t : '\\text{(too long to show)}');

/** "(x - 0.8)", "x", "(x + 1.2)" */
const shifted = (v, at) => (Math.abs(at) < 1e-12 ? v : `(${v} ${at > 0 ? '-' : '+'} ${dec(Math.abs(at))})`);
/** c₀ + c₁ t₁ + c₂ t₂ with signs folded and zero terms dropped. */
function linear(c0, terms) {
  let out = Math.abs(c0) < 1e-12 ? '' : dec(c0);
  for (const [c, t] of terms) {
    if (Math.abs(c) < 1e-12) continue;
    const mag = Math.abs(Math.abs(c) - 1) < 1e-12 ? '' : `${dec(Math.abs(c))}\\,`;
    out += out ? ` ${c < 0 ? '-' : '+'} ${mag}${t}` : `${c < 0 ? '-' : ''}${mag}${t}`;
  }
  return out || '0';
}

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: { k: { value: 2, min: 0.5, max: 4 } },
  });
  const fig = new Figure(page.figure, { label: 'The graph of f with its tangent plane and gradient' });
  let pendingPoint = PRESETS[0].point;

  form.section('Function');
  form.presets(
    'Presets',
    PRESETS.map((p) => ({ ...p, onPick: () => (pendingPoint = p.point) })),
  );
  form.expr('f', { label: '$z = f(x, y)$', vars: ['x', 'y'], value: PRESETS[0].values.f, wide: true });
  form.range('X', { label: '$x$ from … to …', value: PRESETS[0].values.X });
  form.range('Y', { label: '$y$ from … to …', value: PRESETS[0].values.Y });

  form.section('Point and direction');
  form.slider('x0', { label: '$x_0$', min: -2, max: 2, step: 0.01, value: 1 });
  form.slider('y0', { label: '$y_0$', min: -2, max: 2, step: 0.01, value: 0.6 });
  form.slider('theta', { label: 'Direction $\\theta$ of $\\vec u$', min: 0, max: 360, step: 1, value: 30, fmt: (d) => `${Math.round(d)}^\\circ` });

  form.section('Show');
  form.choice('view', { options: [['3d', '3D graph'], ['contour', 'Contour map']], value: '3d' });
  form.toggle('tangent', { label: 'Tangent plane at $(x_0, y_0)$', value: true });
  form.toggle('dir', { label: 'Direction $\\vec u$ and the slice along it', value: true });
  form.toggle('crit', { label: 'Critical points', value: true });

  explain(page.notes, [
    ['Reading the picture', 'The graph is coloured by height, low blue to high red, matching the contour map. The red arrow under the point is $\\nabla f = \\langle f_x, f_y\\rangle$: it points uphill, straight across the level curves, and its length is the steepest slope there.'],
    ['Directional derivative', 'Turn $\\theta$: the orange slice runs across the surface along $\\vec u = \\langle\\cos\\theta, \\sin\\theta\\rangle$, and its slope at the point is $D_{\\vec u} f = \\nabla f\\cdot\\vec u = |\\nabla f|\\cos\\varphi$. On the contour map the bar along $\\vec u$ has that signed length: green uphill, purple downhill, zero along the level curve.'],
    ['Critical points', 'Where $\\nabla f = \\vec 0$ the tangent plane is flat. The test uses $D = f_{xx}f_{yy} - f_{xy}^2$: $D > 0$ is a minimum or maximum (by the sign of $f_{xx}$), $D < 0$ a saddle, $D = 0$ says nothing (the monkey saddle, the rings of the ripple). They are found numerically from a grid of starting points, so a point just outside the window is not listed.'],
  ]);

  const cache = { sym: null, num: null, crit: null, window: null };
  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    draw(st);
    report(st);
  }

  function compute() {
    const node = form.get('f');
    const X = form.get('X');
    const Y = form.get('Y');
    if (!(X[1] > X[0]) || !(Y[1] > Y[0])) throw new FieldError('Each range needs from < to.');
    const names = form.field('f').parsed.params;

    // symbolic work only when the formula changes
    const symKey = tex(node);
    if (cache.sym?.key !== symKey) {
      const P = partials(node);
      const nodes = { f: node, ...P };
      const raw = Object.fromEntries(Object.entries(nodes).map(([k, n]) => [k, compileNode(n, ['x', 'y', ...names])]));
      cache.sym = { key: symKey, P, raw, tex: Object.fromEntries(Object.entries(P).map(([k, n]) => [k, short(tex(n))])) };
    }
    const pv = form.paramValues();
    const vals = names.map((n) => pv[n] ?? 1);
    const numKey = `${symKey}|${vals.join(',')}`;
    if (cache.num?.key !== numKey) {
      const F = Object.fromEntries(Object.entries(cache.sym.raw).map(([k, g]) => [k, vals.length ? (x, y) => g(x, y, ...vals) : g]));
      cache.num = { key: numKey, F };
    }
    const F = cache.num.F;
    const critKey = `${numKey}|${X}|${Y}`;
    if (cache.crit?.key !== critKey) cache.crit = { key: critKey, crit: criticalPoints(F, X, Y), zr: heightRange(F.f, X, Y) };

    // the point sliders follow the window
    const winKey = `${X}|${Y}`;
    if (cache.window !== winKey || pendingPoint) {
      cache.window = winKey;
      for (const [name, [lo, hi], i] of [['x0', X, 0], ['y0', Y, 1]]) {
        const s = form.field(name);
        const v = pendingPoint ? pendingPoint[i] : s.value;
        s.input.min = lo;
        s.input.max = hi;
        s.input.step = niceStep(hi - lo, 200);
        s.set(clamp(v, lo, hi));
      }
      pendingPoint = null;
    }
    const x0 = form.get('x0');
    const y0 = form.get('y0');
    const theta = (form.get('theta') * Math.PI) / 180;
    const at = Object.fromEntries(Object.entries(F).map(([k, g]) => [k, g(x0, y0)]));
    const Du = directional(at.fx, at.fy, theta);
    return { F, X, Y, x0, y0, theta, at, Du, ...cache.crit, tex: cache.sym.tex };
  }

  // ------------------------------------------------------------------ figure

  function draw(st) {
    fig.build((s) => (form.get('view') === '3d' ? draw3d(s, st) : drawMap(s, st)));
  }

  function draw3d(s, { F, X, Y, x0, y0, theta, at, crit, zr }) {
    const [xa, xb] = X;
    const [ya, yb] = Y;
    const xySpan = Math.max(xb - xa, yb - ya);
    const zSpan = zr[1] - zr[0];
    const zRange = [zr[0] - 0.08 * zSpan, zr[1] + 0.08 * zSpan];
    // z is drawn between half and nine tenths of the window's width, whatever its units
    const zDrawn = clamp(zSpan / xySpan, 0.5, 0.9) * xySpan;
    const kz = zDrawn / (zRange[1] - zRange[0]);
    const floorZ = zRange[0];
    const sp = s.space3d({
      x: 480,
      y: 316,
      size: 470,
      range: [X, Y, zRange],
      aspect: [1, 1, kz],
      ticks: 0,
      floor: { z: floorZ, step: niceStep(xySpan, 6) },
    });
    const S = sp.surface(F.f, { domain: [xa, xb, ya, yb], res: 34, colorBy: 'height', heightRange: zr, colors: HEIGHT_COLORS, mesh: 8, opacity: 0.92, clip: 'z' });
    const inBox = (z) => Number.isFinite(z) && z >= zRange[0] && z <= zRange[1];
    const g = Math.hypot(at.fx, at.fy);

    if (form.get('crit')) {
      for (const p of crit.points) if (inBox(p.z)) sp.point([p.x, p.y, p.z], { color: KIND[p.kind].color, r: 7 });
    }
    if (inBox(at.f)) {
      sp.segment([x0, y0, floorZ], [x0, y0, at.f], { color: C.muted, width: 2, dash: true });
      if (form.get('tangent') && Number.isFinite(at.fx) && Number.isFinite(at.fy)) {
        // keep the patch inside the box: its corners rise |f_x| e + |f_y| e above the point
        const e = Math.min(0.16 * xySpan, (0.3 * zSpan) / Math.max(Math.abs(at.fx) + Math.abs(at.fy), 1e-9));
        sp.tangentPlane(S, [x0, y0], { extent: e });
      } else sp.point([x0, y0, at.f], { color: C.ink });
    }
    if (Number.isFinite(g) && g > 1e-9) {
      sp.gradient(F.f, [x0, y0], { z: floorZ, scale: Math.min(1, (0.28 * xySpan) / g), label: '\\nabla f' });
    }
    if (form.get('dir')) {
      const u = [Math.cos(theta), Math.sin(theta)];
      sp.vector([0.16 * xySpan * u[0], 0.16 * xySpan * u[1], 0], { tail: [x0, y0, floorZ], color: C.orange, width: 4.5, label: '\\vec u', labelSize: 32 });
      const lines = slice(F.f, X, Y, x0, y0, u, 0.4 * xySpan, inBox);
      if (lines.length) sp.path({ lines }, { color: C.orange, width: 4.5, bias: sp.Rd * 0.06 });
    }
    return { spaces: [sp] };
  }

  function drawMap(s, { F, X, Y, x0, y0, theta, at, crit, zr }) {
    const [xa, xb] = X;
    const [ya, yb] = Y;
    const span = Math.max(xb - xa, yb - ya);
    const unit = Math.min(820 / (xb - xa), 500 / (yb - ya));
    const p = s.plane({ x: 480, y: 290, width: unit * (xb - xa), height: unit * (yb - ya), range: [xa, xb, ya, yb], step: niceStep(span, 6), names: ['x', 'y'] });
    const levels = niceLevels(zr[0], zr[1], 9);
    p.contours(F.f, levels, { fill: true, n: 64, width: 2.5, labels: levels.length <= 8 });
    if (Number.isFinite(at.f)) p.levelCurve(F.f, at.f, { color: C.ink, width: 3 });
    if (form.get('crit')) {
      for (const c of crit.points) p.critical([c.x, c.y], c.kind, { color: KIND[c.kind].color });
    }
    const g = Math.hypot(at.fx, at.fy);
    if (Number.isFinite(g)) {
      p.directional(F.f, [x0, y0], {
        angle: theta,
        ulen: 0.16 * span,
        gscale: g > 1e-9 ? Math.min(1, (0.3 * span) / g) : 1,
        grad: g > 1e-9,
        projection: form.get('dir') && g > 1e-9,
        uLabel: form.get('dir') ? '\\vec u' : null,
        readout: false,
      });
    }
    return {};
  }

  // ------------------------------------------------------------------ results

  function report(st) {
    const { at, x0, y0, theta, Du, crit } = st;
    const P = `(${dec(x0)}, ${dec(y0)})`;
    const deg = Math.round((theta * 180) / Math.PI);
    const g = Math.hypot(at.fx, at.fy);
    const rows = [];
    rows.push({ label: `f${P}`, value: numTex(at.f), big: true });

    rows.push({ head: 'Partial derivatives' });
    for (const [k, label] of SECOND) rows.push({ label, value: st.tex[k], note: `at the point: $${numTex(at[k])}$` });

    rows.push({ head: 'Gradient and slopes' });
    rows.push({ label: '\\nabla f', value: `\\left\\langle ${dec(at.fx)},\\ ${dec(at.fy)} \\right\\rangle` });
    const uphill = g > 1e-9 ? Math.round((((Math.atan2(at.fy, at.fx) * 180) / Math.PI) + 360) % 360) : null;
    rows.push({ label: '|\\nabla f|', value: numTex(g), note: uphill === null ? 'no steepest direction: the tangent plane is flat here' : `steepest ascent, toward $\\theta = ${uphill}^\\circ$` });
    rows.push({
      label: 'D_{\\vec u} f',
      value: numTex(Du),
      note: `$\\vec u = \\langle \\cos ${deg}^\\circ, \\sin ${deg}^\\circ \\rangle = \\langle ${dec(Math.cos(theta))},\\ ${dec(Math.sin(theta))} \\rangle$, $D_{\\vec u} f = \\nabla f\\cdot\\vec u$`,
    });

    rows.push({ head: 'Tangent plane' });
    if ([at.f, at.fx, at.fy].every(Number.isFinite)) {
      const T = tangentPlane(at.f, at.fx, at.fy, x0, y0);
      rows.push({ label: 'z', value: linear(at.f, [[at.fx, shifted('x', x0)], [at.fy, shifted('y', y0)]]) });
      rows.push({ label: 'z', value: linear(T.c, [[T.a, 'x'], [T.b, 'y']]), note: 'the same plane, multiplied out' });
    } else rows.push({ text: '$f$ or its partial derivatives are undefined at this point, so there is no tangent plane here.' });

    rows.push({ head: 'Critical points in the window' });
    if (!crit.points.length) rows.push({ text: 'None: $\\nabla f$ is never $\\vec 0$ in this window.' });
    for (const c of crit.points) {
      rows.push({ label: `(${dec(c.x)}, ${dec(c.y)})`, value: `\\text{${KIND[c.kind].text}}`, note: `$f = ${dec(c.z)}$, $D = ${dec(c.D)}$; ${KIND[c.kind].why}` });
    }
    if (crit.more) rows.push({ text: `More than ${crit.points.length} were found, so $f$ has a whole curve of critical points here (or is constant); some of them are listed.` });
    results(page.results, rows);
  }

  return () => fig.destroy();
}

/** Polylines of the curve on the graph through (x₀, y₀) along u, inside the window and the box (broken where not). */
function slice(f, [xa, xb], [ya, yb], x0, y0, u, reach, inBox) {
  const lines = [];
  let cur = [];
  const n = 80;
  for (let i = 0; i <= n; i++) {
    const t = -reach + (2 * reach * i) / n;
    const x = x0 + t * u[0];
    const y = y0 + t * u[1];
    const z = f(x, y);
    if (x >= xa && x <= xb && y >= ya && y <= yb && inBox(z)) cur.push([x, y, z]);
    else if (cur.length) {
      if (cur.length > 1) lines.push(cur);
      cur = [];
    }
  }
  if (cur.length > 1) lines.push(cur);
  return lines;
}
