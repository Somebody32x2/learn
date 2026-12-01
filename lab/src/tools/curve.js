/**
 * Space-curve analyzer: any r(t), typed or from presets. Draws the curve with a point riding on it, the Frenet frame
 * T, N, B there, the osculating circle (and plane). Leads with the curvature at the point and what it means (the
 * radius of the circle the curve bends like), then torsion, speed and arc length, and works it all out step by step
 * from the learner's r(t): r′, r″ → T, N, B → κ = |r′ × r″| / |r′|³, τ → the arc-length integral.
 *
 * Published: t (the point's parameter), point ([x, y, z]), velocity (r′(t)), acceleration (r″(t)), speed (|r′(t)|),
 * kappa (κ, null where r′ = 0), tau (τ, null where κ = 0 or r′ = 0), radius (1/κ, null when κ = 0 or undefined),
 * T, N, B (unit vectors, null where undefined), aT, aN (tangential and normal acceleration), arcLength (∫ |r′| over
 * the whole range), arcLengthToT (from the start to the point), planar (τ = 0 all along), straight (κ = 0 all along).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, worked, legend, numTex, vecTex, decTex } from '../ui.js';
import { tex, key } from '../math/sym.js';
import { curveOf, frenet, arcLength, oscCircle, sample, planarity } from '../math/curve.js';
import { fitSpace } from '../figs.js';

const CURVES = [
  { label: 'Helix (constant $\\kappa$, $\\tau$)', values: { r: ['R cos t', 'R sin t', 'c t'], T: ['0', '4pi'] }, params: { R: 2, c: 0.5 }, t0: 2 },
  { label: 'Circle ($\\tau = 0$)', values: { r: ['R cos t', 'R sin t', '0'], T: ['0', '2pi'] }, params: { R: 2 }, t0: 1 },
  { label: 'Line ($\\kappa = 0$)', values: { r: ['1 + 2t', '-1 + t', '1 - t'], T: ['-1', '1.5'] }, t0: 0.3 },
  { label: 'Twisted cubic', values: { r: ['t', 't^2', 't^3'], T: ['-1.3', '1.3'] }, t0: 0.4 },
  { label: 'Viviani\u2019s curve', values: { r: ['a (1 + cos t)', 'a sin t', '2a sin(t/2)'], T: ['-2pi', '2pi'] }, params: { a: 1 }, t0: 1.5 },
  { label: 'Torus knot', values: { r: ['(2 + cos(3t)) cos(2t)', '(2 + cos(3t)) sin(2t)', 'sin(3t)'], T: ['0', '2pi'] }, t0: 0.5 },
  { label: 'Conical spiral', values: { r: ['t cos(k t)', 't sin(k t)', 't'], T: ['0', '3'] }, params: { k: 6 }, t0: 1.5 },
];

const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const short = (t, max = 420) => (t.length <= max ? t : null);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const dec = (x) => decTex(x, 4);
const PLAY_SECONDS = 9;

export function render(page) {
  const form = new Form(page.controls, {
    onChange: update,
    paramDefaults: {
      R: { value: 2, min: 0.2, max: 4 },
      c: { value: 0.5, min: -2, max: 2 },
      a: { value: 1, min: 0.2, max: 3 },
      k: { value: 6, min: 0.5, max: 12, step: 0.1 },
    },
  });
  const fig = new Figure(page.figure, { label: 'The curve, its moving frame and osculating circle' });
  const how = el('div', { class: 'lab-how' });
  page.results.after(how);

  let pendingT = CURVES[0].t0;
  form.section('Curve');
  form.presets(
    'Presets',
    CURVES.map((c) => ({ ...c, onPick: () => (pendingT = c.t0) })),
  );
  form.vector('r', { label: '$\\vec r(t) = \\langle x, y, z \\rangle$', vars: ['t'], names: ['$x(t)$', '$y(t)$', '$z(t)$'], value: CURVES[0].values.r, reserved: ['x', 'y', 'z'] });
  form.hint('Each of $x, y, z$ in terms of $t$, like “R cos t”. Other letters ($R$, $c$) become sliders.');
  form.range('T', { label: '$t$ runs from … to …', value: CURVES[0].values.T });
  form.hint('Numbers or expressions: “0”, “4pi”.');

  form.section('Point on the curve');
  const tField = form.slider('t0', { label: 'The point is at $t =$', min: 0, max: 4 * Math.PI, step: 0.01, value: pendingT });
  const playBtn = el('button', { type: 'button', class: 'lab-chip', 'aria-pressed': 'false', text: 'Play' });
  form.host.append(el('div', { class: 'lab-chips' }, playBtn));

  form.section('Show');
  form.toggle('frame', { label: 'Frame $\\mathbf T$, $\\mathbf N$, $\\mathbf B$', value: true });
  form.toggle('circle', { label: 'Osculating circle (radius $1/\\kappa$)', value: true });
  form.toggle('plane', { label: 'Osculating plane (spanned by $\\mathbf T$, $\\mathbf N$)' });
  form.toggle('va', { label: "Velocity $\\vec r\\,'$ and acceleration $\\vec r\\,''$" });
  form.toggle('shadow', { label: 'Shadow on the $xy$-plane' });

  explain(page.notes, [
    ['What you see', 'At the black point the frame rides along: $\\mathbf T$ along the curve, $\\mathbf N$ the way it bends, $\\mathbf B$ square to both. The teal circle is the circle the curve bends like there; its radius is $1/\\kappa$.'],
    ['Try', 'Press **Play** on the helix: $\\kappa$ and $\\tau$ never change. Drag the $c$ slider to $0$: the helix flattens into a circle and $\\tau$ drops to $0$.'],
    ['Also try', 'Type $\\langle \\cos 2t, \\sin 2t, 2t\\rangle$: twice the speed, yet the same $\\kappa$ and $\\tau$, since both depend only on the shape. Pick **Line**: $\\kappa = 0$, so there is no $\\mathbf N$, $\\mathbf B$ or circle.'],
  ]);

  // ---- play ----
  let raf = 0;
  let last = 0;
  let range = null;
  let state = null;
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    playBtn.textContent = 'Play';
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.classList.remove('is-on');
    if (state) report(state);
  };
  const step = (now) => {
    if (!range) return stop();
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    const [a, b] = range;
    let v = tField.value + ((b - a) * dt) / PLAY_SECONDS;
    if (v > b) v = a;
    tField.set(v);
    form.fire();
    raf = requestAnimationFrame(step);
  };
  playBtn.addEventListener('click', () => {
    if (raf) return stop();
    last = 0;
    playBtn.textContent = 'Pause';
    playBtn.setAttribute('aria-pressed', 'true');
    playBtn.classList.add('is-on');
    raf = requestAnimationFrame(step);
  });
  tField.input.addEventListener('input', () => raf && stop());

  // ---- compute ----
  let cache = { key: null, curve: null };
  let shapeCache = { key: null };
  let reported = 0;

  form.fire();

  function update() {
    try {
      state = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    draw(state);
    const now = performance.now();
    if (!raf || now - reported > 150) {
      reported = now;
      report(state);
    }
  }

  function syncSlider([a, b]) {
    const input = tField.input;
    if (Number(input.min) !== a || Number(input.max) !== b) {
      input.min = a;
      input.max = b;
      input.step = (b - a) / 1000;
    }
    const v = pendingT ?? tField.value;
    pendingT = null;
    tField.set(Math.min(b, Math.max(a, v)));
  }

  function compute() {
    const rSym = form.get('r');
    const T = form.get('T');
    if (!(T[1] > T[0])) throw new FieldError('The $t$ range needs from < to.');
    range = T;
    syncSlider(T);
    const params = [...new Set(form.field('r').parts.flatMap((p) => p.parsed.params))];
    const k = rSym.map(key).join('|') + '§' + params.join(',');
    if (cache.key !== k) cache = { key: k, curve: curveOf(rSym, { params }) };
    const pv = form.paramValues();
    const values = params.map((n) => pv[n] ?? 1);
    const c = cache.curve.at(values);
    const sk = `${k}§${values.join(',')}§${T.join(',')}`;
    if (shapeCache.key !== sk) {
      const pts = sample(c, T, 240);
      const total = arcLength(c, T[0], T[1], 24);
      shapeCache = { key: sk, pts, total, flat: planarity(c, T), ...extents(c, T) };
    }
    const t0 = tField.value;
    const f = frenet(c, t0);
    const s = arcLength(c, T[0], t0, 16);
    return { rSym, nodes: cache.curve.nodes, c, T, t0, f, s, shape: shapeCache };
  }

  /** Largest |r′| and |r″| on the range (for drawing them to a common scale). */
  function extents(c, [a, b]) {
    let vMax = 0;
    let aMax = 0;
    for (let i = 0; i <= 60; i++) {
      const t = a + ((b - a) * i) / 60;
      const v = norm(c.d1(t));
      const w = norm(c.d2(t));
      if (Number.isFinite(v)) vMax = Math.max(vMax, v);
      if (Number.isFinite(w)) aMax = Math.max(aMax, w);
    }
    return { vMax, aMax };
  }

  function draw({ c, T, f, shape }) {
    fig.build((s) => {
      const sp = fitSpace(s, shape.pts, { origin: true });
      const size = Math.max(...sp.hi.map((h, k) => h - sp.lo[k]));
      const inside = (p) => p.every((x, k) => x >= sp.lo[k] - 1e-9 && x <= sp.hi[k] + 1e-9);
      const curve = sp.curve(c.r, { t: T, samples: 240, color: C.blue, width: 4.5 });
      if (form.get('shadow')) curve.projection('xy');
      if (!f.finite) return { spaces: [sp] };
      const p = f.p;
      const L = 0.2 * size;

      if (form.get('plane') && f.N) {
        const small = f.radius <= 0.4 * size;
        const center = small ? f.center : p;
        const e = small ? Math.max(1.25 * f.radius, 0.12 * size) : 0.3 * size;
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(center, add(scale(f.T, u * e), scale(f.N, v * e))));
        sp.quad(corners, { color: C.teal, opacity: 0.16 });
      }
      if (form.get('circle') && f.center) {
        const lines = [];
        let run = [];
        for (const q of oscCircle(f, 120)) {
          if (inside(q)) run.push(q);
          else if (run.length) {
            if (run.length > 1) lines.push(run);
            run = [];
          }
        }
        if (run.length > 1) lines.push(run);
        if (lines.length) sp.path({ lines }, { color: C.teal, width: 3, opacity: 0.85 });
        if (inside(f.center)) {
          sp.segment(p, f.center, { color: C.teal, width: 2, opacity: 0.6 });
          sp.point(f.center, { color: C.teal, r: 6 });
        }
      }
      if (form.get('va') && !f.singular) {
        const sv = shape.vMax > 0 ? (0.28 * size) / shape.vMax : 1;
        const sa = shape.aMax > 0 ? (0.28 * size) / shape.aMax : 1;
        sp.vector(scale(f.v, sv), { tail: p, color: C.red, width: 3.5, label: "\\vec r\\,'", labelSize: 30 });
        if (norm(f.a) > 1e-12) sp.vector(scale(f.a, sa), { tail: p, color: C.green, width: 3.5, label: "\\vec r\\,''", labelSize: 30 });
      }
      if (form.get('frame') && f.T) {
        sp.vector(scale(f.T, L), { tail: p, color: C.orange, width: 4.5, label: '\\mathbf T', labelSize: 32 });
        if (f.N) sp.vector(scale(f.N, L), { tail: p, color: C.teal, width: 4.5, label: '\\mathbf N', labelSize: 32 });
        if (f.B) sp.vector(scale(f.B, L), { tail: p, color: C.purple, width: 4.5, label: '\\mathbf B', labelSize: 32 });
      }
      sp.point(p, { color: C.ink, r: 8 });
      return { spaces: [sp] };
    });
    if (raf) return; // the key doesn't change while playing
    const frame = form.get('frame') && f.T;
    legend(page.figure, [
      { color: 'blue', mark: 'line', text: 'the curve $\\vec r(t)$' },
      { color: 'ink', mark: 'dot', text: 'the point (slider $t$)' },
      frame && { color: 'orange', mark: 'arrow', text: '$\\mathbf T$, unit tangent' },
      frame && f.N && { color: 'teal', mark: 'arrow', text: '$\\mathbf N$, the way it bends' },
      frame && f.B && { color: 'purple', mark: 'arrow', text: '$\\mathbf B = \\mathbf T\\times\\mathbf N$' },
      form.get('circle') && f.center && { color: 'teal', mark: 'line', text: 'osculating circle, radius $1/\\kappa$, and its centre' },
      form.get('plane') && f.N && { color: 'teal', text: 'osculating plane' },
      form.get('va') && !f.singular && { color: 'red', mark: 'arrow', text: "velocity $\\vec r\\,'$" },
      form.get('va') && !f.singular && { color: 'green', mark: 'arrow', text: "acceleration $\\vec r\\,''$" },
      form.get('shadow') && { color: 'muted', mark: 'line', text: 'shadow on the $xy$-plane' },
    ]);
  }

  function report(st) {
    const { T, t0, f, s, shape } = st;
    const [a, b] = form.texOf('T');
    const at = `at $t = ${dec(t0)}$`;
    const rows = [];
    if (!f.finite) {
      rows.push({ text: 'The curve is not defined here (or one of its derivatives is not). Move $t$ or change the range.', tone: 'bad' });
    } else if (f.singular) {
      rows.push({ label: '\\kappa', value: '\\text{undefined}', big: true, note: `${at}, $\\vec r\\,'(t) = \\vec 0$: the point stops (a cusp or a turnaround), so $\\mathbf T$, $\\kappa$ and $\\tau$ are undefined` });
    } else {
      rows.push({
        label: '\\kappa',
        value: numTex(f.kappa),
        big: true,
        note: f.straight ? `${at}: not bending at all, straight like a line` : `${at}: the curve bends like a circle of radius $1/\\kappa \\approx ${decTex(f.radius, 5)}$ (the teal circle); larger $\\kappa$, sharper bend`,
      });
      rows.push({
        label: '\\tau',
        value: f.straight ? '\\text{undefined}' : numTex(f.tau),
        note: f.straight ? "$\\vec r\\,' \\parallel \\vec r\\,''$: there is no osculating plane to twist" : Math.abs(f.tau) <= 1e-9 ? 'not twisting here: momentarily stays in its osculating plane' : `twisting out of its plane like a ${f.tau > 0 ? 'right' : 'left'}-handed screw`,
      });
      rows.push({ label: "|\\vec r\\,'(t)|", value: numTex(f.speed), note: 'speed' });
    }
    rows.push({ label: `s = \\int_{${a}}^{${dec(t0)}} |\\vec r\\,'(u)|\\,du`, value: numTex(s), note: 'arc length from the start to the point' });
    rows.push({ label: `L = \\int_{${a}}^{${b}} |\\vec r\\,'(t)|\\,dt`, value: numTex(shape.total), note: 'length of the whole curve drawn' });
    if (shape.flat.line) rows.push({ text: 'The curvature is $0$ all along: this is (a piece of) a straight line.', tone: 'ok' });
    else if (shape.flat.plane) rows.push({ text: 'The torsion is $0$ wherever it is defined: the curve lies in one plane, and $\\mathbf B$ stays perpendicular to it.', tone: 'ok' });

    if (f.finite) {
      const frame = [{ label: '\\vec r(t)', value: vecTex(f.p) }];
      if (f.T) frame.push({ label: '\\mathbf T', value: vecTex(f.T) });
      if (f.N) frame.push({ label: '\\mathbf N', value: vecTex(f.N) }, { label: '\\mathbf B', value: vecTex(f.B) });
      else if (f.T) frame.push({ text: "$\\vec r\\,''$ is parallel to $\\vec r\\,'$ (or zero) here, so $\\mathbf N$ and $\\mathbf B$ are undefined." });
      rows.push({ group: 'Frame at the point', rows: frame });
      if (!f.singular) {
        rows.push({
          group: 'Acceleration, split along $\\mathbf T$ and $\\mathbf N$',
          rows: [
            { label: "a_T = \\tfrac{d}{dt}|\\vec r\\,'|", value: numTex(f.aT), note: 'speeding up (+) or slowing down (−)' },
            { label: "a_N = \\kappa\\,|\\vec r\\,'|^2", value: numTex(f.aN), note: 'turning' },
          ],
        });
      }
    }
    results(page.results, rows);
    explainWork(st);
    publish(st);
  }

  function explainWork({ nodes, T, t0, f, s, shape }) {
    const [a, b] = form.texOf('T');
    const d1 = short(vecNodesTex(nodes.d1));
    const d2 = short(vecNodesTex(nodes.d2));
    const d3 = short(vecNodesTex(nodes.d3));
    const tt = dec(t0);
    if (!f.finite) {
      how.replaceChildren();
      return;
    }
    const steps = [
      {
        title: 'Differentiate $\\vec r(t)$ twice (three times for $\\tau$)',
        tex: d1 && d2 ? `\\begin{aligned} \\vec r\\,'(t) &= ${d1} \\\\ \\vec r\\,''(t) &= ${d2}${d3 ? ` \\\\ \\vec r\\,'''(t) &= ${d3}` : ''} \\end{aligned}` : null,
        text: d1 && d2 ? null : 'Too long to show here; the numbers below use them exactly.',
      },
      {
        title: `At the point, $t = ${tt}$`,
        tex: `\\begin{aligned} \\vec r\\,'(${tt}) &= ${vecTex(f.v)} \\\\ \\vec r\\,''(${tt}) &= ${vecTex(f.a)} \\\\ |\\vec r\\,'| &= ${dec(f.speed)} \\end{aligned}`,
      },
    ];
    if (f.singular) {
      steps.push({ title: 'The speed is $0$ here', text: '$\\mathbf T = \\vec r\\,\'/|\\vec r\\,\'|$ divides by zero, so the frame, $\\kappa$ and $\\tau$ are undefined at this point.' });
    } else {
      const cn = norm(f.vxa);
      steps.push({
        title: "Unit tangent: $\\mathbf T = \\vec r\\,'/|\\vec r\\,'|$",
        tex: `\\mathbf T = \\frac{${vecTex(f.v)}}{${dec(f.speed)}} = ${vecTex(f.T)}`,
      });
      steps.push({
        title: "The cross product $\\vec r\\,'\\times\\vec r\\,''$ gives $\\mathbf B$; then $\\mathbf N = \\mathbf B\\times\\mathbf T$",
        tex: f.straight
          ? `\\vec r\\,'\\times\\vec r\\,'' = ${vecTex(f.vxa)} = \\vec 0`
          : `\\begin{aligned} \\vec r\\,'\\times\\vec r\\,'' &= ${vecTex(f.vxa)} \\\\ \\mathbf B &= \\frac{\\vec r\\,'\\times\\vec r\\,''}{|\\vec r\\,'\\times\\vec r\\,''|} = ${vecTex(f.B)} \\\\ \\mathbf N &= \\mathbf B\\times\\mathbf T = ${vecTex(f.N)} \\end{aligned}`,
        text: f.straight ? 'Zero: $\\vec r\\,\'$ and $\\vec r\\,\'\'$ are parallel, so the curve is not bending and $\\mathbf N$, $\\mathbf B$ are undefined.' : null,
      });
      steps.push({
        title: "Curvature: $\\kappa = |\\vec r\\,'\\times\\vec r\\,''| \\,/\\, |\\vec r\\,'|^3$",
        tex: `\\kappa = \\frac{${dec(cn)}}{${dec(f.speed)}^3} = ${dec(f.kappa)}${f.straight ? '' : `,\\qquad \\frac{1}{\\kappa} = ${dec(f.radius)}`}`,
        tone: 'ok',
      });
      if (!f.straight) {
        steps.push({
          title: "Torsion: $\\tau = (\\vec r\\,'\\times\\vec r\\,'')\\cdot\\vec r\\,''' \\,/\\, |\\vec r\\,'\\times\\vec r\\,''|^2$",
          tex: `\\tau = \\frac{${vecTex(f.vxa)}\\cdot ${vecTex(f.j)}}{${dec(cn)}^2} = \\frac{${dec(dot(f.vxa, f.j))}}{${dec(cn * cn)}} = ${dec(f.tau)}`,
          tone: 'ok',
        });
      }
    }
    steps.push({
      title: "Arc length: add up the speed, $\\int |\\vec r\\,'(t)|\\,dt$",
      tex: `\\begin{aligned} \\int_{${a}}^{${tt}} |\\vec r\\,'(t)|\\,dt &= ${dec(s)} && \\text{to the point} \\\\ \\int_{${a}}^{${b}} |\\vec r\\,'(t)|\\,dt &= ${dec(shape.total)} && \\text{the whole curve} \\end{aligned}`,
      text: 'Worked out numerically (Gauss\u2013Legendre); the speed rarely has a neat antiderivative.',
      tone: 'ok',
    });
    worked(how, steps);
  }

  function publish({ t0, f, s, shape }) {
    const ok = f.finite && !f.singular;
    const num = (x) => (Number.isFinite(x) ? x : null);
    page.publish({
      t: t0,
      point: f.finite ? f.p : null,
      velocity: f.finite ? f.v : null,
      acceleration: f.finite ? f.a : null,
      speed: num(f.speed),
      kappa: ok ? f.kappa : null,
      tau: ok && !f.straight ? f.tau : null,
      radius: ok && !f.straight ? f.radius : null,
      T: f.T,
      N: f.N,
      B: f.B,
      aT: num(f.aT),
      aN: num(f.aN),
      arcLength: shape.total,
      arcLengthToT: s,
      planar: shape.flat.plane || shape.flat.line,
      straight: shape.flat.line,
    });
  }

  return () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    fig.destroy();
  };
}
