import { C } from '../../lectern/src/core/stage.js';
import {
  wireState, driftSpeed, resistance, RHO, N_COPPER, E_CHARGE, powerIV, powerI2R, powerV2R, realBattery, filamentCurrent, seriesR,
} from '../model/circuits.js';
import { circuit, wire, resistor, battery, bulb, currentArrow, label as clabel, num } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => (+v.toFixed(d)).toString().replace('-', '\u2212');
/** Scientific notation with `digits` significant figures, as TeX: 1.96\times 10^{-7}. */
const sci = (v, digits = 3) => {
  const [m, e] = v.toExponential(digits - 1).split('e');
  return Number(e) === 0 ? m : `${m}\\times 10^{${Number(e)}}`;
};

// the copper wire of the drift figure: 0.1 V across 1.5 m of 1.5 mm² copper, then twice the area
const W1 = wireState({ V: 0.1, L: 1.5, A: 1.5e-6 });
const W2 = wireState({ V: 0.1, L: 1.5, A: 3e-6 });
const CROSS_MIN = 1.5 / W1.vd / 60;
const NEA = N_COPPER * E_CHARGE * 1.5e-6; // C per m of wire

// I–V graph
const OHM = { R1: 10, R2: 20, Vmax: 12 };
const FIL_3 = filamentCurrent(3);
const FIL_R3 = 3 / FIL_3;
const FIL_R12 = 12 / filamentCurrent(12);

// bulbs at 120 V
const R60 = powerV2R(120, 1) / 60;
const R100 = powerV2R(120, 1) / 100;
const I_SER = 120 / seriesR([R60, R100]);
const P60S = powerI2R(I_SER, R60);
const P100S = powerI2R(I_SER, R100);

// real battery
const BAT = { emf: 9, r: 0.5, R: 4 };
const RB = realBattery(BAT.emf, BAT.r, BAT.R);
const SHORT = realBattery(BAT.emf, BAT.r, 0);
const P_IV = powerIV(RB.I, RB.Vterm);
const P_I2R = powerI2R(RB.I, BAT.R);
const P_V2R = powerV2R(RB.Vterm, BAT.R);

// the loop: 12 V battery, 4 Ω and 2 Ω
const LOOP = { emf: 12, R1: 4, R2: 2 };
const LOOP_I = LOOP.emf / seriesR([LOOP.R1, LOOP.R2]);
const LOOP_V = { a: 0, b: LOOP.emf, c: LOOP.emf - LOOP_I * LOOP.R1, d: LOOP.emf - LOOP_I * (LOOP.R1 + LOOP.R2) };
const HIGHEST = Object.keys(LOOP_V).reduce((m, k) => (LOOP_V[k] > LOOP_V[m] ? k : m), 'a');

const WIRE_FACTOR = resistance(RHO.copper, 2, 4) / resistance(RHO.copper, 1, 1);
const BULB_R = powerV2R(120, 1) / 60;

// ---------------------------------------------------------------- figure helpers

/** A stretch of wire seen from the side: copper body, fixed ions, free electrons. */
function wireBody(s, { x = 140, y = 300, w = 680, h = 90, visible = false } = {}) {
  const body = s.rect(x, y - h / 2, w, h, { color: C.muted, width: 3, radius: h / 2, visible });
  const ions = [];
  const els = [];
  const rows = Math.max(1, Math.floor((h - 20) / 30));
  for (let r = 0; r < rows; r++) {
    const yy = y - ((rows - 1) * 30) / 2 + r * 30;
    for (let xx = x + 40 + (r % 2) * 25; xx < x + w - 30; xx += 50) {
      ions.push(s.circle(xx, yy, 7, { color: C.muted, width: 2, visible }));
      els.push(s.dot(xx + 25, yy + 6, { r: 6, color: C.blue, visible }));
    }
  }
  return { body, ions: s.group(...ions), els: s.group(...els) };
}

/** The 12 V loop: battery up the left column, R1 along the top, R2 down the right. Corners a b c d. */
const LP = { l: 110, r: 400, t: 150, b: 450 };
const CORN = { a: [LP.l, LP.b], b: [LP.l, LP.t], c: [LP.r, LP.t], d: [LP.r, LP.b] };
function loopCircuit(s, { visible = false, values = true } = {}) {
  const c = circuit(s, {
    xs: [LP.l, LP.r], top: LP.t, bottom: LP.b,
    cols: [[{ id: 'bat', kind: 'bat', label: values ? `${LOOP.emf}\\,\\text{V}` : '\\mathcal{E}', side: 'right' }], [{ id: 'R2', kind: 'R', label: values ? `${LOOP.R2}\\,\\Omega` : 'R_2', side: 'left' }]],
    rails: [[{ id: 'R1', kind: 'R', label: values ? `${LOOP.R1}\\,\\Omega` : 'R_1' }]],
    nodes: false, visible,
  });
  const names = s.group(
    ...Object.entries({ a: [-16, 18], b: [-16, -18], c: [16, -18], d: [16, 18] }).map(([k, [dx, dy]]) =>
      s.tex(k, { x: CORN[k][0] + dx, y: CORN[k][1] + dy, size: 32, color: C.muted, anchor: [dx < 0 ? 1 : 0, 0.5], visible })),
  );
  return { c, names };
}
/** Potential along the loop, u in [0, 1]: four equal sides a→b→c→d→a, each element in the middle 40 % of its side. */
const SIDE_DV = [LOOP.emf, -LOOP_I * LOOP.R1, -LOOP_I * LOOP.R2, 0];
function loopV(u) {
  let V = 0;
  for (let k = 0; k < 4; k++) {
    const lo = k / 4;
    if (u <= lo + 0.25 + 1e-9) {
      const f = Math.max(0, Math.min(1, ((u - lo) * 4 - 0.3) / 0.4));
      return V + SIDE_DV[k] * f;
    }
    V += SIDE_DV[k];
  }
  return V;
}

// ---------------------------------------------------------------- interlude items

function resistanceItem({ mat, L, dmm }) {
  const rho = RHO[mat];
  const A = Math.PI * (dmm * 1e-3 / 2) ** 2;
  const R = resistance(rho, L, A);
  const r = (dmm / 2) * 1e-3;
  return {
    prompt: `A ${mat} wire is $${L}\\ \\text{m}$ long with diameter $${dmm}\\ \\text{mm}$. Its resistivity is $\\rho = ${sci(rho)}\\ \\Omega\\cdot\\text{m}$. What is its resistance, **in ohms**?`,
    answer: { type: 'number', value: R, tol: Math.abs(R) * 0.015 },
    hints: [
      'Resistance comes from the material and the shape: $R = \\rho L/A$, where $A$ is the **cross-sectional area** $\\pi r^2$ (the face the current flows through).',
      `The radius is half the diameter, in meters: $r = ${sci(r)}\\ \\text{m}$. Square it before multiplying by $\\pi$.`,
      `You should get $A = ${sci(A)}\\ \\text{m}^2$; now divide $\\rho L$ by it.`,
    ],
    solution: [
      `Asked: the resistance of a uniform ${mat} wire. Current flows along its length $L$ through the circular cross-section, so $R = \\rho L/A$ applies with $A = \\pi r^2$.`,
      `Radius $r = ${dmm}/2\\ \\text{mm} = ${sci(r)}\\ \\text{m}$.`,
      `Area $A = \\pi r^2 = \\pi (${sci(r)}\\ \\text{m})^2 = ${sci(A)}\\ \\text{m}^2$.`,
      `$R = \\dfrac{\\rho L}{A} = \\dfrac{(${sci(rho)}\\ \\Omega\\cdot\\text{m})(${L}\\ \\text{m})}{${sci(A)}\\ \\text{m}^2} = ${num(R)}\\ \\Omega$.`,
      `Check the units: $\\Omega\\cdot\\text{m}\\cdot\\text{m}/\\text{m}^2 = \\Omega$. ${mat === 'copper' ? `Copper is an excellent conductor: the same wire in nichrome would have about ${Math.round(RHO.nichrome / RHO.copper)} times the resistance.` : `${mat === 'nichrome' ? 'Nichrome' : 'Aluminum'} resists about ${num(rho / RHO.copper, 2)} times more than copper of the same shape${mat === 'nichrome' ? ', which is why heater elements use it' : ''}.`}`,
    ],
    data: { mat, L, dmm, R },
  };
}

