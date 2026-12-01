/**
 * Surface explorer for z = f(x, y), typed or from presets, on a chosen window. A point (x₀, y₀) and a direction θ
 * come from sliders. The 3D view draws the graph coloured by height with the tangent plane, the gradient on the
 * floor and the slice along the direction; the contour map draws the level curves with ∇f, the unit vector u and
 * the projection D_u f. Leads with the gradient at the point and what it says (uphill direction, steepest slope),
 * then the directional derivative, the tangent plane and every critical point in the window with its
 * second-derivative test, worked out step by step with the learner's own f.
 *
 * Published: f (f(x₀, y₀)), x0, y0, theta (direction of u, degrees), fx, fy (partials at the point), gradX, gradY (the
 * same, as the gradient's components), gradNorm (|∇f|), gradAngle (direction of ∇f in degrees, null when ∇f = 0),
 * dirDeriv (D_u f = ∇f · u), fxx, fxy, fyy (second partials at the point), tangentPlane (z = … as text in x, y),
 * critical ([{ x, y, z, D, kind: 'min' | 'max' | 'saddle' | 'inconclusive' }] in the window), criticalCount.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { niceLevels } from '../../../lectern/src/viz/fields.js';
import { Form, Figure, FieldError, results, explain, worked, legend, numTex, decTex } from '../ui.js';
import { tex, fn as compileNode } from '../math/sym.js';
import { partials, criticalPoints, heightRange, tangentPlane, directional, planeText, steepest } from '../math/surface.js';
import { niceStep } from '../figs.js';

const PRESETS = [
  { label: 'Paraboloid (a minimum)', values: { f: 'x^2 + y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [1, 0.6] },
  { label: 'Saddle', values: { f: 'x^2 - y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0.8, -0.6] },
  { label: 'Monkey saddle (test fails)', values: { f: 'x^3 - 3x y^2', X: ['-1.5', '1.5'], Y: ['-1.5', '1.5'] }, point: [0.7, 0.4] },
  { label: 'Gaussian bump (a maximum)', values: { f: 'e^(-(x^2 + y^2))', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0.6, 0.4] },
  { label: '$x^3 - 3x + y^2$ (min and saddle)', values: { f: 'x^3 - 3x + y^2', X: ['-2', '2'], Y: ['-2', '2'] }, point: [0, 0.8] },
  { label: 'Two wells', values: { f: 'x^4 + y^4 - 4x y', X: ['-2', '2'], Y: ['-2', '2'] }, point: [-0.4, 0.9] },
  { label: '$xy\\,e^{-(x^2+y^2)}$ (all three kinds)', values: { f: 'x y e^(-(x^2 + y^2))', X: ['-2', '2'], Y: ['-2', '2'] }, point: [1, -0.4] },
  { label: 'Egg crate', values: { f: 'sin x sin y', X: ['-4', '4'], Y: ['-4', '4'] }, point: [0.8, 2] },
  { label: 'Ripple', values: { f: 'cos(k sqrt(x^2 + y^2)) e^(-(x^2 + y^2)/8)', X: ['-5', '5'], Y: ['-5', '5'] }, params: { k: 2 }, point: [1.2, 0.8] },
  { label: 'Peaks', values: { f: '3(1 - x)^2 e^(-x^2 - (y + 1)^2) - 10(x/5 - x^3 - y^5) e^(-x^2 - y^2) - 1/3 e^(-(x + 1)^2 - y^2)', X: ['-3', '3'], Y: ['-3', '3'] }, point: [0.5, 1] },
];

const PARTIALS = [
  ['fx', 'f_x'],
  ['fy', 'f_y'],
  ['fxx', 'f_{xx}'],
  ['fxy', 'f_{xy}'],
  ['fyy', 'f_{yy}'],
];
const KIND = {
  min: { text: 'local minimum', why: '$D > 0$ and $f_{xx} > 0$', color: C.blue, key: 'blue' },
  max: { text: 'local maximum', why: '$D > 0$ and $f_{xx} < 0$', color: C.red, key: 'red' },
  saddle: { text: 'saddle point', why: '$D < 0$', color: C.purple, key: 'purple' },
  inconclusive: { text: 'test inconclusive', why: '$D = 0$: the test says nothing, look at the graph', color: C.muted, key: 'muted' },
};
const HEIGHT_COLORS = ['blue', 'teal', 'green', 'yellow', 'orange', 'red'];
const MAX_TEX = 420;
const MAX_LISTED = 8;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const dec = (x) => decTex(x, 4);
const short = (t) => (t.length <= MAX_TEX ? t : '\\text{(too long to show)}');
/** A number inside a product: (−1.2) in parentheses. */
const factor = (x) => (x < 0 ? `(${dec(x)})` : dec(x));
const pointTex = (x0, y0) => `(${dec(x0)}, ${dec(y0)})`;
const deg = (theta) => Math.round((theta * 180) / Math.PI);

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
  const how = el('div', { class: 'lab-how' });
  page.results.after(how);
  let pendingPoint = PRESETS[0].point;

  form.section('Function');
  form.presets(
    'Presets',
    PRESETS.map((p) => ({ ...p, onPick: () => (pendingPoint = p.point) })),
  );
  form.expr('f', { label: '$z = f(x, y)$', vars: ['x', 'y'], value: PRESETS[0].values.f, wide: true });
  form.hint('In $x$ and $y$, like “x^2 - y^2” or “sin x cos y”. Other letters become sliders.');
  form.range('X', { label: '$x$ runs from … to …', value: PRESETS[0].values.X });
  form.range('Y', { label: '$y$ runs from … to …', value: PRESETS[0].values.Y });
  form.hint('The window drawn; critical points are searched inside it.');

  form.section('Point and direction');
  form.slider('x0', { label: '$x_0$', min: -2, max: 2, step: 0.01, value: 1 });
  form.slider('y0', { label: '$y_0$', min: -2, max: 2, step: 0.01, value: 0.6 });
  form.slider('theta', { label: 'Direction $\\theta$ of $\\vec u$ (from the $+x$ axis)', min: 0, max: 360, step: 1, value: 90, fmt: (d) => `${Math.round(d)}^\\circ` });

  form.section('Show');
  form.choice('view', { options: [['3d', '3D graph'], ['contour', 'Contour map']], value: '3d' });
  form.toggle('tangent', { label: 'Tangent plane at $(x_0, y_0)$', value: true });
  form.toggle('dir', { label: 'Direction $\\vec u$ and the slice along it', value: true });
  form.toggle('crit', { label: 'Critical points', value: true });

  explain(page.notes, [
    ['What you see', 'The graph is coloured by height. Under the point, the red arrow $\\nabla f$ points uphill, the steepest way; the orange arrow $\\vec u$ is the direction you chose, and the orange slice is the graph above that line.'],
    ['Try', 'Turn $\\theta$ until $D_{\\vec u} f = 0$: $\\vec u$ then runs along the level curve. Switch to **Contour map** to see that the gradient crosses the level curves at right angles.'],
    ['Also try', 'Pick **Monkey saddle (test fails)**: at the origin $D = 0$, so the second-derivative test says nothing, yet the graph shows it is neither a minimum nor a maximum.'],
  ]);

  const cache = { sym: null, num: null, crit: null, window: null };
  form.fire();

  function update() {
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    draw(st);
    report(st);
    explainWork(st);
    publish(st);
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
      cache.sym = { key: symKey, P, raw, tex: { f: short(tex(node)), ...Object.fromEntries(Object.entries(P).map(([k, n]) => [k, short(tex(n))])) } };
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
    const up = steepest(at.fx, at.fy);
    const plane = [at.f, at.fx, at.fy].every(Number.isFinite) ? tangentPlane(at.f, at.fx, at.fy, x0, y0) : null;
    return { F, X, Y, x0, y0, theta, at, Du, up, plane, ...cache.crit, tex: cache.sym.tex };
  }

  // ------------------------------------------------------------------ figure

  function draw(st) {
    const is3d = form.get('view') === '3d';
    fig.build((s) => (is3d ? draw3d(s, st) : drawMap(s, st)));
    const g = st.up.slope;
    const kinds = form.get('crit') ? [...new Set(st.crit.points.map((p) => p.kind))] : [];
    legend(page.figure, [
      { color: 'blue', text: 'low' },
      { color: 'red', text: `high (${is3d ? 'graph' : 'map'} coloured by height)` },
      !is3d && Number.isFinite(st.at.f) && { color: 'ink', mark: 'line', text: 'the level curve through the point' },
      is3d && form.get('tangent') && st.plane && { color: 'purple', text: 'tangent plane at the point' },
      Number.isFinite(g) && g > 1e-9 && { color: 'red', mark: 'arrow', text: `$\\nabla f$, uphill${is3d ? ' (drawn on the floor)' : ''}` },
      form.get('dir') && { color: 'orange', mark: 'arrow', text: is3d ? '$\\vec u$ and the slice of the graph above it' : '$\\vec u$' },
      !is3d && form.get('dir') && g > 1e-9 && { color: 'green', text: 'bar along $\\vec u$: $D_{\\vec u} f$ (green uphill, purple downhill)' },
      ...kinds.map((k) => ({ color: KIND[k].key, mark: 'dot', text: KIND[k].text })),
    ]);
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
      y: 310,
      size: 380,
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
    const unit = Math.min(800 / (xb - xa), 480 / (yb - ya));
    const p = s.plane({ x: 480, y: 296, width: unit * (xb - xa), height: unit * (yb - ya), range: [xa, xb, ya, yb], step: niceStep(span, 6), names: ['x', 'y'] });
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
        gscale: g > 1e-9 ? Math.min(1, (0.22 * span) / g) : 1,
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
    const { at, x0, y0, theta, Du, crit, up, plane } = st;
    const P = pointTex(x0, y0);
    const rows = [];
    rows.push({
      label: `\\nabla f${P}`,
      value: `\\left\\langle ${dec(at.fx)},\\ ${dec(at.fy)} \\right\\rangle`,
      big: true,
      note: !Number.isFinite(up.slope)
        ? '$f$ has no derivative here'
        : up.angle === null
          ? 'zero: the graph is flat here (a critical point), every direction has slope $0$'
          : `uphill fastest toward $\\theta = ${Math.round(up.angle)}^\\circ$, where the slope is $|\\nabla f| = ${dec(up.slope)}$`,
    });
    const tilt = Math.abs(Du) <= 1e-9 * Math.max(1, up.slope) ? 'level: $\\vec u$ runs along the level curve' : Du > 0 ? `uphill: $f$ rises about $${dec(Du)}$ per unit step` : `downhill: $f$ falls about $${dec(-Du)}$ per unit step`;
    // with the direction switched off (or hidden by a lecture) there is no visible u to read a slope along
    if (form.get('dir')) rows.push({ label: 'D_{\\vec u} f', value: numTex(Du), note: `along $\\theta = ${deg(theta)}^\\circ$, ${tilt}` });
    rows.push({ label: `f${P}`, value: numTex(at.f) });
    if (plane) rows.push({ label: 'z', value: linear(plane.c, [[plane.a, 'x'], [plane.b, 'y']]), note: 'the tangent plane at the point' });
    else rows.push({ text: '$f$ or its partial derivatives are undefined at this point, so there is no tangent plane here.' });

    const cp = [];
    if (!crit.points.length) cp.push({ text: 'None: $\\nabla f$ is never $\\vec 0$ in this window.' });
    for (const c of crit.points) cp.push({ label: pointTex(c.x, c.y), value: `\\text{${KIND[c.kind].text}}`, note: `$f = ${dec(c.z)}$, $D = ${dec(c.D)}$: ${KIND[c.kind].why}` });
    if (crit.more) cp.push({ text: `More than ${crit.points.length} were found, so $f$ has a whole curve of critical points here (or is constant); some of them are listed.` });
    rows.push({ group: `Critical points in the window (${crit.points.length}${crit.more ? '+' : ''})`, rows: cp });

    rows.push({ group: 'All partial derivatives', rows: PARTIALS.map(([k, label]) => ({ label, value: st.tex[k], note: `at the point: $${numTex(at[k])}$` })) });
    results(page.results, rows);
  }

  function explainWork(st) {
    const { at, x0, y0, theta, Du, up, plane, crit } = st;
    const P = pointTex(x0, y0);
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const d = deg(theta);
    const listed = crit.points.slice(0, MAX_LISTED);
    worked(how, [
      {
        title: 'Partial derivatives: differentiate in one variable, holding the other fixed',
        tex: `\\begin{aligned} f_x &= ${st.tex.fx} & f_x${P} &= ${dec(at.fx)} \\\\ f_y &= ${st.tex.fy} & f_y${P} &= ${dec(at.fy)} \\end{aligned}`,
      },
      {
        title: 'The gradient collects them; it points uphill',
        tex: `\\begin{aligned} \\nabla f${P} &= \\langle ${dec(at.fx)},\\ ${dec(at.fy)} \\rangle \\\\ |\\nabla f| &= \\sqrt{${factor(at.fx)}^2 + ${factor(at.fy)}^2} = ${dec(up.slope)} \\end{aligned}`,
      },
      form.get('dir') && {
        title: `Directional derivative along $\\vec u = \\langle \\cos ${d}^\\circ, \\sin ${d}^\\circ \\rangle$`,
        tex: `\\begin{aligned} D_{\\vec u} f &= \\nabla f\\cdot\\vec u = ${dec(at.fx)}\\cdot ${factor(c)} + ${dec(at.fy)}\\cdot ${factor(s)} \\\\ &= ${dec(Du)} \\end{aligned}`,
        text: 'The largest it can be is $|\\nabla f|$, when $\\vec u$ points along $\\nabla f$.',
      },
      plane
        ? {
            title: 'Tangent plane: $z = f(x_0, y_0) + f_x\\,(x - x_0) + f_y\\,(y - y_0)$',
            tex: `\\begin{aligned} z &= ${linear(at.f, [[at.fx, shifted('x', x0)], [at.fy, shifted('y', y0)]])} \\\\ &= ${linear(plane.c, [[plane.a, 'x'], [plane.b, 'y']])} \\end{aligned}`,
          }
        : { title: 'Tangent plane', text: '$f$ or its partial derivatives are undefined at this point.' },
      {
        title: 'Second partial derivatives, for the test $D = f_{xx} f_{yy} - f_{xy}^2$',
        tex: `\\begin{aligned} f_{xx} &= ${st.tex.fxx} \\\\ f_{xy} &= ${st.tex.fxy} \\\\ f_{yy} &= ${st.tex.fyy} \\end{aligned}`,
      },
      {
        title: 'Critical points: where $\\nabla f = \\vec 0$, classified by $D$ (and the sign of $f_{xx}$)',
        tex: listed.length
          ? `\\begin{array}{llll} ${listed.map((p) => `${pointTex(p.x, p.y)} & D = ${dec(p.D)} & f_{xx} = ${dec(p.fxx)} & \\text{${KIND[p.kind].text}}`).join(' \\\\ ')} \\end{array}`
          : null,
        text: listed.length
          ? `${crit.points.length > listed.length ? `And ${crit.points.length - listed.length} more. ` : ''}Solved numerically from a grid of starting points in the window.`
          : 'None in this window: $\\nabla f$ is never $\\vec 0$ here.',
        tone: 'ok',
      },
    ]);
  }

  function publish(st) {
    const { at, x0, y0, Du, up, plane, crit } = st;
    page.publish({
      f: at.f,
      x0,
      y0,
      theta: form.get('theta'),
      fx: at.fx,
      fy: at.fy,
      gradX: at.fx,
      gradY: at.fy,
      gradNorm: up.slope,
      gradAngle: up.angle,
      dirDeriv: Du,
      fxx: at.fxx,
      fxy: at.fxy,
      fyy: at.fyy,
      tangentPlane: plane ? planeText(plane) : null,
      critical: crit.points.map((p) => ({ x: p.x, y: p.y, z: p.z, D: p.D, kind: p.kind })),
      criticalCount: crit.points.length,
    });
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
