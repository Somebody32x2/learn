/**
 * Plane vector fields and Green's theorem: any F = ⟨P, Q⟩ and any closed curve C, typed or from presets. Draws the
 * field (arrows coloured by size, drifting particles or streamlines), shades div F or curl F behind it, and puts a
 * probe (a paddle wheel for the curl, a breathing ring of dots for the divergence) wherever the learner clicks. Along C
 * it computes the circulation and the outward flux and checks both forms of Green's theorem against the area
 * integrals over the region C bounds.
 */
import { C, FILL } from '../../../lectern/src/core/stage.js';
import { Form, Figure, FieldError, results, explain, numTex, decTex, vecTex } from '../ui.js';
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

  form.section('Field $\\vec F$');
  form.presets('Presets', FIELDS);
  form.vector('F', { label: '$\\vec F(x, y) = \\langle P, Q \\rangle$', vars: ['x', 'y'], names: ['$P$', '$Q$'], value: FIELDS[0].values.F, reserved: ['t'] });

  form.section('Closed curve $C$');
  form.presets('Presets', CURVES);
  form.vector('r', { label: '$\\vec r(t) = \\langle x(t), y(t) \\rangle$', vars: ['t'], names: ['$x$', '$y$'], value: CURVES[0].values.r, reserved: ['x', 'y'] });
  form.range('T', { label: '$t$ from … to …', value: ['0', '2pi'] });
  form.toggle('reverse', { label: 'Reverse the direction of $C$' });

  form.section('Probe');
  form.hint('Click or drag on the figure to move it.');
  form.slider('px', { label: '$x_0$', min: -4, max: 4, step: 0.05, value: 0.8 });
  form.slider('py', { label: '$y_0$', min: -3, max: 3, step: 0.05, value: 0.6 });

  form.section('Show');
  form.choice('shade', { label: 'Background', options: [['none', 'None'], ['div', '$\\nabla\\cdot\\vec F$'], ['curl', '$\\operatorname{curl}\\vec F$']], value: 'curl' });
  form.choice('motion', { label: 'Motion', options: [['flow', 'Particles'], ['stream', 'Streamlines'], ['none', 'None']], value: 'flow' });
  form.toggle('arrows', { label: 'Field arrows', value: true });
  form.toggle('normals', { label: 'Outward normals on $C$' });
  form.toggle('animate', { label: 'Animate', value: !REDUCED });
  form.slider('zoom', { label: 'View: $|y| \\le$', min: 1, max: 10, step: 0.1, value: 2.6 });

  explain(page.notes, [
    ['Reading the picture', 'Arrows show $\\vec F$, coloured from blue (weak) to red (strong); the dots drift along it. The background is shaded by $\\nabla\\cdot\\vec F$ or $\\operatorname{curl}\\vec F$: blue where it is positive, red where negative, clear near zero. At the probe the paddle wheel turns at $\\tfrac12\\operatorname{curl}\\vec F$ (counter-clockwise when positive) and the ring of dots, carried by the flow, swells where $\\nabla\\cdot\\vec F > 0$ and shrinks where it is negative.'],
    ["Green's theorem", 'For $C$ counter-clockwise around a region $R$ where $\\vec F$ is smooth: $\\oint_C \\vec F\\cdot d\\vec r = \\iint_R (Q_x - P_y)\\,dA$ and $\\oint_C \\vec F\\cdot\\hat n\\,ds = \\iint_R (P_x + Q_y)\\,dA$. Each tiny square of $R$ has circulation $\\operatorname{curl}\\vec F\\,dA$; neighbours cancel along shared edges, and only the boundary is left.'],
    ['Things to try', 'Pick Vortex: its curl is $0$ everywhere except the origin, where it is undefined. A circle around the origin still has circulation $2\\pi$, so the two sides differ; slide $h$ until the circle leaves the origin and they agree again. On the figure eight the two lobes run opposite ways, so one counts with $+1$ and the other with $-1$.'],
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
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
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
    const rows = [];
    const shade = form.get('shade');
    const shadeNote = (which) => (shade === which ? 'the background: blue where positive, red where negative' : undefined);
    rows.push({ head: 'The field' });
    rows.push({ label: '\\nabla\\cdot\\vec F = P_x + Q_y', value: tex(st.sym.div), note: shadeNote('div') });
    rows.push({ label: '\\operatorname{curl}\\vec F = Q_x - P_y', value: tex(st.sym.curl), note: shadeNote('curl') });

    const [x0, y0] = [form.get('px'), form.get('py')];
    const d = st.divF(x0, y0);
    const c = st.curlF(x0, y0);
    const tiny = (v) => Math.abs(v) < 1e-9;
    rows.push({ head: `At the probe $(${decTex(x0, 3)}, ${decTex(y0, 3)})$` });
    rows.push({ label: '\\vec F(x_0, y_0)', value: vecTex(st.F(x0, y0)) });
    rows.push({ label: '\\nabla\\cdot\\vec F', value: decTex(d, 4), note: !Number.isFinite(d) ? 'undefined here' : tiny(d) ? 'no net spreading: the ring keeps its area' : d > 0 ? 'spreading out: the ring of dots swells' : 'converging: the ring of dots shrinks' });
    rows.push({ label: '\\operatorname{curl}\\vec F', value: decTex(c, 4), note: !Number.isFinite(c) ? 'undefined here' : tiny(c) ? 'no rotation: the paddle wheel stays still' : c > 0 ? 'the paddle wheel turns counter-clockwise' : 'the paddle wheel turns clockwise' });

    const { curve, line, region } = st;
    const ccw = curve.area >= 0;
    const simple = region?.simple;
    const sgn = simple ? (ccw ? 1 : -1) : 1;
    const tol = region?.method === 'star' ? 1e-6 : 2e-3;
    const agree = (u, v) => Math.abs(u - v) <= tol * Math.max(line.scale, Math.abs(u), Math.abs(v), 1e-9);
    const why = () => {
      const bad = blowup(curve, st.F);
      if (bad) return `These differ: $\\vec F$ ${bad.kind === 'undefined' ? 'is undefined' : 'blows up'} near $(${decTex(bad.at[0], 2)}, ${decTex(bad.at[1], 2)})$ inside $C$, and Green's theorem needs $\\vec F$ smooth on all of $R$. Move $C$ off that point and they agree.`;
      return 'These differ: $\\vec F$ is probably not smooth everywhere inside $C$ (or $C$ is too tangled for the numerical fill).';
    };

    rows.push({ head: "Green's theorem: circulation" });
    const orient = !curve.closed ? 'along the open path, in the direction of its arrows' : simple ? (ccw ? 'counter-clockwise (positive orientation)' : 'clockwise: the region counts with a minus sign') : 'in the direction of the arrows';
    rows.push({ label: '\\oint_C \\vec F\\cdot d\\vec r', value: numTex(line.circulation), big: true, note: orient });
    if (!st.reverse) {
      const [P, Q] = st.FSym.map((n) => subst(n, { x: st.rSym[0], y: st.rSym[1] }));
      const integrand = short(tex(simplify({ type: 'bin', op: '+', left: { type: 'bin', op: '*', left: P, right: deriv(st.rSym[0], 't') }, right: { type: 'bin', op: '*', left: Q, right: deriv(st.rSym[1], 't') } })));
      if (integrand) {
        const [t0, t1] = form.texOf('T');
        rows.push({ label: '\\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)', value: integrand, note: `integrated over $${t0} \\le t \\le ${t1}$` });
      }
    }
    if (!curve.closed) {
      rows.push({ text: `$C$ is not closed: it ends $${decTex(curve.gap, 3)}$ away from where it starts, so it bounds no region. Make $\\vec r$ come back to its start (a full turn is $0 \\le t \\le 2\\pi$).`, tone: 'warn' });
    } else {
      const curlLabel = simple ? '\\iint_R \\operatorname{curl}\\vec F\\,dA' : '\\iint w\\,\\operatorname{curl}\\vec F\\,dA';
      rows.push({ label: curlLabel, value: numTex(sgn * region.values[0]), note: simple ? undefined : '$C$ crosses itself: each part of the region counts with its winding number $w = \\pm 1$' });
      const okC = agree(line.circulation, region.values[0]);
      rows.push({ text: okC ? (simple && !ccw ? 'They agree up to sign: $C$ runs clockwise, so $\\oint_C = -\\iint_R$.' : 'They agree, as Green\u2019s theorem says.') : why(), tone: okC ? 'ok' : 'warn' });
    }

    rows.push({ head: 'Flux form' });
    const fluxOut = sgn * line.flux;
    rows.push({ label: '\\oint_C \\vec F\\cdot\\hat n\\,ds', value: numTex(fluxOut), big: true, note: simple ? 'outward normal: positive when more flows out than in' : 'normal to the right of the direction of travel' });
    if (curve.closed) {
      rows.push({ label: simple ? '\\iint_R \\nabla\\cdot\\vec F\\,dA' : '\\iint w\\,\\nabla\\cdot\\vec F\\,dA', value: numTex(sgn * region.values[1]) });
      const okF = agree(line.flux, region.values[1]);
      rows.push({ text: okF ? 'They agree: the net outflow through $C$ is the total divergence inside.' : why(), tone: okF ? 'ok' : 'warn' });
    }

    rows.push({ head: 'The curve' });
    if (curve.closed) rows.push({ label: simple ? '\\text{Area}(R)' : '\\iint w\\,dA', value: numTex(simple ? Math.abs(curve.area) : curve.area), note: simple ? undefined : 'the two lobes cancel when they run opposite ways' });
    rows.push({ label: '\\text{Length}(C)', value: numTex(curve.length) });
    results(page.results, rows);
  }

  return () => {
    for (const f of cleanups) f();
    fig.destroy();
  };
}
