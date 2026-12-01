/**
 * Plane vector fields and Green's theorem: any F = ⟨P, Q⟩ and any closed curve C, typed or from presets. Draws the
 * field (arrows coloured by size, drifting particles or streamlines), shades div F or curl F behind it, and puts a
 * probe (a paddle wheel for the curl, a breathing ring of dots for the divergence) wherever the learner clicks. Along C
 * it computes the circulation and the outward flux and checks both forms of Green's theorem against the area
 * integrals over the region C bounds, worked out step by step from P and Q.
 *
 * Published: circulation (∮_C F · dr, along C as drawn), fluxOut (∮_C F · n ds, outward), curlIntegral and
 * divIntegral (∬_R curl F dA and ∬_R div F dA, signed like the line integrals; null when C is not closed),
 * closed (C closes up), greenHolds (both forms agree), probe ([x0, y0]), curlAtProbe, divAtProbe (null where
 * undefined), area (of R; null when not closed), length (of C), error (when the inputs don't compute).
 */
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex, vecTex, worked, legend } from '../ui.js';
import { tex, simplify, deriv, subst, fn as compile } from '../math/sym.js';
import { fieldSym, loop, lineIntegrals, regionIntegrals, blowup } from '../math/green.js';
import { niceStep } from '../figs.js';

