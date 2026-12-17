import { C, FILL } from '../../lectern/src/core/stage.js';
import { circuit, inductor, num } from '../lib/circuits.js';
import {
  inductorEmf, inductorEnergy, solenoidInductance, rlTau, rlCurrent, lcOmega, lcState, springOmega,
  lcFrequency, rlcCurrent, tuningC,
} from '../model/magnetism.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');

// self-inductance examples
const SOL = { n: 2000, A: 1e-3, len: 0.2 };
const L_SOL = solenoidInductance(SOL.n, SOL.A, SOL.len); // H (about 1 mH)
const EMF_EX = inductorEmf(0.5, 20); // V (0.5 H, 20 A/s)
const U_EX = inductorEnergy(0.5, 0.5); // J

// RL circuit
const EMF = 10;
const R0 = 20;
const L0 = 0.5;
const TAU0 = rlTau(L0, R0); // s
const IF0 = EMF / R0; // A
const TAU_L2 = rlTau(2 * L0, R0);
const TAU_R2 = rlTau(L0, 2 * R0);
const IF_R2 = EMF / (2 * R0);
const AT_1TAU = rlCurrent(EMF, R0, L0, TAU0) / IF0;
const AT_5TAU = rlCurrent(EMF, R0, L0, 5 * TAU0) / IF0;
const TAU_INSTANT = rlTau(0.5, 10);

// LC circuit
const LQ = 2e-3;
const CQ = 5e-6;
const W_Q = lcOmega(LQ, CQ);
const F_Q = lcFrequency(LQ, CQ);
const F_Q4 = lcFrequency(LQ, 4 * CQ);
const F_RATIO = F_Q4 / F_Q;
const Q_ZERO = 1e-4; // C (100 uC)
const ZERO = lcState(LQ, CQ, Q_ZERO, Math.PI / 2 / W_Q);
const U_ZERO = (Q_ZERO * Q_ZERO) / (2 * CQ);
const F_TWIN4 = lcFrequency(4e-3, 4e-6);
const F_TWIN9 = lcFrequency(4e-3, 9e-6);
const T_TWIN4 = 1 / F_TWIN4;
const T_TWIN9 = 1 / F_TWIN9;

// tuning a radio (series RLC)
const TUNE = { R: 10, L: 0.25e-3, C: 365e-12, V0: 1 };
const F0_TUNE = lcFrequency(TUNE.L, TUNE.C);
const C_1000 = tuningC(TUNE.L, 1e6);
const I_PEAK = rlcCurrent(TUNE.V0, TUNE.R, TUNE.L, TUNE.C, F0_TUNE);

// labs
const W_LAB = lcOmega(0.1, 10e-6);
const T_LAB = (2 * Math.PI) / W_LAB;
const T_LAB2 = (2 * Math.PI) / lcOmega(0.1, 40e-6);

// ---------------------------------------------------------------- interlude data

const E_RATIO = inductorEnergy(0.3, 6) / inductorEnergy(0.3, 2);
const ENERGY_CHOICES = [
  { id: 'three', v: 3, label: '$3$ times', why: 'That treats the energy as proportional to $I$. It goes as $I^2$, like $\\tfrac12 mv^2$.' },
  { id: 'six', v: 6, label: '$6$ times', why: 'That doubles the factor of three. Squaring a factor of three gives nine, not six.' },
  { id: 'nine', v: 9, label: '$9$ times', why: 'Right: $U_B = \\tfrac12 LI^2$ and $(6/2)^2 = 9$.' },
  { id: 'twentyseven', v: 27, label: '$27$ times', why: 'That cubes the factor. The energy depends on $I^2$, not $I^3$.' },
];
const ENERGY_ANSWER = ENERGY_CHOICES.find((c) => Math.abs(c.v - E_RATIO) < 1e-9).id;

const RANK_LC = { a: [1e-3, 4e-6], b: [4e-3, 4e-6], c: [2e-3, 1e-6] };
const RANK_ORDER = Object.keys(RANK_LC).sort((p, q) => lcFrequency(...RANK_LC[q]) - lcFrequency(...RANK_LC[p])).join('-');
const fHz = (k) => num(lcFrequency(...RANK_LC[k]), 3);

/** RL workout: current t after closing the switch (asked in mA). */
function rlItem({ emf, R, L, k }) {
  const tau = rlTau(L, R);
  const tms = Number(num(k * tau * 1000, 4));
  const If = emf / R;
  const x = tms / 1000 / tau;
  const I = rlCurrent(emf, R, L, tms / 1000);
  return {
    prompt: `A $${emf}\\ \\text{V}$ battery, a $${R}\\ \\Omega$ resistor and a $${L}\\ \\text{H}$ inductor are in series with an open switch. The switch closes at $t = 0$. What is the current at $t = ${tms}\\ \\text{ms}$, **in mA**?`,
    answer: { type: 'number', value: I * 1000, tol: I * 1000 * 0.015 },
    hints: [
      'The current starts at zero (an inductor\'s current cannot jump) and rises exponentially toward its final value. What two numbers describe that rise?',
      'Find the time constant $\\tau = L/R$ and the final current $\\mathcal E/R$ (the inductor is a plain wire by then).',
      'Then $I(t) = \\dfrac{\\mathcal E}{R}\\left(1 - e^{-t/\\tau}\\right)$: work out $t/\\tau$ before the exponential, with $t$ and $\\tau$ in the same units.',
    ],
    solution: [
      '**Picture.** Just after closing, $I = 0$ (the inductor will not let its current jump) and the whole battery voltage sits across the inductor. Long after, $dI/dt = 0$, the inductor is a plain wire, and $I = \\mathcal E/R$. In between, the current rises as $I(t) = \\dfrac{\\mathcal E}{R}\\left(1 - e^{-t/\\tau}\\right)$ with $\\tau = L/R$.',
      `**Time constant.** $\\tau = \\dfrac{L}{R} = \\dfrac{${L}\\ \\text{H}}{${R}\\ \\Omega} = ${num(tau, 4)}\\ \\text{s} = ${num(tau * 1000, 4)}\\ \\text{ms}$ (H/Ω = s).`,
      `**Final current.** $\\dfrac{\\mathcal E}{R} = \\dfrac{${emf}\\ \\text{V}}{${R}\\ \\Omega} = ${num(If, 4)}\\ \\text{A} = ${num(If * 1000, 4)}\\ \\text{mA}$.`,
      `**Substitute.** $\\dfrac{t}{\\tau} = \\dfrac{${tms}\\ \\text{ms}}{${num(tau * 1000, 4)}\\ \\text{ms}} = ${num(x, 4)}$, so $e^{-t/\\tau} = ${fx(Math.exp(-x), 4)}$ and $I = (${num(If * 1000, 4)}\\ \\text{mA})(1 - ${fx(Math.exp(-x), 4)}) \\approx ${fx(I * 1000, 1)}\\ \\text{mA}$.`,
      `**Check.** At $t = ${num(x, 4)}\\,\\tau$ the current should be $${Math.round((1 - Math.exp(-x)) * 100)}\\%$ of its final value (63% after one $\\tau$, 86% after two, 95% after three), and it is below $\\mathcal E/R$, as it must be.`,
    ],
    data: { emf, R, L, tms },
  };
}
const RL_BASE = rlItem({ emf: 12, R: 30, L: 0.6, k: 2 });

const LCF = { L: 25e-3, C: 10e-6 };
const LCF_W = lcOmega(LCF.L, LCF.C);
const LCF_F = lcFrequency(LCF.L, LCF.C);

const COIL = { n: 3000, A: 4e-4, len: 0.25, I: 2 };
const COIL_L = solenoidInductance(COIL.n, COIL.A, COIL.len);
const COIL_U = inductorEnergy(COIL_L, COIL.I);

// ---------------------------------------------------------------- figure helpers (stage coordinates)

const T = (s, tex, x, y, o = {}) => s.tex(tex, { x, y, size: 34, visible: false, ...o });
const TL = (s, tex, x, y, o = {}) => T(s, tex, x, y, { anchor: [0, 0.5], ...o });

/** Side view of a solenoid: `n` thin ellipses from x0 to x1 around height y. */
function solenoid(s, x0, x1, y, h, n, o = {}) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    d += `M${x} ${y - h} A 12 ${h} 0 1 1 ${x} ${y + h} A 12 ${h} 0 1 1 ${x} ${y - h} `;
  }
  return s.path(d, { color: C.ink, width: 3, visible: false, ...o });
}

/** Spring from (x0, y) to (x1, y), drawn as a zigzag. */
function spring(s, x0, x1, y, o = {}) {
  const k = 12;
  const pts = [[x0, y]];
  for (let i = 1; i < k; i++) pts.push([x0 + ((x1 - x0) * i) / k, y + (i % 2 ? -14 : 14)]);
  pts.push([x1, y]);
  return s.path('M' + pts.map((p) => p.join(' ')).join('L'), { color: C.ink, width: 3, visible: false, ...o });
}

/** Mass on a spring: wall at x, block 60 wide at the end of the spring. */
function massSpring(s, x, y, len, o = {}) {
  return s.group(
    s.line(x, y - 50, x, y + 40, { width: 5, visible: false, ...o }),
    spring(s, x, x + len, y, o),
    s.rect(x + len, y - 30, 60, 60, { color: C.ink, width: 3, fill: FILL.ink, visible: false, ...o }),
    s.tex('m', { x: x + len + 30, y, size: 32, visible: false, ...o }),
    s.line(x, y + 40, x + len + 120, y + 40, { color: C.muted, width: 2, visible: false, ...o }),
  );
}

/** A small LC loop: capacitor left, inductor right. */
function lcLoop(s, { left, right, top, bottom, k = 1, labelSize = 32, visible = false }) {
  return circuit(s, {
    xs: [left, right], top, bottom, k, labelSize, visible,
    cols: [[{ id: 'C', kind: 'C', label: 'C', side: 'left' }], [{ id: 'L', kind: 'L', label: 'L' }]],
  });
}

/** The two systems of the analogy side by side (also the pick question's figure). */
function twoSystems(s, visible) {
  const ms = massSpring(s, 90, 300, 200, { visible });
  const lc = lcLoop(s, { left: 600, right: 820, top: 190, bottom: 410, visible });
  const t1 = s.tex('\\text{mass on a spring}', { x: 240, y: 470, size: 30, color: C.muted, visible });
  const t2 = s.tex('\\text{LC circuit}', { x: 710, y: 470, size: 30, color: C.muted, visible });
  return { ms, lc, t1, t2 };
}