function batteryItem({ emf, r, R }) {
  const b = realBattery(emf, r, R);
  return {
    prompt: `A battery with emf $\\mathcal{E} = ${emf}\\ \\text{V}$ and internal resistance $r = ${r}\\ \\Omega$ drives a $${R}\\ \\Omega$ resistor. What is the voltage across the battery's terminals, **in volts**?`,
    answer: { type: 'number', value: b.Vterm, tol: Math.abs(b.Vterm) * 0.01 },
    hints: [
      'Model the battery as an ideal emf in series with $r$. The same current flows through $r$ and the load, so add them: $I = \\mathcal{E}/(R + r)$.',
      'The terminals sit outside $r$, so they show the emf minus the drop inside: $V_{\\text{terminal}} = \\mathcal{E} - Ir$ (or, the same thing, $IR$).',
      `You should find $I = ${fx(b.I, 3)}\\ \\text{A}$. How many volts does that lose across $r = ${r}\\ \\Omega$?`,
    ],
    solution: [
      'The picture: one loop, ideal emf, then $r$ inside the case, then the load $R$. One path, so one current.',
      `Total resistance: $R + r = ${R} + ${r} = ${fx(R + r, 3)}\\ \\Omega$.`,
      `Current: $I = \\dfrac{\\mathcal{E}}{R + r} = \\dfrac{${emf}}{${fx(R + r, 3)}} = ${fx(b.I, 3)}\\ \\text{A}$.`,
      `Lost inside: $Ir = ${fx(b.I, 3)} \\times ${r} = ${fx(b.I * r, 3)}\\ \\text{V}$, so $V_{\\text{terminal}} = ${emf} - ${fx(b.I * r, 3)} = ${fx(b.Vterm, 3)}\\ \\text{V}$.`,
      `Check: $IR = ${fx(b.I, 3)} \\times ${R} = ${fx(b.I * R, 3)}\\ \\text{V}$, the same, and a little below the emf, as a real battery under load should be.`,
    ],
    data: { emf, r, R, Vterm: b.Vterm },
  };
}