const FIELDS = [
  { label: 'Rotation', values: { F: ['-y', 'x'] } },
  { label: 'Source', values: { F: ['x', 'y'] } },
  { label: 'Sink', values: { F: ['-x', '-y'] } },
  { label: 'Saddle', values: { F: ['x', '-y'] } },
  { label: 'Shear', values: { F: ['y', '0'] } },
  { label: 'Whirlpool', values: { F: ['-y - c x', 'x - c y'] }, params: { c: 0.3 } },
  { label: 'Vortex', values: { F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'] } },
  { label: 'Point source', values: { F: ['x/(x^2+y^2)', 'y/(x^2+y^2)'] } },
  { label: 'Dipole', values: { F: ['(x+1)/((x+1)^2+y^2) - (x-1)/((x-1)^2+y^2)', 'y/((x+1)^2+y^2) - y/((x-1)^2+y^2)'] } },
  { label: 'Pendulum', values: { F: ['y', '-sin x'], zoom: 3.4 } },
  { label: 'Van der Pol', values: { F: ['y', 'mu (1 - x^2) y - x'], zoom: 3.4 }, params: { mu: 1 } },
  { label: 'Gradient $\\nabla(\\sin x\\cos y)$', values: { F: ['cos x cos y', '-sin x sin y'] } },
];

const square = (f) => `${f}/(abs(cos t) + abs(sin t) + abs(abs(cos t) - abs(sin t)))`;
const CURVES = [
  { label: 'Circle', values: { r: ['h + R cos t', 'k + R sin t'], T: ['0', '2pi'] }, params: { R: 1.5, h: 0, k: 0 } },
  { label: 'Ellipse', values: { r: ['h + a cos t', 'k + b sin t'], T: ['0', '2pi'] }, params: { a: 2, b: 1, h: 0, k: 0 } },
  { label: 'Square', values: { r: [`h + ${square('2R cos t')}`, `k + ${square('2R sin t')}`], T: ['0', '2pi'] }, params: { R: 1.2, h: 0, k: 0 } },
  { label: 'Cardioid', values: { r: ['h + a (1 + cos t) cos t', 'k + a (1 + cos t) sin t'], T: ['0', '2pi'] }, params: { a: 1, h: -0.6, k: 0 } },
  { label: 'Flower', values: { r: ['h + (R + 0.3 cos(5t)) cos t', 'k + (R + 0.3 cos(5t)) sin t'], T: ['0', '2pi'] }, params: { R: 1.5, h: 0, k: 0 } },
  { label: 'Figure eight', values: { r: ['h + a sin t', 'k + a sin t cos t'], T: ['0', '2pi'] }, params: { a: 2, h: 0, k: 0 } },
];

const ASPECT = 920 / 560;
const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const short = (t, max = 420) => (t.length <= max ? t : null);
const pct = (xs, q) => {
  const s = xs.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0;
};

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: {
      R: { value: 1.5, min: 0.1, max: 5 },
      h: { value: 0, min: -4, max: 4 },
      k: { value: 0, min: -4, max: 4 },
      a: { value: 2, min: 0.1, max: 5 },
      b: { value: 1, min: 0.1, max: 5 },
      c: { value: 0.3, min: -1, max: 1, step: 0.01 },
      mu: { value: 1, min: 0, max: 4 },
    },
  });
  const fig = new Figure(page.figure, { label: 'The vector field, the curve C and the probe' });
  fig.box.style.cursor = 'crosshair';
  const how = el('div');
  page.results.after(how);
  let shownFor = null;

  form.section('Field $\\vec F$');
  form.presets('Presets', FIELDS);
  form.vector('F', { label: '$\\vec F(x, y) = \\langle P, Q \\rangle$', vars: ['x', 'y'], names: ['$P$', '$Q$'], value: FIELDS[0].values.F, reserved: ['t'] });
  form.hint('Type $P$ and $Q$ in $x$ and $y$, for example -y and x (a rotation).');

  form.section('Closed curve $C$');
  form.presets('Presets', CURVES);
  form.vector('r', { label: '$\\vec r(t) = \\langle x(t), y(t) \\rangle$', vars: ['t'], names: ['$x$', '$y$'], value: CURVES[0].values.r, reserved: ['x', 'y'] });
  form.range('T', { label: '$t$ from … to …', value: ['0', '2pi'] });
  form.hint('A full turn is $t$ from 0 to 2pi. Counter-clockwise is the positive direction for Green\u2019s theorem.');
  form.toggle('reverse', { label: 'Reverse the direction of $C$' });

  form.section('Probe');
  form.hint('Click or drag on the figure to move it.');
  form.slider('px', { label: 'Probe $x_0$', min: -4, max: 4, step: 0.05, value: 0.8 });
  form.slider('py', { label: 'Probe $y_0$', min: -3, max: 3, step: 0.05, value: 0.6 });

  form.section('Show');
  form.choice('shade', { label: 'Background', options: [['none', 'None'], ['div', '$\\nabla\\cdot\\vec F$'], ['curl', '$\\operatorname{curl}\\vec F$']], value: 'curl' });
  form.choice('motion', { label: 'Motion', options: [['flow', 'Particles'], ['stream', 'Streamlines'], ['none', 'None']], value: 'flow' });
  form.toggle('arrows', { label: 'Field arrows', value: true });
  form.toggle('normals', { label: 'Outward normals on $C$' });
  form.toggle('animate', { label: 'Animate', value: !REDUCED });
  form.slider('zoom', { label: 'View: $|y| \\le$', min: 1, max: 10, step: 0.1, value: 2.6 });

  explain(page.notes, [
    ['What you see', 'The field $\\vec F$ (arrows and drifting dots), the closed curve $C$ with its direction, and a probe you can click anywhere: a paddle wheel that spins with the curl and a ring of dots that swells with the divergence.'],
    ['Try', 'Pick **Vortex**: the circle has circulation $2\\pi$, yet the curl is $0$ everywhere except the origin, where $\\vec F$ is undefined, so the two sides of Green\u2019s theorem differ. Drag $h$ until $C$ leaves the origin and they agree.'],
    ['Also try', 'Tick Reverse the direction of $C$: the circulation changes sign. Pick **Source** with Background $\\nabla\\cdot\\vec F$: all of $R$ is blue and the flux out is positive.'],
  ]);


  const cleanups = [];
  let state = null;
  let objs = null;
  let lastKey = null;
  attachPointer();
  form.fire();

  function signature() {
    const parts = [];
    for (const [name, f] of form.fields) {
      if (name === 'px' || name === 'py') continue;
      parts.push(f.parts ? f.parts.map((p) => p.input.value) : f.kind === 'expr' || f.kind === 'number' ? f.input.value : f.value);
    }
    return JSON.stringify([parts, form.paramValues()]);
  }

  function update() {
    const key = signature();
    if (key === lastKey && state && objs) {
      moveProbe();
      report(state);
      return;
    }
    try {
      state = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      lastKey = null;
      shownFor = null;
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    lastKey = key;
    draw(state);
    report(state);
  }

  function compute() {
    const FSym = form.get('F');
    const rSym = form.get('r');
    const T = form.get('T');
    if (!(T[1] > T[0])) throw new FieldError('The $t$ range needs from < to.');
    const FNum = FSym.map((n) => simplify(form.bind(n)));
    const rNum = rSym.map((n) => simplify(form.bind(n)));
    const [Pf, Qf] = FNum.map((n) => compile(n, ['x', 'y']));
    const F = (x, y) => [Pf(x, y), Qf(x, y)];
    const sym = fieldSym(FSym);
    const num = fieldSym(FNum);
    const divF = compile(num.div, ['x', 'y']);
    const curlF = compile(num.curl, ['x', 'y']);
    const [xf, yf] = rNum.map((n) => compile(n, ['t']));
    const [dxf, dyf] = rNum.map((n) => compile(deriv(n, 't'), ['t']));
    const reverse = form.get('reverse');
    const [a, b] = T;
    const r = reverse ? (t) => [xf(a + b - t), yf(a + b - t)] : (t) => [xf(t), yf(t)];
    const dr = reverse ? (t) => [-dxf(a + b - t), -dyf(a + b - t)] : (t) => [dxf(t), dyf(t)];
    const curve = loop(r, dr, T);
    if (!curve.finite) throw new FieldError('$\\vec r(t)$ is undefined on this $t$ range.');
    const line = lineIntegrals(curve, F);
    const region = curve.closed ? regionIntegrals(curve, [curlF, divF]) : null;
    return { FSym, rSym, F, sym, divF, curlF, r, dr, T, reverse, curve, line, region };
  }

  function view() {
    const Y = form.get('zoom');
    return [Y * ASPECT, Y];
  }

  function draw(st) {
    const [X, Y] = view();
    const range = [-X, X, -Y, Y];
    const pxF = form.field('px').input;
    const pyF = form.field('py').input;
    pxF.min = -X.toFixed(2);
    pxF.max = X.toFixed(2);
    pyF.min = -Y;
    pyF.max = Y;
    form.set({ px: form.get('px'), py: form.get('py') });

    // typical sizes on a coarse grid: arrows and particles are capped there, so one singular point can't flatten the rest
    const mags = [];
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 15; j++) mags.push(Math.hypot(...st.F(-X + (2 * X * i) / 24, -Y + (2 * Y * j) / 15)));
    const cap = pct(mags, 0.97) || 1;
    const capped = (x, y) => {
      const v = st.F(x, y);
      const m = Math.hypot(v[0], v[1]);
      return m > cap ? [(v[0] / m) * cap, (v[1] / m) * cap] : v;
    };
    const speed = (0.35 * Y) / cap;
    const moving = (x, y) => {
      const v = capped(x, y);
      return [v[0] * speed, v[1] * speed];
    };
    const shade = form.get('shade');
    const motion = form.get('motion');
    const step = niceStep(2 * Y, 5);
    const at = [form.get('px'), form.get('py')];

    objs = fig.build((s) => {
      const p = s.plane({ x: 480, y: 300, width: 920, height: 560, range, step, names: ['x', 'y'] });
      if (shade !== 'none') heat(p, shade === 'div' ? st.divF : st.curlF, X, Y);
      if (shade === 'none' && st.curve.closed) p.polygon(st.curve.pts.filter((q) => Number.isFinite(q[0]) && Number.isFinite(q[1])), { color: C.orange, fill: FILL.orange, width: 0 });
      if (form.get('arrows')) p.vectorField(capped, { step: step / 2, width: 2.5, head: 10, scale: (0.85 * step) / 2 / cap });
      let flow = null;
      if (motion === 'flow') flow = p.flow(moving, { particles: 70, life: 3, trail: 0.5, r: 4.5, color: C.ink });
      if (motion === 'stream') p.streamlines(st.F, { n: 18, length: 2.4 * Y, h: Y / 60, color: C.teal });
      const c = p.parametric(st.r, { t: st.T, dr: st.dr, color: C.orange, width: 4.5, arrows: 4, n: 400, label: 'C', labelAt: 0.1 });
      if (form.get('normals') && st.curve.closed) c.normals({ count: 10, length: 0.24 * Y, color: C.purple, flip: st.curve.area < 0 });
      const dm = p.divMarker(at, moving, { radius: 0.3 * Y, period: 1.6, color: C.teal });
      const paddle = p.paddle(at, moving, { size: 0.17 * Y, color: C.purple });
      return { spaces: [], p, dm, paddle, flow };
    });
    if (!objs.p) {
      objs = null;
      return;
    }
    const { flow, dm, paddle } = objs;
    if (!form.get('animate')) {
      flow?.setTime(1.2);
      dm.tau = 0.9;
      dm.redraw();
      return;
    }
    // one endless tween drives all three, so the wheel picks up the curl wherever the probe moves to
    const D = 1e7;
    let last = 0;
    fig.stage.clock.tween({
      duration: D,
      ease: (t) => t,
      update: (t) => {
        const now = (t * D) / 1000;
        const dt = now - last;
        last = now;
        flow?.setTime(now);
        dm.tau = now;
        dm.redraw();
        const w = paddle.curl();
        if (Number.isFinite(w)) paddle.angle += (w / 2) * dt;
        paddle.redraw();
      },
    });
  }

  /** div F or curl F as soft bands: blue where positive, red where negative, clear near zero. */
  function heat(p, g, X, Y) {
    const vals = [];
    for (let i = 0; i <= 30; i++) for (let j = 0; j <= 19; j++) vals.push(Math.abs(g(-X + (2 * X * i) / 30, -Y + (2 * Y * j) / 19)));
    const M = pct(vals, 0.92);
    if (!(M > 1e-9)) return;
    const levels = [-0.875, -0.625, -0.375, -0.125, 0.125, 0.375, 0.625, 0.875].map((q) => q * M);
    const hm = p.heatmap(g, { levels, n: 64, fillOpacity: 1 });
    hm.bands.forEach((band, k) => {
      const mid = k === 0 ? -M : k === levels.length ? M : (levels[k - 1] + levels[k]) / 2;
      const amount = Math.round(55 * Math.min(1, Math.abs(mid) / M));
      band.el.style.color = Math.abs(mid) < 1e-9 * M ? 'transparent' : `color-mix(in srgb, ${mid > 0 ? C.blue : C.red} ${amount}%, transparent)`;
    });
  }

  function moveProbe() {
    const at = [form.get('px'), form.get('py')];
    for (const o of [objs.paddle, objs.dm]) {
      o.at = at;
      o.redraw();
    }
  }

  function attachPointer() {
    let dragging = false;
    const place = (ev) => {
      if (!objs) return;
      const rect = fig.stage.el.getBoundingClientRect();
      const k = rect.width / 960;
      const sx = (ev.clientX - rect.left) / k;
      const sy = (ev.clientY - rect.top) / k;
      const { p } = objs;
      const v = p.view;
      if (sx < v.x || sx > v.x + v.w || sy < v.y || sy > v.y + v.h) return;
      const o = p.toStage([0, 0]);
      form.set({ px: (sx - o[0]) / p.ux, py: (o[1] - sy) / p.uy });
      form.soon();
    };
    fig.box.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
      dragging = true;
      place(ev);
    });
    fig.box.addEventListener('pointermove', (ev) => dragging && place(ev));
    window.addEventListener('pointerup', stopDrag);
    fig.box.addEventListener('click', place);
    function stopDrag() {
      dragging = false;
    }
    cleanups.push(() => window.removeEventListener('pointerup', stopDrag));
  }

  function report(st) {
    const { curve, line, region } = st;
    const [x0, y0] = [form.get('px'), form.get('py')];
    const d = st.divF(x0, y0);
    const c = st.curlF(x0, y0);
    const tiny = (v) => Math.abs(v) < 1e-9;
    const ccw = curve.area >= 0;
    const simple = region?.simple;
    const sgn = simple ? (ccw ? 1 : -1) : 1;
    const tol = region?.method === 'star' ? 1e-6 : 2e-3;
    const small = (v) => Math.abs(v) <= 1e-9 * Math.max(line.scale, 1e-9);
    const agree = (u, v) => Math.abs(u - v) <= tol * Math.max(line.scale, Math.abs(u), Math.abs(v), 1e-9);
    const why = () => {
      const bad = blowup(curve, st.F);
      if (bad) return `They differ: $\\vec F$ ${bad.kind === 'undefined' ? 'is undefined' : 'blows up'} near $(${decTex(bad.at[0], 2)}, ${decTex(bad.at[1], 2)})$ inside $C$, and Green's theorem needs $\\vec F$ smooth on all of $R$. Move $C$ off that point and they agree.`;
      return 'They differ: $\\vec F$ is probably not smooth everywhere inside $C$ (or $C$ is too tangled for the numerical fill).';
    };
    const fluxOut = sgn * line.flux;
    const curlInt = curve.closed ? sgn * region.values[0] : null;
    const divInt = curve.closed ? sgn * region.values[1] : null;
    const okC = curve.closed && agree(line.circulation, region.values[0]);
    const okF = curve.closed && agree(line.flux, region.values[1]);
    const dir = !curve.closed ? 'the direction of travel' : simple ? (ccw ? 'the direction of travel (counter-clockwise)' : 'the direction of travel (clockwise)') : 'the direction of the arrows';

    const rows = [];
    rows.push({
      label: '\\oint_C \\vec F\\cdot d\\vec r',
      value: numTex(line.circulation),
      big: true,
      note: small(line.circulation) ? `Zero: along $C$ the pushes with and against ${dir} cancel.` : line.circulation > 0 ? `Positive: along $C$, $\\vec F$ mostly pushes with ${dir}.` : `Negative: along $C$, $\\vec F$ mostly pushes against ${dir}.`,
    });
    rows.push({
      label: '\\oint_C \\vec F\\cdot\\hat n\\,ds',
      value: numTex(fluxOut),
      note: !simple ? 'flux to the right of the direction of travel' : small(fluxOut) ? 'Zero: as much of $\\vec F$ flows into $R$ as out of it.' : fluxOut > 0 ? 'Positive: more of $\\vec F$ flows out of $R$ than in.' : 'Negative: more of $\\vec F$ flows into $R$ than out.',
    });
    if (!curve.closed) rows.push({ text: `$C$ is not closed: it ends $${decTex(curve.gap, 3)}$ away from where it starts, so it bounds no region and Green's theorem does not apply. Make $\\vec r$ come back to its start (a full turn is $0 \\le t \\le 2\\pi$).`, tone: 'warn' });
    else if (okC && okF) rows.push({ text: simple && !ccw ? "Green's theorem checks out (with a minus sign: $C$ runs clockwise)." : "Green's theorem checks out: both match the double integrals over $R$.", tone: 'ok' });
    else rows.push({ text: why(), tone: 'warn' });

    rows.push({
      group: `At the probe $(${decTex(x0, 3)}, ${decTex(y0, 3)})$`,
      open: true,
      rows: [
        { label: '\\vec F(x_0, y_0)', value: vecTex(st.F(x0, y0)) },
        { label: '\\operatorname{curl}\\vec F', value: decTex(c, 4), note: !Number.isFinite(c) ? 'undefined here' : tiny(c) ? 'no rotation: the paddle wheel stays still' : c > 0 ? 'the paddle wheel turns counter-clockwise' : 'the paddle wheel turns clockwise' },
        { label: '\\nabla\\cdot\\vec F', value: decTex(d, 4), note: !Number.isFinite(d) ? 'undefined here' : tiny(d) ? 'no net spreading: the ring keeps its area' : d > 0 ? 'spreading out: the ring of dots swells' : 'converging: the ring of dots shrinks' },
      ],
    });
    if (curve.closed) {
      const w = simple ? '' : 'w\\,';
      rows.push({
        group: "Green's theorem: the double integrals",
        rows: [
          { label: `\\iint_R ${w}\\operatorname{curl}\\vec F\\,dA`, value: numTex(curlInt), note: okC ? 'matches the circulation' : 'does not match the circulation' },
          { label: `\\iint_R ${w}\\nabla\\cdot\\vec F\\,dA`, value: numTex(divInt), note: okF ? 'matches the flux out' : 'does not match the flux' },
          !simple && { text: '$C$ crosses itself: each part of the region counts with its winding number $w = \\pm 1$.' },
        ],
      });
    }
    rows.push({
      group: 'The curve',
      rows: [
        curve.closed && { label: simple ? '\\text{Area}(R)' : '\\iint w\\,dA', value: numTex(simple ? Math.abs(curve.area) : curve.area), note: simple ? undefined : 'the two lobes cancel when they run opposite ways' },
        { label: '\\text{Length}(C)', value: numTex(curve.length) },
      ],
    });
    results(page.results, rows);

    if (shownFor !== st) {
      // the steps and the key depend only on the field, the curve and the toggles, not on the probe
      shownFor = st;
      worked(how, steps(st, { sgn, simple, ccw, curlInt, divInt, okC, okF, why }));
      legend(page.figure, keyItems(st));
    }
    page.publish({
      circulation: line.circulation,
      fluxOut,
      curlIntegral: curlInt,
      divIntegral: divInt,
      closed: curve.closed,
      greenHolds: okC && okF,
      probe: [x0, y0],
      curlAtProbe: Number.isFinite(c) ? c : null,
      divAtProbe: Number.isFinite(d) ? d : null,
      area: curve.closed ? Math.abs(curve.area) : null,
      length: curve.length,
    });
  }

  /** The worked steps: P, Q → partial derivatives → the two line integrals → Green's double integrals → agreement. */
  function steps(st, { sgn, simple, ccw, curlInt, divInt, okC, okF, why }) {
    const { FSym, rSym, curve, line } = st;
    const [P, Q] = FSym;
    const out = [];
    const pt = (n) => short(tex(n), 160) ?? '\\dots';
    const paren = (n) => {
      const t = pt(n);
      return (n.type === 'bin' && (n.op === '+' || n.op === '-')) || t.startsWith('-') ? `\\left(${t}\\right)` : t;
    };
    out.push({ title: 'The field', tex: `P = ${pt(P)}, \\qquad Q = ${pt(Q)}` });

    const Px = simplify(deriv(P, 'x'));
    const Py = simplify(deriv(P, 'y'));
    const Qx = simplify(deriv(Q, 'x'));
    const Qy = simplify(deriv(Q, 'y'));
    out.push({
      title: 'Partial derivatives: curl and divergence',
      tex: short(`\\begin{aligned} \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} &= ${paren(Qx)} - ${paren(Py)} = ${pt(st.sym.curl)} \\\\ \\frac{\\partial P}{\\partial x} + \\frac{\\partial Q}{\\partial y} &= ${paren(Px)} + ${paren(Qy)} = ${pt(st.sym.div)} \\end{aligned}`, 900),
      text: 'The first is $\\operatorname{curl}\\vec F$, how much $\\vec F$ turns (the paddle wheel); the second is $\\nabla\\cdot\\vec F$, how much it spreads out (the ring of dots).',
    });

    const [t0, t1] = form.texOf('T');
    const [xr, yr] = rSym;
    const xp = deriv(xr, 't');
    const yp = deriv(yr, 't');
    const Pr = subst(P, { x: xr, y: yr });
    const Qr = subst(Q, { x: xr, y: yr });
    const mul = (a, b) => ({ type: 'bin', op: '*', left: a, right: b });
    const circ = short(tex(simplify({ type: 'bin', op: '+', left: mul(Pr, xp), right: mul(Qr, yp) })), 360);
    const flux = short(tex(simplify({ type: 'bin', op: '-', left: mul(Pr, yp), right: mul(Qr, xp) })), 360);
    const neg = st.reverse ? '-' : '';
    const along = `x = ${pt(xr)},\\ y = ${pt(yr)},\\ ${t0} \\le t \\le ${t1}`;
    out.push({
      title: 'Circulation: the line integral around $C$',
      tex: `\\begin{aligned} \\oint_C P\\,dx + Q\\,dy ${circ ? `&= ${neg}\\int_{${t0}}^{${t1}} \\left[${circ}\\right] dt \\\\ ` : ''}&= ${numTex(line.circulation)} \\end{aligned}`,
      text: `Substitute $${along}$ and $dx = x'(t)\\,dt$, $dy = y'(t)\\,dt$.${st.reverse ? ' $C$ is reversed, hence the minus sign.' : ''}`,
    });
    out.push({
      title: 'Flux out: the normal line integral',
      tex: `\\begin{aligned} \\oint_C P\\,dy - Q\\,dx ${flux ? `&= ${neg}\\int_{${t0}}^{${t1}} \\left[${flux}\\right] dt \\\\ ` : ''}&= ${numTex(line.flux)} \\end{aligned}`,
      text: simple && !ccw ? '$\\hat n\\,ds = \\langle dy, -dx\\rangle$ points outward for a counter-clockwise curve; $C$ runs clockwise, so the flux out is minus this.' : '$\\hat n\\,ds = \\langle dy, -dx\\rangle$, the outward normal when $C$ runs counter-clockwise.',
    });
    if (!curve.closed) {
      out.push({ title: "Green's theorem needs a closed curve", text: '$C$ does not come back to its start, so it bounds no region $R$.' });
      return out;
    }
    const w = simple ? '' : 'w\\,';
    out.push({
      title: "Green's theorem: the double integrals over $R$",
      tex: short(`\\begin{aligned} \\iint_R ${w}${paren(st.sym.curl)}\\,dA &= ${numTex(curlInt)} \\\\ \\iint_R ${w}${paren(st.sym.div)}\\,dA &= ${numTex(divInt)} \\end{aligned}`, 900),
      text: simple ? (sgn < 0 ? '$R$ is the region inside $C$; with $C$ clockwise each side counts with a minus sign.' : '$R$ is the region inside $C$.') : '$C$ crosses itself: each part of the region counts with its winding number $w = \\pm 1$.',
    });
    out.push(
      okC && okF
        ? { title: 'They agree', tex: `\\begin{aligned} \\oint_C \\vec F\\cdot d\\vec r &= \\iint_R ${w}\\operatorname{curl}\\vec F\\,dA \\\\ \\oint_C \\vec F\\cdot\\hat n\\,ds &= \\iint_R ${w}\\nabla\\cdot\\vec F\\,dA \\end{aligned}`, tone: 'ok' }
        : { title: 'They do not agree', text: why() },
    );
    return out;
  }

  /** The figure's key. */
  function keyItems(st) {
    const shade = form.get('shade');
    const motion = form.get('motion');
    return [
      form.get('arrows') && { color: 'blue', mark: 'arrow', text: '$\\vec F$: blue where weak, red where strong' },
      motion === 'flow' && { color: 'ink', mark: 'dot', text: 'dots drifting along $\\vec F$' },
      motion === 'stream' && { color: 'teal', mark: 'line', text: 'streamlines of $\\vec F$' },
      shade === 'curl' && { color: 'blue', text: '$\\operatorname{curl}\\vec F > 0$ (counter-clockwise spin)' },
      shade === 'curl' && { color: 'red', text: '$\\operatorname{curl}\\vec F < 0$ (clockwise)' },
      shade === 'div' && { color: 'blue', text: '$\\nabla\\cdot\\vec F > 0$ (spreading out)' },
      shade === 'div' && { color: 'red', text: '$\\nabla\\cdot\\vec F < 0$ (converging)' },
      shade === 'none' && st.curve.closed && { color: 'orange', text: 'the region $R$ inside $C$' },
      { color: 'orange', mark: 'line', text: '$C$, arrows give its direction' },
      form.get('normals') && st.curve.closed && { color: 'purple', mark: 'arrow', text: 'outward normals $\\hat n$' },
      { color: 'purple', text: 'paddle wheel at the probe: spins with the curl' },
      { color: 'teal', mark: 'dot', text: 'ring of dots at the probe: swells with the divergence' },
    ];
  }

  return () => {
    for (const f of cleanups) f();
    fig.destroy();
  };
}
