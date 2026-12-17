import { C } from '../../lectern/src/core/stage.js';
import { soft } from '../../lectern/src/viz/shapes.js';
import { plateC, capEnergy, plateState, pullApart, insertDielectric, capPair, capSeriesParallel, seriesC, parallelC } from '../model/circuits.js';
import { num, battery, wire, currentArrow, parallelCircuit, seriesCircuit, circuit } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

const pF = (F) => num(F * 1e12);
const nC = (Q) => num(Q * 1e9);
const nJ = (U) => num(U * 1e9);
const uF = (F) => num(F * 1e6);
const uC = (Q) => num(Q * 1e6);
const eps = '8.85\\times10^{-12}';

// worked example and the pull-apart rig: A = 0.02 m², d0 = 1 mm, 10 V
const PULL = { A: 0.02, d0: 1e-3, V0: 10 };
const EX = plateState({ A: PULL.A, d: PULL.d0, V: PULL.V0 });
const PULLS = {
  battery: [1, 2, 3].map((f) => pullApart({ ...PULL, factor: f, mode: 'battery' })),
  isolated: [1, 2, 3].map((f) => pullApart({ ...PULL, factor: f, mode: 'isolated' })),
};
const N_LINES = 12;

// area vs gap demo: 200 cm², 2 mm, 9 V; then double the area; then halve the gap
const SAND = [
  plateState({ A: 0.02, d: 2e-3, V: 9 }),
  plateState({ A: 0.04, d: 2e-3, V: 9 }),
  plateState({ A: 0.02, d: 1e-3, V: 9 }),
];

const KAPPA = 3;
const DIEL = insertDielectric(KAPPA);
const N_PASS = Math.round(N_LINES * DIEL.E);

// two capacitors on 12 V
const PAIR = { C1: 2e-6, C2: 6e-6, emf: 12 };
const PAR = capPair(PAIR.C1, PAIR.C2, PAIR.emf, 'parallel');
const SER = capPair(PAIR.C1, PAIR.C2, PAIR.emf, 'series');

// carried quizzes
const DOUBLE_V = capEnergy(1, 2) / capEnergy(1, 1);
const ISO2 = pullApart({ factor: 2, mode: 'isolated' }).ratio;
const C_TEST = plateC(0.01, 1e-3);
const SP = { C1: 2e-6, C2: 4e-6, C3: 2e-6, emf: 12 };
const SPR = capSeriesParallel(SP.C1, SP.C2, SP.C3, SP.emf);
const MOST = `c${SPR.Q.indexOf(Math.max(...SPR.Q)) + 1}`;

// new checks
const BATT2 = pullApart({ factor: 2, mode: 'battery' }).ratio;
const CONN0 = plateState({ A: PULL.A, d: PULL.d0, V: PULL.V0 });
const CONN3 = plateState({ A: PULL.A, d: PULL.d0, kappa: KAPPA, V: PULL.V0 });
const CONN_Q = CONN3.Q / CONN0.Q;
const CONN_U = CONN3.U / CONN0.U;
const SER412 = seriesC([4e-6, 12e-6]);
const PAR412 = parallelC([4e-6, 12e-6]);
const B = { C1: 3e-6, C2: 6e-6, emf: 12 };
const BS = capPair(B.C1, B.C2, B.emf, 'series');
const BP = capPair(B.C1, B.C2, B.emf, 'parallel');

const ratioTex = (r) => {
  if (Math.abs(r - Math.round(r)) < 1e-9) return `\\times ${Math.round(r)}`;
  return `\\times 1/${Math.round(1 / r)}`;
};

// ---------------------------------------------------------------- figure helpers (stage coordinates)

/**
 * Side view of a parallel-plate capacitor: + plate (red) above, − plate (blue) below, the gap from y to y + gap,
 * n field lines (orange arrows, + to −) and n signs on each plate. Everything starts hidden unless visible.
 */
function sidePlates(s, { x0, x1, y, gap, n, thick = 26, signs = true, visible = false, lineW = 3 }) {
  const w = x1 - x0;
  const top = s.rect(x0, y - thick, w, thick, { color: C.red, fill: soft(C.red, 22), width: 3, visible });
  const bot = s.rect(x0, y + gap, w, thick, { color: C.blue, fill: soft(C.blue, 22), width: 3, visible });
  const xs = Array.from({ length: n }, (_, i) => x0 + ((i + 0.5) * w) / n);
  const plus = signs ? xs.map((x) => s.tex('+', { x, y: y - thick / 2, size: 30, color: C.red, visible })) : [];
  const minus = signs ? xs.map((x) => s.tex('-', { x, y: y + gap + thick / 2, size: 30, color: C.blue, visible })) : [];
  const lines = xs.map((x) => s.arrow(x, y + 4, x, y + gap - 4, { color: C.orange, width: lineW, visible }));
  return { top, bot, plus, minus, lines, xs, plates: s.group(top, bot), signs: s.group(...plus, ...minus), field: s.group(...lines) };
}
/** Plates, then signs, then field lines drawn. */
async function showPlates(s, p, { lines = true } = {}) {
  await p.plates.fadeIn({ shift: [0, 0] });
  await p.signs.fadeIn({ shift: [0, 0] });
  if (lines) await s.all(...p.lines.map((l) => l.draw({ duration: 600 })));
}

/** Pull-apart rig: one capacitor drawn at gaps 1, 2, 3 mm, with bars for C, Q, V, E, U against their start values. */
const RIG = { x0: 130, x1: 470, yb: 470, px: 60, thick: 26, cx: 290 };
const QTY = ['C', 'Q', 'V', 'E', 'U'];
function pullRig(s, mode) {
  const runs = PULLS[mode];
  const topY = (k) => RIG.yb - RIG.px * (k + 1);
  const bot = s.rect(RIG.x0, RIG.yb, RIG.x1 - RIG.x0, RIG.thick, { color: C.blue, fill: soft(C.blue, 22), width: 3, visible: false });
  const top = s.rect(RIG.x0, topY(0) - RIG.thick, RIG.x1 - RIG.x0, RIG.thick, { color: C.red, fill: soft(C.red, 22), width: 3, visible: false });
  const w = RIG.x1 - RIG.x0;
  // one set of signs and field lines per gap; the count follows Q (one line per twelfth of the starting charge)
  const sets = runs.map((r, k) => {
    const n = Math.round(N_LINES * r.ratio.Q);
    const xs = Array.from({ length: n }, (_, i) => RIG.x0 + ((i + 0.5) * w) / n);
    const y = topY(k);
    return s.group(
      ...xs.map((x) => s.tex('+', { x, y: y - RIG.thick / 2, size: 30, color: C.red, visible: false })),
      ...xs.map((x) => s.tex('-', { x, y: RIG.yb + RIG.thick / 2, size: 30, color: C.blue, visible: false })),
      ...xs.map((x) => s.arrow(x, y + 4, x, RIG.yb - 4, { color: C.orange, width: 3, visible: false })),
    );
  });
  const gapBrace = runs.map((r, k) => s.tex(`d = ${k + 1}\\,\\text{mm}`, { x: RIG.x1 + 8, y: (topY(k) + RIG.yb) / 2, size: 30, color: C.muted, anchor: [0, 0.5], visible: false }));
  const parts = [bot, top];
  let wireTop = null;
  let circ = null;
  let tag = null;
  if (mode === 'battery') {
    wireTop = s.line(RIG.cx, topY(0) - RIG.thick, RIG.cx, 180, { width: 4, visible: false });
    circ = s.group(
      wire(s, [[RIG.cx, 180], [95, 180], [95, 290]], { visible: false }),
      battery(s, [95, 390], [95, 290], { visible: false }),
      wire(s, [[95, 390], [95, 540], [RIG.cx, 540], [RIG.cx, RIG.yb + RIG.thick]], { visible: false }),
      s.tex('10\\,\\text{V}', { x: 170, y: 150, size: 32, visible: false }),
    );
  } else {
    tag = s.text('isolated: Q is trapped', { x: RIG.cx, y: 160, size: 30, color: C.muted, visible: false });
  }
  const read = (k) => `C = ${pF(runs[k].now.C)}\\,\\text{pF}\\quad Q = ${nC(runs[k].now.Q)}\\,\\text{nC}\\quad U = ${nJ(runs[k].now.U)}\\,\\text{nJ}`;
  const readout = s.tex(read(0), { x: 480, y: 60, size: 32, visible: false });
  // bars
  const bx = 692;
  const unit = 56;
  const rows = QTY.map((q, i) => {
    const y = 150 + i * 72;
    const col = q === 'E' ? C.orange : C.teal;
    return {
      lab: s.tex(q, { x: bx - 26, y, size: 34, color: q === 'E' ? C.orange : C.ink, visible: false }),
      bar: s.rect(bx, y - 14, unit, 28, { color: col, fill: soft(col, 45), width: 2, radius: 4, visible: false }),
      val: s.tex(ratioTex(1), { x: bx + unit + 12, y, size: 30, anchor: [0, 0.5], visible: false }),
      y,
      w: unit,
    };
  });
  const startLine = s.line(bx + unit, 126, bx + unit, 470, { color: C.muted, width: 2, dash: true, visible: false });
  const startLab = s.text('start', { x: bx + unit, y: 106, size: 30, color: C.muted, visible: false });
  const bars = s.group(startLine, startLab, ...rows.flatMap((r) => [r.lab, r.bar, r.val]));
  return { runs, top, bot, sets, gapBrace, wireTop, circ, tag, readout, read, rows, bars, bx, unit, topY, parts };
}
/** Rig at state 0 on stage. */
async function rigIn(s, o) {
  await s.all(o.bot.fadeIn({ shift: [0, 0] }), o.top.fadeIn({ shift: [0, 0] }), o.circ?.fadeIn({ shift: [0, 0] }), o.wireTop?.fadeIn({ shift: [0, 0] }), o.tag?.fadeIn());
  await o.sets[0].fadeIn({ shift: [0, 0] });
  await s.all(o.gapBrace[0].fadeIn(), o.readout.fadeIn(), o.bars.fadeIn({ shift: [0, 0] }));
}
/** Move the rig from state k - 1 to state k. */
async function rigTo(s, o, k) {
  const dy = o.topY(k) - o.topY(k - 1);
  await s.all(o.sets[k - 1].fadeOut(), o.gapBrace[k - 1].fadeOut());
  const anims = [o.top.shift(0, dy, { duration: 900 })];
  if (o.wireTop) anims.push(o.wireTop.setEnds(RIG.cx, o.topY(k) - RIG.thick, RIG.cx, 180, { duration: 900 }));
  await s.all(...anims);
  await s.all(o.sets[k].fadeIn({ shift: [0, 0] }), o.gapBrace[k].fadeIn());
  const r = o.runs[k].ratio;
  await s.all(
    o.readout.swap(o.read(k)),
    ...o.rows.map((row, i) => {
      const w = o.unit * r[QTY[i]];
      const dx = w - row.w;
      row.w = w;
      return s.all(row.bar.resize(o.bx, row.y - 14, w, 28, { duration: 800 }), row.val.swap(ratioTex(r[QTY[i]])), row.val.shift(dx, 0, { duration: 800 }));
    }),
  );
}

