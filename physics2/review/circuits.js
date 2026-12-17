/**
 * Final review, section `circuits` · Capacitance, current and resistance, DC circuits and RC circuits, as four topics
 * of practice problems (one per chapter). Every number comes from physics2/model/circuits.js, the review's _lib.js
 * or _circuits.js; physics2/tests/review-circuits.test.js re-derives each key by hand.
 *
 * Topics and items (ids and keys of the older items are progress keys: never rename them):
 *   capacitance   q-cap-series q-dielectric q-isolated q-cap-energy wo-cap-network n-plate-c q-connected-pull
 *                 n-cap-pair q-series-voltage q-c-depends wr-dielectric wr-cap-share
 *   current       q-wire-scale q-terminal q-bulb-r q-drift wo-real-battery wo-wire n-nichrome n-electrons
 *                 q-power-parallel q-max-power q-ohmic wr-emf-r wr-heater
 *   dc-circuits   q-series-bulbs q-parallel-r q-meters wo-ladder wo-two-loop n-req n-divider q-bulb-remove
 *                 q-loop-sign q-voltmeter-load wr-two-loop wr-bulbs
 *   rc            q-tau blanks-rc wo-rc-charge wo-rc-derive explain-rc n-discharge n-half-time q-rc-energy
 *                 q-tau-change q-rc-longtime wr-rc-switch wr-rc-discharge
 *
 * Kinds: q-* quick choices (every option explained), n-* typed numbers, wo-* worked problems (interludes), wr-* written
 * exam problems with checkable parts (practice-bank written items), blanks-*, explain-*. Every builder below makes a
 * fixed item from fixed numbers and a generator's item from random ones (`type` = the generator, for More like this).
 */
import { seriesC, parallelC, capSeriesParallel, capEnergy, capPair, plateState, realBattery, seriesR, parallelR, ladder, twoLoop, twoLoopCramer, charging, discharging, tau, chargedFraction, wireState, resistance, RHO, powerV2R, filamentCurrent, bulbCircuit, bulbPair, rcEnergy } from '../model/circuits.js';
import { circuit, parallelCircuit, num as cnum } from '../lib/circuits.js';
import { check } from '../../lectern/src/core/answer.js';
import { fx, sig, sci, num, choices, quick, timeToFraction } from './_lib.js';
import { capShare, twoReadings, electronCount, divider, loaded, rcSwitch, dischargeHeat } from './_circuits.js';

const uF = 1e-6;

/** 'a' or 'an' before a number as it is read aloud: an 8, an 11, an 18, an 80, an 800. */
const an = (a, v) => (/^(8|1[18](\.|$)|1[18]\d\d(\.|$))/.test(String(v)) ? `${a}n` : a);

// units (TeX, with the thin space before them)
const U = {
  uF: '\\ \\mu\\text{F}', uC: '\\ \\mu\\text{C}', uJ: '\\ \\mu\\text{J}', pF: '\\ \\text{pF}', nC: '\\ \\text{nC}', mJ: '\\ \\text{mJ}',
  V: '\\ \\text{V}', A: '\\ \\text{A}', mA: '\\ \\text{mA}', ohm: '\\ \\Omega', kohm: '\\ \\text{k}\\Omega', W: '\\ \\text{W}',
  s: '\\ \\text{s}', ms: '\\ \\text{ms}', mms: '\\ \\text{mm/s}', kWh: '\\ \\text{kWh}', e20: '\\times 10^{20}',
};

// ---------------------------------------------------------------- item shapes

/** Typed-number fields of a bank item or a written part: v typed in `unit` (a TeX unit from U), 1.5 % tolerance. */
function typed(v, unit, { signed = false } = {}) {
  const spec = num(v);
  return { value: v, check: (t) => check(spec, t), key: `$${sig(v, 3)}${unit}$`, accept: sig(v, 4), inputmode: signed ? 'text' : 'decimal' };
}

/** A checkable number part of a written problem. */
const numPart = (label, prompt, v, unit, solution, o) => ({ label, prompt, kind: 'answer', ...typed(v, unit, o), solution });

/** A checkable choice part: rows [{ label, why }], the right one first, shown in `order` (default: second). */
function choicePart(label, prompt, rows, solution, order = rows.map((_, i) => (i === 0 ? 1 : i === 1 ? 0 : i))) {
  const c = choices(rows, order);
  return { label, prompt, kind: 'choice', choices: c.choices, answer: c.answer.value, solution };
}

/** A part worked on paper (self-graded with the rubric). */
const paperPart = (label, prompt, solution) => ({ label, prompt, solution });

/**
 * A number problem `b` ({ prompt, value, unit, hints, solution, data, figure? }) as a quick typed `try` beat (fixed
 * items: the first hint is the beat's hint, the rest progressive hints in the practice view) or as a generated
 * short-answer bank item.
 */
const asTry = (b) => ({ prompt: b.prompt, answer: num(b.value), hint: b.hints[0], hints: b.hints.slice(1), solution: b.solution, data: b.data, ...(b.figure ? { figure: b.figure } : {}) });
const asAnswer = (b) => ({ kind: 'answer', prompt: b.prompt, ...typed(b.value, b.unit, { signed: b.signed }), hints: b.hints, solution: b.solution, data: b.data, ...(b.figure ? { stage: b.figure } : {}) });
/** A choice problem `b` ({ prompt, rows, hints, solution, data }) as a generated choice item (the view shuffles it). */
function asChoice(b) {
  const c = choices(b.rows, b.rows.map((_, i) => (i + 1) % b.rows.length));
  return { kind: 'choice', prompt: b.prompt, choices: c.choices, answer: c.answer.value, hints: b.hints, solution: b.solution, data: b.data, ...(b.figure ? { stage: b.figure } : {}) };
}
/** A written problem `w` ({ prompt, parts, hints, solution, rubric, data, figure? }) as a generated bank item. */
const asWritten = ({ figure, ...w }) => ({ kind: 'written', ...w, ...(figure ? { stage: figure } : {}) });

// ---------------------------------------------------------------- figures (physics2/lib/circuits.js)

// Labels at size 40 are about 60 px tall and up to 120 px wide; the geometry below keeps every one of them inside the
// stage's 24 px margin (left source labels need the left column at x ≥ 190, top-rail labels the top wire at y ≥ 150,
// right-column labels the right column at x ≤ 760).
const FIG = { k: 1.3, labelSize: 40 };

/** C1 on the top rail, then C2 ∥ C3, on a battery. */
const capNetFig = (L) => (s) => circuit(s, {
  xs: [190, 480, 760], top: 150, bottom: 470, ...FIG,
  cols: [[{ id: 'bat', kind: 'bat', label: L.emf, side: 'left' }], [{ id: 'c2', kind: 'C', label: L.C2 }], [{ id: 'c3', kind: 'C', label: L.C3 }]],
  rails: [[{ id: 'c1', kind: 'C', label: L.C1 }], []],
});

/** R1 on the top rail, then (R2 + R3) ∥ R4. */
const ladderFig = (L) => (s) => parallelCircuit(s, {
  left: 190, right: 760, top: 150, bottom: 490, ...FIG,
  source: { id: 'bat', kind: 'bat', label: L.emf, side: 'left' },
  first: [{ id: 'R1', kind: 'R', label: L.R1 }],
  // columns are listed bottom to top: R2 drawn above R3, as read from the top wire
  branches: [[{ id: 'R3', kind: 'R', label: L.R3 }, { id: 'R2', kind: 'R', label: L.R2 }], [{ id: 'R4', kind: 'R', label: L.R4 }]],
});

/** emf1 and R1 on the left, R3 in the middle, emf2 and R2 on the right (+ terminals up). */
const twoLoopFig = (L) => (s) => circuit(s, {
  xs: [150, 480, 810], top: 110, bottom: 490, ...FIG,
  cols: [
    [{ id: 'e1', kind: 'bat', label: L.emf1, side: 'right' }, { id: 'R1', kind: 'R', label: L.R1, side: 'right' }],
    [{ id: 'R3', kind: 'R', label: L.R3, side: 'right' }],
    [{ id: 'e2', kind: 'bat', label: L.emf2, side: 'left' }, { id: 'R2', kind: 'R', label: L.R2, side: 'left' }],
  ],
});

/** R1 on the top rail, then R2 ∥ R3. */
const reqFig = (L) => (s) => parallelCircuit(s, {
  left: 190, right: 760, top: 150, bottom: 470, ...FIG,
  source: { id: 'bat', kind: 'bat', label: L.emf, side: 'left' },
  first: [{ id: 'R1', kind: 'R', label: L.R1 }],
  branches: [[{ id: 'R2', kind: 'R', label: L.R2 }], [{ id: 'R3', kind: 'R', label: L.R3 }]],
});

/** A divider: R1 on the top rail, R2 down the right (optionally a voltmeter beside it). */
const dividerFig = (L) => (s) => circuit(s, {
  xs: L.meter ? [170, 500, 780] : [200, 620], top: 130, bottom: 460, ...FIG,
  cols: [[{ id: 'bat', kind: 'bat', label: L.emf, side: 'left' }], [{ id: 'R2', kind: 'R', label: L.R2, side: L.meter ? 'left' : 'right' }], ...(L.meter ? [[{ id: 'V', kind: 'V' }]] : [])],
  rails: [[{ id: 'R1', kind: 'R', label: L.R1 }], ...(L.meter ? [[]] : [])],
});

/** Bulb A in series with B ∥ C (identical bulbs). */
const bulbsFig = (s) => circuit(s, {
  xs: [150, 480, 810], top: 140, bottom: 470, ...FIG, labelSize: 46,
  cols: [[{ id: 'bat', kind: 'bat', label: '\\mathcal{E}', side: 'left' }], [{ id: 'B', kind: 'bulb', label: 'B', r: 20 }], [{ id: 'C', kind: 'bulb', label: 'C', r: 20 }]],
  rails: [[{ id: 'A', kind: 'bulb', label: 'A', r: 20 }], []],
});

/** Battery → switch → R1 → node; node → R2 → ground; node → R3 → C → ground. */
const rcSwitchFig = (L) => (s) => circuit(s, {
  xs: [190, 480, 760], top: 150, bottom: 500, ...FIG,
  cols: [
    [{ id: 'bat', kind: 'bat', label: L.emf, side: 'left' }],
    [{ id: 'R2', kind: 'R', label: L.R2 }],
    [{ id: 'R3', kind: 'R', label: L.R3 }, { id: 'C', kind: 'C', label: L.C }],
  ],
  rails: [[{ id: 'S', kind: 'switch', label: 'S', closed: false }, { id: 'R1', kind: 'R', label: L.R1 }], []],
});

// ================================================================ capacitance

// q-cap-series: 2 μF and 3 μF
const CS = { s: seriesC([2, 3]), p: parallelC([2, 3]) };
// q-dielectric: battery stays connected, kappa = 3
const KAPPA = 3;
// q-isolated: charged, isolated, gap doubled (U = Q^2 / 2C)
const ISO = { V: 2, U: 2 };
// q-cap-energy: 4 μF at 10 V then 20 V
const CE = capEnergy(4 * uF, 20) / capEnergy(4 * uF, 10);
// q-series-voltage: 2 μF and 6 μF in series on 12 V
const SV = capPair(2 * uF, 6 * uF, 12, 'series');

/** C1 in series with (C2 || C3) on emf; asks for the charge on C2 (μC). Capacitances in μF. */
function networkItem({ C1, C2, C3, emf }) {
  const r = capSeriesParallel(C1 * uF, C2 * uF, C3 * uF, emf);
  const C23 = C2 + C3;
  return {
    prompt: `Capacitor $C_1 = ${C1}\\ \\mu\\text{F}$ is in series with the parallel pair $C_2 = ${C2}\\ \\mu\\text{F}$ and $C_3 = ${C3}\\ \\mu\\text{F}$, across ${an('a', emf)} $${emf}\\ \\text{V}$ battery (figure). What charge sits on $C_2$, **in μC**?`,
    answer: num(r.Q[1] / uF),
    hints: [
      'Reduce the network to one capacitor: parallel capacitances add, series ones add as reciprocals.',
      'The battery\'s charge $Q = C_\\text{eq}\\mathcal{E}$ sits on $C_1$ and on the pair together; the pair shares one voltage.',
      `Find $V_{23} = Q/C_{23}$, then $Q_2 = C_2V_{23}$.`,
    ],
    solution: [
      `**Picture.** $C_2$ and $C_3$ join the same two wires, so they are in parallel; that pair is in series with $C_1$. The charge on $C_2$ is its share of the pair's charge.`,
      `**Reduce.** Parallel plates add area: $C_{23} = ${C2} + ${C3} = ${C23}\\ \\mu\\text{F}$. In series the voltages add, so reciprocals add: $C_\\text{eq} = \\left(\\dfrac{1}{${C1}} + \\dfrac{1}{${C23}}\\right)^{-1} = ${sig(r.Ceq / uF, 4)}\\ \\mu\\text{F}$.`,
      `**Total charge.** $Q = C_\\text{eq}\\,\\mathcal{E} = (${sig(r.Ceq / uF, 4)}\\ \\mu\\text{F})(${emf}\\ \\text{V}) = ${sig(r.Q[0] / uF, 4)}\\ \\mu\\text{C}$: series elements carry the same charge, so this is on $C_1$ and on the pair as a whole.`,
      `**Walk back out.** $V_{23} = Q/C_{23} = ${sig(r.Q[0] / uF, 4)}/${C23} = ${sig(r.V[1], 4)}\\ \\text{V}$, so $Q_2 = C_2V_{23} = (${C2})(${sig(r.V[1], 4)}) = ${sig(r.Q[1] / uF, 3)}\\ \\mu\\text{C}$.`,
      `**Check.** $V_1 + V_{23} = ${sig(r.V[0], 4)} + ${sig(r.V[1], 4)} = ${emf}\\ \\text{V}$, the emf, and $Q_2 + Q_3 = Q_1$.`,
    ],
    data: { C1, C2, C3, emf },
  };
}

/** The same network as a written problem with checkable parts (generator 'cap-network'). */
function networkWritten({ C1, C2, C3, emf }) {
  const r = capSeriesParallel(C1 * uF, C2 * uF, C3 * uF, emf);
  const C23 = C2 + C3;
  const Ceq = r.Ceq / uF;
  const Q = r.Q[0] / uF;
  const Utot = capEnergy(r.Ceq, emf) / uF;
  return {
    prompt: `Capacitor $C_1 = ${C1}\\ \\mu\\text{F}$ is in series with the parallel pair $C_2 = ${C2}\\ \\mu\\text{F}$, $C_3 = ${C3}\\ \\mu\\text{F}$ across ${an('a', emf)} $${emf}\\ \\text{V}$ battery (figure).`,
    figure: capNetFig({ emf: `${emf}\\,\\text{V}`, C1: `${C1}\\,\\mu\\text{F}`, C2: `${C2}\\,\\mu\\text{F}`, C3: `${C3}\\,\\mu\\text{F}` }),
    parts: [
      numPart('(a)', 'The equivalent capacitance, in μF.', Ceq, U.uF, `$C_{23} = ${C2} + ${C3} = ${C23}\\ \\mu\\text{F}$ (parallel: add); $C_\\text{eq} = \\left(\\tfrac{1}{${C1}} + \\tfrac{1}{${C23}}\\right)^{-1} = ${sig(Ceq, 3)}\\ \\mu\\text{F}$ (series: reciprocals add).`),
      numPart('(b)', 'The charge the battery delivers, in μC.', Q, U.uC, `$Q = C_\\text{eq}\\mathcal{E} = (${sig(Ceq, 4)})(${emf}) = ${sig(Q, 3)}\\ \\mu\\text{C}$; it sits on $C_1$ and on the pair together.`),
      numPart('(c)', 'The voltage across $C_1$, in V.', r.V[0], U.V, `$V_1 = Q/C_1 = ${sig(Q, 4)}/${C1} = ${sig(r.V[0], 3)}\\ \\text{V}$.`),
      numPart('(d)', 'The charge on $C_2$, in μC.', r.Q[1] / uF, U.uC, `$V_{23} = \\mathcal{E} - V_1 = ${sig(r.V[1], 4)}\\ \\text{V}$, $Q_2 = C_2V_{23} = ${sig(r.Q[1] / uF, 3)}\\ \\mu\\text{C}$.`),
      numPart('(e)', 'The total energy stored in the network, in μJ.', Utot, U.uJ, `$U = \\tfrac12 C_\\text{eq}\\mathcal{E}^2 = \\tfrac12(${sig(Ceq, 4)})(${emf})^2 = ${sig(Utot, 3)}\\ \\mu\\text{J}$ (μF × V² gives μJ).`),
    ],
    hints: [
      'Collapse the innermost group first: the parallel pair, then the series combination.',
      'Series elements share a charge; parallel ones share a voltage. Walk back out from $Q = C_\\text{eq}\\mathcal{E}$.',
      'The energy of the whole network is the energy of its equivalent: $\\tfrac12 C_\\text{eq}\\mathcal{E}^2$.',
    ],
    solution: [
      `**Picture.** $C_2$ and $C_3$ share both their wires (parallel); the pair and $C_1$ carry the same charge (series).`,
      `**Reduce.** $C_{23} = ${C23}\\ \\mu\\text{F}$, $C_\\text{eq} = \\dfrac{(${C1})(${C23})}{${C1} + ${C23}} = ${sig(Ceq, 4)}\\ \\mu\\text{F}$.`,
      `**Charge and voltages.** $Q = ${sig(Ceq, 4)} \\times ${emf} = ${sig(Q, 4)}\\ \\mu\\text{C}$; $V_1 = Q/C_1 = ${sig(r.V[0], 4)}\\ \\text{V}$, $V_{23} = Q/C_{23} = ${sig(r.V[1], 4)}\\ \\text{V}$.`,
      `**Charges on the pair.** $Q_2 = ${C2} \\times ${sig(r.V[1], 4)} = ${sig(r.Q[1] / uF, 4)}\\ \\mu\\text{C}$, $Q_3 = ${C3} \\times ${sig(r.V[1], 4)} = ${sig(r.Q[2] / uF, 4)}\\ \\mu\\text{C}$.`,
      `**Energy.** $U = \\tfrac12 C_\\text{eq}\\mathcal{E}^2 = ${sig(Utot, 4)}\\ \\mu\\text{J}$.`,
      `**Check.** $V_1 + V_{23} = ${emf}\\ \\text{V}$ and $Q_2 + Q_3 = Q$; $C_\\text{eq}$ is below $C_1$, as a series combination must be.`,
    ],
    rubric: ['Parallel pair added, series pair by reciprocals.', 'Charge from $C_\\text{eq}\\mathcal{E}$, shared by the series elements.', 'Voltage split, then $Q_2 = C_2V_{23}$.', 'Energy from the equivalent capacitance.'],
    data: { C1, C2, C3, emf },
  };
}

const PAIR_ASK = {
  Ceq: 'What is their equivalent capacitance, **in μF**?',
  Q: 'What charge does the battery move, **in μC**?',
  U: 'What total energy do the two store, **in μJ**?',
  V1: 'What is the voltage across the first one, **in V**?',
};

