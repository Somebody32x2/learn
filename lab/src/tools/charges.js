/**
 * Point charges in the plane: up to six charges (typed, slid or dragged on the figure) or a preset. Draws the field
 * lines (RK4 from each charge, as many as its charge), the equipotentials labelled in volts, an optional direction
 * field, and a probe point with its E vector. The answer comes first: V at the probe in words, then E and the force on
 * a test charge there; "How it's worked out" adds up each charge's kq/r and kq r̂/r²; the configuration's potential
 * energy, net charge and dipole moment are collapsed below. Charges are red (+) and blue (−), as in the Physics 2
 * lectures (not the lab's usual blue = positive); the legend says so.
 *
 * Published: V (volts at the probe, null when the probe sits on a charge), Ex, Ey, E (N/C: components and magnitude,
 * null on a charge), angle (direction of E in degrees counter-clockwise from +x, 0–360, null when E = 0), Fx, Fy, F
 * (newtons on the test charge), q0 (test charge in the chosen unit), probe ([x, y] in metres), charges ([[q, x, y], …]
 * with q in the chosen unit), unit ('nC' | 'uC'), energy (U = Σ k qᵢqⱼ/rᵢⱼ in joules, null when two charges
 * coincide), netCharge (in the chosen unit), onCharge (boolean: the probe sits on a charge), error (message when an
 * input doesn't parse).
 */
import { C } from '../../../lectern/src/core/stage.js';
import { el } from '../../../lectern/src/core/dom.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, worked, legend, useCss, decTex } from '../ui.js';
import { read, fn, ExprError } from '../math/sym.js';
import { K, field, potential, energy, dipoleMoment, fieldLines, potentialLevels, fitView } from '../math/charges.js';

const MAX = 6;
// The plane fills the stage at equal scales: 920 × 575 px is a 1.6 : 1 window.
const PX = 480;
const PY = 300;
const PW = 900;
const PH = 550;
// unit → [coulombs, TeX unit, the unit as it reads in a label]
const UNITS = { nC: [1e-9, '\\text{nC}', 'nC'], uC: [1e-6, '\\mu\\text{C}', '$\\mu$C'] };
const qLabel = (i, unit) => `$q_{${i + 1}}$ (${UNITS[unit][2]})`;

const PRESETS = [
  { label: 'Dipole ($V = 0$ on the bisector)', charges: [[4, -2, 0], [-4, 2, 0]], probe: [0, 2] },
  { label: 'Single charge', charges: [[5, 0, 0]], probe: [2.5, 1.5] },
  { label: 'Two like charges ($\\vec E = 0$ midway)', charges: [[4, -2, 0], [4, 2, 0]], probe: [0, 1.5] },
  { label: 'Capacitor plates (uniform $\\vec E$)', charges: [[2, -1.2, -2], [2, -1.2, 0], [2, -1.2, 2], [-2, 1.2, -2], [-2, 1.2, 0], [-2, 1.2, 2]], probe: [0, 0.5] },
  { label: 'Quadrupole', charges: [[3, -1.5, -1.5], [-3, 1.5, -1.5], [3, 1.5, 1.5], [-3, -1.5, 1.5]], probe: [3, 0] },
  { label: 'Near a big opposite charge', charges: [[1, -2.5, 0], [-6, 1.5, 0]], probe: [-1, 1.5] },
  { label: 'Triangle', charges: [[3, 0, 2], [3, -1.8, -1.2], [-3, 1.8, -1.2]], probe: [0, 0] },
];

const fmt = (v) => String(Number(v.toFixed(3)));
const num = (x, d = 4) => decTex(x, d);
const vec = (v, d = 4) => `\\left\\langle ${num(v[0], d)},\\ ${num(v[1], d)} \\right\\rangle`;
const angleOf = (v) => {
  const a = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  return a < 0 ? a + 360 : a;
};
const deg = (v) => `${num(angleOf(v), 4)}^\\circ`;
/** The direction of v in words (+x to the right, +y up). */
const toward = (v) => ['to the right', 'up and to the right', 'straight up', 'up and to the left', 'to the left', 'down and to the left', 'straight down', 'down and to the right'][Math.round(angleOf(v) / 45) % 8];
const unitText = (t) => `\\,\\text{${t}}`;