const ROWS = [
  ['x', 'Q', '\\text{what sloshes}'],
  ['v = dx/dt', 'I = dQ/dt', '\\text{its rate of change}'],
  ['m', 'L', '\\text{inertia}'],
  ['k', '1/C', '\\text{restoring push}'],
  ['\\tfrac12 kx^2', 'Q^2/2C', '\\text{stored energy}'],
  ['\\tfrac12 mv^2', '\\tfrac12 LI^2', '\\text{energy of motion}'],
  ['\\omega = \\sqrt{k/m}', '\\omega = 1/\\sqrt{LC}', '\\text{natural frequency}'],
];
const COLX = [190, 450, 720];
const rowY = (i) => 150 + i * 60;
function analogyTable(s, shown) {
  const head = s.group(
    s.tex('\\text{spring}', { x: COLX[0], y: 80, size: 32, color: C.muted, visible: shown >= 0 }),
    s.tex('\\text{LC circuit}', { x: COLX[1], y: 80, size: 32, color: C.muted, visible: shown >= 0 }),
    s.tex('\\text{role}', { x: COLX[2], y: 80, size: 32, color: C.muted, visible: shown >= 0 }),
    s.line(60, 108, 900, 108, { color: C.muted, width: 2, visible: shown >= 0 }),
  );
  const rows = ROWS.map((r, i) =>
    s.group(...r.map((t, j) => s.tex(t, { x: COLX[j], y: rowY(i), size: j === 2 ? 30 : 34, color: j === 2 ? C.muted : C.ink, visible: i < shown }))),
  );
  return { head, rows };
}

/** A plot panel with axis names; returns { ax, names }. */
function panel(s, { x, y, width, height, range, xName, yName, visible = false }) {
  const ax = s.axes({ x, y, width, height, range, labels: false, visible });
  const [ox, oy] = ax.toStage([range[0], 0]);
  const names = s.group(
    s.tex(yName, { x: ox, y: y - height / 2 - 22, size: 30, color: C.muted, anchor: [0, 0.5], visible }),
    s.tex(xName, { x: x + width / 2, y: oy + 26, size: 30, color: C.muted, anchor: [1, 0.5], visible }),
  );
  return { ax, names };
}

/** The RL rise plot: I (A) against t (ms) for the base circuit. */
function rlPanel(s, { x, y, width, height, visible = false }) {
  const p = panel(s, { x, y, width, height, range: [0, 140, 0, 0.62], xName: 't\\ (\\text{ms})', yName: 'I\\ (\\text{A})', visible });
  p.final = p.ax.graph(() => IF0, { color: C.muted, width: 2, dash: true, visible: false });
  const [fxp, fyp] = p.ax.toStage([70, IF0]);
  p.finalLab = s.tex('\\mathcal E/R', { x: fxp, y: fyp - 22, size: 30, color: C.muted, visible: false });
  p.rise = p.ax.graph((t) => rlCurrent(EMF, R0, L0, t / 1000), { domain: [0, 140], color: C.teal, width: 5, visible: false });
  return p;
}

/** Energy bars for the LC scenes (heights in [0, 1] of the total). */
function energyBars(s, { x, base, hmax, uE }) {
  const w = 70;
  const e = s.rect(x, base - hmax * uE, w, hmax * uE, { color: C.orange, width: 3, fill: FILL.orange, visible: false });
  const b = s.rect(x + 120, base - hmax * (1 - uE), w, hmax * (1 - uE), { color: C.purple, width: 3, fill: FILL.purple, visible: false });
  const frame = s.group(
    s.line(x - 20, base, x + 210, base, { color: C.ink, width: 3, visible: false }),
    s.line(x - 20, base - hmax, x + 210, base - hmax, { color: C.muted, width: 2, dash: true, visible: false }),
    s.tex('\\text{total}', { x: x + 210, y: base - hmax - 22, size: 30, color: C.muted, anchor: [1, 0.5], visible: false }),
    s.tex('U_E', { x: x + w / 2, y: base + 28, size: 32, color: C.orange, visible: false }),
    s.tex('U_B', { x: x + 120 + w / 2, y: base + 28, size: 32, color: C.purple, visible: false }),
  );
  const set = (u, duration = 900) =>
    s.all(e.resize(x, base - hmax * u, w, Math.max(0.5, hmax * u), { duration }), b.resize(x + 120, base - hmax * (1 - u), w, Math.max(0.5, hmax * (1 - u)), { duration }));
  return { e, b, frame, set };
}

/** Five-pointed spark polygon. */
function spark(s, cx, cy, r) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
  });
  return s.polygon(pts, { color: C.yellow, width: 3, fill: FILL.yellow, visible: false });
}

/** A sine path from x0 to x1 about y: amplitude amp (negative = flipped), `cycles` cycles. */
function sinePath(s, x0, x1, y, amp, cycles, o = {}) {
  const n = 120;
  const pts = Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y - amp * Math.sin((2 * Math.PI * cycles * i) / n)]);
  return s.path('M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), { width: 4, visible: false, ...o });
}

// ---------------------------------------------------------------- labs

const periodLab = {
  id: 'lab-period',
  kind: 'lab',
  title: 'Lab: the period of an LC circuit',
  say: 'Now try it on a real circuit calculator: find the period of an L C circuit, then double it.',
  prompt: 'The lab\u2019s **circuit calculator** discharges a real capacitor into a coil and plots what follows. With **Show** on Energy you see the two kinds of field energy trade places.',
  tool: 'circuits',
  hide: ['presets', 'notes', 'mode', 'type', 'sw'],
  example: {
    values: { mode: 'step', type: 'LC', sw: 'discharge', L: '100', C: '10', V0: '5', view: 'E', zoom: 0, t: 0.3 },
    steps: [
      { note: `$L = 100$ mH and $C = 10\\ \\mu$F: $\\omega_0 = 1/\\sqrt{LC} = ${num(W_LAB)}$ rad/s, so the period is $T = 2\\pi/\\omega_0 = ${num(T_LAB * 1000)}$ ms ($f_0 = ${num(1 / T_LAB)}$ Hz). $U_C$ and $U_L$ trade places twice per period; their sum stays $\\tfrac12 C\\mathcal E^2 = ${num(0.5 * 10e-6 * 25 * 1000)}$ mJ.` },
      { note: 'Add a resistor, $R = 40\\ \\Omega$ (type $RLC$, Show on Voltages): the oscillation dies away inside the envelope $e^{-t/\\tau}$ with $\\tau = 2L/R = 5$ ms. Resistance is the circuit\u2019s friction.', values: { type: 'RLC', R: '40', view: 'V' } },
    ],
  },
  task: {
    prompt: `Back to the plain LC circuit ($L = 100$ mH, $C = 10\\ \\mu$F, $T = ${num(T_LAB * 1000)}$ ms). **Double the period, changing only $C$.**`,
    start: { values: { type: 'LC', view: 'E' } },
    check(snap, h) {
      const r = snap.results;
      if (r.error) return r.error;
      if (r.mode !== 'step' || r.type !== 'LC') return 'Keep the LC circuit.';
      if (!h.near(r.L * 1e3, 100)) return 'Keep $L = 100$ mH and change $C$.';
      if (typeof r.period !== 'number') return false;
      const ratio = r.period / (2 * Math.PI * 1e-3);
      if (h.near(ratio, 2, 1e-2)) return true;
      return `$T = ${Number((r.period * 1e3).toPrecision(3))}$ ms, $${Number(ratio.toPrecision(3))}$ times the start. You want $2$ times.`;
    },
    hint: '$T = 2\\pi\\sqrt{LC}$: the period goes as the square root of $C$.',
    solution: { values: { C: '40' }, note: `$C = 40\\ \\mu$F: four times the capacitance, $\\sqrt 4 = 2$ times the period, $T = ${num(T_LAB2 * 1000)}$ ms.` },
    success: `**$T = ${num(T_LAB2 * 1000)}$ ms.** The period grows only as $\\sqrt C$: four times the capacitance doubles $T$ and halves the frequency. That is why a radio dial has to sweep $C$ over a wide range.`,
  },
};

const tunerLab = {
  id: 'lab-tuner',
  kind: 'lab',
  title: 'Lab: tuning a radio',
  say: 'Now tune a radio: change only C until the circuit rings at the station\'s frequency.',
  prompt: 'The same calculator with an **AC source**: a radio station drives a series $RLC$ circuit, and the current is large only when the station\u2019s frequency matches the circuit\u2019s own $f_0 = 1/(2\\pi\\sqrt{LC})$. Left: the current against frequency; right: the phasors.',
  tool: 'circuits',
  hide: ['presets', 'notes', 'mode', 'type'],
  example: {
    values: { mode: 'ac', type: 'RLC', R: '10', L: '0.25', C: '0.000365', V0: '1', f: '530000', t: 0.1 },
    steps: [
      { note: `An AM tuner: $R = 10\\ \\Omega$, $L = 0.25$ mH and $C = 365$ pF (typed in $\\mu$F as $0.000365$). Its $f_0 \\approx ${num(F0_TUNE / 1e3)}$ kHz, and the source is a station at $530$ kHz: close, but already off the peak.` },
      { note: `At $f = f_0$ (the **Tune to $f_0$** button does this) $X_L = X_C$, the two cancel, $\\varphi = 0$, and the current peaks at $I_0 = \\mathcal E_0/R = ${num(I_PEAK * 1000)}$ mA.`, values: { f: '526870' } },
      { note: `Another station, at $1000$ kHz: now $X_L$ is far bigger than $X_C$ and the current is under $1$ mA (${num(rlcCurrent(TUNE.V0, TUNE.R, TUNE.L, TUNE.C, 1e6) * 1000, 2)} mA). The circuit ignores that station.`, values: { f: '1000000' } },
    ],
  },
  task: {
    prompt: '**Tune in the station at $1000$ kHz** by turning the dial: change only $C$ until the circuit resonates at the station\u2019s frequency.',
    start: { values: { C: '0.000365', f: '1000000' } },
    check(snap, h) {
      const r = snap.results;
      if (r.error) return r.error;
      if (r.mode !== 'ac' || r.type !== 'RLC') return 'Keep the series $RLC$ circuit on the AC source.';
      if (!h.near(r.f / 1e6, 1, 1e-3)) return 'The station stays at $f = 1000$ kHz: leave $f$ alone and change $C$.';
      if (!h.near(r.L * 1e3, 0.25) || !h.near(r.R, 10)) return 'Change only $C$: keep $L = 0.25$ mH and $R = 10\\ \\Omega$.';
      if (typeof r.f0 !== 'number') return false;
      if (Math.abs(r.f0 - r.f) <= r.bandwidth / 2) return true;
      return `$f_0 = ${(r.f0 / 1e3).toFixed(1)}$ kHz: ${r.f0 > r.f ? 'too high, so make $C$ bigger' : 'too low, so make $C$ smaller'}. The station has to land inside the peak.`;
    },
    hint: `$f_0$ goes as $1/\\sqrt C$. From $${num(F0_TUNE / 1e3)}$ kHz to $1000$ kHz is $\\times ${num(1e6 / F0_TUNE, 2)}$, so $C$ must shrink by $${num((1e6 / F0_TUNE) ** 2, 2)}$ times. $C$ is in $\\mu$F: $100$ pF is $0.0001$.`,
    solution: { values: { C: '0.0001013' }, note: `$C = \\dfrac{1}{(2\\pi f)^2 L} = ${num(C_1000 * 1e12)}$ pF ($${num(C_1000 * 1e6)}\\ \\mu$F), about $${num(TUNE.C / C_1000, 2)}$ times smaller than $365$ pF. A real dial sweeps roughly $365$ pF down to $40$ pF to cover the AM band.` },
    success: '**Tuned to $1000$ kHz.** At the station\u2019s frequency $X_L = X_C$ and the current peaks, while the next station on the dial, $10$ kHz away, gets far less current.',
  },
};