/** Dielectric figure: plates x 120–420, gap 150–330 inside the plates at 120 / 360; slab parked at the right. */
const DL = { x0: 120, x1: 420, yt: 120, yb: 360, sy0: 150, sy1: 330, park: 440 };
const MOL = Array.from({ length: 18 }, (_, k) => ({ u: (2 * (k % 6) + 1) / 12, w: (Math.floor(k / 6) + 0.5) / 3, a: (k * 2.39996 * 1.7) % (Math.PI * 2) }));
const passes = (i) => i % KAPPA === 1;
function dipole(s, cx, cy, a, visible) {
  const dx = Math.cos(a) * 10;
  const dy = Math.sin(a) * 10;
  return {
    cx,
    cy,
    bar: s.line(cx - dx, cy - dy, cx + dx, cy + dy, { color: C.muted, width: 2, visible }),
    neg: s.dot(cx - dx, cy - dy, { r: 6, color: C.blue, visible }),
    pos: s.dot(cx + dx, cy + dy, { r: 6, color: C.red, visible }),
  };
}
function dielRig(s, { inside = false, aligned = false, bound = false } = {}) {
  const W = DL.x1 - DL.x0;
  const xs = Array.from({ length: N_LINES }, (_, i) => DL.x0 + ((i + 0.5) * W) / N_LINES);
  const top = s.rect(DL.x0, DL.yt - 26, W, 26, { color: C.red, fill: soft(C.red, 22), width: 3, visible: false });
  const bot = s.rect(DL.x0, DL.yb, W, 26, { color: C.blue, fill: soft(C.blue, 22), width: 3, visible: false });
  const signs = s.group(
    ...xs.map((x) => s.tex('+', { x, y: DL.yt - 13, size: 30, color: C.red, visible: false })),
    ...xs.map((x) => s.tex('-', { x, y: DL.yb + 13, size: 30, color: C.blue, visible: false })),
  );
  const outer = s.group(...xs.flatMap((x) => [s.line(x, DL.yt, x, DL.sy0, { color: C.orange, width: 3, visible: false }), s.line(x, DL.sy1, x, DL.yb, { color: C.orange, width: 3, visible: false })]));
  const mids = xs.map((x, i) => s.arrow(x, DL.sy0, x, DL.sy1, { color: C.orange, width: 3, visible: false, opacity: bound && !passes(i) ? 0.12 : 1 }));
  const off = inside ? 0 : DL.park;
  const slab = s.rect(DL.x0 + off, DL.sy0, W, DL.sy1 - DL.sy0, { color: C.muted, fill: soft(C.muted, 18), width: 2, radius: 6, visible: false });
  const kap = s.tex(`\\kappa = ${KAPPA}`, { x: DL.x0 + off + W / 2, y: DL.sy1 + 90, size: 32, color: C.muted, visible: false });
  const molAt = (m, o) => [DL.x0 + o + m.u * W, DL.sy0 + 22 + m.w * (DL.sy1 - DL.sy0 - 44)];
  const out = MOL.map((m) => dipole(s, ...molAt(m, DL.park), m.a, false));
  const mols = MOL.map((m) => dipole(s, ...molAt(m, 0), aligned ? Math.PI / 2 : m.a, false));
  const boundSigns = s.group(
    ...xs.flatMap((x, i) => (passes(i) ? [] : [s.tex('-', { x, y: DL.sy0 + 12, size: 30, color: C.blue, visible: false }), s.tex('+', { x, y: DL.sy1 - 12, size: 30, color: C.red, visible: false })])),
  );
  const dip = (d) => [d.bar, d.neg, d.pos];
  return { xs, top, bot, signs, outer, mids, slab, kap, out, mols, boundSigns, dip, base: s.group(top, bot, signs, outer, ...mids) };
}
/** Swing a dipole to point along the field (+ end down). */
function align(d, ms = 900) {
  const { cx, cy } = d;
  return [d.bar.setEnds(cx, cy - 10, cx, cy + 10, { duration: ms }), d.neg.moveTo(cx, cy - 10, { duration: ms }), d.pos.moveTo(cx, cy + 10, { duration: ms })];
}

/** The quiz network: C1 on the top rail, C2 and C3 in parallel columns, a 12 V battery on the left. */
function spNetwork(s, { visible = true, k = 1.2 } = {}) {
  return circuit(s, {
    xs: [140, 520, 780],
    top: 130,
    bottom: 430,
    k,
    labelSize: 34,
    visible,
    cols: [
      [{ id: 'bat', kind: 'bat', label: '12\\,\\text{V}', side: 'left' }],
      [{ id: 'c2', kind: 'C', label: `C_2 = ${uF(SP.C2)}\\,\\mu\\text{F}` }],
      [{ id: 'c3', kind: 'C', label: `C_3 = ${uF(SP.C3)}\\,\\mu\\text{F}` }],
    ],
    rails: [[{ id: 'c1', kind: 'C', label: `C_1 = ${uF(SP.C1)}\\,\\mu\\text{F}` }], []],
  });
}

// ---------------------------------------------------------------- workout items

/** Energy on a parallel-plate capacitor from its geometry and battery. */
function plateItem({ Acm2, dmm, V }) {
  const A = Acm2 * 1e-4;
  const d = dmm * 1e-3;
  const st = plateState({ A, d, V });
  return {
    prompt: `Two parallel plates of area $${Acm2}\\ \\text{cm}^2$ sit $${dmm}\\ \\text{mm}$ apart in air and are connected to a $${V}\\ \\text{V}$ battery. Using $\\varepsilon_0 = ${eps}\\ \\text{F/m}$, find the energy stored, **in nJ**.`,
    answer: { type: 'number', value: st.U * 1e9, tol: st.U * 1e9 * 0.015 },
    hints: [
      'Two steps: the geometry gives $C$, then the battery voltage gives the energy. Convert to SI first: cm² to m² (×10⁻⁴), mm to m (×10⁻³).',
      'Find $C = \\varepsilon_0 A/d$, then use $U = \\tfrac12 CV^2$: the battery fixes $V$, so this is the form with known inputs.',
      `You should get $C \\approx ${pF(st.C)}\\ \\text{pF}$; square the ${V} V and take half of $CV^2$.`,
    ],
    solution: [
      `The picture: an air-filled parallel-plate capacitor held at $V = ${V}\\ \\text{V}$ by a battery. We want the stored energy, so we need $C$ first.`,
      `SI units: $A = ${Acm2}\\times10^{-4}\\ \\text{m}^2 = ${num(A)}\\ \\text{m}^2$, $d = ${num(d)}\\ \\text{m}$.`,
      `$C = \\dfrac{\\varepsilon_0 A}{d} = \\dfrac{(${eps})(${num(A)})}{${num(d)}} = ${num(st.C * 1e12)}\\times10^{-12}\\ \\text{F} = ${pF(st.C)}\\ \\text{pF}$.`,
      `$U = \\tfrac12 CV^2 = \\tfrac12(${pF(st.C)}\\times10^{-12}\\ \\text{F})(${V}\\ \\text{V})^2 = ${nJ(st.U)}\\times10^{-9}\\ \\text{J} = ${nJ(st.U)}\\ \\text{nJ}$.`,
      `Check with the charge: $Q = CV = ${nC(st.Q)}\\ \\text{nC}$ and $\\tfrac12 QV = \\tfrac12(${nC(st.Q)}\\ \\text{nC})(${V}\\ \\text{V}) = ${nJ(st.U)}\\ \\text{nJ}$. Nanojoules are the right size: plates this small hold only picofarads.`,
    ],
    data: { Acm2, dmm, V },
  };
}