export function render(page) {
  useCss('../../css/charges.css', import.meta.url);
  page.figure.classList.add('charges-fig');

  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'Point charges with their field lines and equipotentials' });
  const how = el('div');
  page.results.after(how);

  let rows = PRESETS[0].charges.map(([q, x, y]) => ({ q: String(q), x: String(x), y: String(y) }));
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
  form.hint('Each charge: its size (negative for $-$) and position in metres; "3/2" or "sqrt(2)" work too. Drag a charge or the probe on the figure, or tap the figure to move the probe there.');
  // The charge rows as one text field ("q, x, y; q, x, y"), hidden: it is what presets in lectures load and read.
  const chargesField = form.text('charges', { label: 'Charges as text' });
  chargesField.box.hidden = true;
  let synced = '';
  const serialize = () => rows.map((r) => `${r.q}, ${r.x}, ${r.y}`).join('; ');

  form.section('Probe $P$ and test charge');
  const pxField = form.slider('px', { label: 'Probe $x$ (m)', min: -8, max: 8, step: 0.05, value: 0 });
  const pyField = form.slider('py', { label: 'Probe $y$ (m)', min: -5, max: 5, step: 0.05, value: 2 });
  // f.want: the value a preset or a lecture asked for, before the slider's current range clamped it; refit uses it
  for (const f of [pxField, pyField]) {
    const set = f.set;
    f.want = NaN;
    f.set = (v) => {
      f.want = Number(v);
      set(v);
    };
    f.input.addEventListener('input', () => (f.want = NaN));
  }
  form.number('q0', { label: 'Test charge $q_0$ (same unit as the charges)', value: '1' });
  form.hint('Negative for a negative test charge, e.g. "-1".');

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
    ['What you see', 'Field lines run from the red ($+$) charges to the blue ($-$) ones and crowd where $\\vec E$ is strong; the equipotentials, labelled in volts, cross them at right angles. Each charge adds $kq/r$ to $V$ and $kq\\,\\hat r/r^2$ to $\\vec E$.'],
    ['Try', 'On the **Dipole**, drag $P$ along the vertical line between the charges: $V$ stays $0$ but $\\vec E$ does not. Then pick **Two like charges** and put $P$ midway: now $\\vec E = 0$ but $V \\ne 0$.'],
    ['Also try', 'Pick **Capacitor plates** and move $P$ between them: $\\vec E$ barely changes. Set $q_0 = -1$: the force flips against $\\vec E$.'],
  ]);

  buildRows();
  setProbe(PRESETS[0].probe);
  refit(true);
  form.fire();

  /** Rebuilds the rows from the text field when something other than the rows wrote it (a lecture loading a state). */
  function adoptText() {
    const text = chargesField.value;
    if (text === synced) return;
    const items = text.split(/[;\n]/).map((s) => s.trim()).filter(Boolean);
    const parsed = items.map((s) => (s.includes(',') ? s.split(',') : s.split(/\s+/)).map((t) => t.trim()));
    if (!parsed.length || parsed.length > MAX || parsed.some((p) => p.length !== 3 || p.some((t) => !t))) {
      throw new FieldError(`Charges: write 1 to ${MAX} charges as "q, x, y", separated by ";".`);
    }
    rows = parsed.map(([q, x, y]) => ({ q, x, y }));
    synced = text;
    buildRows();
    refit(true);
  }

  // ---------------------------------------------------------------- charge rows

  function pick(p) {
    rows = p.charges.map(([q, x, y]) => ({ q: String(q), x: String(x), y: String(y) }));
    buildRows();
    setProbe(p.probe);
    refit(true);
  }

  /** Fits the view to the charges (and the probe, when withProbe), then sets the probe sliders' ranges. */
  function refit(withProbe = false) {
    const pts = rows.map((r) => [evalText(r.x), evalText(r.y)]).filter((p) => p.every(Number.isFinite));
    const want = [pxField, pyField].map((f) => (Number.isFinite(f.want) ? f.want : f.value));
    if (withProbe) pts.push(want);
    view = fitView(pts.length ? pts : [[0, 0]], PW / PH);
    const [x0, x1, y0, y1] = view.range;
    const step = view.step / 20;
    [[pxField, x0, x1], [pyField, y0, y1]].forEach(([f, lo, hi], i) => {
      Object.assign(f.input, { min: lo, max: hi, step });
      f.set(Math.min(hi, Math.max(lo, want[i])));
      f.want = NaN;
    });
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
    adoptText();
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
      const out = (v, lo, hi) => Number.isFinite(v) && (v < lo || v > hi);
      if (out(pxField.want, x0, x1) || out(pyField.want, y0, y1)) refit(true);
      else if (charges.some((c) => c.x <= x0 || c.x >= x1 || c.y <= y0 || c.y >= y1)) refit();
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
      const msg = err instanceof FieldError ? err.message : `Can't compute this: ${err.message}`;
      results(page.results, [{ text: msg, tone: 'bad' }]);
      how.replaceChildren();
      page.publish({ error: msg });
      return;
    }
    synced = serialize();
    chargesField.set(synced);
    draw(st);
    keys(st);
    report(st);
    steps(st);
    publish(st);
  }

  function keys({ charges }) {
    const on = (name) => form.get(name);
    legend(page.figure, [
      charges.some((c) => c.q > 0) && { color: 'red', mark: 'dot', text: 'positive charge, red $+$ (as in the Physics 2 lectures)' },
      charges.some((c) => c.q < 0) && { color: 'blue', mark: 'dot', text: 'negative charge, blue $-$' },
      on('lines') && { color: 'ink', mark: 'line', text: 'field lines, from $+$ to $-$' },
      on('equip') && { color: 'red', mark: 'line', text: 'equipotential with $V > 0$ (volts on the curve)' },
      on('equip') && { color: 'blue', mark: 'line', text: 'equipotential with $V < 0$' },
      on('arrows') && { color: 'muted', mark: 'arrow', text: 'direction of $\\vec E$' },
      on('probeE') && { color: 'ink', mark: 'arrow', text: '$\\vec E$ at the probe $P$ (direction only)' },
    ]);
  }

  /** Each charge's share of V and E at the probe, then their sums. */
  function steps({ charges, probe, E, V, F, q0, scale, unitTex, onCharge }) {
    if (onCharge >= 0) return how.replaceChildren();
    const P = `(${fmt(probe[0])},\\ ${fmt(probe[1])})`;
    const items = charges.map((c, i) => {
      if (c.q === 0) return null;
      const r = Math.hypot(probe[0] - c.x, probe[1] - c.y);
      const Vi = potential([c], ...probe);
      const Ei = field([c], ...probe);
      return {
        title: `$q_{${i + 1}} = ${num(c.q / scale)}\\,${unitTex}$ at $(${fmt(c.x)},\\ ${fmt(c.y)})$, $r_{${i + 1}} = ${num(r)}$ m from $P$`,
        tex: `\\begin{aligned} V_{${i + 1}} &= \\frac{kq_{${i + 1}}}{r_{${i + 1}}} = ${num(Vi)}${unitText('V')} \\\\ \\vec E_{${i + 1}} &= \\frac{kq_{${i + 1}}}{r_{${i + 1}}^2}\\,\\hat r_{${i + 1}} = ${vec(Ei)}${unitText('N/C')} \\end{aligned}`,
      };
    });
    const Fm = Math.hypot(...F);
    worked(how, [
      { title: `Each charge on its own at $P = ${P}$, with $k = 8.99\\times 10^{9}\\ \\text{N m}^2/\\text{C}^2$`, text: '$\\hat r$ points from the charge to $P$: away from a positive charge, and $kq < 0$ turns $\\vec E$ toward a negative one.' },
      ...items,
      { title: 'Add them up: $V$ as numbers, $\\vec E$ as vectors', tex: `\\begin{aligned} V(P) &= ${num(V)}${unitText('V')} \\\\ \\vec E(P) &= ${vec(E)}${unitText('N/C')} \\end{aligned}`, tone: 'ok' },
      q0 !== 0 && { title: `The force on $q_0 = ${num(q0 / scale)}\\,${unitTex}$`, tex: `\\begin{aligned} \\vec F &= q_0\\vec E = ${vec(F)}${unitText('N')} \\\\ |\\vec F| &= ${num(Fm)}${unitText('N')} \\end{aligned}` },
    ]);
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
    const P = `P = (${fmt(probe[0])},\\ ${fmt(probe[1])})`;
    if (onCharge >= 0) {
      rows.push({ label: `V(P)`, value: '\\text{undefined}', big: true, tone: 'bad', note: `$P$ sits on $q_{${onCharge + 1}}$, where $V$ and $\\vec E$ blow up. Move the probe off the charge.` });
    } else {
      const Em = Math.hypot(...E);
      const Fm = Math.hypot(...F);
      const scaleV = charges.reduce((s, c) => s + Math.abs(potential([c], ...probe)), 0);
      const zeroV = Math.abs(V) <= 1e-9 * scaleV;
      const zeroE = Em <= 1e-9 * charges.reduce((s, c) => s + Math.hypot(...field([c], ...probe)), 0);
      const mixed = charges.some((c) => c.q > 0) && charges.some((c) => c.q < 0);
      const vWords = zeroV
        ? `zero at $${P}$: the positive and negative $kq/r$ terms cancel`
        : !mixed
          ? `${V > 0 ? 'positive' : 'negative'} at $${P}$, as it is everywhere: every charge here is ${V > 0 ? 'positive' : 'negative'}, so every $kq/r$ term is too`
          : `${V > 0 ? 'positive' : 'negative'} at $${P}$: the ${V > 0 ? 'positive' : 'negative'} charges' $kq/r$ terms outweigh the ${V > 0 ? 'negative' : 'positive'} ones here`;
      rows.push({ label: 'V(P)', value: `${zeroV ? '0' : num(V)}${unitText('V')}`, big: true, note: vWords });
      rows.push({
        text: zeroE
          ? `$\\vec E = \\vec 0$ at $P$: the charges' pushes and pulls cancel, so a test charge feels no force${zeroV ? '' : ', even though $V \\ne 0$'}.`
          : `$\\vec E$ at $P$ has strength $${num(Em)}\\ \\text{N/C}$ and points ${toward(E)} ($${deg(E)}$ from $+x$)${zeroV ? ', even though $V = 0$' : ''}. ${q0 === 0 ? 'With $q_0 = 0$ there is no force.' : `The test charge $q_0 = ${num(q0 / scale)}\\,${unitTex}$ is pushed ${q0 > 0 ? 'along' : 'against'} $\\vec E$ with $${num(Fm)}\\ \\text{N}$.`}`,
      });
      rows.push({ label: '\\vec E(P)', value: `${vec(E)}${unitText('N/C')}`, note: `$|\\vec E| = ${num(Em)}\\ \\text{N/C}$` });
      if (q0 !== 0) rows.push({ label: `\\vec F = q_0\\vec E`, value: `${vec(F)}${unitText('N')}`, note: `$|\\vec F| = ${num(Fm)}\\ \\text{N}$; $q_0 V(P) = ${num(q0 * V)}\\,\\text{J}$ is its potential energy at $P$` });
    }

    const conf = [];
    if (charges.length <= 6) conf.push({ label: 'V(x, y)', value: potentialTex(charges), note: '$k q_i$ in N m²/C, distances in metres' });
    if (charges.length > 1) {
      const coincide = !Number.isFinite(U);
      conf.push({
        label: 'U = \\sum_{i<j} \\dfrac{k q_i q_j}{r_{ij}}',
        value: coincide ? '\\text{undefined}' : `${num(U)}${unitText('J')}`,
        note: coincide ? 'two charges sit at the same point' : U < 0 ? 'negative: on balance the charges attract, so pulling them apart to infinity takes work' : U > 0 ? 'positive: assembling them from infinity took work against their repulsion' : 'the pairs cancel',
      });
    } else conf.push({ label: 'U', value: `0${unitText('J')}`, note: 'one charge alone has no pairs (its self-energy is not counted)' });
    const tiny = 1e-9 * Math.max(...charges.map((c) => Math.abs(c.q)), 1e-30);
    conf.push({ label: 'Q_{\\text{net}}', value: `${num(Q / scale)}\\,${unitTex}` });
    if (Math.abs(Q) > tiny) {
      const cx = charges.reduce((s, c) => s + c.q * c.x, 0) / Q;
      const cy = charges.reduce((s, c) => s + c.q * c.y, 0) / Q;
      conf.push({ text: `Far away the field looks like one charge $Q_{\\text{net}}$ at $(${num(cx, 3)},\\ ${num(cy, 3)})$, falling off like $1/r^2$.` });
    } else {
      conf.push({ label: '\\vec p = \\sum q_i \\vec r_i', value: `${vec(p)}${unitText('C')}\\cdot\\text{m}` });
      const pm = Math.hypot(...p);
      conf.push({ text: pm > tiny ? 'No net charge: far away this is a dipole, and $\\vec E$ falls off like $1/r^3$.' : 'No net charge and no dipole moment: far away the field falls off faster still (a quadrupole goes like $1/r^4$).' });
    }
    rows.push({ group: 'The whole configuration: potential, energy, net charge', rows: conf });
    results(page.results, rows);
  }

  function publish({ charges, parsed, probe, E, V, F, U, Q, q0, unit, scale, onCharge }) {
    const off = onCharge < 0;
    const Em = Math.hypot(...E);
    page.publish({
      V: off ? V : null,
      Ex: off ? E[0] : null,
      Ey: off ? E[1] : null,
      E: off ? Em : null,
      angle: off && Em > 0 ? angleOf(E) : null,
      Fx: off ? F[0] : null,
      Fy: off ? F[1] : null,
      F: off ? Math.hypot(...F) : null,
      q0: q0 / scale,
      probe: [...probe],
      charges: parsed.map((c) => [c.q, c.x, c.y]),
      unit,
      energy: charges.length > 1 ? (Number.isFinite(U) ? U : null) : 0,
      netCharge: Q / scale,
      onCharge: !off,
    });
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
