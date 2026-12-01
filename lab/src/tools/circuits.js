/**
 * RC, RL, LC and RLC circuits: flip a switch and watch the transient, or drive the series circuit with an AC source
 * and tune it through resonance. The figure is a schematic with the charges drifting along the current, live
 * readouts at the chosen time, and either a plot of the chosen quantities against t (with τ, the 63 % / 37 % levels
 * and the decay envelope marked) or a resonance curve beside a phasor diagram. Closed forms: math/circuits.js.
 */
import { el, svg } from '../../../lectern/src/core/dom.js';
import { C } from '../../../lectern/src/core/stage.js';
import { inlineMath } from '../../../lectern/src/core/mobject.js';
import { Form, Figure, FieldError, results, explain, decTex } from '../ui.js';
import { niceStep } from '../figs.js';
import { transient, ac, siScale, parts } from '../math/circuits.js';

// ---------------------------------------------------------------- inputs

/** Field name → SI factor (the fields take Ω, μF, mH, V, Hz). */
const UNIT = { R: 1, C: 1e-6, L: 1e-3, V0: 1, f: 1 };
const NAMES = { R: 'The resistance', C: 'The capacitance', L: 'The inductance', V0: 'The voltage', f: 'The frequency' };

/** name, label, default, log-slider range (field units). */
const COMPONENTS = {
  R: ['Resistance $R$ ($\\Omega$)', '1000', 0.1, 1e5],
  C: ['Capacitance $C$ ($\\mu$F)', '100', 1e-4, 1e4],
  L: ['Inductance $L$ (mH)', '100', 1e-2, 1e4],
  V0: ['EMF $\\mathcal E$ (V)', '12', 0.1, 1000],
  f: ['Frequency $f$ (Hz)', '150', 1, 1e7],
};

const step = (type, sw, vals, view = 'V') => ({ mode: 'step', type, sw, view, zoom: 0, t: 0.3, ...vals });
const drive = (type, vals) => ({ mode: 'ac', type, t: 0.1, ...vals });
const PRESETS = [
  { label: 'RC charging', values: step('RC', 'charge', { R: '1000', C: '100', V0: '12' }) },
  { label: 'RC discharge', values: step('RC', 'discharge', { R: '1000', C: '100', V0: '12' }) },
  { label: 'RL switch-on', values: step('RL', 'charge', { R: '10', L: '500', V0: '12' }, 'I') },
  { label: 'RL switch-off', values: step('RL', 'discharge', { R: '10', L: '500', V0: '12' }) },
  { label: 'LC oscillator', values: step('LC', 'discharge', { L: '100', C: '10', V0: '5' }, 'E') },
  { label: 'RLC ringing', values: step('RLC', 'discharge', { R: '40', L: '100', C: '10', V0: '10' }) },
  { label: 'Critically damped', values: step('RLC', 'discharge', { R: '200', L: '100', C: '10', V0: '10' }) },
  { label: 'Overdamped', values: step('RLC', 'discharge', { R: '800', L: '100', C: '10', V0: '10' }) },
  { label: 'Series resonance (AC)', values: drive('RLC', { R: '20', L: '100', C: '10', V0: '10', f: '150' }) },
  { label: 'AM radio tuner (AC)', values: drive('RLC', { R: '10', L: '0.25', C: '0.000365', V0: '1', f: '530000' }) },
  { label: 'RC filter (AC)', values: drive('RC', { R: '1000', C: '0.159', V0: '5', f: '400' }) },
];

const NOTES = {
  step: [
    ['Reading the figure', 'Drag the time slider or press Play. The dot on each curve, the readouts and the charges drifting round the circuit all follow $t$; the orange arrows point along the current. At every instant $\\mathcal E = V_R + V_L + V_C$ (Kirchhoff\u2019s loop rule).'],
    ['Time constants', 'In $RC$ and $RL$ circuits every quantity is $A + Be^{-t/\\tau}$: one $\\tau$ (dashed) covers $63\\%$ of the way to the final value, leaving $37\\%$, and $5\\tau$ covers $99.3\\%$. In $RLC$ the ringing dies inside the dashed envelope $e^{-t/\\tau}$ with $\\tau = 2L/R$.'],
    ['Damping', 'Below $R_c = 2\\sqrt{L/C}$ the charge overshoots and rings at $\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}$; at $R_c$ it settles fastest without overshooting; above it, it creeps. Show Energy to watch the stored energy slosh between $C$ and $L$ while $R$ turns it into heat.'],
  ],
  ac: [
    ['Resonance', 'The current amplitude $I_0 = \\mathcal E_0/|Z|$ peaks where $X_L = X_C$, at $f_0 = 1/(2\\pi\\sqrt{LC})$. The shaded band is where the power is at least half its peak; its width $\\Delta f = R/(2\\pi L)$ shrinks with $R$, so the peak sharpens as $Q$ grows.'],
    ['Phasors', 'Each arrow turns at $\\omega = 2\\pi f$ and its horizontal shadow is the instantaneous value. $V_R$ is in step with $I$, $V_L$ leads it by $90^\\circ$ and $V_C$ trails it by $90^\\circ$; the dashed segment $V_L + V_C$ added to $V_R$ gives the source $\\mathcal E$.'],
    ['Try', 'Tune to $f_0$: $V_L$ and $V_C$ cancel, $\\varphi = 0$, and each can be $Q$ times bigger than the source. The AM radio preset picks one station out of the band this way; nudge $C$ (the tuning knob) and the peak slides away.'],
  ],
};

// ---------------------------------------------------------------- formatting

const pfx = (p) => (p === 'μ' ? '\\mu ' : p);
const num = (x, d = 3) => {
  if (!Number.isFinite(x)) return x > 0 ? '\\infty' : x < 0 ? '-\\infty' : '?';
  const v = Number(x.toPrecision(d));
  return Math.abs(v) < 5e-4 ? '0' : String(v);
};
/** A quantity with its own SI prefix: 0.0123 A → 12.3 mA. */
function qty(x, unit, d = 4) {
  if (!Number.isFinite(x)) return '\\infty';
  if (Math.abs(x) < 1e-18) return `0\\,\\mathrm{${unit}}`;
  const { k, prefix } = siScale(x);
  return `${num(x * k, d)}\\,\\mathrm{${pfx(prefix)}${unit}}`;
}
/** Field text for a number (no exponent notation, which the parser would read as e·…). */
function fieldText(v, digits) {
  const s = String(Number(v.toPrecision(digits)));
  return s.includes('e') ? v.toFixed(12).replace(/\.?0+$/, '') : s;
}
const deg = (rad) => `${num((rad * 180) / Math.PI, 3)}^\\circ`;

