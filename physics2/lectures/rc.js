import { C } from '../../lectern/src/core/stage.js';
import { tau, charging, discharging, chargedFraction, remainingFraction, rcSteadyState, rcHalfTime, rcEnergy } from '../model/circuits.js';
import { circuit, flow, currentArrow, num } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

const pc = (x, d = 1) => (100 * x).toFixed(d);

// live demo: 9 V, 4 kΩ and 500 μF, then 8 kΩ, then 1000 μF
const DEMO = { emf: 9, R: 4000, C: 500e-6 };
const DEMO_TAU = tau(DEMO.R, DEMO.C);
const DEMO_TAU_2R = tau(2 * DEMO.R, DEMO.C);
const DEMO_TAU_2C = tau(DEMO.R, 2 * DEMO.C);
const demoV = (R, Cap) => (t) => charging(t, { R, C: Cap, emf: DEMO.emf }).vc;

// carried quizzes
const TAU_Q = tau(2000, 50e-6);
const TWO_TAU = 100 * chargedFraction(2);
const SS = { emf: 12, R1: 2, R2: 4, R3: 6 };
const SSV = rcSteadyState(SS);
const SS_ZERO = ['R1', 'R2', 'R3'].find((k) => Math.abs(SSV.I[k]) < 1e-6);

// energy
const LAB_E = rcEnergy(100e-6, 12);
const EN = { C: 470e-6, emf: 12, R: 2200 };
const EN_E = rcEnergy(EN.C, EN.emf);

// rank the time constants
const RANK_SET = { a: [2000, 100e-6], b: [1000, 300e-6], c: [500, 500e-6] };
const RANK_TAU = Object.fromEntries(Object.entries(RANK_SET).map(([k, [R, Cap]]) => [k, tau(R, Cap)]));
const RANK_ORDER = Object.keys(RANK_TAU).sort((x, y) => RANK_TAU[y] - RANK_TAU[x]).join('');

// blanks: discharge of 200 μF from 10 V through 5 kΩ
const BL = { R: 5000, C: 200e-6, V0: 10 };
const BL_TAU = tau(BL.R, BL.C);
const blV = (n) => discharging(n * BL_TAU, { R: BL.R, C: BL.C, q0: BL.C * BL.V0 }).vc;

// half-life of a discharge
const HL = { R: 10e3, C: 220e-6 };
const HL_T = rcHalfTime(HL.R, HL.C);

// ---------------------------------------------------------------- figure helpers

/**
 * The series RC loop: source column on the left (battery, or a plain wire when `bat` is false), switch and R along
 * the top, C down the right. Returns the circuit plus the two current paths that end at the capacitor plates.
 */
function rcLoop(s, { left = 120, right = 440, top = 150, bottom = 430, bat = true, sw = true, k = 1, labelSize = 32, visible = false } = {}) {
  const rail = [...(sw ? [{ id: 'sw', kind: 'switch' }] : []), { id: 'R', kind: 'R', label: 'R' }];
  const c = circuit(s, {
    xs: [left, right],
    top,
    bottom,
    cols: [bat ? [{ id: 'bat', kind: 'bat', label: '\\mathcal{E}', side: 'left' }] : [], [{ id: 'C', kind: 'C', label: 'C' }]],
    rails: [rail],
    k,
    labelSize,
    visible,
  });
  const cy = c.slot('C').c[1];
  const g = 12 * k;
  const into = [[left, bottom], [left, top], [right, top], [right, cy - g]];
  const outOf = [[right, cy + g], [right, bottom], [left, bottom]];
  const signs = (n, color, y, sym) => s.group(...Array.from({ length: n }, (_, i) => s.tex(sym, { x: right - 32 - (n - 1 - i) * 28, y, size: 30, color, visible: false })));
  return {
    c,
    flows: [flow(s, into, { visible: false }), flow(s, outOf, { visible: false })],
    plus: signs(3, C.red, cy - 34 * k, '+'),
    minus: signs(3, C.blue, cy + 34 * k, '-'),
  };
}
const runFlows = (s, fl, speed, ms) => s.all(...fl.map((f) => f.run(speed, ms)));

/** A plot panel with muted tick texts; `x(v)`, `y(v)` map model values to stage coordinates. */
function panel(s, { x, y, width, height, range, xTicks = [], yTicks = [], xName, yName }) {
  const ax = s.axes({ x, y, width, height, range, labels: false, visible: false });
  const t = (tex, px, py, anchor, color = C.muted) => s.tex(tex, { x: px, y: py, size: 30, color, anchor, visible: false });
  const [ox, oy] = ax.toStage([range[0], range[2]]);
  const frame = s.group(
    ...xTicks.map(([v, tex]) => t(tex, ax.toStage([v, range[2]])[0], oy + 24, [0.5, 0.5])),
    ...yTicks.map(([v, tex]) => t(tex, ox - 12, ax.toStage([range[0], v])[1], [1, 0.5])),
    ...(xName ? [t(xName, ox + width, oy - 26, [1, 0.5], C.ink)] : []),
    ...(yName ? [t(yName, ox + 6, oy - height - 4, [0, 1], C.ink)] : []),
  );
  return { ax, frame, show: () => s.all(ax.fadeIn(), frame.fadeIn()) };
}

/** A dashed horizontal guide across a panel at height v. */
const guide = (s, P, v, color = C.muted) => {
  const [x0, y0] = P.ax.toStage([P.ax.range[0], v]);
  const [x1] = P.ax.toStage([P.ax.range[1], v]);
  return s.line(x0, y0, x1, y0, { color, width: 2, dash: true, visible: false });
};

/** The steady-state quiz circuit: battery, R1 on top, R2 in the middle, R3 in series with C on the right. */
function ssCircuit(s, { k = 1.3, labelSize = 44 } = {}) {
  circuit(s, {
    xs: [140, 480, 820],
    top: 110,
    bottom: 500,
    cols: [
      [{ id: 'bat', kind: 'bat', label: `${SS.emf}\\,\\text{V}`, side: 'left' }],
      [{ id: 'R2', kind: 'R', label: `R_2 = ${SS.R2}\\,\\Omega` }],
      [{ id: 'R3', kind: 'R', label: `R_3 = ${SS.R3}\\,\\Omega` }, { id: 'C', kind: 'C', label: 'C' }],
    ],
    rails: [[{ id: 'R1', kind: 'R', label: `R_1 = ${SS.R1}\\,\\Omega` }], []],
    k,
    labelSize,
  });
}

// ---------------------------------------------------------------- interlude items

/** Charging workout: V_C after t ms, from R (kΩ), C (μF), emf (V). */
function chargeItem({ Rk, Cu, emf, tms }) {
  const T = tau(Rk * 1e3, Cu * 1e-6);
  const Tms = T * 1e3;
  const st = charging(tms / 1e3, { R: Rk * 1e3, C: Cu * 1e-6, emf });
  const x = tms / Tms;
  return {
    prompt: `An empty $${Cu}\\ \\mu\\text{F}$ capacitor is charged by a $${emf}\\ \\text{V}$ battery through a $${Rk}\\ \\text{k}\\Omega$ resistor. What is the capacitor's voltage $${tms}\\ \\text{ms}$ after the switch closes, **in volts**?`,
    answer: { type: 'number', value: st.vc, tol: Math.abs(st.vc) * 0.015 },
    hints: [
      'Everything in an RC circuit runs on one clock: find the time constant $\\tau = RC$ first. Kilohms times microfarads gives milliseconds.',
      `The capacitor starts empty, so use the charging form $V_C = \\mathcal{E}\\,(1 - e^{-t/\\tau})$, with $t$ and $\\tau$ in the same unit.`,
      `You should get $\\tau = ${num(Tms, 4)}\\ \\text{ms}$, so $t/\\tau = ${num(x, 4)}$. Evaluate $e^{-t/\\tau}$ and subtract it from 1.`,
    ],
    solution: [
      `The picture: an empty capacitor charging toward the battery's $${emf}\\ \\text{V}$ through $R$; the voltage climbs fast at first, then levels off. We need how far it has climbed after $${tms}\\ \\text{ms}$.`,
      `$\\tau = RC = (${Rk}\\times 10^{3}\\ \\Omega)(${Cu}\\times 10^{-6}\\ \\text{F}) = ${num(T, 4)}\\ \\text{s} = ${num(Tms, 4)}\\ \\text{ms}$.`,
      `$t/\\tau = ${tms}\\ \\text{ms} / ${num(Tms, 4)}\\ \\text{ms} = ${num(x, 4)}$, so $e^{-t/\\tau} = e^{-${num(x, 4)}} = ${num(Math.exp(-x), 4)}$.`,
      `$V_C = \\mathcal{E}\\,(1 - e^{-t/\\tau}) = ${emf}\\ \\text{V} \\times (1 - ${num(Math.exp(-x), 4)}) = ${num(st.vc, 4)}\\ \\text{V}$.`,
      `Check: the resistor has the rest, $V_R = ${num(st.vr, 4)}\\ \\text{V}$, so the current is $i = V_R/R = ${num(st.i * 1e3, 4)}\\ \\text{mA}$, and $V_R + V_C = ${emf}\\ \\text{V}$. After ${num(x, 3)} time constants the capacitor has ${pc(1 - Math.exp(-x), 0)}% of the emf, as the 63%-per-τ rule suggests.`,
    ],
    data: { Rk, Cu, emf, tms },
  };
}
const CHARGE_BASE = { Rk: 3, Cu: 220, emf: 9, tms: 990 };