/** Two capacitors (μF) in series or parallel on emf; ask Ceq (μF), Q from the battery (μC), total U (μJ) or V1 (V). */
function capPairItem({ C1, C2, emf, how, ask }) {
  const r = capPair(C1 * uF, C2 * uF, emf, how);
  const Ceq = r.Ceq / uF;
  const Q = (how === 'series' ? r.Q[0] : r.Q[0] + r.Q[1]) / uF;
  const Utot = (r.U[0] + r.U[1]) / uF;
  const value = { Ceq, Q, U: Utot, V1: r.V[0] }[ask];
  const unit = { Ceq: U.uF, Q: U.uC, U: U.uJ, V1: U.V }[ask];
  const series = how === 'series';
  const last = {
    Ceq: `So $C_\\text{eq} = ${sig(Ceq, 3)}\\ \\mu\\text{F}$.`,
    Q: `**Charge.** $Q = C_\\text{eq}\\mathcal{E} = (${sig(Ceq, 4)}\\ \\mu\\text{F})(${emf}\\ \\text{V}) = ${sig(Q, 3)}\\ \\mu\\text{C}$${series ? ' (the same charge sits on each)' : ` (${sig(r.Q[0] / uF, 4)} on the first plus ${sig(r.Q[1] / uF, 4)} on the second)`}.`,
    U: `**Energy.** $U = \\tfrac12 C_\\text{eq}\\mathcal{E}^2 = \\tfrac12(${sig(Ceq, 4)})(${emf})^2 = ${sig(Utot, 3)}\\ \\mu\\text{J}$ (μF × V² = μJ).`,
    V1: `**Voltage.** $Q = C_\\text{eq}\\mathcal{E} = ${sig(r.Q[0] / uF, 4)}\\ \\mu\\text{C}$ on each, so $V_1 = Q/C_1 = ${sig(r.Q[0] / uF, 4)}/${C1} = ${sig(r.V[0], 3)}\\ \\text{V}$.`,
  }[ask];
  const checkLine = {
    Ceq: series ? `**Check.** A series pair is smaller than either capacitor ($${sig(Ceq, 3)} < ${Math.min(C1, C2)}$): it acts like one capacitor with a thicker gap.` : `**Check.** A parallel pair is bigger than either: it acts like one capacitor with more plate area.`,
    Q: `**Check.** ${series ? `$V_1 + V_2 = ${sig(r.V[0], 3)} + ${sig(r.V[1], 3)} = ${emf}\\ \\text{V}$.` : `Each sits at the full $${emf}\\ \\text{V}$, so their charges add.`}`,
    U: `**Check.** The two energies add up: $${sig(r.U[0] / uF, 4)} + ${sig(r.U[1] / uF, 4)} = ${sig(Utot, 4)}\\ \\mu\\text{J}$.`,
    V1: `**Check.** The smaller capacitor takes the larger voltage ($V \\propto 1/C$ at equal charge), and $V_1 + V_2 = ${sig(r.V[0], 3)} + ${sig(r.V[1], 3)} = ${emf}\\ \\text{V}$.`,
  }[ask];
  return {
    prompt: `${an('A', C1)} $${C1}\\ \\mu\\text{F}$ and ${an('a', C2)} $${C2}\\ \\mu\\text{F}$ capacitor are connected in ${how} across ${an('a', emf)} $${emf}\\ \\text{V}$ battery. ${PAIR_ASK[ask]}`,
    value,
    unit,
    hints: [
      series ? 'In series the two carry the same charge and their voltages add up to the emf.' : 'In parallel both sit at the full emf and their charges add.',
      series ? '$\\dfrac{1}{C_\\text{eq}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}$, then $Q = C_\\text{eq}\\mathcal{E}$.' : '$C_\\text{eq} = C_1 + C_2$, then $Q = C_\\text{eq}\\mathcal{E}$.',
    ],
    solution: [
      `**Picture.** ${series ? 'In series, the charge that leaves one plate of the first capacitor lands on the second: both carry the same $Q$, and their voltages add to the emf.' : 'In parallel, both capacitors are wired straight across the battery: both sit at the emf, and their charges add.'}`,
      `**Combine.** ${series ? `$C_\\text{eq} = \\left(\\dfrac{1}{${C1}} + \\dfrac{1}{${C2}}\\right)^{-1} = \\dfrac{(${C1})(${C2})}{${C1} + ${C2}} = ${sig(Ceq, 4)}\\ \\mu\\text{F}$.` : `$C_\\text{eq} = ${C1} + ${C2} = ${sig(Ceq, 4)}\\ \\mu\\text{F}$.`}`,
      last,
      checkLine,
    ],
    data: { C1, C2, emf, how, ask },
  };
}

/** Parallel plates (area in cm², gap in mm, dielectric kappa) on V volts: ask C (pF) or Q (nC). */
function plateItem({ Acm2, dmm, kappa, V, ask }) {
  const A = Acm2 * 1e-4;
  const d = dmm * 1e-3;
  const s = plateState({ A, d, kappa, V });
  const C = s.C * 1e12;
  const Q = s.Q * 1e9;
  const filled = kappa === 1 ? 'air between them' : `the gap filled with a dielectric of $\\kappa = ${kappa}$`;
  return {
    prompt: `A parallel-plate capacitor has square plates of area $${Acm2}\\ \\text{cm}^2$, $${dmm}\\ \\text{mm}$ apart, with ${filled}. ${ask === 'C' ? 'What is its capacitance, **in pF**?' : `It is connected to ${an('a', V)} $${V}\\ \\text{V}$ battery. What charge is on its positive plate, **in nC**?`}`,
    value: ask === 'C' ? C : Q,
    unit: ask === 'C' ? U.pF : U.nC,
    hints: [
      'Convert to SI first: $1\\ \\text{cm}^2 = 10^{-4}\\ \\text{m}^2$, $1\\ \\text{mm} = 10^{-3}\\ \\text{m}$.',
      `$C = \\kappa\\varepsilon_0 A/d$ with $\\varepsilon_0 = 8.85 \\times 10^{-12}\\ \\text{F/m}$${ask === 'Q' ? ', then $Q = CV$' : ''}.`,
    ],
    solution: [
      `**Picture.** Two plates of area $A$ a distance $d$ apart; the field between them is uniform${kappa === 1 ? '' : ', weakened by the dielectric by the factor $\\kappa$'}.`,
      `**Law.** $C = \\dfrac{\\kappa\\varepsilon_0 A}{d}$${ask === 'Q' ? ' and $Q = CV$' : ''}: capacitance grows with plate area and shrinks with the gap.`,
      `**Substitute.** $A = ${Acm2} \\times 10^{-4} = ${sci(A, 3)}\\ \\text{m}^2$, $d = ${sci(d, 3)}\\ \\text{m}$: $C = \\dfrac{(${kappa})(8.85 \\times 10^{-12})(${sci(A, 3)})}{${sci(d, 3)}} = ${sci(s.C, 3)}\\ \\text{F} = ${sig(C, 3)}\\ \\text{pF}$.`,
      ...(ask === 'Q' ? [`**Charge.** $Q = CV = (${sci(s.C, 4)}\\ \\text{F})(${V}\\ \\text{V}) = ${sci(s.Q, 3)}\\ \\text{C} = ${sig(Q, 3)}\\ \\text{nC}$.`] : []),
      `**Check.** Plates of tens of cm² a fraction of a mm apart give tens to hundreds of pF: a farad would need plates kilometers wide.`,
    ],
    data: { Acm2, dmm, kappa, V, ask },
  };
}

const PC_NAME = { Q: 'charge on the plates', V: 'voltage between the plates', U: 'stored energy', E: 'electric field between the plates' };
const ratioLabel = (r) => (Math.abs(r - 1) < 1e-9 ? '$\\times 1$ (unchanged)' : `$\\times ${cnum(r)}$`);

/**
 * A charged parallel-plate capacitor, battery connected (`mode` 'battery') or isolated, has its gap multiplied by f
 * (`change` 'gap') or is filled with a dielectric of constant f (`change` 'dielectric'): by what factor does Q, V, U
 * or E change? Choice rows from the model's states.
 */
function plateChangeItem({ mode, change, f, ask }) {
  const A = 0.01;
  const d = 1e-3;
  const V0 = 10;
  const start = plateState({ A, d, V: V0 });
  const keep = mode === 'battery' ? { V: V0 } : { Q: start.Q };
  const now = change === 'gap' ? plateState({ A, d: d * f, ...keep }) : plateState({ A, d, kappa: f, ...keep });
  const ratio = (k) => now[k] / start[k];
  const r = ratio(ask);
  const battery = mode === 'battery';
  const fixedTex = battery ? '$V$' : '$Q$';
  const fixedWhy = battery ? 'the battery holds the plates at its emf' : 'the isolated plates have nowhere to send their charge';
  const what = change === 'gap' ? (f === 0.5 ? 'the plate separation is halved' : `the plate separation is made ${f} times as large`) : `a slab of dielectric constant $\\kappa = ${f}$ is slid in to fill the gap`;
  const cStep = change === 'gap' ? `$C = \\varepsilon_0A/d$, so multiplying $d$ by $${cnum(f)}$ multiplies $C$ by $${cnum(ratio('C'))}$.` : `Filling the gap multiplies $C = \\kappa\\varepsilon_0A/d$ by $\\kappa = ${f}$.`;
  const askStep = {
    Q: battery ? `$Q = CV$ with $V$ fixed, so $Q$ follows $C$: $\\times ${cnum(r)}$.` : 'The charge stays: $\\times 1$.',
    V: battery ? 'The voltage is the battery\'s emf: $\\times 1$.' : `$V = Q/C$ with $Q$ fixed, so $V$ follows $1/C$: $\\times ${cnum(r)}$.`,
    U: battery ? `$U = \\tfrac12CV^2$ with $V$ fixed, so $U$ follows $C$: $\\times ${cnum(r)}$.` : `$U = Q^2/2C$ with $Q$ fixed, so $U$ follows $1/C$: $\\times ${cnum(r)}$.`,
    E: change === 'gap'
      ? battery ? `$E = V/d$ with $V$ fixed and $d$ multiplied by $${cnum(f)}$: $\\times ${cnum(r)}$.` : '$E = \\sigma/\\varepsilon_0 = Q/(\\varepsilon_0A)$ does not involve the gap: $\\times 1$.'
      : battery ? '$E = V/d$, and neither $V$ nor $d$ changes: $\\times 1$ (the battery adds free charge to make up for the bound charge on the slab).' : `$E = V/d$ with $V$ divided by $\\kappa$: $\\times ${cnum(r)}$ (the bound charge on the slab's faces cancels part of the field).`,
  }[ask];
  const energy = ask !== 'U' ? null : ratio('C') > 1
    ? battery ? 'The battery pushes on more charge and does work $\\Delta Q\\,V$; half of it is stored, half pulls the plates or the slab in.' : 'The field pulls the plates together (or the slab in) and does work, so the stored energy drops.'
    : battery ? 'Charge flows back into the battery, and you do work pulling against the plates\' attraction.' : 'You do work pulling the attracting plates apart; it is stored in the field.';
  const reason = askStep.replace(/\.$/, '');
  const cands = [1 / r, 1, r * r, f, 1 / f, f * f, 1 / (f * f)];
  const rows = [{ label: ratioLabel(r), why: `Right: ${fixedTex} is fixed (${fixedWhy}). ${reason}.` }];
  const seen = new Set([rows[0].label]);
  for (const c of cands) {
    const label = ratioLabel(c);
    if (seen.has(label) || rows.length === 4) continue;
    seen.add(label);
    let why;
    if (Math.abs(r - 1) > 1e-9 && Math.abs(c * r - 1) < 1e-9) why = `Right size, wrong direction: ${reason}.`;
    else if (Math.abs(c - 1) < 1e-9) why = `Only ${fixedTex} is held fixed here (${fixedWhy}); the ${PC_NAME[ask]} changes with $C$.`;
    else if (Math.abs(r - 1) < 1e-9) why = `That is how $C$ changes (or its square, or inverse); the ${PC_NAME[ask]} does not follow it here: ${reason}.`;
    else why = `No square appears: with ${fixedTex} fixed, each quantity here goes as $C$, as $1/C$ or not at all.`;
    rows.push({ label, why });
  }
  const vR = ratio('V');
  const cR = ratio('C');
  return {
    prompt: `A parallel-plate capacitor is charged by a battery. ${battery ? 'With the battery still connected,' : 'The battery is disconnected, and then'} ${what}. By what factor does the ${PC_NAME[ask]} change?`,
    rows,
    hints: ['First decide what is held fixed: a connected battery fixes $V$, an isolated capacitor keeps $Q$.', change === 'gap' ? 'Then $C = \\varepsilon_0A/d$ tells you how $C$ changes.' : 'Then $C \\to \\kappa C$.'],
    solution: [
      `**What is fixed.** ${fixedTex}: ${fixedWhy}.`,
      `**How $C$ changes.** ${cStep}`,
      `**The ${PC_NAME[ask]}.** ${askStep}`,
      `**Check.** $Q = CV$ before and after: $C \\times ${cnum(cR)}$ and $V \\times ${cnum(vR)}$ give $Q \\times ${cnum(cR * vR)}$, consistent with ${fixedTex} fixed.${energy ? ` ${energy}` : ''}`,
    ],
    data: { mode, change, f, ask },
  };
}

/** Dielectric slab into a charged capacitor (cm², mm, V, kappa), battery kept or removed; written with parts. */
function dielectricItem({ Acm2, dmm, V0, kappa, mode }) {
  const A = Acm2 * 1e-4;
  const d = dmm * 1e-3;
  const s0 = plateState({ A, d, V: V0 });
  const battery = mode === 'battery';
  const s1 = battery ? plateState({ A, d, kappa, V: V0 }) : plateState({ A, d, kappa, Q: s0.Q });
  const C0 = s0.C * 1e12;
  const Q0 = s0.Q * 1e9;
  const U0 = s0.U * 1e9;
  const U1 = s1.U * 1e9;
  const rows = [
    { label: `It is multiplied by ${kappa}`, why: battery ? `Right: $V$ is fixed and $C \\to ${kappa}C$, so $U = \\tfrac12CV^2$ grows by ${kappa}.` : `With $Q$ fixed, $U = Q^2/2C$ goes as $1/C$, so it is divided by ${kappa}.` },
    { label: `It is divided by ${kappa}`, why: battery ? 'Dividing holds when $Q$ is fixed; here the battery keeps $V$ and pushes on more charge.' : `Right: $Q$ is fixed and $C \\to ${kappa}C$, so $U = Q^2/2C$ falls to $1/${kappa}$ of its value.` },
    { label: 'It does not change', why: 'The capacitance changes, and the energy depends on it whichever of $Q$ and $V$ is fixed.' },
    { label: `It is multiplied by ${kappa * kappa}`, why: 'Energy is linear in $C$ (fixed $V$) or in $1/C$ (fixed $Q$); no square of $\\kappa$ appears.' },
  ];
  if (!battery) rows.unshift(rows.splice(1, 1)[0]);
  const third = battery
    ? numPart('(c)', 'The charge on the plates once the slab is in, in nC.', s1.Q * 1e9, U.nC, `$V$ is held at $${V0}\\ \\text{V}$ and $C \\to ${kappa}C_0$, so $Q = ${kappa}Q_0 = ${sig(s1.Q * 1e9, 3)}\\ \\text{nC}$.`)
    : numPart('(c)', 'The voltage between the plates once the slab is in, in V.', s1.V, U.V, `$Q$ stays $${sig(Q0, 4)}\\ \\text{nC}$ and $C \\to ${kappa}C_0$, so $V = Q/C = ${V0}/${kappa} = ${sig(s1.V, 3)}\\ \\text{V}$.`);
  return {
    prompt: `A parallel-plate capacitor has plates of area $${Acm2}\\ \\text{cm}^2$ separated by $${dmm}\\ \\text{mm}$ of air. It is charged by ${an('a', V0)} $${V0}\\ \\text{V}$ battery. ${battery ? 'With the battery **still connected**,' : 'The battery is then **disconnected**, and'} a slab of dielectric constant $\\kappa = ${kappa}$ is slid in to fill the gap.`,
    parts: [
      numPart('(a)', 'The capacitance before the slab goes in, in pF.', C0, U.pF, `$C_0 = \\varepsilon_0A/d = \\dfrac{(8.85 \\times 10^{-12})(${sci(A, 3)})}{${sci(d, 3)}} = ${sig(C0, 3)}\\ \\text{pF}$.`),
      numPart('(b)', 'The charge on the plates before the slab goes in, in nC.', Q0, U.nC, `$Q_0 = C_0V = (${sig(C0, 4)}\\ \\text{pF})(${V0}\\ \\text{V}) = ${sig(Q0, 3)}\\ \\text{nC}$.`),
      third,
      choicePart('(d)', 'How does the stored energy change?', rows, `$U_0 = \\tfrac12C_0V_0^2 = ${sig(U0, 3)}\\ \\text{nJ}$; afterwards $U = ${sig(U1, 3)}\\ \\text{nJ}$.`),
      paperPart('(e)', battery ? 'The battery moves extra charge $\\Delta Q$ through its emf. Compare the work it does with the increase in stored energy: where does the rest go?' : 'The stored energy went down. Where did it go, and is the slab pulled in or must it be pushed?',
        battery ? `The battery does $W = \\Delta Q\\,V = (${sig((s1.Q - s0.Q) * 1e9, 4)}\\ \\text{nC})(${V0}\\ \\text{V}) = ${sig((s1.Q - s0.Q) * V0 * 1e9, 3)}\\ \\text{nJ}$; the stored energy rises by $${sig(U1 - U0, 3)}\\ \\text{nJ}$, exactly half. The other half is the work the field does pulling the slab in (it ends up as the slab's kinetic energy or heat).`
          : `The field pulls the slab in (the bound charges on its faces are attracted to the plates), so the field does work $U_0 - U = ${sig(U0 - U1, 3)}\\ \\text{nJ}$ on the slab, or on the hand that holds it back.`),
    ],
    hints: [
      'Decide what the setup holds fixed: a connected battery fixes $V$; an isolated capacitor keeps $Q$.',
      'Before: $C_0 = \\varepsilon_0A/d$, $Q_0 = C_0V$. After: $C = \\kappa C_0$.',
      battery ? 'With $V$ fixed, $Q = CV$ and $U = \\tfrac12CV^2$ both grow by $\\kappa$.' : 'With $Q$ fixed, $V = Q/C$ and $U = Q^2/2C$ both fall by $\\kappa$.',
    ],
    solution: [
      `**What is fixed.** ${battery ? 'The battery stays connected, so $V = ' + V0 + '\\ \\text{V}$ throughout.' : 'The capacitor is isolated, so its charge $Q_0$ cannot change.'}`,
      `**Before.** $C_0 = \\varepsilon_0A/d = ${sig(C0, 4)}\\ \\text{pF}$, $Q_0 = C_0V_0 = ${sig(Q0, 4)}\\ \\text{nC}$, $U_0 = \\tfrac12C_0V_0^2 = ${sig(U0, 4)}\\ \\text{nJ}$.`,
      `**After.** $C = \\kappa C_0 = ${sig(s1.C * 1e12, 4)}\\ \\text{pF}$; ${battery ? `$Q = CV = ${sig(s1.Q * 1e9, 4)}\\ \\text{nC}$` : `$V = Q_0/C = ${sig(s1.V, 4)}\\ \\text{V}$`}; $U = ${sig(U1, 4)}\\ \\text{nJ}$ (${battery ? `$\\times ${kappa}$` : `$\\div ${kappa}$`}).`,
      `**Energy.** ${battery ? `The battery supplied $\\Delta Q\\,V = ${sig((s1.Q - s0.Q) * V0 * 1e9, 4)}\\ \\text{nJ}$, twice the $${sig(U1 - U0, 4)}\\ \\text{nJ}$ stored: the rest is work done pulling the slab in.` : `The $${sig(U0 - U1, 4)}\\ \\text{nJ}$ lost is the work the field does pulling the slab in.`}`,
      `**Check.** ${battery ? 'More charge at the same voltage: the dielectric lets the plates hold more.' : 'The field inside drops by $\\kappa$ because the slab\'s bound charge cancels part of it, so $V = Ed$ drops by $\\kappa$ too.'}`,
    ],
    rubric: ['Says which of $Q$ and $V$ is fixed, and why.', 'Energy bookkeeping: names where the energy difference goes (the slab is pulled in).'],
    data: { Acm2, dmm, V0, kappa, mode },
  };
}