function tickText(v, stepSize) {
  const dec = Math.max(0, -Math.floor(Math.log10(stepSize) + 1e-9));
  const s = Math.abs(v) < stepSize * 1e-6 ? '0' : v.toFixed(dec);
  return s.replace('-', '\u2212');
}
const ticks = (a, b, d) => {
  const out = [];
  for (let i = Math.ceil(a / d - 1e-9); i * d <= b + d * 1e-9; i++) out.push(i * d);
  return out;
};

// ---------------------------------------------------------------- tool

export function render(page) {
  const link = el('link', { rel: 'stylesheet', href: 'css/circuits.css' });
  document.head.append(link);
  const form = new Form(page.controls, { onChange: update });
  const fig = new Figure(page.figure, { label: 'The circuit, its current, and plots of what it does' });

  form.presets('Presets', PRESETS);
  form.section('Circuit');
  form.choice('mode', { label: 'Experiment', options: [['step', 'Flip a switch'], ['ac', 'AC source']], value: 'step' });
  form.choice('type', { label: 'Components in series', options: [['RC', '$RC$'], ['RL', '$RL$'], ['LC', '$LC$'], ['RLC', '$RLC$']], value: 'RC' });
  form.choice('sw', { label: 'Switch at $t = 0$', options: [['charge', 'Charging'], ['discharge', 'Discharging']], value: 'charge' });
  const swHint = el('p', { class: 'lab-form-hint' });
  form.host.append(swHint);

  form.section('Components');
  const sliders = {};
  const component = (name) => {
    const [label, value, lo, hi] = COMPONENTS[name];
    const f = form.number(name, { label, value });
    const s = form.slider(`${name}-log`, { label: '', min: Math.log10(lo), max: Math.log10(hi), step: 0.005, value: Math.log10(Number(value)), fmt: () => '' });
    s.box.classList.add('ckt-log');
    s.input.setAttribute('aria-label', `${NAMES[name]}, logarithmic slider`);
    f.box.insertBefore(s.box, f.preview);
    s.input.addEventListener('input', () => form.set({ [name]: fieldText(10 ** s.value, 3) }));
    sliders[name] = { f, s, lo, hi };
  };
  const chipRow = (label, items) => {
    const buttons = items.map(([text, onClick]) => {
      const b = el('button', { type: 'button', class: 'lab-chip', html: inlineMath(text) });
      b.addEventListener('click', onClick);
      return b;
    });
    const label_ = el('span', { class: 'lab-label', html: inlineMath(label) });
    const box = el('div', { class: 'lab-field' }, label_, el('div', { class: 'lab-chips', role: 'group' }, ...buttons));
    form.host.append(box);
    return { box, buttons, label: label_ };
  };
  const si = (name) => form.get(name) * UNIT[name];

  component('R');
  component('C');
  component('L');
  const damp = chipRow(
    'Set $R$ against $R_c = 2\\sqrt{L/C}$',
    [
      ['Ringing ($R_c/5$)', 0.2, 3],
      ['Critical ($R_c$)', 1, 12],
      ['Overdamped ($4R_c$)', 4, 3],
    ].map(([text, k, digits]) => [
      text,
      () => {
        try {
          const Rc = 2 * Math.sqrt(si('L') / si('C'));
          form.set({ R: fieldText(k * Rc, digits) });
        } catch {
          /* the form reports the bad field */
        }
        form.fire();
      },
    ]),
  );
  component('V0');
  component('f');
  const tune = chipRow('Frequency', [
    [
      'Tune to $f_0$',
      () => {
        try {
          const L = si('L');
          const Cv = si('C');
          const R = form.get('type').includes('R') ? si('R') : 0;
          const f = form.get('type') === 'RC' ? 1 / (2 * Math.PI * R * Cv) : form.get('type') === 'RL' ? R / (2 * Math.PI * L) : 1 / (2 * Math.PI * Math.sqrt(L * Cv));
          form.set({ f: fieldText(f, 10) });
        } catch {
          /* the form reports the bad field */
        }
        form.fire();
      },
    ],
  ]);
  const v0Label = sliders.V0.f.box.querySelector('label');

  let cur = null; // the state last drawn
  let lastKey = null;
  let live = null; // { setTime(p) } from the figure
  let tpos = 0.3;
  let notesFor = null;
  let raf = 0;
  let lastNow = 0;
  form.section('Plot');
  form.choice('view', { label: 'Show', options: [['V', 'Voltages'], ['I', 'Current'], ['q', 'Charge'], ['E', 'Energy']], value: 'V' });
  const tS = form.slider('t', { label: 'Time', min: 0, max: 1, step: 0.001, value: 0.3, fmt: (p) => timeTex(p) });
  const play = el('button', { type: 'button', class: 'lab-chip ckt-play', 'aria-pressed': 'false', text: 'Play' });
  tS.box.append(play);
  form.slider('zoom', { label: 'Time window', min: -2, max: 2, step: 0.1, value: 0, fmt: (z) => `\\times ${Number((2 ** z).toPrecision(2))}` });


  play.addEventListener('click', () => (raf ? stop() : start()));
  form.fire();

  function timeTex(p) {
    if (!cur) return '0';
    if (cur.mode === 'ac') return `\\omega t = ${Math.round(p * 360)}^\\circ`;
    const { k, prefix } = siScale(cur.tmax);
    return `t = ${num(p * cur.tmax * k)}\\,\\mathrm{${pfx(prefix)}s}`;
  }

  function syncFields() {
    const mode = form.get('mode');
    const type = form.get('type');
    const sw = form.get('sw');
    const { hasR, hasL, hasC } = parts(type);
    const stepMode = mode === 'step';
    form.show('sw', stepMode);
    form.show('R', hasR);
    form.show('C', hasC);
    form.show('L', hasL);
    form.show('f', !stepMode);
    form.show('view', stepMode);
    form.show('zoom', stepMode);
    swHint.hidden = false;
    damp.box.hidden = !(stepMode && type === 'RLC');
    tune.box.hidden = stepMode || !(hasL && hasC) && !hasR;
    tune.buttons[0].innerHTML = inlineMath(hasL && hasC ? 'Tune to resonance $f_0$' : 'Set $f$ to the corner $f_c$');
    v0Label.innerHTML = inlineMath(!stepMode ? 'Amplitude $\\mathcal E_0$ (V)' : sw === 'charge' ? 'EMF $\\mathcal E$ (V)' : type === 'RL' ? 'EMF before the switch, $V_0$ (V)' : 'Starting voltage on $C$, $V_0$ (V)');
    swHint.innerHTML = inlineMath(
      !stepMode
        ? 'The source is $\\mathcal E(t) = \\mathcal E_0\\cos(2\\pi f t)$; the figure shows the steady state, long after it was switched on.'
        : sw === 'charge'
          ? 'At $t = 0$ the switch connects the source; nothing is stored before.'
          : type === 'RL'
            ? 'At $t = 0$ the switch cuts the source out of the loop; the inductor starts with the current $V_0/R$.'
            : 'At $t = 0$ the switch cuts the source out of the loop; the capacitor starts charged to $V_0$.',
    );
    for (const { f, s, lo, hi } of Object.values(sliders)) {
      if (f.box.hidden || !f.parsed) continue;
      try {
        const v = form.get(f.name);
        if (v > 0) s.set(Math.log10(Math.min(hi, Math.max(lo, v))));
      } catch {
        /* reported by compute() */
      }
    }
  }

  function compute() {
    const mode = form.get('mode');
    const type = form.get('type');
    const sw = form.get('sw');
    const { hasR, hasL, hasC } = parts(type);
    const v = {};
    const names = ['V0', hasR && 'R', hasL && 'L', hasC && 'C', mode === 'ac' && 'f'].filter(Boolean);
    for (const n of names) {
      v[n] = si(n);
      if (!(v[n] > 0)) throw new FieldError(`${NAMES[n]} must be positive.`);
    }
    const view = form.get('view');
    const zoom = form.get('zoom');
    const key = JSON.stringify([mode, type, sw, view, zoom, v, form.paramValues()]);
    if (mode === 'ac') return { key, mode, type, a: ac({ type, ...v }) };
    const m = transient({ type, ...v, charging: sw === 'charge' });
    return { key, mode, type, sw, view, m, tmax: m.window * 2 ** zoom };
  }

  function update() {
    syncFields();
    let st;
    try {
      st = compute();
    } catch (err) {
      if (!(err instanceof FieldError)) console.error(err);
      lastKey = null;
      results(page.results, [{ text: err instanceof FieldError ? err.message : `Can\u2019t compute this: ${err.message}`, tone: 'bad' }]);
      return;
    }
    tpos = form.get('t');
    if (st.key !== lastKey || !live) {
      cur = st;
      lastKey = st.key;
      live = fig.build((s) => ({ spaces: [], live: st.mode === 'ac' ? acFigure(s, st) : stepFigure(s, st) })).live ?? null;
      results(page.results, st.mode === 'ac' ? acRows(st.a) : stepRows(st.m));
      if (notesFor !== st.mode) explain(page.notes, NOTES[(notesFor = st.mode)]);
      tS.set(tS.value);
    }
    live?.setTime(tpos);
  }

  function start() {
    if (!live) return;
    if (cur.mode === 'step' && tpos >= 0.999) tpos = 0;
    lastNow = performance.now();
    raf = requestAnimationFrame(tick);
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
  }
  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    play.textContent = 'Play';
    play.setAttribute('aria-pressed', 'false');
  }
  function tick(now) {
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    const periodic = cur?.mode === 'ac';
    tpos += dt / (periodic ? 3 : 6);
    if (periodic) tpos %= 1;
    else tpos = Math.min(1, tpos);
    tS.set(tpos);
    live?.setTime(tpos);
    if (!periodic && tpos >= 1) stop();
    else raf = requestAnimationFrame(tick);
  }

  return () => {
    stop();
    fig.destroy();
    link.remove();
  };
}