// ---------------------------------------------------------------- lecture

export default {
  id: 'inductance',
  title: 'Inductance & oscillations',
  goals: [
    'Explain self-induction: a changing current in a coil induces an emf in the same coil that opposes the change.',
    'Use $\\mathcal E_L = -L\\,dI/dt$, $L = \\mu_0 n^2 A\\ell$ and $U_B = \\tfrac12 LI^2$.',
    'Describe the RL rise toward $\\mathcal E/R$ with $\\tau = L/R$, and contrast it with RC.',
    'Map a mass on a spring onto an LC circuit and compute $\\omega = 1/\\sqrt{LC}$.',
    'Follow the energy sloshing between $U_E$ and $U_B$, and see how tuning picks a frequency.',
  ],
  beats: [
    // ------------------------------------------------ self-induction
    {
      id: 'self-induction',
      title: 'A coil that fights itself',
      scene(s) {
        const coil = inductor(s, [120, 320], [840, 320], { len: 480, width: 6, visible: false });
        const iArrow = s.arrow(60, 380, 150, 380, { color: C.teal, width: 5, visible: false });
        const iLab = T(s, 'I', 90, 412, { color: C.teal });
        const bArrow = s.arrow(270, 230, 690, 230, { color: C.purple, width: 5, visible: false });
        const bLab = T(s, 'B', 480, 190, { color: C.purple });
        const emf = s.arrow(640, 450, 320, 450, { color: C.ink, width: 7, visible: false });
        const emfLab = T(s, '\\mathcal E_L\\ \\text{opposes the change}', 480, 500);
        const zap = spark(s, 140, 320, 34);
        const name = T(s, '\\text{an inductor}', 480, 80, { size: 40, color: C.green });
        return { coil, iArrow, iLab, bArrow, bLab, emf, emfLab, zap, name };
      },
      steps: [
        {
          say: 'A coil carrying current makes a magnetic field through itself.',
          do: async (s, o) => {
            await o.coil.draw({ duration: 1200 });
            await s.all(o.iArrow.draw(), o.iLab.fadeIn());
            await s.all(o.bArrow.draw(), o.bLab.fadeIn());
          },
        },
        {
          say: 'If the current changes, that flux changes, and by Faraday\'s law the coil induces an emf in itself. By Lenz\'s law, that emf opposes the change.',
          do: async (s, o) => {
            await s.all(o.iArrow.setEnds(45, 380, 185, 380, { duration: 900 }), o.bArrow.setEnds(230, 230, 730, 230, { duration: 900 }));
            await s.all(o.emf.draw(), o.emfLab.fadeIn());
          },
        },
        {
          say: 'Increase the current, and the coil pushes back. Cut the current, and the coil tries to keep it going, which is why a switch on a big motor can spark.',
          do: async (s, o) => {
            await o.emf.indicate();
            await s.all(o.iArrow.setEnds(70, 380, 110, 380, { duration: 700 }), o.emf.setEnds(320, 450, 640, 450, { duration: 700 }));
            await o.zap.fadeIn();
            await o.zap.flash({ color: C.yellow });
          },
        },
        { say: 'This self-opposing coil is an inductor.', do: (s, o) => o.name.write() },
      ],
    },
    {
      id: 'inductance-L',
      title: 'Inductance',
      scene(s) {
        const sol = solenoid(s, 110, 430, 300, 80, 11);
        const len = s.brace(110, 400, 430, 400, { label: '\\ell', side: 'below', size: 32 });
        len.hide();
        const area = s.tex('A', { x: 70, y: 300, size: 34, color: C.orange, visible: false });
        const turns = T(s, 'n = N/\\ell\\ \\ \\text{turns per meter}', 270, 170, { size: 30 });
        const unit = TL(s, 'L\\ \\ \\text{in henries (H)}', 540, 110);
        const more = TL(s, 'N, A, \\text{iron} \\uparrow\\ \\Rightarrow\\ L \\uparrow', 540, 180, { size: 30, color: C.muted });
        const law = TL(s, 'L = \\mu_0 \\part{n}{n^2} A\\,\\ell', 540, 270, { size: 44 });
        const why = TL(s, 'n^2:\\ \\text{flux} \\times \\text{turns}', 540, 340, { size: 30, color: C.muted });
        const ex1 = TL(s, `n = ${SOL.n}\\ \\text{m}^{-1},\\ A = 10\\ \\text{cm}^2,\\ \\ell = 20\\ \\text{cm}`, 80, 498, { size: 30 });
        const ex2 = TL(s, `L = (4\\pi\\times10^{-7})(${SOL.n})^2(10^{-3})(0.2) = ${num(L_SOL * 1000)}\\ \\text{mH}`, 80, 545, { size: 30, color: C.green });
        return { sol, len, area, turns, unit, more, law, why, ex1, ex2 };
      },
      steps: [
        { say: 'How strongly a coil does this is its inductance, L, measured in henries.', do: (s, o) => o.unit.write() },
        {
          say: 'It depends only on the coil\'s geometry and what fills it: more turns, more area, and an iron core all increase it.',
          do: async (s, o) => {
            await o.sol.draw({ duration: 1400 });
            await s.all(o.len.fadeIn(), o.area.fadeIn(), o.turns.fadeIn());
            await o.more.fadeIn();
          },
        },
        { say: 'For a long solenoid, $L = \\mu_0 n^2 A\\ell${L equals mu naught, n squared, A, times its length}.', do: (s, o) => o.law.write() },
        {
          say: 'The n is squared because more turns make more flux, and each turn picks up that flux.',
          do: async (s, o) => {
            o.law.color('n', C.orange);
            await o.why.fadeIn();
          },
        },
        {
          say: 'For example, two thousand turns per meter, ten square centimeters, twenty centimeters long: about one millihenry.',
          do: async (s, o) => {
            await o.ex1.fadeIn();
            await o.ex2.write();
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'back-emf',
      title: 'Back emf: electrical inertia',
      scene(s) {
        const eq = T(s, '\\mathcal E_L = -L\\,\\dfrac{dI}{dt}', 480, 85, { size: 40 });
        const I = (t) => (t < 1 ? t : t < 2 ? 1 : t < 2.5 ? 2 * (2.5 - t) : 0);
        const E = (t) => (t < 1 ? -1 : t < 2 ? 0 : t < 2.5 ? 2 : 0);
        const top = panel(s, { x: 540, y: 235, width: 600, height: 130, range: [0, 3, -0.15, 1.2], xName: 't', yName: 'I' });
        top.g = top.ax.graph(I, { color: C.teal, width: 5, n: 600, visible: false });
        const bot = panel(s, { x: 540, y: 455, width: 600, height: 150, range: [0, 3, -1.4, 2.4], xName: 't', yName: '\\mathcal E_L' });
        bot.g = bot.ax.graph(E, { color: C.ink, width: 5, n: 600, visible: false });
        const steady = T(s, '\\text{steady: } 0', bot.ax.toStage([1.5, 0])[0], bot.ax.toStage([0, 0.6])[1], { size: 28, color: C.muted });
        const fast = T(s, '\\text{fast: big}', bot.ax.toStage([2.3, 0])[0] + 70, bot.ax.toStage([0, 1.6])[1], { size: 28, color: C.muted, anchor: [0, 0.5] });
        const mech = T(s, 'F = ma\\quad\\longleftrightarrow\\quad \\mathcal E_L = -L\\,\\dfrac{dI}{dt}', 480, 240, { size: 40 });
        const ex1 = T(s, 'L = 0.5\\ \\text{H},\\quad \\dfrac{dI}{dt} = 20\\ \\text{A/s}', 480, 360);
        const ex2 = T(s, `\\mathcal E_L = -(0.5)(20) = ${fx(EMF_EX, 0)}\\ \\text{V}`, 480, 440, { color: C.green });
        return { eq, top, bot, steady, fast, mech, ex1, ex2 };
      },
      steps: [
        { say: 'The emf across an inductor is $-L\\,dI/dt${minus L, times the rate of change of the current}.', do: (s, o) => o.eq.write() },
        {
          say: 'So it depends on how fast the current is changing, not on the current itself.',
          do: async (s, o) => {
            await s.all(o.top.ax.draw(), o.top.names.fadeIn(), o.bot.ax.draw(), o.bot.names.fadeIn());
            await o.top.g.draw({ duration: 1600 });
          },
        },
        {
          say: 'Steady current: no voltage. Fast change: a large voltage, opposing the change.',
          do: async (s, o) => {
            await o.bot.g.draw({ duration: 1600 });
            await s.all(o.steady.fadeIn(), o.fast.fadeIn());
          },
        },
        {
          say: 'It\'s electrical inertia, just like $F = ma${F equals m a} resists changes in velocity.',
          do: async (s, o) => {
            await s.all(o.top.ax.fadeOut(), o.top.names.fadeOut(), o.top.g.fadeOut(), o.bot.ax.fadeOut(), o.bot.names.fadeOut(), o.bot.g.fadeOut(), o.steady.fadeOut(), o.fast.fadeOut());
            await o.mech.write();
          },
        },
        {
          say: 'A half-henry coil whose current climbs at twenty amps per second pushes back with ten volts.',
          do: async (s, o) => {
            await o.ex1.fadeIn();
            await o.ex2.write();
          },
        },
      ],
    },
    {
      id: 'energy-B',
      title: 'Energy in the magnetic field',
      scene(s) {
        const eq = T(s, 'U_B = \\tfrac12 L I^2', 480, 90, { size: 50 });
        const d1 = T(s, 'I \\to 2I', 300, 200);
        const d2 = T(s, 'U_B \\to 4\\,U_B', 660, 200, { color: C.purple });
        const arrow = s.arrow(395, 200, 525, 200, { color: C.muted, width: 3, visible: false });
        const cmp = T(s, '\\tfrac12 mv^2 \\qquad \\tfrac12 LI^2 \\qquad \\tfrac12 CV^2', 480, 310, { size: 40 });
        const ex = T(s, `U_B = \\tfrac12(0.5\\ \\text{H})(0.5\\ \\text{A})^2 = ${num(U_EX * 1000)}\\ \\text{mJ}`, 480, 440, { color: C.green });
        return { eq, d1, d2, arrow, cmp, ex };
      },
      steps: [
        {
          say: 'Building up a current against that back emf takes work, and the work is stored in the coil\'s magnetic field: $\\tfrac12 LI^2${one half L I squared}.',
          do: (s, o) => o.eq.write(),
        },
        {
          say: 'Double the current, four times the energy.',
          do: async (s, o) => {
            await o.d1.fadeIn();
            await o.arrow.draw();
            await o.d2.fadeIn();
          },
        },
        { say: 'Compare it with one half m v squared, and with the capacitor\'s one half C V squared.', do: (s, o) => o.cmp.write() },
        { say: 'Half a henry carrying half an amp stores sixty-two and a half millijoules.', do: (s, o) => o.ex.write() },
      ],
    },
    {
      id: 'energy-triple',
      kind: 'try',
      title: 'Triple the current',
      say: 'Quick check on that square.',
      prompt: 'The current through a $0.3\\ \\text{H}$ inductor rises from $2\\ \\text{A}$ to $6\\ \\text{A}$. By what factor does the stored magnetic energy grow?',
      answer: { type: 'choice', value: ENERGY_ANSWER },
      choices: ENERGY_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Which power of $I$ appears in $U_B = \\tfrac12 LI^2$?',
      solution: [
        '$U_B = \\tfrac12 LI^2$: with $L$ fixed, the energy scales as $I^2$.',
        `Before: $\\tfrac12(0.3)(2)^2 = ${num(inductorEnergy(0.3, 2))}\\ \\text{J}$. After: $\\tfrac12(0.3)(6)^2 = ${num(inductorEnergy(0.3, 6))}\\ \\text{J}$.`,
        `Ratio: $${num(inductorEnergy(0.3, 6))}/${num(inductorEnergy(0.3, 2))} = ${num(E_RATIO)}$, the square of the current ratio $3$.`,
        'Check: same as kinetic energy, where tripling the speed of a mass gives nine times the energy. The value of $L$ cancels in the ratio.',
      ],
    },
    {
      id: 'open-switch',
      kind: 'try',
      title: 'Opening the switch',
      say: 'Which way does the coil push when you cut its current?',
      prompt: 'A steady current flows to the right through a coil. You open the switch, so the current starts to fall fast. Which way does the coil\u2019s self-induced emf push charge?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'To the right, trying to keep the current going', why: 'Right: the change is a falling rightward current, so Lenz\u2019s law pushes rightward to oppose the drop. That push across the opening gap is the spark.' },
        { id: 'opposite', label: 'To the left, opposing the current', why: 'The emf opposes the change, not the current. Here the change is a decrease, so the coil pushes along the current.' },
        { id: 'none', label: 'Nowhere: the switch is open, so there is no emf', why: 'An open switch stops the current, but the emf depends on $dI/dt$, which is huge while the current collapses.' },
        { id: 'up', label: 'Perpendicular to the wire, along $B$', why: 'An emf acts along the circuit. The field direction is not the direction charge gets pushed along the wire.' },
      ],
      hint: 'Lenz: the induced emf opposes the change in current. What is the change here?',
      solution: [
        'Lenz\u2019s law: the self-induced emf opposes the change in the current, not the current itself.',
        'The current is to the right and decreasing, so the change points left. Opposing it means pushing to the right, along the original current.',
        'With $\\mathcal E_L = -L\\,dI/dt$ and a very fast drop, this emf can reach thousands of volts across the opening switch: the spark.',
      ],
    },
    // ------------------------------------------------ the analogy
    {
      id: 'analogy',
      title: 'Spring and circuit: the dictionary',
      scene(s) {
        const sys = twoSystems(s, false);
        const tab = analogyTable(s, -1);
        return { ...sys, ...tab };
      },
      steps: [
        {
          say: 'Here\'s a powerful idea. A mass on a spring and an L C circuit obey the same equation, just with different letters. Learn the dictionary once, and everything you know about oscillators carries over.',
          do: async (s, o) => {
            await s.all(o.ms.fadeIn(), o.t1.fadeIn());
            await s.all(o.lc.draw(), o.t2.fadeIn());
          },
        },
        {
          say: 'Charge on the capacitor plays the role of position. It\'s the thing that sloshes back and forth.',
          do: async (s, o) => {
            await s.all(o.ms.fadeOut(), o.lc.fadeOut(), o.t1.fadeOut(), o.t2.fadeOut());
            await o.head.fadeIn();
            await o.rows[0].fadeIn({ shift: [0, 10] });
          },
        },
        { say: 'Current is the rate of change of charge, just as velocity is the rate of change of position.', do: (s, o) => o.rows[1].fadeIn({ shift: [0, 10] }) },
        {
          say: 'Inductance is inertia. A mass resists changes in velocity; an inductor resists changes in current. Neither one cares how fast things are going, only about changing it.',
          do: async (s, o) => {
            await o.rows[2].fadeIn({ shift: [0, 10] });
            await s.ring(o.rows[2], { color: 'yellow', shape: 'box', pad: 4 });
          },
        },
      ],
    },
    {
      id: 'analogy-2',
      title: 'Spring and circuit: energy and frequency',
      scene(s) {
        return analogyTable(s, 3);
      },
      steps: [
        { say: 'The capacitor is the spring. The more charge you pile on, the harder it pushes back, just like $F = kx${F equals k x}.', do: (s, o) => o.rows[3].fadeIn({ shift: [0, 10] }) },
        { say: 'And a small capacitance is a stiff spring, so k corresponds to one over C.', do: (s, o) => s.ring(o.rows[3], { color: 'yellow', shape: 'box', pad: 4 }) },
        { say: 'Stored energy: the spring\'s one half k x squared becomes the capacitor\'s Q squared over two C, energy in the electric field between the plates.', do: (s, o) => o.rows[4].fadeIn({ shift: [0, 10] }) },
        { say: 'Energy of motion: one half m v squared becomes one half L I squared, energy in the magnetic field of the coil.', do: (s, o) => o.rows[5].fadeIn({ shift: [0, 10] }) },
        {
          say: 'So substitute m becomes L, and k becomes one over C, into $\\omega = \\sqrt{k/m}${omega equals the square root of k over m}. You get the L C frequency, $\\omega = 1/\\sqrt{LC}${omega equals one over the square root of L C}. No new physics needed.',
          do: async (s, o) => {
            await o.rows[6].fadeIn({ shift: [0, 10] });
            await s.surround(o.rows[6], { color: C.green }).draw();
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'analogy-L',
      kind: 'try',
      title: 'Inductance in the spring picture',
      say: 'Which mechanical quantity plays the part of inductance?',
      prompt: 'In the mass-on-a-spring analogy, which mechanical quantity plays the role of **inductance $L$**?',
      figure(s) {
        twoSystems(s, true);
      },
      answer: { type: 'choice', value: 'mass' },
      choices: [
        { id: 'stiffness', label: 'Stiffness $k$', why: 'Stiffness is the capacitor\u2019s partner, as $1/C$: the restoring push.' },
        { id: 'position', label: 'Position $x$', why: 'Position matches the charge $Q$, the thing that sloshes back and forth.' },
        { id: 'mass', label: 'Mass $m$', why: 'Right: both resist changes in motion. A mass resists changes in velocity ($F = ma$), an inductor resists changes in current ($\\mathcal E = -L\\,dI/dt$).' },
        { id: 'velocity', label: 'Velocity $v$', why: 'Velocity matches the current $I = dQ/dt$, the rate of change.' },
        { id: 'ke', label: 'Kinetic energy $\\tfrac12 mv^2$', why: 'That matches the energy stored in the inductor, $\\tfrac12 LI^2$, not $L$ itself.' },
      ],
      hint: 'Which mechanical quantity resists changes in velocity?',
      solution: [
        '**Mass.** Both resist **changes** in motion: a mass resists changes in velocity ($F = ma$), an inductor resists changes in current ($\\mathcal E = -L\\,dI/dt$).',
        `The formulas agree: for $L = 2$ mH and $C = 5\\ \\mu$F, $1/\\sqrt{LC} = ${num(W_Q)}$ rad/s, and $\\sqrt{k/m}$ with $k = 1/C$, $m = L$ gives the same $${num(springOmega(1 / CQ, LQ))}$ rad/s.`,
        'Stiffness $k$ is the capacitor\u2019s partner, as $1/C$.',
      ],
    },
    {
      id: 'dictionary',
      kind: 'blanks',
      title: 'Fill in the dictionary',
      say: 'Fill in the dictionary from memory.',
      prompt: 'Complete the spring \u2194 LC translation.',
      lines: [
        ['x \\;\\leftrightarrow\\;', { id: 'x', chips: ['Q', 'I', 'L', 'V'], answer: 'Q' }],
        ['m \\;\\leftrightarrow\\;', { id: 'm', chips: ['L', 'C', '1/C', 'R'], answer: 'L' }],
        ['k \\;\\leftrightarrow\\;', { id: 'k', chips: ['C', '1/C', 'L', '1/L'], answer: '1/C' }],
        ['\\tfrac12 mv^2 \\;\\leftrightarrow\\;', { id: 'u', chips: ['\\tfrac12 LI^2', '\\tfrac12 CV^2', 'Q^2/2C', '\\tfrac12 LQ^2'], answer: '\\tfrac12 LI^2' }],
        ['\\omega = \\sqrt{k/m} \\;\\to\\; \\omega =', { id: 'w', chips: ['1/\\sqrt{LC}', '\\sqrt{LC}', '\\sqrt{L/C}', '\\sqrt{C/L}'], answer: '1/\\sqrt{LC}' }],
      ],
      solution: [
        'Displacement $x \\leftrightarrow Q$: the charge is what sloshes back and forth, and $I = dQ/dt$ plays the velocity $v = dx/dt$.',
        'Inertia $m \\leftrightarrow L$: a mass resists changes in velocity ($F = ma$), an inductor resists changes in current ($\\mathcal E_L = -L\\,dI/dt$).',
        'Stiffness $k \\leftrightarrow 1/C$: the capacitor pushes back with $V = Q/C$ just as a spring pushes with $F = kx$, so a small $C$ is a stiff spring.',
        'Kinetic energy $\\tfrac12 mv^2 \\leftrightarrow \\tfrac12 LI^2$ (and $\\tfrac12 kx^2 \\leftrightarrow Q^2/2C$). Substituting into $\\omega = \\sqrt{k/m}$ gives $\\sqrt{(1/C)/L} = 1/\\sqrt{LC}$.',
      ],
    },
    // ------------------------------------------------ RL circuits
    {
      id: 'rl-rise',
      title: 'The RL circuit',
      scene(s) {
        const c = circuit(s, {
          xs: [110, 400], top: 130, bottom: 405, visible: false,
          cols: [[{ id: 'bat', kind: 'bat', label: '\\mathcal E', side: 'left' }], [{ id: 'L', kind: 'L', label: 'L' }]],
          rails: [[{ id: 'sw', kind: 'switch' }, { id: 'R', kind: 'R', label: 'R' }]],
        });
        const p = rlPanel(s, { x: 680, y: 290, width: 400, height: 280 });
        const jump = p.ax.graph((t) => (t < 1 ? 0 : IF0), { domain: [0, 2], color: C.muted, width: 3, dash: true, visible: false });
        const tauLaw = T(s, '\\tau = L/R', 230, 455, { size: 40 });
        const m1 = p.ax.marker(TAU0 * 1000, { graph: p.rise, color: C.teal, label: '\\tau', visible: false });
        const m5 = p.ax.marker(5 * TAU0 * 1000, { graph: p.rise, color: C.muted, label: '5\\tau', visible: false });
        const pct = T(s, `${Math.round(AT_1TAU * 100)}\\%\\ \\text{at}\\ \\tau,\\ \\ ${Math.floor(AT_5TAU * 1000) / 10}\\%\\ \\text{at}\\ 5\\tau`, 680, 500, { size: 30 });
        const law = T(s, 'I(t) = \\dfrac{\\mathcal E}{R}\\left(1 - e^{-t/\\tau}\\right)', 230, 530, { size: 32, color: C.green });
        return { c, p, jump, tauLaw, m1, m5, pct, law };
      },
      steps: [
        { say: 'Now the R L circuit: a battery, a resistor, and an inductor in series.', do: (s, o) => o.c.draw({ duration: 1400 }) },
        {
          say: 'Close the switch, and the current can\'t jump straight to the emf over R, the way it would with a resistor alone. The inductor\'s back emf holds it back.',
          do: async (s, o) => {
            await s.all(o.p.ax.draw(), o.p.names.fadeIn());
            await o.c.parts.sw.close();
            await s.all(o.p.final.fadeIn(), o.p.finalLab.fadeIn());
            await o.jump.draw();
          },
        },
        {
          say: 'The current climbs smoothly, quickly at first, then more slowly, with time constant $\\tau = L/R${tau equals L over R}.',
          do: async (s, o) => {
            await o.jump.fadeOut();
            await o.p.rise.draw({ duration: 2200 });
            await o.tauLaw.write();
          },
        },
        {
          say: 'After one tau it\'s reached sixty-three percent of its final value; after five, over ninety-nine.',
          do: async (s, o) => {
            await o.m1.draw();
            await o.m5.draw();
            await o.pct.fadeIn();
          },
        },
        { say: 'It\'s the same exponential shape as charging a capacitor.', do: (s, o) => o.law.write() },
      ],
    },
    {
      id: 'rl-demo',
      title: 'Changing L and R',
      scene(s) {
        const p = rlPanel(s, { x: 470, y: 380, width: 720, height: 280 });
        const [lx] = p.ax.toStage([0, 0]);
        const vals = TL(s, `L = ${L0}\\ \\text{H},\\ R = ${R0}\\ \\Omega:\\ \\tau = ${num(TAU0 * 1000)}\\ \\text{ms},\\ I_f = ${num(IF0)}\\ \\text{A}`, lx, 55, { size: 30, color: C.teal });
        const slowG = p.ax.graph((t) => rlCurrent(EMF, R0, 2 * L0, t / 1000), { domain: [0, 140], color: C.blue, width: 4, visible: false });
        const slowT = TL(s, `L = ${2 * L0}\\ \\text{H}:\\ \\tau = ${num(TAU_L2 * 1000)}\\ \\text{ms}`, lx, 102, { size: 30, color: C.blue });
        const fastG = p.ax.graph((t) => rlCurrent(EMF, 2 * R0, L0, t / 1000), { domain: [0, 140], color: C.green, width: 4, visible: false });
        const fastT = TL(s, `R = ${2 * R0}\\ \\Omega:\\ \\tau = ${num(TAU_R2 * 1000)}\\ \\text{ms},\\ I_f = ${num(IF_R2)}\\ \\text{A}`, lx, 149, { size: 30, color: C.green });
        return { p, vals, slowG, slowT, fastG, fastT };
      },
      steps: [
        {
          say: 'Close the switch, and watch the current climb.',
          do: async (s, o) => {
            await s.all(o.p.ax.draw(), o.p.names.fadeIn(), o.p.final.fadeIn(), o.p.finalLab.fadeIn());
            await o.p.rise.draw({ duration: 2000 });
          },
        },
        { say: 'With half a henry and twenty ohms, tau is twenty-five milliseconds, and the current heads for half an amp.', do: (s, o) => o.vals.fadeIn() },
        {
          say: 'Double L to one henry: tau doubles to fifty milliseconds, and the climb is slower.',
          do: async (s, o) => {
            await o.slowG.draw({ duration: 2000 });
            await o.slowT.fadeIn();
          },
        },
        {
          say: 'Double R to forty ohms instead: tau halves to twelve and a half milliseconds, so it\'s faster, but the final current is only a quarter amp.',
          do: async (s, o) => {
            await o.fastG.draw({ duration: 1600 });
            await o.fastT.fadeIn();
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'rl-not-rc',
      title: 'RL is not RC',
      scene(s) {
        const x1 = 400;
        const x2 = 720;
        const head = s.group(T(s, 'RC', x1, 80, { size: 40, color: C.muted }), T(s, 'RL', x2, 80, { size: 40, color: C.muted }));
        const r1 = s.group(TL(s, '\\text{time constant}', 60, 170, { size: 30, color: C.muted }), T(s, '\\tau = RC', x1, 170), T(s, '\\tau = L/R', x2, 170));
        const r2 = s.group(TL(s, '\\text{bigger } R', 60, 250, { size: 30, color: C.muted }), T(s, '\\text{slower}', x1, 250), T(s, '\\text{faster}', x2, 250, { color: C.green }));
        const r3 = s.group(TL(s, '\\text{just after}', 60, 360, { size: 30, color: C.muted }), T(s, '\\text{plain wire}', x1, 360), T(s, '\\text{blocks } (I = 0)', x2, 360));
        const r4 = s.group(TL(s, '\\text{long after}', 60, 440, { size: 30, color: C.muted }), T(s, '\\text{blocks}', x1, 440), T(s, '\\text{plain wire}', x2, 440));
        const flip = s.line(60, 305, 900, 305, { color: C.muted, width: 2, dash: true, visible: false });
        return { head, r1, r2, r3, r4, flip };
      },
      steps: [
        { say: 'Careful: R L is not R C.', do: (s, o) => o.head.fadeIn() },
        {
          say: 'In R C, a bigger resistor makes things slower. In R L, tau is L over R, so a bigger resistor makes things faster.',
          do: async (s, o) => {
            await o.r1.fadeIn();
            await o.r2.fadeIn();
          },
        },
        { say: 'And the roles flip at the moment of switching.', do: (s, o) => o.flip.draw() },
        { say: 'A capacitor starts out acting like a plain wire, and ends up blocking current.', do: (s, o) => s.all(o.r3.fadeIn(), o.r4.fadeIn()) },
        {
          say: 'An inductor starts out blocking, with zero current, and ends up acting like a plain wire.',
          do: async (s, o) => {
            await s.ring(o.r3, { color: 'yellow', shape: 'box', pad: 4 });
            await s.ring(o.r4, { color: 'yellow', shape: 'box', pad: 4 });
          },
        },
      ],
    },
    {
      id: 'rl-instant',
      kind: 'try',
      title: 'The instant after closing',
      say: 'What does the current do the moment the switch closes?',
      prompt: 'A battery, resistor, and inductor are in series with an open switch. The instant **after** you close the switch, what is the current?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'full', label: '$\\mathcal E/R$ right away, as with a plain resistor', why: 'That ignores the inductor: its current cannot jump, so it cannot reach $\\mathcal E/R$ in zero time.' },
        { id: 'zero', label: 'Zero: the inductor\u2019s back emf equals the battery voltage at that instant', why: 'Right: the current was zero and cannot jump, so all of $\\mathcal E$ appears across the inductor as back emf.' },
        { id: 'infinite', label: 'Infinite for an instant, then it settles', why: 'That is the capacitor-like intuition of a sudden surge. An inductor does the opposite: it forbids sudden changes.' },
        { id: 'frac', label: '$0.63\\,\\mathcal E/R$', why: '$63\\%$ is reached after one time constant $\\tau = L/R$, not at $t = 0$.' },
      ],
      hint: 'Can an inductor\u2019s current change in zero time? What would $dI/dt$ be?',
      solution: [
        'An inductor will not let its current jump: a jump would need an infinite $dI/dt$ and so an infinite back emf. The current was zero, so it is still zero just after closing.',
        `All of the battery\u2019s voltage appears across the inductor as back emf ($\\mathcal E = L\\,dI/dt$, so $dI/dt = \\mathcal E/L$). For $\\mathcal E = ${EMF}$ V and $L = 0.5$ H the current starts climbing at $${num(EMF / 0.5)}$ A/s.`,
        `The current then climbs toward $\\mathcal E/R$ with $\\tau = L/R$: $63\\%$ after one $\\tau$ (that is where $0.63$ comes from), $99\\%$ after five. With $L = 0.5$ H and $R = 10\\ \\Omega$, $\\tau = ${num(TAU_INSTANT * 1000)}$ ms.`,
      ],
    },
    {
      id: 'rl-double-r',
      kind: 'try',
      title: 'Double the resistance',
      say: 'Now a trap that catches people who learned R C first.',
      prompt: 'In an RL circuit with a battery, you replace the resistor with one of **twice** the resistance (same $L$, same battery). What happens to the time constant and the final current?',
      answer: { type: 'choice', value: 'half-half' },
      choices: [
        { id: 'double-half', label: '$\\tau$ doubles, final current halves', why: 'That is the RC rule $\\tau = RC$. In RL the resistor is in the denominator: $\\tau = L/R$.' },
        { id: 'half-half', label: '$\\tau$ halves, final current halves', why: `Right: $\\tau = L/R$ drops to ${num(rlTau(L0, 2 * R0) / rlTau(L0, R0))} of its value, and $\\mathcal E/R$ halves too.` },
        { id: 'half-same', label: '$\\tau$ halves, final current stays the same', why: 'The final current is $\\mathcal E/R$: the inductor is a plain wire by then, so the resistor alone sets it.' },
        { id: 'same-half', label: '$\\tau$ stays the same, final current halves', why: 'The time constant depends on $R$ as well as $L$: $\\tau = L/R$.' },
      ],
      hint: 'Write both: $\\tau = L/R$ and $I_f = \\mathcal E/R$.',
      solution: [
        `$\\tau = L/R$: for $L = ${L0}$ H, $R = ${R0}\\ \\Omega$ gives $${num(TAU0 * 1000)}$ ms; $R = ${2 * R0}\\ \\Omega$ gives $${num(TAU_R2 * 1000)}$ ms. Half.`,
        `$I_f = \\mathcal E/R$: $${num(IF0)}$ A becomes $${num(IF_R2)}$ A. Also half.`,
        'A bigger resistor makes RL faster but weaker, the opposite of RC, where a bigger resistor slows the charging.',
      ],
    },
    {
      id: 'rl-late',
      kind: 'try',
      title: 'Long after closing',
      say: 'And long after the switch closes?',
      prompt: 'An ideal inductor (no resistance in its wire) is in series with a resistor and a battery $\\mathcal E$. Long after the switch closes, what is the voltage across the inductor?',
      answer: { type: 'choice', value: 'zero' },
      choices: [
        { id: 'zero', label: '$0$', why: 'Right: the current is steady, so $dI/dt = 0$ and $\\mathcal E_L = -L\\,dI/dt = 0$. The inductor acts like a plain wire.' },
        { id: 'emf', label: '$\\mathcal E$', why: 'That is the voltage across it at $t = 0$, when the current is changing fastest.' },
        { id: 'half', label: '$\\mathcal E/2$', why: 'There is no even split: the inductor\u2019s voltage depends on $dI/dt$, which dies away.' },
        { id: 'LI', label: '$LI$', why: '$LI$ is the flux linkage (in webers), not a voltage. The voltage is $L\\,dI/dt$.' },
      ],
      hint: 'What is $dI/dt$ once the current has settled?',
      solution: [
        'Long after closing, the current has settled at $\\mathcal E/R$ and no longer changes: $dI/dt = 0$.',
        'So $\\mathcal E_L = -L\\,dI/dt = 0$: an ideal inductor is a plain wire in steady state, and the whole battery voltage sits across the resistor.',
      ],
    },
    {
      id: 'rl-tau',
      kind: 'workout',
      title: 'Current in a rising RL circuit',
      say: 'Work through a full RL problem.',
      prompt: RL_BASE.prompt,
      answer: RL_BASE.answer,
      hints: RL_BASE.hints,
      solution: RL_BASE.solution,
      rubric: [
        'Computed $\\tau = L/R$ in seconds (or ms) before using it.',
        'Used the final current $\\mathcal E/R$ as the amplitude, not $\\mathcal E/L$.',
        'Used $1 - e^{-t/\\tau}$ for the rise (not $e^{-t/\\tau}$).',
        'Converted the answer to mA.',
      ],
      generate(rand) {
        return rlItem({ emf: rand.pick([6, 9, 12, 24]), R: rand.pick([10, 20, 30, 40, 60]), L: rand.pick([0.2, 0.3, 0.6, 1.2]), k: rand.pick([0.5, 1, 2, 3]) });
      },
    },
    // ------------------------------------------------ LC oscillations
    {
      id: 'lc-slosh',
      title: 'Energy that sloshes',
      scene(s) {
        const c = lcLoop(s, { left: 140, right: 420, top: 160, bottom: 440 });
        const cy = 300;
        const top = T(s, '+\\,+\\,+', 140, cy - 50, { color: C.red });
        const bot = T(s, '-\\,-\\,-', 140, cy + 50, { color: C.blue });
        const topR = T(s, '-\\,-\\,-', 140, cy - 50, { color: C.blue });
        const botR = T(s, '+\\,+\\,+', 140, cy + 50, { color: C.red });
        const iTop = s.arrow(230, 125, 330, 125, { color: C.teal, width: 5, visible: false });
        const iLab = T(s, 'I', 280, 95, { color: C.teal });
        const bArrow = s.arrow(470, 360, 470, 240, { color: C.purple, width: 5, visible: false });
        const bLab = T(s, 'B', 500, 300, { color: C.purple });
        const bars = energyBars(s, { x: 620, base: 450, hmax: 300, uE: 1 });
        return { c, top, bot, topR, botR, iTop, iLab, bArrow, bLab, bars };
      },
      steps: [
        {
          say: 'Now connect a charged capacitor to an inductor, with no resistor.',
          do: async (s, o) => {
            await o.c.draw({ duration: 1200 });
            await s.all(o.top.fadeIn(), o.bot.fadeIn(), o.bars.frame.fadeIn(), o.bars.e.fadeIn());
          },
        },
        {
          say: 'The capacitor starts to discharge through the coil, but the inductor slows the current\'s growth.',
          do: async (s, o) => {
            await s.all(o.iTop.draw(), o.iLab.fadeIn(), o.bars.b.fadeIn());
            await o.bars.set(0.75, 1600);
          },
        },
        {
          say: 'By the time the capacitor is empty, the current is at its peak, and the inductor won\'t let it stop.',
          do: async (s, o) => {
            await s.all(o.top.fadeOut(), o.bot.fadeOut(), o.bars.set(0, 1400), o.iTop.setEnds(200, 125, 360, 125, { duration: 1400 }), o.bArrow.draw(), o.bLab.fadeIn());
          },
        },
        {
          say: 'It keeps pushing charge onto the other plate, until the capacitor is charged the opposite way. Then it all runs back.',
          do: async (s, o) => {
            await s.all(o.bars.set(1, 1400), o.topR.fadeIn(), o.botR.fadeIn(), o.iTop.fadeOut(), o.iLab.fadeOut(), o.bArrow.fadeOut(), o.bLab.fadeOut());
            await s.all(o.topR.fadeOut(), o.botR.fadeOut(), o.bars.set(0, 1200));
            await s.all(o.top.fadeIn(), o.bot.fadeIn(), o.bars.set(1, 1200));
          },
        },
        {
          say: 'The energy sloshes between the capacitor\'s electric field and the inductor\'s magnetic field, exactly like a mass trading spring energy for kinetic energy.',
          do: async (s, o) => {
            for (let k = 0; k < 2; k++) {
              await o.bars.set(0, 900);
              await o.bars.set(1, 900);
            }
          },
        },
      ],
    },
    {
      id: 'lc-frequency',
      title: 'The LC frequency',
      scene(s) {
        const law = T(s, '\\omega = \\dfrac{1}{\\sqrt{LC}},\\qquad f = \\dfrac{\\omega}{2\\pi}', 480, 90, { size: 46 });
        const slow = T(s, '\\text{bigger } L\\ (\\text{inertia})\\ \\text{or bigger } C\\ (\\text{softer spring}) \\Rightarrow \\text{slower}', 480, 200, { size: 30 });
        const quad = T(s, 'C \\to 4C:\\quad \\omega \\to \\omega/\\sqrt4 = \\omega/2', 480, 270, { size: 34, color: C.orange });
        const ex1 = TL(s, 'L = 2\\ \\text{mH},\\ C = 5\\ \\mu\\text{F}', 120, 370);
        const ex2 = TL(s, `\\omega = 1/\\sqrt{(2\\times10^{-3})(5\\times10^{-6})} = ${num(W_Q)}\\ \\text{rad/s}`, 120, 430);
        const ex3 = TL(s, `f = ${num(W_Q)}/2\\pi = ${num(F_Q)}\\ \\text{Hz}`, 120, 490, { color: C.green });
        const ex4 = TL(s, `C = 20\\ \\mu\\text{F}:\\ f = ${num(F_Q4)}\\ \\text{Hz}`, 120, 550, { color: C.muted });
        return { law, slow, quad, ex1, ex2, ex3, ex4 };
      },
      steps: [
        { say: 'The frequency: $\\omega = 1/\\sqrt{LC}${omega equals one over the square root of L C}, and f is omega over two pi.', do: (s, o) => o.law.write() },
        { say: 'A bigger L, more inertia, or a bigger C, a softer spring, means a slower oscillation.', do: (s, o) => o.slow.fadeIn() },
        { say: 'And because of the square root, quadrupling either one only halves the frequency.', do: (s, o) => o.quad.write() },
        {
          say: 'With two millihenries and five microfarads, omega is ten thousand radians per second, about sixteen hundred hertz.',
          do: async (s, o) => {
            await o.ex1.fadeIn();
            await o.ex2.write();
            await o.ex3.write();
          },
          hold: 2500,
        },
        { say: 'Four times the capacitance: about eight hundred hertz, half as fast.', do: (s, o) => o.ex4.fadeIn() },
      ],
    },
    {
      id: 'lc-quad-c',
      kind: 'try',
      title: 'Four times the capacitance',
      say: 'Try the square root rule yourself.',
      prompt: 'An LC circuit oscillates at frequency $f$. You swap in a capacitor with **four times** the capacitance. The new frequency is $f$ times what? Enter a number.',
      answer: { type: 'number', value: F_RATIO, tol: 0.01 },
      hint: '$\\omega = 1/\\sqrt{LC}$: what does $C \\to 4C$ do to $\\sqrt{LC}$?',
      solution: [
        `$\\omega = 1/\\sqrt{LC}$, so $C \\times 4$ multiplies $\\sqrt{LC}$ by $\\sqrt4 = 2$ and $\\omega$ by $1/2$: the factor is $${num(F_RATIO)}$.`,
        `For $L = 2$ mH: $C = 5\\ \\mu$F rings at $${num(F_Q)}$ Hz, $C = 20\\ \\mu$F at $${num(F_Q4)}$ Hz.`,
        'Spring version: a softer spring ($k \\to k/4$) oscillates at half the frequency.',
      ],
    },
    {
      id: 'lc-zero-charge',
      kind: 'try',
      title: 'When the charge passes zero',
      say: 'What is the current when the capacitor is empty?',
      prompt: 'In an oscillating LC circuit, at the instant the capacitor\u2019s charge passes through **zero**, the current is\u2026',
      answer: { type: 'choice', value: 'max' },
      choices: [
        { id: 'zero', label: 'zero too, since there is nothing to push it', why: 'The inductor keeps the current going: it resists changes, so the current is at its peak when the push vanishes.' },
        { id: 'max', label: 'at its maximum: all the energy is in the inductor\u2019s magnetic field', why: 'Right: $U_E = 0$, so all the energy is $\\tfrac12 LI^2$, like a mass passing the middle at top speed.' },
        { id: 'half', label: 'half its maximum', why: 'Energy is conserved and $U_E = 0$ here, so $U_B$ holds all of it, and the current is at its full maximum.' },
        { id: 'reversing', label: 'reversing direction', why: 'The current reverses when the charge is at its maximum, not when it is zero.' },
      ],
      hint: 'Think of the mass on a spring passing through the middle.',
      solution: [
        'Think of the mass passing through the middle: zero displacement, top speed. Energy is conserved, so $U_E = 0$ means $U_B = \\tfrac12 LI^2$ holds all of it.',
        `Example: $100\\ \\mu$C on $5\\ \\mu$F stores $${num(U_ZERO * 1000)}$ mJ; a quarter period later $q = 0$ and $\\tfrac12 LI^2 = ${num(ZERO.UB * 1000)}$ mJ with $I = ${num(Math.abs(ZERO.i))}$ A (for $L = 2$ mH).`,
        'The current reverses when the **charge** is maximum, not when it is zero.',
      ],
    },
    {
      id: 'rank-lc',
      kind: 'try',
      title: 'Rank the frequencies',
      say: 'Rank three circuits by frequency.',
      prompt: 'Three LC circuits: **A** has $L = 1$ mH, $C = 4\\ \\mu$F; **B** has $L = 4$ mH, $C = 4\\ \\mu$F; **C** has $L = 2$ mH, $C = 1\\ \\mu$F. Rank them from **highest** to **lowest** oscillation frequency.',
      answer: { type: 'choice', value: RANK_ORDER },
      choices: [
        { id: 'c-a-b', label: 'C, A, B', why: `Right: the products $LC$ are $2$, $4$ and $16$ (in $10^{-9}$), and the smallest $LC$ rings fastest: $${fHz('c')}$, $${fHz('a')}$, $${fHz('b')}$ Hz.` },
        { id: 'b-a-c', label: 'B, A, C', why: 'That is the order of $LC$ itself, but $\\omega = 1/\\sqrt{LC}$: a bigger product means a lower frequency.' },
        { id: 'a-c-b', label: 'A, C, B', why: 'That ranks by $L$ alone. Only the product $LC$ matters, and C has the smallest.' },
        { id: 'a-b-c', label: 'A, B, C', why: 'That ignores $C$ entirely. Compare the products $LC$.' },
      ],
      hint: 'Only the product $LC$ matters. Compute it for each.',
      solution: [
        '$\\omega = 1/\\sqrt{LC}$: the frequency depends only on the product $LC$, and a smaller product means a higher frequency.',
        '$LC$: A $= 4\\times10^{-9}$, B $= 16\\times10^{-9}$, C $= 2\\times10^{-9}\\ \\text{s}^2$.',
        `So C ($${fHz('c')}$ Hz) > A ($${fHz('a')}$ Hz) > B ($${fHz('b')}$ Hz).`,
      ],
    },
    {
      id: 'lc-twin',
      title: 'Charge against time',
      scene(s) {
        const p = panel(s, { x: 480, y: 280, width: 780, height: 320, range: [0, 2.5, -1.25, 1.25], xName: 't\\ (\\text{ms})', yName: 'Q/Q_0' });
        const g4 = p.ax.graph((t) => Math.cos((2 * Math.PI * t) / (T_TWIN4 * 1000)), { color: C.ink, width: 5, n: 500, visible: false });
        const g9 = p.ax.graph((t) => Math.cos((2 * Math.PI * t) / (T_TWIN9 * 1000)), { color: C.blue, width: 4, n: 500, visible: false });
        const per = s.brace(...p.ax.toStage([T_TWIN4 * 1000, 1.05]), ...p.ax.toStage([2 * T_TWIN4 * 1000, 1.05]), { label: `T = ${num(T_TWIN4 * 1000, 2)}\\ \\text{ms}`, side: 'above', size: 30 });
        per.hide();
        const lab4 = TL(s, `4\\ \\text{mH},\\ 4\\ \\mu\\text{F}:\\ ${num(F_TWIN4)}\\ \\text{Hz}`, 90, 490, { size: 30 });
        const twin = TL(s, 'Q = Q_0\\cos\\omega t \\leftrightarrow x = A\\cos\\omega t', 420, 48, { size: 30, color: C.muted });
        const lab9 = TL(s, `9\\ \\mu\\text{F}:\\ f = ${num(F_TWIN9)}\\ \\text{Hz}`, 90, 545, { size: 30, color: C.blue });
        const ratio = TL(s, `T_9/T_4 = \\sqrt{9/4} = ${num(T_TWIN9 / T_TWIN4)}`, 520, 545, { size: 30, color: C.green });
        return { p, g4, g9, per, lab4, twin, lab9, ratio };
      },
      steps: [
        {
          say: 'Charge on the capacitor against time: with four millihenries and four microfarads, the circuit rings at about twelve hundred sixty hertz.',
          do: async (s, o) => {
            await s.all(o.p.ax.draw(), o.p.names.fadeIn());
            await o.g4.draw({ duration: 2200 });
            await o.lab4.fadeIn();
          },
        },
        {
          say: 'One period lasts about eight tenths of a millisecond, and the cosine is the same one a mass on a spring traces.',
          do: async (s, o) => {
            await o.per.fadeIn();
            await o.twin.fadeIn();
          },
        },
        {
          say: 'With nine microfarads instead, the cosine stretches out: about eight hundred forty hertz.',
          do: async (s, o) => {
            await o.g9.draw({ duration: 2200 });
            await o.lab9.fadeIn();
          },
        },
        { say: 'Two and a quarter times the capacitance gives one and a half times the period: the square root again.', do: (s, o) => o.ratio.write() },
      ],
    },
    {
      id: 'energy-trade',
      title: 'Two energies trading places',
      scene(s) {
        const per = T_TWIN4 * 1000;
        const p = panel(s, { x: 480, y: 290, width: 780, height: 320, range: [0, 2 * per, 0, 1.2], xName: 't', yName: 'U/U_{\\text{total}}' });
        const uE = p.ax.graph((t) => Math.cos((2 * Math.PI * t) / per) ** 2, { color: C.orange, width: 5, n: 500, visible: false });
        const uB = p.ax.graph((t) => Math.sin((2 * Math.PI * t) / per) ** 2, { color: C.purple, width: 5, n: 500, visible: false });
        const tot = p.ax.graph(() => 1, { color: C.muted, width: 3, dash: true, visible: false });
        const lE = TL(s, 'U_E = \\dfrac{Q^2}{2C}\\ \\ \\text{(charge)}', 90, 520, { size: 30, color: C.orange });
        const lB = TL(s, 'U_B = LI^2/2\\ \\ \\text{(current)}', 520, 520, { size: 30, color: C.purple });
        const mk = p.ax.marker(per / 4, { graph: uB, color: C.yellow, label: 'Q = 0,\\ I_{\\max}', visible: false });
        const totLab = T(s, 'U_E + U_B = \\text{constant}', 480, 70, { size: 34, color: C.green });
        return { p, uE, uB, tot, lE, lB, mk, totLab };
      },
      steps: [
        {
          say: 'So, two kinds of field energy, trading places.',
          do: async (s, o) => {
            await s.all(o.p.ax.draw(), o.p.names.fadeIn());
            await s.all(o.uE.draw({ duration: 2000 }), o.uB.draw({ duration: 2000 }));
          },
        },
        { say: 'An L C circuit stores energy alternately in an electric field, charge on the capacitor, and a magnetic field, current in the coil.', do: (s, o) => s.all(o.lE.fadeIn(), o.lB.fadeIn()) },
        { say: 'Charge is at its maximum when the current is zero, and the other way around.', do: (s, o) => o.mk.draw() },
        {
          say: 'And the total stays constant.',
          do: async (s, o) => {
            await o.tot.draw();
            await o.totLab.write();
          },
        },
      ],
    },
    periodLab,
    {
      id: 'tuning',
      title: 'Tuning, and what comes next',
      scene(s) {
        const p = panel(s, { x: 480, y: 250, width: 760, height: 280, range: [300, 1300, 0, 120], xName: 'f\\ (\\text{kHz})', yName: 'I\\ (\\text{mA})' });
        const curve = (C_) => (f) => rlcCurrent(TUNE.V0, TUNE.R, TUNE.L, C_, f * 1e3) * 1000;
        const g = p.ax.graph(curve(TUNE.C), { color: C.teal, width: 4, n: 3000, visible: false });
        const g2 = p.ax.graph(curve(C_1000), { color: C.teal, width: 4, n: 3000, visible: false });
        const st1 = p.ax.marker(530, { color: C.muted, label: '530', visible: false });
        const st2 = p.ax.marker(1000, { color: C.muted, label: '1000', visible: false });
        const dial = TL(s, `C: 365\\ \\text{pF} \\to ${num(C_1000 * 1e12)}\\ \\text{pF}`, 90, 445, { size: 30, color: C.teal });
        const eWave = sinePath(s, 120, 840, 330, 50, 2.5, { color: C.orange });
        const bWave = sinePath(s, 120, 840, 330, 22, 2.5, { color: C.purple, dash: true });
        const wLab = TL(s, '\\vec E,\\ \\vec B\\ \\text{traveling}', 640, 245, { size: 30 });
        const trade = T(s, '\\text{LC circuit:}\\ U_E \\rightleftarrows U_B', 480, 130, { size: 36 });
        return { p, g, g2, st1, st2, dial, eWave, bWave, wLab, trade };
      },
      steps: [
        {
          say: 'Two consequences. First, tuning.',
          do: async (s, o) => {
            await s.all(o.p.ax.draw(), o.p.names.fadeIn(), o.st1.draw(), o.st2.draw());
          },
        },
        {
          say: 'An L C circuit responds strongly only to signals near its own frequency, so turning a radio dial, which changes C, picks one station out of all those in the air.',
          do: async (s, o) => {
            await o.g.draw({ duration: 1800 });
            await s.all(o.g.fadeOut(), o.g2.fadeIn(), o.dial.fadeIn());
          },
        },
        {
          say: 'Second, and bigger: the L C circuit trades energy between an electric and a magnetic field.',
          do: async (s, o) => {
            await s.all(o.p.ax.fadeOut(), o.p.names.fadeOut(), o.g2.fadeOut(), o.st1.fadeOut(), o.st2.fadeOut(), o.dial.fadeOut());
            await o.trade.fadeIn();
          },
        },
        {
          say: 'In empty space, a changing E makes B, and a changing B makes E, directly, with no wires... and the pair travels.',
          do: async (s, o) => {
            await o.eWave.draw({ duration: 1600 });
            await o.bWave.draw({ duration: 1600 });
            await o.wLab.fadeIn();
          },
        },
        { say: 'That\'s an electromagnetic wave, where the next chapter starts.', do: (s, o) => s.all(o.eWave.indicate(), o.bWave.indicate()) },
      ],
    },
    tunerLab,
    // ------------------------------------------------ practice
    {
      id: 'lc-freq',
      kind: 'workout',
      title: 'Frequency of an LC circuit',
      say: 'Compute an L C frequency by hand.',
      prompt: `A $${LCF.L * 1000}\\ \\text{mH}$ inductor is connected to a charged $${LCF.C * 1e6}\\ \\mu\\text{F}$ capacitor. Find the oscillation frequency $f$, **in Hz**.`,
      answer: { type: 'number', value: LCF_F, tol: LCF_F * 0.01 },
      hints: [
        'The capacitor discharges through the coil and the charge sloshes back and forth: an oscillator with $m \\to L$ and $k \\to 1/C$. What is its angular frequency?',
        'Convert to SI first (henries and farads), then $\\omega = 1/\\sqrt{LC}$.',
        'The question asks for $f$ in hertz, not $\\omega$: divide by $2\\pi$.',
      ],
      solution: [
        '**Picture.** With no resistor, the charge sloshes between the plates through the coil: the spring analogy with $m \\to L$, $k \\to 1/C$ turns $\\omega = \\sqrt{k/m}$ into $\\omega = 1/\\sqrt{LC}$, and $f = \\omega/2\\pi$.',
        `**SI units.** $L = ${LCF.L * 1000}\\ \\text{mH} = ${LCF.L}\\ \\text{H}$, $C = ${LCF.C * 1e6}\\ \\mu\\text{F} = ${num(LCF.C * 1e5)}\\times10^{-5}\\ \\text{F}$.`,
        `**Substitute.** $LC = ${num(LCF.L * LCF.C * 1e7)}\\times10^{-7}\\ \\text{s}^2$, so $\\sqrt{LC} = ${num(Math.sqrt(LCF.L * LCF.C) * 1e4)}\\times10^{-4}\\ \\text{s}$ and $\\omega = 1/\\sqrt{LC} = ${num(LCF_W, 4)}\\ \\text{rad/s}$.`,
        `**Result.** $f = \\dfrac{\\omega}{2\\pi} = \\dfrac{${num(LCF_W, 4)}\\ \\text{rad/s}}{2\\pi} \\approx ${num(LCF_F, 3)}\\ \\text{Hz}$.`,
        `**Check.** Units: $\\text{H·F} = \\text{s}^2$, so $1/\\sqrt{LC}$ is in $\\text{s}^{-1}$. Compare with the lecture's $2$ mH, $5\\ \\mu$F circuit at $${num(F_Q)}$ Hz: here $LC$ is ${num((LCF.L * LCF.C) / (LQ * CQ))} times bigger, so $f$ is $\\sqrt{${num((LCF.L * LCF.C) / (LQ * CQ))}} = ${num(Math.sqrt((LCF.L * LCF.C) / (LQ * CQ)))}$ times smaller.`,
      ],
      rubric: [
        'Converted mH and $\\mu$F to H and F.',
        'Used $\\omega = 1/\\sqrt{LC}$ (not $\\sqrt{LC}$ or $\\sqrt{L/C}$).',
        'Divided by $2\\pi$ to go from rad/s to Hz.',
      ],
    },
    {
      id: 'coil-energy',
      kind: 'workout',
      title: 'Energy in a solenoid',
      say: 'Now build an inductor from its geometry and fill it with energy.',
      prompt: `A long solenoid has $n = ${COIL.n}$ turns per meter, cross-section $A = ${COIL.A * 1e4}\\ \\text{cm}^2$ and length $\\ell = ${COIL.len * 100}\\ \\text{cm}$. It carries $I = ${COIL.I}\\ \\text{A}$. How much energy is stored in its magnetic field, **in mJ**? ($\\mu_0 = 4\\pi\\times10^{-7}\\ \\text{T·m/A}$)`,
      answer: { type: 'number', value: COIL_U * 1000, tol: COIL_U * 1000 * 0.015 },
      hints: [
        'The energy of a current-carrying coil is $\\tfrac12 LI^2$, so you need $L$ first, from the coil\'s geometry.',
        'Inductance of a long solenoid: $L = \\mu_0 n^2 A\\ell$, with $A$ in m² ($1\\ \\text{cm}^2 = 10^{-4}\\ \\text{m}^2$) and $\\ell$ in m.',
        'Then $U_B = \\tfrac12 LI^2$ in joules; multiply by 1000 for mJ.',
      ],
      solution: [
        '**Picture.** Building up the current against the coil\'s back emf took work, now stored in its magnetic field as $U_B = \\tfrac12 LI^2$. The inductance comes from the geometry: $L = \\mu_0 n^2 A\\ell$ ($n^2$ because more turns make more flux *and* each turn links it).',
        `**SI units.** $A = ${COIL.A * 1e4}\\ \\text{cm}^2 = ${COIL.A}\\ \\text{m}^2$, $\\ell = ${COIL.len * 100}\\ \\text{cm} = ${COIL.len}\\ \\text{m}$.`,
        `**Inductance.** $L = (4\\pi\\times10^{-7}\\ \\text{T·m/A})(${COIL.n}\\ \\text{m}^{-1})^2(${COIL.A}\\ \\text{m}^2)(${COIL.len}\\ \\text{m}) = ${num(COIL_L, 4)}\\ \\text{H} = ${num(COIL_L * 1000)}\\ \\text{mH}$.`,
        `**Energy.** $U_B = \\tfrac12 LI^2 = \\tfrac12(${num(COIL_L, 4)}\\ \\text{H})(${COIL.I}\\ \\text{A})^2 = ${num(COIL_U, 4)}\\ \\text{J} \\approx ${num(COIL_U * 1000)}\\ \\text{mJ}$.`,
        `**Check.** Units: $\\text{H·A}^2 = (\\text{V·s/A})\\text{A}^2 = \\text{V·A·s} = \\text{J}$. Forgetting to square $n$ would give an inductance ${COIL.n} times too small, a sure sign of the slip; a few mH and a few mJ are typical of a small coil at a couple of amps.`,
      ],
      rubric: [
        'Converted cm² to m² ($\\times10^{-4}$) and cm to m.',
        'Squared $n$ in $L = \\mu_0 n^2 A\\ell$.',
        'Used $U_B = \\tfrac12 LI^2$ and reported mJ.',
      ],
    },
    {
      id: 'slosh-derivation',
      kind: 'workout',
      title: 'Derive the energy sloshing',
      say: 'Finally, derive the oscillation from the loop rule.',
      prompt: 'An ideal LC loop starts with charge $Q_0$ on the capacitor and no current. Using the loop rule, **show that** $U = \\dfrac{q^2}{2C} + \\tfrac12 L i^2$ stays constant, that $q(t) = Q_0\\cos\\omega t$ solves the circuit with $\\omega = 1/\\sqrt{LC}$, and that $U_E$ and $U_B$ trade places.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Walk the loop: the capacitor contributes $q/C$, the inductor $L\\,di/dt$, and $i = dq/dt$.',
        'Differentiate $U$ with respect to time and use the loop equation.',
        'Substitute $q = Q_0\\cos\\omega t$ into $\\ddot q = -q/(LC)$, then compute $q^2/2C$ and $\\tfrac12 L i^2$ with $i = \\dot q$ and use $L\\omega^2 = 1/C$.',
      ],
      solution: [
        'Loop rule around the circuit (no resistor): $L\\,\\dfrac{di}{dt} + \\dfrac{q}{C} = 0$ with $i = \\dfrac{dq}{dt}$, so $\\dfrac{d^2q}{dt^2} = -\\dfrac{1}{LC}\\,q$.',
        'Energy: $\\dfrac{dU}{dt} = \\dfrac{q}{C}\\dfrac{dq}{dt} + L\\,i\\,\\dfrac{di}{dt} = i\\left(\\dfrac{q}{C} + L\\dfrac{di}{dt}\\right) = 0$. The total is constant.',
        'Try $q = Q_0\\cos\\omega t$: $\\ddot q = -\\omega^2 q$, which matches when $\\omega^2 = 1/(LC)$, so $\\omega = 1/\\sqrt{LC}$. It satisfies $q(0) = Q_0$ and $i(0) = -Q_0\\omega\\sin 0 = 0$.',
        'Then $U_E = \\dfrac{Q_0^2}{2C}\\cos^2\\omega t$ and $U_B = \\tfrac12 L Q_0^2\\omega^2\\sin^2\\omega t = \\dfrac{Q_0^2}{2C}\\sin^2\\omega t$ (using $L\\omega^2 = 1/C$). They sum to $Q_0^2/2C$ and trade places every quarter period: the spring\u2019s $x = A\\cos\\omega t$ with $m \\to L$, $k \\to 1/C$.',
      ],
      rubric: [
        'Wrote the loop equation $L\\,di/dt + q/C = 0$ with the right signs and $i = dq/dt$.',
        'Showed $dU/dt = 0$ by factoring out $i$.',
        'Checked $q = Q_0\\cos\\omega t$ in the equation and got $\\omega = 1/\\sqrt{LC}$ and the initial conditions.',
        'Showed $U_E \\propto \\cos^2$, $U_B \\propto \\sin^2$, with the same total, using $L\\omega^2 = 1/C$.',
      ],
    },
    {
      id: 'explain-lc',
      kind: 'explain',
      title: 'Why does it keep going?',
      say: 'Last, explain it in your own words.',
      prompt: 'When the capacitor in an LC circuit has fully discharged, why doesn\u2019t the current just stop? Explain the whole cycle and what sets its frequency, using the spring analogy.',
      points: [
        'At $q = 0$ the current is at its maximum and all the energy is in the inductor\u2019s magnetic field, $\\tfrac12 LI^2$.',
        'The inductor opposes any change in current ($\\mathcal E = -L\\,dI/dt$), so the current keeps flowing and charges the capacitor the opposite way.',
        'Energy sloshes between $Q^2/2C$ and $\\tfrac12 LI^2$ with a constant total, like spring and kinetic energy of a mass.',
        'Inductance is the inertia (mass) and $1/C$ the stiffness, so $\\omega = 1/\\sqrt{LC}$: bigger $L$ or $C$ is slower.',
      ],
    },
  ],
};