/** C1 (μF) charged to V0, isolated, then joined + to + with an empty C2: shared charge and lost energy. */
function capShareItem({ C1, V0, C2 }) {
  const r = capShare(C1, V0, C2);
  return {
    prompt: `${an('A', C1)} $${C1}\\ \\mu\\text{F}$ capacitor is charged to $${V0}\\ \\text{V}$ and disconnected from the battery. It is then connected, positive plate to positive plate, across an uncharged $${C2}\\ \\mu\\text{F}$ capacitor.`,
    parts: [
      numPart('(a)', 'The charge on the first capacitor before they are connected, in μC.', r.Q0, U.uC, `$Q_0 = C_1V_0 = (${C1})(${V0}) = ${sig(r.Q0, 3)}\\ \\mu\\text{C}$.`),
      numPart('(b)', 'The common voltage once charge stops flowing, in V.', r.V, U.V, `Charge is conserved and the two end at one voltage: $V = \\dfrac{Q_0}{C_1 + C_2} = \\dfrac{${sig(r.Q0, 4)}}{${C1 + C2}} = ${sig(r.V, 3)}\\ \\text{V}$.`),
      numPart('(c)', 'The final charge on the second capacitor, in μC.', r.Q2, U.uC, `$Q_2 = C_2V = (${C2})(${sig(r.V, 4)}) = ${sig(r.Q2, 3)}\\ \\mu\\text{C}$.`),
      numPart('(d)', 'The energy lost in the process, in μJ.', r.lost, U.uJ, `$U_0 = \\tfrac12C_1V_0^2 = ${sig(r.U0, 4)}\\ \\mu\\text{J}$, $U = \\tfrac12(C_1 + C_2)V^2 = ${sig(r.U, 4)}\\ \\mu\\text{J}$; lost $${sig(r.lost, 3)}\\ \\mu\\text{J}$.`),
      paperPart('(e)', 'Charge is conserved, yet energy is lost. Where does it go?', `It is dissipated while the charge flows: as heat in the connecting wires' resistance and as electromagnetic radiation. However small the resistance, the fraction lost is the same, $C_2/(C_1 + C_2) = ${sig(C2 / (C1 + C2), 3)}$.`),
    ],
    hints: [
      'Once disconnected, the total charge on the connected plates cannot change: that is the conserved quantity, not the energy.',
      'Connected positive to positive, the two capacitors are in parallel and end at one common voltage.',
      '$V = Q_0/(C_1 + C_2)$; compare $\\tfrac12C_1V_0^2$ with $\\tfrac12(C_1 + C_2)V^2$.',
    ],
    solution: [
      `**Picture.** After connecting, the two capacitors share both wires (parallel). Charge flows from the first to the second until their voltages match.`,
      `**Conserved.** No battery: the charge $Q_0 = C_1V_0 = ${sig(r.Q0, 4)}\\ \\mu\\text{C}$ is shared, $Q_1 + Q_2 = Q_0$.`,
      `**Common voltage.** $V = \\dfrac{Q_0}{C_1 + C_2} = \\dfrac{${sig(r.Q0, 4)}\\ \\mu\\text{C}}{${C1 + C2}\\ \\mu\\text{F}} = ${sig(r.V, 4)}\\ \\text{V}$; $Q_1 = ${sig(r.Q1, 4)}\\ \\mu\\text{C}$, $Q_2 = ${sig(r.Q2, 4)}\\ \\mu\\text{C}$.`,
      `**Energy.** Before $${sig(r.U0, 4)}\\ \\mu\\text{J}$, after $${sig(r.U, 4)}\\ \\mu\\text{J}$: $${sig(r.lost, 4)}\\ \\mu\\text{J}$ is lost as heat and radiation while the charge flows.`,
      `**Check.** $Q_1 + Q_2 = ${sig(r.Q1 + r.Q2, 4)}\\ \\mu\\text{C} = Q_0$, and the energy kept is the fraction $C_1/(C_1 + C_2) = ${sig(C1 / (C1 + C2), 3)}$ of the start.`,
    ],
    rubric: ['Uses conservation of charge, not of energy.', 'Explains the lost energy: heat in the wires and radiation while the charge flows.'],
    data: { C1, V0, C2 },
  };
}

// ================================================================ current and resistance

// q-wire-scale: length doubled, diameter halved
const WS = 2 / 0.5 ** 2;
// q-terminal: 12 V, r = 0.5 Ω, R = 5.5 Ω
const TB = realBattery(12, 0.5, 5.5);
// q-bulb-r: 60 W at 120 V
const BR = { R: 120 ** 2 / 60, I: 60 / 120 };
// q-power-parallel: 2 Ω and 6 Ω in parallel on 12 V
const PP = { a: powerV2R(12, 2), b: powerV2R(12, 6) };
// q-max-power: emf 12 V, r = 2 Ω; loads 1, 2, 4 Ω
const MP = { 1: realBattery(12, 2, 1).Pload, 2: realBattery(12, 2, 2).Pload, 4: realBattery(12, 2, 4).Pload };
// q-ohmic: a 12 V, 1.0 A bulb at 3.0 V
const OH = { I: filamentCurrent(3, 12, 1), ohmic: 3 / 12 };

const BAT_ASK = { I: ['the current', 'A'], V: 'the terminal voltage', P: 'the power delivered to the resistor' };

/** Battery emf with internal r driving R: ask P in the load (W, default), the current (A) or the terminal voltage (V). */
function batteryItem({ emf, r, R, ask = 'P' }) {
  const b = realBattery(emf, r, R);
  const value = { I: b.I, V: b.Vterm, P: b.Pload }[ask];
  const unit = { I: U.A, V: U.V, P: U.W }[ask];
  const asked = { I: 'What current flows, **in A**?', V: 'What is the voltage across the battery\'s terminals, **in V**?', P: 'What power is delivered to the resistor, **in W**?' }[ask];
  return {
    prompt: `A battery of emf $${emf}\\ \\text{V}$ and internal resistance $${r}\\ \\Omega$ drives ${an('a', R)} $${R}\\ \\Omega$ resistor. ${asked}`,
    answer: num(value),
    value,
    unit,
    hints: [
      'Model the battery as an ideal emf in series with its internal resistance $r$.',
      'One loop: $I = \\mathcal{E}/(R + r)$.',
      ask === 'P' ? 'Then $P = I^2R$ for the load only.' : ask === 'V' ? 'Terminal voltage: $V = \\mathcal{E} - Ir$ (equal to $IR$).' : 'Divide the emf by the total resistance of the loop.',
    ],
    solution: [
      `**Picture.** One loop: the ideal emf, the internal $r = ${r}\\ \\Omega$ and the load $R = ${R}\\ \\Omega$ in series, so one current flows through all of them.`,
      `**Loop rule.** $\\mathcal{E} - Ir - IR = 0$, so $I = \\dfrac{\\mathcal{E}}{R + r} = \\dfrac{${emf}\\ \\text{V}}{${R} + ${r}\\ \\Omega} = ${sig(b.I, 4)}\\ \\text{A}$.`,
      `**Terminal voltage.** $V = \\mathcal{E} - Ir = ${emf} - (${sig(b.I, 4)})(${r}) = ${sig(b.Vterm, 4)}\\ \\text{V}$, which is also $IR$ across the load.`,
      `**Power.** In the load $P = I^2R = (${sig(b.I, 4)})^2(${R}) = ${sig(b.Pload, 4)}\\ \\text{W}$; inside the battery $I^2r = ${sig(b.Pinternal, 4)}\\ \\text{W}$ is wasted as heat.`,
      `**Answer and check.** ${ask === 'P' ? `$${sig(b.Pload, 3)}\\ \\text{W}$` : ask === 'V' ? `$${sig(b.Vterm, 3)}\\ \\text{V}$` : `$${sig(b.I, 3)}\\ \\text{A}$`}. The two powers add to $\\mathcal{E}I = ${sig(emf * b.I, 4)}\\ \\text{W}$, what the emf supplies.`,
    ],
    data: { emf, r, R, ask },
  };
}

const METAL = { copper: 'copper', aluminum: 'aluminum', nichrome: 'nichrome' };

/** A round wire of `metal` (length m, diameter mm): resistance (Ω). */
function wireRItem({ metal, L, dmm }) {
  const rho = RHO[metal];
  const A = (Math.PI * (dmm * 1e-3) ** 2) / 4;
  const R = resistance(rho, L, A);
  return {
    prompt: `A ${METAL[metal]} wire ($\\rho = ${sci(rho, 3)}\\ \\Omega\\cdot\\text{m}$) is $${L}\\ \\text{m}$ long and $${dmm}\\ \\text{mm}$ in diameter. What is its resistance, **in Ω**?`,
    value: R,
    unit: U.ohm,
    hints: ['$R = \\rho L/A$: longer wires resist more, thicker ones less.', 'The cross-section is a circle: $A = \\pi d^2/4$ with $d$ in meters.'],
    solution: [
      `**Picture.** Current flows along the wire through a circular cross-section of diameter $d = ${dmm}\\ \\text{mm}$.`,
      '**Law.** $R = \\rho L/A$: resistance grows with the length the charge must cross and falls with the area it can spread over.',
      `**Area.** $A = \\dfrac{\\pi d^2}{4} = \\dfrac{\\pi(${sci(dmm * 1e-3, 3)}\\ \\text{m})^2}{4} = ${sci(A, 4)}\\ \\text{m}^2$.`,
      `**Resistance.** $R = \\dfrac{(${sci(rho, 3)})(${L})}{${sci(A, 4)}} = ${sig(R, 3)}\\ \\Omega$.`,
      `**Check.** Units: $\\Omega\\cdot\\text{m} \\cdot \\text{m}/\\text{m}^2 = \\Omega$. ${metal === 'nichrome' ? 'Nichrome is about 65 times as resistive as copper, which is why heaters use it.' : 'Household wiring is a fraction of an ohm per tens of meters, so a small value is right.'}`,
    ],
    data: { metal, L, dmm },
  };
}

/** Copper wire (L m, d mm) with V volts across it: drift speed (mm/s). */
function wireItem({ V, L, dmm }) {
  const A = (Math.PI * (dmm * 1e-3) ** 2) / 4;
  const w = wireState({ V, L, A });
  return {
    prompt: `A copper wire ($\\rho = 1.68 \\times 10^{-8}\\ \\Omega\\cdot\\text{m}$, $n = 8.5 \\times 10^{28}$ free electrons per m³) is $${L}\\ \\text{m}$ long and $${dmm}\\ \\text{mm}$ in diameter, with $${V}\\ \\text{V}$ across its ends. What is the electrons' drift speed, **in mm/s**?`,
    answer: num(w.vd * 1e3),
    value: w.vd * 1e3,
    unit: U.mms,
    hints: ['Two steps: the current from Ohm\'s law, then the drift speed from the current.', 'First $A = \\pi d^2/4$ and $R = \\rho L/A$; then $I = V/R$.', '$v_d = I/(neA)$, then convert m/s to mm/s.'],
    solution: [
      `**Picture.** The voltage drives a current; the current is $n$ electrons per m³, each of charge $e$, drifting at $v_d$ through the area $A$: $I = neAv_d$.`,
      `**Resistance.** $A = \\pi(${sci((dmm * 1e-3) / 2, 3)}\\ \\text{m})^2 = ${sci(A, 4)}\\ \\text{m}^2$; $R = \\dfrac{\\rho L}{A} = \\dfrac{(1.68 \\times 10^{-8})(${L})}{${sci(A, 4)}} = ${sci(w.R, 4)}\\ \\Omega$.`,
      `**Current.** $I = V/R = ${V}/${sci(w.R, 4)} = ${sig(w.I, 4)}\\ \\text{A}$.`,
      `**Drift speed.** $v_d = \\dfrac{I}{neA} = \\dfrac{${sig(w.I, 4)}}{(8.5 \\times 10^{28})(1.602 \\times 10^{-19})(${sci(A, 4)})} = ${sci(w.vd, 3)}\\ \\text{m/s} = ${sig(w.vd * 1e3, 3)}\\ \\text{mm/s}$.`,
      '**Check.** A fraction of a mm/s: drift is slow because $n$ is enormous. (The area cancels: $v_d = V/(\\rho L n e)$.)',
    ],
    data: { V, L, dmm },
  };
}

/** Current I (A) for t minutes: number of electrons, in units of 10^20. */
function chargeCountItem({ I, tmin }) {
  const N = electronCount(I, tmin * 60);
  return {
    prompt: `A wire carries a steady $${I}\\ \\text{A}$ for $${tmin}\\ \\text{min}$. How many electrons pass a cross-section of the wire, **in units of $10^{20}$**?`,
    value: N / 1e20,
    unit: U.e20,
    hints: ['Current is charge per second: $Q = It$ with $t$ in seconds.', 'Each electron carries $e = 1.602 \\times 10^{-19}\\ \\text{C}$: $N = Q/e$.'],
    solution: [
      '**Picture.** Every second, $I$ coulombs cross any cross-section of the wire; count the electrons that make up that charge.',
      `**Charge.** $Q = It = (${I}\\ \\text{A})(${tmin} \\times 60\\ \\text{s}) = ${sig(I * tmin * 60, 4)}\\ \\text{C}$.`,
      `**Electrons.** $N = Q/e = \\dfrac{${sig(I * tmin * 60, 4)}}{1.602 \\times 10^{-19}} = ${sci(N, 3)} = ${sig(N / 1e20, 3)} \\times 10^{20}$.`,
      '**Check.** One coulomb is about $6.2 \\times 10^{18}$ electrons, so hundreds or thousands of coulombs are $10^{20}$–$10^{22}$ electrons.',
    ],
    data: { I, tmin },
  };
}

/** A battery read twice: (V1 at I1), (V2 at I2): internal resistance, emf, the first load, the best load's power. */
function emfRItem({ V1, I1, V2, I2 }) {
  const b = twoReadings(V1, I1, V2, I2);
  const Pmax = realBattery(b.emf, b.r, b.r).Pload;
  const R1 = V1 / I1;
  const rows = [
    { label: `$R = ${sig(b.r, 3)}\\ \\Omega$, equal to the internal resistance`, why: 'Right: $P = \\mathcal{E}^2R/(R + r)^2$ peaks at $R = r$ (maximum power transfer).' },
    { label: 'The smallest possible $R$ (a short circuit)', why: 'A short draws the most current, but the load\'s voltage is zero, so it gets no power: all of it heats the battery.' },
    { label: 'The largest possible $R$', why: 'A huge load gets the full emf but almost no current, so $P = I^2R \\to 0$.' },
    { label: `$R = ${sig(2 * b.r, 3)}\\ \\Omega$, twice the internal resistance`, why: 'Doubling $r$ is not the condition: $dP/dR = 0$ gives $R = r$ exactly.' },
  ];
  return {
    prompt: `A voltmeter across a battery's terminals reads $${V1}\\ \\text{V}$ while the battery delivers $${I1}\\ \\text{A}$ to one load, and $${V2}\\ \\text{V}$ while it delivers $${I2}\\ \\text{A}$ to another.`,
    parts: [
      numPart('(a)', 'The battery\'s internal resistance, in Ω.', b.r, U.ohm, `$V = \\mathcal{E} - Ir$ for both: subtracting, $r = \\dfrac{V_1 - V_2}{I_2 - I_1} = \\dfrac{${V1} - ${V2}}{${I2} - ${I1}} = ${sig(b.r, 3)}\\ \\Omega$.`),
      numPart('(b)', 'Its emf, in V.', b.emf, U.V, `$\\mathcal{E} = V_1 + I_1r = ${V1} + (${I1})(${sig(b.r, 4)}) = ${sig(b.emf, 3)}\\ \\text{V}$.`),
      numPart('(c)', 'The resistance of the first load, in Ω.', R1, U.ohm, `The load has the terminal voltage across it: $R_1 = V_1/I_1 = ${V1}/${I1} = ${sig(R1, 3)}\\ \\Omega$.`),
      choicePart('(d)', 'Which load resistance would draw the most power from this battery?', rows, `$P(R) = \\dfrac{\\mathcal{E}^2R}{(R + r)^2}$ is largest at $R = r = ${sig(b.r, 3)}\\ \\Omega$.`),
      numPart('(e)', 'That largest power, in W.', Pmax, U.W, `At $R = r$: $I = \\mathcal{E}/2r$ and $P = \\dfrac{\\mathcal{E}^2}{4r} = \\dfrac{(${sig(b.emf, 4)})^2}{4(${sig(b.r, 4)})} = ${sig(Pmax, 3)}\\ \\text{W}$.`),
      paperPart('(f)', 'Sketch the terminal voltage against the current. What do the intercept and the slope tell you?', `A straight line $V = \\mathcal{E} - Ir$: it meets the $V$ axis at the emf ($${sig(b.emf, 3)}\\ \\text{V}$, no current) and falls with slope $-r$; it reaches $V = 0$ at the short-circuit current $\\mathcal{E}/r = ${sig(b.emf / b.r, 3)}\\ \\text{A}$.`),
    ],
    hints: [
      'A real battery is an ideal emf in series with $r$: $V = \\mathcal{E} - Ir$ at every current.',
      'Two readings give two equations in $\\mathcal{E}$ and $r$; subtract them to find $r$.',
      'For the best load, write $P = I^2R$ with $I = \\mathcal{E}/(R + r)$ and ask where it peaks.',
    ],
    solution: [
      '**Picture.** The terminal voltage sags below the emf by $Ir$, more at larger current.',
      `**Two equations.** $${V1} = \\mathcal{E} - ${I1}r$ and $${V2} = \\mathcal{E} - ${I2}r$.`,
      `**Solve.** Subtract: $${V1} - ${V2} = (${I2} - ${I1})r$, so $r = ${sig(b.r, 4)}\\ \\Omega$; then $\\mathcal{E} = ${sig(b.emf, 4)}\\ \\text{V}$.`,
      `**Best load.** $P = \\mathcal{E}^2R/(R + r)^2$ peaks at $R = r$: $P_\\text{max} = \\mathcal{E}^2/4r = ${sig(Pmax, 4)}\\ \\text{W}$.`,
      `**Check.** At the first reading $\\mathcal{E} - I_1r = ${sig(b.emf - I1 * b.r, 4)}\\ \\text{V} = V_1$; the larger current gives the lower reading, as it must.`,
    ],
    rubric: ['Sketch: straight line, intercept the emf, slope $-r$.', 'Intercept on the current axis: the short-circuit current $\\mathcal{E}/r$.'],
    data: { V1, I1, V2, I2 },
  };
}

/** A heater rated P watts at V volts, run for `hours`, then on a lower line voltage Vlow. */
function heaterItem({ P, V, hours, Vlow }) {
  const R = V ** 2 / P;
  const I = P / V;
  const E = (P * hours) / 1000;
  const Plow = powerV2R(Vlow, R);
  return {
    prompt: `An electric heater is rated $${P}\\ \\text{W}$ at $${V}\\ \\text{V}$. Treat its element as an ohmic resistor.`,
    parts: [
      numPart('(a)', 'Its resistance, in Ω.', R, U.ohm, `$P = V^2/R$, so $R = V^2/P = ${V}^2/${P} = ${sig(R, 3)}\\ \\Omega$.`),
      numPart('(b)', 'The current it draws at its rated voltage, in A.', I, U.A, `$I = P/V = ${P}/${V} = ${sig(I, 3)}\\ \\text{A}$ (check: $V/R$ gives the same).`),
      numPart('(c)', `The energy it uses in $${hours}\\ \\text{h}$, in kWh.`, E, U.kWh, `$E = Pt = (${sig(P / 1000, 4)}\\ \\text{kW})(${hours}\\ \\text{h}) = ${sig(E, 3)}\\ \\text{kWh}$.`),
      numPart('(d)', `Its power if the line voltage sags to $${Vlow}\\ \\text{V}$, in W.`, Plow, U.W, `The resistance stays $${sig(R, 4)}\\ \\Omega$: $P = V^2/R = ${Vlow}^2/${sig(R, 4)} = ${sig(Plow, 3)}\\ \\text{W}$.`),
      paperPart('(e)', 'Explain why the power drops by a larger percentage than the voltage, and what assumption that uses.', `$P = V^2/R$ with $R$ fixed: $P$ scales as $V^2$, so $(${Vlow}/${V})^2 = ${sig((Vlow / V) ** 2, 3)}$: the power falls by ${sig((1 - (Vlow / V) ** 2) * 100, 2)}% while the voltage falls by ${sig((1 - Vlow / V) * 100, 2)}%. It assumes $R$ does not change; a real element cools a little and its resistance falls, so the drop is slightly smaller.`),
    ],
    hints: [
      'The rating fixes the resistance: $P = V^2/R$ at the rated voltage.',
      '$I = P/V$; energy is power times time (kW × h = kWh).',
      'At another voltage, keep $R$ and use $P = V^2/R$ again.',
    ],
    solution: [
      `**Picture.** A resistor on a fixed line voltage; the rating tells us $P$ at $V = ${V}\\ \\text{V}$.`,
      `**Resistance and current.** $R = V^2/P = ${sig(R, 4)}\\ \\Omega$, $I = P/V = ${sig(I, 4)}\\ \\text{A}$.`,
      `**Energy.** $E = Pt = ${sig(P / 1000, 4)}\\ \\text{kW} \\times ${hours}\\ \\text{h} = ${sig(E, 4)}\\ \\text{kWh}$ (that is $${sci(E * 3.6e6, 3)}\\ \\text{J}$).`,
      `**Lower voltage.** Same $R$: $P = ${Vlow}^2/${sig(R, 4)} = ${sig(Plow, 4)}\\ \\text{W}$.`,
      `**Check.** $P \\propto V^2$: $${P} \\times (${Vlow}/${V})^2 = ${sig(P * (Vlow / V) ** 2, 4)}\\ \\text{W}$.`,
    ],
    rubric: ['$P \\propto V^2$ at fixed $R$, with the numbers.', 'Names the assumption: the resistance does not change with temperature.'],
    data: { P, V, hours, Vlow },
  };
}

