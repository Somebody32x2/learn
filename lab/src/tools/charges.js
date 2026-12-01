/**
 * Point charges in the plane: up to six charges (typed, slid or dragged on the figure) or a preset. Draws the field
 * lines (RK4 from each charge, as many as its charge), the equipotentials labelled in volts, an optional direction
 * field, and a probe point with its E vector; reports V, E and the force on a test charge at the probe, and the
 * potential energy, net charge and dipole moment of the configuration.
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, decTex } from '../ui.js';
import { read, fn, ExprError } from '../math/sym.js';
import { K, field, potential, energy, dipoleMoment, fieldLines, potentialLevels, fitView } from '../math/charges.js';

const MAX = 6;
// The plane fills the stage at equal scales: 920 × 575 px is a 1.6 : 1 window.
const PX = 480;
const PY = 300;
const PW = 920;
const PH = 575;
// unit → [coulombs, TeX unit, the unit as it reads in a label]
const UNITS = { nC: [1e-9, '\\text{nC}', 'nC'], uC: [1e-6, '\\mu\\text{C}', '$\\mu$C'] };
const qLabel = (i, unit) => `$q_{${i + 1}}$ (${UNITS[unit][2]})`;

const PRESETS = [
  { label: 'Single charge', charges: [[5, 0, 0]], probe: [2.5, 1.5] },
  { label: 'Dipole', charges: [[4, -2, 0], [-4, 2, 0]], probe: [0, 2] },
  { label: 'Two like charges', charges: [[4, -2, 0], [4, 2, 0]], probe: [0, 1.5] },
  { label: 'Quadrupole', charges: [[3, -1.5, -1.5], [-3, 1.5, -1.5], [3, 1.5, 1.5], [-3, -1.5, 1.5]], probe: [3, 0] },
  { label: 'Capacitor plates', charges: [[2, -1.2, -2], [2, -1.2, 0], [2, -1.2, 2], [-2, 1.2, -2], [-2, 1.2, 0], [-2, 1.2, 2]], probe: [0, 0.5] },
  { label: 'Near a big opposite charge', charges: [[1, -2.5, 0], [-6, 1.5, 0]], probe: [-1, 1.5] },
  { label: 'Triangle', charges: [[3, 0, 2], [3, -1.8, -1.2], [-3, 1.8, -1.2]], probe: [0, 0] },
];

const fmt = (v) => String(Number(v.toFixed(3)));
const num = (x, d = 4) => decTex(x, d);
const vec = (v, d = 4) => `\\left\\langle ${num(v[0], d)},\\ ${num(v[1], d)} \\right\\rangle`;
const deg = (v) => {
  const a = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  return `${num(a < 0 ? a + 360 : a, 4)}^\\circ`;
};
const unitText = (t) => `\\,\\text{${t}}`;

export function render(page) {
  const link = el('link', { rel: 'stylesheet', href: 'css/charges.css' });
  document.head.append(link);
  page.figure.classList.add('charges-fig');

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Point charges with their field lines and equipotentials' });

  let rows = PRESETS[1].charges.map(([q, x, y]) => ({ q: String(q), x: String(x), y: String(y) }));
  let view = fitView(rows.map((r) => [Number(r.x), Number(r.y)]), PW / PH);
  let drag = null; // { kind: 'charge', i } | { kind: 'probe' } while a pointer holds something
  let st = null;
  let shownUnit = 'nC'; // the unit the charge rows are labelled in
  let suppressClick = false; // a press that grabbed something is not also a tap that moves the probe

  form.section('Charges');
  form.presets('Presets', PRESETS.map((p) => ({ label: p.label, values: {}, onPick: () => pick(p) })));
  form.choice('unit', { label: 'Charge unit', options: [['nC', 'nC'], ['uC', '$\\mu$C']], value: 'nC' });
  const list = el('div', { class: 'charges-list' });
  const addBtn = el('button', { type: 'button', class: 'lab-chip charges-add', text: 'Add a charge' });
  addBtn.addEventListener('click', () => {
    if (rows.length >= MAX) return;
    const last = rows[rows.length - 1];
    const [x0, x1, y0, y1] = view.range;
    const spot = [(x0 + x1) / 2 + (x1 - x0) * 0.2 * ((rows.length % 3) - 1), (y0 + y1) / 2 - (y1 - y0) * 0.25];
    rows.push({ q: last && Number(last.q) > 0 ? '-2' : '2', x: fmt(spot[0]), y: fmt(spot[1]) });
    buildRows();
    form.fire();
  });
  form.host.append(list, addBtn);
  form.hint('Positions are in metres. Drag a charge or the probe on the figure, or tap the figure to move the probe there.');

  form.section('Probe $P$ and test charge');
  const pxField = form.slider('px', { label: 'Probe $x$ (m)', min: -8, max: 8, step: 0.05, value: 0 });
  const pyField = form.slider('py', { label: 'Probe $y$ (m)', min: -5, max: 5, step: 0.05, value: 2 });
  form.number('q0', { label: 'Test charge $q_0$ (same unit as the charges)', value: '1' });

  form.section('Show');
  form.toggle('lines', { label: 'Field lines', value: true });
  form.toggle('equip', { label: 'Equipotentials, labelled in volts', value: true });
  form.toggle('arrows', { label: 'Direction field $\\hat E$', value: false });
  form.toggle('probeE', { label: '$\\vec E$ at the probe', value: true });
  const fitBtn = el('button', { type: 'button', class: 'lab-chip charges-add', text: 'Fit the view to the charges' });
  fitBtn.addEventListener('click', () => {
    refit();
    form.fire();
  });
  form.host.append(fitBtn);

  explain(page.notes, [
    ['Reading the picture', 'Field lines leave the red (positive) charges and end on the blue (negative) ones, as many per charge as its size, so where they crowd the field is strong. Equipotentials (in volts, red above 0 and blue below) cross every field line at right angles; equal steps of $V$ crowd near the charges.'],
    ['Superposition', 'Each charge adds $k q\\,\\hat r / r^2$ to $\\vec E$ and $k q / r$ to $V$, with $k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2$. $\\vec E$ adds as vectors and $V$ as numbers: on a dipole\u2019s bisector $V = 0$ yet $\\vec E \\neq 0$, and midway between two like charges $\\vec E = 0$ yet $V \\neq 0$.'],
    ['Try this', 'Put the probe between the plates of the capacitor: the field is nearly uniform there. Make one charge of the dipole bigger and watch some of its lines escape to infinity. A negative test charge feels a force against $\\vec E$.'],
  ]);

  buildRows();
  refit();
  setProbe(PRESETS[1].probe);
  form.fire();

  // ---------------------------------------------------------------- charge rows

  function pick(p) {
    rows = p.charges.map(([q, x, y]) => ({ q: String(q), x: String(x), y: String(y) }));
    buildRows();
    refit();
    setProbe(p.probe);
  }

  function refit() {
    const pts = rows.map((r) => [evalText(r.x), evalText(r.y)]).filter((p) => p.every(Number.isFinite));
    view = fitView(pts.length ? pts : [[0, 0]], PW / PH);
    const [x0, x1, y0, y1] = view.range;
    const step = view.step / 20;
    for (const [f, lo, hi] of [[pxField, x0, x1], [pyField, y0, y1]]) {
      const v = f.value;
      Object.assign(f.input, { min: lo, max: hi, step });
      f.set(Math.min(hi, Math.max(lo, v)));
    }
  }

  function setProbe([x, y]) {
    pxField.set(x);
    pyField.set(y);
  }

  function buildRows() {
    shownUnit = form.get('unit');
    list.replaceChildren(
      ...rows.map((r, i) => {
        const cell = (key, text) => {
          const input = el('input', { class: 'lab-in', type: 'text', value: r[key], spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off' });
          const box = el('label', { class: 'charges-cell' }, el('span', { class: 'charges-cell-name', html: inlineMath(text) }), input);
          input.addEventListener('input', () => {
            r[key] = input.value;
            if (key === 'q') syncSlider();
            form.later();
          });
          return { box, input };
        };
        const tag = el('span', { class: 'charges-tag', text: String(i + 1), 'aria-hidden': 'true' });
        const q = cell('q', qLabel(i, shownUnit));
        const x = cell('x', '$x$ (m)');
        const y = cell('y', '$y$ (m)');
        const del = el('button', { type: 'button', class: 'charges-del', 'aria-label': `Remove charge ${i + 1}`, text: '\u00d7', disabled: rows.length <= 1 });
        del.addEventListener('click', () => {
          rows.splice(i, 1);
          buildRows();
          form.fire();
        });
        const slider = el('input', { type: 'range', class: 'lab-slider', min: -10, max: 10, step: 0.5, 'aria-label': `Charge ${i + 1}` });
        const syncSlider = () => {
          const v = evalText(r.q);
          if (Number.isFinite(v)) slider.value = v;
        };
        syncSlider();
        slider.addEventListener('input', () => {
          r.q = slider.value;
          q.input.value = slider.value;
          form.soon();
        });
        const row = el('div', { class: 'charges-row' }, tag, q.box, x.box, y.box, del, slider);
        r.dom = { row, q: q.box, x: x.box, y: y.box, inputs: { q: q.input, x: x.input, y: y.input }, qName: q.box.firstChild };
        return row;
      }),
    );
    addBtn.disabled = rows.length >= MAX;
  }

  // ---------------------------------------------------------------- compute

  function evalText(text) {
    try {
      return fn(read(String(text), { params: false }).node, [])();
    } catch {
      return NaN;
    }
  }

  function parseRow(r, i) {
    const out = {};
    let bad = null;
    for (const key of ['q', 'x', 'y']) {
      let v = NaN;
      let msg = null;
      try {
        v = fn(read(String(r[key]), { params: false }).node, [])();
        if (!Number.isFinite(v)) msg = `${r[key]} is not a finite number.`;
      } catch (err) {
        msg = err instanceof ExprError ? err.message : String(err.message ?? err);
      }
      r.dom?.[key].classList.toggle('is-bad', Boolean(msg));
      if (msg && !bad) bad = `Charge ${i + 1}, ${key}: ${msg}`;
      out[key] = v;
    }
    r.dom?.row.classList.toggle('is-pos', out.q > 0);
    r.dom?.row.classList.toggle('is-neg', out.q < 0);
    if (bad) throw new FieldError(bad);
    return out;
  }

  function compute() {
    const unit = form.get('unit');
    const [scale, unitTex] = UNITS[unit];
    if (unit !== shownUnit) {
      shownUnit = unit;
      rows.forEach((r, i) => (r.dom.qName.innerHTML = inlineMath(qLabel(i, unit))));
    }
    const parsed = rows.map(parseRow);
    const charges = parsed.map((c) => ({ q: c.q * scale, x: c.x, y: c.y }));
    if (!drag) {
      const [x0, x1, y0, y1] = view.range;
      if (charges.some((c) => c.x <= x0 || c.x >= x1 || c.y <= y0 || c.y >= y1)) refit();
    }
    const probe = [form.get('px'), form.get('py')];
    const q0 = form.get('q0') * scale;
    const onCharge = charges.findIndex((c) => Math.hypot(c.x - probe[0], c.y - probe[1]) < 1e-9);
    const E = field(charges, ...probe);
    const V = potential(charges, ...probe);
    const F = [q0 * E[0], q0 * E[1]];
    const U = energy(charges);
    const Q = charges.reduce((s, c) => s + c.q, 0);
    const p = dipoleMoment(charges);
    return { unit, scale, unitTex, parsed, charges, probe, q0, onCharge, E, V, F, U, Q, p };
  }

  // ---------------------------------------------------------------- update

  function update() {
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

  function draw({ charges, probe, E }) {
    const range = view.range;
    const [x0, x1, y0, y1] = range;
    const live = charges.filter((c) => c.q !== 0);
    fig.build((s) => {
      const p = s.plane({ x: PX, y: PY, width: PW, height: PH, range, step: view.step });
      if (form.get('equip') && live.length) {
        const levels = potentialLevels(live, range, 5);
        const cap = 1.5 * Math.max(...levels.map(Math.abs));
        const labelled = levels.filter((c) => Math.round(c / (levels[1] - levels[0] || 1)) % 2 === 0);
        p.contours((x, y) => Math.max(-cap, Math.min(cap, potential(live, x, y))), levels, {
          labels: labelled,
          colors: (c) => (c > 0 ? C.red : c < 0 ? C.blue : C.muted),
          width: 2.5,
          n: drag ? 70 : 100,
          opacity: 0.75,
        });
      }
      if (form.get('arrows') && live.length) {
        p.vectorField((x, y) => field(live, x, y), { step: view.step, normalize: true, colorBy: null, color: C.faint, width: 2.5, head: 9, center: true, maxLen: 0.6 * view.step });
      }
      if (form.get('lines') && live.length) {
        for (const line of fieldLines(charges, range, { density: drag ? 12 : 16 })) {
          const [r, total] = byArcLength(line.pts);
          if (!(total > 0)) continue;
          p.parametric(r, { t: [0, total], n: Math.min(260, line.pts.length * 2), color: C.ink, width: 2.2, arrows: 1, opacity: 0.6 });
        }
      }
      // the charges
      charges.forEach((c, i) => {
        if (!(c.x > x0 && c.x < x1 && c.y > y0 && c.y < y1)) return;
        const color = c.q > 0 ? C.red : c.q < 0 ? C.blue : C.muted;
        p.point([c.x, c.y], { color, r: 16 });
        p.label([c.x, c.y], c.q > 0 ? '+' : c.q < 0 ? '-' : '0', { color: C.bg, size: 30, anchor: 'center' });
        p.label([c.x, c.y], `q_{${i + 1}}`, { color, size: 30, anchor: [0, 1], offset: [14, -12] });
      });
      // the probe
      p.point(probe, { color: C.ink, r: 7 });
      p.label(probe, 'P', { color: C.ink, size: 30, anchor: [1, 0], offset: [-10, 8] });
      const m = Math.hypot(...E);
      if (form.get('probeE') && m > 0 && Number.isFinite(m)) {
        const L = 0.16 * (y1 - y0);
        p.vector([(E[0] / m) * L, (E[1] / m) * L], { tail: probe, color: C.ink, width: 5, label: '\\vec E', labelSize: 32 });
      }
      return {};
    });
  }

  function report(st) {
    const { charges, probe, E, V, F, U, Q, p, q0, unitTex, scale, onCharge } = st;
    const rows = [];
    rows.push({ head: `At the probe $P = (${fmt(probe[0])},\\ ${fmt(probe[1])})$ m` });
    if (onCharge >= 0) {
      rows.push({ text: `$P$ sits on $q_{${onCharge + 1}}$, where $V$ and $\\vec E$ are undefined. Move the probe off the charge.`, tone: 'warn' });
    } else {
      const Em = Math.hypot(...E);
      const Fm = Math.hypot(...F);
      rows.push({ label: 'V(P)', value: `${num(V)}${unitText('V')}`, big: true, note: 'the work per coulomb to bring a charge in from far away' });
      rows.push({ label: '\\vec E(P)', value: `${vec(E)}${unitText('N/C')}` });
      rows.push({ label: '|\\vec E(P)|', value: `${num(Em)}${unitText('N/C')}`, note: Em > 0 ? `pointing ${deg(E)} counter-clockwise from the $+x$ axis` : 'the contributions cancel here' });
      if (q0 === 0) rows.push({ text: 'With $q_0 = 0$ there is no force.' });
      else {
        rows.push({ label: `\\vec F = q_0\\vec E`, value: `${vec(F)}${unitText('N')}`, note: `on $q_0 = ${num(q0 / scale)}\\,${unitTex}$: ${q0 > 0 ? 'along' : 'against'} $\\vec E$` });
        rows.push({ label: '|\\vec F|', value: `${num(Fm)}${unitText('N')}`, note: Fm > 0 ? `direction ${deg(F)}; $q_0 V(P) = ${num(q0 * V)}\\,\\text{J}$ is its potential energy at $P$` : '' });
      }
    }

    rows.push({ head: 'The configuration' });
    if (charges.length <= 6) rows.push({ label: 'V(x, y)', value: potentialTex(charges), note: '$k q_i$ in N m²/C, distances in metres' });
    if (charges.length > 1) {
      const coincide = !Number.isFinite(U);
      rows.push({
        label: 'U = \\sum_{i<j} \\dfrac{k q_i q_j}{r_{ij}}',
        value: coincide ? '\\text{undefined}' : `${num(U)}${unitText('J')}`,
        note: coincide ? 'two charges sit at the same point' : U < 0 ? 'negative: on balance the charges attract, so pulling them apart to infinity takes work' : U > 0 ? 'positive: assembling them from infinity took work against their repulsion' : 'the pairs cancel',
      });
    } else rows.push({ label: 'U', value: `0${unitText('J')}`, note: 'one charge alone has no pairs (its self-energy is not counted)' });
    const tiny = 1e-9 * Math.max(...charges.map((c) => Math.abs(c.q)), 1e-30);
    rows.push({ label: 'Q_{\\text{net}}', value: `${num(Q / scale)}\\,${unitTex}` });
    if (Math.abs(Q) > tiny) {
      const cx = charges.reduce((s, c) => s + c.q * c.x, 0) / Q;
      const cy = charges.reduce((s, c) => s + c.q * c.y, 0) / Q;
      rows.push({ text: `Far away the field looks like one charge $Q_{\\text{net}}$ at $(${num(cx, 3)},\\ ${num(cy, 3)})$, falling off like $1/r^2$.` });
    } else {
      rows.push({ label: '\\vec p = \\sum q_i \\vec r_i', value: `${vec(p)}${unitText('C')}\\cdot\\text{m}` });
      const pm = Math.hypot(...p);
      rows.push({ text: pm > tiny ? 'No net charge: far away this is a dipole, and $\\vec E$ falls off like $1/r^3$.' : 'No net charge and no dipole moment: far away the field falls off faster still (a quadrupole goes like $1/r^4$).' });
    }
    results(page.results, rows);
  }

  // ---------------------------------------------------------------- dragging on the figure

  const stageEl = fig.stage.el;
  const toModel = (clientX, clientY) => {
    const rect = stageEl.getBoundingClientRect();
    const k = fig.stage.k || 1;
    const sx = (clientX - rect.left) / k;
    const sy = (clientY - rect.top) / k;
    const [x0, x1, y0, y1] = view.range;
    return [x0 + ((sx - (PX - PW / 2)) / PW) * (x1 - x0), y1 - ((sy - (PY - PH / 2)) / PH) * (y1 - y0)];
  };
  const pxPerUnit = () => PW / (view.range[1] - view.range[0]);
  const hit = (clientX, clientY) => {
    if (!st) return null;
    const [mx, my] = toModel(clientX, clientY);
    const tol = 30 / pxPerUnit();
    let best = null;
    let bd = tol;
    st.parsed.forEach((c, i) => {
      const d = Math.hypot(c.x - mx, c.y - my);
      if (d < bd) {
        bd = d;
        best = { kind: 'charge', i };
      }
    });
    const dp = Math.hypot(st.probe[0] - mx, st.probe[1] - my);
    if (dp < Math.min(bd, tol)) best = { kind: 'probe' };
    return best;
  };
  const moveTo = (target, clientX, clientY) => {
    const [x0, x1, y0, y1] = view.range;
    const snap = view.step / 20;
    const [mx, my] = toModel(clientX, clientY);
    const into = (v, lo, hi) => Math.round(Math.min(hi - snap, Math.max(lo + snap, v)) / snap) * snap;
    const x = into(mx + (target.dx ?? 0), x0, x1);
    const y = into(my + (target.dy ?? 0), y0, y1);
    if (target.kind === 'probe') setProbe([x, y]);
    else {
      const r = rows[target.i];
      if (!r) return;
      r.x = fmt(x);
      r.y = fmt(y);
      r.dom.inputs.x.value = r.x;
      r.dom.inputs.y.value = r.y;
    }
    form.soon();
  };
  const onDown = (e) => {
    if (e.button > 0) return;
    suppressClick = false;
    let h = hit(e.clientX, e.clientY);
    if (!h && e.pointerType === 'mouse') h = { kind: 'probe' };
    if (!h) return;
    // a grabbed charge keeps its offset from the pointer instead of jumping to it
    const [mx, my] = toModel(e.clientX, e.clientY);
    if (h.kind === 'charge') Object.assign(h, { dx: st.parsed[h.i].x - mx, dy: st.parsed[h.i].y - my });
    drag = h;
    suppressClick = true;
    stageEl.setPointerCapture(e.pointerId);
    stageEl.classList.add('is-dragging');
    e.preventDefault();
    if (h.kind === 'probe') moveTo(h, e.clientX, e.clientY);
  };
  const onMove = (e) => {
    if (drag) moveTo(drag, e.clientX, e.clientY);
    else if (e.pointerType === 'mouse') stageEl.classList.toggle('is-grab', Boolean(hit(e.clientX, e.clientY)));
  };
  const onUp = () => {
    if (!drag) return;
    drag = null;
    stageEl.classList.remove('is-dragging');
    form.fire();
  };
  const onTouch = (e) => {
    const t = e.touches[0];
    if (t && hit(t.clientX, t.clientY)) e.preventDefault();
  };
  const onClick = (e) => {
    if (suppressClick || drag) {
      suppressClick = false;
      return;
    }
    moveTo({ kind: 'probe' }, e.clientX, e.clientY);
  };
  stageEl.addEventListener('pointerdown', onDown);
  stageEl.addEventListener('pointermove', onMove);
  stageEl.addEventListener('pointerup', onUp);
  stageEl.addEventListener('pointercancel', onUp);
  stageEl.addEventListener('touchstart', onTouch, { passive: false });
  stageEl.addEventListener('click', onClick);

  return () => {
    fig.destroy();
    link.remove();
  };
}

/** [r(s), total]: a polyline parametrised by arc length (so the curve's arrowhead sits halfway along it). */
function byArcLength(pts) {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = s[s.length - 1];
  const r = (t) => {
    if (t <= 0) return pts[0];
    if (t >= total) return pts[pts.length - 1];
    let lo = 0;
    let hi = s.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (s[mid] <= t) lo = mid;
      else hi = mid;
    }
    const u = (t - s[lo]) / (s[hi] - s[lo] || 1);
    return [pts[lo][0] + u * (pts[hi][0] - pts[lo][0]), pts[lo][1] + u * (pts[hi][1] - pts[lo][1])];
  };
  return [r, total];
}

/** V(x, y) = Σ k qᵢ / √((x − xᵢ)² + (y − yᵢ)²) with the numbers filled in. */
function potentialTex(charges) {
  const shift = (v, a) => (a === 0 ? v : `${v} ${a > 0 ? '-' : '+'} ${decTex(Math.abs(a), 4)}`);
  const sq = (v, a) => (a === 0 ? `${v}^2` : `(${shift(v, a)})^2`);
  const terms = charges
    .filter((c) => c.q !== 0)
    .map((c, i) => {
      const kq = K * c.q;
      const t = `\\frac{${decTex(Math.abs(kq), 4)}}{\\sqrt{${sq('x', c.x)} + ${sq('y', c.y)}}}`;
      return `${kq < 0 ? '-' : i ? '+' : ''} ${t}`;
    });
  return terms.length ? terms.join(' ') : '0';
}