/** Charge on C3 when C1 is in series with C2 || C3 across a battery (capacitances in μF). */
function networkItem({ c1, c2, c3, emf }) {
  const r = capSeriesParallel(c1 * 1e-6, c2 * 1e-6, c3 * 1e-6, emf);
  return {
    prompt: `A $${c1}\\ \\mu\\text{F}$ capacitor $C_1$ is in series with a parallel pair $C_2 = ${c2}\\ \\mu\\text{F}$ and $C_3 = ${c3}\\ \\mu\\text{F}$, all across a $${emf}\\ \\text{V}$ battery. Find the charge on $C_3$, **in μC**.`,
    answer: { type: 'number', value: r.Q[2] * 1e6, tol: Math.abs(r.Q[2] * 1e6) * 0.015 },
    hints: [
      'Collapse the network to one capacitor, find the charge it holds, then unfold. Start with the parallel pair: parallel capacitances add.',
      'The pair is in series with $C_1$: add reciprocals. The series chain carries one charge $Q_1 = C_{\\text{eq}}\\,\\mathcal{E}$, and the pair has voltage $Q_1/C_{23}$.',
      `You should reach $C_{\\text{eq}} = ${uF(r.Ceq)}\\ \\mu\\text{F}$ and $Q_1 = ${uC(r.Q[0])}\\ \\mu\\text{C}$. What voltage does that put across the pair, and what charge on $C_3$?`,
    ],
    solution: [
      'The picture: $C_2$ and $C_3$ connect the same two points (same voltage, charges add); that block and $C_1$ lie on one path (same charge, voltages add). Units: μF × V = μC throughout.',
      `Parallel pair: $C_{23} = ${c2} + ${c3} = ${c2 + c3}\\ \\mu\\text{F}$.`,
      `In series with $C_1$: $\\dfrac{1}{C_{\\text{eq}}} = \\dfrac{1}{${c1}} + \\dfrac{1}{${c2 + c3}}$, so $C_{\\text{eq}} = ${uF(r.Ceq)}\\ \\mu\\text{F}$.`,
      `Charge through the chain: $Q_1 = C_{\\text{eq}}\\,\\mathcal{E} = (${uF(r.Ceq)}\\ \\mu\\text{F})(${emf}\\ \\text{V}) = ${uC(r.Q[0])}\\ \\mu\\text{C}$.`,
      `Voltage across the pair: $V_{23} = Q_1/C_{23} = ${uC(r.Q[0])}/${c2 + c3} = ${num(r.V[1])}\\ \\text{V}$ (and $V_1 = ${num(r.V[0])}\\ \\text{V}$; they add to $${emf}\\ \\text{V}$).`,
      `$Q_3 = C_3 V_{23} = (${c3}\\ \\mu\\text{F})(${num(r.V[1])}\\ \\text{V}) = ${uC(r.Q[2])}\\ \\mu\\text{C}$. Check: $Q_2 + Q_3 = ${uC(r.Q[1])} + ${uC(r.Q[2])} = ${uC(r.Q[0])}\\ \\mu\\text{C} = Q_1$.`,
    ],
    data: { c1, c2, c3, emf },
  };
}

// ---------------------------------------------------------------- lecture