// ================================================================ DC circuits

// q-parallel-r: 6 Ω and 3 Ω
const PR = parallelR([6, 3]);
// q-bulb-remove: identical 12 Ω bulbs on 12 V, A in series with B ∥ C, then C removed
const BM = { with: bulbCircuit('mixed', { closed: true }), without: bulbCircuit('mixed', { closed: false }) };
// q-voltmeter-load: two 10 kΩ in series on 12 V, a 10 kΩ voltmeter across the lower one
const VL = { ideal: divider(12, 10, 10), real: divider(12, 10, loaded(10, 10)) };

/** R1 in series with ((R2 + R3) || R4) on emf: current through R4 (A). */
function ladderItem({ emf, R1, R2, R3, R4 }) {
  const L = ladder({ emf, R1, R2, R3, R4 });
  const I = emf / L.Req;
  const V4 = I * L.R234;
  const I4 = V4 / R4;
  return {
    prompt: `A battery of emf $${emf}\\ \\text{V}$ drives $R_1 = ${R1}\\ \\Omega$ in series with a parallel block: one branch is $R_2 = ${R2}\\ \\Omega$ and $R_3 = ${R3}\\ \\Omega$ in series, the other is $R_4 = ${R4}\\ \\Omega$ (figure). What current flows through $R_4$, **in A**?`,
    answer: num(I4),
    value: I4,
    unit: U.A,
    hints: [
      'Reduce from the inside out: $R_2 + R_3$ in series, that in parallel with $R_4$, then add $R_1$.',
      'The battery current flows through $R_1$ and then splits; find the voltage across the parallel block.',
      '$I_4 = V_\\text{block}/R_4$.',
    ],
    solution: [
      '**Picture.** All the battery current passes $R_1$, then splits between the branch $R_2 + R_3$ and the branch $R_4$, which share one voltage.',
      `**Reduce.** $R_{23} = ${R2} + ${R3} = ${L.R23}\\ \\Omega$; $R_{234} = \\left(\\dfrac{1}{${L.R23}} + \\dfrac{1}{${R4}}\\right)^{-1} = ${sig(L.R234, 4)}\\ \\Omega$; $R_\\text{eq} = ${R1} + ${sig(L.R234, 4)} = ${sig(L.Req, 4)}\\ \\Omega$.`,
      `**Battery current.** $I = \\mathcal{E}/R_\\text{eq} = ${emf}/${sig(L.Req, 4)} = ${sig(I, 4)}\\ \\text{A}$.`,
      `**Block voltage.** $V = IR_{234} = (${sig(I, 4)})(${sig(L.R234, 4)}) = ${sig(V4, 4)}\\ \\text{V}$, so $I_4 = V/R_4 = ${sig(V4, 4)}/${R4} = ${sig(I4, 3)}\\ \\text{A}$.`,
      `**Check.** The other branch takes $${sig(V4, 4)}/${L.R23} = ${sig(V4 / L.R23, 4)}\\ \\text{A}$; the two add to the battery current $${sig(I, 4)}\\ \\text{A}$.`,
    ],
    data: { emf, R1, R2, R3, R4 },
  };
}

/** Two batteries (emf1 with R1, emf2 with R2) in parallel branches feeding R3: current through R3 (A). */
function twoLoopItem({ emf1, emf2, R1, R2, R3 }) {
  const s = twoLoop({ emf1, emf2, R1, R2, R3 });
  return {
    prompt: `Three branches join a top and a bottom wire (figure). The left branch has ${an('a', emf1)} $${emf1}\\ \\text{V}$ battery (positive terminal up) and $R_1 = ${R1}\\ \\Omega$; the right branch has ${an('a', emf2)} $${emf2}\\ \\text{V}$ battery (positive terminal up) and $R_2 = ${R2}\\ \\Omega$; the middle branch is $R_3 = ${R3}\\ \\Omega$. What current flows down through $R_3$, **in A**?`,
    answer: num(s.I3),
    value: s.I3,
    unit: U.A,
    hints: [
      'This does not reduce to series and parallel: use the junction rule with the top wire\'s potential $V$ (bottom $= 0$).',
      'Each branch current follows from Ohm\'s law in terms of $V$: up the left branch $(\\mathcal{E}_1 - V)/R_1$.',
      'Junction rule at the top: $\\dfrac{\\mathcal{E}_1 - V}{R_1} + \\dfrac{\\mathcal{E}_2 - V}{R_2} = \\dfrac{V}{R_3}$.',
    ],
    solution: [
      '**Picture.** Two sources push current into the top wire; it all returns down $R_3$. Call the top wire\'s potential $V$ and the bottom wire $0$.',
      `**Branch currents.** Up the left: $I_1 = (\\mathcal{E}_1 - V)/R_1$; up the right: $I_2 = (\\mathcal{E}_2 - V)/R_2$; down the middle: $I_3 = V/R_3$. Junction rule: $I_1 + I_2 = I_3$, i.e. $\\dfrac{${emf1} - V}{${R1}} + \\dfrac{${emf2} - V}{${R2}} = \\dfrac{V}{${R3}}$.`,
      `**Solve.** $V = \\dfrac{${emf1}/${R1} + ${emf2}/${R2}}{1/${R1} + 1/${R2} + 1/${R3}} = ${sig(s.Vtop, 4)}\\ \\text{V}$, so $I_3 = V/R_3 = ${sig(s.Vtop, 4)}/${R3} = ${sig(s.I3, 3)}\\ \\text{A}$.`,
      `**Check.** $I_1 = ${sig(s.I1, 4)}\\ \\text{A}$ and $I_2 = ${sig(s.I2, 4)}\\ \\text{A}$ add to $I_3$. A negative branch current runs down through its battery (that battery is being charged).`,
    ],
    data: { emf1, emf2, R1, R2, R3 },
  };
}

/** The two-loop circuit as a written problem: all three currents and whether battery 2 charges (generator 'two-loop-full'). */
function twoLoopWritten({ emf1, emf2, R1, R2, R3 }) {
  const k = twoLoopCramer({ emf1, emf2, R1, R2, R3 });
  const charged = k.I2 < 0;
  const rows = [
    { label: 'Being charged: current enters its positive terminal', why: `Right: $I_2 = ${sig(k.I2, 3)}\\ \\text{A}$ is negative, so the current runs down through it, from $+$ to $-$: the stronger battery forces charge backwards through it.` },
    { label: 'Discharging: current leaves its positive terminal', why: `That needs $I_2 > 0$ (up through it); here $I_2 = ${sig(k.I2, 3)}\\ \\text{A}$.` },
    { label: 'Neither: no current flows through it', why: `$I_2 = ${sig(k.I2, 3)}\\ \\text{A}$ is not zero; that would need $V_\\text{top}$ equal to its emf.` },
  ];
  if (!charged) {
    rows.unshift(rows.splice(1, 1)[0]);
    rows[0].why = `Right: $I_2 = ${sig(k.I2, 3)}\\ \\text{A}$ is positive, so the current comes out of its $+$ terminal: it delivers energy.`;
    rows[1].why = `That needs $I_2 < 0$ (down through it); here $I_2 = ${sig(k.I2, 3)}\\ \\text{A}$.`;
  }
  return {
    prompt: `In the circuit of the figure, the left branch has $\\mathcal{E}_1 = ${emf1}\\ \\text{V}$ and $R_1 = ${R1}\\ \\Omega$, the right branch $\\mathcal{E}_2 = ${emf2}\\ \\text{V}$ and $R_2 = ${R2}\\ \\Omega$ (both positive terminals up), and the middle branch $R_3 = ${R3}\\ \\Omega$. Take $I_1$ up the left branch, $I_2$ up the right branch, $I_3$ down the middle.`,
    figure: twoLoopFig({ emf1: `${emf1}\\,\\text{V}`, emf2: `${emf2}\\,\\text{V}`, R1: `${R1}\\,\\Omega`, R2: `${R2}\\,\\Omega`, R3: `${R3}\\,\\Omega` }),
    parts: [
      paperPart('(a)', 'Write the junction rule at the top junction and the loop rule for the left and the right loop.', `Junction: $I_3 = I_1 + I_2$. Left loop (up the left branch, down the middle): $${emf1} - ${R1}I_1 - ${R3}I_3 = 0$. Right loop: $${emf2} - ${R2}I_2 - ${R3}I_3 = 0$. Substituting: $${k.a}I_1 + ${k.b}I_2 = ${emf1}$ and $${k.b}I_1 + ${k.c}I_2 = ${emf2}$.`),
      numPart('(b)', '$I_1$, in A.', k.I1, U.A, `Cramer: $D = (${k.a})(${k.c}) - ${k.b}^2 = ${k.D}$, $I_1 = \\dfrac{(${emf1})(${k.c}) - (${k.b})(${emf2})}{${k.D}} = \\dfrac{${k.N1}}{${k.D}} = ${sig(k.I1, 3)}\\ \\text{A}$.`, { signed: true }),
      numPart('(c)', '$I_2$, in A (negative if it runs down).', k.I2, U.A, `$I_2 = \\dfrac{(${k.a})(${emf2}) - (${k.b})(${emf1})}{${k.D}} = \\dfrac{${k.N2}}{${k.D}} = ${sig(k.I2, 3)}\\ \\text{A}$.`, { signed: true }),
      numPart('(d)', '$I_3$, in A.', k.I3, U.A, `$I_3 = I_1 + I_2 = ${sig(k.I3, 3)}\\ \\text{A}$.`, { signed: true }),
      choicePart('(e)', 'The right-hand battery is', rows, `The sign of $I_2$ says which way the current runs through $\\mathcal{E}_2$: ${charged ? 'negative, into its $+$ terminal, so it is being charged' : 'positive, out of its $+$ terminal, so it delivers energy'}.`),
    ],
    hints: [
      'Three unknown currents: one junction equation and two loop equations.',
      'In a loop, crossing a resistor along the current drops $IR$; crossing a battery from $-$ to $+$ rises by its emf.',
      'Substitute $I_3 = I_1 + I_2$ into both loop equations and solve the $2 \\times 2$ system.',
    ],
    solution: [
      '**Picture.** The circuit has two loops and two junctions, and does not reduce to series and parallel: Kirchhoff\'s rules.',
      `**Equations.** $I_3 = I_1 + I_2$; left loop $${emf1} = ${R1}I_1 + ${R3}I_3$; right loop $${emf2} = ${R2}I_2 + ${R3}I_3$.`,
      `**Reduce.** With $I_3 = I_1 + I_2$: $${k.a}I_1 + ${k.b}I_2 = ${emf1}$, $${k.b}I_1 + ${k.c}I_2 = ${emf2}$.`,
      `**Solve.** $D = ${k.D}$; $I_1 = ${k.N1}/${k.D} = ${sig(k.I1, 4)}\\ \\text{A}$, $I_2 = ${k.N2}/${k.D} = ${sig(k.I2, 4)}\\ \\text{A}$, $I_3 = ${sig(k.I3, 4)}\\ \\text{A}$.`,
      `**Check.** Top wire potential from the middle: $V = I_3R_3 = ${sig(k.I3 * R3, 4)}\\ \\text{V}$; from the left: $\\mathcal{E}_1 - I_1R_1 = ${sig(emf1 - k.I1 * R1, 4)}\\ \\text{V}$. They agree.`,
    ],
    rubric: ['Junction equation and both loop equations with consistent signs.', 'Signs: $-IR$ crossing a resistor with the current, $+\\mathcal{E}$ from $-$ to $+$.'],
    data: { emf1, emf2, R1, R2, R3 },
  };
}

/** R1 in series with R2 ∥ R3: equivalent resistance (Ω). */
function reqItem({ R1, R2, R3 }) {
  const R23 = parallelR([R2, R3]);
  const Req = seriesR([R1, R23]);
  return {
    prompt: `Resistor $R_1 = ${R1}\\ \\Omega$ is in series with the parallel pair $R_2 = ${R2}\\ \\Omega$, $R_3 = ${R3}\\ \\Omega$ (figure). What is the equivalent resistance seen by the battery, **in Ω**?`,
    figure: reqFig({ emf: '\\mathcal{E}', R1: `${R1}\\,\\Omega`, R2: `${R2}\\,\\Omega`, R3: `${R3}\\,\\Omega` }),
    value: Req,
    unit: U.ohm,
    hints: ['Collapse the parallel pair first: reciprocals add (or product over sum).', 'Then add $R_1$: series resistances add.'],
    solution: [
      '**Picture.** $R_2$ and $R_3$ join the same two wires: parallel. All the current then also passes through $R_1$: series.',
      `**Parallel pair.** $R_{23} = \\dfrac{R_2R_3}{R_2 + R_3} = \\dfrac{(${R2})(${R3})}{${R2} + ${R3}} = ${sig(R23, 4)}\\ \\Omega$.`,
      `**Series.** $R_\\text{eq} = R_1 + R_{23} = ${R1} + ${sig(R23, 4)} = ${sig(Req, 3)}\\ \\Omega$.`,
      `**Check.** The pair is below its smaller resistor ($${sig(R23, 3)} < ${Math.min(R2, R3)}$), and the total is above $R_1$.`,
    ],
    data: { R1, R2, R3 },
  };
}

/** A voltage divider: R1, R2 (kΩ) in series on emf; the voltage across R2 (V). */
function dividerItem({ emf, R1, R2 }) {
  const V2 = divider(emf, R1, R2);
  return {
    prompt: `Resistors $R_1 = ${R1}\\ \\text{k}\\Omega$ and $R_2 = ${R2}\\ \\text{k}\\Omega$ are in series across an ideal $${emf}\\ \\text{V}$ battery (figure). What is the voltage across $R_2$, **in V**?`,
    figure: dividerFig({ emf: `${emf}\\,\\text{V}`, R1: `${R1}\\,\\text{k}\\Omega`, R2: `${R2}\\,\\text{k}\\Omega` }),
    value: V2,
    unit: U.V,
    hints: ['One current flows through both: $I = \\mathcal{E}/(R_1 + R_2)$.', 'Then $V_2 = IR_2$: the emf splits in proportion to the resistances.'],
    solution: [
      '**Picture.** A single loop: the same current passes $R_1$ and $R_2$, and their voltages add to the emf.',
      `**Current.** $I = \\dfrac{\\mathcal{E}}{R_1 + R_2} = \\dfrac{${emf}\\ \\text{V}}{${R1 + R2}\\ \\text{k}\\Omega} = ${sig(emf / (R1 + R2), 4)}\\ \\text{mA}$.`,
      `**Voltage.** $V_2 = IR_2 = \\mathcal{E}\\dfrac{R_2}{R_1 + R_2} = ${emf} \\times \\dfrac{${R2}}{${R1 + R2}} = ${sig(V2, 3)}\\ \\text{V}$.`,
      `**Check.** $V_1 = ${sig(emf - V2, 3)}\\ \\text{V}$; the larger resistor takes the larger share, and $V_1 + V_2 = ${emf}\\ \\text{V}$.`,
    ],
    data: { emf, R1, R2 },
  };
}

/** Two bulbs rated P1 < P2 at V, in series on V: resistances, current, which glows brighter, power of the first. */
function bulbPairItem({ P1, P2, V }) {
  const R1 = V ** 2 / P1;
  const R2 = V ** 2 / P2;
  const b = bulbPair(V, R1, R2);
  const rows = [
    { label: `The $${P1}\\ \\text{W}$ bulb`, why: `Right: in series both carry $${sig(b.series.I, 3)}\\ \\text{A}$, and $P = I^2R$ is larger for the larger resistance, the lower-rated bulb ($${sig(b.series.A, 3)}$ vs $${sig(b.series.B, 3)}\\ \\text{W}$).` },
    { label: `The $${P2}\\ \\text{W}$ bulb`, why: 'Its rating is the power at the full line voltage; in series the bulbs share a current, and the higher-rated bulb has the smaller resistance, so it takes less.' },
    { label: 'Both glow equally', why: 'Equal current gives equal power only for equal resistances; these differ.' },
  ];
  return {
    prompt: `${an('A', P1)} $${P1}\\ \\text{W}$ and ${an('a', P2)} $${P2}\\ \\text{W}$ bulb, both rated for $${V}\\ \\text{V}$, are connected **in series** across ${an('a', V)} $${V}\\ \\text{V}$ supply. Treat the filaments as ohmic resistors.`,
    parts: [
      numPart('(a)', `The resistance of the $${P1}\\ \\text{W}$ bulb, in Ω.`, R1, U.ohm, `$R = V^2/P = ${V}^2/${P1} = ${sig(R1, 3)}\\ \\Omega$.`),
      numPart('(b)', `The resistance of the $${P2}\\ \\text{W}$ bulb, in Ω.`, R2, U.ohm, `$R = ${V}^2/${P2} = ${sig(R2, 3)}\\ \\Omega$.`),
      numPart('(c)', 'The current in the series circuit, in A.', b.series.I, U.A, `$I = \\dfrac{V}{R_1 + R_2} = \\dfrac{${V}}{${sig(R1 + R2, 4)}} = ${sig(b.series.I, 3)}\\ \\text{A}$.`),
      choicePart('(d)', 'Which bulb glows brighter?', rows, 'Same current in series, so the larger resistance takes the larger power $I^2R$.', [2, 0, 1]),
      numPart('(e)', `The power of the $${P1}\\ \\text{W}$ bulb in this circuit, in W.`, b.series.A, U.W, `$P = I^2R_1 = (${sig(b.series.I, 4)})^2(${sig(R1, 4)}) = ${sig(b.series.A, 3)}\\ \\text{W}$.`),
      paperPart('(f)', 'Now the bulbs are connected in parallel across the same supply. Which is brighter, and why does the order flip?', `In parallel each has the full $${V}\\ \\text{V}$, so each runs at its rating: $${P2}\\ \\text{W}$ beats $${P1}\\ \\text{W}$ ($P = V^2/R$ favors the smaller resistance at equal voltage). In series the shared quantity is the current, and $P = I^2R$ favors the larger resistance.`),
    ],
    hints: [
      'A rating ($P$ at $V$) fixes the resistance: $R = V^2/P$. The lower-rated bulb has the larger resistance.',
      'In series the bulbs share the current: $I = V/(R_1 + R_2)$.',
      'Compare $I^2R$ for the two.',
    ],
    solution: [
      '**Picture.** In series, one current through both filaments; brightness follows the power each dissipates.',
      `**Resistances.** $R_1 = ${V}^2/${P1} = ${sig(R1, 4)}\\ \\Omega$, $R_2 = ${V}^2/${P2} = ${sig(R2, 4)}\\ \\Omega$.`,
      `**Current.** $I = ${V}/(${sig(R1, 4)} + ${sig(R2, 4)}) = ${sig(b.series.I, 4)}\\ \\text{A}$.`,
      `**Powers.** $P_1 = I^2R_1 = ${sig(b.series.A, 4)}\\ \\text{W}$, $P_2 = I^2R_2 = ${sig(b.series.B, 4)}\\ \\text{W}$: the $${P1}\\ \\text{W}$ bulb is brighter.`,
      `**Check.** Together $${sig(b.series.A + b.series.B, 4)}\\ \\text{W} = V^2/(R_1 + R_2)$, less than either rating: series bulbs on the line voltage are both dim.`,
    ],
    rubric: ['Parallel: each at its rating, the higher-rated bulb brighter.', 'Explains the flip: shared current ($I^2R$) in series vs shared voltage ($V^2/R$) in parallel.'],
    data: { P1, P2, V },
  };
}

// ================================================================ RC circuits