function loopFigure(s) {
  const { c, names } = loopCircuit(s, { visible: true });
  currentArrow(s, [(LP.l + LP.r) / 2, LP.t + 40], 'right', { label: 'I' });
  for (const k of Object.keys(CORN)) s.dot(CORN[k][0], CORN[k][1], { r: 7, color: C.ink });
  return { c, names };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'current',
  title: 'Current & resistance',
  goals: [
    'Define current as the rate of charge flow, with conventional direction, and explain why electrons drift slowly.',
    'Compute drift speed from $I = neAv_d$.',
    'Use Ohm\u2019s law and $R = \\rho L/A$, and recognize a non-ohmic filament on an I–V graph.',
    'Compute power three ways: $IV$, $I^2R$, $V^2/R$.',
    'Handle emf and internal resistance, and track the potential around a loop.',
  ],
  beats: [
    // ------------------------------------------------ current
    {
      id: 'flow',
      title: 'Charge on the move',
      scene(s) {
        const w = wireBody(s, { y: 260, h: 90 });
        const bat = battery(s, [430, 450], [530, 450], { plus: 'a', visible: false });
        const leads = [
          wire(s, [[140, 260], [100, 260], [100, 450], [430, 450]], { visible: false }),
          wire(s, [[820, 260], [860, 260], [860, 450], [530, 450]], { visible: false }),
        ];
        const plane = s.line(480, 200, 480, 320, { color: C.yellow, width: 4, dash: true, visible: false });
        const law = s.tex('I = \\dfrac{dQ}{dt}', { x: 480, y: 100, size: 52, color: C.teal, visible: false });
        const unit = s.tex('1\\ \\text{A} = 1\\ \\text{C/s} \\approx 6\\times 10^{18}\\ e^-/\\text{s}', { x: 480, y: 530, size: 34, visible: false });
        return { ...w, bat, leads, plane, law, unit };
      },
      steps: [
        {
          say: 'So far, the charges sat still. Connect a battery across a wire, and they move.',
          do: async (s, o) => {
            await s.all(o.body.fadeIn(), o.ions.fadeIn(), o.els.fadeIn());
            await s.all(...o.leads.map((l) => l.draw()), o.bat.draw());
          },
        },
        {
          say: 'The battery sets up an electric field inside the conductor, and the free electrons respond. That flow of charge is current: the amount of charge passing a point, per second.',
          do: async (s, o) => {
            await o.plane.draw();
            await o.els.shift(-50, 0, { duration: 2500 });
          },
        },
        {
          say: 'In symbols: $I = dQ/dt${I equals d Q by d t}, the rate at which charge flows past a point. It\'s the same idea as gallons per minute in a pipe.',
          do: (s, o) => o.law.write(),
        },
        { say: 'One amp is one coulomb every second: about six times ten to the eighteen electrons.', do: (s, o) => o.unit.fadeIn() },
      ],
    },
    {
      id: 'conventions',
      title: 'Which way, and how fast?',
      scene(s) {
        const w = wireBody(s, { y: 250, h: 90 });
        const iArrow = currentArrow(s, [480, 160], 'right', { len: 160, label: 'I\\ \\text{(conventional)}', visible: false });
        const eArrow = s.arrow(560, 335, 400, 335, { color: C.green, width: 4, visible: false });
        const eLab = s.tex('\\text{electron drift } v_d', { x: 480, y: 375, size: 32, color: C.green, visible: false });
        const plus = s.tex('+', { x: 110, y: 250, size: 48, color: C.red, visible: false });
        const minus = s.tex('-', { x: 850, y: 250, size: 48, color: C.blue, visible: false });
        const slow = s.tex(`v_d \\sim ${fx(W1.vd * 1000, 1)}\\ \\text{mm/s}`, { x: 300, y: 480, size: 38, color: C.green, visible: false });
        const fast = s.tex('\\text{field: } \\approx c', { x: 690, y: 480, size: 38, color: C.orange, visible: false });
        return { ...w, iArrow, eArrow, eLab, plus, minus, slow, fast };
      },
      steps: [
        {
          say: 'Two conventions trip people up here. First, current direction is defined as the way positive charge would move: out of the battery\'s plus terminal, around the circuit, and into its minus terminal.',
          do: async (s, o) => {
            await s.all(o.body.fadeIn(), o.ions.fadeIn(), o.els.fadeIn(), o.plus.fadeIn(), o.minus.fadeIn());
            await o.iArrow.draw();
          },
        },
        {
          say: 'In a metal, the moving charges are electrons, so they actually go the other way. Circuit analysis doesn\'t care; just never mix the two in one problem.',
          do: async (s, o) => {
            await s.all(o.eArrow.draw(), o.eLab.fadeIn());
            await o.els.shift(-40, 0, { duration: 2000 });
          },
        },
        {
          say: 'Second, the electrons move absurdly slowly, typically well under a millimeter per second.',
          do: (s, o) => o.slow.write(),
        },
        {
          say: 'The light still comes on instantly, because the field travels through the wire at nearly light speed, and starts every electron in the circuit moving at once.',
          do: (s, o) => o.fast.write(),
        },
      ],
    },
    {
      id: 'inside-wire',
      title: 'Inside a copper wire',
      scene(s) {
        const w = wireBody(s, { y: 220, h: 90 });
        const wide = wireBody(s, { y: 220, h: 180 });
        const r1 = s.tex(`0.1\\ \\text{V},\\ 1.5\\ \\text{m},\\ 1.5\\ \\text{mm}^2:\\quad I = ${fx(W1.I, 2)}\\ \\text{A},\\ \\ v_d = ${fx(W1.vd * 1000, 2)}\\ \\text{mm/s}`, { x: 480, y: 410, size: 29, visible: false });
        const cross = s.tex(`\\text{crossing time} = 1.5\\ \\text{m}/v_d \\approx ${Math.round(CROSS_MIN)}\\ \\text{min}`, { x: 480, y: 477, size: 32, color: C.muted, visible: false });
        const r2 = s.tex(`3\\ \\text{mm}^2:\\quad I = ${fx(W2.I, 2)}\\ \\text{A},\\ \\ v_d = ${fx(W2.vd * 1000, 2)}\\ \\text{mm/s}`, { x: 480, y: 545, size: 32, color: C.green, visible: false });
        return { w, wide, r1, cross, r2 };
      },
      steps: [
        {
          say: 'Here\'s the inside of a copper wire. Blue dots are free electrons, and grey rings are the fixed copper ions.',
          do: async (s, o) => {
            await o.w.body.fadeIn();
            await o.w.ions.fadeIn();
            await o.w.els.fadeIn();
          },
        },
        { say: 'The electrons jiggle fast in random directions, and drift slowly to the left.', do: (s, o) => o.w.els.shift(-30, 0, { duration: 3000 }) },
        {
          say: 'With a tenth of a volt across a meter and a half of wire, about six amps flow, but the drift speed is only about three tenths of a millimeter per second. An electron would take well over an hour to cross the wire!',
          do: async (s, o) => {
            await o.r1.fadeIn();
            await o.cross.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'Now double the wire\'s cross-section. The current doubles, but the drift speed stays the same: there are just more lanes.',
          do: async (s, o) => {
            await s.all(o.w.body.fadeOut(), o.w.ions.fadeOut(), o.w.els.fadeOut());
            await s.all(o.wide.body.fadeIn(), o.wide.ions.fadeIn(), o.wide.els.fadeIn());
            await o.r2.fadeIn();
          },
        },
      ],
    },
    {
      id: 'drift-direction',
      kind: 'try',
      title: 'Which way do the electrons go?',
      say: 'Check yourself on direction and speed.',
      prompt: 'Conventional current in a copper wire points to the **right**. What are the electrons doing?',
      answer: { type: 'choice', value: 'left-slow' },
      choices: [
        { id: 'right-fast', label: 'Moving right, close to the speed of light', why: 'Two mix-ups: electrons are negative, so they move against the current, and it is the **field** that travels near light speed, not the electrons.' },
        { id: 'left-slow', label: 'Drifting left, about a millimeter per second or slower', why: 'Right: negative carriers drift opposite to conventional current, and only slowly, well under a millimeter per second for household currents.' },
        { id: 'right-slow', label: 'Drifting right, about a millimeter per second', why: 'The speed is right, the direction is not: conventional current is the way **positive** charge would move, so electrons go the other way.' },
        { id: 'still', label: 'Not moving; only the field moves', why: 'The electrons do move, just slowly; a current is charge actually crossing each cross-section.' },
      ],
      hint: 'Conventional current is defined by positive charge. What sign do the carriers in a metal have?',
      solution: [
        'Conventional current is the direction **positive** charge would flow. In metals the carriers are electrons, which are negative, so they drift the **opposite** way: to the left.',
        `And slowly: six amps in a $1.5\\ \\text{mm}^2$ copper wire is a drift of only ${fx(W1.vd * 1000, 2)} mm/s.`,
        'What travels fast is the field that sets them all moving at once.',
      ],
    },
    {
      id: 'drift-formula',
      title: 'Counting the carriers',
      scene(s) {
        const tube = s.rect(150, 120, 600, 120, { color: C.muted, width: 3, radius: 20, visible: false });
        const slab = s.rect(470, 120, 140, 120, { color: C.yellow, width: 4, visible: false });
        const face = s.line(610, 120, 610, 240, { color: C.yellow, width: 6, visible: false });
        const br = s.brace(470, 250, 610, 250, { label: 'v_d\\,\\Delta t', side: 'below', size: 32 });
        br.hide();
        const aLab = s.tex('A', { x: 770, y: 180, size: 36, anchor: [0, 0.5], visible: false });
        const row = (t, y, o = {}) => s.tex(t, { x: 80, y, size: 36, anchor: [0, 0.5], visible: false, ...o });
        const q = row('\\Delta Q = (n\\,A\\,v_d\\,\\Delta t)\\,e', 362);
        const i = row('I = \\dfrac{\\Delta Q}{\\Delta t} = n\\,e\\,A\\,v_d', 440, { color: C.teal });
        const vd = row(`v_d = \\dfrac{${fx(W1.I, 2)}}{(8.5\\times 10^{28})(1.6\\times 10^{-19})(1.5\\times 10^{-6})} = ${fx(W1.vd * 1000, 2)}\\ \\text{mm/s}`, 527, { size: 30, color: C.green, x: 480, anchor: [0.5, 0.5] });
        return { tube, slab, face, br, aLab, q, i, vd };
      },
      steps: [
        {
          say: 'How slow is slow? Picture the carriers in a wire of cross-section A, all drifting at $v_d${v d}.',
          do: async (s, o) => {
            await s.all(o.tube.draw(), o.aLab.fadeIn());
          },
        },
        {
          say: 'In a time $\\Delta t${delta t}, every carrier within $v_d\\,\\Delta t${v d delta t} of a face crosses it: a slab holding $nAv_d\\,\\Delta t${n A v d delta t} carriers, each with charge e.',
          do: async (s, o) => {
            await s.all(o.slab.draw(), o.face.draw(), o.br.fadeIn());
            await o.q.write();
          },
        },
        { say: 'Divide by the time: $I = neAv_d${I equals n e A v d}.', do: (s, o) => o.i.write() },
        {
          say: 'Copper has about $8.5\\times 10^{28}${eight point five times ten to the twenty-eight} free electrons per cubic meter, so our six amps drift at under three tenths of a millimeter per second.',
          do: (s, o) => o.vd.write(),
          hold: 2500,
        },
      ],
    },
    {
      id: 'wider-drift',
      kind: 'try',
      title: 'A fatter wire',
      say: 'Here is a ratio question about that formula.',
      prompt: 'The same voltage is put across two copper wires of the same length. Wire B has **twice the cross-sectional area** of wire A. How does the drift speed in B compare with A?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'half', label: 'Half as fast: the same electrons spread over twice the area', why: 'That assumes the current stays fixed. At fixed **voltage**, B has half the resistance, so its current doubles too.' },
        { id: 'same', label: 'The same', why: `Right: B carries twice the current through twice the area, so $v_d = I/(neA)$ is unchanged (${fx(W1.vd * 1000, 3)} vs ${fx(W2.vd * 1000, 3)} mm/s).` },
        { id: 'double', label: 'Twice as fast: the current doubles', why: 'The current does double, but it is shared among twice as many lanes, so each electron drifts no faster.' },
        { id: 'four', label: 'Four times as fast', why: 'Neither the field nor the material changed, so nothing pushes each electron harder.' },
      ],
      hint: 'Fixed $V$: find how $R$, then $I$, changes. Then use $v_d = I/(neA)$.',
      solution: [
        `$R = \\rho L/A$: doubling $A$ halves $R$, so at fixed $V$ the current doubles: ${fx(W1.I, 2)} A becomes ${fx(W2.I, 2)} A.`,
        '$v_d = I/(neA)$: both $I$ and $A$ doubled, so $v_d$ is unchanged.',
        'Physically, the drift speed is set by the field inside the wire, $E = V/L$, which is the same for both wires.',
      ],
    },
    // ------------------------------------------------ resistance
    {
      id: 'collisions',
      title: 'Why a steady drift?',
      scene(s) {
        const ions = s.group(...[0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1, 2].map((j) => s.circle(200 + i * 110 + (j % 2) * 55, 160 + j * 90, 12, { color: C.muted, width: 3, visible: false }))));
        const pts = [[180, 210], [300, 190], [330, 260], [450, 240], [500, 160], [610, 200], [650, 300], [760, 270]].map(([x, y]) => [x + 0, y]);
        const path = s.path('M' + pts.map((p) => p.join(' ')).join('L'), { color: C.blue, width: 3, dash: true, visible: false });
        const e = s.dot(pts[0][0], pts[0][1], { r: 9, color: C.blue, visible: false });
        const field = s.arrow(760, 400, 200, 400, { color: C.orange, width: 4, visible: false });
        const fLab = s.tex('\\vec E', { x: 480, y: 435, size: 34, color: C.orange, visible: false });
        const ratio = s.tex('v_d \\propto E\\quad\\Rightarrow\\quad I \\propto V\\quad\\Rightarrow\\quad R = \\dfrac{V}{I}', { x: 480, y: 510, size: 38, visible: false });
        return { ions, path, pts, e, field, fLab, ratio };
      },
      steps: [
        {
          say: 'So why do the electrons drift, instead of accelerating forever? They keep colliding with the vibrating ions of the metal, which turns their kinetic energy into heat.',
          do: async (s, o) => {
            await s.all(o.ions.fadeIn(), o.e.draw());
            await s.all(
              o.path.draw({ duration: 2000 }),
              (async () => {
                for (const p of o.pts.slice(1)) await o.e.moveTo(...p, { duration: 2000 / (o.pts.length - 1) });
              })(),
            );
          },
        },
        {
          say: 'The net effect is a steady drift speed proportional to the field, and a current proportional to the voltage. The ratio is the resistance.',
          do: async (s, o) => {
            await s.all(o.field.draw(), o.fLab.fadeIn());
            await o.ratio.write();
          },
        },
      ],
    },
    {
      id: 'ohm',
      title: 'Ohm\u2019s law and resistivity',
      scene(s) {
        const law = s.tex('V = IR', { x: 480, y: 80, size: 60, visible: false });
        const res = resistor(s, [320, 220], [640, 220], { visible: false });
        const iA = currentArrow(s, [365, 195], 'right', { label: 'I', visible: false });
        const vBr = s.brace(400, 252, 560, 252, { label: 'V', side: 'below', size: 34 });
        vBr.hide();
        const rho = s.tex('R = \\dfrac{\\rho L}{A}', { x: 480, y: 405, size: 48, visible: false });
        const long = s.tex('L \\uparrow \\Rightarrow R\\uparrow\\qquad A\\uparrow \\Rightarrow R\\downarrow', { x: 480, y: 495, size: 36, color: C.muted, visible: false });
        const cu = s.tex(`\\rho_{\\text{Cu}} = ${(RHO.copper * 1e8).toFixed(2)}\\times 10^{-8}\\ \\Omega\\cdot\\text{m}\\qquad \\rho_{\\text{nichrome}} = ${(RHO.nichrome * 1e6).toFixed(1)}\\times 10^{-6}\\ \\Omega\\cdot\\text{m}`, { x: 480, y: 545, size: 30, visible: false });
        return { law, res, iA, vBr, rho, long, cu };
      },
      steps: [
        { say: 'That\'s Ohm\'s law: $V = IR${V equals I times R}.', do: (s, o) => o.law.write() },
        {
          say: 'The voltage across a resistor equals the current times the resistance.',
          do: async (s, o) => {
            await o.res.draw();
            await s.all(o.iA.draw(), o.vBr.fadeIn());
          },
        },
        {
          say: 'And for a plain wire, $R = \\rho L/A${R equals rho L over A}, just as you\'d guess for water in a pipe: longer is harder, wider is easier.',
          do: async (s, o) => {
            await o.rho.write();
            await o.long.fadeIn();
          },
        },
        {
          say: 'Rho, the resistivity, is set by the material: about one point seven times ten to the minus eight ohm meters for copper.',
          do: (s, o) => o.cu.fadeIn(),
        },
      ],
    },
    {
      id: 'wire-factor',
      kind: 'try',
      title: 'Longer and fatter',
      say: 'Try a wire-shape question.',
      prompt: 'You replace a wire with one of the same metal that is **twice as long** and has **twice the diameter**. Its resistance is multiplied by what factor? (Type a decimal.)',
      answer: { type: 'number', value: WIRE_FACTOR, tol: 0.01 },
      hint: 'Use $R = \\rho L/A$ as a ratio. How does the cross-sectional area depend on the diameter?',
      solution: [
        'Same metal, so $\\rho$ cancels in the ratio: only $L$ and $A$ matter, through $R = \\rho L/A$.',
        'Doubling $L$ doubles $R$: a longer path.',
        'Doubling the **diameter** multiplies the area $\\pi d^2/4$ by $2^2 = 4$, which divides $R$ by 4: more lanes.',
        `Net: $\\dfrac{R_{\\text{new}}}{R} = \\dfrac{2}{4} = ${WIRE_FACTOR}$.`,
        'Check: the common slip is to treat the diameter like the area and get $2/2 = 1$.',
      ],
    },
    {
      id: 'heater-wire',
      kind: 'workout',
      title: 'Resistance of a heater wire',
      say: 'Now compute a resistance from a wire\'s shape, every line.',
      ...resistanceItem({ mat: 'nichrome', L: 2, dmm: 0.5 }),
      rubric: [
        'Converted the diameter to a radius in meters.',
        'Used the cross-sectional area $\\pi r^2$, not the diameter or the surface area.',
        'Applied $R = \\rho L/A$ and gave the answer in ohms.',
      ],
      generate(rand) {
        return resistanceItem({ mat: rand.pick(['nichrome', 'copper', 'aluminum']), L: rand.int(1, 20), dmm: rand.pick([0.2, 0.3, 0.4, 0.5, 0.8, 1]) });
      },
    },
    {
      id: 'iv-graph',
      title: 'Current against voltage',
      scene(s) {
        const ax = s.axes({ x: 470, y: 300, width: 620, height: 380, range: [0, OHM.Vmax, 0, 1.3], labels: false, visible: false });
        const [ox, oy] = ax.toStage([0, 0]);
        const t = (tex, x, y, anchor, color = C.muted) => s.tex(tex, { x, y, size: 30, color, anchor, visible: false });
        const frame = s.group(
          t('I\\ (\\text{A})', ox - 10, oy - 395, [1, 0.5]),
          t('V\\ (\\text{V})', ox + 620, oy - 28, [1, 0.5]),
          ...[3, 6, 9, 12].map((v) => t(String(v), ax.toStage([v, 0])[0], oy + 28, [0.5, 0.5])),
          ...[0.5, 1].map((v) => t(String(v), ox - 12, ax.toStage([0, v])[1], [1, 0.5])),
        );
        const g1 = ax.graph((v) => v / OHM.R1, { domain: [0, OHM.Vmax], color: C.blue, visible: false });
        const g2 = ax.graph((v) => v / OHM.R2, { domain: [0, OHM.Vmax], color: C.teal, visible: false });
        const l1 = t(`${OHM.R1}\\,\\Omega`, ax.toStage([OHM.Vmax, OHM.Vmax / OHM.R1])[0] + 10, ax.toStage([OHM.Vmax, OHM.Vmax / OHM.R1])[1] - 18, [0, 0.5], C.blue);
        const l2 = t(`${OHM.R2}\\,\\Omega`, ax.toStage([OHM.Vmax, OHM.Vmax / OHM.R2])[0] + 10, ax.toStage([OHM.Vmax, OHM.Vmax / OHM.R2])[1], [0, 0.5], C.teal);
        const slope = t('\\text{slope} = 1/R', 330, 160, [0.5, 0.5], C.ink);
        const gb = ax.graph((v) => filamentCurrent(v), { domain: [0, OHM.Vmax], color: C.yellow, dash: true, visible: false });
        const lb = t('\\text{bulb}', ax.toStage([OHM.Vmax, filamentCurrent(OHM.Vmax)])[0] + 10, ax.toStage([OHM.Vmax, filamentCurrent(OHM.Vmax)])[1] + 16, [0, 0.5], C.ink);
        return { ax, frame, g1, g2, l1, l2, slope, gb, lb };
      },
      steps: [
        {
          say: 'On this graph of current against voltage, an ohmic resistor gives a straight line, with slope one over R.',
          do: async (s, o) => {
            await s.all(o.ax.draw(), o.frame.fadeIn());
            await o.g1.draw();
            await s.all(o.l1.fadeIn(), o.slope.fadeIn());
          },
        },
        {
          say: 'So the ten ohm line is twice as steep as the twenty ohm line.',
          do: async (s, o) => {
            await o.g2.draw();
            await o.l2.fadeIn();
          },
        },
        {
          say: 'A light bulb filament is not ohmic. It heats up as the current grows, its resistance rises, and its curve bends over.',
          do: async (s, o) => {
            await o.gb.draw({ duration: 1500 });
            await o.lb.fadeIn();
          },
        },
      ],
    },
    {
      id: 'filament',
      kind: 'try',
      title: 'A cold filament',
      say: 'Here is a trap about that bent curve.',
      prompt: `A bulb draws $1\\ \\text{A}$ at its rated $12\\ \\text{V}$, so it has $${fx(FIL_R12, 0)}\\ \\Omega$ when lit. At $3\\ \\text{V}$ it draws $${fx(FIL_3, 3)}\\ \\text{A}$. What is its resistance at $3\\ \\text{V}$?`,
      answer: { type: 'choice', value: 'lower' },
      choices: [
        { id: 'same', label: `$${fx(FIL_R12, 0)}\\ \\Omega$: resistance is a fixed property of the bulb`, why: 'Only for an ohmic device. A filament\'s resistance depends on its temperature, and at 3 V it is much cooler.' },
        { id: 'lower', label: `About $${fx(FIL_R3, 1)}\\ \\Omega$: lower, because the filament is cooler`, why: `Right: $R = V/I = 3/${fx(FIL_3, 3)} = ${fx(FIL_R3, 1)}\\ \\Omega$. A cooler metal scatters electrons less.` },
        { id: 'higher', label: 'Higher: less current means more resistance', why: 'Less current at a lower voltage says nothing by itself; compute $V/I$. The ratio is smaller here.' },
        { id: 'quarter', label: `$${fx(FIL_R12 / 4, 0)}\\ \\Omega$: a quarter of the voltage gives a quarter of the resistance`, why: 'Resistance does not scale with voltage like that; the current did not stay at 1 A. Use $R = V/I$ with the measured current.' },
      ],
      hint: 'Resistance is the ratio $V/I$ at that operating point.',
      solution: [
        `At $3\\ \\text{V}$: $R = V/I = 3/${fx(FIL_3, 3)} = ${fx(FIL_R3, 1)}\\ \\Omega$.`,
        `At $12\\ \\text{V}$: $R = 12/1 = ${fx(FIL_R12, 0)}\\ \\Omega$. The hot filament has the larger resistance.`,
        'On the I–V graph that is the curve bending over: each extra volt buys less current, because heating raises $R$.',
      ],
    },
    // ------------------------------------------------ power
    {
      id: 'power',
      title: 'Power: energy per second',
      scene(s) {
        const b = bulb(s, [380, 200], [580, 200], { glow: 0, visible: false });
        const hill = s.path('M220 320 L360 320 L600 460 L740 460', { color: C.muted, width: 3, visible: false });
        const q = s.dot(360, 310, { r: 12, color: C.red, visible: false });
        const vBr = s.brace(760, 320, 760, 460, { label: 'V', side: 'right', size: 34 });
        vBr.hide();
        const perQ = s.tex('\\text{each coulomb: } V\\ \\text{joules}', { x: 240, y: 520, size: 32, anchor: [0, 0.5], visible: false });
        const law = s.tex('P = IV', { x: 480, y: 80, size: 56, color: C.green, visible: false });
        return { b, hill, q, vBr, perQ, law };
      },
      steps: [
        { say: 'Resistors turn electrical energy into heat, or light, in a bulb.', do: async (s, o) => { await o.b.draw(); await o.b.glow(0.8); } },
        {
          say: 'Each coulomb that drops through a potential difference V gives up V joules, and I coulombs pass every second.',
          do: async (s, o) => {
            await s.all(o.hill.draw(), o.q.draw(), o.vBr.fadeIn());
            await o.q.moveTo(600, 450, { duration: 1500 });
            await o.perQ.fadeIn();
          },
        },
        { say: 'So the power is I times V.', do: (s, o) => o.law.write() },
      ],
    },
    {
      id: 'power-forms',
      title: 'Three ways to write power',
      scene(s) {
        const law = s.tex('P = IV = I^2R = \\dfrac{V^2}{R}', { x: 480, y: 100, size: 52, visible: false });
        const sameI = s.tex('\\text{same } I:\\ \\text{bigger } R \\text{ gets more } (I^2R)', { x: 480, y: 220, size: 34, visible: false });
        const sameV = s.tex('\\text{same } V:\\ \\text{smaller } R \\text{ gets more } (V^2/R)', { x: 480, y: 290, size: 34, visible: false });
        const b100 = bulb(s, [180, 420], [340, 420], { glow: 1, visible: false });
        const b60 = bulb(s, [560, 420], [720, 420], { glow: 0.6, visible: false });
        const t100 = s.tex(`100\\ \\text{W}:\\ R = ${fx(R100, 0)}\\ \\Omega`, { x: 260, y: 520, size: 30, visible: false });
        const t60 = s.tex(`60\\ \\text{W}:\\ R = ${fx(R60, 0)}\\ \\Omega`, { x: 640, y: 520, size: 30, visible: false });
        return { law, sameI, sameV, b100, b60, t100, t60 };
      },
      steps: [
        { say: 'Using Ohm\'s law, you can write that three ways: I V, I squared R, or V squared over R. Use the version whose inputs you know.', do: (s, o) => o.law.write() },
        { say: 'At the same current, a bigger resistor gets more power.', do: (s, o) => o.sameI.fadeIn() },
        { say: 'At the same voltage, a smaller resistor gets more power.', do: (s, o) => o.sameV.fadeIn() },
        {
          say: 'That\'s why a hundred watt bulb has less resistance than a sixty watt one.',
          do: async (s, o) => {
            await s.all(o.b100.fadeIn(), o.b60.fadeIn());
            await s.all(o.t100.fadeIn(), o.t60.fadeIn());
          },
        },
      ],
    },
    {
      id: 'bulb-r',
      kind: 'try',
      title: 'A bulb\u2019s resistance',
      say: 'Use the right power formula here.',
      prompt: 'A bulb is rated **60 W at 120 V**. What is its resistance when lit, in ohms?',
      answer: { type: 'number', value: BULB_R, tol: BULB_R * 0.01 },
      hint: 'You know $P$ and $V$ and want $R$: which form of the power law has exactly those?',
      solution: [
        'The rating means: at 120 V across it, the lit bulb dissipates 60 W. We want its resistance in that state.',
        'Know $P$ and $V$, want $R$: use $P = V^2/R$, which is $P = IV$ with $I = V/R$.',
        `So $R = V^2/P = (120\\ \\text{V})^2/(60\\ \\text{W}) = 14400/60 = ${BULB_R}\\ \\Omega$.`,
        `The current is $I = P/V = 60/120 = ${fx(60 / 120, 2)}\\ \\text{A}$, and indeed $V/I = 120/0.5 = ${BULB_R}\\ \\Omega$.`,
      ],
    },
    {
      id: 'series-bulbs',
      kind: 'try',
      title: 'Two bulbs in series',
      say: 'Now a ranking question that surprises most people.',
      prompt: 'A 60 W bulb and a 100 W bulb (both rated at 120 V) are connected **in series** across 120 V. Which glows brighter?',
      answer: { type: 'choice', value: 'sixty' },
      choices: [
        { id: 'hundred', label: 'The 100 W bulb', why: 'Its rating is for the full 120 V across it alone. In series both carry the same current, and with the same $I$ the bigger resistance gets more power.' },
        { id: 'sixty', label: 'The 60 W bulb', why: `Right: same current, and $P = I^2R$ favours the larger $R = ${fx(R60, 0)}\\ \\Omega$: about ${fx(P60S, 1)} W against ${fx(P100S, 1)} W.` },
        { id: 'equal', label: 'Equally bright: they share the same current', why: 'Same current, yes, but different resistances, so different $I^2R$.' },
        { id: 'neither', label: 'Neither lights: series bulbs cancel', why: 'The current is smaller than when each runs alone, but far from zero.' },
      ],
      hint: 'Find each resistance from $R = V^2/P$ at the rating; then in series the current is common, so compare $I^2R$.',
      solution: [
        `Resistances: $R_{60} = 120^2/60 = ${fx(R60, 0)}\\ \\Omega$, $R_{100} = 120^2/100 = ${fx(R100, 0)}\\ \\Omega$.`,
        `In series: $I = 120/(${fx(R60, 0)} + ${fx(R100, 0)}) = ${fx(I_SER, 3)}\\ \\text{A}$ through both.`,
        `$P_{60} = I^2R_{60} = ${fx(P60S, 1)}\\ \\text{W}$, $P_{100} = I^2R_{100} = ${fx(P100S, 1)}\\ \\text{W}$: the 60 W bulb is brighter. Ratings assume full voltage; in series, same current favours the bigger resistance.`,
      ],
    },
    {
      id: 'power-blanks',
      kind: 'blanks',
      title: 'Power three ways',
      say: 'Fill in the power three ways, and check they agree.',
      prompt: `A $${BAT.R}\\ \\Omega$ resistor carries $${fx(RB.I, 2)}\\ \\text{A}$ with $${fx(RB.Vterm, 2)}\\ \\text{V}$ across it. Fill in each product, in watts.`,
      lines: [
        [{ tex: `P = IV = ${fx(RB.I, 2)} \\times ${fx(RB.Vterm, 2)} = \\blank{a}\\ \\text{W}`, blanks: { a: { answer: { type: 'number', value: P_IV }, hint: 'Amps times volts is joules per second: watts.' } } }],
        [{ tex: `P = I^2R = ${fx(RB.I, 2)}^2 \\times ${BAT.R} = \\blank{b}\\ \\text{W}`, blanks: { b: { answer: { type: 'number', value: P_I2R }, hint: 'Square the current first, then multiply by the resistance.' } } }],
        [{ tex: `P = V^2/R = ${fx(RB.Vterm, 2)}^2 / ${BAT.R} = \\blank{c}\\ \\text{W}`, blanks: { c: { answer: { type: 'number', value: P_V2R }, hint: 'Square the voltage, then divide by the resistance.' } } }],
      ],
      solution: [
        'Each coulomb falling through $V$ gives up $V$ joules, and $I$ coulombs pass each second, so $P = IV$; the other two forms substitute $V = IR$ or $I = V/R$.',
        `$IV = ${fx(P_IV, 2)}$, $I^2R = ${fx(RB.I ** 2, 2)}\\times ${BAT.R} = ${fx(P_I2R, 2)}$, $V^2/R = ${fx(RB.Vterm ** 2, 2)}/${BAT.R} = ${fx(P_V2R, 2)}$ W.`,
        'All three agree because $V = IR$ links them: they are one law written three ways.',
      ],
    },
    // ------------------------------------------------ batteries
    {
      id: 'emf',
      title: 'The battery is a pump',
      scene(s) {
        const bat = battery(s, [200, 470], [200, 170], { visible: false });
        const lift = s.arrow(270, 440, 270, 200, { color: C.green, width: 5, visible: false });
        const emf = s.tex('\\mathcal{E}', { x: 300, y: 320, size: 48, anchor: [0, 0.5], visible: false });
        const def = s.tex('\\mathcal{E} = \\text{energy per coulomb, } - \\to +', { x: 620, y: 100, size: 34, visible: false });
        const slope = s.path('M420 450 L420 200 L600 200 L800 450', { color: C.muted, width: 4, visible: false });
        const wheel = s.circle(700, 325, 32, { color: C.ink, width: 3, visible: false });
        const wl = s.tex('R', { x: 760, y: 300, size: 34, anchor: [0, 0.5], visible: false });
        const intR = s.tex('V_{\\text{terminal}} = \\mathcal{E} - Ir', { x: 480, y: 545, size: 40, color: C.green, visible: false });
        return { bat, lift, emf, def, slope, wheel, wl, intR };
      },
      steps: [
        {
          say: 'A battery\'s job is the opposite of a resistor\'s. Its emf, short for the old name "electromotive force", is really a voltage, not a force.',
          do: async (s, o) => {
            await o.bat.draw();
            await o.emf.write();
          },
        },
        {
          say: 'It\'s the energy per coulomb the battery gives to charge pushed from its minus terminal to its plus terminal.',
          do: async (s, o) => {
            await o.lift.draw();
            await o.def.fadeIn();
          },
        },
        {
          say: 'Think of it as a pump lifting water up a hill, with resistors as the paddle wheels the water turns on the way back down.',
          do: async (s, o) => {
            await o.slope.draw();
            await s.all(o.wheel.draw(), o.wl.fadeIn());
          },
        },
        {
          say: 'Real batteries also have a small internal resistance, so under load, the voltage at their terminals is a bit less than the emf.',
          do: (s, o) => o.intR.write(),
        },
      ],
    },
    {
      id: 'internal-r',
      title: 'Internal resistance, worked',
      scene(s) {
        const c = circuit(s, {
          xs: [130, 400], top: 140, bottom: 460,
          cols: [[{ id: 'bat', kind: 'bat', label: `${BAT.emf}\\,\\text{V}`, side: 'left' }, { id: 'r', kind: 'R', label: `${BAT.r}\\,\\Omega`, side: 'left' }], [{ id: 'R', kind: 'R', label: `${BAT.R}\\,\\Omega`, side: 'right' }]],
          nodes: false, visible: false,
        });
        const box = s.rect(90, 165, 80, 270, { color: C.muted, width: 2, dash: true, radius: 10, visible: false });
        const boxLab = s.tex('\\text{battery}', { x: 130, y: 480, size: 30, color: C.muted, visible: false });
        const row = (t, y, o = {}) => s.tex(t, { x: 485, y, size: 30, anchor: [0, 0.5], visible: false, ...o });
        const r1 = row(`I = \\dfrac{\\mathcal{E}}{R + r} = \\dfrac{${BAT.emf}}{${BAT.R} + ${BAT.r}} = ${fx(RB.I, 2)}\\ \\text{A}`, 170);
        const r2 = row(`Ir = ${fx(RB.I, 2)}\\times ${BAT.r} = ${fx(RB.I * BAT.r, 2)}\\ \\text{V lost}`, 260);
        const r3 = row(`V_{\\text{terminal}} = ${BAT.emf} - ${fx(RB.I * BAT.r, 2)} = ${fx(RB.Vterm, 2)}\\ \\text{V}`, 340, { color: C.green });
        const r4 = row(`P_R = ${fx(RB.Pload, 1)}\\ \\text{W},\\quad P_r = ${fx(RB.Pinternal, 1)}\\ \\text{W}`, 420);
        const iA = currentArrow(s, [265, 110], 'right', { label: `I`, visible: false });
        return { c, box, boxLab, r1, r2, r3, r4, iA };
      },
      steps: [
        {
          say: 'Model a real battery as an ideal emf in series with a small resistor $r${r}, hidden inside the case: here nine volts and half an ohm, driving four ohms.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.box.draw(), o.boxLab.fadeIn());
          },
        },
        { say: 'Both resistances carry the same current: nine volts over four and a half ohms, two amps.', do: async (s, o) => { await o.iA.draw(); await o.r1.write(); } },
        {
          say: 'Two amps through half an ohm loses one volt inside the battery, so the terminals show eight volts, not nine.',
          do: async (s, o) => {
            await o.r2.write();
            await o.r3.write();
          },
        },
        { say: 'The load gets sixteen watts, and two more warm the battery itself.', do: (s, o) => o.r4.fadeIn() },
      ],
    },
    {
      id: 'battery-workout',
      kind: 'workout',
      title: 'Terminal voltage under load',
      say: 'Your turn: a battery under load, every line.',
      ...batteryItem({ emf: 12, r: 0.4, R: 5.6 }),
      rubric: [
        'Put $r$ in series with the load: $I = \\mathcal{E}/(R + r)$.',
        'Subtracted the internal drop $Ir$ from the emf (or computed $IR$).',
        'Gave the terminal voltage in volts, less than the emf.',
      ],
      generate(rand) {
        return batteryItem({ emf: rand.pick([1.5, 6, 9, 12]), r: rand.pick([0.1, 0.2, 0.5, 1]), R: rand.int(2, 12) });
      },
    },
    // ------------------------------------------------ the loop
    {
      id: 'loop',
      title: 'Potential around a loop',
      scene(s) {
        const { c, names } = loopCircuit(s);
        const iA = currentArrow(s, [(LP.l + LP.r) / 2, LP.t + 40], 'right', { label: `I = ${fx(LOOP_I, 2)}\\ \\text{A}`, side: 'below', visible: false });
        const q = s.dot(CORN.a[0], CORN.a[1], { r: 11, color: C.red, visible: false });
        const ax = s.axes({ x: 700, y: 275, width: 360, height: 300, range: [0, 1, 0, 13], labels: false, visible: false });
        const [ox, oy] = ax.toStage([0, 0]);
        const t = (tex, x, y, anchor) => s.tex(tex, { x, y, size: 30, color: C.muted, anchor, visible: false });
        const frame = s.group(
          t('V\\ (\\text{V})', ox, oy - 320, [0, 1]),
          ...[0, 4, 8, 12].map((v) => t(String(v), ox - 12, ax.toStage([0, v])[1], [1, 0.5])),
          ...['a', 'b', 'c', 'd', 'a'].map((k, i) => t(k, ax.toStage([i / 4, 0])[0], oy + 26, [0.5, 0.5])),
        );
        const segs = [0, 1, 2, 3].map((k) => ax.graph(loopV, { domain: [k / 4, (k + 1) / 4], color: C.red, visible: false }));
        const sum = s.tex(`+${LOOP.emf} - ${fx(LOOP_I * LOOP.R1, 0)} - ${fx(LOOP_I * LOOP.R2, 0)} = 0`, { x: 255, y: 530, size: 36, visible: false });
        const iLaw = s.tex(`I = \\dfrac{\\mathcal{E}}{R_1 + R_2} = \\dfrac{${LOOP.emf}}{${seriesR([LOOP.R1, LOOP.R2])}} = ${fx(LOOP_I, 2)}\\ \\text{A}`, { x: 700, y: 532, size: 32, color: C.green, visible: false });
        return { c, names, iA, q, ax, frame, segs, sum, iLaw };
      },
      steps: [
        {
          say: 'Let\'s walk a test charge once around a loop: a twelve volt battery, with a four ohm and a two ohm resistor. Start at point a, the battery\'s minus terminal, and call its potential zero volts.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.names.fadeIn(), o.iA.draw());
            await s.all(o.ax.draw(), o.frame.fadeIn(), o.q.draw());
          },
        },
        {
          say: 'Through the battery, from minus to plus, the potential rises by the emf: twelve volts. The battery is the pump. It uses chemical energy to lift charge to a higher potential.',
          do: (s, o) => s.all(o.q.moveTo(...CORN.b, { duration: 1500 }), o.segs[0].draw({ duration: 1500 })),
        },
        {
          say: 'The wire is flat, because ideal wires have no resistance. Then, across the first resistor, the potential drops by I times R one: two amps times four ohms, eight volts. The charge gives up that energy as heat.',
          do: (s, o) => s.all(o.q.moveTo(...CORN.c, { duration: 2500 }), o.segs[1].draw({ duration: 2500 })),
        },
        {
          say: 'Across the second resistor, it drops another four volts, all the way down to zero.',
          do: (s, o) => s.all(o.q.moveTo(...CORN.d, { duration: 1500 }), o.segs[2].draw({ duration: 1500 })),
        },
        {
          say: 'Back at a: plus twelve, minus eight, minus four, equals zero. Every rise is paid back by drops.',
          do: async (s, o) => {
            await s.all(o.q.moveTo(...CORN.a, { duration: 1200 }), o.segs[3].draw({ duration: 1200 }));
            await o.sum.write();
          },
        },
        { say: 'And that\'s what fixes the current: the emf divided by the total resistance, twelve over six, two amps.', do: (s, o) => o.iLaw.write() },
      ],
    },
    {
      id: 'highest-v',
      kind: 'try',
      title: 'Highest potential',
      say: 'Find the highest point on the potential hill.',
      prompt: `Current flows clockwise around this loop ($${LOOP.emf}\\ \\text{V}$ battery, $${LOOP.R1}\\ \\Omega$ on top, $${LOOP.R2}\\ \\Omega$ on the right). Which labelled point is at the **highest potential**?`,
      figure(s) {
        loopFigure(s);
      },
      answer: { type: 'choice', value: HIGHEST },
      choices: [
        { id: 'a', label: 'a (bottom left)', why: 'Point a is the battery\'s minus terminal: the bottom of the hill, 0 V.' },
        { id: 'b', label: 'b (top left)', why: `Right: b is the battery's plus terminal, just after the pump, at ${LOOP_V.b} V.` },
        { id: 'c', label: 'c (top right)', why: `Current has already fallen through the ${LOOP.R1} Ω resistor, losing ${fx(LOOP_I * LOOP.R1, 0)} V: c is at ${fx(LOOP_V.c, 0)} V.` },
        { id: 'd', label: 'd (bottom right)', why: 'After both resistors the charge is back at the bottom: d is joined to a by a plain wire, so it is at 0 V.' },
      ],
      hint: 'Where does the charge get lifted? Every resistor after that point is a drop.',
      solution: [
        `Potential is highest right after the pump: at b, the battery's + terminal, ${LOOP_V.b} V.`,
        `Current flows from high to low potential through each resistor, so c (after $R_1$) is lower, at ${fx(LOOP_V.c, 0)} V.`,
        'd is back down to 0, the same as a, since only wire joins them.',
      ],
    },
    {
      id: 'water',
      title: 'The water picture',
      scene(s) {
        const row = (t, y, color = C.ink) => s.tex(t, { x: 120, y, size: 38, anchor: [0, 0.5], color, visible: false });
        const r1 = row('V \\leftrightarrow \\text{height}', 110);
        const r2 = row('I \\leftrightarrow \\text{flow rate}', 180, C.teal);
        const r3 = row('R \\leftrightarrow \\text{narrow pipe}', 250);
        const lift = row('\\mathcal{E}\\ \\text{lifts},\\ \\ \\textstyle\\sum IR\\ \\text{falls}:\\ \\ \\text{lift} = \\text{fall}', 350, C.green);
        const res = resistor(s, [560, 495], [760, 495], { visible: false });
        const iIn = currentArrow(s, [500, 470], 'right', { label: 'I', visible: false });
        const iOut = currentArrow(s, [820, 470], 'right', { label: 'I', visible: false });
        const note = s.tex('\\text{same } I \\text{ out; potential energy used}', { x: 660, y: 552, size: 30, color: C.muted, visible: false });
        return { r1, r2, r3, lift, res, iIn, iOut, note };
      },
      steps: [
        {
          say: 'So here\'s the water picture. Voltage is height, current is flow rate, and resistance is how narrow the pipe is.',
          do: (s, o) => s.stagger([() => o.r1.fadeIn(), () => o.r2.fadeIn(), () => o.r3.fadeIn()], 400),
        },
        { say: 'The battery lifts charge up by the emf, every resistor lets it fall, and the total fall around any loop equals the lift.', do: (s, o) => o.lift.write() },
        {
          say: 'And current isn\'t "used up" in a resistor: the same current comes out as went in. What gets used up is potential energy.',
          do: async (s, o) => {
            await o.res.draw();
            await s.all(o.iIn.draw(), o.iOut.draw());
            await o.note.fadeIn();
          },
        },
      ],
    },
    {
      id: 'mistake',
      title: 'A battery fixes voltage, not current',
      scene(s) {
        const mk = (x, R, I, tex) => {
          const g = s.group(
            battery(s, [x, 400], [x, 200], { visible: false }),
            wire(s, [[x, 200], [x, 140], [x + 200, 140], [x + 200, 200]], { visible: false }),
            R ? resistor(s, [x + 200, 200], [x + 200, 400], { visible: false }) : wire(s, [[x + 200, 200], [x + 200, 400]], { visible: false }),
            wire(s, [[x + 200, 400], [x + 200, 460], [x, 460], [x, 400]], { visible: false }),
          );
          const lab = clabel(s, tex, [x + 100, 520], { visible: false });
          const i = clabel(s, I, [x + 100, 90], { color: C.teal, visible: false });
          return { g, lab, i };
        };
        const big = realBattery(BAT.emf, BAT.r, 1000);
        const a = mk(150, false, `I = ${fx(SHORT.I, 0)}\\ \\text{A}`, '\\text{wire}');
        const b = mk(560, true, `I = ${fx(big.I * 1000, 1)}\\ \\text{mA}`, '1000\\,\\Omega');
        return { a, b };
      },
      steps: [
        { say: 'A classic mistake: thinking a battery supplies a fixed current. A battery supplies a nearly fixed voltage, and the current depends on what you connect.', do: async (s, o) => { await s.all(o.a.g.fadeIn(), o.b.g.fadeIn()); } },
        { say: 'Short it with a wire, and the current is huge.', do: async (s, o) => { await o.a.lab.fadeIn(); await o.a.i.write(); } },
        { say: 'Connect a big resistor, and it\'s tiny.', do: async (s, o) => { await o.b.lab.fadeIn(); await o.b.i.write(); } },
      ],
    },
    {
      id: 'short-circuit',
      kind: 'try',
      title: 'Short circuit',
      say: 'One more trap about real batteries.',
      prompt: `A battery with $\\mathcal{E} = ${BAT.emf}\\ \\text{V}$ and internal resistance $r = ${BAT.r}\\ \\Omega$ is shorted by a thick wire (resistance about zero). What current flows?`,
      answer: { type: 'choice', value: 'emf-r' },
      choices: [
        { id: 'zero', label: '$0\\ \\text{A}$: with no resistor there is no voltage drop to drive it', why: 'The drop happens inside the battery: all of the emf is spent across $r$.' },
        { id: 'emf-r', label: `$${fx(SHORT.I, 0)}\\ \\text{A}$`, why: `Right: $I = \\mathcal{E}/(R + r) = ${BAT.emf}/(0 + ${BAT.r}) = ${fx(SHORT.I, 0)}\\ \\text{A}$, and the terminal voltage falls to zero.` },
        { id: 'infinite', label: 'Infinite current', why: 'That would be an ideal battery. The internal resistance limits it, though the current is still large and dangerous.' },
        { id: 'normal', label: `$${fx(RB.I, 0)}\\ \\text{A}$, the same as with a ${BAT.R} Ω load: a battery delivers a fixed current`, why: 'The classic mistake: a battery fixes (nearly) the emf, and the current depends on the total resistance.' },
      ],
      hint: 'Use $I = \\mathcal{E}/(R + r)$ with $R = 0$.',
      solution: [
        'Model: an ideal emf in series with $r$, and now an external resistance $R \\approx 0$. One loop, so $I = \\mathcal{E}/(R + r)$ still holds; only $r$ limits the current.',
        `With $R = 0$: $I = \\mathcal{E}/r = ${BAT.emf}\\ \\text{V}/${BAT.r}\\ \\Omega = ${fx(SHORT.I, 0)}\\ \\text{A}$, ${fx(SHORT.I / RB.I, 0)} times the $${fx(RB.I, 0)}\\ \\text{A}$ it gave the ${BAT.R} Ω load.`,
        `Terminal voltage: $\\mathcal{E} - Ir = ${BAT.emf} - ${fx(SHORT.I, 0)}\\times ${BAT.r} = ${fx(SHORT.Vterm, 0)}\\ \\text{V}$; all the power, $I^2 r = ${fx(SHORT.Pinternal, 0)}\\ \\text{W}$, heats the battery.`,
      ],
    },
    {
      id: 'derive-drift',
      kind: 'workout',
      title: 'Derive the drift relation',
      say: 'Derive the link between current and drift speed.',
      prompt: 'A wire of cross-sectional area $A$ has $n$ free carriers per unit volume, each of charge $e$, drifting at speed $v_d$. Derive $I = neAv_d$ by counting the charge that crosses one cross-section in a time $\\Delta t$. Then explain why the drift speed is tiny even for several amps.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Count carriers: in $\\Delta t$, how far does each carrier move? Which carriers make it through the face?',
        'Those within $v_d\\,\\Delta t$ behind the face get through: a slab of volume $A\\,v_d\\,\\Delta t$. How many carriers, and how much charge, does it hold?',
        'Charge through $= n \\times$ volume $\\times e$. Divide by $\\Delta t$. For the second part, look at the size of $n$ for a metal.',
      ],
      solution: [
        'In a time $\\Delta t$ every carrier moves $v_d\\,\\Delta t$. Those within that distance behind the face cross it: they fill a slab of volume $A\\,v_d\\,\\Delta t$.',
        'The slab holds $nAv_d\\,\\Delta t$ carriers, so the charge through is $\\Delta Q = neAv_d\\,\\Delta t$.',
        '$I = \\Delta Q/\\Delta t = neAv_d$, so $v_d = I/(neA)$.',
        `For copper $n = 8.5\\times 10^{28}\\ \\text{m}^{-3}$ is enormous: $neA$ for $1.5\\ \\text{mm}^2$ is about $${sci(NEA)}\\ \\text{C/m}$ (the mobile charge in each meter of wire), so even ${fx(W1.I, 1)} A needs only $v_d = I/(neA) = ${fx(W1.vd * 1000, 2)}\\ \\text{mm/s}$.`,
      ],
      rubric: [
        'Identified the slab of length $v_d\\,\\Delta t$ behind the cross-section.',
        'Multiplied volume by $n$ and by $e$ to get $\\Delta Q$.',
        'Divided by $\\Delta t$ to get $I = neAv_d$.',
        'Explained the tiny $v_d$ by the huge carrier density $n$.',
      ],
    },
    {
      id: 'explain-circuit',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the big picture in your own words.',
      prompt: 'A flashlight bulb lights the instant you flip the switch, yet the electrons in its wires drift at well under a millimeter per second. Explain why, what the battery actually supplies, where the energy goes, and why the current coming out of the bulb equals the current going in.',
      points: [
        'The battery sets up a field in the whole circuit almost at once (near light speed); every free electron starts drifting together.',
        'Drift is slow because $v_d = I/(neA)$ and metals have an enormous carrier density $n$.',
        'The battery supplies a (nearly) fixed emf, energy per coulomb, not a fixed current; the current is $\\mathcal{E}$ over the total resistance including $r$.',
        'In the bulb the charge falls through $V$ and gives up energy at the rate $P = IV$ as heat and light; current is conserved, potential energy is used.',
      ],
    },
  ],
};