export default {
  id: 'capacitance',
  title: 'Capacitors',
  goals: [
    'Define capacitance as Q = CV and compute C, Q, V and E for a parallel-plate capacitor.',
    'Find the energy stored in a capacitor three ways and say where it sits.',
    'Predict what changes when the plates are pulled apart with the battery connected or disconnected.',
    'Explain what a dielectric does to C, E and the stored charge.',
    'Combine capacitors in series and parallel and find each one’s charge and voltage.',
  ],
  beats: [
    // ------------------------------------------------ what a capacitor is
    {
      id: 'what-is',
      title: 'Two conductors, opposite charges',
      scene(s) {
        const a = s.circle(300, 280, 80, { width: 4, visible: false });
        const b = s.circle(660, 280, 80, { width: 4, visible: false });
        const ring = (cx, sym, col) => Array.from({ length: 6 }, (_, i) => s.tex(sym, { x: cx + 45 * Math.cos((i * Math.PI) / 3), y: 280 + 45 * Math.sin((i * Math.PI) / 3), size: 30, color: col, visible: false }));
        const plus = s.group(...ring(300, '+', C.red));
        const minus = s.group(...ring(660, '-', C.blue));
        const qa = s.tex('+Q', { x: 300, y: 160, size: 40, color: C.red, visible: false });
        const qb = s.tex('-Q', { x: 660, y: 160, size: 40, color: C.blue, visible: false });
        const circ = s.group(
          wire(s, [[300, 360], [300, 480], [440, 480]], { visible: false }),
          battery(s, [440, 480], [520, 480], { plus: 'a', visible: false }),
          wire(s, [[520, 480], [660, 480], [660, 360]], { visible: false }),
        );
        const i1 = currentArrow(s, [300, 420], 'up', { visible: false });
        const i2 = currentArrow(s, [660, 420], 'down', { visible: false });
        const vlab = s.tex('V_{\\text{between}} = V_{\\text{battery}}', { x: 480, y: 545, size: 32, visible: false });
        const cdef = s.tex('C = \\text{charge per volt}', { x: 480, y: 70, size: 40, color: C.green, visible: false });
        return { a, b, plus, minus, qa, qb, circ, i1, i2, vlab, cdef };
      },
      steps: [
        {
          say: 'A capacitor is just two conductors sitting near each other. One holds a charge of plus Q, and the other holds minus Q.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.b.draw());
            await s.all(o.plus.fadeIn({ shift: [0, 0] }), o.qa.fadeIn());
            await s.all(o.minus.fadeIn({ shift: [0, 0] }), o.qb.fadeIn());
          },
        },
        {
          say: 'Hook it up to a battery, and the battery pushes charge from one conductor over to the other. It keeps pushing until the voltage between them matches the battery.',
          do: async (s, o) => {
            await o.circ.fadeIn({ shift: [0, 0] });
            await s.all(o.i1.draw(), o.i2.draw());
            await o.vlab.write();
            await s.all(o.i1.fadeOut(), o.i2.fadeOut());
          },
        },
        { say: 'The more charge a pair of conductors needs to reach a given voltage, the bigger its capacitance.', do: (s, o) => o.cdef.write() },
      ],
    },
    {
      id: 'plates-field',
      title: 'Parallel plates: charge is proportional to voltage',
      scene(s) {
        const p = sidePlates(s, { x0: 100, x1: 520, y: 200, gap: 220, n: 10 });
        const out1 = s.tex('E = 0', { x: 310, y: 120, size: 30, color: C.muted, visible: false });
        const out2 = s.tex('E = 0', { x: 310, y: 500, size: 30, color: C.muted, visible: false });
        const d = s.brace(540, 200, 540, 420, { label: 'd', side: 'right', size: 34, visible: false });
        const eq1 = s.tex('E = \\dfrac{\\sigma}{\\varepsilon_0}', { x: 760, y: 150, size: 40, visible: false });
        const eq2 = s.tex('V = Ed', { x: 760, y: 260, size: 40, visible: false });
        const eq3 = s.tex('V = \\dfrac{Q}{\\varepsilon_0 A}\\,d \\;\\propto\\; Q', { x: 760, y: 370, size: 36, visible: false });
        const eq4 = s.tex('Q = CV', { x: 760, y: 480, size: 48, color: C.green, visible: false });
        return { p, out1, out2, d, eq1, eq2, eq3, eq4 };
      },
      steps: [
        { say: 'The classic example is two flat plates, facing each other across a small gap.', do: (s, o) => showPlates(s, o.p, { lines: false }) },
        {
          say: 'Remember from the Gauss chapter: between two oppositely charged sheets, the field is uniform. $E = \\sigma/\\varepsilon_0${E equals sigma over epsilon naught}.',
          do: async (s, o) => {
            await s.all(...o.p.lines.map((l) => l.draw({ duration: 700 })));
            await s.all(o.out1.fadeIn(), o.out2.fadeIn());
            await o.eq1.write();
          },
        },
        {
          say: 'And from the potential chapter, a uniform field over a gap gives $V = Ed${V equals E times d}.',
          do: async (s, o) => {
            await o.d.draw();
            await o.eq2.write();
          },
        },
        {
          say: "Put the two together, and charge and voltage turn out to be simply proportional. That constant of proportionality gets its own name. It's the capacitance, C.",
          do: async (s, o) => {
            await o.eq3.write();
            await o.eq4.write();
            await s.surround(o.eq4, { color: C.yellow }).draw();
          },
        },
      ],
    },
    {
      id: 'q-cv',
      title: 'Q = CV',
      scene(s) {
        const eq = s.tex('Q = C\\,V', { x: 480, y: 110, size: 64, visible: false });
        const rows = [
          ['Q', '\\text{charge on the + plate (the other has } -Q)'],
          ['V', '\\text{potential difference between the plates}'],
          ['C', '\\text{set by shape, size, filling: never by } Q \\text{ or } V'],
        ].map(([a, b], i) => s.tex(`${a}:\\ ${b}`, { x: 90, y: 220 + i * 60, size: 32, anchor: [0, 0.5], visible: false }));
        const unit = s.tex('1\\ \\text{F} = 1\\ \\text{C/V}', { x: 480, y: 430, size: 40, visible: false });
        const scale = s.tex('\\text{real capacitors: pF } (10^{-12}) \\text{ to mF } (10^{-3})', { x: 480, y: 510, size: 34, color: C.muted, visible: false });
        return { eq, rows, unit, scale };
      },
      steps: [
        {
          say: 'So $Q = CV${Q equals C times V}. C is the charge stored per volt, and it depends only on the shape, size, and filling of the conductors, never on Q or V themselves.',
          do: async (s, o) => {
            await o.eq.write();
            for (const r of o.rows) await r.fadeIn();
          },
        },
        { say: 'Its unit is the farad, one coulomb per volt.', do: (s, o) => o.unit.write() },
        { say: "That's huge: real capacitors run from picofarads to millifarads.", do: (s, o) => o.scale.fadeIn() },
      ],
    },
    {
      id: 'plate-formula',
      title: 'The parallel-plate formula',
      scene(s) {
        const para = (y, col) => s.polygon([[110, y], [430, y], [530, y - 90], [210, y - 90]], { color: col, fill: soft(col, 20), width: 3, visible: false });
        const bot = para(470, C.blue);
        const top = para(300, C.red);
        const aLab = s.tex('A', { x: 320, y: 255, size: 40, visible: false });
        const d = s.brace(100, 300, 100, 470, { label: 'd', side: 'left', size: 36, visible: false });
        const slab = s.polygon([[130, 455], [420, 455], [505, 380], [215, 380]], { color: C.muted, fill: soft(C.muted, 35), width: 2, visible: false });
        const eq = s.tex('C = \\dfrac{\\kappa\\,\\varepsilon_0 A}{d}', { x: 740, y: 150, size: 54, visible: false });
        const e0 = s.tex(`\\varepsilon_0 = ${eps}\\ \\text{F/m}`, { x: 740, y: 260, size: 30, color: C.muted, visible: false });
        const kap = s.tex('\\kappa:\\ \\text{air } 1,\\ \\text{plastic, glass } 2\\text{–}10', { x: 690, y: 470, size: 30, visible: false });
        return { bot, top, aLab, d, slab, eq, e0, kap };
      },
      steps: [
        {
          say: 'For parallel plates, $C = \\kappa\\varepsilon_0 A/d${C equals kappa, times epsilon naught, times the area A, all over the gap d}.',
          do: async (s, o) => {
            await s.all(o.bot.fadeIn({ shift: [0, 0] }), o.top.fadeIn({ shift: [0, 0] }));
            await s.all(o.aLab.fadeIn(), o.d.draw());
            await o.eq.write();
            await o.e0.fadeIn();
          },
        },
        {
          say: 'Bigger plates hold more charge at the same voltage. A smaller gap also means more capacitance.',
          do: async (s, o) => {
            await s.ring(o.aLab, { color: 'yellow' });
            await s.ring(o.d, { color: 'yellow' });
          },
        },
        {
          say: 'And filling the gap with an insulator multiplies C by kappa, the dielectric constant: one for air, two to ten for plastics and glass.',
          do: async (s, o) => {
            await o.slab.fadeIn({ shift: [0, 0] });
            await o.kap.fadeIn();
          },
        },
      ],
    },
    {
      id: 'plate-example',
      title: 'Worked example: a big plate, a tiny C',
      scene(s) {
        const row = (t, y, o = {}) => s.tex(t, { x: 70, y, size: 32, anchor: [0, 0.5], visible: false, ...o });
        const given = row(`A = ${PULL.A}\\ \\text{m}^2,\\quad d = 1\\ \\text{mm} = 10^{-3}\\ \\text{m},\\quad V = ${PULL.V0}\\ \\text{V}`, 90);
        const r1 = row(`C = \\dfrac{\\varepsilon_0 A}{d} = \\dfrac{(${eps})(${PULL.A})}{10^{-3}}`, 200);
        const r2 = row(`C = ${num(EX.C * 1e10)}\\times10^{-10}\\ \\text{F} = ${pF(EX.C)}\\ \\text{pF}`, 300, { color: C.green });
        const r3 = row(`Q = CV = (${pF(EX.C)}\\ \\text{pF})(${PULL.V0}\\ \\text{V}) = ${nC(EX.Q)}\\ \\text{nC}`, 400, { color: C.green });
        return { given, r1, r2, r3 };
      },
      steps: [
        { say: 'Plates of $0.02\\ \\text{m}^2${zero point zero two square meters}, one millimeter apart, on ten volts.', do: (s, o) => o.given.write() },
        {
          say: 'C is epsilon naught A over d: about one hundred seventy-seven picofarads.',
          do: async (s, o) => {
            await o.r1.write();
            await o.r2.write();
          },
        },
        { say: 'And $Q = CV${Q equals C V} gives one point seven seven nanocoulombs: tiny charge, even for a big plate.', do: (s, o) => o.r3.write() },
      ],
    },
    {
      id: 'plate-c',
      kind: 'try',
      title: 'Capacitance of two plates',
      say: 'Your turn: the capacitance of a pair of square plates.',
      prompt: 'Two square plates 10 cm on a side ($A = 0.01\\ \\text{m}^2$) sit 1 mm apart in air. What is $C$, **in picofarads**?',
      answer: { type: 'number', value: C_TEST * 1e12, tol: 1 },
      hint: 'Parallel plates in air: which formula gives $C$ from the area and the gap? Put everything in SI units first.',
      solution: [
        'Asked: the capacitance of two parallel plates in air ($\\kappa = 1$), from geometry alone; no voltage is needed, since $C$ never depends on $Q$ or $V$.',
        'Law: $C = \\varepsilon_0 A/d$, from $E = \\sigma/\\varepsilon_0$ between the plates and $V = Ed$ across the gap.',
        `Substitute in SI units: $C = \\dfrac{(${eps}\\ \\text{F/m})(0.01\\ \\text{m}^2)}{0.001\\ \\text{m}}$.`,
        `Arithmetic: $C = ${pF(C_TEST)}\\times10^{-12}\\ \\text{F} = ${pF(C_TEST)}\\ \\text{pF}$.`,
        `Check: half the worked example's plate area at the same gap, so half its $${pF(EX.C)}\\ \\text{pF}$. A farad is enormous: everyday capacitors are pF to mF.`,
      ],
    },
    {
      id: 'area-gap',
      title: 'Bigger plates or a smaller gap?',
      scene(s) {
        const panel = (cx, w, gapPx, st, n, title) => {
          const p = sidePlates(s, { x0: cx - w / 2, x1: cx + w / 2, y: 170, gap: gapPx, n, thick: 20, signs: false });
          const t = s.text(title, { x: cx, y: 90, size: 30, color: C.muted, visible: false });
          const rd = s.group(
            s.tex(`C = ${pF(st.C)}\\ \\text{pF}`, { x: cx, y: 400, size: 30, visible: false }),
            s.tex(`Q = ${nC(st.Q)}\\ \\text{nC}`, { x: cx, y: 450, size: 30, color: C.red, visible: false }),
            s.tex(`E = ${num(st.E / 1000)}\\ \\text{kV/m}`, { x: cx, y: 500, size: 30, color: C.orange, visible: false }),
          );
          return { p, t, rd };
        };
        const n = (st) => Math.round(st.Q / 0.2e-9);
        return {
          a: panel(150, 120, 120, SAND[0], n(SAND[0]), 'start'),
          b: panel(430, 240, 120, SAND[1], n(SAND[1]), 'double A'),
          c: panel(760, 120, 60, SAND[2], n(SAND[2]), 'half d'),
        };
      },
      steps: [
        {
          say: 'With two hundred square centimeters, a two millimeter gap, and nine volts, you get about eighty-eight picofarads, and about eight tenths of a nanocoulomb.',
          do: async (s, o) => {
            await o.a.t.fadeIn();
            await showPlates(s, o.a.p);
            await o.a.rd.fadeIn();
          },
        },
        {
          say: "Bigger plates at the same voltage add more charge, but spread it over more area, so $E = V/d${E equals V over d} doesn't change: the extra lines just cover more ground.",
          do: async (s, o) => {
            await o.b.t.fadeIn();
            await showPlates(s, o.b.p);
            await o.b.rd.fadeIn();
          },
        },
        {
          say: 'A smaller gap at the same voltage makes the field stronger, and pulls more charge onto the same plates.',
          do: async (s, o) => {
            await o.c.t.fadeIn();
            await showPlates(s, o.c.p);
            await o.c.rd.fadeIn();
            await s.ring(o.c.rd.mobs[2], { color: 'yellow' });
          },
        },
      ],
    },
    {
      id: 'gap-field',
      kind: 'try',
      title: 'Which change strengthens the field?',
      say: 'Which of these changes makes the field between the plates stronger?',
      prompt: 'A parallel-plate capacitor stays connected to a 9 V battery. Which single change makes the electric field between the plates **stronger**?',
      answer: { type: 'choice', value: 'gap' },
      choices: [
        { id: 'area', label: 'Doubling the plate area', why: `More area adds charge, but spreads it over more area: $\\sigma$ and $E = V/d$ stay at $${num(SAND[1].E / 1000)}\\ \\text{kV/m}$.` },
        { id: 'gap', label: 'Halving the gap', why: `Right: with $V$ held by the battery, $E = V/d$ doubles, from $${num(SAND[0].E / 1000)}$ to $${num(SAND[2].E / 1000)}\\ \\text{kV/m}$, and twice the charge crowds onto the same plates.` },
        { id: 'both', label: 'Either one: both double the capacitance', why: 'Both double C and Q, but only one raises the charge per area. The field follows $\\sigma = Q/A$, not Q.' },
        { id: 'neither', label: 'Neither: the battery fixes the field', why: 'The battery fixes the voltage, not the field. $E = V/d$ still depends on the gap.' },
      ],
      hint: 'With a battery attached, $V$ is fixed. Use $E = V/d$.',
      solution: [
        'The battery holds $V$ fixed, so the field is $E = V/d$.',
        `Doubling $A$ leaves $d$ alone: $E$ stays $${num(SAND[0].E / 1000)}\\ \\text{kV/m}$, though $Q$ doubles (spread over twice the area, so $\\sigma$ is unchanged).`,
        `Halving $d$ doubles $E$ to $${num(SAND[2].E / 1000)}\\ \\text{kV/m}$; $\\sigma = \\varepsilon_0 E$ doubles too, so $Q$ doubles on the same plates.`,
        'Check: both changes double $C$ and $Q$, so "more capacitance" is not the test. The field follows the charge **per area**, and only the smaller gap raises that.',
      ],
    },
    // ------------------------------------------------ energy
    {
      id: 'energy',
      title: 'Charging takes work',
      scene(s) {
        const p = sidePlates(s, { x0: 160, x1: 560, y: 180, gap: 220, n: 8, visible: true });
        p.lines.forEach((l) => l.hide());
        const q = s.dot(700, 120, { r: 12, color: C.red, visible: false });
        const push = s.arrow(700, 140, 700, 230, { color: C.ink, width: 6, visible: false });
        const pushLab = s.tex('\\text{push}', { x: 720, y: 190, size: 32, anchor: [0, 0.5], visible: false });
        const uses = s.text('camera flash · defibrillator', { x: 480, y: 520, size: 30, color: C.muted, visible: false });
        const glow = s.rect(160, 180, 400, 220, { color: C.orange, fill: soft(C.orange, 22), width: 0, visible: false });
        const u = s.tex('u = \\dfrac{1}{2}\\varepsilon_0 E^2\\ \\ \\text{(J/m}^3)', { x: 750, y: 300, size: 32, color: C.orange, visible: false });
        return { p, q, push, pushLab, uses, glow, u };
      },
      steps: [
        {
          say: 'Charging a capacitor takes work: each new bit of charge has to be pushed onto a plate that already repels it.',
          do: async (s, o) => {
            await o.q.draw();
            await s.all(o.push.draw(), o.pushLab.fadeIn());
            await s.all(o.q.moveTo(600, 130, { duration: 1200 }), o.push.fadeOut(), o.pushLab.fadeOut());
          },
        },
        { say: 'That work is stored, and you get it back when the capacitor discharges, in a camera flash, or a defibrillator.', do: (s, o) => o.uses.fadeIn() },
        {
          say: 'The best way to think about where it lives: in the electric field between the plates.',
          do: async (s, o) => {
            await s.all(o.q.fadeOut(), ...o.p.lines.map((l) => l.draw({ duration: 600 })));
            await o.glow.fadeIn({ shift: [0, 0] });
            await o.u.write();
          },
        },
      ],
    },
    {
      id: 'energy-forms',
      title: 'Three forms of the energy',
      scene(s) {
        const eq = s.tex('U = \\tfrac12 CV^2 = \\dfrac{Q^2}{2C} = \\tfrac12 QV', { x: 480, y: 95, size: 46, visible: false });
        const swap = s.tex('\\text{switch with } Q = CV', { x: 480, y: 180, size: 30, color: C.muted, visible: false });
        const bat = s.tex('\\text{battery: } V \\text{ fixed} \\;\\Rightarrow\\; U = CV^2/2', { x: 60, y: 255, size: 32, anchor: [0, 0.5], visible: false });
        const iso = s.tex('\\text{isolated: } Q \\text{ fixed} \\;\\Rightarrow\\; U = Q^2/2C', { x: 60, y: 320, size: 32, anchor: [0, 0.5], visible: false });
        // V against q while charging: a straight line; the work is the area under it
        const [ox, oy, w, h] = [600, 530, 260, 150];
        const axes = s.path(`M${ox} ${oy - h - 20}L${ox} ${oy}L${ox + w + 20} ${oy}`, { width: 3, visible: false });
        const tri = s.polygon([[ox, oy], [ox + w, oy], [ox + w, oy - h]], { color: C.teal, fill: soft(C.teal, 30), width: 3, visible: false });
        const avg = s.line(ox, oy - h / 2, ox + w, oy - h / 2, { color: C.yellow, width: 3, dash: true, visible: false });
        const labs = s.group(
          s.tex('V', { x: ox - 22, y: oy - h - 10, size: 30, visible: false }),
          s.tex('q', { x: ox + w + 32, y: oy - 20, size: 30, visible: false }),
          s.tex('Q', { x: ox + w, y: oy + 24, size: 30, visible: false }),
        );
        const avgLab = s.tex('\\text{average } V/2 \\Rightarrow U = QV/2', { x: 300, y: 455, size: 32, color: C.yellow, visible: false });
        return { eq, swap, bat, iso, axes, tri, avg, labs, avgLab };
      },
      steps: [
        { say: 'The stored energy has three forms: $\\tfrac12 CV^2${one half C V squared}, $Q^2/2C${Q squared over two C}, or $\\tfrac12 QV${one half Q V}.', do: (s, o) => o.eq.write() },
        { say: "They're the same formula, switched with $Q = CV${Q equals C V}. Pick the one whose variables are held fixed.", do: (s, o) => o.swap.fadeIn() },
        {
          say: 'With a battery attached, V is fixed, so use one half C V squared. For an isolated capacitor, Q is fixed, so use Q squared over two C.',
          do: async (s, o) => {
            await o.bat.write();
            await o.iso.write();
          },
        },
        {
          say: "And the one half? It's there because the voltage only averages V over two while charging up from zero.",
          do: async (s, o) => {
            await s.all(o.axes.draw(), o.labs.fadeIn({ shift: [0, 0] }));
            await o.tri.fadeIn({ shift: [0, 0] });
            await o.avg.draw();
            await o.avgLab.fadeIn();
          },
        },
      ],
    },
    {
      id: 'double-v',
      kind: 'try',
      title: 'Double the voltage',
      say: 'A quick one on energy.',
      prompt: 'A capacitor stays connected to a battery. You swap in a battery with **twice the voltage**. The stored energy is multiplied by what factor?',
      answer: { type: 'number', value: DOUBLE_V, tol: 0.05 },
      hint: 'Does C change? Then use $U = \\tfrac12 CV^2$.',
      solution: [
        'C depends only on the geometry, so it does not change.',
        `$U = \\tfrac12 CV^2$ and $V$ doubled, so $U$ is multiplied by $2^2 = ${num(DOUBLE_V)}$.`,
        'The charge $Q = CV$ only doubles; the energy grows faster because the extra charge is pushed on at a higher voltage.',
      ],
    },
    // ------------------------------------------------ pulling the plates apart
    {
      id: 'pull-battery',
      title: 'Pulling the plates apart: battery connected',
      scene(s) {
        return pullRig(s, 'battery');
      },
      steps: [
        {
          say: "Let's pull the plates apart, with the battery connected. The plates start one millimeter apart on a ten volt battery: one hundred seventy-seven picofarads, and one point seven seven nanocoulombs. Twelve plus signs, twelve minus signs, and one field line from each plus.",
          do: (s, o) => rigIn(s, o),
          hold: 2500,
        },
        {
          say: 'Pull the gap to two millimeters. The battery still holds V at ten volts. C goes as one over d, so it halves, and so $Q = CV${Q equals C V} halves too: charge flows back into the battery. And $E = V/d${E equals V over d} halves as well.',
          do: (s, o) => rigTo(s, o, 1),
          hold: 2500,
        },
        {
          say: 'At three millimeters, C, Q, and E are all down to a third. The stored energy, one half C V squared, falls to about three nanojoules. With V fixed, the energy follows C.',
          do: (s, o) => rigTo(s, o, 2),
        },
        {
          say: 'So where did the energy go? You did positive work pulling, because the plates attract, and the field lost energy too. Both went into pushing charge back into the battery: recharging it.',
          do: async (s, o) => {
            await s.ring(o.rows[4].bar, { color: 'yellow' });
            await s.ring(o.circ, { color: 'yellow' });
          },
        },
      ],
    },
    {
      id: 'pull-isolated',
      title: 'Pulling the plates apart: isolated',
      scene(s) {
        return pullRig(s, 'isolated');
      },
      steps: [
        {
          say: 'Now the same capacitor, charged to ten volts and then disconnected. Nothing can carry charge on or off: one point seven seven nanocoulombs is trapped.',
          do: (s, o) => rigIn(s, o),
        },
        {
          say: 'Pull the gap to two millimeters. Q is fixed, so the field is unchanged: the same twelve lines. C still halves, so $V = Q/C${V equals Q over C} doubles, to twenty volts.',
          do: (s, o) => rigTo(s, o, 1),
          hold: 2500,
        },
        {
          say: 'At three millimeters, V is thirty volts: the same field over three times the gap. The energy, $Q^2/2C${Q squared over two C}, triples to about twenty-seven nanojoules.',
          do: (s, o) => rigTo(s, o, 2),
        },
        {
          say: "The gap does the same thing, but the consequences don't: Q stays trapped, so V triples instead, and the energy triples too.",
          do: (s, o) => s.ring(o.rows[4].bar, { color: 'yellow' }),
        },
        {
          say: 'The extra energy is the work you did pulling the attracting plates apart. The same field now fills three times the volume: the energy lives in the field.',
          do: async (s, o) => {
            const fill = s.rect(RIG.x0, o.topY(2), RIG.x1 - RIG.x0, RIG.yb - o.topY(2), { color: C.orange, fill: soft(C.orange, 20), width: 0, visible: false });
            await fill.fadeIn({ shift: [0, 0] });
          },
        },
      ],
    },
    {
      id: 'what-fixed',
      title: 'First ask: what is held fixed?',
      scene(s) {
        const head = s.tex('\\text{What is held fixed?}', { x: 480, y: 90, size: 46, visible: false });
        const left = s.group(
          s.text('battery connected', { x: 260, y: 200, size: 34, color: C.teal, visible: false }),
          s.tex('V\\ \\text{fixed},\\ Q\\ \\text{adjusts}', { x: 260, y: 270, size: 34, visible: false }),
          s.tex('U = \\tfrac12 CV^2', { x: 260, y: 340, size: 34, visible: false }),
        );
        const right = s.group(
          s.text('isolated', { x: 700, y: 200, size: 34, color: C.teal, visible: false }),
          s.tex('Q\\ \\text{fixed},\\ V\\ \\text{adjusts}', { x: 700, y: 270, size: 34, visible: false }),
          s.tex('U = Q^2/2C', { x: 700, y: 340, size: 34, visible: false }),
        );
        const cnote = s.tex('C\\ \\text{changes only with geometry or filling}', { x: 480, y: 470, size: 34, color: C.green, visible: false });
        return { head, left, right, cnote };
      },
      steps: [
        {
          say: 'So, for any capacitor problem where something changes, first ask: what is held fixed? Connected to a battery, V is fixed, and Q adjusts. Isolated, Q is fixed, and V adjusts.',
          do: async (s, o) => {
            await o.head.write();
            await o.left.fadeIn();
            await o.right.fadeIn();
          },
        },
        { say: 'C itself only changes when the geometry or the filling changes.', do: (s, o) => o.cnote.write() },
      ],
    },
    {
      id: 'isolated-pull',
      kind: 'try',
      title: 'Disconnected, then pulled apart',
      say: 'Check the isolated case.',
      prompt: 'A charged capacitor is **disconnected** from its battery. You pull the plates to twice the separation. What happens to the voltage between the plates?',
      answer: { type: 'choice', value: 'doubles' },
      choices: [
        { id: 'halves', label: 'It halves, because C halved', why: 'C does halve, but with Q fixed, $V = Q/C$ goes **up** when C goes down.' },
        { id: 'same', label: 'It stays the same: voltage is set by the battery', why: 'That is the battery-connected case. Disconnected, nothing holds V; Q is what stays fixed.' },
        { id: 'doubles', label: 'It doubles', why: `Right: Q is fixed and C halves, so $V = Q/C$ is multiplied by ${num(ISO2.V)}. Equivalently, the field is unchanged and $V = Ed$ with twice the d.` },
        { id: 'quadruples', label: 'It quadruples', why: 'That would need C to fall by four. C goes as $1/d$, so doubling d only halves it.' },
      ],
      hint: 'Disconnected means Q cannot change. How does C change, and then V = Q/C?',
      solution: [
        'Disconnected: nothing can carry charge on or off, so Q is fixed.',
        `$C = \\varepsilon_0 A/d$ halves when d doubles, so $V = Q/C$ is multiplied by $${num(ISO2.V)}$.`,
        'Field picture: $E = \\sigma/\\varepsilon_0$ is unchanged (same charge on the same area), and $V = Ed$ with twice the d.',
        `The energy $Q^2/2C$ doubles as well (ratio $${num(ISO2.U)}$): the extra comes from your work pulling the attracting plates.`,
      ],
    },
    {
      id: 'battery-pull-energy',
      kind: 'try',
      title: 'Connected, then pulled apart',
      say: 'Now the same move with the battery still attached: what happens to the energy?',
      prompt: 'A capacitor stays **connected** to its battery while you pull the plates to twice the separation. By what factor does its stored energy change?',
      answer: { type: 'choice', value: 'half' },
      choices: [
        { id: 'half', label: '$\\times\\tfrac12$', why: `Right: V is fixed and C halves, so $U = \\tfrac12 CV^2$ is multiplied by ${num(BATT2.U)}.` },
        { id: 'two', label: '$\\times 2$', why: 'That is the isolated case, where Q is fixed and $Q^2/2C$ grows. Here the battery fixes V.' },
        { id: 'quarter', label: '$\\times\\tfrac14$', why: 'Only C changes, and only by $\\tfrac12$; V is not changing, so nothing gets squared.' },
        { id: 'one', label: '$\\times 1$: the battery keeps the energy fixed', why: 'A battery fixes voltage, not energy. With C halved, the same V stores half the energy.' },
      ],
      hint: 'What does the battery hold fixed? Pick the energy formula with that variable.',
      solution: [
        'Connected: V is fixed. Use $U = \\tfrac12 CV^2$.',
        `C halves, so $U$ is multiplied by $${num(BATT2.U)}$; Q halves too (charge flows back into the battery).`,
        'Using $Q^2/2C$ here is the trap: Q is not fixed, so that form hides the change in Q.',
        'Field check: $E = V/d$ halves, so the energy density $\\tfrac12\\varepsilon_0E^2$ falls to a quarter, while the volume between the plates doubles: $\\tfrac14 \\times 2 = \\tfrac12$.',
      ],
    },
    // ------------------------------------------------ dielectrics
    {
      id: 'dielectric',
      title: 'A dielectric in the gap',
      scene(s) {
        return dielRig(s);
      },
      steps: [
        {
          say: "An insulator in the gap, called a dielectric, raises the capacitance. It contains no free charge, but its molecules stretch in the field into tiny dipoles. Let's see how that works.",
          do: async (s, o) => {
            await s.all(o.top.fadeIn({ shift: [0, 0] }), o.bot.fadeIn({ shift: [0, 0] }), o.signs.fadeIn({ shift: [0, 0] }));
          },
        },
        {
          say: "Here's a charged, isolated capacitor, so Q is fixed. Twelve field lines run from the plus plate to the minus plate. Beside it, a slab of plastic: neutral, but its molecules can stretch.",
          do: async (s, o) => {
            await s.all(o.outer.fadeIn({ shift: [0, 0] }), ...o.mids.map((m) => m.draw({ duration: 700 })));
            await s.all(o.slab.fadeIn({ shift: [0, 0] }), o.kap.fadeIn(), ...o.out.flatMap(o.dip).map((m) => m.fadeIn({ shift: [0, 0] })));
          },
        },
        {
          say: 'Slide the slab in. Each molecule is still neutral overall, so on its own, the slab adds no net charge.',
          do: async (s, o) => {
            await s.all(o.slab.shift(-DL.park, 0, { duration: 1400 }), o.kap.shift(-DL.park, 0, { duration: 1400 }), ...o.out.flatMap(o.dip).map((m) => m.shift(-DL.park, 0, { duration: 1400 })));
            o.out.flatMap(o.dip).forEach((m) => m.hide());
            o.mols.flatMap(o.dip).forEach((m) => m.show());
          },
        },
        {
          say: 'But the field polarizes the molecules. Plus ends get pushed along the field, minus ends the other way. Every molecule becomes a small dipole, lined up with the field.',
          do: (s, o) => s.all(...o.mols.flatMap((d) => align(d))),
        },
      ],
    },
    {
      id: 'dielectric-field',
      title: 'Bound charge weakens the field',
      scene(s) {
        const o = dielRig(s, { inside: true, aligned: true });
        o.base.show();
        o.slab.show();
        o.kap.show();
        o.mols.flatMap(o.dip).forEach((m) => m.show());
        const x = 690;
        o.rd = [
          s.tex('Q = Q_0', { x, y: 150, size: 36, visible: false }),
          s.tex(`E = E_0/\\kappa = E_0/${KAPPA}`, { x, y: 220, size: 36, color: C.orange, visible: false }),
          s.tex(`V = Ed = V_0/${KAPPA}`, { x, y: 290, size: 36, visible: false }),
          s.tex('C = Q/V = \\kappa C_0', { x, y: 360, size: 40, color: C.green, visible: false }),
          s.tex(`U = Q^2/2C = U_0/${KAPPA}`, { x, y: 440, size: 36, visible: false }),
        ];
        o.count = s.tex(`${N_LINES - N_PASS}\\ \\text{end},\\ ${N_PASS}\\ \\text{pass}`, { x: 270, y: 470, size: 32, color: C.orange, visible: false });
        return o;
      },
      steps: [
        {
          say: "Inside the slab, neighboring plus and minus ends cancel. At the surfaces they don't: a layer of negative bound charge faces the plus plate, and positive faces the minus plate.",
          do: async (s, o) => {
            await o.boundSigns.fadeIn({ shift: [0, 0] });
            await o.rd[0].fadeIn();
          },
        },
        {
          say: 'Eight of the twelve lines end on it, and only four pass through. So the field inside is $E_0/\\kappa${E naught over kappa}.',
          do: async (s, o) => {
            await s.all(...o.mids.filter((_, i) => !passes(i)).map((m) => m.fadeOut()));
            await o.count.fadeIn();
            await o.rd[1].write();
          },
        },
        {
          say: "Q hasn't changed, but $V = Ed${V equals E d} is now a third of what it was. So C, which is Q over V, is three times bigger: $C = \\kappa C_0${C equals kappa times C naught}.",
          do: async (s, o) => {
            await o.rd[2].write();
            await o.rd[3].write();
          },
        },
        {
          say: 'And the stored energy drops to a third, which means the field actually pulls the slab in.',
          do: async (s, o) => {
            await o.rd[4].write();
            await s.surround(o.rd[3], { color: C.yellow }).draw();
          },
        },
      ],
    },
    {
      id: 'dielectric-connected',
      kind: 'try',
      title: 'Dielectric with the battery attached',
      say: 'Same slab, but this time the battery stays connected.',
      prompt: `A capacitor stays **connected** to a 10 V battery while a slab with $\\kappa = ${KAPPA}$ is slid in to fill the gap. What happens to the charge on the plates?`,
      answer: { type: 'choice', value: 'triples' },
      choices: [
        { id: 'same', label: 'It stays the same: charge is conserved', why: 'Charge is conserved overall, but the battery can move more onto the plates. Only an isolated capacitor keeps Q fixed.' },
        { id: 'third', label: `It drops to $1/${KAPPA}$`, why: 'That is what happens to V (and E) in the isolated case. Here V cannot change.' },
        { id: 'triples', label: `It grows by a factor of ${KAPPA}`, why: `Right: V is fixed at 10 V and $C = \\kappa C_0$, so $Q = CV$ is multiplied by ${num(CONN_Q)}.` },
        { id: 'nine', label: `It grows by $${KAPPA}^2$`, why: 'Nothing is squared here: $Q = CV$ is linear in C, and only C changes.' },
      ],
      hint: 'Connected means V is fixed. What does the dielectric do to C?',
      solution: [
        'Connected: the battery holds $V = 10\\ \\text{V}$.',
        `The slab multiplies C by $\\kappa = ${KAPPA}$: for the worked-example plates, from $${pF(CONN0.C)}$ to $${pF(CONN3.C)}\\ \\text{pF}$.`,
        `$Q = CV$ goes from $${nC(CONN0.Q)}$ to $${nC(CONN3.Q)}\\ \\text{nC}$, a factor of $${num(CONN_Q)}$; the battery supplies the extra charge.`,
        `Why: the field between the plates must stay $E = V/d$, fixed by the battery. The slab's bound charge cancels part of the plates' field, so the plates need $\\kappa$ times the free charge to keep it.`,
        `The energy $\\tfrac12 CV^2$ also grows by $${num(CONN_U)}$, the opposite of the isolated case, where it fell to a third.`,
      ],
    },
    // ------------------------------------------------ combinations
    {
      id: 'combos',
      title: 'Parallel and series',
      scene(s) {
        const par = parallelCircuit(s, {
          left: 70,
          right: 390,
          top: 130,
          bottom: 330,
          source: { id: 'bat', kind: 'bat' },
          branches: [[{ id: 'c1', kind: 'C', label: 'C_1' }], [{ id: 'c2', kind: 'C', label: 'C_2' }]],
          visible: false,
        });
        const ser = seriesCircuit(s, {
          left: 540,
          right: 900,
          top: 130,
          bottom: 330,
          source: { id: 'bat', kind: 'bat' },
          items: [{ id: 'c1', kind: 'C', label: 'C_1' }, { id: 'c2', kind: 'C', label: 'C_2' }],
          visible: false,
        });
        const head = s.tex('\\text{opposite of resistors}', { x: 290, y: 60, size: 36, color: C.muted, visible: false });
        const pRule = s.tex('C_{\\text{eq}} = C_1 + C_2', { x: 230, y: 420, size: 36, visible: false });
        const pNote = s.text('same V', { x: 230, y: 480, size: 30, color: C.muted, visible: false });
        const sRule = s.tex('\\dfrac{1}{C_{\\text{eq}}} = \\dfrac{1}{C_1} + \\dfrac{1}{C_2}', { x: 720, y: 420, size: 36, visible: false });
        const sNote = s.text('same Q, voltages add', { x: 720, y: 490, size: 30, color: C.muted, visible: false });
        const smaller = s.tex('C_{\\text{eq}} < C_1,\\ C_2', { x: 720, y: 545, size: 32, color: C.green, visible: false });
        return { par, ser, head, pRule, pNote, sRule, sNote, smaller };
      },
      steps: [
        { say: 'Capacitors in circuits combine by the opposite rules from resistors.', do: (s, o) => o.head.fadeIn() },
        {
          say: 'Side by side, in parallel, they share the same voltage, and act like one plate of the combined area, so the capacitances just add.',
          do: async (s, o) => {
            await o.par.draw();
            await s.all(o.pRule.write(), o.pNote.fadeIn());
          },
        },
        {
          say: 'End to end, in series, they carry the same charge, the voltages add, and $1/C_{eq} = 1/C_1 + 1/C_2${one over C equivalent equals one over C one plus one over C two}.',
          do: async (s, o) => {
            await o.ser.draw();
            await s.all(o.sRule.write(), o.sNote.fadeIn());
          },
        },
        { say: "That's smaller than either one: it acts like a wider gap.", do: (s, o) => o.smaller.write() },
      ],
    },
    {
      id: 'two-on-12',
      title: 'Two and six microfarads on twelve volts',
      scene(s) {
        const tx = (t, x, y, color) => s.tex(t, { x, y, size: 30, color, visible: false });
        const par = parallelCircuit(s, {
          xs: [140, 245, 395],
          top: 150,
          bottom: 380,
          source: { id: 'bat', kind: 'bat', label: '12\\,\\text{V}', side: 'left' },
          branches: [[{ id: 'c1', kind: 'C', label: '2\\,\\mu\\text{F}' }], [{ id: 'c2', kind: 'C', label: '6\\,\\mu\\text{F}' }]],
          visible: false,
        });
        const parL = s.group(
          tx(`Q = ${uC(PAR.Q[0])}\\,\\mu\\text{C},\\ \\ ${uC(PAR.Q[1])}\\,\\mu\\text{C}`, 250, 445, C.red),
          tx(`V = ${num(PAR.V[0])}\\,\\text{V each}`, 250, 495, C.muted),
        );
        const parEq = s.tex(`C_{\\text{eq}} = ${uF(PAR.Ceq)}\\,\\mu\\text{F}`, { x: 260, y: 80, size: 36, color: C.green, visible: false });
        const ser = seriesCircuit(s, {
          left: 560,
          right: 900,
          top: 180,
          bottom: 380,
          source: { id: 'bat', kind: 'bat' },
          items: [{ id: 'c1', kind: 'C', label: '2\\,\\mu\\text{F}' }, { id: 'c2', kind: 'C', label: '6\\,\\mu\\text{F}' }],
          visible: false,
        });
        const serL = s.group(
          tx(`Q = ${uC(SER.Q[0])}\\,\\mu\\text{C each}`, 730, 255, C.red),
          tx(`V = ${num(SER.V[0])}\\,\\text{V}`, 640, 335, C.muted),
          tx(`V = ${num(SER.V[1])}\\,\\text{V}`, 815, 335, C.muted),
        );
        const serEq = s.tex(`C_{\\text{eq}} = ${uF(SER.Ceq)}\\,\\mu\\text{F}`, { x: 720, y: 58, size: 36, color: C.green, visible: false });
        return { par, parL, parEq, ser, serL, serEq };
      },
      steps: [
        {
          say: 'Here are two and six microfarads on twelve volts. In parallel, both get the full twelve volts, and together they make eight microfarads.',
          do: async (s, o) => {
            await o.par.draw();
            await o.parL.fadeIn({ shift: [0, 0] });
            await o.parEq.write();
          },
        },
        {
          say: 'Switch to series: they share eighteen microcoulombs, and the voltage splits nine and three.',
          do: async (s, o) => {
            await o.ser.draw();
            await o.serL.fadeIn({ shift: [0, 0] });
            await o.serEq.write();
          },
        },
        { say: 'The smaller capacitor takes the larger share of the voltage.', do: (s, o) => s.ring(o.serL.mobs[1], { color: 'yellow' }) },
        {
          say: 'A classic mistake: using the resistor rules for capacitors. For capacitors, parallel adds directly, and series adds reciprocals: the reverse of resistors.',
          do: (s, o) => s.all(s.ring(o.parEq, { color: 'yellow' }), s.ring(o.serEq, { color: 'yellow' })),
        },
        {
          say: 'A quick check: in series, the equivalent capacitance is always smaller than the smallest one in the chain.',
          do: async (s, o) => {
            const t = s.tex(`${uF(SER.Ceq)}\\,\\mu\\text{F} < 2\\,\\mu\\text{F}`, { x: 720, y: 520, size: 34, color: C.green, visible: false });
            await t.write();
          },
        },
      ],
    },
    {
      id: 'most-charge',
      kind: 'try',
      title: 'Which holds the most charge?',
      say: 'Find the capacitor with the most charge.',
      prompt: '$C_1$ is in series with the parallel pair $C_2$, $C_3$, across a 12 V battery. Which capacitor holds the **most charge**?',
      figure(s) {
        spNetwork(s);
      },
      answer: { type: 'choice', value: MOST },
      choices: [
        { id: 'c1', label: `$C_1$ (${uF(SP.C1)} μF)`, why: `Right: every bit of charge that leaves $C_1$'s plate lands on $C_2$ or $C_3$, so $Q_1 = Q_2 + Q_3 = ${uC(SPR.Q[0])}\\ \\mu\\text{C}$.` },
        { id: 'c2', label: `$C_2$ (${uF(SP.C2)} μF)`, why: `The biggest capacitor is not automatically the most charged: $C_2$ gets only part of $C_1$'s charge, $${uC(SPR.Q[1])}\\ \\mu\\text{C}$.` },
        { id: 'c3', label: `$C_3$ (${uF(SP.C3)} μF)`, why: `$C_3$ shares the pair's voltage with the bigger $C_2$, so it holds the least: $${uC(SPR.Q[2])}\\ \\mu\\text{C}$.` },
        { id: 'equal', label: 'All three hold the same charge', why: 'Equal charge is the rule for elements in series. $C_2$ and $C_3$ are in parallel: they split the charge.' },
      ],
      hint: 'Where does the charge from $C_1$\'s right-hand plate go?',
      solution: [
        `All the charge that leaves $C_1$'s right-hand plate must land on $C_2$ or $C_3$, so $Q_1 = Q_2 + Q_3$: $C_1$ holds the most without any arithmetic.`,
        `Numbers: the pair acts like $${uF(SP.C2 + SP.C3)}\\ \\mu\\text{F}$; in series with $${uF(SP.C1)}\\ \\mu\\text{F}$ that is $C_{\\text{eq}} = ${uF(SPR.Ceq)}\\ \\mu\\text{F}$, so $Q_1 = ${uF(SPR.Ceq)} \\times 12 = ${uC(SPR.Q[0])}\\ \\mu\\text{C}$.`,
        `The pair sits at $V = ${uC(SPR.Q[0])}/${uF(SP.C2 + SP.C3)} = ${num(SPR.V[1])}\\ \\text{V}$, so $Q_2 = ${uF(SP.C2)} \\times ${num(SPR.V[1])} = ${uC(SPR.Q[1])}\\ \\mu\\text{C}$ and $Q_3 = ${uF(SP.C3)} \\times ${num(SPR.V[1])} = ${uC(SPR.Q[2])}\\ \\mu\\text{C}$.`,
        `Check: $C_1$ has $V_1 = ${uC(SPR.Q[0])}/${uF(SP.C1)} = ${num(SPR.V[0])}\\ \\text{V}$, and $${num(SPR.V[0])} + ${num(SPR.V[1])} = ${SP.emf}\\ \\text{V}$, the battery.`,
      ],
    },
    {
      id: 'series-voltage',
      kind: 'try',
      title: 'Who takes the voltage?',
      say: 'A ranking question about series capacitors.',
      prompt: `A $${uF(PAIR.C1)}\\ \\mu\\text{F}$ and a $${uF(PAIR.C2)}\\ \\mu\\text{F}$ capacitor are in **series** across 12 V. Which has the larger voltage across it?`,
      answer: { type: 'choice', value: 'small' },
      choices: [
        { id: 'small', label: `The $${uF(PAIR.C1)}\\ \\mu\\text{F}$ one`, why: `Right: same charge $${uC(SER.Q[0])}\\ \\mu\\text{C}$ on both, and $V = Q/C$, so the smaller C takes $${num(SER.V[0])}\\ \\text{V}$ against $${num(SER.V[1])}\\ \\text{V}$.` },
        { id: 'big', label: `The $${uF(PAIR.C2)}\\ \\mu\\text{F}$ one`, why: 'That is the resistor instinct (bigger R, bigger share). For capacitors in series, $V = Q/C$ with equal Q: bigger C, smaller V.' },
        { id: 'equal', label: 'Equal: 6 V each', why: 'Equal voltage is the parallel rule. In series the charge is shared equally, not the voltage.' },
        { id: 'depends', label: 'It depends on which one is nearer the + terminal', why: 'Order in a series chain does not matter: both carry the same charge wherever they sit.' },
      ],
      hint: 'In series, which quantity is the same for both? Then use $V = Q/C$.',
      solution: [
        `In series both carry the same charge: $Q = C_{\\text{eq}}\\mathcal{E} = (${uF(SER.Ceq)}\\ \\mu\\text{F})(12\\ \\text{V}) = ${uC(SER.Q[0])}\\ \\mu\\text{C}$.`,
        `$V_1 = ${uC(SER.Q[0])}/${uF(PAIR.C1)} = ${num(SER.V[0])}\\ \\text{V}$ and $V_2 = ${uC(SER.Q[0])}/${uF(PAIR.C2)} = ${num(SER.V[1])}\\ \\text{V}$; they add to 12 V.`,
        'The smaller capacitor takes the larger share of the voltage: the opposite of resistors in series.',
      ],
    },
    {
      id: 'series-ceq',
      kind: 'try',
      title: 'Series combination',
      say: 'One more combination trap.',
      prompt: 'A $4\\ \\mu\\text{F}$ and a $12\\ \\mu\\text{F}$ capacitor are connected **in series**. What is the equivalent capacitance?',
      answer: { type: 'choice', value: 'three' },
      choices: [
        { id: 'three', label: `$${uF(SER412)}\\ \\mu\\text{F}$`, why: `Right: $1/C_{\\text{eq}} = 1/4 + 1/12 = 1/${uF(SER412)}$, smaller than the smaller capacitor.` },
        { id: 'sixteen', label: `$${uF(PAR412)}\\ \\mu\\text{F}$`, why: 'Adding directly is the parallel rule (and the resistor series rule). Series capacitors add reciprocals.' },
        { id: 'eight', label: '$8\\ \\mu\\text{F}$', why: 'The average is not a combination rule; series must come out below 4 μF.' },
        { id: 'third', label: '$1/3\\ \\mu\\text{F}$', why: 'That is $1/C_{\\text{eq}}$. Flip it at the end: $C_{\\text{eq}} = 3\\ \\mu\\text{F}$.' },
      ],
      hint: 'Add reciprocals, then flip. The answer must be below the smaller capacitor.',
      solution: [
        '$\\dfrac{1}{C_{\\text{eq}}} = \\dfrac{1}{4} + \\dfrac{1}{12} = \\dfrac{3 + 1}{12} = \\dfrac{1}{3}$ (in 1/μF).',
        `$C_{\\text{eq}} = ${uF(SER412)}\\ \\mu\\text{F}$, below the smallest, as series always is. In parallel they would make $${uF(PAR412)}\\ \\mu\\text{F}$.`,
        `Check with product over sum: $\\dfrac{4 \\times 12}{4 + 12} = \\dfrac{48}{16} = ${uF(SER412)}\\ \\mu\\text{F}$. Why reciprocals: in series the charges are equal and the voltages add, $Q/C_{\\text{eq}} = Q/C_1 + Q/C_2$.`,
      ],
    },
    {
      id: 'pair-blanks',
      kind: 'blanks',
      title: 'Three and six microfarads',
      say: 'Fill in the numbers for a series and a parallel pair.',
      prompt: `$C_1 = ${uF(B.C1)}\\ \\mu\\text{F}$ and $C_2 = ${uF(B.C2)}\\ \\mu\\text{F}$ on a $${B.emf}\\ \\text{V}$ battery. Capacitances in μF, charges in μC, voltages in V.`,
      lines: [
        [{ tex: '\\text{parallel: } C_{\\text{eq}} = \\blank{cp}', blanks: { cp: { answer: { type: 'number', value: Number(uF(BP.Ceq)) }, hint: 'Parallel plates act like one bigger plate: capacitances add.' } } }],
        [{ tex: '\\text{series: } C_{\\text{eq}} = \\blank{cs}', blanks: { cs: { answer: { type: 'number', value: Number(uF(BS.Ceq)) }, hint: 'Series: add the reciprocals, then flip. The result is below the smaller one.' } } }],
        [{ tex: `\\text{series: } Q = C_{\\text{eq}}\\cdot ${B.emf} = \\blank{q}`, blanks: { q: { answer: { type: 'number', value: Number(uC(BS.Q[0])) }, hint: 'μF times V gives μC.' } } }],
        [{ tex: '\\text{series: } V_1 = \\blank{v1},\\quad V_2 = \\blank{v2}', blanks: { v1: { answer: { type: 'number', value: Number(num(BS.V[0])) }, hint: 'Each carries the full series charge: $V = Q/C$.' }, v2: { answer: { type: 'number', value: Number(num(BS.V[1])) }, hint: 'The two voltages add to 12 V.' } } }],
      ],
      solution: [
        'Parallel capacitors share the voltage and their charges add, so the capacitances add. Series capacitors carry the same charge and their voltages add, so the reciprocals add.',
        `Parallel: $C_{\\text{eq}} = 3 + 6 = ${uF(BP.Ceq)}\\ \\mu\\text{F}$.`,
        `Series: $1/C_{\\text{eq}} = 1/3 + 1/6 = 1/2$, so $C_{\\text{eq}} = ${uF(BS.Ceq)}\\ \\mu\\text{F}$, and $Q = (${uF(BS.Ceq)})(12) = ${uC(BS.Q[0])}\\ \\mu\\text{C}$ on each.`,
        `$V_1 = ${uC(BS.Q[0])}/3 = ${num(BS.V[0])}\\ \\text{V}$, $V_2 = ${uC(BS.Q[0])}/6 = ${num(BS.V[1])}\\ \\text{V}$; together 12 V, and the smaller capacitor takes the larger share.`,
      ],
    },
    {
      id: 'plate-workout',
      kind: 'workout',
      title: 'Energy on a plate capacitor',
      say: 'A numeric problem: from geometry to stored energy, every line.',
      ...plateItem({ Acm2: 150, dmm: 0.5, V: 12 }),
      rubric: ['Converted the area to m² and the gap to m.', 'Computed $C = \\varepsilon_0 A/d$ in farads.', 'Used $U = \\tfrac12 CV^2$ (V fixed by the battery) and gave the answer in nJ.'],
      generate(rand) {
        return plateItem({ Acm2: rand.int(5, 40) * 10, dmm: rand.pick([0.5, 1, 1.5, 2, 2.5]), V: rand.int(3, 24) });
      },
    },
    {
      id: 'network-workout',
      kind: 'workout',
      title: 'Charge in a series-parallel network',
      say: 'Now a network: find the charge on one capacitor.',
      ...networkItem({ c1: 6, c2: 1, c3: 2, emf: 12 }),
      rubric: ['Combined the parallel pair by adding.', 'Combined with $C_1$ by reciprocals and found $Q_1 = C_{\\text{eq}}\\mathcal{E}$.', 'Found the pair voltage $Q_1/C_{23}$ and $Q_3 = C_3 V_{23}$ in μC.'],
      generate(rand) {
        return networkItem({ c1: rand.int(1, 9), c2: rand.int(1, 6), c3: rand.int(1, 6), emf: rand.pick([6, 9, 12, 18, 24]) });
      },
    },
    {
      id: 'derive-energy',
      kind: 'workout',
      title: 'Where the one half comes from',
      say: 'Derive the energy formula by charging the capacitor bit by bit.',
      prompt: 'A capacitor $C$ is charged from $0$ to $Q$. Moving a small charge $dq$ across when the plates already hold $q$ takes work $dW = V(q)\\,dq$. Derive $U = \\dfrac{Q^2}{2C}$, then show it equals $\\tfrac12 CV^2$ and $\\tfrac12 QV$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Charge it in small steps. Partway through, with charge $q$ already on the plates, what is the voltage $V(q)$ you push the next $dq$ across?',
        'While charging, $V(q) = q/C$: it grows from 0 as the charge builds. Add up $dW$ from $q = 0$ to $q = Q$.',
        'The integral is $\\dfrac{1}{C}\\displaystyle\\int_0^Q q\\,dq = \\dfrac{Q^2}{2C}$. For the other forms, replace $Q$ by $CV$, then one factor $CV$ back by $Q$.',
      ],
      solution: [
        'At an intermediate charge $q$ the voltage is $V(q) = q/C$, so moving $dq$ across costs $dW = \\dfrac{q}{C}\\,dq$.',
        'Total work: $U = \\displaystyle\\int_0^Q \\frac{q}{C}\\,dq = \\frac{1}{C}\\cdot\\frac{Q^2}{2} = \\frac{Q^2}{2C}$.',
        'With $Q = CV$: $\\dfrac{(CV)^2}{2C} = \\tfrac12 CV^2$, and $\\dfrac{Q\\cdot CV}{2C} = \\tfrac12 QV$.',
        `The $\\tfrac12$ is the average voltage $V/2$ during charging: the area of the triangle under the $V$-against-$q$ line. Example: the worked-example plates at 10 V hold $\\tfrac12(${pF(EX.C)}\\ \\text{pF})(10\\ \\text{V})^2 = ${nJ(EX.U)}\\ \\text{nJ}$.`,
      ],
      rubric: ['Wrote $V(q) = q/C$ for the voltage partway through charging.', 'Integrated $dW = (q/C)\\,dq$ from 0 to Q to get $Q^2/2C$.', 'Used $Q = CV$ to reach both other forms.'],
    },
    {
      id: 'explain-pull',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the pull-apart experiment in your own words.',
      prompt: 'Explain why pulling the plates of a capacitor apart lowers its stored energy when it is connected to a battery but raises it when it is isolated, and say where the energy goes or comes from in each case.',
      points: [
        '$C = \\varepsilon_0 A/d$ falls as the gap grows, in both cases.',
        'Connected: V is fixed, so Q = CV falls and $U = \\tfrac12 CV^2$ falls with C; charge is pushed back into the battery.',
        'Isolated: Q is fixed, the field $\\sigma/\\varepsilon_0$ is unchanged, V = Ed grows, and $U = Q^2/2C$ grows.',
        'The plates attract, so you do positive work pulling them in both cases; isolated, that work becomes field energy filling a larger volume, connected, it and the field energy go into recharging the battery.',
      ],
    },
  ],
};