// q-tau: 10 kΩ, 50 μF
const TQ = tau(10e3, 50 * uF);
const TQ_ONE = chargedFraction(1);
// q-rc-energy: 100 μF charged to 12 V through any resistor
const RE = rcEnergy(100 * uF, 12);
// q-rc-longtime: the model's RC quiz circuit, 12 V, R1 = 2, R2 = 4, R3 = 6 Ω (C any)
const LT = rcSwitch({ emf: 12, R1: 2, R2: 4, R3: 6, C: 1 });

const chip = (id, word, options = ['\\text{zero}', '\\text{maximum}']) => ({ id, chips: options, answer: `\\text{${word}}` });

/** Charging from empty: capacitor voltage at time t (ms). R in kΩ, C in μF. */
function rcItem({ R, C, emf, tms }) {
  const T = tau(R * 1e3, C * uF);
  const s = charging(tms / 1e3, { R: R * 1e3, C: C * uF, emf });
  const k = Math.exp(-tms / 1e3 / T);
  return {
    prompt: `An uncharged $${C}\\ \\mu\\text{F}$ capacitor is connected through ${an('a', R)} $${R}\\ \\text{k}\\Omega$ resistor to ${an('a', emf)} $${emf}\\ \\text{V}$ battery at $t = 0$. What is the voltage across the capacitor at $t = ${tms}\\ \\text{ms}$, **in V**?`,
    answer: num(s.vc),
    value: s.vc,
    unit: U.V,
    hints: [
      'The capacitor starts at $0$ and heads for the emf; the time constant sets the pace.',
      'Time constant $\\tau = RC$ (kΩ times μF gives ms).',
      'Charging: $V_C = \\mathcal{E}\\,(1 - e^{-t/\\tau})$.',
    ],
    solution: [
      `**Picture.** At $t = 0$ the empty capacitor has no voltage; it rises toward $\\mathcal{E} = ${emf}\\ \\text{V}$, quickly at first, then more slowly.`,
      `**Time constant.** $\\tau = RC = (${R} \\times 10^3\\ \\Omega)(${C} \\times 10^{-6}\\ \\text{F}) = ${sig(T * 1e3, 4)}\\ \\text{ms}$.`,
      `**Charging law.** $V_C = \\mathcal{E}\\,(1 - e^{-t/\\tau})$, from the loop rule $\\mathcal{E} = iR + q/C$.`,
      `**Evaluate.** $t/\\tau = ${tms}/${sig(T * 1e3, 4)} = ${sig(tms / 1e3 / T, 3)}$, $e^{-t/\\tau} = ${fx(k, 4)}$, so $V_C = ${emf}\\,(1 - ${fx(k, 4)}) = ${sig(s.vc, 3)}\\ \\text{V}$.`,
      `**Check.** ${sig(s.vc / emf * 100, 2)}% of the emf after $${sig(tms / 1e3 / T, 2)}\\tau$ (63% after one $\\tau$, 86% after two).`,
    ],
    data: { R, C, emf, tms },
  };
}

/** Discharging from V0 through R (kΩ), C (μF): capacitor voltage at t (ms). */
function dischargeItem({ R, C, V0, tms }) {
  const T = tau(R * 1e3, C * uF);
  const s = discharging(tms / 1e3, { R: R * 1e3, C: C * uF, q0: C * uF * V0 });
  const k = Math.exp(-tms / 1e3 / T);
  return {
    prompt: `${an('A', C)} $${C}\\ \\mu\\text{F}$ capacitor charged to $${V0}\\ \\text{V}$ is connected across ${an('a', R)} $${R}\\ \\text{k}\\Omega$ resistor at $t = 0$. What is its voltage at $t = ${tms}\\ \\text{ms}$, **in V**?`,
    value: s.vc,
    unit: U.V,
    hints: ['Discharging: the voltage decays exponentially toward zero.', '$\\tau = RC$ (kΩ × μF = ms) and $V = V_0e^{-t/\\tau}$.'],
    solution: [
      '**Picture.** No battery: the capacitor drives current through the resistor, and its voltage falls toward zero.',
      `**Time constant.** $\\tau = RC = (${R} \\times 10^3)(${C} \\times 10^{-6}) = ${sig(T * 1e3, 4)}\\ \\text{ms}$.`,
      `**Law.** $V(t) = V_0e^{-t/\\tau}$: the loop rule $q/C = iR$ with $i = -dq/dt$.`,
      `**Evaluate.** $t/\\tau = ${sig(tms / 1e3 / T, 3)}$: $V = ${V0}\\,e^{-${sig(tms / 1e3 / T, 3)}} = ${V0} \\times ${fx(k, 4)} = ${sig(s.vc, 3)}\\ \\text{V}$.`,
      `**Check.** After one $\\tau$ a discharge keeps 37%; here $${sig(k * 100, 2)}\\%$ after $${sig(tms / 1e3 / T, 2)}\\tau$.`,
    ],
    data: { R, C, V0, tms },
  };
}

/** Time (ms) for a charge to reach the fraction f of final (mode 'charge') or a discharge to fall to f ('discharge'). */
function rcTimeItem({ R, C, f, mode }) {
  const T = tau(R * 1e3, C * uF) * 1e3;
  const left = mode === 'charge' ? 1 - f : f;
  const t = timeToFraction(T, left);
  const pct = sig(f * 100, 3);
  return {
    prompt: mode === 'charge'
      ? `An uncharged $${C}\\ \\mu\\text{F}$ capacitor charges through ${an('a', R)} $${R}\\ \\text{k}\\Omega$ resistor from a battery. How long after the switch closes does it reach $${pct}\\%$ of its final charge, **in ms**?`
      : `A charged $${C}\\ \\mu\\text{F}$ capacitor discharges through ${an('a', R)} $${R}\\ \\text{k}\\Omega$ resistor. How long does its charge take to fall to $${pct}\\%$ of the start, **in ms**?`,
    value: t,
    unit: U.ms,
    hints: [
      mode === 'charge' ? 'Charging: $q/Q_f = 1 - e^{-t/\\tau}$, so the part still missing is $e^{-t/\\tau}$.' : 'Discharging: $q/q_0 = e^{-t/\\tau}$.',
      'Take logs: $t = \\tau\\ln(1/\\text{fraction left})$, with $\\tau = RC$ in ms.',
    ],
    solution: [
      `**Picture.** ${mode === 'charge' ? `The gap to the final charge shrinks by $e^{-t/\\tau}$; reaching $${pct}\\%$ means $${sig(left * 100, 3)}\\%$ is still missing.` : `The charge shrinks by $e^{-t/\\tau}$; we want $${pct}\\%$ left.`}`,
      `**Time constant.** $\\tau = RC = (${R}\\ \\text{k}\\Omega)(${C}\\ \\mu\\text{F}) = ${sig(T, 4)}\\ \\text{ms}$.`,
      `**Solve.** $e^{-t/\\tau} = ${fx(left, 3)}$, so $t = \\tau\\ln\\dfrac{1}{${fx(left, 3)}} = ${sig(T, 4)} \\times ${fx(Math.log(1 / left), 4)} = ${sig(t, 3)}\\ \\text{ms}$.`,
      `**Check.** $t/\\tau = ${fx(Math.log(1 / left), 3)}$: ${left === 0.5 ? 'the half-time $\\tau\\ln 2 \\approx 0.69\\tau$' : left < 0.37 ? 'longer than one $\\tau$, since more than 63% of the change is done' : 'shorter than one $\\tau$, since less than 63% of the change is done'}.`,
    ],
    data: { R, C, f, mode },
  };
}

/** The switched RC circuit (kΩ, μF): currents at t = 0 and t → ∞, final capacitor voltage, time constant. */
function rcSwitchItem({ emf, R1, R2, R3, C }) {
  const r = rcSwitch({ emf, R1, R2, R3, C });
  const R23 = parallelR([R2, R3]);
  const R12 = parallelR([R1, R2]);
  return {
    prompt: `In the figure the capacitor ($C = ${C}\\ \\mu\\text{F}$) is uncharged when switch S closes at $t = 0$. $\\mathcal{E} = ${emf}\\ \\text{V}$, $R_1 = ${R1}\\ \\text{k}\\Omega$, $R_2 = ${R2}\\ \\text{k}\\Omega$, $R_3 = ${R3}\\ \\text{k}\\Omega$.`,
    figure: rcSwitchFig({ emf: `${emf}\\,\\text{V}`, R1: `${R1}\\,\\text{k}\\Omega`, R2: `${R2}\\,\\text{k}\\Omega`, R3: `${R3}\\,\\text{k}\\Omega`, C: `${C}\\,\\mu\\text{F}` }),
    parts: [
      numPart('(a)', 'The current from the battery just after the switch closes, in mA.', r.I0, U.mA, `An empty capacitor has no voltage: it acts like a wire, so $R_3 \\parallel R_2 = ${sig(R23, 4)}\\ \\text{k}\\Omega$ and $I_0 = \\dfrac{${emf}}{${R1} + ${sig(R23, 4)}} = ${sig(r.I0, 3)}\\ \\text{mA}$.`),
      numPart('(b)', 'The current through $R_3$ just after the switch closes, in mA.', r.I30, U.mA, `The node sits at $I_0R_{23} = ${sig(r.I0 * R23, 4)}\\ \\text{V}$, so $I_3 = ${sig(r.I0 * R23, 4)}/${R3} = ${sig(r.I30, 3)}\\ \\text{mA}$.`),
      numPart('(c)', 'The current from the battery long after, in mA.', r.Iinf, U.mA, `A full capacitor passes no current (a gap): $I = \\dfrac{${emf}}{${R1} + ${R2}} = ${sig(r.Iinf, 3)}\\ \\text{mA}$.`),
      numPart('(d)', 'The capacitor\'s voltage long after, in V.', r.Vc, U.V, `No current in $R_3$, so the capacitor has the node's voltage, the voltage across $R_2$: $V_C = (${sig(r.Iinf, 4)})(${R2}) = ${sig(r.Vc, 3)}\\ \\text{V}$.`),
      numPart('(e)', 'The time constant of the charging, in ms.', r.tau, U.ms, `The capacitor charges through $R_3$ plus the rest of the circuit seen from its branch, $R_1 \\parallel R_2 = ${sig(R12, 4)}\\ \\text{k}\\Omega$ (the battery counts as a wire): $\\tau = (${R3} + ${sig(R12, 4)})(${C}) = ${sig(r.tau, 3)}\\ \\text{ms}$.`),
      paperPart('(f)', 'Sketch the current through $R_3$ and the capacitor voltage against time.', `$I_3$ starts at $${sig(r.I30, 3)}\\ \\text{mA}$ and decays to $0$; $V_C$ starts at $0$ and rises to $${sig(r.Vc, 3)}\\ \\text{V}$; both change with the same $\\tau = ${sig(r.tau, 3)}\\ \\text{ms}$ (63% of the way after one $\\tau$).`),
    ],
    hints: [
      'Two shortcuts: at $t = 0$ an empty capacitor acts like a wire; long after, a full capacitor acts like a gap.',
      'Redraw the circuit for each moment and solve it as a plain resistor network.',
      'For $\\tau$: replace the battery by a wire and find the resistance the capacitor\'s branch sees.',
    ],
    solution: [
      '**Picture.** The capacitor\'s voltage cannot jump, so at $t = 0$ it is $0$ (a wire); once charged, no current flows into it (a gap).',
      `**At $t = 0$.** $R_3$ is in parallel with $R_2$: $R_\\text{eq} = ${R1} + ${sig(R23, 4)} = ${sig(R1 + R23, 4)}\\ \\text{k}\\Omega$, $I_0 = ${sig(r.I0, 4)}\\ \\text{mA}$, and $${sig(r.I30, 4)}\\ \\text{mA}$ of it flows into the capacitor's branch.`,
      `**Long after.** Only $R_1$ and $R_2$ carry current: $I = ${sig(r.Iinf, 4)}\\ \\text{mA}$, and $V_C = IR_2 = ${sig(r.Vc, 4)}\\ \\text{V}$.`,
      `**Time constant.** $\\tau = (R_3 + R_1 \\parallel R_2)\\,C = (${R3} + ${sig(R12, 4)})\\ \\text{k}\\Omega \\times ${C}\\ \\mu\\text{F} = ${sig(r.tau, 4)}\\ \\text{ms}$.`,
      `**Check.** The battery current falls from $${sig(r.I0, 3)}$ to $${sig(r.Iinf, 3)}\\ \\text{mA}$ as the capacitor's branch shuts off, and $V_C < \\mathcal{E}$ since $R_1$ takes part of the emf.`,
    ],
    rubric: ['$I_3$ decays from its $t = 0$ value to zero; $V_C$ rises from zero to its final value.', 'Both curves exponential with the same time constant.'],
    data: { emf, R1, R2, R3, C },
  };
}

/** A capacitor C (μF) charged to V0 discharging through R (kΩ): τ, initial current, charge and heat by t (s). */
function dischargeWritten({ C, V0, R, ts }) {
  const T = tau(R * 1e3, C * uF);
  const s = discharging(ts, { R: R * 1e3, C: C * uF, q0: C * uF * V0 });
  const U0 = capEnergy(C * uF, V0) * 1e3;
  const heat = dischargeHeat(U0, ts, T);
  return {
    prompt: `${an('A', C)} $${C}\\ \\mu\\text{F}$ capacitor charged to $${V0}\\ \\text{V}$ is disconnected from its battery and connected across ${an('a', R)} $${R}\\ \\text{k}\\Omega$ resistor at $t = 0$.`,
    parts: [
      numPart('(a)', 'The time constant, in s.', T, U.s, `$\\tau = RC = (${R} \\times 10^3)(${C} \\times 10^{-6}) = ${sig(T, 3)}\\ \\text{s}$.`),
      numPart('(b)', 'The current just after connecting, in mA.', V0 / R, U.mA, `All of $V_0$ is across $R$ at first: $I_0 = V_0/R = ${V0}\\ \\text{V}/${R}\\ \\text{k}\\Omega = ${sig(V0 / R, 3)}\\ \\text{mA}$.`),
      numPart('(c)', `The charge left at $t = ${ts}\\ \\text{s}$, in μC.`, s.q / uF, U.uC, `$q = q_0e^{-t/\\tau} = (${sig(C * V0, 4)}\\ \\mu\\text{C})e^{-${sig(ts / T, 3)}} = ${sig(s.q / uF, 3)}\\ \\mu\\text{C}$.`),
      numPart('(d)', `The energy turned into heat in the resistor by $t = ${ts}\\ \\text{s}$, in mJ.`, heat, U.mJ, `$U_0 = \\tfrac12CV_0^2 = ${sig(U0, 4)}\\ \\text{mJ}$; what is still stored is $U_0e^{-2t/\\tau}$, so the heat is $U_0(1 - e^{-2t/\\tau}) = ${sig(heat, 3)}\\ \\text{mJ}$.`),
      paperPart('(e)', 'Show that the stored energy decays with time constant $\\tau/2$, and check (d) by integrating $i^2R$.', `$U = q^2/2C = \\dfrac{q_0^2}{2C}e^{-2t/\\tau}$: the time constant $\\tau/2$. Heat $= \\int_0^t i^2R\\,dt' = \\dfrac{V_0^2}{R}\\int_0^t e^{-2t'/\\tau}dt' = \\dfrac{V_0^2\\tau}{2R}(1 - e^{-2t/\\tau}) = \\tfrac12CV_0^2(1 - e^{-2t/\\tau})$, the same.`),
    ],
    hints: [
      'Discharge: $q = q_0e^{-t/\\tau}$ and $i = (V_0/R)e^{-t/\\tau}$ with $\\tau = RC$.',
      'Energy stored goes as $q^2$, so it decays as $e^{-2t/\\tau}$.',
      'The heat in $R$ is what has left the capacitor: $U_0 - U(t)$.',
    ],
    solution: [
      '**Picture.** No battery: the capacitor pushes current through $R$ until it is empty; every joule it loses heats the resistor.',
      `**Time constant.** $\\tau = RC = ${sig(T, 4)}\\ \\text{s}$; the initial current is $V_0/R = ${sig(V0 / R, 4)}\\ \\text{mA}$.`,
      `**Charge.** $q(${ts}\\ \\text{s}) = ${sig(C * V0, 4)}\\,e^{-${sig(ts / T, 3)}} = ${sig(s.q / uF, 4)}\\ \\mu\\text{C}$.`,
      `**Energy.** $U_0 = ${sig(U0, 4)}\\ \\text{mJ}$, $U(t) = U_0e^{-2t/\\tau} = ${sig(U0 - heat, 4)}\\ \\text{mJ}$, so the heat is $${sig(heat, 4)}\\ \\text{mJ}$.`,
      `**Check.** The charge kept is $e^{-${sig(ts / T, 3)}} = ${fx(Math.exp(-ts / T), 3)}$ of the start, the energy kept its square, $${fx(Math.exp((-2 * ts) / T), 3)}$.`,
    ],
    rubric: ['$U = q^2/2C$ gives $e^{-2t/\\tau}$.', 'The integral of $i^2R$ matches $U_0 - U(t)$.'],
    data: { C, V0, R, ts },
  };
}

// ================================================================ generators

/** Sample until `ok`, so generated numbers avoid degenerate cases (deterministic for a given rand). */
function until(rand, make, ok) {
  for (;;) {
    const x = make(rand);
    if (ok(x)) return x;
  }
}

