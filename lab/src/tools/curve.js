/**
 * Space-curve analyzer: any r(t), typed or from presets. Draws the curve with a point riding on it, the Frenet frame
 * T, N, B there, the osculating circle (and plane), and computes r′, r″ symbolically and the speed, curvature,
 * torsion, the tangential and normal parts of the acceleration, and the arc length numerically.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { Form, Figure, FieldError, results, explain, numTex, vecTex, decTex } from '../ui.js';
import { tex, key } from '../math/sym.js';
import { curveOf, frenet, arcLength, oscCircle, sample, planarity } from '../math/curve.js';
import { fitSpace } from '../figs.js';

const CURVES = [
  { label: 'Helix', values: { r: ['R cos t', 'R sin t', 'c t'], T: ['0', '4pi'] }, params: { R: 2, c: 0.5 }, t0: 2 },
  { label: 'Circle', values: { r: ['R cos t', 'R sin t', '0'], T: ['0', '2pi'] }, params: { R: 2 }, t0: 1 },
  { label: 'Twisted cubic', values: { r: ['t', 't^2', 't^3'], T: ['-1.3', '1.3'] }, t0: 0.4 },
  { label: 'Viviani\u2019s curve', values: { r: ['a (1 + cos t)', 'a sin t', '2a sin(t/2)'], T: ['-2pi', '2pi'] }, params: { a: 1 }, t0: 1.5 },
  { label: 'Torus knot', values: { r: ['(2 + cos(3t)) cos(2t)', '(2 + cos(3t)) sin(2t)', 'sin(3t)'], T: ['0', '2pi'] }, t0: 0.5 },
  { label: 'Conical spiral', values: { r: ['t cos(k t)', 't sin(k t)', 't'], T: ['0', '3'] }, params: { k: 6 }, t0: 1.5 },
  { label: 'Line', values: { r: ['1 + 2t', '-1 + t', '1 - t'], T: ['-1', '1.5'] }, t0: 0.3 },
];

const vecNodesTex = (ns) => `\\left\\langle ${ns.map(tex).join(',\\; ')} \\right\\rangle`;
const short = (t, max = 420) => (t.length <= max ? t : null);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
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

  let pendingT = CURVES[0].t0;
  form.section('Curve $\\vec r(t)$');
  form.presets(
    'Presets',
    CURVES.map((c) => ({ ...c, onPick: () => (pendingT = c.t0) })),
  );
  form.vector('r', { label: '$\\vec r(t) = \\langle x, y, z \\rangle$', vars: ['t'], names: ['$x(t)$', '$y(t)$', '$z(t)$'], value: CURVES[0].values.r, reserved: ['x', 'y', 'z'] });
  form.range('T', { label: '$t$ from … to …', value: CURVES[0].values.T });

  form.section('Point on the curve');
  const tField = form.slider('t0', { label: '$t$', min: 0, max: 4 * Math.PI, step: 0.01, value: pendingT });
  const playBtn = el('button', { type: 'button', class: 'lab-chip', 'aria-pressed': 'false', text: 'Play' });
  form.host.append(el('div', { class: 'lab-chips' }, playBtn));

  form.section('Show');
  form.toggle('frame', { label: 'Frame $\\mathbf T$, $\\mathbf N$, $\\mathbf B$', value: true });
  form.toggle('circle', { label: 'Osculating circle (radius $1/\\kappa$)', value: true });
  form.toggle('plane', { label: 'Osculating plane (spanned by $\\mathbf T$, $\\mathbf N$)' });
  form.toggle('va', { label: "Velocity $\\vec r\\,'$ and acceleration $\\vec r\\,''$" });
  form.toggle('shadow', { label: 'Shadow on the $xy$-plane' });

  explain(page.notes, [
    ['The moving frame', "At each point $\\mathbf T = \\vec r\\,'/|\\vec r\\,'|$ points along the curve (orange), $\\mathbf N = \\mathbf T'/|\\mathbf T'|$ points the way it bends (teal) and $\\mathbf B = \\mathbf T\\times\\mathbf N$ (purple) is normal to the osculating plane, the plane the curve is momentarily turning in. Drag $t$ or press Play and watch the frame twist."],
    ['Curvature and torsion', "$\\kappa = |\\vec r\\,'\\times\\vec r\\,''|/|\\vec r\\,'|^3$ is how sharply the curve bends: the osculating circle, radius $1/\\kappa$, hugs it best at that point. $\\tau = (\\vec r\\,'\\times\\vec r\\,'')\\cdot\\vec r\\,'''/|\\vec r\\,'\\times\\vec r\\,''|^2$ is how fast the osculating plane turns about $\\mathbf T$; it is $0$ for a curve in a plane. A helix $\\langle R\\cos t, R\\sin t, ct\\rangle$ has both constant: $\\kappa = R/(R^2+c^2)$, $\\tau = c/(R^2+c^2)$."],
    ['Things to try', "Set $c = 0$ in the helix: it flattens into a circle and $\\tau$ drops to $0$. Type $\\langle \\cos 2t, \\sin 2t, 2t\\rangle$: twice the speed, yet the same $\\kappa$ and $\\tau$ at the same point, since both depend only on the shape. On the line, $\\vec r\\,''$ is parallel to $\\vec r\\,'$, so $\\kappa = 0$ and there is no $\\mathbf N$, $\\mathbf B$ or circle."],
  ]);

  // ---- play ----
  let raf = 0;
  let last = 0;
  let range = null;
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
  let state = null;
  let reported = 0;

  form.fire();

  function update() {
    try {
      state = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`, tone: 'bad' }]);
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
  }

  function report({ nodes, T, t0, f, s, shape }) {
    const rows = [];
    const d1 = short(vecNodesTex(nodes.d1));
    const d2 = short(vecNodesTex(nodes.d2));
    if (d1) rows.push({ label: "\\vec r\\,'(t)", value: d1 });
    if (d2) rows.push({ label: "\\vec r\\,''(t)", value: d2 });
    if (!d1 || !d2) rows.push({ text: 'The derivatives are too long to show; they are still used exactly for the numbers below.' });

    rows.push({ head: `At $t = ${decTex(t0, 4)}$` });
    if (!f.finite) {
      rows.push({ text: 'The curve is not defined here (or one of its derivatives is not). Move $t$ or change the range.', tone: 'bad' });
      results(page.results, rows);
      return;
    }
    rows.push({ label: '\\vec r(t)', value: vecTex(f.p) });
    rows.push({ label: "\\vec r\\,'(t)", value: vecTex(f.v) });
    rows.push({ label: "\\vec r\\,''(t)", value: vecTex(f.a) });
    rows.push({ label: "|\\vec r\\,'(t)|", value: numTex(f.speed), note: 'speed' });
    if (f.singular) {
      rows.push({ text: "$\\vec r\\,'(t) = \\vec 0$: the point stops here (a cusp or a turnaround), so $\\mathbf T$, $\\kappa$ and $\\tau$ are undefined.", tone: 'warn' });
    } else {
      rows.push({ label: '\\kappa', value: numTex(f.kappa), big: true, note: f.straight ? '' : `radius of curvature $1/\\kappa \\approx ${decTex(f.radius, 5)}$` });
      rows.push({ label: '\\tau', value: f.straight ? '\\text{undefined}' : numTex(f.tau), big: true, note: f.straight ? "$\\vec r\\,' \\parallel \\vec r\\,''$, so there is no osculating plane to twist" : f.tau > 1e-9 ? 'twisting like a right-handed screw' : f.tau < -1e-9 ? 'twisting like a left-handed screw' : 'not twisting here' });
      rows.push({ label: '\\mathbf T', value: vecTex(f.T) });
      if (f.N) {
        rows.push({ label: '\\mathbf N', value: vecTex(f.N) });
        rows.push({ label: '\\mathbf B', value: vecTex(f.B) });
      } else rows.push({ text: "Here $\\vec r\\,''$ is parallel to $\\vec r\\,'$ (or zero): the curve is not bending, so $\\kappa = 0$ and $\\mathbf N$, $\\mathbf B$ are undefined." });
      rows.push({ label: 'a_T = \\tfrac{d}{dt}|\\vec r\\,\'|', value: numTex(f.aT), note: 'speeding up (+) or slowing down (−)' });
      rows.push({ label: 'a_N = \\kappa\\,|\\vec r\\,\'|^2', value: numTex(f.aN), note: 'turning' });
    }

    rows.push({ head: 'Arc length' });
    const [a, b] = form.texOf('T');
    rows.push({ label: `s = \\int_{${a}}^{t} |\\vec r\\,'(u)|\\,du`, value: numTex(s), note: `from $t = ${a}$ to the point` });
    rows.push({ label: `\\int_{${a}}^{${b}} |\\vec r\\,'(t)|\\,dt`, value: numTex(shape.total), note: 'the whole curve drawn' });

    if (shape.flat.line) rows.push({ text: 'The curvature is $0$ all along: this is (a piece of) a straight line.', tone: 'ok' });
    else if (shape.flat.plane) rows.push({ text: 'The torsion is $0$ wherever it is defined: the curve lies in one plane, and $\\mathbf B$ stays perpendicular to it.', tone: 'ok' });
    results(page.results, rows);
  }

  return () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    fig.destroy();
  };
}