// ---------------------------------------------------------------- schematic

const SX0 = 70;
const SX1 = 420;
const SY0 = 55;
const SY1 = 165;
const SYM = 110;
const RX = 300;
const CX = 290;
const PIVOT = [185, SY0];
const CONTACT_A = [120, SY0];
const CONTACT_B = [140, 95];

/**
 * The series loop (stage px): source on the left, R on top, L on the right, C at the bottom, and for a switched
 * circuit a two-way switch at the top left choosing the source or the bypass wire. Returns setFlow(I, Iref, shift):
 * current arrows (direction and size) and charges moved `shift` px along the loop.
 */
function schematic(s, { mode, type, sw }) {
  const { hasR, hasL, hasC } = parts(type);
  const isAC = mode === 'ac';
  const g = svg('g', { style: { fill: 'none', stroke: C.ink, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } });
  const poly = (pts, style) => g.append(svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), style }));
  const path = (d, style) => g.append(svg('path', { d, style }));
  const label = (tex, x, y, color, anchor = [0.5, 0.5]) => s.tex(tex, { x, y, size: 30, color, anchor });

  // top: switch (or corner) to the right wire, with R
  const xs = isAC ? SX0 : PIVOT[0];
  if (hasR) {
    poly([[xs, SY0], [RX - 38, SY0]]);
    const zig = [[RX - 38, SY0]];
    for (let i = 0; i < 6; i++) zig.push([RX - 38 + ((i + 0.5) * 76) / 6, SY0 + (i % 2 ? 11 : -11)]);
    zig.push([RX + 38, SY0]);
    poly(zig, { stroke: C.teal, strokeWidth: 3.5 });
    poly([[RX + 38, SY0], [SX1, SY0]]);
    label('R', RX, 22, C.teal);
  } else poly([[xs, SY0], [SX1, SY0]]);
  // right: L
  if (hasL) {
    poly([[SX1, SY0], [SX1, SYM - 36]]);
    path(`M ${SX1} ${SYM - 36} a 9 9 0 0 1 0 18 a 9 9 0 0 1 0 18 a 9 9 0 0 1 0 18 a 9 9 0 0 1 0 18`, { stroke: C.purple, strokeWidth: 3.5 });
    poly([[SX1, SYM + 36], [SX1, SY1]]);
    label('L', SX1 + 26, SYM, C.purple, [0, 0.5]);
  } else poly([[SX1, SY0], [SX1, SY1]]);
  // bottom: C
  if (hasC) {
    poly([[SX1, SY1], [CX + 8, SY1]]);
    poly([[CX + 8, SY1 - 18], [CX + 8, SY1 + 18]], { stroke: C.blue, strokeWidth: 4 });
    poly([[CX - 8, SY1 - 18], [CX - 8, SY1 + 18]], { stroke: C.blue, strokeWidth: 4 });
    poly([[CX - 8, SY1], [SX0, SY1]]);
    label('C', CX, SY1 + 40, C.blue);
  } else poly([[SX1, SY1], [SX0, SY1]]);
  // left: the source, and the switch
  const gap = isAC ? 22 : 7;
  poly([[SX0, SY1], [SX0, SYM + gap]]);
  if (isAC) {
    poly([[SX0, SYM - gap], [SX0, SY0]]);
    g.append(svg('circle', { cx: SX0, cy: SYM, r: 22, style: { fill: C.bg } }));
    path(`M ${SX0 - 12} ${SYM} C ${SX0 - 8} ${SYM - 14} ${SX0 - 4} ${SYM - 14} ${SX0} ${SYM} C ${SX0 + 4} ${SYM + 14} ${SX0 + 8} ${SYM + 14} ${SX0 + 12} ${SYM}`, { strokeWidth: 2.5 });
  } else {
    poly([[SX0, SYM - gap], [SX0, SY0], [CONTACT_A[0] - 5, SY0]]);
    poly([[SX0 - 20, SYM - 7], [SX0 + 20, SYM - 7]]);
    poly([[SX0 - 11, SYM + 7], [SX0 + 11, SYM + 7]], { strokeWidth: 6 });
    poly([[CONTACT_B[0], SY1], [CONTACT_B[0], CONTACT_B[1] + 5]]);
    g.append(svg('circle', { cx: CONTACT_B[0], cy: SY1, r: 4.5, style: { fill: C.ink, stroke: 'none' } }));
    const to = sw === 'charge' ? CONTACT_A : CONTACT_B;
    poly([PIVOT, to], { strokeWidth: 3.5 });
    for (const [cx, cy] of [CONTACT_A, CONTACT_B]) g.append(svg('circle', { cx, cy, r: 5, style: { fill: C.bg, strokeWidth: 2.5 } }));
    g.append(svg('circle', { cx: PIVOT[0], cy: PIVOT[1], r: 5.5, style: { fill: C.ink, stroke: 'none' } }));
  }
  label('\\mathcal E', SX0 - 30, SYM, C.ink, [1, 0.5]);

  // the path positive current takes (clockwise: up through the source, along the top, down, back along the bottom)
  const loop = isAC
    ? [[SX0, SY1], [SX0, SY0], [SX1, SY0], [SX1, SY1], [SX0, SY1]]
    : sw === 'charge'
      ? [[SX0, SY1], [SX0, SY0], CONTACT_A, PIVOT, [SX1, SY0], [SX1, SY1], [SX0, SY1]]
      : [[CONTACT_B[0], SY1], CONTACT_B, PIVOT, [SX1, SY0], [SX1, SY1], [CONTACT_B[0], SY1]];
  const cum = [0];
  for (let i = 1; i < loop.length; i++) cum.push(cum[i - 1] + Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (d) => {
    let i = 1;
    while (i < cum.length - 1 && cum[i] < d) i++;
    const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
    return [loop[i - 1][0] + u * (loop[i][0] - loop[i - 1][0]), loop[i - 1][1] + u * (loop[i][1] - loop[i - 1][1])];
  };
  const hidden = ([x, y]) => (hasC && Math.abs(y - SY1) < 1 && Math.abs(x - CX) < 11) || (Math.abs(x - SX0) < 1 && Math.abs(y - SYM) < gap + 3);

  const flow = svg('g', { style: { stroke: 'none', fill: C.orange } });
  const dots = Array.from({ length: 18 }, () => {
    const d = svg('circle', { r: 4.5, style: { opacity: 0.8 } });
    flow.append(d);
    return d;
  });
  const arrows = [
    { x: 366, y: SY0, deg: 0 },
    { x: 215, y: SY1, deg: 180 },
  ].map((a) => {
    a.el = svg('path', { d: 'M -10 -9 L 10 0 L -10 9 Z' });
    flow.append(a.el);
    return a;
  });
  g.append(flow);
  s.svgMob(g, { x: 0, y: 0 });
  const Ilabel = label('I', 366, 22, C.orange);

  return {
    total,
    setFlow(I, Iref, shift) {
      const r = Iref > 0 && Number.isFinite(I) ? Math.abs(I) / Iref : 0;
      const on = r >= 0.01;
      for (const a of arrows) {
        a.el.style.visibility = on ? '' : 'hidden';
        a.el.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${a.deg + (I < 0 ? 180 : 0)}) scale(${0.7 + 0.5 * Math.min(1, r)})`);
      }
      Ilabel.set({ opacity: on ? 1 : 0 });
      const sh = Number.isFinite(shift) ? shift : 0;
      dots.forEach((d, i) => {
        const p = at(((((i * total) / dots.length + sh) % total) + total) % total);
        d.setAttribute('cx', p[0].toFixed(1));
        d.setAttribute('cy', p[1].toFixed(1));
        d.style.visibility = hidden(p) ? 'hidden' : '';
      });
    },
  };
}

// ---------------------------------------------------------------- plot frame and readouts

/** Grid, frame and tick labels for a plot panel at box (stage px) over range; drawn before the panel so it sits under it. */
function frame(s, box, [x0, x1, y0, y1], { xName, yName }) {
  const X = (x) => box.left + ((x - x0) / (x1 - x0)) * box.w;
  const Y = (y) => box.top + ((y1 - y) / (y1 - y0)) * box.h;
  const g = svg('g', { style: { stroke: C.line, strokeWidth: 1.5, fill: 'none' } });
  const xd = niceStep(x1 - x0, box.w > 600 ? 6 : 4);
  const yd = niceStep(y1 - y0, 4);
  for (const x of ticks(x0, x1, xd)) {
    g.append(svg('line', { x1: X(x), y1: box.top, x2: X(x), y2: box.top + box.h }));
    s.text(tickText(x, xd), { x: X(x), y: box.top + box.h + 24, size: 28, color: C.muted });
  }
  for (const y of ticks(y0, y1, yd)) {
    g.append(svg('line', { x1: box.left, y1: Y(y), x2: box.left + box.w, y2: Y(y) }));
    s.text(tickText(y, yd), { x: box.left - 12, y: Y(y), size: 28, color: C.muted, anchor: [1, 0.5] });
  }
  g.append(svg('rect', { x: box.left, y: box.top, width: box.w, height: box.h }));
  s.svgMob(g, { x: 0, y: 0 });
  s.tex(xName, { x: box.left + box.w, y: box.top + box.h + 60, size: 28, color: C.muted, anchor: [1, 0.5] });
  s.tex(yName, { x: box.left - 12, y: box.top - 26, size: 28, color: C.muted, anchor: [1, 0.5] });
  const marks = [];
  /** A label above the panel at x (skipped when it would crowd one already there). */
  const top = (x, tex) => {
    const px = X(x);
    if (px < box.left - 1 || px > box.left + box.w + 1 || marks.some((m) => Math.abs(m - px) < 50)) return false;
    marks.push(px);
    s.tex(tex, { x: px, y: box.top - 26, size: 30, color: C.muted });
    return true;
  };
  return { X, Y, top };
}

/** Live TeX readouts in two columns at the top right. */
function readouts(s, n) {
  return Array.from({ length: n }, (_, i) => s.tex('', { x: [480, 714][i % 2], y: 36 + 52 * Math.floor(i / 2), size: 30, anchor: [0, 0.5] }));
}

// ---------------------------------------------------------------- transient figure

const UNITS = { V: 'V', I: 'A', q: 'C', E: 'J' };

function curvesFor(view, m) {
  if (view === 'V')
    return [
      m.hasC && { key: 'VC', sym: 'V_C', color: C.blue },
      m.hasR && { key: 'VR', sym: 'V_R', color: C.teal },
      m.hasL && { key: 'VL', sym: 'V_L', color: C.purple },
      m.charging && { key: 'E', sym: '\\mathcal E', color: C.ink, dash: true },
    ].filter(Boolean);
  if (view === 'I') return [{ key: 'I', sym: 'I', color: C.orange }];
  if (view === 'q') return [{ key: 'q', sym: 'q', color: m.hasC ? C.blue : C.orange }];
  return [
    m.hasC && { key: 'UC', sym: 'U_C', color: C.blue },
    m.hasL && { key: 'UL', sym: 'U_L', color: C.purple },
    m.hasR && { key: 'heat', sym: '\\text{heat}', color: C.teal },
    { key: 'total', sym: '\\text{total}', color: C.ink, dash: true },
  ].filter(Boolean);
}

function stepFigure(s, st) {
  const { m, tmax, view } = st;
  const sch = schematic(s, st);
  const { k: kt, prefix: tp } = siScale(tmax);
  const T = tmax * kt;
  const curves = curvesFor(view, m);

  // sample once for the ranges, the current's size and how far the charges move
  const N = 240;
  let lo = 0;
  let hi = 0;
  let Imax = 0;
  let dqMax = 0;
  const q0 = m.at(0).q;
  for (let i = 0; i <= N; i++) {
    const sv = m.at((tmax * i) / N);
    for (const c of curves) {
      const y = sv[c.key];
      if (Number.isFinite(y)) {
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    }
    Imax = Math.max(Imax, Math.abs(sv.I));
    dqMax = Math.max(dqMax, Math.abs(sv.q - q0));
  }
  const { k: ky, prefix: yp } = siScale(Math.max(Math.abs(lo), Math.abs(hi)));
  const iScale = siScale(Imax);
  let [Y0, Y1] = [lo * ky, hi * ky];
  if (Y1 - Y0 < 1e-9) [Y0, Y1] = [-1, 1];
  const pad = 0.08 * (Y1 - Y0);
  Y0 -= Y0 < 0 ? pad : 0.02 * (Y1 - Y0);
  Y1 += pad;

  const box = { left: 125, top: 267, w: 790, h: 250 };
  const fr = frame(s, box, [0, T, Y0, Y1], { xName: `t\\ (\\mathrm{${pfx(tp)}s})`, yName: `\\mathrm{${pfx(yp)}${UNITS[view]}}` });
  const ax = s.axes({ x: box.left + box.w / 2, y: box.top + box.h / 2, width: box.w, height: box.h, range: [0, T, Y0, Y1], labels: false });
  const val = (key) => (x) => m.at(x / kt)[key] * ky;

  // time constants: τ (and its multiples), or the period of an undamped circuit
  const dashed = (x, strong) => ax.line({ a: 1, b: 0, c: x }, { color: strong ? C.muted : C.line, width: strong ? 2.5 : 2, dash: true });
  const multiples = (value, sym) => {
    const d = value * kt;
    if (!(d > 0) || d > T * 1.0001) return;
    if (fr.top(d, sym)) dashed(d, true);
    if ((d / T) * box.w < 70) return;
    for (let n = 2; n * d <= T * 1.0001 && n <= 12; n++) if (fr.top(n * d, `${n}${sym}`)) dashed(n * d, false);
  };
  if (Number.isFinite(m.tau)) multiples(m.tau, '\\tau');
  else if (m.period) multiples(m.period, 'T');
  if (m.damping === 'underdamped' && m.period) {
    const d = m.period * kt;
    if (d <= T) fr.top(d, 'T_d');
  }
  if (view !== 'E') {
    const tau = m.tau * kt;
    if (m.order === 1 && tau <= T) {
      // each exponential curve at t = τ: 63 % of the way up, or 37 % of the way down
      for (const c of curves) {
        if (!(c.key in m.final)) continue;
        const start = m.at(0)[c.key];
        const end = m.final[c.key];
        if (Math.abs(start - end) < 1e-9 * (Math.abs(start) + Math.abs(end))) continue;
        const yt = m.at(m.tau)[c.key] * ky;
        level(c.color, tau, yt, Math.abs(end) > Math.abs(start) ? '63\\%' : '37\\%');
      }
    }
    if (m.damping === 'underdamped' && curves[0]) {
      // the decay envelope of the first curve, and where it has fallen to 37 % at t = τ
      const c = curves[0];
      const env = m.envelope(c.key);
      if (env && env.amp > 0) {
        for (const sg of [1, -1]) ax.graph((x) => (env.center + sg * env.amp * Math.exp(-env.alpha * (x / kt))) * ky, { color: c.color, width: 2, dash: true, opacity: 0.7, n: 160 });
        if (tau <= T) level(c.color, tau, (env.center + env.amp / Math.E) * ky, '37\\%');
      }
    }
  }
  function level(color, x, y, text) {
    ax.graph(() => y, { domain: [0, x], color, width: 2, dash: true, n: 2 });
    ax.point([x, y], { color, r: 6 });
    const mid = (Y0 + Y1) / 2;
    ax.label([0, y], text, { size: 28, color, anchor: y > mid ? [0, 0] : [0, 1], offset: [8, y > mid ? 6 : -6] });
  }

  for (const c of curves) ax.graph(val(c.key), { color: c.color, width: c.dash ? 3 : 4, dash: c.dash, n: 320 });
  const marker = ax.marker(0, { color: C.muted, width: 2.5 });
  const pts = curves.map((c) => ax.point([0, 0], { color: c.color, r: 7 }));

  // readouts: t and I, then what the plot shows
  const items = [{ sym: 't', color: C.ink, get: (sv, t) => t, k: kt, p: tp, unit: 's' }];
  if (view !== 'I') items.push({ sym: 'I', color: C.orange, get: (sv) => sv.I, k: iScale.k, p: iScale.prefix, unit: 'A' });
  for (const c of curves) items.push({ sym: c.sym, color: c.color, get: (sv) => sv[c.key], k: ky, p: yp, unit: UNITS[view] });
  const rd = readouts(s, items.length);
  items.forEach((it, i) => (rd[i].node.style.color = it.color));
  const kq = dqMax > 0 ? (0.6 * sch.total) / dqMax : 0;

  return {
    setTime(p) {
      const t = p * tmax;
      const sv = m.at(t);
      marker.xv = t * kt;
      marker.redraw();
      pts.forEach((pt, i) => {
        pt.coords = [t * kt, sv[curves[i].key] * ky];
        pt.redraw();
      });
      items.forEach((it, i) => rd[i].setTex(`${it.sym} = ${num(it.get(sv, t) * it.k)}\\,\\mathrm{${pfx(it.p)}${it.unit}}`));
      sch.setFlow(sv.I, Imax, kq * (sv.q - q0));
    },
  };
}

// ---------------------------------------------------------------- AC figure

function acFigure(s, st) {
  const { a } = st;
  const sch = schematic(s, st);
  const infinite = !Number.isFinite(a.I0) || a.Z < 1e-9 * (a.Z0 ?? 1);

  // the frequency range: around f0 (wide enough to show the band), or out to 4 f_c
  let lo;
  let hi;
  if (a.f0) {
    const w = a.hasR ? Math.min(a.f0, Math.max(4 * a.bandwidth, 0.12 * a.f0)) : a.f0;
    lo = a.f0 - w;
    hi = a.f0 + w;
  } else {
    lo = 0;
    hi = 4 * a.fc;
  }
  if (a.f > hi) hi = a.f * 1.08;
  if (a.f < lo) lo = a.f - 0.08 * (hi - a.f);
  if (lo < 0.25 * hi) lo = 0;
  const { k: kf, prefix: fp } = siScale(hi);
  const F = (f) => f * kf;
  const ref = a.f0 ? (a.hasR ? a.peak : (4 * a.V0) / a.Z0) : a.V0 / a.R;
  const { k: ky, prefix: yp } = siScale(ref * 1.12);
  const Y1 = ref * 1.12 * ky;

  const box = { left: 100, top: 267, w: 400, h: 250 };
  const fr = frame(s, box, [F(lo), F(hi), 0, Y1], { xName: `f\\ (\\mathrm{${pfx(fp)}Hz})`, yName: `\\mathrm{${pfx(yp)}A}` });
  const ax = s.axes({ x: box.left + box.w / 2, y: box.top + box.h / 2, width: box.w, height: box.h, range: [F(lo), F(hi), 0, Y1], labels: false });
  const curve = ax.graph((x) => Math.min(a.amplitude(x / kf) * ky, Y1 * 3), { color: C.orange, width: 4, n: 500, label: 'I_0', labelSize: 30 });
  const fMark = a.f0 ?? a.fc;
  if (fMark >= lo && fMark <= hi) {
    ax.line({ a: 1, b: 0, c: F(fMark) }, { color: C.muted, width: 2.5, dash: true });
    fr.top(F(fMark), a.f0 ? 'f_0' : 'f_c');
  }
  // half-power level (I0 / √2) and, for a resonance, the band where the curve is above it
  if (a.hasR) {
    const peak = a.f0 ? a.peak : a.V0 / a.R;
    const lvl = (peak / Math.SQRT2) * ky;
    const right = a.f0 ? a.fHigh : a.fc;
    if (right <= hi) {
      ax.graph(() => lvl, { domain: [F(lo), F(right)], color: C.muted, width: 2, dash: true, n: 2 });
      ax.label([F(lo), lvl], '70.7\\%', { size: 28, color: C.muted, anchor: [0, 1], offset: [8, -6] });
      if (a.f0 && a.fLow >= lo) {
        curve.area(F(a.fLow), F(a.fHigh), { color: C.orange });
        if (((a.fHigh - a.fLow) / (hi - lo)) * box.w > 56) ax.label([F(a.f0), lvl * 0.45], '\\Delta f', { size: 28, color: C.orange });
      }
    }
  }
  ax.marker(F(a.f), { graph: curve, color: C.ink, width: 2.5 });

  // phasors, all scaled in volts; the current is drawn along V_R at its own scale
  const amps = [a.V0, a.VR0, a.VL0, a.VC0].filter(Number.isFinite);
  const M = Math.max(...amps);
  const Rr = M * 1.22;
  s.text('Phasors', { x: 770, y: 240, size: 28, color: C.muted });
  const ph = s.plane({ x: 770, y: 402, width: 280, height: 280, range: [-Rr, Rr, -Rr, Rr], grid: false, labels: false });
  ph.parametric((u) => [a.V0 * Math.cos(u), a.V0 * Math.sin(u)], { t: [0, 2 * Math.PI], color: C.line, width: 2, dash: true, n: 120 });
  const tips = { a: [0, 0], b: [0, 0] };
  const sum = ph.parametric((u) => [tips.a[0] + u * (tips.b[0] - tips.a[0]), tips.a[1] + u * (tips.b[1] - tips.a[1])], { t: [0, 1], color: C.muted, width: 2.5, dash: true, n: 2 });
  const vec = (len, color, label, width = 4) => (len > 1e-9 * M && Number.isFinite(len) ? { len, v: ph.vector([len, 0], { color, label, labelSize: 30, width }) } : null);
  const vR = infinite ? null : vec(a.VR0, C.teal, 'V_R');
  const vL = infinite ? null : vec(a.VL0, C.purple, 'V_L');
  const vC = infinite ? null : vec(a.VC0, C.blue, 'V_C');
  const vE = vec(a.V0, C.ink, '\\mathcal E', 5);
  const Ilen = a.VR0 < 0.6 * M ? Math.min(0.95 * M, a.VR0 + 0.35 * M) : a.VR0 - 0.4 * M;
  const vI = infinite ? null : vec(Ilen, C.orange, 'I', 3);

  const rd = readouts(s, 6);
  const fixed = [
    [`f = ${qty(a.f, 'Hz', 4)}`, C.ink],
    null,
    [`|Z| = ${infinite ? '0' : qty(a.Z, '\\Omega', 3)}`, C.ink],
    [`\\varphi = ${deg(a.phi)}`, C.ink],
    [`I_0 = ${infinite ? '\\infty' : qty(a.I0, 'A', 3)}`, C.orange],
    a.hasR ? [`\\langle P\\rangle = ${qty(a.P, 'W', 3)}`, C.teal] : [`V_{C,0} = ${infinite ? '\\infty' : qty(a.VC0, 'V', 3)}`, C.blue],
  ];
  fixed.forEach((r, i) => {
    if (!r) return;
    rd[i].setTex(r[0]);
    rd[i].node.style.color = r[1];
  });
  rd[1].node.style.color = C.ink;

  const put = (h, angle) => h?.v.setCoords([h.len * Math.cos(angle), h.len * Math.sin(angle)]);
  return {
    setTime(p) {
      const th = 2 * Math.PI * p;
      const thI = th - a.phi;
      put(vE, th);
      put(vR, thI);
      put(vL, thI + Math.PI / 2);
      put(vC, thI - Math.PI / 2);
      put(vI, thI);
      tips.a = vR ? [a.VR0 * Math.cos(thI), a.VR0 * Math.sin(thI)] : [0, 0];
      tips.b = [a.V0 * Math.cos(th), a.V0 * Math.sin(th)];
      sum.redraw();
      rd[1].setTex(`\\omega t = ${Math.round(p * 360) % 360}^\\circ`);
      if (infinite) sch.setFlow(NaN, 1, 0);
      else sch.setFlow(a.I0 * Math.cos(thI), a.I0, 0.22 * sch.total * Math.sin(thI));
    },
  };
}

// ---------------------------------------------------------------- results

const DAMPING = {
  undamped: 'No resistance: the charge oscillates for ever at $\\omega_0$, trading energy between $C$ and $L$.',
  underdamped: 'Underdamped ($R < R_c$): the charge overshoots and rings at $\\omega_d$ while the envelope decays.',
  critical: 'Critically damped ($R = R_c$): the fastest return to equilibrium without overshooting.',
  overdamped: 'Overdamped ($R > R_c$): two real exponentials, no oscillation; the slower one sets the pace.',
};

function stepRows(m) {
  const rows = [];
  const tauT = qty(m.tau, 's');
  const E = m.charging;
  if (m.order === 1) {
    rows.push({ label: `\\tau = ${m.hasC ? 'RC' : 'L/R'}`, value: tauT, big: true, note: 'one $\\tau$ covers $63\\%$ of the change, $5\\tau$ covers $99.3\\%$' });
  } else {
    rows.push({ text: DAMPING[m.damping], tone: m.damping === 'critical' ? 'ok' : undefined });
    if (m.damping === 'undamped') rows.push({ label: 'T = 2\\pi\\sqrt{LC}', value: qty(m.period, 's'), big: true, note: `$f_0 = ${qty(1 / m.period, 'Hz')}$` });
    rows.push({ label: '\\omega_0 = 1/\\sqrt{LC}', value: `${decTex(m.omega0, 4)}\\ \\mathrm{rad/s}` });
    if (m.R > 0) rows.push({ label: '\\alpha = R/2L', value: `${decTex(m.alpha, 4)}\\ \\mathrm{s^{-1}}` });
    if (m.damping === 'underdamped') {
      rows.push({ label: '\\omega_d = \\sqrt{\\omega_0^2 - \\alpha^2}', value: `${decTex(m.omegaD, 4)}\\ \\mathrm{rad/s}`, note: `period $T_d = 2\\pi/\\omega_d = ${qty(m.period, 's')}$` });
      rows.push({ label: '\\tau = 1/\\alpha = 2L/R', value: tauT, big: true, note: 'the envelope falls to $37\\%$ per $\\tau$' });
    } else if (m.damping === 'critical') rows.push({ label: '\\tau = 1/\\alpha = 2L/R', value: tauT, big: true });
    else if (m.damping === 'overdamped') rows.push({ label: '\\tau = 1/\\left(\\alpha - \\sqrt{\\alpha^2 - \\omega_0^2}\\right)', value: tauT, big: true, note: 'the slower of the two exponentials' });
    rows.push({ label: 'R_c = 2\\sqrt{L/C}', value: qty(m.Rcrit, '\\Omega'), note: m.R > 0 ? `here $R/R_c = ${num(m.R / m.Rcrit, 4)}$` : null });
    if (m.R > 0) rows.push({ label: 'Q = \\omega_0 L / R', value: decTex(m.Q, 4) });
  }

  rows.push({ head: 'Solution' });
  const e = (t) => `e^{-t/${t}}`;
  const V0 = E ? '\\mathcal E' : 'V_0';
  if (m.type === 'RC') {
    rows.push({ label: 'q(t)', value: E ? `C\\mathcal E\\left(1 - ${e('\\tau')}\\right) = ${qty(m.C * m.V0, 'C')}\\left(1 - ${e(tauT)}\\right)` : `CV_0\\,${e('\\tau')} = ${qty(m.C * m.V0, 'C')}\\;${e(tauT)}` });
    rows.push({ label: 'I(t)', value: `${E ? '' : '-'}\\frac{${V0}}{R}\\,${e('\\tau')} = ${E ? '' : '-'}${qty(m.V0 / m.R, 'A')}\\;${e(tauT)}` });
    rows.push({ label: 'V_C(t)', value: E ? `\\mathcal E\\left(1 - ${e('\\tau')}\\right)` : `V_0\\,${e('\\tau')}`, note: '$V_R = IR$, and $V_R + V_C = ' + (E ? '\\mathcal E$' : '0$') });
  } else if (m.type === 'RL') {
    rows.push({ label: 'I(t)', value: E ? `\\frac{\\mathcal E}{R}\\left(1 - ${e('\\tau')}\\right) = ${qty(m.V0 / m.R, 'A')}\\left(1 - ${e(tauT)}\\right)` : `\\frac{V_0}{R}\\,${e('\\tau')} = ${qty(m.V0 / m.R, 'A')}\\;${e(tauT)}` });
    rows.push({ label: 'V_L(t)', value: `${E ? '' : '-'}${V0}\\,${e('\\tau')} = ${E ? '' : '-'}${qty(m.V0, 'V')}\\;${e(tauT)}`, note: '$V_R = IR$, and $V_R + V_L = ' + (E ? '\\mathcal E$' : '0$') });
  } else if (m.type === 'LC') {
    const w = decTex(m.omega0, 4);
    rows.push({ label: 'q(t)', value: E ? `C\\mathcal E\\,(1 - \\cos\\omega_0 t) = ${qty(m.C * m.V0, 'C')}\\,\\left(1 - \\cos ${w}t\\right)` : `CV_0\\cos\\omega_0 t = ${qty(m.C * m.V0, 'C')}\\,\\cos ${w}t`, note: '$t$ in seconds' });
    rows.push({ label: 'I(t)', value: `${E ? '' : '-'}C${V0}\\,\\omega_0\\sin\\omega_0 t = ${E ? '' : '-'}${qty(m.C * m.V0 * m.omega0, 'A')}\\,\\sin ${w}t` });
  } else {
    const c = m.coef;
    const qinf = `$q_\\infty = C${E ? '\\mathcal E' : '\\cdot 0'} = ${qty(c.qf, 'C')}$`;
    if (m.damping === 'underdamped')
      rows.push({ label: 'q(t)', value: 'q_\\infty + e^{-\\alpha t}\\left(A\\cos\\omega_d t + B\\sin\\omega_d t\\right)', note: `${qinf}, $A = ${qty(c.A, 'C')}$, $B = ${qty(c.B, 'C')}$` });
    else if (m.damping === 'critical') rows.push({ label: 'q(t)', value: 'q_\\infty + (A + Bt)\\,e^{-\\alpha t}', note: `${qinf}, $A = ${qty(c.A, 'C')}$, $B = ${qty(c.B, 'A')}$` });
    else rows.push({ label: 'q(t)', value: 'q_\\infty + A\\,e^{s_1 t} + B\\,e^{s_2 t}', note: `${qinf}, $s_{1,2} = -\\alpha \\pm \\sqrt{\\alpha^2 - \\omega_0^2} = ${decTex(c.s1, 4)},\\ ${decTex(c.s2, 4)}\\ \\mathrm{s^{-1}}$, $A = ${qty(c.A, 'C')}$, $B = ${qty(c.B, 'C')}$` });
    rows.push({ text: 'From $q$: $I = dq/dt$, $V_C = q/C$, $V_R = IR$, $V_L = L\\,dI/dt$; the constants make $q(0) = ' + (E ? '0' : 'CV_0') + '$ and $I(0) = 0$.' });
  }

  rows.push({ head: 'Energy' });
  if (m.hasC) {
    const U = (m.C * m.V0 * m.V0) / 2;
    if (E && m.type !== 'LC') {
      rows.push({ label: 'W_{\\mathcal E} = C\\mathcal E^2', value: qty(2 * U, 'J'), note: 'delivered by the source in all' });
      rows.push({ label: 'U_C(\\infty) = \\tfrac12 C\\mathcal E^2', value: qty(U, 'J') });
      rows.push({ label: '\\text{heat in } R', value: qty(U, 'J'), note: 'exactly half the work, whatever $R$ is' });
    } else if (E) rows.push({ text: `Nothing dissipates: the source and the circuit trade energy back and forth, and $U_C + U_L$ swings between $0$ and $2C\\mathcal E^2 = ${qty(4 * U, 'J')}$.` });
    else if (m.type === 'LC') rows.push({ label: 'U_C + U_L = \\tfrac12 CV_0^2', value: qty(U, 'J'), note: 'constant: it sloshes between $C$ and $L$' });
    else rows.push({ label: 'U_0 = \\tfrac12 CV_0^2', value: qty(U, 'J'), note: 'all of it ends up as heat in $R$' });
  } else {
    const I = m.V0 / m.R;
    if (E) {
      rows.push({ label: 'U_L(\\infty) = \\tfrac12 L(\\mathcal E/R)^2', value: qty((m.L * I * I) / 2, 'J') });
      rows.push({ label: 'P_R(\\infty) = \\mathcal E^2/R', value: qty(m.V0 * I, 'W'), note: 'once the transient is over, the source just heats the resistor' });
    } else rows.push({ label: 'U_0 = \\tfrac12 L(V_0/R)^2', value: qty((m.L * I * I) / 2, 'J'), note: 'all of it ends up as heat in $R$' });
  }
  return rows;
}

function acRows(a) {
  const rows = [];
  const infinite = !Number.isFinite(a.I0) || a.Z < 1e-9 * (a.Z0 ?? 1);
  const Zsym = a.type === 'RLC' ? '\\sqrt{R^2 + (X_L - X_C)^2}' : a.type === 'RC' ? '\\sqrt{R^2 + X_C^2}' : a.type === 'RL' ? '\\sqrt{R^2 + X_L^2}' : '|X_L - X_C|';
  rows.push({ label: `|Z| = ${Zsym}`, value: infinite ? '0' : qty(a.Z, '\\Omega'), big: true });
  if (a.hasL) rows.push({ label: 'X_L = \\omega L', value: qty(a.XL, '\\Omega') });
  if (a.hasC) rows.push({ label: 'X_C = \\dfrac{1}{\\omega C}', value: qty(a.XC, '\\Omega') });
  if (infinite) {
    rows.push({ text: 'At $f_0$ an ideal $LC$ loop has $|Z| = 0$: the current amplitude grows without bound. Add a little resistance (type $RLC$).', tone: 'bad' });
  } else {
    const lag = a.phi > 0.005 ? 'the current lags the source (inductive)' : a.phi < -0.005 ? 'the current leads the source (capacitive)' : 'current and source in phase';
    rows.push({ label: a.hasR ? `\\varphi = \\arctan\\dfrac{${a.hasL ? 'X_L' : ''}${a.hasC ? ' - X_C' : ''}}{R}` : '\\varphi', value: deg(a.phi), note: lag });
    rows.push({ label: 'I_0 = \\mathcal E_0 / |Z|', value: qty(a.I0, 'A'), note: `$I_{\\mathrm{rms}} = I_0/\\sqrt2 = ${qty(a.I0 / Math.SQRT2, 'A')}$` });
    const amps = [a.hasR && `V_{R,0} = ${qty(a.VR0, 'V', 3)}`, a.hasL && `V_{L,0} = ${qty(a.VL0, 'V', 3)}`, a.hasC && `V_{C,0} = ${qty(a.VC0, 'V', 3)}`].filter(Boolean);
    rows.push({ label: '\\text{amplitudes}', value: amps.join(',\\quad '), note: 'they add as phasors, not as numbers' });
    if (a.hasR) rows.push({ label: '\\langle P\\rangle = \\tfrac12 I_0^2 R', value: qty(a.P, 'W'), note: `power factor $\\cos\\varphi = ${num(a.pf, 4)}$` });
  }
  if (a.f0) {
    rows.push({ head: 'Resonance' });
    rows.push({ label: 'f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}', value: qty(a.f0, 'Hz'), note: `here $f/f_0 = ${num(a.f / a.f0, 4)}$` });
    if (a.hasR) {
      rows.push({ label: 'Q = \\dfrac{1}{R}\\sqrt{L/C}', value: decTex(a.Q, 4), note: `at $f_0$, $V_{L,0} = V_{C,0} = Q\\,\\mathcal E_0 = ${qty(a.Q * a.V0, 'V')}$` });
      rows.push({ label: '\\Delta f = \\dfrac{R}{2\\pi L}', value: qty(a.bandwidth, 'Hz'), note: `half-power band $${qty(a.fLow, 'Hz')} \\le f \\le ${qty(a.fHigh, 'Hz')}$` });
    }
  } else if (a.fc) {
    rows.push({ head: 'Corner frequency' });
    rows.push({ label: a.hasC ? 'f_c = \\dfrac{1}{2\\pi RC}' : 'f_c = \\dfrac{R}{2\\pi L}', value: qty(a.fc, 'Hz'), note: 'here $|Z| = \\sqrt2\\,R$ and $|\\varphi| = 45^\\circ$' });
    rows.push({
      text: a.hasC
        ? 'Low $f$: the capacitor blocks the current. High $f$: it lets it through. So $V_R$ is a high-pass output and $V_C$ a low-pass one.'
        : 'Low $f$: the inductor lets the current through. High $f$: it chokes it. So $V_R$ is a low-pass output and $V_L$ a high-pass one.',
    });
  }
  return rows;
}