const generators = [
  // capacitance
  {
    type: 'cap-network', topic: 'capacitance', title: 'New capacitor network',
    generate: (r) => asWritten(networkWritten({ C1: r.int(1, 9), C2: r.int(1, 9), C3: r.int(1, 9), emf: r.int(2, 12) * 2 })),
  },
  {
    type: 'cap-pair', topic: 'capacitance', title: 'New pair of capacitors',
    generate(r) {
      const how = r.pick(['series', 'parallel']);
      const [C1, C2] = until(r, (x) => [x.pick([1, 2, 3, 4, 5, 6, 8, 10]), x.pick([1, 2, 3, 4, 5, 6, 8, 10])], ([a, b]) => a !== b);
      return asAnswer(capPairItem({ C1, C2, emf: r.pick([6, 9, 12, 18, 24]), how, ask: r.pick(how === 'series' ? ['Ceq', 'Q', 'U', 'V1'] : ['Ceq', 'Q', 'U']) }));
    },
  },
  {
    type: 'plate-change', topic: 'capacitance', title: 'New change to a charged capacitor',
    generate(r) {
      const change = r.pick(['gap', 'dielectric']);
      return asChoice(plateChangeItem({ mode: r.pick(['battery', 'isolated']), change, f: change === 'gap' ? r.pick([0.5, 2, 3, 4]) : r.int(2, 6), ask: r.pick(['Q', 'V', 'U', 'E']) }));
    },
  },
  {
    type: 'plate-c', topic: 'capacitance', title: 'New parallel-plate capacitor',
    generate: (r) => asAnswer(plateItem({ Acm2: r.pick([10, 20, 25, 40, 50, 80, 100, 200]), dmm: r.pick([0.1, 0.2, 0.5, 1, 2]), kappa: r.pick([1, 1, 2.1, 3.4, 5.6]), V: r.pick([6, 9, 12, 50, 100]), ask: r.pick(['C', 'Q']) })),
  },
  {
    type: 'dielectric', topic: 'capacitance', title: 'New dielectric problem',
    generate: (r) => asWritten(dielectricItem({ Acm2: r.pick([20, 50, 100, 200]), dmm: r.pick([0.5, 1, 2]), V0: r.pick([12, 24, 50, 100]), kappa: r.int(2, 6), mode: r.pick(['battery', 'isolated']) })),
  },
  {
    type: 'cap-share', topic: 'capacitance', title: 'New pair of capacitors sharing charge',
    generate: (r) => asWritten(capShareItem({ C1: r.int(1, 10), V0: r.pick([6, 9, 12, 20, 24, 50]), C2: r.int(1, 10) })),
  },
  // current
  {
    type: 'battery-load', topic: 'current', title: 'New battery with internal resistance',
    generate: (r) => asAnswer(batteryItem({ emf: r.pick([1.5, 6, 9, 12, 24]), r: r.pick([0.2, 0.5, 1, 1.5, 2]), R: r.int(2, 20), ask: r.pick(['I', 'V', 'P']) })),
  },
  {
    type: 'wire-r', topic: 'current', title: 'New wire resistance',
    generate: (r) => asAnswer(wireRItem({ metal: r.pick(['copper', 'aluminum', 'nichrome']), L: r.pick([0.5, 1, 2, 5, 10, 20]), dmm: r.pick([0.2, 0.5, 0.8, 1, 1.5, 2]) })),
  },
  {
    type: 'wire-drift', topic: 'current', title: 'New drift speed',
    generate: (r) => asAnswer(wireItem({ V: r.pick([0.05, 0.1, 0.2, 0.5]), L: r.pick([1, 2, 5, 10]), dmm: r.pick([0.5, 1, 1.5, 2]) })),
  },
  {
    type: 'charge-count', topic: 'current', title: 'New electron count',
    generate: (r) => asAnswer(chargeCountItem({ I: r.pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), tmin: r.int(1, 10) })),
  },
  {
    type: 'emf-r', topic: 'current', title: 'New battery measurement',
    generate(r) {
      const emf = r.pick([6, 9, 12, 24]);
      const rr = r.int(1, 10) / 10;
      const I1 = r.int(1, 4) / 2;
      const I2 = I1 + r.int(1, 4) / 2;
      const V = (I) => Number((emf - I * rr).toFixed(2));
      return asWritten(emfRItem({ V1: V(I1), I1, V2: V(I2), I2 }));
    },
  },
  {
    type: 'heater', topic: 'current', title: 'New appliance rating',
    generate(r) {
      const V = r.pick([120, 230]);
      return asWritten(heaterItem({ P: r.pick([500, 750, 1000, 1200, 1500, 2000]), V, hours: r.pick([0.5, 1, 2, 3, 5]), Vlow: V - r.int(1, 4) * (V === 120 ? 5 : 10) }));
    },
  },
  // dc-circuits
  {
    type: 'ladder', topic: 'dc-circuits', title: 'New ladder network',
    generate(r) {
      const x = { emf: r.int(3, 12) * 2, R1: r.int(1, 10), R2: r.int(1, 10), R3: r.int(1, 10), R4: r.int(2, 20) };
      return asAnswer({ ...ladderItem(x), figure: ladderFig({ emf: `${x.emf}\\,\\text{V}`, R1: `${x.R1}\\,\\Omega`, R2: `${x.R2}\\,\\Omega`, R3: `${x.R3}\\,\\Omega`, R4: `${x.R4}\\,\\Omega` }) });
    },
  },
  {
    type: 'two-loop', topic: 'dc-circuits', title: 'New two-battery circuit',
    generate(r) {
      const x = { emf1: r.int(4, 24), emf2: r.int(1, 12), R1: r.int(1, 8), R2: r.int(1, 8), R3: r.int(1, 8) };
      return asAnswer({ ...twoLoopItem(x), figure: twoLoopFig({ emf1: `${x.emf1}\\,\\text{V}`, emf2: `${x.emf2}\\,\\text{V}`, R1: `${x.R1}\\,\\Omega`, R2: `${x.R2}\\,\\Omega`, R3: `${x.R3}\\,\\Omega` }) });
    },
  },
  {
    type: 'two-loop-full', topic: 'dc-circuits', title: 'New Kirchhoff problem',
    generate(r) {
      const x = until(r, (g) => ({ emf1: g.int(4, 24), emf2: g.int(1, 12), R1: g.int(1, 8), R2: g.int(1, 8), R3: g.int(1, 8) }), (g) => {
        const k = twoLoopCramer(g);
        return Math.abs(k.I1) >= 0.05 && Math.abs(k.I2) >= 0.05 && Math.abs(k.I3) >= 0.05;
      });
      return asWritten(twoLoopWritten(x));
    },
  },
  {
    type: 'req', topic: 'dc-circuits', title: 'New equivalent resistance',
    generate: (r) => asAnswer(reqItem({ R1: r.int(1, 20), R2: r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]), R3: r.pick([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]) })),
  },
  {
    type: 'divider', topic: 'dc-circuits', title: 'New voltage divider',
    generate: (r) => asAnswer(dividerItem({ emf: r.pick([5, 6, 9, 12, 15, 24]), R1: r.pick([1, 2, 3, 4.7, 5, 10, 22]), R2: r.pick([1, 2, 3, 4.7, 5, 10, 22]) })),
  },
  {
    type: 'bulb-pair', topic: 'dc-circuits', title: 'New pair of bulbs',
    generate(r) {
      const [P1, P2] = until(r, (x) => [x.pick([25, 40, 60, 75]), x.pick([60, 75, 100, 150])], ([a, b]) => a < b);
      return asWritten(bulbPairItem({ P1, P2, V: r.pick([120, 230]) }));
    },
  },
  // rc
  {
    type: 'rc-charge', topic: 'rc', title: 'New charging capacitor',
    generate(r) {
      const R = r.int(1, 50);
      const C = r.pick([10, 22, 47, 100, 220]);
      return asAnswer(rcItem({ R, C, emf: r.int(3, 24), tms: Math.max(1, Math.round(R * C * r.pick([0.3, 0.5, 1, 1.5, 2]))) }));
    },
  },
  {
    type: 'rc-discharge', topic: 'rc', title: 'New discharging capacitor',
    generate(r) {
      const R = r.int(1, 50);
      const C = r.pick([10, 22, 47, 100, 220]);
      return asAnswer(dischargeItem({ R, C, V0: r.pick([5, 6, 9, 12, 20, 24]), tms: Math.max(1, Math.round(R * C * r.pick([0.2, 0.5, 1, 1.5, 2, 3]))) }));
    },
  },
  {
    type: 'rc-time', topic: 'rc', title: 'New time to charge or discharge',
    generate(r) {
      const mode = r.pick(['charge', 'discharge']);
      return asAnswer(rcTimeItem({ R: r.int(1, 50), C: r.pick([10, 22, 47, 100, 220]), f: r.pick(mode === 'charge' ? [0.25, 0.5, 0.75, 0.9, 0.95, 0.99] : [0.05, 0.1, 0.25, 0.5, 0.75]), mode }));
    },
  },
  {
    type: 'rc-switch', topic: 'rc', title: 'New switched RC circuit',
    generate: (r) => asWritten(rcSwitchItem({ emf: r.pick([6, 9, 12, 18, 24]), R1: r.int(1, 10), R2: r.int(1, 10), R3: r.int(1, 10), C: r.pick([1, 2, 5, 10, 20, 50]) })),
  },
  {
    type: 'rc-discharge-full', topic: 'rc', title: 'New capacitor discharge',
    generate(r) {
      const C = r.pick([10, 20, 50, 100, 200]);
      const R = r.pick([5, 10, 20, 40, 50, 100]);
      return asWritten(dischargeWritten({ C, V0: r.pick([9, 12, 20, 50, 100]), R, ts: Number(sig(tau(R * 1e3, C * uF) * r.pick([0.5, 1, 1.5, 2]), 2)) }));
    },
  },
];

// ================================================================ fixed items

const PLATE_C = plateItem({ Acm2: 50, dmm: 0.5, kappa: 1, V: 12, ask: 'C' });
const CAP_PAIR = capPairItem({ C1: 3, C2: 6, emf: 12, how: 'series', ask: 'U' });
const PULL = plateChangeItem({ mode: 'battery', change: 'gap', f: 2, ask: 'U' });
const NICHROME = wireRItem({ metal: 'nichrome', L: 1.5, dmm: 0.4 });
const ELECTRONS = chargeCountItem({ I: 2, tmin: 5 });
const REQ = reqItem({ R1: 4, R2: 6, R3: 12 });
const DIVIDER = dividerItem({ emf: 12, R1: 3, R2: 1 });
const DISCHARGE = dischargeItem({ R: 2, C: 100, V0: 9, tms: 300 });
const HALF = rcTimeItem({ R: 50, C: 20, f: 0.5, mode: 'charge' });

// wo-wire: 2.0 m of copper, 1.0 mm diameter, 0.10 V across it
const WIRE = wireItem({ V: 0.1, L: 2, dmm: 1 });

