/**
 * Work and line integrals: any curve r(t) in the plane or in space, any field F (typed, from presets, or the gradient
 * of a typed potential) and any scalar f. Walks a marker along the curve with F and the direction of travel, plots
 * the integrand F(r(t)) · r′(t) with its running area, and computes ∫ F · dr, ∫ f ds and the arc length. Then asks
 * whether F is conservative: its curl, a potential when one can be found, and the same work along the straight
 * segment between the end points.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex } from '../ui.js';
import { tex, simplify, deriv, fn as compileNode, numValue } from '../math/sym.js';
import { curve, segment, work, scalar, arcLength, workIntegrand, speedNode, scalarIntegrand, curlNodes, curlFree, potential, isPotential } from '../math/lineint.js';
import { bounds, fitRange, fitSpace, niceStep } from '../figs.js';

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];

const CURVES = [
  { label: 'Unit circle', values: { dim: '2', r2: ['cos t', 'sin t'], T: ['0', '2pi'] } },
  { label: 'Ellipse', values: { dim: '2', r2: ['a cos t', 'b sin t'], T: ['0', '2pi'] }, params: { a: 2, b: 1 } },
  { label: 'Segment', values: { dim: '2', r2: ['-1 + 3t', '-1 + 2t'], T: ['0', '1'] } },
  { label: 'Parabola arc', values: { dim: '2', r2: ['t', 't^2'], T: ['-1', '1.5'] } },
  { label: 'Figure eight', values: { dim: '2', r2: ['2 sin t', 'sin(2t)'], T: ['0', '2pi'] } },
  { label: 'Cardioid', values: { dim: '2', r2: ['(1 + cos t) cos t', '(1 + cos t) sin t'], T: ['0', '2pi'] } },
  { label: 'Helix', values: { dim: '3', r3: ['R cos t', 'R sin t', 'c t'], T: ['0', '4pi'] }, params: { R: 1.5, c: 0.25 } },
  { label: 'Trefoil knot', values: { dim: '3', r3: ['sin t + 2 sin(2t)', 'cos t - 2 cos(2t)', '-sin(3t)'], T: ['0', '2pi'] } },
  { label: 'Segment in space', values: { dim: '3', r3: ['1 - t', '2t', '1.5t'], T: ['0', '1'] } },
  { label: 'Twisted cubic', values: { dim: '3', r3: ['t', 't^2', 't^3'], T: ['-1', '1.2'] } },
  { label: 'Viviani', values: { dim: '3', r3: ['1 + cos t', 'sin t', '2 sin(t/2)'], T: ['0', '4pi'] } },
];

const FIELDS = [
  { label: 'Rotation', values: { Fmode: 'field', F2: ['-y', 'x'], F3: ['-y', 'x', '0'] } },
  { label: 'Gradient $\\nabla\\varphi$', values: { Fmode: 'grad', phi2: 'x y^2 + sin x', phi3: 'x y z + z^2' } },
  { label: 'Radial', values: { Fmode: 'field', F2: ['x', 'y'], F3: ['x', 'y', 'z'] } },
  { label: 'Constant', values: { Fmode: 'field', F2: ['1', '1/2'], F3: ['1', '1/2', '1'] } },
  { label: 'Shear', values: { Fmode: 'field', F2: ['y', '0'], F3: ['y', '0', '0'] } },
  { label: 'Vortex', values: { Fmode: 'field', F2: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], F3: ['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'] } },
  { label: 'Inverse square', values: { Fmode: 'field', F2: ['-x/(x^2+y^2)^(3/2)', '-y/(x^2+y^2)^(3/2)'], F3: ['-x/(x^2+y^2+z^2)^(3/2)', '-y/(x^2+y^2+z^2)^(3/2)', '-z/(x^2+y^2+z^2)^(3/2)'] } },
  { label: 'Messy', values: { Fmode: 'field', F2: ['x^2 - y', 'x y'], F3: ['x^2 - y', 'y z', 'sin(x) + z'] } },
];

const SCALARS = [
  { label: '$f = 1$ (length)', values: { f2: '1', f3: '1' } },
  { label: 'Distance$^2$', values: { f2: 'x^2 + y^2', f3: 'x^2 + y^2 + z^2' } },
  { label: 'Density $y$ / $z$', values: { f2: 'y', f3: 'z' } },
  { label: 'Product', values: { f2: 'x y', f3: 'x y z' } },
];

const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const short = (t, max = 480) => (t.length <= max ? t : null);
const agree = (a, b) => Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b));
const dot = (u, w) => u.reduce((s, x, i) => s + x * w[i], 0);
const norm = (u) => Math.hypot(...u);
const isZeroNode = (n) => numValue(n) === 0;

export function render(page) {
  let Tcur = [0, 2 * Math.PI];
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: {
      R: { value: 1.5, min: 0.2, max: 3 },
      a: { value: 2, min: 0.2, max: 4 },
      b: { value: 1, min: 0.2, max: 4 },
      c: { value: 0.25, min: -1, max: 1, step: 0.01 },
      k: { value: 1, min: -3, max: 3 },
    },
  });
  const fig = new Figure(page.figure, { label: 'The curve, the field and the integrand' });

  form.section('Curve $C$: $\\vec r(t)$');
  form.choice('dim', { options: [['2', 'In the plane'], ['3', 'In space']], value: '2' });
  form.presets('Presets', CURVES.map((c) => ({ ...c, onPick: applyVisibility })));
  form.vector('r2', { label: '$\\vec r(t) = \\langle x(t), y(t) \\rangle$', vars: ['t'], names: ['$x$', '$y$'], value: CURVES[0].values.r2, reserved: XYZ });
  form.vector('r3', { label: '$\\vec r(t) = \\langle x(t), y(t), z(t) \\rangle$', vars: ['t'], names: ['$x$', '$y$', '$z$'], value: CURVES[6].values.r3, reserved: XYZ });
  form.range('T', { label: '$t$ from … to …', value: CURVES[0].values.T });

  form.section('Field $\\vec F$');
  form.choice('Fmode', { options: [['field', 'Type $\\vec F$'], ['grad', 'Type a potential $\\varphi$']], value: 'field' });
  form.presets('Presets', FIELDS.map((f) => ({ ...f, onPick: applyVisibility })));
  form.vector('F2', { label: '$\\vec F(x, y) = \\langle P, Q \\rangle$', vars: XY, names: ['$P$', '$Q$'], value: FIELDS[0].values.F2, reserved: ['t', 'z'] });
  form.vector('F3', { label: '$\\vec F(x, y, z) = \\langle P, Q, R \\rangle$', vars: XYZ, names: ['$P$', '$Q$', '$R$'], value: FIELDS[0].values.F3, reserved: ['t'] });
  form.expr('phi2', { label: '$\\varphi(x, y)$, and $\\vec F = \\nabla\\varphi$', vars: XY, value: FIELDS[1].values.phi2, reserved: ['t', 'z'] });
  form.expr('phi3', { label: '$\\varphi(x, y, z)$, and $\\vec F = \\nabla\\varphi$', vars: XYZ, value: FIELDS[1].values.phi3, reserved: ['t'] });

  form.section('Scalar $f$ for $\\int_C f\\,ds$');
  form.presets('Presets', SCALARS);
  form.expr('f2', { label: '$f(x, y)$', vars: XY, value: SCALARS[1].values.f2, reserved: ['t', 'z'] });
  form.expr('f3', { label: '$f(x, y, z)$', vars: XYZ, value: SCALARS[1].values.f3, reserved: ['t'] });

  form.section('Show');
  form.slider('tpos', { label: 'Marker at $t$', min: 0, max: 1, step: 0.002, value: 0.3, fmt: (s) => decTex(Tcur[0] + s * (Tcur[1] - Tcur[0]), 3) });
  form.toggle('segment', { label: 'The straight segment from $\\vec r(a)$ to $\\vec r(b)$' });
  form.toggle('levels', { label: 'Level curves of $\\varphi$ (when there is one)', value: true });
  form.toggle('field', { label: 'The field $\\vec F$ around the curve', value: true });

  explain(page.notes, [
    ['What the picture shows', "The orange curve is $C$, its arrows pointing the way $t$ increases. The marker carries $\\vec F$ (blue) and the direction of travel (red); in the plane the bar along the curve is the part of $\\vec F$ along it, green where the field helps the motion, purple where it fights it. The panel plots $\\vec F(\\vec r(t))\\cdot\\vec r\\,'(t)$: its signed area up to the marker is the work done so far."],
    ['Conservative fields', "If $\\vec F = \\nabla\\varphi$, the work is $\\varphi(\\text{end}) - \\varphi(\\text{start})$ whatever the path, and every closed loop gives 0. A zero curl is the test, but only on a domain without holes: the vortex has curl 0 wherever it is defined, yet circles the origin with work $2\\pi$."],
    ['Things to try', "Reverse the curve (replace $t$ by $-t$ and the range by $[-b, -a]$): $\\int \\vec F\\cdot d\\vec r$ changes sign, while the length and $\\int f\\,ds$ stay the same. Reparametrise ($t \\to t^3$ on $[0, \\sqrt[3]{2\\pi}]$) and the integrals don\u2019t move; the integrand panel does."],
  ]);

  let state = null;
  applyVisibility();
  form.fire();

  function applyVisibility() {
    const d3 = form.get('dim') === '3';
    const grad = form.get('Fmode') === 'grad';
    form.show('r2', !d3);
    form.show('r3', d3);
    form.show('F2', !d3 && !grad);
    form.show('F3', d3 && !grad);
    form.show('phi2', !d3 && grad);
    form.show('phi3', d3 && grad);
    form.show('f2', !d3);
    form.show('f3', d3);
    form.show('levels', !d3);
  }

  /** Every input except the marker slider: when only the marker moved, nothing is recomputed. */
  function signature() {
    const parts = [];
    for (const f of form.fields.values()) {
      if (f.kind === 'slider') continue;
      if (f.parts) parts.push(f.parts.map((p) => p.input.value));
      else if (f.input && f.kind !== 'toggle') parts.push(f.input.value);
      else parts.push(f.value);
    }
    return JSON.stringify([parts, form.paramValues()]);
  }

  function update() {
    applyVisibility();
    form.syncParams();
    const key = signature();
    if (state && state.key === key) {
      state.view?.setT(tNow());
      return;
    }
    try {
      state = compute();
      state.key = key;
    } catch (err) {
      state = null;
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    Tcur = state.T;
    form.field('tpos').set(form.get('tpos'));
    draw(state);
    report(state);
  }

  const tNow = () => Tcur[0] + form.get('tpos') * (Tcur[1] - Tcur[0]);

  function compute() {
    const d3 = form.get('dim') === '3';
    const dim = d3 ? 3 : 2;
    const vars = d3 ? XYZ : XY;
    const rSym = form.get(d3 ? 'r3' : 'r2');
    const T = form.get('T');
    if (!(T[1] > T[0])) throw new FieldError('The range needs from < to.');
    const grad = form.get('Fmode') === 'grad';
    const phiTyped = grad ? form.get(d3 ? 'phi3' : 'phi2') : null;
    const FSym = grad ? vars.map((v) => deriv(phiTyped, v)) : form.get(d3 ? 'F3' : 'F2');
    const fSym = form.get(d3 ? 'f3' : 'f2');
    const bindAll = (n) => simplify(form.bind(n));

    const c = curve(rSym.map(bindAll));
    const FNum = FSym.map(bindAll);
    const Fs = FNum.map((n) => compileNode(n, vars));
    const F = (...p) => Fs.map((g) => g(...p));
    const f = compileNode(bindAll(fSym), vars);

    // the curve's samples: its box, whether it closes up, the field's size along it
    const pts = [];
    let maxF = 0;
    let maxV = 0;
    for (let i = 0; i <= 240; i++) {
      const t = T[0] + ((T[1] - T[0]) * i) / 240;
      const p = c.r(t);
      pts.push(p);
      const m = norm(F(...p));
      if (Number.isFinite(m)) maxF = Math.max(maxF, m);
      const v = norm(c.dr(t));
      if (Number.isFinite(v)) maxV = Math.max(maxV, v);
    }
    if (!pts.some((p) => p.every(Number.isFinite))) throw new FieldError('The curve is undefined on this range.');
    const b = bounds(pts).slice(0, dim);
    const big = Math.max(...b.map(([lo, hi]) => hi - lo), 1e-6);
    const box = b.map((r) => fitRange(r, { pad: 0.15, origin: false, min: Math.max(big * 0.25, 0.5) }));
    const A = c.r(T[0]);
    const B = c.r(T[1]);
    const closed = norm(A.map((x, i) => x - B[i])) < 1e-6 * big;

    const W = work(F, c, T);
    const L = arcLength(c, T);
    const S = scalar(f, c, T);
    const Wseg = closed ? 0 : work(F, segment(A, B), [0, 1]);

    // conservative? curl symbolically (exactly 0 settles it), else sampled over the curve's box
    const curlSym = curlNodes(FSym, vars);
    const curlFns = curlNodes(FNum, vars).map((n) => compileNode(n, vars));
    const exactZero = curlSym.every(isZeroNode);
    const cf = curlFree(curlFns, F, box, d3 ? 6 : 8);
    const free = exactZero || cf.free;

    let phi = null;
    let phiNum = null;
    if (grad) [phi, phiNum] = [phiTyped, bindAll(phiTyped)];
    else if (free) {
      try {
        const cand = potential(FSym, vars);
        const candNum = cand && bindAll(cand);
        if (candNum && isPotential(candNum, F, vars, box)) [phi, phiNum] = [cand, candNum];
      } catch {
        phi = null;
      }
    }
    let ftc = null;
    let phiFn = null;
    if (phiNum) {
      phiFn = compileNode(phiNum, vars);
      ftc = phiFn(...B) - phiFn(...A);
    }
    return { dim, d3, vars, rSym, FSym, fSym, grad, T, c, F, f, pts, maxF, maxV, box, A, B, closed, W, L, S, Wseg, curlSym, cf, exactZero, free, phi, phiFn, ftc };
  }

  // ---------------------------------------------------------------- figure

  function draw(st) {
    const { T, c, F } = st;
    const aTex = form.texOf('T')[0];
    // the integrand along the curve, for the panel
    const g = (t) => dot(F(...c.r(t)), c.dr(t));
    let lo = 0;
    let hi = 0;
    for (let i = 0; i <= 200; i++) {
      const v = g(T[0] + ((T[1] - T[0]) * i) / 200);
      if (Number.isFinite(v)) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)];
    }
    if (hi - lo < 1e-9) [lo, hi] = [-1, 1];
    const padY = (hi - lo) * 0.12;
    const yr = [lo - (lo < 0 ? padY : 0), hi + (hi > 0 ? padY : 0)];
    const showField = form.get('field');
    const showSeg = form.get('segment') && !st.closed;

    fig.build((s) => {
      // right column: readouts, then the integrand panel
      const rd = [60, 108, 156].map((y) => s.tex('', { x: 615, y, size: 30, anchor: [0, 0.5], color: C.ink }));
      s.tex("\\vec F(\\vec r(t))\\cdot\\vec r\\,'(t)", { x: 630, y: 226, size: 28, anchor: [0, 0.5], color: C.muted });
      const ax = s.axes({ x: 785, y: 360, width: 300, height: 200, range: [T[0], T[1], yr[0], yr[1]], names: ['t', null], labels: false });
      const graph = ax.graph(g, { domain: T, color: C.ink, width: 3, n: 200 });
      const area = graph.area(T[0], T[0], { signed: true, posColor: C.green, negColor: C.purple });
      const mark = ax.marker(T[0], { graph, color: C.orange });
      const [xa, yb] = ax.toStage([T[0], yr[0]]);
      const [xb] = ax.toStage([T[1], yr[0]]);
      s.tex(aTex, { x: xa, y: yb + 22, size: 28, color: C.muted });
      s.tex(form.texOf('T')[1], { x: xb, y: yb + 22, size: 28, color: C.muted });
      const [, yTop] = ax.toStage([T[0], yr[1]]);
      s.tex(decTex(yr[1], 3), { x: xa - 8, y: yTop, size: 28, anchor: [1, 0.5], color: C.muted });
      if (yr[0] < 0) s.tex(decTex(yr[0], 3), { x: xa - 8, y: yb, size: 28, anchor: [1, 0.5], color: C.muted });

      const marker = st.d3 ? space3d(s, st, showField, showSeg) : plane2d(s, st, showField, showSeg);
      const setT = (t) => {
        const p = c.r(t);
        const Fv = F(...p);
        const v = c.dr(t);
        marker.setT(t, p, Fv, v);
        area.setSpan(T[0], t);
        mark.xv = t;
        mark.redraw();
        rd[0].setTex(`t = ${decTex(t, 3)}`);
        rd[1].setTex(`\\vec F\\cdot\\vec r\\,'(t) = ${decTex(dot(Fv, v), 3)}`);
        rd[2].setTex(`\\int_{${aTex}}^{t} \\vec F\\cdot d\\vec r = ${decTex(work(F, c, [T[0], t], 12), 4)}`);
      };
      setT(tNow());
      st.view = { setT };
      return { spaces: marker.space ? [marker.space] : [] };
    });
  }

  /** The plane: field arrows, level curves of φ, the curve with the walker (F, the tangent and F's part along it). */
  function plane2d(s, st, showField, showSeg) {
    const [[x0, x1], [y0, y1]] = st.box;
    const span = Math.max(x1 - x0, y1 - y0);
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const range = [cx - span / 2, cx + span / 2, cy - span / 2, cy + span / 2];
    const p = s.plane({ x: 296, y: 300, width: 540, height: 540, range, step: niceStep(span, 6), names: ['x', 'y'] });
    if (st.phiFn && form.get('levels')) p.contours(st.phiFn, 9, { ramp: false, color: C.faint, width: 2.5, n: 56 });
    if (showField) {
      // when a few arrows near a singularity would dwarf the rest, show directions only
      const step = niceStep(span, 9);
      const mags = [];
      for (let x = Math.ceil(range[0] / step) * step; x <= range[1]; x += step) for (let y = Math.ceil(range[2] / step) * step; y <= range[3]; y += step) {
        const m = norm(st.F(x, y));
        if (Number.isFinite(m)) mags.push(m);
      }
      mags.sort((u, w) => u - w);
      const median = mags[mags.length >> 1] ?? 0;
      const normalize = mags.length > 0 && mags[mags.length - 1] > 6 * median;
      p.vectorField(st.F, { step, colorBy: null, color: C.muted, width: 2.5, head: 10, normalize, maxLen: 0.8 * step });
    }
    if (showSeg) p.parametric(segment(st.A, st.B).r, { t: [0, 1], color: C.muted, width: 3, dash: true, arrows: 1 });
    p.point(st.A, { color: C.ink, r: 7 });
    if (!st.closed) p.point(st.B, { color: C.ink, r: 7 });
    const w = p.walker(st.F, st.c.r, {
      t: st.T,
      at: st.T[0],
      Fscale: st.maxF > 0 ? (0.2 * span) / st.maxF : 1,
      tlen: 0.13 * span,
      curveColor: C.orange,
      arrows: 3,
      readout: false,
      plot: false,
      N: 200,
    });
    return {
      setT(t) {
        w.t = t;
        w.redraw();
      },
    };
  }

  /** Space: field directions, the curve with arrows, the marker with r′(t) and F. */
  function space3d(s, st, showField, showSeg) {
    const sp = fitSpace(s, st.pts, { x: 300, y: 316, size: 380, origin: true });
    const size = Math.max(...sp.hi.map((h, k) => h - sp.lo[k]));
    if (showField) sp.field(st.F, { grid: 4, normalize: true, color: C.muted, width: 2.5 });
    const cv = sp.curve(st.c.r, { t: st.T, color: C.orange, width: 5, arrows: 3, samples: 240 });
    if (showSeg) sp.path([st.A, st.B], { color: C.muted, width: 3, dash: true, arrows: 1 });
    sp.point(st.A, { color: C.ink, r: 7 });
    if (!st.closed) sp.point(st.B, { color: C.ink, r: 7 });
    const vscale = st.maxV > 0 ? (0.16 * size) / st.maxV : 1;
    const fscale = st.maxF > 0 ? (0.2 * size) / st.maxF : 1;
    const mk = cv.marker(st.T[0], { velocity: { scale: vscale, label: "\\vec r\\,'" }, r: 9 });
    const Fvec = sp.vector([0, 0, 0], { tail: st.A, color: C.blue, width: 4.5, label: '\\vec F', labelSize: 32 });
    return {
      space: sp,
      setT(t, p, Fv) {
        mk.setT(t);
        Fvec.setTail(p).setCoords(Fv.every(Number.isFinite) ? Fv.map((x) => x * fscale) : [0, 0, 0]);
      },
    };
  }

  // ---------------------------------------------------------------- results

  function report(st) {
    const rows = [];
    const [aTex, bTex] = form.texOf('T');
    const int = st.closed ? '\\oint_C' : '\\int_C';
    rows.push({ label: `${int} \\vec F\\cdot d\\vec r`, value: numTex(st.W), big: true, note: `the work done by $\\vec F$ along $C$, the way $t$ increases${st.closed ? ' (a closed curve)' : ''}` });
    const drTex = short(vecNodesTex(st.rSym.map((n) => deriv(n, 't'))));
    if (drTex) rows.push({ label: "\\vec r\\,'(t)", value: drTex });
    if (st.grad) {
      const Ft = short(vecNodesTex(st.FSym));
      if (Ft) rows.push({ label: '\\vec F = \\nabla\\varphi', value: Ft });
    }
    const integrand = short(tex(workIntegrand(st.FSym, st.rSym, st.vars)), 420);
    if (integrand) rows.push({ label: "\\vec F(\\vec r(t))\\cdot\\vec r\\,'(t)", value: integrand, note: `integrated over $${aTex} \\le t \\le ${bTex}$` });

    rows.push({ head: 'Arc length and $\\int_C f\\,ds$' });
    const speed = short(tex(speedNode(st.rSym)), 360);
    if (speed) rows.push({ label: "|\\vec r\\,'(t)|", value: speed });
    rows.push({ label: 'L = \\int_C ds', value: numTex(st.L) });
    const fds = short(tex(scalarIntegrand(st.fSym, st.rSym, st.vars)), 420);
    rows.push({ label: `${int} f\\,ds`, value: numTex(st.S), note: fds ? `$\\displaystyle\\int_{${aTex}}^{${bTex}} ${fds}\\,dt$` : `with $f = ${tex(st.fSym)}$` });

    rows.push({ head: 'Is $\\vec F$ conservative?' });
    if (st.d3) rows.push({ label: '\\nabla\\times\\vec F', value: vecNodesTex(st.curlSym) });
    else rows.push({ label: 'Q_x - P_y', value: tex(st.curlSym[0]) });
    const where = st.cf.undefined ? ` wherever $\\vec F$ is defined (it isn\u2019t at ${st.cf.undefined} of the ${st.cf.count} sample points)` : '';
    if (st.exactZero) rows.push({ text: `The curl is identically 0${st.d3 ? '' : ' ($Q_x = P_y$)'}.`, tone: 'ok' });
    else if (st.free) rows.push({ text: `The curl is 0 at every point sampled around the curve${where}.`, tone: 'ok' });
    else rows.push({ text: `The curl is not 0 (up to $${decTex(st.cf.max, 3)}$ near the curve), so $\\vec F$ is not conservative: the work depends on the path.` });

    if (st.phi) {
      const phiTex = short(tex(st.phi), 420);
      if (phiTex) rows.push({ label: '\\varphi', value: phiTex, note: st.grad ? 'the potential you typed' : 'found by integrating $P$ in $x$, then adding what $\\partial\\varphi/\\partial y$' + (st.d3 ? ' and $\\partial\\varphi/\\partial z$ still miss' : ' still misses') + '; $\\nabla\\varphi = \\vec F$ checked on a grid' });
      rows.push({ label: '\\varphi(\\vec r(b)) - \\varphi(\\vec r(a))', value: numTex(st.ftc) });
      const ok = agree(st.ftc, st.W);
      rows.push({
        text: ok
          ? `Fundamental theorem for line integrals: the work is $\\varphi(\\text{end}) - \\varphi(\\text{start})$, whatever the path${st.closed ? ', so 0 around a closed curve' : ''}.`
          : 'These differ: the curve passes through a point where $\\vec F$ or $\\varphi$ is undefined.',
        tone: ok ? 'ok' : 'warn',
      });
    } else if (st.free) rows.push({ text: 'No formula for a potential was found here (the integration table is small), so path independence is checked numerically below.' });

    const same = agree(st.Wseg, st.W);
    rows.push({ label: '\\int_{\\text{segment}} \\vec F\\cdot d\\vec r', value: numTex(st.Wseg), note: st.closed ? 'the curve is closed, so the straight path from start to end stays put: 0' : 'along the straight segment from $\\vec r(a)$ to $\\vec r(b)$' });
    let verdict;
    if (st.free && same) verdict = { text: 'The same as along $C$, as path independence says.', tone: 'ok' };
    else if (st.free) verdict = { text: 'Different, although the curl is 0 where $\\vec F$ is defined: $C$ goes around a point where $\\vec F$ is undefined (a hole in the domain), and there $\\vec F$ is not conservative.', tone: 'warn' };
    else if (same) verdict = { text: 'Equal for these two paths, but only by coincidence of the paths: with a nonzero curl other paths give other values.' };
    else verdict = { text: 'Different from the work along $C$: the work depends on the path taken.' };
    rows.push(verdict);
    results(page.results, rows);
  }

  return () => fig.destroy();
}