// ---------------------------------------------------------------- lecture

export default {
  id: 'rc',
  title: 'RC circuits',
  goals: [
    'Explain why a capacitor charging through a resistor fills gradually, and why the current dies away.',
    'Use the time constant τ = RC and count time constants: 63% after one, about 99% after five.',
    'Write and read the charging and discharging exponentials for q, V and i.',
    'Find currents right after switching (capacitor as a wire) and long afterward (capacitor as a break).',
    'Track the energy: the capacitor stores half of what the battery delivers; the resistor heats with the rest.',
  ],
  beats: [
    // ------------------------------------------------ why it takes time
    {
      id: 'fill-slowly',
      title: 'A capacitor takes time to fill',
      scene(s) {
        const L = rcLoop(s);
        const eqs = [
          s.tex('i_0 = \\dfrac{\\mathcal{E}}{R}', { x: 700, y: 170, size: 40, color: C.teal, visible: false }),
          s.tex('V_C = \\dfrac{q}{C}', { x: 700, y: 290, size: 40, visible: false }),
          s.tex('V_R = \\mathcal{E} - \\dfrac{q}{C}\\ \\downarrow', { x: 700, y: 410, size: 40, visible: false }),
        ];
        const slow = s.tex('\\text{slower and slower}', { x: 700, y: 520, size: 34, color: C.muted, visible: false });
        return { ...L, eqs, slow };
      },
      steps: [
        {
          say: 'Put a capacitor in a circuit, and things start to take time. A resistor alone reacts instantly: the current is $V/R${V over R} the moment you connect it.',
          do: (s, o) => o.c.draw({ duration: 1400 }),
        },
        {
          say: "But a capacitor in series with a resistor fills up gradually. At first it's empty and offers no opposition, so current rushes in at $\\mathcal{E}/R${the emf over R}.",
          do: async (s, o) => {
            await o.c.parts.sw.close();
            await s.all(...o.flows.map((f) => f.fadeIn()), o.eqs[0].write());
            await runFlows(s, o.flows, 160, 1800);
          },
        },
        {
          say: "As charge builds up, the capacitor's own voltage, $q/C${q over C}, pushes back against the battery. The voltage left for the resistor shrinks, and so does the current.",
          do: (s, o) => s.all(o.plus.fadeIn(), o.minus.fadeIn(), o.eqs[1].write(), o.eqs[2].write({ delay: 1200 }), runFlows(s, o.flows, 60, 3200)),
        },
        {
          say: 'The closer it gets to full, the slower it fills.',
          do: (s, o) => s.all(o.slow.fadeIn(), runFlows(s, o.flows, 15, 2400)),
        },
      ],
    },
    {
      id: 'exponential',
      title: 'Rate proportional to what is left',
      scene(s) {
        const loop = s.tex('\\mathcal{E} - iR - \\dfrac{q}{C} = 0', { x: 480, y: 90, size: 44, visible: false });
        const iq = s.tex('i = \\dfrac{dq}{dt}', { x: 480, y: 200, size: 40, color: C.teal, visible: false });
        const de = s.tex('\\dfrac{dq}{dt} = \\dfrac{C\\mathcal{E} - q}{RC}', { x: 480, y: 320, size: 44, visible: false });
        const left = s.tex('\\text{what is left}', { x: 660, y: 320, size: 30, color: C.yellow, anchor: [0, 0.5], visible: false });
        const P = panel(s, { x: 480, y: 500, width: 360, height: 120, range: [0, 5, 0, 1.1], xName: 't', yName: 'q' });
        const curve = P.ax.graph((t) => chargedFraction(t), { domain: [0, 5], color: C.ink, width: 4, visible: false });
        return { loop, iq, de, left, P, curve };
      },
      steps: [
        {
          say: "That \"rate proportional to what's left\" is the signature of an exponential: the same shape as radioactive decay later in the course, or Newton's law of cooling.",
          do: async (s, o) => {
            await o.loop.write();
            await o.iq.fadeIn();
            await o.de.write();
            await o.left.fadeIn();
          },
          hold: 1800,
        },
        {
          say: 'In calculus terms, the loop rule becomes a differential equation, and its solution is an exponential.',
          do: async (s, o) => {
            await o.loop.indicate();
            await o.P.show();
            await o.curve.draw({ duration: 1600 });
          },
        },
        { say: "You don't need to solve it. You need to read its shape.", do: (s, o) => s.all(o.loop.fadeOut(), o.iq.fadeOut(), o.de.shift(0, -110), o.left.shift(0, -110), o.curve.indicate()) },
      ],
    },
    {
      id: 'time-constant',
      title: 'The time constant',
      scene(s) {
        const big = s.tex('\\tau = RC', { x: 230, y: 130, size: 64, color: C.green, visible: false });
        const unit = s.tex('\\Omega\\cdot\\text{F} = \\dfrac{\\text{V}}{\\text{A}}\\cdot\\dfrac{\\text{C}}{\\text{V}} = \\text{s}', { x: 230, y: 240, size: 34, color: C.muted, visible: false });
        const rUp = s.tex('R\\uparrow:\\ i\\ \\text{smaller}', { x: 230, y: 360, size: 36, color: C.teal, visible: false });
        const cUp = s.tex('C\\uparrow:\\ \\text{more } q', { x: 230, y: 440, size: 36, visible: false });
        const P = panel(s, { x: 680, y: 320, width: 400, height: 260, range: [0, 6, 0, 1.1], xTicks: [[1, '\\tau'], [2, '2\\tau']], xName: 't', yName: 'q' });
        const g1 = P.ax.graph((t) => chargedFraction(t), { domain: [0, 6], color: C.muted, width: 4, visible: false });
        const g2 = P.ax.graph((t) => chargedFraction(t / 2), { domain: [0, 6], color: C.ink, width: 4, visible: false });
        const m1 = P.ax.marker(1, { color: C.muted, visible: false });
        const m2 = P.ax.marker(2, { color: C.green, visible: false });
        return { big, unit, rUp, cUp, P, g1, g2, m1, m2 };
      },
      steps: [
        {
          say: 'One number sets how fast an R C circuit responds: the time constant, $\\tau = RC${tau, which equals R times C}.',
          do: async (s, o) => {
            await o.big.write();
            await o.unit.fadeIn();
            await o.P.show();
            await s.all(o.g1.draw({ duration: 1200 }), o.m1.draw());
          },
        },
        {
          say: 'A bigger R means a smaller current to fill with. A bigger C means more charge to deliver.',
          do: async (s, o) => {
            await o.rUp.fadeIn();
            await o.cUp.fadeIn({ delay: 800 });
          },
        },
        { say: 'Either one slows it down, in proportion.', do: (s, o) => s.all(o.g2.draw({ duration: 1400 }), o.m2.draw()) },
      ],
    },
    {
      id: 'tau',
      kind: 'try',
      title: 'Compute a time constant',
      say: 'Put numbers in: find a time constant, minding the prefixes.',
      prompt: 'A $2.0\\ \\text{k}\\Omega$ resistor charges a $50\\ \\mu\\text{F}$ capacitor. What is the time constant, **in seconds**?',
      answer: { type: 'number', value: TAU_Q, tol: 0.002 },
      hint: 'Convert first: $\\text{k} = 10^{3}$ and $\\mu = 10^{-6}$. Then $\\tau = RC$.',
      solution: [
        'The time constant of a series RC circuit is $\\tau = RC$: the one number that sets how fast it charges or discharges.',
        `$\\tau = RC = (2.0\\times 10^{3}\\ \\Omega)(50\\times 10^{-6}\\ \\text{F}) = ${num(TAU_Q)}\\ \\text{s}$.`,
        'Watch the prefixes: kilohms times microfarads is $10^{3}\\cdot 10^{-6} = 10^{-3}$, so $2.0 \\times 50 = 100$ gives $100\\ \\text{ms}$.',
        'Ohms times farads really is seconds: $\\Omega\\cdot\\text{F} = (\\text{V/A})(\\text{C/V}) = \\text{C/A} = \\text{s}$.',
      ],
    },
    // ------------------------------------------------ the curves
    {
      id: 'charging',
      title: 'Charging from empty',
      scene(s) {
        const qEq = s.tex('q = C\\mathcal{E}\\,(1 - e^{-t/\\tau})', { x: 205, y: 165, size: 34, visible: false });
        const iEq = s.tex('i = \\dfrac{\\mathcal{E}}{R}\\,e^{-t/\\tau}', { x: 205, y: 420, size: 34, color: C.teal, visible: false });
        const Q = panel(s, { x: 660, y: 165, width: 460, height: 170, range: [0, 5.4, 0, 1.15], xTicks: [], yTicks: [[1, 'C\\mathcal{E}']], yName: 'q' });
        const I = panel(s, { x: 660, y: 415, width: 460, height: 170, range: [0, 5.4, 0, 1.15], xTicks: [[1, '\\tau'], [5, '5\\tau']], yTicks: [[1, '\\mathcal{E}/R']], xName: 't', yName: 'i' });
        const qg = Q.ax.graph((t) => chargedFraction(t), { domain: [0, 5], color: C.ink, width: 5, visible: false });
        const ig = I.ax.graph((t) => remainingFraction(t), { domain: [0, 5], color: C.teal, width: 5, visible: false });
        const full = guide(s, Q, 1);
        const mq = Q.ax.marker(1, { graph: qg, color: C.green, visible: false });
        const mi = I.ax.marker(1, { graph: ig, color: C.green, visible: false });
        const f1 = s.tex(`e^{-1} = ${remainingFraction(1).toFixed(3)}`, { x: 205, y: 270, size: 34, color: C.green, visible: false });
        const f5 = s.tex(`e^{-5} = ${remainingFraction(5).toFixed(4)}`, { x: 205, y: 540, size: 34, color: C.green, visible: false });
        return { qEq, iEq, Q, I, qg, ig, full, mq, mi, f1, f5 };
      },
      steps: [
        {
          say: 'Charging from empty: $q = C\\mathcal{E}(1 - e^{-t/\\tau})${the charge is C times the emf, times one minus e to the minus t over tau}.',
          do: async (s, o) => {
            await o.qEq.write();
            await o.Q.show();
            await o.qg.draw({ duration: 1800 });
          },
        },
        {
          say: "It climbs toward its final value, $C\\mathcal{E}${C times the emf}, when the capacitor's voltage equals the battery's.",
          do: (s, o) => s.all(o.full.draw({ duration: 900 }), o.qg.indicate()),
        },
        {
          say: 'The current is $\\dfrac{\\mathcal{E}}{R}e^{-t/\\tau}${the emf over R, times e to the minus t over tau}: it decays from its starting value toward zero. Both run on the same clock, $\\tau${tau}.',
          do: async (s, o) => {
            await o.iEq.write();
            await o.I.show();
            await o.ig.draw({ duration: 1800 });
            await s.all(o.mq.draw(), o.mi.draw());
          },
        },
        {
          say: 'The factor $e^{-t/\\tau}${e to the minus t over tau} is the fraction still to go: thirty-seven percent after one tau, and under one percent after five.',
          do: async (s, o) => {
            await o.f1.fadeIn();
            await s.all(o.mq.slideTo(5, { duration: 1600 }), o.mi.slideTo(5, { duration: 1600 }));
            await o.f5.fadeIn();
          },
        },
      ],
    },
    {
      id: 'discharging',
      title: 'Discharging',
      scene(s) {
        const L = rcLoop(s, { left: 90, right: 350, top: 170, bottom: 430, bat: false, sw: false });
        L.plus.show();
        L.minus.show();
        const eq = s.tex('q = Q_0\\,e^{-t/\\tau}', { x: 680, y: 90, size: 40, visible: false });
        const P = panel(s, { x: 680, y: 330, width: 400, height: 280, range: [0, 4, 0, 1.15], xTicks: [[1, '\\tau'], [2, '2\\tau'], [3, '3\\tau']], yTicks: [[1, 'Q_0']], xName: 't', yName: 'q' });
        const g = P.ax.graph((t) => discharging(t, { R: 1, C: 1, q0: 1 }).q, { domain: [0, 4], color: C.ink, width: 5, visible: false });
        const dots = [1, 2, 3].map((n) => {
          const [x, y] = P.ax.toStage([n, remainingFraction(n)]);
          return s.group(s.dot(x, y, { r: 8, color: C.green, visible: false }), s.tex(`${pc(remainingFraction(n), 0)}\\%`, { x: x + 10, y: y - 30, size: 30, color: C.green, anchor: [0, 0.5], visible: false }));
        });
        return { ...L, eq, P, g, dots };
      },
      steps: [
        {
          say: 'Discharging, with the battery removed, the capacitor plays the battery, and pushes current backward through the resistor.',
          do: async (s, o) => {
            await o.c.draw({ duration: 1000 });
            await s.all(...o.flows.map((f) => f.fadeIn()));
            await s.all(runFlows(s, o.flows, -120, 2200), o.plus.fadeOut({ duration: 2200 }), o.minus.fadeOut({ duration: 2200 }));
          },
        },
        {
          say: 'The charge is $q = Q_0 e^{-t/\\tau}${Q naught times e to the minus t over tau}, and the charge, the voltage, and the current all shrink by the same factor every tau.',
          do: async (s, o) => {
            await o.eq.write();
            await o.P.show();
            await o.g.draw({ duration: 1600 });
            await s.stagger(o.dots.map((d) => () => d.fadeIn()), 400);
          },
        },
      ],
    },
    {
      id: 'live-demo',
      title: 'Changing R and C',
      scene(s) {
        const L = rcLoop(s, { left: 120, right: 330, top: 180, bottom: 420 });
        const vals = s.tex(`R = ${DEMO.R / 1000}\\,\\text{k}\\Omega,\\ C = ${DEMO.C * 1e6}\\,\\mu\\text{F}`, { x: 235, y: 500, size: 30, visible: false });
        const vals2 = s.tex(`R = ${(2 * DEMO.R) / 1000}\\,\\text{k}\\Omega,\\ C = ${DEMO.C * 1e6}\\,\\mu\\text{F}`, { x: 235, y: 500, size: 30, color: C.purple, visible: false });
        const vals3 = s.tex(`R = ${DEMO.R / 1000}\\,\\text{k}\\Omega,\\ C = ${2 * DEMO.C * 1e6}\\,\\mu\\text{F}`, { x: 235, y: 500, size: 30, color: C.purple, visible: false });
        const P = panel(s, { x: 690, y: 300, width: 400, height: 300, range: [0, 16, 0, 10.5], xTicks: [[DEMO_TAU, String(DEMO_TAU)], [DEMO_TAU_2R, String(DEMO_TAU_2R)], [10, '10'], [15, '15']], yTicks: [[DEMO.emf, `${DEMO.emf}\\,\\text{V}`]], xName: 't\\ (\\text{s})', yName: 'V_C' });
        const g = P.ax.graph(demoV(DEMO.R, DEMO.C), { domain: [0, 16], color: C.ink, width: 5, visible: false });
        const g2 = P.ax.graph(demoV(2 * DEMO.R, DEMO.C), { domain: [0, 16], color: C.purple, width: 5, visible: false });
        const g3 = P.ax.graph(demoV(DEMO.R, 2 * DEMO.C), { domain: [0, 16], color: C.yellow, width: 5, dash: true, visible: false });
        const m = P.ax.marker(DEMO_TAU, { color: C.green, label: '\\tau', visible: false });
        return { ...L, vals, vals2, vals3, P, g, g2, g3, m };
      },
      steps: [
        {
          say: 'Watch it happen live. With four kilohms and five hundred microfarads, tau is two seconds, marked by the dashed line.',
          do: async (s, o) => {
            await s.all(o.c.draw({ duration: 900 }), o.vals.fadeIn(), o.P.show());
            await o.m.draw();
          },
        },
        {
          say: 'The teal dots show the current, fast at first, then slowing down.',
          do: async (s, o) => {
            await o.c.parts.sw.close();
            await s.all(...o.flows.map((f) => f.fadeIn()), o.plus.fadeIn(), o.minus.fadeIn());
            await s.all(o.g.draw({ duration: 3000 }), (async () => {
              await runFlows(s, o.flows, 140, 1000);
              await runFlows(s, o.flows, 50, 1000);
              await runFlows(s, o.flows, 12, 1000);
            })());
          },
        },
        {
          say: 'Double the resistance, and tau doubles to four seconds: the same climb, stretched out.',
          do: async (s, o) => {
            await s.all(o.vals.fadeOut(), o.vals2.fadeIn(), o.g.recolor(C.muted));
            await s.all(o.g2.draw({ duration: 2000 }), o.m.slideTo(DEMO_TAU_2R));
          },
        },
        {
          say: 'Double the capacitance instead, and the voltage curve lands exactly on top. Only the product $RC${R C} matters.',
          do: async (s, o) => {
            await s.all(o.vals2.fadeOut(), o.vals3.fadeIn());
            await o.g3.draw({ duration: 2000 });
          },
        },
      ],
    },
    // ------------------------------------------------ shortcuts
    {
      id: 'shortcuts',
      title: 'Two shortcuts: t = 0 and long after',
      scene(s) {
        const A = rcLoop(s, { left: 110, right: 370, top: 190, bottom: 450, sw: false });
        const B = rcLoop(s, { left: 545, right: 860, top: 190, bottom: 450, sw: false });
        const tA = s.tex('t = 0', { x: 230, y: 80, size: 40, visible: false });
        const tB = s.tex('t \\to \\infty', { x: 675, y: 80, size: 40, visible: false });
        const ca = A.c.slot('C');
        const wireA = s.line(ca.a[0], ca.a[1], ca.b[0], ca.b[1], { color: C.green, width: 6, visible: false });
        const asWire = s.tex('C \\to \\text{wire}', { x: 230, y: 525, size: 34, color: C.green, visible: false });
        const i0 = currentArrow(s, [135, 190], 'right', { label: 'i_0 = \\mathcal{E}/R', visible: false });
        const asBreak = s.tex('C \\to \\text{break}', { x: 675, y: 525, size: 34, color: C.yellow, visible: false });
        const zero = s.tex('i = 0,\\ V_C = \\mathcal{E}', { x: 672, y: 410, size: 30, color: C.teal, visible: false });
        return { A, B, tA, tB, wireA, asWire, i0, asBreak, zero };
      },
      steps: [
        {
          say: "Here are two shortcuts that answer most questions. Right after a switch moves, a capacitor's voltage can't jump, because its charge needs time to change.",
          do: async (s, o) => {
            await s.all(o.A.c.draw(), o.B.c.draw(), o.tA.fadeIn(), o.tB.fadeIn());
            await o.A.c.parts.C.indicate();
          },
        },
        {
          say: 'So an empty capacitor acts like a wire.',
          do: async (s, o) => {
            await o.wireA.draw();
            await s.all(o.asWire.fadeIn(), o.i0.fadeIn(), ...o.A.flows.map((f) => f.fadeIn()));
            await runFlows(s, o.A.flows, 120, 1500);
          },
        },
        {
          say: 'Long afterward, nothing changes anymore, so no current flows into it: it acts like a break.',
          do: async (s, o) => {
            await s.all(o.B.plus.fadeIn(), o.B.minus.fadeIn());
            const ring = s.surround(o.B.c.parts.C, { color: C.yellow, pad: 14, visible: false });
            await s.all(ring.fadeIn(), o.asBreak.fadeIn(), o.zero.fadeIn());
          },
        },
        { say: 'Use those to find the currents at the start and at the end, without any exponentials.', do: (s, o) => s.all(o.i0.indicate(), o.zero.indicate()) },
      ],
    },
    {
      id: 't0',
      kind: 'try',
      title: 'The instant the switch closes',
      say: 'Use the first shortcut: what does the current do at the very start?',
      prompt: 'An **uncharged** capacitor, a resistor $R$ and a battery $\\mathcal{E}$ are in series. The instant the switch closes, the current is:',
      answer: { type: 'choice', value: 'wire' },
      choices: [
        { id: 'wire', label: '$\\mathcal{E}/R$: the empty capacitor acts like a wire', why: 'Right: with no charge on it, $V_C = q/C = 0$, so the loop rule puts the whole $\\mathcal{E}$ across $R$.' },
        { id: 'blocks', label: 'Zero: a capacitor blocks DC current', why: 'That is the long-time answer, once $V_C$ has risen to $\\mathcal{E}$. At $t = 0$ the plates are empty and push back with no voltage at all.' },
        { id: 'half', label: '$\\mathcal{E}/(2R)$: the voltage is shared between $R$ and $C$', why: 'The capacitor only takes a share of $\\mathcal{E}$ once it holds charge, $V_C = q/C$; at $t = 0$, $q = 0$, so its share is zero.' },
        { id: 'rises', label: 'Zero at first, rising to $\\mathcal{E}/R$ as the capacitor charges', why: 'That is the inductor\'s behaviour (or the charge\'s, not the current\'s). The current starts at its largest and decays: it never rises.' },
      ],
      hint: 'What is $V_C$ when $q = 0$? Then what voltage is left for the resistor?',
      solution: [
        'With no charge on it, $V_C = q/C = 0$, so the loop rule $\\mathcal{E} - iR - q/C = 0$ puts the full $\\mathcal{E}$ across $R$.',
        'So $i = \\mathcal{E}/R$ at $t = 0$, the largest current the circuit will ever have.',
        '"Blocks DC" is the $t \\to \\infty$ answer, once $V_C$ has risen to $\\mathcal{E}$. In between, the current decays from $\\mathcal{E}/R$ toward 0; it never rises.',
      ],
    },
    {
      id: 'no-current',
      kind: 'try',
      title: 'Long after the switch closed',
      say: 'Now the second shortcut, in a bigger circuit.',
      prompt: 'The switch has been closed for a **long time**. Which resistor carries **no current**?',
      figure: (s) => ssCircuit(s),
      answer: { type: 'choice', value: SS_ZERO },
      choices: [
        { id: 'R1', label: `$R_1$ (${SS.R1} Ω, next to the battery)`, why: `$R_1$ is in the loop battery, $R_1$, $R_2$, which stays closed: it carries $${num(SSV.I.R1)}\\ \\text{A}$.` },
        { id: 'R2', label: `$R_2$ (${SS.R2} Ω, the middle branch)`, why: `$R_2$ closes the loop with the battery and $R_1$ without passing the capacitor, so current keeps flowing: $${num(SSV.I.R2)}\\ \\text{A}$.` },
        { id: 'R3', label: `$R_3$ (${SS.R3} Ω, in series with $C$)`, why: 'Right: a fully charged capacitor is a break, and $R_3$ is in series with it, so nothing flows through $R_3$.' },
      ],
      hint: 'Long afterward the capacitor is a break. Which resistor is in series with that break?',
      solution: [
        'Long after switching, the capacitor is fully charged and passes no current, like a break. $R_3$ is in series with it, so its current is 0.',
        `The rest is a simple series loop: $I = \\dfrac{${SS.emf}\\ \\text{V}}{${SS.R1}\\ \\Omega + ${SS.R2}\\ \\Omega} = ${num(SSV.I.R1)}\\ \\text{A}$ through $R_1$ and $R_2$.`,
        `The capacitor sits at the voltage across $R_2$: $V_C = (${num(SSV.I.R2)}\\ \\text{A})(${SS.R2}\\ \\Omega) = ${num(SSV.Vc, 3)}\\ \\text{V}$ (no current in $R_3$ means no drop across it).`,
      ],
    },
    // ------------------------------------------------ counting time constants
    {
      id: 'count-tau',
      title: 'Counting time constants',
      scene(s) {
        const P = panel(s, { x: 480, y: 320, width: 700, height: 360, range: [0, 5.3, 0, 1.1], xTicks: [1, 2, 3, 4, 5].map((k) => [k, `${k}\\tau`]), yTicks: [[0.5, '50\\%'], [1, '100\\%']], xName: 't' });
        const qg = P.ax.graph((t) => chargedFraction(t), { domain: [0, 5.3], color: C.ink, width: 5, visible: false });
        const ig = P.ax.graph((t) => remainingFraction(t), { domain: [0, 5.3], color: C.teal, width: 4, dash: true, visible: false });
        const qName = s.tex('q/C\\mathcal{E}', { x: 860, y: 120, size: 32, anchor: [1, 0.5], visible: false });
        const iName = s.tex('i/i_0', { x: P.ax.toStage([0.55, 0.85])[0], y: P.ax.toStage([0.55, 0.85])[1], size: 32, color: C.teal, anchor: [0, 0.5], visible: false });
        const m = P.ax.marker(0, { graph: qg, color: C.green, visible: false });
        const marks = [1, 2, 3, 5].map((n) => {
          const [x, y] = P.ax.toStage([n, chargedFraction(n)]);
          const [, yi] = P.ax.toStage([n, remainingFraction(n)]);
          return s.group(
            s.dot(x, y, { r: 8, color: C.ink, visible: false }),
            s.dot(x, yi, { r: 7, color: C.teal, visible: false }),
            s.tex(`${pc(chargedFraction(n))}\\%`, { x: x + 8, y: y + 32, size: 30, color: C.green, anchor: [0, 0.5], visible: false }),
          );
        });
        const sum = s.tex('V_R + V_C = \\mathcal{E}', { x: 300, y: 75, size: 34, color: C.muted, visible: false });
        const brk = s.tex('C \\to \\text{break}', { x: 620, y: 75, size: 34, color: C.yellow, visible: false });
        return { P, qg, ig, qName, iName, m, marks, sum, brk };
      },
      steps: [
        {
          say: "Now let's count time constants. At time zero the capacitor is empty, so its voltage is zero, and the whole emf sits across the resistor. The current starts at its maximum, the emf over R. An uncharged capacitor acts like a plain wire.",
          do: async (s, o) => {
            await o.P.show();
            await s.all(o.qg.draw({ duration: 1800 }), o.ig.draw({ duration: 1800 }), o.qName.fadeIn(), o.iName.fadeIn());
            await o.m.draw();
          },
        },
        {
          say: "After one time constant, the charge has reached sixty-three percent of its final value, and the current has fallen to thirty-seven percent. The two always add up to a hundred percent, because the resistor's and the capacitor's voltages add up to the emf.",
          do: async (s, o) => {
            await o.m.slideTo(1);
            await o.marks[0].fadeIn();
            await o.sum.fadeIn({ delay: 1500 });
          },
        },
        {
          say: 'After two tau: eighty-six percent. Each tau closes the same fraction, sixty-three percent, of whatever gap is left. So progress slows down.',
          do: async (s, o) => {
            await s.all(o.m.slideTo(2), o.sum.fadeOut());
            await o.marks[1].fadeIn();
          },
        },
        {
          say: 'After three tau: ninety-five percent, with the current down to five percent.',
          do: async (s, o) => {
            await o.m.slideTo(3);
            await o.marks[2].fadeIn();
          },
        },
        {
          say: "And after five tau: over ninety-nine percent, which counts as full. Now the capacitor's voltage equals the emf, and no current flows. <short pause> A charged capacitor acts like a break in the circuit.",
          do: async (s, o) => {
            await o.m.slideTo(5, { duration: 1600 });
            await o.marks[3].fadeIn();
            await o.brk.fadeIn({ delay: 1500 });
          },
        },
      ],
    },
    {
      id: 'two-tau',
      kind: 'try',
      title: 'Two time constants',
      say: 'How far along is it after two time constants?',
      prompt: 'A capacitor charges from empty. What **percent** of its final charge does it have after **two** time constants? (Answer in %.)',
      answer: { type: 'number', value: TWO_TAU, tol: 0.6 },
      hint: 'The fraction still to go after $t$ is $e^{-t/\\tau}$. Put in $t = 2\\tau$.',
      solution: [
        'Charging from empty: $q = C\\mathcal{E}(1 - e^{-t/\\tau})$, so the fraction of the final charge is $1 - e^{-t/\\tau}$, whatever $R$, $C$ and $\\mathcal{E}$ are.',
        `$\\dfrac{q}{C\\mathcal{E}} = 1 - e^{-2} = 1 - ${remainingFraction(2).toFixed(3)} = ${chargedFraction(2).toFixed(3)}$, which is $${TWO_TAU.toFixed(1)}\\%$.`,
        'Not $2 \\times 63\\% = 126\\%$: each $\\tau$ covers 63% of the *remaining* gap. 63% of the way, then 63% of the last 37%, which adds 23% more.',
      ],
    },
    {
      id: 'double-r',
      kind: 'try',
      title: 'Double the resistance',
      say: 'Double the resistor in a charging circuit. What changes?',
      prompt: 'An RC circuit charges an empty capacitor from a battery. The resistor is replaced by one with **twice** the resistance. What happens to the time constant $\\tau$ and the initial current $i_0$?',
      answer: { type: 'choice', value: 'tau2-i-half' },
      choices: [
        { id: 'tau2-i-half', label: '$\\tau$ doubles, $i_0$ halves', why: 'Right: $\\tau = RC$ is proportional to $R$, and at $t = 0$ the capacitor is a wire, so $i_0 = \\mathcal{E}/R$.' },
        { id: 'tau2-i-same', label: '$\\tau$ doubles, $i_0$ unchanged', why: 'The initial current is set by the resistor alone, $\\mathcal{E}/R$, since the empty capacitor acts like a wire: doubling $R$ halves it.' },
        { id: 'tau-half-i-half', label: '$\\tau$ halves, $i_0$ halves', why: 'A bigger resistance makes the circuit slower, not faster: $\\tau = RC$ grows with $R$.' },
        { id: 'final-half', label: '$\\tau$ doubles and the final charge halves', why: 'The final charge is $C\\mathcal{E}$: no current flows at the end, so $R$ drops out. Only the timing changes.' },
      ],
      hint: 'Use $\\tau = RC$, and the shortcut for $t = 0$.',
      solution: [
        '$\\tau = RC$, so doubling $R$ doubles $\\tau$: the capacitor takes twice as long to fill.',
        'At $t = 0$ the empty capacitor acts like a wire, so $i_0 = \\mathcal{E}/R$: twice the resistance, half the current.',
        'The end state does not care about $R$: the capacitor still finishes at $q = C\\mathcal{E}$. A smaller current for a longer time delivers the same charge.',
      ],
    },
    {
      id: 'rank-tau',
      kind: 'try',
      title: 'Rank the time constants',
      say: 'Rank three circuits by how slowly they respond.',
      prompt: 'Three RC circuits: **(a)** $2\\ \\text{k}\\Omega$ with $100\\ \\mu\\text{F}$, **(b)** $1\\ \\text{k}\\Omega$ with $300\\ \\mu\\text{F}$, **(c)** $500\\ \\Omega$ with $500\\ \\mu\\text{F}$. Rank their time constants, **largest first**.',
      answer: { type: 'choice', value: RANK_ORDER },
      choices: [
        { id: 'bca', label: '(b), (c), (a)', why: `Right: $\\tau_b = ${num(RANK_TAU.b)}\\ \\text{s}$, $\\tau_c = ${num(RANK_TAU.c)}\\ \\text{s}$, $\\tau_a = ${num(RANK_TAU.a)}\\ \\text{s}$.` },
        { id: 'abc', label: '(a), (b), (c)', why: 'That ranks by $R$ alone. The time constant is the product $RC$, and (a) has the smallest capacitor.' },
        { id: 'cba', label: '(c), (b), (a)', why: 'That ranks by $C$ alone. $\\tau = RC$: (c) has the largest $C$ but the smallest $R$.' },
        { id: 'same', label: 'All equal', why: `The products differ: $${num(RANK_TAU.a)}$, $${num(RANK_TAU.b)}$ and $${num(RANK_TAU.c)}\\ \\text{s}$. Doubling one factor and halving the other would keep $\\tau$, but these do not.` },
      ],
      hint: 'Multiply: kilohms times microfarads gives milliseconds.',
      solution: [
        `$\\tau_a = (2000\\ \\Omega)(100\\times 10^{-6}\\ \\text{F}) = ${num(RANK_TAU.a)}\\ \\text{s}$.`,
        `$\\tau_b = (1000\\ \\Omega)(300\\times 10^{-6}\\ \\text{F}) = ${num(RANK_TAU.b)}\\ \\text{s}$; $\\tau_c = (500\\ \\Omega)(500\\times 10^{-6}\\ \\text{F}) = ${num(RANK_TAU.c)}\\ \\text{s}$.`,
        'So (b) > (c) > (a). Neither $R$ nor $C$ alone decides: only the product.',
      ],
    },
    {
      id: 'discharge-direction',
      kind: 'try',
      title: 'Which way during discharge?',
      say: 'When the capacitor discharges, which way does the current go through the resistor?',
      prompt: 'A capacitor is charged through $R$ by a battery. Then the battery is switched out of the loop, so the capacitor discharges through the **same** resistor. Compared with the charging current, the discharge current through $R$:',
      answer: { type: 'choice', value: 'reverse' },
      choices: [
        { id: 'reverse', label: 'flows the opposite way and decays from $Q_0/RC$', why: 'Right: charge leaves the positive plate the way it came in, backward through $R$, and the current decays as the capacitor empties.' },
        { id: 'same', label: 'flows the same way, since the capacitor pushes like the battery did', why: 'The capacitor pushes from its positive plate, which is the plate the battery filled: the charge goes back out the way it came, so the current reverses.' },
        { id: 'zero', label: 'is zero: without a battery nothing drives it', why: 'The charged capacitor is the source now: its voltage $Q_0/C$ drives current through $R$ until it is empty.' },
        { id: 'grows', label: 'starts at zero and grows as the capacitor empties', why: 'The push is $V_C = q/C$, largest at the start. The current is biggest at $t = 0$ and decays.' },
      ],
      hint: 'Which plate is positive, and where does its charge go?',
      solution: [
        'While charging, positive charge flows through $R$ onto the top plate. Discharging, that same charge flows back off the top plate: through $R$ the other way.',
        'The driving voltage is the capacitor\'s own, $V_C = q/C$, so the current starts at $Q_0/(RC)$ and decays as $e^{-t/\\tau}$ along with the charge.',
      ],
    },
    {
      id: 'discharge-blanks',
      kind: 'blanks',
      title: 'A discharge in numbers',
      say: 'Follow a discharge through its first few time constants.',
      prompt: `A $${BL.C * 1e6}\\ \\mu\\text{F}$ capacitor charged to $${BL.V0}\\ \\text{V}$ discharges through $${BL.R / 1000}\\ \\text{k}\\Omega$. Fill in the time constant and the voltage after one and three time constants (to about 1%).`,
      lines: [
        [{ tex: `\\tau = RC = (${BL.R}\\ \\Omega)(${BL.C * 1e6}\\times 10^{-6}\\ \\text{F}) = \\blank{t}\\ \\text{s}`, blanks: { t: { answer: { type: 'number', value: BL_TAU, tol: 0.01 }, hint: `Multiply ${BL.R} by ${BL.C * 1e6}, then keep the $10^{-6}$ from the microfarads: the result is in seconds.` } } }],
        [{ tex: `V_C(\\tau) = ${BL.V0}\\,e^{-1} = \\blank{v1}\\ \\text{V}`, blanks: { v1: { answer: { type: 'number', value: blV(1), tol: 0.05 }, hint: 'After one time constant, 37% is left.' } } }],
        [{ tex: `V_C(3\\tau) = ${BL.V0}\\,e^{-3} = \\blank{v3}\\ \\text{V}`, blanks: { v3: { answer: { type: 'number', value: blV(3), tol: 0.008 }, hint: 'About 5% of the start.' } } }],
      ],
      solution: [
        'Discharging: $V_C = V_0 e^{-t/\\tau}$, so every time constant multiplies the voltage by $e^{-1} \\approx 0.368$.',
        `$\\tau = (${BL.R}\\ \\Omega)(${BL.C * 1e6}\\times 10^{-6}\\ \\text{F}) = ${num(BL_TAU)}\\ \\text{s}$.`,
        `After one $\\tau$: $V_C = ${BL.V0}\\times ${remainingFraction(1).toFixed(3)} = ${num(blV(1))}\\ \\text{V}$. After three: $V_C = ${BL.V0}\\times ${remainingFraction(3).toFixed(4)} = ${num(blV(3))}\\ \\text{V}$.`,
        `Check: three time constants is $${num(3 * BL_TAU)}\\ \\text{s}$, and $0.368^3 \\approx ${remainingFraction(3).toFixed(3)}$: about 5% left, so the capacitor is nearly empty but not yet "done" (that takes about $5\\tau$).`,
      ],
    },
    // ------------------------------------------------ energy
    {
      id: 'energy',
      title: 'Where the energy goes',
      scene(s) {
        const base = 470;
        const H = 300;
        const bar = (x, h, color) => s.rect(x, base - h, 140, h, { color, fill: color, opacity: 0.85, visible: false });
        const bat = bar(150, H, C.teal);
        const cap = bar(410, H / 2, C.green);
        const heat = bar(670, H / 2, C.orange);
        const lab = (tex, x, color = C.ink) => s.tex(tex, { x: x + 70, y: base + 40, size: 32, color, visible: false });
        const lBat = lab('W_{\\text{bat}} = C\\mathcal{E}^2', 150, C.teal);
        const lCap = lab('U_C = C\\mathcal{E}^2/2', 410, C.green);
        const lHeat = lab('\\text{heat in } R', 670, C.orange);
        const nBat = s.tex(`${num(LAB_E.battery * 1e3)}\\ \\text{mJ}`, { x: 220, y: base - H - 30, size: 32, visible: false });
        const nCap = s.tex(`${num(LAB_E.stored * 1e3)}\\ \\text{mJ}`, { x: 480, y: base - H / 2 - 30, size: 32, visible: false });
        const nHeat = s.tex(`${num(LAB_E.heat * 1e3)}\\ \\text{mJ}`, { x: 740, y: base - H / 2 - 30, size: 32, visible: false });
        const given = s.tex('C = 100\\ \\mu\\text{F},\\ \\mathcal{E} = 12\\ \\text{V}', { x: 480, y: 70, size: 32, color: C.muted, visible: false });
        return { bat, cap, heat, lBat, lCap, lHeat, nBat, nCap, nHeat, given };
      },
      steps: [
        {
          say: 'Where does the energy go? The battery pushes a total charge $C\\mathcal{E}${C times the emf} through its full voltage, so it does work $C\\mathcal{E}^2${C times the emf squared}.',
          do: (s, o) => s.all(o.bat.fadeIn({ shift: [0, 20] }), o.lBat.fadeIn()),
        },
        {
          say: 'The capacitor keeps only half of it, $\\tfrac12 C\\mathcal{E}^2${one half C times the emf squared}, because its voltage rose from zero while the charge came in.',
          do: (s, o) => s.all(o.cap.fadeIn({ shift: [0, 20] }), o.lCap.fadeIn()),
        },
        {
          say: 'The other half becomes heat in the resistor, whatever its resistance. A bigger resistor only makes the heating slower.',
          do: (s, o) => s.all(o.heat.fadeIn({ shift: [0, 20] }), o.lHeat.fadeIn()),
        },
        {
          say: 'With a hundred microfarads on twelve volts, the battery delivers fourteen point four millijoules, and the capacitor keeps seven point two.',
          do: async (s, o) => {
            await o.given.fadeIn();
            await s.stagger([() => o.nBat.fadeIn(), () => o.nCap.fadeIn(), () => o.nHeat.fadeIn()], 400);
          },
        },
      ],
    },
    {
      id: 'heat-trap',
      kind: 'try',
      title: 'Heat in a bigger resistor',
      say: 'A trap about the heat: what if the resistor is bigger?',
      prompt: 'An empty capacitor is charged fully by a battery through $R$. It is discharged, then charged again through $2R$. Compared with the first time, the total heat produced in the resistor is:',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'the same', why: 'Right: the heat is always $\\tfrac12 C\\mathcal{E}^2$, the battery\'s $C\\mathcal{E}^2$ minus what the capacitor stores. $R$ only sets how fast it is released.' },
        { id: 'double', label: 'twice as much, since $P = i^2R$ doubles', why: '$P = i^2R$ only doubles at a fixed current. Here the current is halved (at the same fraction of $\\tau$), so the power is $\\tfrac14 \\times 2 = \\tfrac12$ as big, but it lasts twice as long: the heat comes out the same.' },
        { id: 'half', label: 'half as much, since the current is halved', why: 'Halving the current divides $i^2$ by 4, but $R$ doubles and the charging lasts twice as long: $\\tfrac14 \\times 2 \\times 2 = 1$, the same heat.' },
        { id: 'zero', label: 'zero: only the capacitor takes energy', why: 'Any current through a resistor heats it. Exactly half the battery\'s work ends up as heat, however large $R$ is.' },
      ],
      hint: 'Do the energy bookkeeping: battery work, minus energy stored. Does either depend on $R$?',
      solution: [
        'Energy conservation: everything the battery delivers either stays in the capacitor or is dissipated in the resistor.',
        'The battery moves charge $C\\mathcal{E}$ through voltage $\\mathcal{E}$: work $C\\mathcal{E}^2$. The full capacitor stores $\\tfrac12 C\\mathcal{E}^2$.',
        'The rest, $\\tfrac12 C\\mathcal{E}^2$, is heat in the resistor. Neither number involves $R$.',
        'Check with the integral: $\\int_0^\\infty i^2R\\,dt = \\dfrac{\\mathcal{E}^2}{R}\\int_0^\\infty e^{-2t/RC}dt = \\dfrac{\\mathcal{E}^2}{R}\\cdot\\dfrac{RC}{2} = \\tfrac12 C\\mathcal{E}^2$: the $R$ cancels. With $2R$ the current is half as big but lasts twice as long.',
      ],
    },
    // ------------------------------------------------ uses and mistakes
    {
      id: 'uses',
      title: 'Where it shows up',
      scene(s) {
        const items = [
          ['\\text{camera flash, defibrillator}', '\\text{charge slowly, dump fast}'],
          ['\\text{wipers, blinking lights}', '\\text{a delay of a few}\\ \\tau'],
          ['\\text{chips}', 'RC\\ \\text{of wires and gates}'],
        ].map(([a, b], i) => s.group(
          s.tex(a, { x: 50, y: 120 + i * 110, size: 32, anchor: [0, 0.5], visible: false }),
          s.tex(b, { x: 500, y: 120 + i * 110, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }),
        ));
        const rl = s.tex('RL:\\quad \\tau = L/R', { x: 480, y: 500, size: 40, color: C.purple, visible: false });
        return { items, rl };
      },
      steps: [
        {
          say: 'Where does this show up? Camera flashes and defibrillators, which charge slowly from a battery and dump fast through a small resistance. The delay in windshield wipers and blinking lights.',
          do: (s, o) => s.stagger([() => o.items[0].fadeIn(), () => o.items[1].fadeIn()], 1600),
        },
        {
          say: "And every digital circuit, where the R C time of tiny wires and transistor gates limits how fast a chip can switch. In the inductance chapter, you'll meet the R L circuit, which has the same exponential, with tau equal to L over R.",
          do: async (s, o) => {
            await o.items[2].fadeIn();
            await o.rl.fadeIn({ delay: 1500 });
          },
        },
      ],
    },
    {
      id: 'mistakes',
      title: 'Classic mistakes',
      scene(s) {
        const P = panel(s, { x: 360, y: 300, width: 360, height: 260, range: [0, 5.3, 0, 1.3], xTicks: [[1, '\\tau'], [5, '5\\tau']], yTicks: [[1, '100\\%']], xName: 't' });
        const g = P.ax.graph((t) => chargedFraction(t), { domain: [0, 5.3], color: C.ink, width: 5, visible: false });
        const m1 = P.ax.marker(1, { graph: g, color: C.red, label: `${pc(chargedFraction(1), 0)}\\%`, visible: false });
        const m5 = P.ax.marker(5, { graph: g, color: C.green, label: '\\text{full}', visible: false });
        const units = s.tex('\\text{k}\\Omega\\times\\mu\\text{F} = \\text{ms}', { x: 720, y: 300, size: 40, visible: false });
        const cross = s.tex('\\ne \\text{s}', { x: 720, y: 370, size: 36, color: C.red, visible: false });
        return { P, g, m1, m5, units, cross };
      },
      steps: [
        {
          say: 'Two classic mistakes. Reading tau as "the time to fully charge". After one tau, it\'s only sixty-three percent charged; full takes about five tau.',
          do: async (s, o) => {
            await o.P.show();
            await o.g.draw({ duration: 1200 });
            await o.m1.draw();
            await o.m5.draw({ delay: 800 });
          },
        },
        {
          say: 'And unit slips: kilohms times microfarads gives milliseconds, not seconds.',
          do: async (s, o) => {
            await o.units.write();
            await o.cross.fadeIn();
          },
        },
      ],
    },
    // ------------------------------------------------ lab and practice
    {
      id: 'lab-tau',
      kind: 'lab',
      title: 'Lab: designing a time constant',
      say: 'In the lab, design a time constant with real parts.',
      prompt: 'The lab\u2019s **circuit calculator** flips the switch on a real RC circuit and plots what follows, with $\\tau$ and the $63\\,\\%$ level marked. Drag **Time** along the plot to read the values at any moment.',
      tool: 'circuits',
      hide: ['presets', 'notes', 'mode', 'type', 'sw'],
      example: {
        values: { mode: 'step', type: 'RC', sw: 'charge', R: '1000', C: '100', V0: '12', view: 'V', zoom: 0, t: 0.3 },
        steps: [
          { note: '$R = 1000\\ \\Omega$ and $C = 100\\ \\mu$F charging from $12$ V: $\\tau = RC = 0.1$ s. On the plot, at $t = \\tau$ the capacitor is at $63\\,\\%$ of $12$ V, about $7.6$ V; after $5\\tau = 0.5$ s it is practically full.' },
          { note: 'Show is now **Energy** (the numbers are under **Where the energy goes**): the battery delivers $C\\mathcal E^2 = 14.4$ mJ in all, the capacitor keeps half of it, $\\tfrac12 C\\mathcal E^2 = 7.2$ mJ, and the other half becomes heat in $R$, whatever $R$ is.', values: { view: 'E' } },
        ],
      },
      task: {
        prompt: 'A timer needs this capacitor (still $100\\ \\mu$F on $12$ V) to be **full one second** after the switch closes. **Choose $R$.**',
        start: { values: { view: 'V' } },
        check(snap, h) {
          const r = snap.results;
          if (r.error) return r.error;
          if (r.mode !== 'step' || r.type !== 'RC') return 'Keep the RC circuit.';
          if (!h.near(r.C * 1e6, 100)) return 'Keep $C = 100\\ \\mu$F and change $R$.';
          if (typeof r.tau !== 'number') return false;
          if (r.tau >= 0.19 && r.tau <= 0.22) return true;
          return `$\\tau = ${Number(r.tau.toPrecision(3))}$ s, so the capacitor is full after about $5\\tau = ${Number((5 * r.tau).toPrecision(3))}$ s. You want that to be $1$ s.`;
        },
        hint: '"Full" takes about $5\\tau$. So you need $\\tau = 0.2$ s, and $\\tau = RC$.',
        solution: { values: { R: '2000' }, note: '$5\\tau = 1$ s gives $\\tau = 0.2$ s, and $R = \\tau / C = 0.2 / (100\\times 10^{-6}) = 2000\\ \\Omega$. (Exactly $99\\,\\%$ at $1$ s would be $\\tau = 1/\\ln 100 \\approx 0.217$ s, $R \\approx 2.2$ k$\\Omega$.)' },
        success: '**$\\tau = RC \\approx 0.2$ s, so $5\\tau \\approx 1$ s.** One $\\tau$ only gets you to $63\\,\\%$; "full" takes about five.',
      },
    },
    {
      id: 'charging-workout',
      kind: 'workout',
      title: 'Voltage while charging',
      say: 'A full charging problem, every line.',
      ...chargeItem(CHARGE_BASE),
      rubric: [
        'Computed $\\tau = RC$ with the prefixes converted (kΩ × μF = ms).',
        'Used the charging form $V_C = \\mathcal{E}(1 - e^{-t/\\tau})$, not the decay form.',
        'Kept $t$ and $\\tau$ in the same unit and gave $V_C$ in volts.',
      ],
      generate(rand) {
        const Rk = rand.int(1, 10);
        const Cu = rand.pick([47, 100, 220, 330, 470]);
        const emf = rand.pick([6, 9, 12, 24]);
        const tms = Math.round(Rk * Cu * rand.pick([0.5, 1.5, 2, 2.5, 3]));
        return chargeItem({ Rk, Cu, emf, tms });
      },
    },
    {
      id: 'energy-workout',
      kind: 'workout',
      title: 'Energy in a charging circuit',
      say: 'Now the energy bookkeeping, with numbers.',
      prompt: `An empty $${EN.C * 1e6}\\ \\mu\\text{F}$ capacitor is charged fully by a $${EN.emf}\\ \\text{V}$ battery through a $${EN.R / 1000}\\ \\text{k}\\Omega$ resistor. How much energy is turned into **heat in the resistor**, **in mJ**?`,
      answer: { type: 'number', value: EN_E.heat * 1e3, tol: EN_E.heat * 1e3 * 0.015 },
      hints: [
        'The battery moves the final charge $Q = C\\mathcal{E}$ through its full voltage $\\mathcal{E}$.',
        'Heat = battery work minus the energy stored, $\\tfrac12 C\\mathcal{E}^2$. The resistance does not enter.',
        `You should find the battery delivers $${num(EN_E.battery * 1e3, 4)}\\ \\text{mJ}$. How much of it stays in the capacitor?`,
      ],
      solution: [
        'Energy conservation: the battery\'s work goes partly into the capacitor\'s field and the rest into heat in $R$. So find the battery work and the stored energy, and subtract.',
        `Final charge: $Q = C\\mathcal{E} = (${EN.C * 1e6}\\times 10^{-6}\\ \\text{F})(${EN.emf}\\ \\text{V}) = ${num(EN.C * EN.emf * 1e3, 4)}\\ \\text{mC}$.`,
        `Battery work: $W = Q\\mathcal{E} = C\\mathcal{E}^2 = ${num(EN_E.battery * 1e3, 4)}\\ \\text{mJ}$.`,
        `Stored: $U_C = \\tfrac12 C\\mathcal{E}^2 = \\tfrac12(${EN.C * 1e6}\\times 10^{-6}\\ \\text{F})(${EN.emf}\\ \\text{V})^2 = ${num(EN_E.stored * 1e3, 4)}\\ \\text{mJ}$.`,
        `Heat in $R$: $W - U_C = ${num(EN_E.battery * 1e3, 4)} - ${num(EN_E.stored * 1e3, 4)} = ${num(EN_E.heat * 1e3, 4)}\\ \\text{mJ}$. The $${EN.R / 1000}\\ \\text{k}\\Omega$ only sets how long it takes ($\\tau = ${num(tau(EN.R, EN.C), 4)}\\ \\text{s}$).`,
      ],
      rubric: [
        'Found the battery work as $Q\\mathcal{E} = C\\mathcal{E}^2$.',
        'Found the stored energy $\\tfrac12 C\\mathcal{E}^2$.',
        'Took the difference, noted that $R$ does not matter, and gave mJ.',
      ],
    },
    {
      id: 'half-life-derivation',
      kind: 'workout',
      title: 'The half-life of a discharge',
      say: 'Derive how long a discharging capacitor takes to lose half its charge.',
      prompt: 'Starting from $q = Q_0 e^{-t/RC}$, derive the time $t_{1/2}$ for the charge to fall to half, and show that it halves again every $t_{1/2}$. Then evaluate $t_{1/2}$ for $10\\ \\text{k}\\Omega$ and $220\\ \\mu\\text{F}$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Set $q = Q_0/2$ at $t = t_{1/2}$ and cancel $Q_0$.',
        'Take the natural log of $e^{-t_{1/2}/RC} = \\tfrac12$; remember $\\ln\\tfrac12 = -\\ln 2$.',
        'For the second part, write $q(t + t_{1/2})$ as a product of two exponentials and compare it with $q(t)$.',
      ],
      solution: [
        'Half the charge: $\\tfrac12 Q_0 = Q_0 e^{-t_{1/2}/RC}$, so $e^{-t_{1/2}/RC} = \\tfrac12$.',
        'Logs: $-t_{1/2}/RC = \\ln\\tfrac12 = -\\ln 2$, so $t_{1/2} = RC\\ln 2 \\approx 0.693\\,\\tau$.',
        'Every half-life: $q(t + t_{1/2}) = Q_0 e^{-t/RC} e^{-t_{1/2}/RC} = \\tfrac12\\,q(t)$, whatever $t$ is. The same holds for $V_C$ and $i$, and, while charging, for the gap $C\\mathcal{E} - q$ still to fill.',
        `Numbers: $\\tau = (10^{4}\\ \\Omega)(220\\times 10^{-6}\\ \\text{F}) = ${num(tau(HL.R, HL.C))}\\ \\text{s}$, so $t_{1/2} = ${num(tau(HL.R, HL.C))}\\times 0.693 = ${num(HL_T)}\\ \\text{s}$.`,
      ],
      rubric: [
        'Set $q = Q_0/2$ at $t = t_{1/2}$.',
        'Solved with a natural log and kept the sign straight: $t_{1/2} = RC\\ln 2$.',
        'Showed the halving repeats from any starting time.',
        `Evaluated $t_{1/2} \\approx ${num(HL_T)}\\ \\text{s}$.`,
      ],
    },
    {
      id: 'explain-rc',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the whole picture in your own words.',
      prompt: 'Explain why the current in a charging RC circuit starts at $\\mathcal{E}/R$ and dies away exponentially, what the time constant measures, and why the capacitor acts like a wire at first and a break at the end.',
      points: [
        'At $t = 0$ the capacitor holds no charge, so $V_C = 0$ and the whole $\\mathcal{E}$ is across $R$: $i_0 = \\mathcal{E}/R$, like a wire.',
        'As charge builds, $V_C = q/C$ pushes back, leaving less for $R$; the rate of filling is proportional to what is left, which gives an exponential.',
        '$\\tau = RC$ sets the clock: 63% of the way after one $\\tau$, about 99% after five; each $\\tau$ closes 63% of the remaining gap.',
        'At the end $V_C = \\mathcal{E}$, nothing is left for $R$, and no current flows: the full capacitor acts like a break.',
      ],
    },
  ],
};