export default {
  id: 'circuits',
  title: 'Circuits',
  guide: [
    '#### What the exam asks\n- **Capacitors:** $C = \\kappa\\varepsilon_0 A/d$; series and parallel networks (charges, voltages, energies); what changes when a dielectric goes in or the plates move, battery connected or isolated; two capacitors sharing charge.\n- **Current and resistance:** $R = \\rho L/A$ and scaling, drift speed, power in resistors and appliances, real batteries (emf, internal resistance, terminal voltage).\n- **DC circuits:** reduce series-parallel networks; Kirchhoff\'s junction and loop rules for two-loop circuits; meters; bulb brightness.\n- **RC circuits:** $\\tau = RC$, charging and discharging curves, the capacitor as a wire at $t = 0$ and a gap as $t \\to \\infty$, where the energy goes.',
    '#### Key equations (SI units)\n| Equation | Meaning | Units |\n| --- | --- | --- |\n| $Q = CV$, $C = \\dfrac{\\kappa\\varepsilon_0 A}{d}$ | capacitance | F |\n| $U = \\tfrac12 CV^2 = \\dfrac{Q^2}{2C}$ | stored energy | J |\n| $C_\\parallel = C_1 + C_2$, $\\dfrac{1}{C_\\text{s}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}$ | networks | F |\n| $I = nqv_dA$, $R = \\dfrac{\\rho L}{A}$, $V = IR$ | current, resistance | A, Ω |\n| $P = IV = I^2R = V^2/R$ | power | W |\n| $V_\\text{term} = \\mathcal{E} - Ir$ | real battery | V |\n| $R_\\text{s} = R_1 + R_2$, $\\dfrac{1}{R_\\parallel} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2}$ | networks | Ω |\n| $q = C\\mathcal{E}(1 - e^{-t/RC})$, $q = q_0e^{-t/RC}$ | charging, discharging | C |',
    '#### Capacitors: method\n1. Decide what is fixed: a connected battery fixes $V$, an isolated capacitor keeps $Q$.\n2. Find how $C$ changes ($\\propto \\kappa A/d$), then each quantity from $Q = CV$ and the form of $U$ that holds the fixed one ($\\tfrac12CV^2$ or $Q^2/2C$).\n3. Networks: collapse the innermost group (parallel adds, series adds reciprocals), find $Q = C_\\text{eq}\\mathcal{E}$, walk back out: series share $Q$, parallel share $V$.\n4. Capacitors joined without a battery: conserve charge, never energy.',
    '#### Current and resistance: method\n1. Geometry: $R = \\rho L/A$ with $A = \\pi d^2/4$; ratios by scaling ($d$ halved: $A/4$, $R \\times 4$).\n2. A real battery is an ideal emf in series with $r$: $I = \\mathcal{E}/(R + r)$, $V = \\mathcal{E} - Ir$; two readings give $\\mathcal{E}$ and $r$; the load gets the most power at $R = r$.\n3. Power: pick the form whose variable is shared ($I^2R$ in series, $V^2/R$ in parallel or on a fixed supply); a rating fixes $R = V^2/P$.\n4. Drift speed: $v_d = I/(neA)$, fractions of a mm/s.',
    '#### DC circuits: method\n1. Redraw; reduce series and parallel groups to $R_\\text{eq}$; find the battery current; walk back out (series share $I$, parallel share $V$).\n2. When it does not reduce (two batteries in different branches): label a current in every branch, write the junction rule, then one loop equation per independent loop ($-IR$ crossing a resistor with the current, $+\\mathcal{E}$ from $-$ to $+$). A negative answer means the current runs the other way.\n3. Bulbs: brightness is power. Removing a parallel bulb raises $R_\\text{eq}$: the series bulb dims, the survivors brighten.\n4. Meters: ammeter in series (tiny $R$), voltmeter in parallel (huge $R$); a real voltmeter loads what it measures.',
    '#### RC circuits: method\n1. $\\tau = RC$ with the resistance the capacitor sees (battery replaced by a wire); kΩ × μF = ms.\n2. Start and end from the shortcuts: at $t = 0$ an empty capacitor is a wire, as $t \\to \\infty$ a full one is a gap; solve each as a resistor network.\n3. In between, the exponential: charging $1 - e^{-t/\\tau}$, discharging $e^{-t/\\tau}$; times from $t = \\tau\\ln(1/\\text{fraction left})$.\n4. Energy: charging from a battery stores half its work, whatever $R$; a discharge\'s stored energy decays as $e^{-2t/\\tau}$.',
    '#### Traps\n- Capacitors combine opposite to resistors.\n- Battery connected: $V$ fixed. Isolated: $Q$ fixed. Decide which before scaling $U$.\n- $R \\propto L/A$ and $A \\propto d^2$: halving a diameter quadruples $R$.\n- Bulbs in series are dimmer than one alone, and the lower-rated one is brighter; in parallel each glows as if alone (ideal battery).\n- After one $\\tau$ a charge reaches 63%, a discharge keeps 37%; half is at $0.69\\tau$.',
  ],
  topics: [
    { id: 'capacitance', title: 'Capacitors', items: ['q-cap-series', 'q-dielectric', 'q-isolated', 'q-cap-energy', 'wo-cap-network', 'n-plate-c', 'q-connected-pull', 'n-cap-pair', 'q-series-voltage', 'q-c-depends', 'wr-dielectric', 'wr-cap-share'] },
    { id: 'current', title: 'Current & resistance', items: ['q-wire-scale', 'q-terminal', 'q-bulb-r', 'q-drift', 'wo-real-battery', 'wo-wire', 'n-nichrome', 'n-electrons', 'q-power-parallel', 'q-max-power', 'q-ohmic', 'wr-emf-r', 'wr-heater'] },
    { id: 'dc-circuits', title: 'DC circuits', items: ['q-series-bulbs', 'q-parallel-r', 'q-meters', 'wo-ladder', 'wo-two-loop', 'n-req', 'n-divider', 'q-bulb-remove', 'q-loop-sign', 'q-voltmeter-load', 'wr-two-loop', 'wr-bulbs'] },
    { id: 'rc', title: 'RC circuits', items: ['q-tau', 'blanks-rc', 'wo-rc-charge', 'wo-rc-derive', 'explain-rc', 'n-discharge', 'n-half-time', 'q-rc-energy', 'q-tau-change', 'q-rc-longtime', 'wr-rc-switch', 'wr-rc-discharge'] },
  ],
  generators,
  items: [
    // ---------------------------------------------------------------- capacitance
    {
      ...quick('q-cap-series', 'two capacitors in series', 'A $2.0\\ \\mu\\text{F}$ and a $3.0\\ \\mu\\text{F}$ capacitor are connected in series. What is their equivalent capacitance?', [
        { label: `$${sig(CS.s, 3)}\\ \\mu\\text{F}$`, why: `Right: $1/C = 1/2 + 1/3$, so $C = ${sig(CS.s, 3)}\\ \\mu\\text{F}$, less than either one.` },
        { label: `$${sig(CS.p, 3)}\\ \\mu\\text{F}$`, why: 'That is the parallel combination: capacitances add only in parallel.' },
        { label: '$2.5\\ \\mu\\text{F}$', why: 'Averaging is not a rule for either combination.' },
        { label: `$${sig(1 / CS.p, 3)}\\ \\mu\\text{F}$`, why: 'This inverts the sum; series needs the sum of the inverses, then one inverse.' },
      ], 'Series capacitors: reciprocals add.', [
        'In series the voltages add while the charge is shared, so the reciprocals of the capacitances add.',
        `$\\dfrac{1}{C} = \\dfrac{1}{2} + \\dfrac{1}{3} = \\dfrac{5}{6}$, so $C = \\dfrac{6}{5} = ${sig(CS.s, 3)}\\ \\mu\\text{F}$.`,
        'Check: below the smaller capacitor, as for any series pair: it acts like one capacitor with a thicker gap.',
      ]),
      type: 'cap-pair',
    },
    {
      ...quick('q-dielectric', 'a dielectric with the battery connected', `A parallel-plate capacitor stays connected to a battery while a slab of dielectric constant $\\kappa = ${KAPPA}$ fills the gap. What happens to its charge?`, [
        { label: `It is multiplied by ${KAPPA}`, why: `Right: $V$ is held by the battery and $C$ grows by $\\kappa$, so $Q = CV$ grows by ${KAPPA}.` },
        { label: `It is divided by ${KAPPA}`, why: 'Dividing describes the voltage of an isolated capacitor; here the battery fixes $V$.' },
        { label: 'It stays the same', why: 'Charge stays fixed only when the capacitor is isolated; the battery pushes more charge on.' },
        { label: `It is multiplied by ${KAPPA ** 2}`, why: '$Q = CV$ is linear in $C$; only energies can pick up squares.' },
      ], 'With a battery connected, which of $Q$ and $V$ is fixed?', [
        'The battery stays connected, so it holds $V$ fixed.',
        `The dielectric multiplies the capacitance: $C \\to \\kappa C = ${KAPPA}C$.`,
        `So $Q = CV \\to ${KAPPA}Q$ (and $U = \\tfrac12CV^2 \\to ${KAPPA}U$): the battery pushes extra charge on to keep $V$.`,
      ]),
      type: 'plate-change',
    },
    {
      ...quick('q-isolated', 'pulling isolated plates apart', 'A charged parallel-plate capacitor is disconnected from its battery, then its plate separation is doubled. What happens to the voltage and the stored energy?', [
        { label: `Both are multiplied by ${ISO.V}`, why: 'Right: $Q$ is fixed and $C$ halves, so $V = Q/C$ doubles and $U = Q^2/2C$ doubles; the extra energy is the work you did pulling.' },
        { label: 'Both are halved', why: 'That would hold with the battery connected for $U$; isolated, $Q$ stays and $C$ halves.' },
        { label: 'Voltage doubles, energy stays the same', why: 'You must pull against the attraction of the plates, so the stored energy grows.' },
        { label: 'Voltage stays the same, energy halves', why: 'Voltage is fixed only by a battery, which is disconnected here.' },
      ], 'Isolated: $Q$ is fixed. Use $V = Q/C$ and $U = Q^2/(2C)$.', [
        'Isolated: the charge has nowhere to go, so $Q$ is fixed.',
        '$C = \\varepsilon_0A/d$ halves when $d$ doubles.',
        `With $Q$ fixed, $V = Q/C$ and $U = Q^2/(2C)$ both go as $1/C$: both are multiplied by ${ISO.U}.`,
        'Check: the plates attract, so pulling them apart takes work, and that work is the extra stored energy.',
      ]),
      type: 'plate-change',
    },
    {
      ...quick('q-cap-energy', 'energy in a capacitor', 'The voltage across a capacitor is raised from $10\\ \\text{V}$ to $20\\ \\text{V}$. By what factor does its stored energy grow?', [
        { label: `$\\times ${sig(CE, 2)}$`, why: 'Right: $U = \\tfrac12 CV^2$, so doubling $V$ quadruples $U$.' },
        { label: '$\\times 2$', why: 'The charge doubles, but the energy goes as $V^2$.' },
        { label: '$\\times 1$', why: '$C$ is fixed, but the energy depends on $V$ too.' },
        { label: '$\\times 8$', why: 'Energy goes as the square of the voltage, not the cube.' },
      ], '$U = \\tfrac12 CV^2$ with $C$ unchanged.', [
        'The capacitor itself is unchanged, so $C$ is fixed and $U = \\tfrac12CV^2$ goes as $V^2$.',
        `$U_2/U_1 = (20/10)^2 = ${sig(CE, 2)}$.`,
        'Why a square: doubling $V$ doubles the charge, and each bit of it is pushed on against twice the voltage.',
      ]),
      type: 'cap-pair',
    },
    {
      id: 'wo-cap-network',
      kind: 'workout',
      type: 'cap-network',
      title: 'Problem: a capacitor network',
      ...networkItem({ C1: 6, C2: 1, C3: 2, emf: 12 }),
      figure: capNetFig({ emf: '\\mathcal{E}', C1: 'C_1', C2: 'C_2', C3: 'C_3' }),
      rubric: ['Parallel pair added (1 point).', 'Series combination with reciprocals (2 points).', 'Total charge, voltage across the pair, then $Q_2 = C_2V_{23}$ (2 points).'],
      generate(rand) {
        return networkItem({ C1: rand.int(1, 9), C2: rand.int(1, 9), C3: rand.int(1, 9), emf: rand.int(2, 12) * 2 });
      },
    },
    { id: 'n-plate-c', kind: 'try', type: 'plate-c', title: 'Quick: a parallel-plate capacitor', ...asTry(PLATE_C) },
    { ...quick('q-connected-pull', 'pulling plates apart on a battery', PULL.prompt, PULL.rows, PULL.hints.join(' '), PULL.solution), type: 'plate-change', data: PULL.data },
    { id: 'n-cap-pair', kind: 'try', type: 'cap-pair', title: 'Quick: energy in a series pair', ...asTry(CAP_PAIR) },
    {
      ...quick('q-series-voltage', 'voltage split in series', 'A $2.0\\ \\mu\\text{F}$ and a $6.0\\ \\mu\\text{F}$ capacitor are in series across a $12\\ \\text{V}$ battery. What is the voltage across the $2.0\\ \\mu\\text{F}$ capacitor?', [
        { label: `$${sig(SV.V[0], 3)}\\ \\text{V}$`, why: `Right: both carry $Q = C_\\text{eq}\\mathcal{E} = ${sig(SV.Q[0] / uF, 3)}\\ \\mu\\text{C}$, and $V = Q/C$ is largest on the smaller capacitor.` },
        { label: `$${sig(SV.V[1], 3)}\\ \\text{V}$`, why: 'That is the voltage on the $6.0\\ \\mu\\text{F}$ one: at equal charge the bigger capacitor needs less voltage.' },
        { label: '$6.0\\ \\text{V}$', why: 'An even split holds only for equal capacitors.' },
        { label: '$12\\ \\text{V}$', why: 'Each gets the full emf only in parallel; in series the voltages add up to it.' },
      ], 'Series capacitors carry the same charge; $V = Q/C$.', [
        'In series both carry the same charge $Q$, and $V_1 + V_2 = 12\\ \\text{V}$.',
        `$C_\\text{eq} = (2)(6)/(2 + 6) = ${sig(SV.Ceq / uF, 3)}\\ \\mu\\text{F}$, so $Q = ${sig(SV.Ceq / uF, 3)} \\times 12 = ${sig(SV.Q[0] / uF, 3)}\\ \\mu\\text{C}$.`,
        `$V_1 = Q/C_1 = ${sig(SV.Q[0] / uF, 3)}/2 = ${sig(SV.V[0], 3)}\\ \\text{V}$ (and $V_2 = ${sig(SV.V[1], 3)}\\ \\text{V}$; they add to 12).`,
      ]),
      type: 'cap-pair',
    },
    quick('q-c-depends', 'what capacitance depends on', 'A capacitor is moved from a $6\\ \\text{V}$ battery to a $12\\ \\text{V}$ battery, so it holds twice the charge. What happens to its capacitance?', [
      { label: 'It stays the same', why: 'Right: $C = \\kappa\\varepsilon_0A/d$ depends only on the geometry and the dielectric; $Q$ and $V$ double together.' },
      { label: 'It doubles', why: '$C = Q/V$, but $V$ doubled along with $Q$: the ratio is unchanged.' },
      { label: 'It halves', why: 'Reading $C = Q/V$ with only $V$ doubled forgets that $Q$ doubled too.' },
      { label: 'It quadruples', why: 'The stored energy quadruples ($U = \\tfrac12CV^2$), not the capacitance.' },
    ], 'What does $C = \\kappa\\varepsilon_0A/d$ contain?', [
      '$C = \\kappa\\varepsilon_0A/d$: plate area, gap and dielectric, nothing about the charge.',
      'Doubling the voltage doubles the charge ($Q = CV$), so the ratio $Q/V = C$ stays the same.',
      'What does change: the energy, $\\tfrac12CV^2$, by a factor of 4.',
    ]),
    {
      id: 'wr-dielectric',
      kind: 'written',
      type: 'dielectric',
      title: 'Problem: a dielectric slab, battery removed',
      ...dielectricItem({ Acm2: 100, dmm: 1, V0: 50, kappa: 4, mode: 'isolated' }),
    },
    {
      id: 'wr-cap-share',
      kind: 'written',
      type: 'cap-share',
      title: 'Problem: two capacitors share a charge',
      ...capShareItem({ C1: 4, V0: 12, C2: 2 }),
    },

    // ---------------------------------------------------------------- current and resistance
    {
      ...quick('q-wire-scale', 'stretching a wire', 'A wire is replaced by one of the same metal with twice the length and half the diameter. By what factor does its resistance change?', [
        { label: `$\\times ${WS}$`, why: `Right: $R = \\rho L/A$; $L$ doubles and $A \\propto d^2$ drops to a quarter, so $R$ grows by $2 \\times 4 = ${WS}$.` },
        { label: '$\\times 4$', why: 'Halving the diameter quarters the area; the doubled length gives another factor of 2.' },
        { label: '$\\times 1$', why: 'This treats halving the diameter as halving the area: area goes as diameter squared.' },
        { label: '$\\times 2$', why: 'This keeps the area fixed; the thinner wire adds a factor of 4.' },
      ], '$R = \\rho L/A$ with $A = \\pi d^2/4$.', [
        '$R = \\rho L/A$ with the same metal ($\\rho$ fixed); the area of a round wire is $A = \\pi d^2/4$.',
        'Doubling $L$ doubles $R$; halving $d$ makes $A$ a quarter, which multiplies $R$ by 4.',
        `$R' = \\rho\\,\\dfrac{2L}{A/4} = ${WS}\\,\\rho\\dfrac{L}{A}$.`,
      ]),
      type: 'wire-r',
    },
    {
      ...quick('q-terminal', 'terminal voltage', 'A $12.0\\ \\text{V}$ battery with internal resistance $0.50\\ \\Omega$ drives a $5.5\\ \\Omega$ resistor. What is the voltage across the battery\'s terminals?', [
        { label: `$${sig(TB.Vterm, 3)}\\ \\text{V}$`, why: `Right: $I = 12/(5.5 + 0.5) = ${sig(TB.I, 3)}\\ \\text{A}$ and $V = \\mathcal{E} - Ir = ${sig(TB.Vterm, 3)}\\ \\text{V}$.` },
        { label: '$12.0\\ \\text{V}$', why: 'The emf appears at the terminals only when no current flows.' },
        { label: `$${sig(12 + TB.I * 0.5, 3)}\\ \\text{V}$`, why: 'The internal drop subtracts while the battery discharges; it adds only when it is being charged.' },
        { label: `$${sig(TB.I * 0.5, 3)}\\ \\text{V}$`, why: 'That is the drop inside the battery, not the terminal voltage.' },
      ], 'Find $I$ with both resistances in series, then subtract the internal drop.', [
        'The internal resistance is in series with the load, so one current flows through both.',
        `$I = \\dfrac{\\mathcal{E}}{R + r} = \\dfrac{12.0}{5.5 + 0.5} = ${sig(TB.I, 3)}\\ \\text{A}$.`,
        `$V = \\mathcal{E} - Ir = 12.0 - (${sig(TB.I, 3)})(0.50) = ${sig(TB.Vterm, 3)}\\ \\text{V}$; check: $IR = (${sig(TB.I, 3)})(5.5) = ${sig(TB.I * 5.5, 3)}\\ \\text{V}$, the same.`,
      ]),
      type: 'battery-load',
    },
    {
      ...quick('q-bulb-r', 'a bulb\'s rating', 'A bulb is rated $60\\ \\text{W}$ at $120\\ \\text{V}$. What is its resistance when lit?', [
        { label: `$${sig(BR.R, 3)}\\ \\Omega$`, why: `Right: $R = V^2/P = 120^2/60 = ${sig(BR.R, 3)}\\ \\Omega$.` },
        { label: '$2.0\\ \\Omega$', why: 'This is $V/P$, which has no meaning as a resistance; use $P = V^2/R$.' },
        { label: `$${sig(BR.I, 3)}\\ \\Omega$`, why: 'That number is the current in amperes, $P/V$.' },
        { label: '$7200\\ \\Omega$', why: 'This is $V \\cdot P$; divide $V^2$ by $P$ instead.' },
      ], '$P = V^2/R$.', [
        'A rating gives the power at a stated voltage: use the form of the power law with those two, $P = V^2/R$.',
        `$R = \\dfrac{V^2}{P} = \\dfrac{14400}{60} = ${sig(BR.R, 3)}\\ \\Omega$.`,
        `Check: the current is $P/V = ${sig(BR.I, 3)}\\ \\text{A}$ and $V/I = ${sig(120 / BR.I, 3)}\\ \\Omega$, the same.`,
      ]),
      type: 'heater',
    },
    {
      ...quick('q-drift', 'drift speed', 'In a copper wire carrying a few amperes, the electrons\' drift speed is about', [
        { label: 'a fraction of a millimeter per second', why: 'Right: $v_d = I/(nqA)$ is tiny because $n \\approx 8.5 \\times 10^{28}\\ \\text{m}^{-3}$ is enormous.' },
        { label: 'the speed of light', why: 'The signal (the field) travels near light speed; the electrons themselves crawl.' },
        { label: 'about $10^6\\ \\text{m/s}$', why: 'That is the electrons\' random thermal-like speed, which averages to zero; the drift on top is tiny.' },
        { label: 'about $1\\ \\text{m/s}$', why: 'Far too fast: put $n$, $e$ and a mm-scale area into $v_d = I/(neA)$.' },
      ], '$v_d = I/(neA)$ with $n \\approx 8.5 \\times 10^{28}\\ \\text{m}^{-3}$.', [
        'The current is the charge density times the drift speed times the area: $I = neAv_d$.',
        'With $I = 2\\ \\text{A}$ and $A = 1\\ \\text{mm}^2$: $v_d = 2/(8.5 \\times 10^{28} \\cdot 1.6 \\times 10^{-19} \\cdot 10^{-6}) \\approx 1.5 \\times 10^{-4}\\ \\text{m/s}$.',
        'Why a lamp still lights at once: the field that pushes the electrons spreads along the wire at nearly light speed, so all of them start drifting together.',
      ]),
      type: 'wire-drift',
    },
    {
      id: 'wo-real-battery',
      kind: 'workout',
      type: 'battery-load',
      title: 'Problem: a battery with internal resistance',
      ...batteryItem({ emf: 9, r: 1, R: 8 }),
      rubric: ['Current with $R + r$ in series (2 points).', '$P = I^2R$ for the load only (2 points).', 'Answer in W (1 point).'],
      generate(rand) {
        return batteryItem({ emf: rand.pick([1.5, 6, 9, 12, 24]), r: rand.pick([0.5, 1, 1.5, 2]), R: rand.int(2, 20) });
      },
    },
    {
      id: 'wo-wire',
      kind: 'workout',
      type: 'wire-drift',
      title: 'Problem: current in a copper wire',
      ...WIRE,
      rubric: ['Area and $R = \\rho L/A$ (2 points).', 'Ohm\'s law for $I$ (1 point).', '$v_d = I/(neA)$ in mm/s (2 points).'],
    },
    { id: 'n-nichrome', kind: 'try', type: 'wire-r', title: 'Quick: a heater wire', ...asTry(NICHROME) },
    { id: 'n-electrons', kind: 'try', type: 'charge-count', title: 'Quick: counting electrons', ...asTry(ELECTRONS) },
    quick('q-power-parallel', 'which resistor gets hotter', `A $2.0\\ \\Omega$ and a $6.0\\ \\Omega$ resistor are connected in parallel across a $12\\ \\text{V}$ battery. Which dissipates more power?`, [
      { label: `The $2.0\\ \\Omega$ resistor (${sig(PP.a, 3)} W vs ${sig(PP.b, 3)} W)`, why: 'Right: in parallel both have the full $12\\ \\text{V}$, and $P = V^2/R$ is largest for the smallest $R$.' },
      { label: `The $6.0\\ \\Omega$ resistor (${sig(PP.a, 3)} W vs ${sig(PP.b, 3)} W)`, why: '"More resistance, more heat" is true at equal current (series, $I^2R$), not at equal voltage.' },
      { label: 'Both the same', why: 'They share the voltage, not the current: the smaller resistor carries three times the current.' },
      { label: 'It depends on the battery\'s internal resistance', why: 'An internal resistance lowers both by the same factor (they share one voltage), so the comparison stands.' },
    ], 'In parallel, which is shared: the current or the voltage?', [
      'Parallel resistors share the voltage: both have $12\\ \\text{V}$ across them.',
      `With $V$ shared, use $P = V^2/R$: $144/2 = ${sig(PP.a, 3)}\\ \\text{W}$ and $144/6 = ${sig(PP.b, 3)}\\ \\text{W}$.`,
      'Check: the $2\\ \\Omega$ carries $6\\ \\text{A}$, the $6\\ \\Omega$ only $2\\ \\text{A}$; $IV$ gives the same powers.',
    ]),
    quick('q-max-power', 'getting the most power out', 'A $12\\ \\text{V}$ battery has internal resistance $2.0\\ \\Omega$. Which load resistor receives the most power from it?', [
      { label: `$2.0\\ \\Omega$ (${sig(MP[2], 3)} W)`, why: 'Right: the load\'s power $\\mathcal{E}^2R/(R + r)^2$ peaks when $R = r$.' },
      { label: `$1.0\\ \\Omega$ (${sig(MP[1], 3)} W)`, why: 'A smaller load draws more current, but more of the power is lost inside the battery.' },
      { label: `$4.0\\ \\Omega$ (${sig(MP[4], 3)} W)`, why: 'A larger load takes a bigger share of the voltage, but the current falls faster.' },
      { label: 'All three receive the same power', why: 'The power depends on $R$: compute $I^2R$ with $I = \\mathcal{E}/(R + r)$ for each.' },
    ], 'Write $P = I^2R$ with $I = \\mathcal{E}/(R + r)$ for each load.', [
      'The load\'s power is $P = I^2R$ with $I = \\mathcal{E}/(R + r)$, so $P = \\mathcal{E}^2R/(R + r)^2$.',
      `$R = 1$: $${sig(MP[1], 3)}\\ \\text{W}$; $R = 2$: $${sig(MP[2], 3)}\\ \\text{W}$; $R = 4$: $${sig(MP[4], 3)}\\ \\text{W}$.`,
      'Setting $dP/dR = 0$ gives $R = r$: maximum power transfer, at which half the emf\'s power is lost inside the battery.',
    ]),
    quick('q-ohmic', 'a bulb is not ohmic', `A $12\\ \\text{V}$ bulb draws $1.0\\ \\text{A}$ at $12\\ \\text{V}$. At $3.0\\ \\text{V}$ it draws $${sig(OH.I, 2)}\\ \\text{A}$, not $${sig(OH.ohmic, 2)}\\ \\text{A}$. Why?`, [
      { label: 'The filament is cooler at 3 V, so its resistance is lower', why: `Right: a metal's resistivity grows with temperature; the dim filament has $R = 3.0/${sig(OH.I, 2)} = ${sig(3 / OH.I, 2)}\\ \\Omega$, against $12\\ \\Omega$ when hot.` },
      { label: 'Ohm\'s law fails at low voltage for every resistor', why: 'An ohmic resistor (fixed temperature) has $I \\propto V$ at every voltage; the bulb\'s temperature changes.' },
      { label: 'The battery\'s internal resistance changes', why: 'The numbers are the bulb\'s own voltage and current; the source does not enter.' },
      { label: 'Fewer free electrons are available at low voltage', why: 'The density of free electrons is set by the metal, not the voltage; the collisions (resistivity) change with temperature.' },
    ], 'Compare $V/I$ in the two cases. What differs between a dim and a bright filament?', [
      `$V/I$ is $12\\ \\Omega$ at $12\\ \\text{V}$ but $${sig(3 / OH.I, 2)}\\ \\Omega$ at $3\\ \\text{V}$: the resistance is not constant.`,
      'A metal\'s resistivity rises with temperature (more vibrating ions to collide with), and the filament runs much hotter at full voltage.',
      'So the $I$–$V$ curve of a bulb bends over: it is not ohmic, though each point still satisfies $V = IR$ with that point\'s $R$.',
    ]),
    {
      id: 'wr-emf-r',
      kind: 'written',
      type: 'emf-r',
      title: 'Problem: measuring a battery',
      ...emfRItem({ V1: 11, I1: 2, V2: 10, I2: 4 }),
    },
    {
      id: 'wr-heater',
      kind: 'written',
      type: 'heater',
      title: 'Problem: a space heater',
      ...heaterItem({ P: 1500, V: 120, hours: 2, Vlow: 108 }),
    },

    // ---------------------------------------------------------------- DC circuits
    {
      ...quick('q-series-bulbs', 'bulbs in series and in parallel', 'Two identical bulbs are first connected in series to an ideal battery, then in parallel to the same battery. Compared with the series case, each bulb in parallel is', [
        { label: 'brighter: four times the power', why: 'Right: in series each gets $\\mathcal{E}/2$, so $P = (\\mathcal{E}/2)^2/R$; in parallel each gets $\\mathcal{E}$, so $P = \\mathcal{E}^2/R$, four times as much.' },
        { label: 'brighter: twice the power', why: 'The voltage doubles, and power goes as $V^2$, so the factor is 4.' },
        { label: 'the same brightness', why: 'In series the battery\'s voltage is split between the two bulbs; in parallel each gets all of it.' },
        { label: 'dimmer', why: 'Parallel branches each see the full emf of an ideal battery.' },
      ], 'Find the voltage across one bulb each way, then $P = V^2/R$.', [
        'Series: two equal resistances split the emf, $V = \\mathcal{E}/2$ per bulb. Parallel: each bulb is straight across the battery, $V = \\mathcal{E}$.',
        'At fixed $R$, $P = V^2/R$: doubling $V$ multiplies $P$ by 4.',
        'So each parallel bulb uses four times the power it had in series (and the battery supplies eight times as much in total).',
      ]),
      type: 'bulb-pair',
    },
    {
      ...quick('q-parallel-r', 'resistors in parallel', 'A $6.0\\ \\Omega$ and a $3.0\\ \\Omega$ resistor are in parallel. What is the equivalent resistance?', [
        { label: `$${sig(PR, 3)}\\ \\Omega$`, why: `Right: $1/R = 1/6 + 1/3 = 1/2$, so $R = ${sig(PR, 3)}\\ \\Omega$, less than the smaller one.` },
        { label: `$${sig(seriesR([6, 3]), 3)}\\ \\Omega$`, why: 'That is the series combination.' },
        { label: '$4.5\\ \\Omega$', why: 'Averaging is not a rule; a parallel combination is always below the smallest resistor.' },
        { label: '$0.50\\ \\Omega$', why: 'This is $1/R$: invert it.' },
      ], 'Parallel resistors: reciprocals add.', [
        'In parallel the currents add at a shared voltage, so the reciprocals (conductances) add.',
        `$\\dfrac{1}{R} = \\dfrac{1}{6} + \\dfrac{1}{3} = \\dfrac{1}{2}$, so $R = ${sig(PR, 3)}\\ \\Omega$ (also $R_1R_2/(R_1 + R_2) = 18/9$).`,
        'Check: a second path can only make it easier for current to flow, so the result is below $3\\ \\Omega$.',
      ]),
      type: 'req',
    },
    quick('q-meters', 'connecting meters', 'How should an ammeter and a voltmeter be connected to measure the current through and the voltage across a resistor?', [
      { label: 'Ammeter in series, voltmeter in parallel', why: 'Right: the ammeter must carry the same current (series, near-zero resistance); the voltmeter must see the same voltage (parallel, huge resistance).' },
      { label: 'Ammeter in parallel, voltmeter in series', why: 'A near-zero-resistance ammeter in parallel shorts the resistor; a voltmeter in series blocks the current.' },
      { label: 'Both in series', why: 'A voltmeter in series would carry almost no current and read nearly the whole emf.' },
      { label: 'Both in parallel', why: 'An ammeter in parallel short-circuits the resistor.' },
    ], 'Which meter must carry the same current, and which must see the same voltage?', [
      'Current is the same through series elements; voltage is the same across parallel ones.',
      'So the ammeter goes in series with the resistor, the voltmeter across it.',
      'Ideal ammeters have $R \\to 0$ and ideal voltmeters $R \\to \\infty$, so neither disturbs the circuit it measures.',
    ]),
    {
      id: 'wo-ladder',
      kind: 'workout',
      type: 'ladder',
      title: 'Problem: current in one branch',
      ...ladderItem({ emf: 18, R1: 3, R2: 4, R3: 8, R4: 12 }),
      figure: ladderFig({ emf: '\\mathcal{E}', R1: 'R_1', R2: 'R_2', R3: 'R_3', R4: 'R_4' }),
      rubric: ['Equivalent resistance by reduction (2 points).', 'Battery current and block voltage (2 points).', '$I_4 = V/R_4$ (1 point).'],
      generate(rand) {
        return ladderItem({ emf: rand.int(3, 12) * 2, R1: rand.int(1, 10), R2: rand.int(1, 10), R3: rand.int(1, 10), R4: rand.int(2, 20) });
      },
    },
    {
      id: 'wo-two-loop',
      kind: 'workout',
      type: 'two-loop',
      title: 'Problem: Kirchhoff\'s rules',
      ...twoLoopItem({ emf1: 12, emf2: 3, R1: 2, R2: 3, R3: 3 }),
      figure: twoLoopFig({ emf1: '\\mathcal{E}_1', emf2: '\\mathcal{E}_2', R1: 'R_1', R2: 'R_2', R3: 'R_3' }),
      rubric: ['A current (or the node potential) assigned to every branch (1 point).', 'Junction and loop equations written with correct signs (2 points).', 'Solved for $I_3$ in A (2 points).'],
      generate(rand) {
        return twoLoopItem({ emf1: rand.int(4, 24), emf2: rand.int(1, 12), R1: rand.int(1, 8), R2: rand.int(1, 8), R3: rand.int(1, 8) });
      },
    },
    { id: 'n-req', kind: 'try', type: 'req', title: 'Quick: equivalent resistance', ...asTry(REQ) },
    { id: 'n-divider', kind: 'try', type: 'divider', title: 'Quick: a voltage divider', ...asTry(DIVIDER) },
    {
      ...quick('q-bulb-remove', 'unscrewing a bulb', 'Three identical bulbs: A in series with the parallel pair B, C (figure), on an ideal battery. Bulb C is unscrewed. What happens to A and B?', [
        { label: 'A gets dimmer, B gets brighter', why: `Right: without C the total resistance rises from ${sig(BM.with.Req, 3)} to ${sig(BM.without.Req, 3)} Ω, so less current flows through A; B now gets all of it instead of half, and a bigger share of the voltage.` },
        { label: 'A gets brighter, B gets dimmer', why: 'Removing a parallel path raises the total resistance, so the battery current through A falls, not rises.' },
        { label: 'Both stay the same', why: 'C\'s branch is in parallel with B only, not with the battery, so removing it changes the total resistance and the current through A.' },
        { label: 'Both get dimmer', why: 'A does dim, but B gains: it used to share the current with C and now carries all of it.' },
      ], 'Does removing C raise or lower the total resistance? Then follow the battery current through A.', [
        `With C: B ∥ C is $R/2$, $R_\\text{eq} = 1.5R$, the battery current is $\\mathcal{E}/1.5R$; A gets all of it, B half. With $R = 12\\ \\Omega$, $\\mathcal{E} = 12\\ \\text{V}$: $P_A = ${sig(BM.with.P.A, 3)}\\ \\text{W}$, $P_B = ${sig(BM.with.P.B, 3)}\\ \\text{W}$.`,
        `Without C: A and B in series, $R_\\text{eq} = 2R$, current $\\mathcal{E}/2R$ through both: $P_A = P_B = ${sig(BM.without.P.A, 3)}\\ \\text{W}$.`,
        'So A dims (less current) and B brightens (its share of the current rose from half of a larger current to all of a smaller one).',
      ]),
      figure: bulbsFig,
    },
    quick('q-loop-sign', 'signs in the loop rule', 'Walking around a loop in the direction of the current, you cross a resistor $R$ and then a battery from its positive terminal to its negative terminal. What are the two changes in potential?', [
      { label: '$-IR$, then $-\\mathcal{E}$', why: 'Right: potential drops across a resistor in the direction of the current, and drops by $\\mathcal{E}$ going from $+$ to $-$ through a battery.' },
      { label: '$-IR$, then $+\\mathcal{E}$', why: 'A rise of $\\mathcal{E}$ is crossing from $-$ to $+$; here you go from $+$ to $-$.' },
      { label: '$+IR$, then $-\\mathcal{E}$', why: 'Current flows from high to low potential through a resistor, so walking with it you go down.' },
      { label: '$+IR$, then $+\\mathcal{E}$', why: 'Both signs are reversed: with the current through $R$ is downhill, and $+ \\to -$ through a battery is downhill too.' },
    ], 'Through a resistor, current flows from high to low potential. A battery\'s $+$ terminal is the high one.', [
      'Current runs downhill through a resistor, so walking with it the potential drops by $IR$.',
      'A battery\'s $+$ terminal is $\\mathcal{E}$ above its $-$ terminal; going $+ \\to -$ drops by $\\mathcal{E}$.',
      'Here the battery is being charged (current enters its $+$ terminal); the loop rule adds all changes to zero either way.',
    ]),
    quick('q-voltmeter-load', 'a real voltmeter', `Two $10\\ \\text{k}\\Omega$ resistors in series sit across a $12\\ \\text{V}$ battery. A voltmeter of resistance $10\\ \\text{k}\\Omega$ is connected across one of them. What does it read?`, [
      { label: `$${sig(VL.real, 3)}\\ \\text{V}$`, why: `Right: the meter in parallel makes that resistor ${sig(loaded(10, 10), 3)} kΩ, so the divider gives $12 \\times 5/15 = ${sig(VL.real, 3)}\\ \\text{V}$.` },
      { label: `$${sig(VL.ideal, 3)}\\ \\text{V}$`, why: 'That is the voltage without the meter: an ideal (infinite-resistance) voltmeter would read it, but this one draws current.' },
      { label: '$12\\ \\text{V}$', why: 'The meter is across one resistor, not the battery.' },
      { label: '$3.0\\ \\text{V}$', why: 'The meter lowers the reading, but the divider is $5$ of $15\\ \\text{k}\\Omega$, not a quarter.' },
    ], 'The meter is a resistor in parallel with the one it measures.', [
      `The voltmeter and the resistor it sits across form a parallel pair: $10 \\parallel 10 = ${sig(loaded(10, 10), 3)}\\ \\text{k}\\Omega$.`,
      `Divider: $V = 12 \\times \\dfrac{${sig(loaded(10, 10), 3)}}{10 + ${sig(loaded(10, 10), 3)}} = ${sig(VL.real, 3)}\\ \\text{V}$, against $${sig(VL.ideal, 3)}\\ \\text{V}$ without the meter.`,
      'A voltmeter must have a resistance much larger than what it measures, or it changes the voltage it reads.',
    ]),
    {
      id: 'wr-two-loop',
      kind: 'written',
      type: 'two-loop-full',
      title: 'Problem: a two-loop circuit',
      ...twoLoopWritten({ emf1: 12, emf2: 6, R1: 2, R2: 4, R3: 4 }),
    },
    {
      id: 'wr-bulbs',
      kind: 'written',
      type: 'bulb-pair',
      title: 'Problem: two bulbs in series',
      ...bulbPairItem({ P1: 60, P2: 100, V: 120 }),
    },

    // ---------------------------------------------------------------- RC circuits
    {
      ...quick('q-tau', 'one time constant', 'A $10\\ \\text{k}\\Omega$ resistor charges a $50\\ \\mu\\text{F}$ capacitor from a battery. What is the time constant, and what fraction of the final charge is on the capacitor after one time constant?', [
        { label: `$${sig(TQ, 2)}\\ \\text{s}$; $${fx(TQ_ONE * 100, 0)}\\%$`, why: `Right: $\\tau = RC = ${sig(TQ, 2)}\\ \\text{s}$ and $1 - e^{-1} = ${fx(TQ_ONE, 3)}$.` },
        { label: `$${sig(TQ, 2)}\\ \\text{s}$; $${fx((1 - TQ_ONE) * 100, 0)}\\%$`, why: '$e^{-1}$ is what is left of the gap (or of the charge when discharging); charging reaches $1 - e^{-1}$.' },
        { label: '$500\\ \\text{s}$; $63\\%$', why: 'Convert: kΩ times μF is $10^3 \\times 10^{-6} = 10^{-3}$, so the product is in milliseconds.' },
        { label: `$${sig(TQ, 2)}\\ \\text{s}$; $50\\%$`, why: 'Half the charge is reached at $\\tau\\ln 2 \\approx 0.69\\tau$, not at $\\tau$.' },
      ], '$\\tau = RC$; charging: $q/Q_f = 1 - e^{-t/\\tau}$.', [
        `$\\tau = RC = (10 \\times 10^3\\ \\Omega)(50 \\times 10^{-6}\\ \\text{F}) = ${sig(TQ, 2)}\\ \\text{s}$ (ohms times farads is seconds).`,
        `Charging: $q/Q_f = 1 - e^{-t/\\tau}$; at $t = \\tau$ that is $1 - e^{-1} = ${fx(TQ_ONE, 3)}$, about $${fx(TQ_ONE * 100, 0)}\\%$.`,
        'Memory aid: each $\\tau$ removes 63% of what is left to do; after $5\\tau$ less than 1% remains.',
      ]),
      type: 'rc-time',
    },
    {
      id: 'blanks-rc',
      kind: 'blanks',
      type: 'rc-switch',
      title: 'Fill in: an RC circuit at the switch and long after',
      prompt: 'An uncharged capacitor in series with a resistor is connected to a battery at $t = 0$. Choose the word for each quantity.',
      lines: [
        ['\\text{At } t = 0\\text{: current}', chip('i0', 'maximum'), '\\text{, capacitor voltage}', chip('v0', 'zero')],
        ['\\text{As } t \\to \\infty\\text{: current}', chip('iInf', 'zero'), '\\text{, capacitor voltage}', chip('vInf', 'maximum')],
        ['\\text{At } t = 0 \\text{ the capacitor acts like a}', { id: 'act', chips: ['\\text{wire}', '\\text{gap}'], answer: '\\text{wire}' }],
      ],
      solution: [
        'A capacitor\'s voltage is $q/C$, and the charge cannot change in an instant: an empty capacitor starts at $0\\ \\text{V}$.',
        'So at first the whole emf is across $R$: $I_0 = \\mathcal{E}/R$, the largest current, as if the capacitor were a wire.',
        'As it fills, $V_C \\to \\mathcal{E}$ and the voltage left for $R$, hence the current, dies away: a full capacitor acts like a gap.',
      ],
    },
    {
      id: 'wo-rc-charge',
      kind: 'workout',
      type: 'rc-charge',
      title: 'Problem: a charging capacitor',
      ...rcItem({ R: 20, C: 100, emf: 9, tms: 3000 }),
      rubric: ['$\\tau = RC$ in consistent units (2 points).', 'Charging formula $V_C = \\mathcal{E}(1 - e^{-t/\\tau})$ (2 points).', 'Evaluated in V (1 point).'],
      generate(rand) {
        const R = rand.int(1, 50);
        const C = rand.pick([10, 22, 47, 100, 220]);
        return rcItem({ R, C, emf: rand.int(3, 24), tms: Math.max(1, Math.round(R * C * rand.pick([0.3, 0.5, 1, 1.5, 2]))) });
      },
    },
    {
      id: 'wo-rc-derive',
      kind: 'workout',
      title: 'Derivation: charging a capacitor',
      prompt: 'A resistor $R$ and an uncharged capacitor $C$ are connected in series to a battery $\\mathcal{E}$ at $t = 0$. Use the loop rule to derive $q(t) = C\\mathcal{E}\\,(1 - e^{-t/RC})$ and $i(t) = \\dfrac{\\mathcal{E}}{R}e^{-t/RC}$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: ['Loop rule: $\\mathcal{E} - iR - q/C = 0$ with $i = dq/dt$.', 'Separate variables: $\\dfrac{dq}{C\\mathcal{E} - q} = \\dfrac{dt}{RC}$.', 'Integrate from $q = 0$ at $t = 0$; the left side gives a logarithm.'],
      solution: [
        '**Loop rule.** Going around with the current: $\\mathcal{E} - iR - \\dfrac{q}{C} = 0$, and the current fills the capacitor, $i = \\dfrac{dq}{dt}$.',
        '**Separate.** $R\\dfrac{dq}{dt} = \\mathcal{E} - \\dfrac{q}{C} = \\dfrac{C\\mathcal{E} - q}{C}$, so $\\dfrac{dq}{C\\mathcal{E} - q} = \\dfrac{dt}{RC}$.',
        '**Integrate** from $(0, 0)$ to $(t, q)$: $-\\ln\\dfrac{C\\mathcal{E} - q}{C\\mathcal{E}} = \\dfrac{t}{RC}$, so $C\\mathcal{E} - q = C\\mathcal{E}e^{-t/RC}$ and $q = C\\mathcal{E}(1 - e^{-t/RC})$.',
        '**Current.** $i = \\dfrac{dq}{dt} = \\dfrac{C\\mathcal{E}}{RC}e^{-t/RC} = \\dfrac{\\mathcal{E}}{R}e^{-t/RC}$: it starts at $\\mathcal{E}/R$ and decays with time constant $\\tau = RC$.',
        '**Check.** $q(0) = 0$, $q(\\infty) = C\\mathcal{E}$ (the full capacitor at the emf), and $i(0) = \\mathcal{E}/R$ (the capacitor acting as a wire).',
      ],
      rubric: ['Loop equation with $i = dq/dt$ (2 points).', 'Variables separated correctly (2 points).', 'Integrated with the initial condition $q(0) = 0$ (2 points).', 'Current found by differentiating (2 points).'],
    },
    {
      id: 'explain-rc',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain what the time constant of an RC circuit is and why a capacitor charging through a resistor slows down as it fills. Where does the battery\'s energy go?',
      points: [
        '$\\tau = RC$ (seconds) is the time for the charge to reach $1 - e^{-1} \\approx 63\\%$ of its final value (or for a discharge to fall to $37\\%$).',
        'The current is $(\\mathcal{E} - q/C)/R$: as the capacitor\'s voltage grows, less is left across $R$, so the current, and the filling rate, shrink.',
        'The battery supplies $Q\\mathcal{E} = C\\mathcal{E}^2$; half is stored in the capacitor ($\\tfrac12 C\\mathcal{E}^2$) and half is heat in $R$, whatever $R$ is.',
      ],
    },
    { id: 'n-discharge', kind: 'try', type: 'rc-discharge', title: 'Quick: a discharging capacitor', ...asTry(DISCHARGE) },
    { id: 'n-half-time', kind: 'try', type: 'rc-time', title: 'Quick: half charged', ...asTry(HALF) },
    quick('q-rc-energy', 'where the energy goes', `A $100\\ \\mu\\text{F}$ capacitor is charged from empty to $12\\ \\text{V}$ by a battery through a resistor. The battery does $${sig(RE.battery * 1e3, 3)}\\ \\text{mJ}$ of work. How much ends up stored in the capacitor?`, [
      { label: `$${sig(RE.stored * 1e3, 3)}\\ \\text{mJ}$, half, whatever the resistance`, why: 'Right: the battery moves $Q = C\\mathcal{E}$ through $\\mathcal{E}$, doing $C\\mathcal{E}^2$; the capacitor stores $\\tfrac12C\\mathcal{E}^2$, and the other half is heat in $R$.' },
      { label: `All $${sig(RE.battery * 1e3, 3)}\\ \\text{mJ}$`, why: 'Current flows through the resistor the whole time, and it turns energy into heat.' },
      { label: 'Half with a large resistance, almost all with a small one', why: 'A smaller $R$ means a larger current for a shorter time; $\\int i^2R\\,dt$ comes out $\\tfrac12C\\mathcal{E}^2$ for every $R$.' },
      { label: `$${sig(RE.stored * 0.63 * 1e3, 3)}\\ \\text{mJ}$, 63% of it`, why: '63% is the charge after one time constant, not an energy share of the full charge.' },
    ], 'Compare the battery\'s work $Q\\mathcal{E}$ with $\\tfrac12C\\mathcal{E}^2$.', [
      `The battery moves $Q = C\\mathcal{E} = 1.2\\ \\text{mC}$ through $12\\ \\text{V}$: $W = Q\\mathcal{E} = ${sig(RE.battery * 1e3, 3)}\\ \\text{mJ}$.`,
      `Stored: $U = \\tfrac12C\\mathcal{E}^2 = \\tfrac12(100 \\times 10^{-6})(12)^2 = ${sig(RE.stored * 1e3, 3)}\\ \\text{mJ}$.`,
      `The rest, $${sig(RE.heat * 1e3, 3)}\\ \\text{mJ}$, is heat in $R$; integrating $i^2R$ gives exactly $\\tfrac12C\\mathcal{E}^2$ for any $R$.`,
    ]),
    quick('q-tau-change', 'doubling the resistance', 'In an RC charging circuit, the resistor is replaced by one of twice the resistance. What changes?', [
      { label: 'The charging takes twice as long; the final charge is the same', why: 'Right: $\\tau = RC$ doubles and $I_0 = \\mathcal{E}/R$ halves, but the final charge $C\\mathcal{E}$ does not involve $R$.' },
      { label: 'The final charge halves', why: 'The final charge $Q = C\\mathcal{E}$ is reached once no current flows, so $R$ drops out.' },
      { label: 'The charging is twice as fast', why: 'A larger $R$ lets less current through, so filling is slower: $\\tau = RC$ grows.' },
      { label: 'Nothing changes', why: 'The time constant $RC$ depends on $R$.' },
    ], 'Which quantities contain $R$: $\\tau$, $I_0$, $Q_\\text{final}$?', [
      '$\\tau = RC$: doubling $R$ doubles the time constant, so every stage of the charging takes twice as long.',
      'The initial current $\\mathcal{E}/R$ halves: less current, slower filling.',
      'The final charge $C\\mathcal{E}$ is set by the capacitor and the emf alone: the same.',
    ]),
    {
      ...quick('q-rc-longtime', 'long after the switch', 'In the figure ($\\mathcal{E} = 12\\ \\text{V}$, $R_1 = 2\\ \\Omega$, $R_2 = 4\\ \\Omega$, $R_3 = 6\\ \\Omega$) the capacitor starts empty and switch S closes at $t = 0$. Long after, what current does the battery supply?', [
        { label: `$${sig(LT.Iinf, 3)}\\ \\text{A}$`, why: `Right: a full capacitor passes no current, so only $R_1$ and $R_2$ carry it: $12/(2 + 4) = ${sig(LT.Iinf, 3)}\\ \\text{A}$.` },
        { label: `$${sig(LT.I0, 3)}\\ \\text{A}$`, why: 'That is the current at $t = 0$, when the empty capacitor acts like a wire and $R_3$ is in parallel with $R_2$.' },
        { label: '$0$', why: 'The capacitor blocks its own branch only; $R_2$ still connects the battery around.' },
        { label: `$${sig(12 / 12, 3)}\\ \\text{A}$`, why: 'This puts all three resistors in series; $R_3$ carries no current once the capacitor is full.' },
      ], 'A full capacitor acts like a gap: which resistors still carry current?', [
        'Long after the switch closes the capacitor is full and no current enters it: its branch ($R_3$ and $C$) is a gap.',
        `What remains is $R_1$ in series with $R_2$: $I = 12/(2 + 4) = ${sig(LT.Iinf, 3)}\\ \\text{A}$.`,
        `Check: at $t = 0$ (capacitor a wire) the battery gives $12/(2 + 4 \\parallel 6) = ${sig(LT.I0, 3)}\\ \\text{A}$, more, since the extra branch is open then.`,
      ]),
      type: 'rc-switch',
      figure: rcSwitchFig({ emf: '12\\,\\text{V}', R1: '2\\,\\Omega', R2: '4\\,\\Omega', R3: '6\\,\\Omega', C: 'C' }),
    },
    {
      id: 'wr-rc-switch',
      kind: 'written',
      type: 'rc-switch',
      title: 'Problem: switching on an RC circuit',
      ...rcSwitchItem({ emf: 18, R1: 3, R2: 6, R3: 4, C: 10 }),
    },
    {
      id: 'wr-rc-discharge',
      kind: 'written',
      type: 'rc-discharge-full',
      title: 'Problem: a capacitor discharges',
      ...dischargeWritten({ C: 50, V0: 20, R: 40, ts: 3 }),
    },
  ],
};
