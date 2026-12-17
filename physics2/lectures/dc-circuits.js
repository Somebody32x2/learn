import { C } from '../../lectern/src/core/stage.js';
import {
  bulbCircuit, ladder, LADDER, twoLoop, TWO_LOOP, twoLoopCramer, bulbPair, parallelR, solveCircuit,
} from '../model/circuits.js';
import { num, glowOf, circuit, seriesCircuit, parallelCircuit, twoLoopCircuit, currentArrow, loopArrow, flow, resistor, meter, wire } from '../lib/circuits.js';

// ---------------------------------------------------------------- data (every number from the model)

const BULB = { emf: 12, Rb: 12 };
const ALONE = bulbCircuit('alone', BULB);
const SER = bulbCircuit('series', BULB);
const PAR = bulbCircuit('parallel', BULB);
const MIX_OPEN = bulbCircuit('mixed', { ...BULB, closed: false });
const MIX_SHUT = bulbCircuit('mixed', { ...BULB, closed: true });
const PMAX = ALONE.P.A;

const LD = ladder();
const I_LD = LADDER.emf / LD.Req;

const TL = twoLoop();
const TC = twoLoopCramer();

const QUIZ_LOOP = { emf1: 24, emf2: 9, R1: 3, R2: 3, R3: 4 };
const QL = twoLoop(QUIZ_LOOP);
const QC = twoLoopCramer(QUIZ_LOOP);

const BRIGHTEST = `bulb${['A', 'B', 'C'].reduce((m, k) => (MIX_SHUT.P[k] > MIX_SHUT.P[m] ? k : m), 'A')}`;

// unequal bulbs: 6 ohm and 12 ohm on 12 V
const PAIR = bulbPair(12, 6, 12);
const SER_BRIGHT = PAIR.series.A > PAIR.series.B ? 'six' : 'twelve';
const PAR_BRIGHT = PAIR.parallel.A > PAIR.parallel.B ? 'six' : 'twelve';
const PAIR_ANSWER = `${SER_BRIGHT}-${PAR_BRIGHT}`;

// 4 ohm in parallel with 12 ohm
const R_PAR = parallelR([4, 12]);
const PAR_CHOICES = [
  { id: 'r3', v: R_PAR, label: `$${num(R_PAR)}\\,\\Omega$` },
  { id: 'r4', v: 4, label: '$4\\,\\Omega$' },
  { id: 'r8', v: 8, label: '$8\\,\\Omega$' },
  { id: 'r16', v: 16, label: '$16\\,\\Omega$' },
];
const PAR_ANSWER = PAR_CHOICES.find((c) => Math.abs(c.v - R_PAR) < 1e-9).id;

// an (almost ideal) voltmeter wired in series with a bulb by mistake
const R_VM = 1e7;
const VM = solveCircuit({
  nodes: 3,
  elements: [
    { id: 'bat', type: 'V', a: 0, b: 1, emf: 12 },
    { id: 'V', type: 'R', a: 1, b: 2, R: R_VM },
    { id: 'bulb', type: 'R', a: 2, b: 0, R: 12 },
  ],
});
const VM_READ = VM.drop.V;
const VM_I = VM.I.bulb;

// blanks ladder
const LADDER2 = { emf: 24, R1: 2, R2: 6, R3: 6, R4: 4 };
const LD2 = ladder(LADDER2);
const I_LD2 = LADDER2.emf / LD2.Req;

const tolOf = (v) => Math.max(0.01, Math.round(Math.abs(v) * 0.015 * 1000) / 1000);
const W = (v) => `${num(v)}\\,\\text{W}`;
const A = (v) => `${num(v)}\\,\\text{A}`;
const OHM = (v) => `${num(v)}\\,\\Omega`;
const V = (v) => `${num(v)}\\,\\text{V}`;

// ---------------------------------------------------------------- figure helpers

const bat = (lab, side = 'left') => ({ id: 'bat', kind: 'bat', label: lab, side });
const bulbEl = (id, P, o = {}) => ({ id, kind: 'bulb', label: id, glow: P == null ? 0 : glowOf(P, PMAX), ...o });

/** Small bulb panel (alone / series / parallel) centered at cx. */
function bulbPanel(s, mode, cx, { visible = false } = {}) {
  const r = bulbCircuit(mode, BULB);
  const left = cx - 110;
  const right = cx + 110;
  const geo = { top: 170, bottom: 380, visible };
  if (mode === 'parallel') {
    return parallelCircuit(s, { left, right, source: { id: 'bat', kind: 'bat' }, branches: [[bulbEl('A', r.P.A, { r: 17 })], [bulbEl('B', r.P.B, { r: 17 })]], ...geo });
  }
  const items = mode === 'alone' ? [bulbEl('A', r.P.A, { side: 'above', r: 17 })] : [bulbEl('A', r.P.A, { r: 17 }), bulbEl('B', r.P.B, { r: 17 })];
  return seriesCircuit(s, { left, right, source: { id: 'bat', kind: 'bat' }, items, ...geo });
}

/** The A + (B || C) circuit with a switch in C's branch. */
function mixedCircuit(s, { closed = true, glow = true, k = 1, labelSize = 32, visible = true } = {}) {
  const r = closed ? MIX_SHUT : MIX_OPEN;
  const g = (id) => (glow ? r.P[id] : null);
  return circuit(s, {
    xs: [150, 480, 810],
    top: 150,
    bottom: 470,
    k,
    labelSize,
    visible,
    cols: [[bat('12\\,\\text{V}', 'right')], [bulbEl('B', g('B'))], [{ id: 'S', kind: 'switch', label: 'S', closed }, bulbEl('C', g('C'))]],
    rails: [[bulbEl('A', g('A'))], []],
  });
}

/** The ladder network: R1 on the top rail, then (R2 + R3) || R4. */
function ladderCircuit(s, visible) {
  return parallelCircuit(s, {
    left: 140,
    right: 620,
    top: 110,
    bottom: 360,
    visible,
    source: bat(`${LADDER.emf}\\,\\text{V}`, 'right'),
    first: [{ id: 'R1', kind: 'R', label: `R_1 = ${OHM(LADDER.R1)}` }],
    branches: [
      [{ id: 'R2', kind: 'R', label: `R_2 = ${OHM(LADDER.R2)}` }, { id: 'R3', kind: 'R', label: `R_3 = ${OHM(LADDER.R3)}` }],
      [{ id: 'R4', kind: 'R', label: `R_4 = ${OHM(LADDER.R4)}` }],
    ],
  });
}

/** The two-loop circuit of the chapter. */
const TX = [150, 480, 810];
const TTOP = 135;
const TBOT = 330;
function twoCircuit(s, visible) {
  const { emf1, emf2, R1, R2, R3 } = TWO_LOOP;
  return twoLoopCircuit(s, {
    xs: TX,
    top: TTOP,
    bottom: TBOT,
    visible,
    cols: [
      [{ id: 'e1', kind: 'bat', label: V(emf1), side: 'right' }],
      [{ id: 'R3', kind: 'R', label: `R_3 = ${OHM(R3)}` }],
      [{ id: 'e2', kind: 'bat', label: V(emf2), side: 'left' }],
    ],
    rails: [[{ id: 'R1', kind: 'R', label: `R_1 = ${OHM(R1)}`, side: 'below' }], [{ id: 'R2', kind: 'R', label: `R_2 = ${OHM(R2)}`, side: 'below' }]],
  });
}
function twoArrows(s, visible) {
  const mk = (pt, dir, tex, side) => {
    const a = currentArrow(s, pt, dir, { label: tex, side, visible });
    if (visible) a.label?.show();
    return a;
  };
  return {
    i1: mk([315, TTOP - 36], 'right', 'I_1'),
    i2: mk([645, TTOP - 36], 'left', 'I_2'),
    i3: mk([452, 220], 'down', 'I_3', 'left'),
  };
}
const TWO_EQ = [
  'I_1 + I_2 = I_3',
  `+${TWO_LOOP.emf1} - ${TWO_LOOP.R1}I_1 - ${TWO_LOOP.R3}I_3 = 0`,
  `+${TWO_LOOP.emf2} - ${TWO_LOOP.R2}I_2 - ${TWO_LOOP.R3}I_3 = 0`,
];
const eqLines = (s, lines, { x = 480, y0 = 405, gap = 50, size = 34, color = C.ink, visible = false } = {}) =>
  lines.map((t, i) => s.tex(t, { x, y: y0 + i * gap, size, color, visible }));

// ---------------------------------------------------------------- interlude items

function ladderItem(p) {
  const L = ladder(p);
  const I = p.emf / L.Req;
  const Vpar = p.emf - I * p.R1;
  const I4 = L.I.R4;
  return {
    prompt: `A battery of emf $\\mathcal{E} = ${p.emf}\\ \\text{V}$ drives $R_1 = ${p.R1}\\ \\Omega$ in series with a parallel block: on one side $R_2 = ${p.R2}\\ \\Omega$ and $R_3 = ${p.R3}\\ \\Omega$ in series, on the other $R_4 = ${p.R4}\\ \\Omega$ (the ladder from the lecture, new values). Find the current through $R_4$, in A.`,
    answer: { type: 'number', value: I4, tol: tolOf(I4) },
    hints: [
      'Collapse, then unfold. Reduce first: $R_2$ and $R_3$ are in series, that pair is in parallel with $R_4$, and the block is in series with $R_1$.',
      `Battery current $I = \\mathcal{E}/R_{\\text{eq}}$; subtract $IR_1$ from ${p.emf} V to get the voltage across the parallel block.`,
      `You should find $R_{\\text{eq}} = ${OHM(L.Req)}$ and $I = ${A(I)}$. The parallel block then has $${V(Vpar)}$ across it; what does $R_4$ carry?`,
    ],
    solution: [
      'The picture: $R_2$ and $R_3$ lie on one path (same current); that path and $R_4$ join the same two nodes (same voltage); $R_1$ carries the whole battery current.',
      `Series: $R_{23} = R_2 + R_3 = ${p.R2} + ${p.R3} = ${OHM(L.R23)}$.`,
      `Parallel: $R_{234} = \\dfrac{R_{23}R_4}{R_{23} + R_4} = \\dfrac{${num(L.R23)} \\cdot ${p.R4}}{${num(L.R23)} + ${p.R4}} = ${OHM(L.R234)}$.`,
      `Series again: $R_{\\text{eq}} = R_1 + R_{234} = ${p.R1} + ${num(L.R234)} = ${OHM(L.Req)}$, so $I = \\dfrac{${p.emf}\\ \\text{V}}{${num(L.Req)}\\ \\Omega} = ${A(I)}$.`,
      `Unfold: $V_\\parallel = \\mathcal{E} - IR_1 = ${p.emf} - ${num(I)} \\cdot ${p.R1} = ${V(Vpar)}$, so $I_4 = \\dfrac{V_\\parallel}{R_4} = \\dfrac{${num(Vpar)}}{${p.R4}} = ${A(I4)}$.`,
      `Check: $I_{23} = ${num(Vpar)}/${num(L.R23)} = ${A(L.I.R2)}$, and $${num(L.I.R2)} + ${num(I4)} = ${num(I)}$ A, the battery current.`,
    ],
  };
}

function twoLoopItem(p) {
  const c = twoLoopCramer(p);
  const I3 = twoLoop(p).I3;
  return {
    prompt: `The two-loop circuit from the lecture with new values: $\\mathcal{E}_1 = ${p.emf1}\\ \\text{V}$ (left branch, with $R_1 = ${p.R1}\\ \\Omega$), $\\mathcal{E}_2 = ${p.emf2}\\ \\text{V}$ (right branch, with $R_2 = ${p.R2}\\ \\Omega$), both with $+$ up, and $R_3 = ${p.R3}\\ \\Omega$ in the middle. Find $I_3$, the current down through $R_3$, in A (negative if it flows up).`,
    answer: { type: 'number', value: I3, tol: tolOf(I3) },
    hints: [
      'Two batteries in different branches: nothing is purely series or parallel, so use Kirchhoff. Guess $I_1$ up the left branch, $I_2$ up the right, $I_3$ down the middle; the junction rule gives $I_3 = I_1 + I_2$.',
      'Write each loop walking with the guessed currents (each battery $-\\to+$ is $+\\mathcal{E}$, each resistor along its current is $-IR$), substitute $I_3 = I_1 + I_2$, and solve the 2 × 2 system.',
      `You should reach $${c.a}I_1 + ${c.b}I_2 = ${p.emf1}$ and $${c.b}I_1 + ${c.c}I_2 = ${p.emf2}$. Eliminate one unknown (or use Cramer's rule, $D = ${c.D}$).`,
    ],
    solution: [
      'The picture: three branches between the top junction and the bottom wire. Reduction fails (two sources), so: label currents, one junction equation, two loop equations.',
      `Junction: $I_3 = I_1 + I_2$. Left loop: $${p.emf1} - ${p.R1}I_1 - ${p.R3}I_3 = 0$. Right loop: $${p.emf2} - ${p.R2}I_2 - ${p.R3}I_3 = 0$.`,
      `Substitute: $${c.a}I_1 + ${c.b}I_2 = ${p.emf1}$ and $${c.b}I_1 + ${c.c}I_2 = ${p.emf2}$.`,
      `Cramer: $D = ${c.a} \\cdot ${c.c} - ${c.b}^2 = ${c.D}$, $I_1 = \\dfrac{${p.emf1} \\cdot ${c.c} - ${c.b} \\cdot ${p.emf2}}{${c.D}} = ${A(c.I1)}$, $I_2 = \\dfrac{${c.a} \\cdot ${p.emf2} - ${c.b} \\cdot ${p.emf1}}{${c.D}} = ${A(c.I2)}$.`,
      `So $I_3 = I_1 + I_2 = ${num(c.I1)} + (${num(c.I2)}) = ${A(I3)}$.${c.I2 < 0 ? ' $I_2$ is negative: that current really flows down through $\\mathcal{E}_2$, charging it.' : ''}${c.I1 < 0 ? ' $I_1$ is negative: that current really flows down through $\\mathcal{E}_1$, charging it.' : ''}`,
      `Check: the top junction sits $I_3R_3 = ${V(I3 * p.R3)}$ above the bottom wire, and walking up the left branch gives the same: $${p.emf1} - (${num(c.I1)})(${p.R1}) = ${V(p.emf1 - c.I1 * p.R1)}$.`,
    ],
  };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'dc-circuits',
  title: 'DC circuits',
  goals: [
    'Tell series from parallel and combine resistors into an equivalent resistance.',
    'Predict bulb brightness from power, $P = I^2R = V^2/R$.',
    'Reduce a network step by step, then unfold it to get every branch.',
    'Solve multi-loop circuits with Kirchhoff\u2019s junction and loop rules, and read negative currents.',
    'Wire ammeters in series and voltmeters in parallel.',
  ],
  beats: [
    // ------------------------------------------------ series and parallel
    {
      id: 'series-parallel',
      title: 'Series and parallel',
      scene(s) {
        const ser = seriesCircuit(s, {
          left: 120, right: 420, top: 170, bottom: 400, visible: false,
          source: bat('\\mathcal{E}'),
          items: [{ id: 'R1', kind: 'R', label: 'R_1', side: 'below' }, { id: 'R2', kind: 'R', label: 'R_2', side: 'below' }],
        });
        const par = parallelCircuit(s, {
          left: 540, right: 840, top: 170, bottom: 400, visible: false,
          source: { id: 'bat', kind: 'bat' },
          branches: [[{ id: 'R1', kind: 'R', label: 'R_1' }], [{ id: 'R2', kind: 'R', label: 'R_2' }]],
        });
        const tSer = s.tex('\\text{series}', { x: 270, y: 52, size: 38, visible: false });
        const tPar = s.tex('\\text{parallel}', { x: 690, y: 52, size: 38, visible: false });
        const serI = [currentArrow(s, [195, 135], 'right', { label: 'I', visible: false }), currentArrow(s, [345, 135], 'right', { label: 'I', visible: false })];
        const serTxt = eqLines(s, ['\\text{same } I', 'V_1 + V_2 = \\mathcal{E}'], { x: 270, y0: 470, gap: 55, size: 32 });
        const parI = [
          currentArrow(s, [580, 135], 'right', { label: 'I', visible: false }),
          currentArrow(s, [690, 362], 'down', { label: 'I_1', visible: false }),
          currentArrow(s, [840, 362], 'down', { label: 'I_2', visible: false }),
        ];
        const parTxt = eqLines(s, ['\\text{same } V', 'I = I_1 + I_2'], { x: 690, y0: 470, gap: 55, size: 32 });
        return { ser, par, tSer, tPar, serI, serTxt, parI, parTxt };
      },
      steps: [
        {
          say: 'A circuit is a network of batteries and resistors, joined by wires. Solving it means finding the current in every branch, and the voltage across every element.',
          do: (s, o) => s.all(o.ser.draw({ duration: 1400 }), o.par.draw({ duration: 1400 })),
        },
        { say: 'Two arrangements cover most simple circuits.', do: (s, o) => s.all(o.tSer.write(), o.tPar.write()) },
        {
          say: 'In series, elements sit one after another on a single path: the same current flows through each, and their voltages add up.',
          do: async (s, o) => {
            await s.all(o.serI.map((a) => a.draw()));
            await s.stagger(o.serTxt.map((t) => () => t.fadeIn({ shift: [0, 8] })), 900);
          },
        },
        {
          say: 'In parallel, elements connect across the same two points: they share the same voltage, and their currents add up.',
          do: async (s, o) => {
            await s.all(o.par.nodes.map((d) => d.flash({ color: C.yellow })));
            await s.all(o.parI.map((a) => a.draw()));
            await s.stagger(o.parTxt.map((t) => () => t.fadeIn({ shift: [0, 8] })), 900);
          },
        },
      ],
    },
    {
      id: 'equivalent',
      title: 'Equivalent resistance',
      scene(s) {
        const eqS = s.tex('R_{\\text{series}} = R_1 + R_2 + \\cdots', { x: 480, y: 95, size: 46, visible: false });
        const noteS = s.tex('\\text{a longer path: bigger than any one piece}', { x: 480, y: 160, size: 30, color: C.muted, visible: false });
        const eqP = s.tex('\\dfrac{1}{R_{\\text{parallel}}} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2} + \\cdots', { x: 480, y: 290, size: 46, visible: false });
        const noteP = s.tex('\\text{more lanes: smaller than the smallest branch}', { x: 480, y: 385, size: 30, color: C.muted, visible: false });
        const ex = s.tex('R \\parallel R = \\tfrac{1}{2}R', { x: 480, y: 485, size: 42, color: C.green, visible: false });
        return { eqS, noteS, eqP, noteP, ex };
      },
      steps: [
        { say: 'So in series, resistances simply add.', do: (s, o) => o.eqS.write() },
        { say: 'Series makes the path longer, so the total is bigger than any one piece.', do: (s, o) => o.noteS.fadeIn() },
        {
          say: 'In parallel, it\'s the reciprocals that add: $\\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2}${one over R equals one over R one, plus one over R two}.',
          do: (s, o) => o.eqP.write(),
        },
        { say: 'Parallel adds lanes, so the total is smaller than the smallest branch.', do: (s, o) => o.noteP.fadeIn() },
        { say: 'Two equal resistors in parallel give half of one.', do: (s, o) => o.ex.write() },
      ],
    },
    {
      id: 'bulb-power',
      title: 'Bulbs are resistors',
      scene(s) {
        const c = seriesCircuit(s, {
          left: 200, right: 520, top: 180, bottom: 430, visible: false,
          source: bat('12\\,\\text{V}'),
          items: [{ id: 'A', kind: 'bulb', label: 'A', glow: 0 }],
        });
        const eq = s.tex('P = I^2R = \\dfrac{V^2}{R}', { x: 740, y: 230, size: 44, visible: false });
        const rank = s.tex('\\text{same } R:\\ \\text{more } I \\Rightarrow \\text{brighter}', { x: 700, y: 330, size: 32, color: C.muted, visible: false });
        const ideal = s.tex('\\text{ideal: always } 12\\,\\text{V}', { x: 740, y: 420, size: 32, color: C.muted, visible: false });
        return { c, eq, rank, ideal };
      },
      steps: [
        { say: 'Light bulbs make all this visible.', do: (s, o) => o.c.draw() },
        {
          say: 'Treat each bulb as a resistor; its brightness is the power it dissipates, $I^2R${I squared R}, or $V^2/R${V squared over R}.',
          do: async (s, o) => { await o.eq.write(); await o.c.parts.A.glow(1); },
        },
        {
          say: 'With identical bulbs, brightness ranks the same as the current through each one. The battery here is ideal: $12\\,\\text{V}${twelve volts}, no matter what you connect.',
          do: async (s, o) => { await o.rank.fadeIn(); await s.all(o.ideal.fadeIn(), o.c.labels.bat.indicate()); },
        },
      ],
    },
    {
      id: 'second-bulb',
      title: 'A second bulb',
      scene(s) {
        const head = s.tex('12\\,\\text{V},\\ \\text{identical } 12\\,\\Omega\\ \\text{bulbs}', { x: 480, y: 54, size: 32, color: C.muted });
        const panels = [bulbPanel(s, 'alone', 170, { visible: true }), bulbPanel(s, 'series', 480), bulbPanel(s, 'parallel', 740)];
        const pw = [
          s.tex(`${W(ALONE.P.A)}`, { x: 170, y: 440, size: 32 }),
          s.tex(`${W(SER.P.A)}\\ \\text{each}`, { x: 480, y: 440, size: 32, visible: false }),
          s.tex(`${W(PAR.P.A)}\\ \\text{each}`, { x: 740, y: 440, size: 32, visible: false }),
        ];
        const cur = [
          s.tex(`I = ${A(ALONE.Itotal)}`, { x: 170, y: 500, size: 32, color: C.teal, visible: false }),
          s.tex(`I = ${A(SER.Itotal)}`, { x: 480, y: 500, size: 32, color: C.teal, visible: false }),
          s.tex(`I = ${A(PAR.Itotal)}`, { x: 740, y: 500, size: 32, color: C.teal, visible: false }),
        ];
        return { head, panels, pw, cur };
      },
      steps: [
        {
          say: 'Adding a second bulb in series doubles the resistance and halves the current, so each bulb gets a quarter of the power: $3\\,\\text{W}${three watts} instead of twelve.',
          do: async (s, o) => { await o.panels[1].draw(); await o.pw[1].fadeIn(); },
        },
        {
          say: 'Adding it in parallel leaves the first bulb exactly as bright, because it still has the full twelve volts across it.',
          do: async (s, o) => { await o.panels[2].draw(); await o.pw[2].fadeIn(); },
        },
        {
          say: 'The battery just supplies twice the current, two amps, and twice the power.',
          do: async (s, o) => {
            await s.stagger(o.cur.map((t) => () => t.fadeIn()), 400);
            await s.surround(o.cur[2], { color: C.yellow, pad: 10 }).draw();
          },
        },
        { say: 'That\'s how the outlets in your house are wired.', do: (s, o) => o.panels[2].parts.B.indicate() },
      ],
    },
    {
      id: 'shares',
      title: 'Current or voltage?',
      scene(s) {
        const tSer = s.tex('\\text{series}', { x: 260, y: 110, size: 42, visible: false });
        const tPar = s.tex('\\text{parallel}', { x: 700, y: 110, size: 42, visible: false });
        const ser = eqLines(s, ['\\text{same } I', 'V\\ \\text{splits}'], { x: 260, y0: 210, gap: 70, size: 36 });
        const par = eqLines(s, ['\\text{same } V', 'I\\ \\text{splits}'], { x: 700, y0: 210, gap: 70, size: 36 });
        const rule = s.tex('\\text{decide which first, then add } R \\text{ or } 1/R', { x: 480, y: 450, size: 34, color: C.green, visible: false });
        return { tSer, tPar, ser, par, rule };
      },
      steps: [
        { say: 'So: series shares current, parallel shares voltage.', do: (s, o) => s.all(o.tSer.write(), o.tPar.write()) },
        { say: 'Elements on one path carry the same current, and split the voltage.', do: (s, o) => s.stagger(o.ser.map((t) => () => t.fadeIn({ shift: [0, 8] })), 700) },
        { say: 'Elements across the same two points have the same voltage, and split the current.', do: (s, o) => s.stagger(o.par.map((t) => () => t.fadeIn({ shift: [0, 8] })), 700) },
        {
          say: 'Every reduction step starts by deciding which one you\'re looking at. Only then do you add R, or one over R.',
          do: async (s, o) => { await o.rule.write(); await s.surround(o.rule, { color: C.yellow, pad: 12 }).draw(); },
        },
      ],
    },
    {
      id: 'add-parallel',
      kind: 'try',
      title: 'One more bulb in parallel',
      say: 'A quick check on the house wiring idea.',
      prompt: 'One 12 Ω bulb glows on an ideal 12 V battery. You connect an identical second bulb **in parallel** with it. What happens to the first bulb?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'It stays exactly as bright', why: `Right: it still has the full 12 V across it, so it still draws ${A(PAR.I.A)} and dissipates ${W(PAR.P.A)}; the battery supplies the extra current.` },
        { id: 'half', label: 'It gets dimmer: the two bulbs share the current', why: 'That is the series picture. In parallel each bulb has its own path across the battery; the total current doubles instead of being split.' },
        { id: 'quarter', label: 'It drops to a quarter of its power', why: `A quarter (${W(SER.P.A)}) is what happens in **series**, where the current halves.` },
        { id: 'brighter', label: 'It gets brighter: the total resistance went down', why: 'The total resistance does go down, but that raises the **battery** current, not the voltage across the first bulb, which stays 12 V.' },
      ],
      hint: 'What is the voltage across the first bulb before and after?',
      solution: [
        'Parallel elements share the same voltage. With an ideal battery that voltage is 12 V whether one bulb or two are connected.',
        `So the first bulb still draws $I = V/R = 12/12 = ${A(PAR.I.A)}$ and dissipates $V^2/R = ${W(PAR.P.A)}$, exactly as before.`,
        `What changes is the battery: it now supplies $${A(PAR.Itotal)}$ and $${W(PAR.P.A + PAR.P.B)}$ in total.`,
      ],
    },
    {
      id: 'brightest',
      kind: 'try',
      title: 'The brightest bulb',
      say: 'Now three bulbs, mixed: which one is brightest?',
      prompt: 'Three identical bulbs on a 12 V battery: A in series with the parallel pair B, C (switch S closed). Which bulb is the **brightest**?',
      figure(s) {
        mixedCircuit(s, { closed: true, glow: false, k: 1.3, labelSize: 52 });
      },
      answer: { type: 'choice', value: BRIGHTEST },
      choices: [
        { id: 'bulbA', label: 'Bulb A', why: `Right: all the current passes through A (${A(MIX_SHUT.I.A)}), then splits between B and C, so A gets 4× their power.` },
        { id: 'bulbB', label: 'Bulb B', why: `B carries only half of A's current (${A(MIX_SHUT.I.B)}), so a quarter of A's power.` },
        { id: 'bulbC', label: 'Bulb C', why: 'C is identical to B and sits beside it, so it is exactly as bright as B, not brighter: it gets half the current that went through A.' },
        { id: 'equal', label: 'All three glow the same', why: 'Identical bulbs glow the same only if they carry the same current. Here the battery current goes through A and then splits in two.' },
      ],
      hint: 'Follow the battery current: which bulb carries all of it?',
      solution: [
        `The pair B ∥ C is $12/2 = 6\\ \\Omega$, so $R_{\\text{eq}} = 12 + 6 = ${OHM(MIX_SHUT.Req)}$ and the battery current is $12/${num(MIX_SHUT.Req)} = ${A(MIX_SHUT.Itotal)}$.`,
        `All of it goes through A; it then splits equally, $${A(MIX_SHUT.I.B)}$ each through B and C.`,
        `Brightness is $P = I^2R$ with the same $R$: A gets $${W(MIX_SHUT.P.A)}$, B and C $${W(MIX_SHUT.P.B)}$ each. Half the current means a quarter of the power.`,
      ],
    },
    {
      id: 'close-switch',
      kind: 'try',
      title: 'Closing the switch',
      say: 'Same circuit, but now the switch starts open. Predict what closing it does.',
      prompt: 'Same circuit, but C\'s switch starts **open**, so A and B are simply in series. You close the switch. What happens?',
      figure(s) {
        mixedCircuit(s, { closed: false, glow: false, k: 1.3, labelSize: 52 });
      },
      answer: { type: 'choice', value: 'a-up-b-down' },
      choices: [
        { id: 'a-up-b-down', label: 'A gets brighter, B gets dimmer', why: `Right: the total resistance drops from ${OHM(MIX_OPEN.Req)} to ${OHM(MIX_SHUT.Req)}, more current flows through A, and A takes a bigger share of the 12 V, leaving less for B.` },
        { id: 'nothing', label: 'Nothing changes for A and B; C has its own branch', why: 'C\'s branch is in parallel with B only, not with the battery, so adding it changes the total resistance and the current through A.' },
        { id: 'both-down', label: 'A and B both get dimmer: the current is shared by more bulbs', why: 'More bulbs in **parallel** lower the resistance, so the battery current goes **up**, and all of it still passes through A.' },
        { id: 'a-same', label: 'A stays the same, B gets dimmer', why: 'A carries the whole battery current, and that current rises when the resistance falls.' },
      ],
      hint: 'Does closing the switch raise or lower the total resistance? Then follow the battery current.',
      solution: [
        `Open: A and B in series, $R_{\\text{eq}} = ${OHM(MIX_OPEN.Req)}$, $I = ${A(MIX_OPEN.Itotal)}$, and each bulb gets $${W(MIX_OPEN.P.A)}$.`,
        `Closed: C in parallel with B, $R_{\\text{eq}} = ${OHM(MIX_SHUT.Req)}$, $I = ${A(MIX_SHUT.Itotal)}$. All of it goes through A: $${W(MIX_OPEN.P.A)} \\to ${W(MIX_SHUT.P.A)}$.`,
        `A now drops $${A(MIX_SHUT.Itotal)} \\cdot 12\\ \\Omega = ${V(MIX_SHUT.Itotal * 12)}$, so the pair has only $${V(12 - MIX_SHUT.Itotal * 12)}$: B goes from $${W(MIX_OPEN.P.B)}$ to $${W(MIX_SHUT.P.B)}$.`,
      ],
    },
    {
      id: 'unequal-bulbs',
      kind: 'try',
      title: 'Unequal bulbs',
      say: 'Here is a ranking trap: two bulbs that are not identical.',
      prompt: 'A 6 Ω bulb and a 12 Ω bulb are connected to an ideal 12 V battery, first in series, then in parallel. Which bulb is brighter in each case?',
      answer: { type: 'choice', value: PAIR_ANSWER },
      choices: [
        { id: 'twelve-six', label: 'Series: the 12 Ω bulb. Parallel: the 6 Ω bulb.', why: `Right: in series both carry the same current, so $P = I^2R$ favors the larger $R$ (${W(PAIR.series.B)} vs ${W(PAIR.series.A)}); in parallel both have 12 V, so $P = V^2/R$ favors the smaller $R$ (${W(PAIR.parallel.A)} vs ${W(PAIR.parallel.B)}).` },
        { id: 'six-six', label: 'The 6 Ω bulb both times: less resistance, more current', why: 'True only in parallel. In series the current is the same in both, so the bigger resistance takes more power.' },
        { id: 'twelve-twelve', label: 'The 12 Ω bulb both times: more resistance, more power', why: 'True only in series. In parallel the voltage is the same, and $V^2/R$ is bigger for the smaller $R$.' },
        { id: 'six-twelve', label: 'Series: the 6 Ω bulb. Parallel: the 12 Ω bulb.', why: 'Backwards on both counts: use $I^2R$ where the current is shared (series) and $V^2/R$ where the voltage is shared (parallel).' },
      ],
      hint: 'Which quantity is the same for both bulbs in each arrangement? Pick the power formula that uses it.',
      solution: [
        `Series: $I = 12/(6 + 12) = ${A(PAIR.series.I)}$ through both. $P = I^2R$: $${W(PAIR.series.A)}$ for 6 Ω, $${W(PAIR.series.B)}$ for 12 Ω. The 12 Ω bulb wins.`,
        `Parallel: 12 V across both. $P = V^2/R$: $${W(PAIR.parallel.A)}$ for 6 Ω, $${W(PAIR.parallel.B)}$ for 12 Ω. The 6 Ω bulb wins.`,
        '"More resistance means brighter" and "less resistance means brighter" are both half-truths: the shared quantity decides.',
      ],
    },
    // ------------------------------------------------ reducing a network
    {
      id: 'reduce-network',
      title: 'Reducing a network',
      scene(s) {
        const c = ladderCircuit(s, false);
        const lines = eqLines(s, [
          `R_{23} = ${LADDER.R2} + ${LADDER.R3} = ${OHM(LD.R23)}`,
          `R_{234} = ${num(LD.R23)} \\parallel ${LADDER.R4} = ${OHM(LD.R234)}`,
        ], { y0: 420, gap: 60, size: 36 });
        return { c, lines };
      },
      steps: [
        {
          say: 'With those rules, many networks collapse to a single resistor. Find a pair that\'s cleanly in series or in parallel, replace it, and repeat. Then work back out to get each branch.',
          do: (s, o) => o.c.draw({ duration: 1400 }),
        },
        {
          say: 'Here\'s a network with four resistors on an eighteen volt battery. To find the battery current, we\'ll replace pieces with single equivalent resistors, one safe step at a time.',
          do: (s, o) => o.c.labels.bat.indicate(),
        },
        {
          say: 'R two and R three are in series: one path, with nothing branching off between them, so they carry the same current. Resistances add: $4 + 8${four plus eight}, $12\\,\\Omega${twelve ohms}.',
          do: async (s, o) => {
            o.box23 = s.surround({ x: 345, y: 90, w: 70, h: 290 }, { color: C.yellow, pad: 0 });
            await o.box23.draw();
            await o.lines[0].write();
          },
        },
        {
          say: 'That twelve ohms and R four are in parallel: both connect the same two points, so they share the same voltage. Reciprocals add, and twelve in parallel with twelve gives six ohms.',
          do: async (s, o) => {
            await s.all(o.box23.fadeOut(), o.c.nodes.map((d) => d.flash({ color: C.yellow })));
            await o.lines[1].write();
          },
        },
        {
          say: 'Smaller than either: a second path makes it easier for current.',
          do: (s, o) => s.surround(o.lines[1], { color: C.green, pad: 10 }).draw(),
        },
      ],
    },
    {
      id: 'reduce-finish',
      title: 'Collapse, then unfold',
      scene(s) {
        const c = ladderCircuit(s, true);
        const old = eqLines(s, [
          `R_{23} = ${LADDER.R2} + ${LADDER.R3} = ${OHM(LD.R23)}`,
          `R_{234} = ${num(LD.R23)} \\parallel ${LADDER.R4} = ${OHM(LD.R234)}`,
        ], { y0: 420, gap: 60, size: 36, visible: true });
        const more = eqLines(s, [
          `R_{\\text{eq}} = ${LADDER.R1} + ${num(LD.R234)} = ${OHM(LD.Req)}`,
          `I = \\dfrac{${LADDER.emf}}{${num(LD.Req)}} = ${A(I_LD)}`,
        ], { x: 700, y0: 420, gap: 75, size: 36 });
        const iBat = currentArrow(s, [470, 392], 'left', { label: A(I_LD), side: 'below', visible: false });
        const left = eqLines(s, [
          `V_1 = ${num(I_LD)} \\cdot ${LADDER.R1} = ${V(LD.drop.R1)}`,
          `V_\\parallel = ${LADDER.emf} - ${num(LD.drop.R1)} = ${V(LD.drop.R4)}`,
          `${num(LD.I.R2)} + ${num(LD.I.R4)} = ${A(LD.I.R1)}\\ \\col{green}{\\checkmark}`,
        ], { x: 250, y0: 420, gap: 60, size: 34 });
        const right = eqLines(s, [
          `I_4 = \\tfrac{${num(LD.drop.R4)}}{${LADDER.R4}} = ${A(LD.I.R4)}`,
          `I_{23} = ${A(LD.I.R2)}:\\ ${V(LD.drop.R2)} + ${V(LD.drop.R3)}`,
        ], { x: 700, y0: 420, gap: 60, size: 34 });
        const i4 = currentArrow(s, [596, 235], 'down', { label: A(LD.I.R4), side: 'left', visible: false });
        const i23 = currentArrow(s, [356, 180], 'down', { label: A(LD.I.R2), side: 'left', visible: false });
        return { c, old, more, iBat, left, right, i4, i23 };
      },
      steps: [
        {
          say: 'Now R one and that six ohms are in series: $3 + 6${three plus six}, $9\\,\\Omega${nine ohms}.',
          do: async (s, o) => {
            await s.all(o.old.map((t) => t.animate({ x: 250 })));
            await o.more[0].write();
          },
        },
        {
          say: 'One resistor left. The current out of the battery is the emf over the total: $18/9${eighteen over nine}, $2\\,\\text{A}${two amps}.',
          do: async (s, o) => { await o.more[1].write(); await o.iBat.draw(); },
        },
        {
          say: 'Now unfold it. R one carries the two amps, so it drops six volts, leaving twelve volts across the parallel part.',
          do: async (s, o) => {
            await s.all([...o.old, ...o.more].map((t) => t.fadeOut()));
            await s.stagger(o.left.slice(0, 2).map((t) => () => t.write()), 1500);
          },
        },
        {
          say: 'R four gets twelve over twelve, one amp. The R two and R three path gets the other amp, and splits its twelve volts into four and eight.',
          do: async (s, o) => {
            await s.all(o.right[0].write(), o.i4.draw());
            await s.all(o.right[1].write(), o.i23.draw());
          },
        },
        { say: 'Check the junction: one plus one is two amps. It works.', do: (s, o) => o.left[2].write() },
      ],
    },
    {
      id: 'ladder-blanks',
      kind: 'blanks',
      title: 'Reduce a ladder',
      say: 'Fill in the reduction for a new ladder, one step at a time.',
      prompt: `Same layout as the lecture's ladder: $\\mathcal{E} = ${LADDER2.emf}\\ \\text{V}$, $R_1 = ${LADDER2.R1}\\ \\Omega$, $R_2 = ${LADDER2.R2}\\ \\Omega$, $R_3 = ${LADDER2.R3}\\ \\Omega$, $R_4 = ${LADDER2.R4}\\ \\Omega$. Give each result in Ω or A.`,
      lines: [
        ['R_{23} = R_2 + R_3 = ', { id: 'r23', answer: { type: 'number', value: LD2.R23 }, hint: 'One path with nothing branching off between them: series resistances add.' }, '\\ \\Omega'],
        ['R_{234} = \\dfrac{R_{23}R_4}{R_{23} + R_4} = ', { id: 'r234', answer: { type: 'number', value: LD2.R234 }, hint: 'Product over sum; it must come out below the smaller of the two.' }, '\\ \\Omega'],
        ['R_{\\text{eq}} = R_1 + R_{234} = ', { id: 'req', answer: { type: 'number', value: LD2.Req }, hint: 'All the battery current passes through $R_1$ and then the block: series again.' }, '\\ \\Omega'],
        ['I = \\mathcal{E}/R_{\\text{eq}} = ', { id: 'i', answer: { type: 'number', value: I_LD2 }, hint: 'The battery sees one resistor, $R_{\\text{eq}}$.' }, '\\ \\text{A}'],
      ],
      solution: [
        'Strategy: find a pair that is cleanly series (one path) or parallel (same two nodes), replace it, repeat until one resistor is left.',
        `$R_{23} = ${LADDER2.R2} + ${LADDER2.R3} = ${OHM(LD2.R23)}$ (series: one path).`,
        `$R_{234} = \\dfrac{${num(LD2.R23)} \\cdot ${LADDER2.R4}}{${num(LD2.R23)} + ${LADDER2.R4}} = ${OHM(LD2.R234)}$ (parallel: smaller than ${LADDER2.R4} Ω).`,
        `$R_{\\text{eq}} = ${LADDER2.R1} + ${num(LD2.R234)} = ${OHM(LD2.Req)}$, so $I = ${LADDER2.emf}/${num(LD2.Req)} = ${A(I_LD2)}$.`,
        `Check by unfolding: $R_1$ drops $${V(LD2.drop.R1)}$, the block has $${V(LD2.drop.R4)}$, so $I_4 = ${A(LD2.I.R4)}$ and $I_{23} = ${A(LD2.I.R2)}$, which add back to $${A(I_LD2)}$.`,
      ],
    },
    {
      id: 'parallel-smaller',
      kind: 'try',
      title: 'Two in parallel',
      say: 'Quick: what do four ohms and twelve ohms make in parallel?',
      prompt: 'A 4 Ω resistor and a 12 Ω resistor are connected in parallel. What is their equivalent resistance?',
      answer: { type: 'choice', value: PAR_ANSWER },
      choices: PAR_CHOICES.map((c) => ({
        id: c.id,
        label: c.label,
        why: {
          r3: `Right: $\\tfrac14 + \\tfrac1{12} = \\tfrac{4}{12}$, so $R = ${OHM(R_PAR)}$, smaller than the smallest branch.`,
          r4: 'Parallel resistance is smaller than the smallest branch, not equal to it: the 12 Ω path still adds a lane.',
          r8: 'That is the average. Parallel adds reciprocals, and the result is below both resistors.',
          r16: 'That is the series sum. Parallel adds lanes, so the total goes down, not up.',
        }[c.id],
      })),
      hint: 'Add the reciprocals, and remember to flip at the end. The result must be below 4 Ω.',
      solution: [
        '$\\dfrac{1}{R} = \\dfrac{1}{4} + \\dfrac{1}{12} = \\dfrac{3}{12} + \\dfrac{1}{12} = \\dfrac{4}{12}$.',
        `Flip it: $R = ${OHM(R_PAR)}$. Shortcut for two resistors: $\\dfrac{R_1R_2}{R_1 + R_2} = \\dfrac{48}{16} = ${num(R_PAR)}$.`,
      ],
    },
    {
      id: 'ladder-workout',
      kind: 'workout',
      title: 'Current in one branch',
      say: 'Now a full ladder problem: collapse it, then unfold it to one branch.',
      ...ladderItem({ emf: 24, R1: 4, R2: 3, R3: 9, R4: 6 }),
      rubric: [
        'Combined $R_2 + R_3$ in series before anything else.',
        'Combined that pair with $R_4$ by reciprocals (or product over sum).',
        'Found the battery current from $R_{\\text{eq}}$ and the voltage across the parallel block as $\\mathcal{E} - IR_1$.',
        'Got $I_4 = V_\\parallel/R_4$ in A and checked the junction.',
      ],
      generate(rand) {
        return ladderItem({ emf: rand.pick([6, 9, 12, 18, 24, 36]), R1: rand.int(1, 8), R2: rand.int(1, 10), R3: rand.int(1, 10), R4: rand.int(2, 12) });
      },
    },
    // ------------------------------------------------ Kirchhoff
    {
      id: 'kirchhoff',
      title: 'Kirchhoff\u2019s rules',
      scene(s) {
        const c = twoCircuit(s, false);
        const jr = s.tex('\\textstyle\\sum I_{\\text{in}} = \\sum I_{\\text{out}}', { x: 270, y: 400, size: 40, visible: false });
        const lr = s.tex('\\textstyle\\sum \\Delta V_{\\text{loop}} = 0', { x: 690, y: 400, size: 40, visible: false });
        const jn = s.tex('\\text{charge}', { x: 270, y: 455, size: 30, color: C.muted, visible: false });
        const ln = s.tex('\\text{energy}', { x: 690, y: 455, size: 30, color: C.muted, visible: false });
        const signs = eqLines(s, ['- \\to +:\\ +\\mathcal{E}', '\\text{with } I:\\ -IR', '\\text{against } I:\\ +IR'], { x: 0, y0: 530, gap: 0, size: 32 });
        [180, 480, 780].forEach((x, i) => signs[i].set({ x }));
        return { c, jr, lr, jn, ln, signs };
      },
      steps: [
        {
          say: 'Some circuits don\'t reduce, typically when there\'s more than one battery. Then you use the two rules that always work: Kirchhoff\'s rules.',
          do: (s, o) => o.c.draw({ duration: 1400 }),
        },
        { say: 'They aren\'t new physics; they\'re just two conservation laws, written for circuits.', do: (s, o) => s.all(o.jn.fadeIn(), o.ln.fadeIn()) },
        {
          say: 'The junction rule: charge doesn\'t pile up at a junction, so the current in equals the current out.',
          do: async (s, o) => { await o.c.nodes[0].flash({ color: C.yellow }); await o.jr.write(); },
        },
        { say: 'The loop rule: walking around any closed loop, the rises and drops in potential add up to zero.', do: (s, o) => o.lr.write() },
        {
          say: 'Crossing a battery from minus to plus counts as $+\\mathcal{E}${plus the emf}. Crossing a resistor along its current counts as $-IR${minus I R}, and against its current, $+IR${plus I R}.',
          do: (s, o) => s.stagger(o.signs.map((t) => () => t.fadeIn({ shift: [0, 8] })), 1200),
          hold: 3000,
        },
      ],
    },
    {
      id: 'two-loop',
      title: 'Two loops, two rules',
      scene(s) {
        const c = twoCircuit(s, true);
        const ar = twoArrows(s, false);
        const jc = s.circle(TX[1], TTOP, 18, { color: C.yellow, width: 4, visible: false });
        const loops = [loopArrow(s, [330, 275], 30, { visible: false }), loopArrow(s, [650, 290], 28, { ccw: true, visible: false })];
        const eqs = eqLines(s, TWO_EQ, { y0: 405, gap: 55, size: 36 });
        return { c, ar, jc, loops, eqs };
      },
      steps: [
        {
          say: 'Here are two batteries and three branches. No pair of resistors is in series or in parallel, so reduction fails.',
          do: (s, o) => o.c.parts.R3.indicate(),
        },
        {
          say: 'Step one: give each branch a current, and guess its direction. A wrong guess is harmless; it just comes out negative.',
          do: (s, o) => s.stagger([o.ar.i1, o.ar.i2, o.ar.i3].map((a) => () => s.all(a.draw(), a.label.fadeIn())), 600),
        },
        {
          say: 'The junction rule. At the top junction, I one and I two arrive, and I three leaves. So $I_1 + I_2 = I_3${I one plus I two equals I three}.',
          do: async (s, o) => { await o.jc.draw(); await o.eqs[0].write(); },
        },
        {
          say: 'Now the loop rule, on the left loop, walking clockwise. Up through the twelve volt battery is plus twelve. Through R one, along I one, is minus two I one. Down R three, along I three, is minus three I three. And the sum is zero.',
          do: async (s, o) => { await s.all(o.jc.fadeOut(), o.loops[0].draw()); await o.eqs[1].write({ duration: 2500 }); },
          hold: 2000,
        },
        {
          say: 'The right loop, walking counterclockwise so we again go with the guessed currents: plus three, minus three I two, minus three I three, equals zero. That\'s three equations, for three unknowns.',
          do: async (s, o) => { await o.loops[1].draw(); await o.eqs[2].write({ duration: 2500 }); },
        },
      ],
    },
    {
      id: 'two-loop-solve',
      title: 'Solve, then read the signs',
      scene(s) {
        const c = twoCircuit(s, true);
        const ar = twoArrows(s, true);
        const eqs = eqLines(s, TWO_EQ, { y0: 405, gap: 55, size: 36, visible: true });
        const sub = eqLines(s, [`${TC.a}I_1 + ${TC.b}I_2 = ${TWO_LOOP.emf1}`, `${TC.b}I_1 + ${TC.c}I_2 = ${TWO_LOOP.emf2}`], { x: 250, y0: 420, gap: 60, size: 36 });
        const sol = eqLines(s, [`I_1 = ${A(TL.I1)}`, `I_2 = ${A(TL.I2)}`, `I_3 = ${A(TL.I3)}`], { x: 720, y0: 403, gap: 63, size: 36, color: C.green });
        const chk = s.tex(`${num(TL.I1)} + (${num(TL.I2)}) = ${num(TL.I3)}\\ \\col{green}{\\checkmark}`, { x: 250, y: 545, size: 32, visible: false });
        const rev = s.arrow(645 - 24, TTOP - 36, 645 + 24, TTOP - 36, { color: C.green, width: 4, head: 16, visible: false });
        const pw = s.tex(`P_{\\mathcal{E}_2} = ${num(-TL.I2)} \\cdot ${TWO_LOOP.emf2} = ${W(-TL.I2 * TWO_LOOP.emf2)}\\ \\text{absorbed}`, { x: 380, y: 545, size: 32, color: C.green, visible: false });
        const PX = 50; // dot speed, px/s per amp
        const fl = [
          flow(s, [[TX[1], TBOT], [TX[0], TBOT], [TX[0], TTOP], [TX[1], TTOP]], { visible: false }),
          flow(s, [[TX[1], TBOT], [TX[2], TBOT], [TX[2], TTOP], [TX[1], TTOP]], { visible: false }),
          flow(s, [[TX[1], TTOP], [TX[1], TBOT]], { visible: false }),
        ];
        return { c, ar, eqs, sub, sol, chk, rev, pw, fl, PX };
      },
      steps: [
        {
          say: 'Substitute $I_3 = I_1 + I_2${I three equals I one plus I two} into both loop equations, and two equations in two unknowns are left.',
          do: async (s, o) => {
            await s.all(o.eqs.map((t) => t.fadeOut()));
            await s.stagger(o.sub.map((t) => () => t.write()), 900);
          },
        },
        {
          say: 'Solve them: $I_1 = 3\\,\\text{A}${I one is three amps}, $I_2 = -1\\,\\text{A}${I two is minus one amp}, and $I_3 = 2\\,\\text{A}${I three is two amps}.',
          do: (s, o) => s.stagger(o.sol.map((t) => () => t.fadeIn({ shift: [0, 8] })), 900),
        },
        {
          say: 'Check: three plus minus one is two. The dots move at a speed proportional to each current.',
          do: async (s, o) => {
            await o.chk.fadeIn();
            const I = [TL.I1, TL.I2, TL.I3];
            await s.all(o.fl.map((f, i) => s.all(f.fadeIn({ shift: [0, 0] }), f.run(I[i] * o.PX, 4000))));
          },
        },
        {
          say: 'I two came out negative, so it really flows the other way, down through the three volt battery from plus to minus.',
          do: async (s, o) => {
            await o.ar.i2.recolor(C.muted);
            await s.all(o.rev.draw(), s.surround(o.sol[1], { color: C.yellow, pad: 8 }).draw());
          },
        },
        {
          say: 'The twelve volt battery is charging the three volt one, which absorbs three watts.',
          do: async (s, o) => {
            await o.chk.fadeOut();
            await s.all(o.pw.fadeIn(), o.c.parts.e2.indicate());
          },
        },
      ],
    },
    {
      id: 'i3',
      kind: 'try',
      title: 'Current through R₃',
      say: 'Same layout, new numbers: find the current through R three.',
      prompt: `Same layout as the two-loop circuit, new values: $\\mathcal{E}_1 = ${QUIZ_LOOP.emf1}\\ \\text{V}$, $\\mathcal{E}_2 = ${QUIZ_LOOP.emf2}\\ \\text{V}$, $R_1 = ${QUIZ_LOOP.R1}\\ \\Omega$, $R_2 = ${QUIZ_LOOP.R2}\\ \\Omega$, $R_3 = ${QUIZ_LOOP.R3}\\ \\Omega$. What is the current through $R_3$, in A?`,
      answer: { type: 'number', value: QL.I3, tol: 0.05 },
      hint: 'Label the currents as in the lecture (up the side branches, down the middle). Two loop equations plus $I_3 = I_1 + I_2$; substitute and solve the 2 × 2 system.',
      solution: [
        'Two batteries in separate branches, so no reduction: Kirchhoff. Same arrows as the lecture: $I_1$ up the left, $I_2$ up the right, $I_3$ down through $R_3$.',
        `Left loop: $${QUIZ_LOOP.emf1} - ${QUIZ_LOOP.R1}I_1 - ${QUIZ_LOOP.R3}I_3 = 0$. Right loop: $${QUIZ_LOOP.emf2} - ${QUIZ_LOOP.R2}I_2 - ${QUIZ_LOOP.R3}I_3 = 0$. Junction: $I_3 = I_1 + I_2$.`,
        `Substitute: $${QC.a}I_1 + ${QC.b}I_2 = ${QUIZ_LOOP.emf1}$ and $${QC.b}I_1 + ${QC.c}I_2 = ${QUIZ_LOOP.emf2}$; $D = ${QC.a}\\cdot${QC.c} - ${QC.b}^2 = ${QC.D}$.`,
        `$I_1 = ${QC.N1}/${QC.D} = ${A(QL.I1)}$, $I_2 = ${QC.N2}/${QC.D} = ${A(QL.I2)}$, so $I_3 = ${A(QL.I3)}$.`,
        `Shortcut: the top node sits at $V = I_3R_3 = ${V(QL.Vtop)}$, and $\\tfrac{${QUIZ_LOOP.emf1} - ${num(QL.Vtop)}}{${QUIZ_LOOP.R1}} + \\tfrac{${QUIZ_LOOP.emf2} - ${num(QL.Vtop)}}{${QUIZ_LOOP.R2}} = \\tfrac{${num(QL.Vtop)}}{${QUIZ_LOOP.R3}}$ checks.`,
      ],
    },
    {
      id: 'negative-current',
      kind: 'try',
      title: 'A negative answer',
      say: 'What does a negative current tell you?',
      prompt: `In that same circuit, $I_2$ comes out as $${A(QL.I2)}$ with the guessed direction "up through $\\mathcal{E}_2$". What should you do?`,
      answer: { type: 'choice', value: 'flip' },
      choices: [
        { id: 'flip', label: `Keep it: the current is ${A(-QL.I2)} flowing down through the ${V(QUIZ_LOOP.emf2)} battery`, why: `Right: the magnitude is correct; the sign only says the real direction is opposite to the guess. The ${V(QUIZ_LOOP.emf2)} battery is being charged.` },
        { id: 'resolve', label: 'Redo the problem with the arrow reversed', why: `Unnecessary: re-solving gives $+${A(-QL.I2)}$ with the new arrow, the same physics. The sign already told you.` },
        { id: 'error', label: 'A current cannot be negative: there is a sign error somewhere', why: 'Negative only means "opposite to the arrow you drew". The equations are fine.' },
        { id: 'abs', label: `Drop the sign and report ${A(-QL.I2)} up through the battery`, why: 'Dropping the sign throws away the direction, which is half the answer: it flows **down** through $\\mathcal{E}_2$.' },
      ],
      hint: 'The arrow was a guess. What does the sign compare the real flow with?',
      solution: [
        'The arrows you draw before solving are guesses. Kirchhoff\'s equations then return each current as a signed number relative to its arrow.',
        `$I_2 = ${A(QL.I2)}$ means $${A(-QL.I2)}$ flows opposite to the arrow: down through $\\mathcal{E}_2$, from + to −. That battery absorbs $P = |I_2|\\mathcal{E}_2 = ${W(-QL.I2 * QUIZ_LOOP.emf2)}$; it is being charged by $\\mathcal{E}_1$.`,
        'Keep the signed value if you go on to use it in other equations: every equation you wrote assumed the original arrow.',
      ],
    },
    {
      id: 'two-loop-workout',
      kind: 'workout',
      title: 'Solve a two-loop circuit',
      say: 'Now solve a two-loop circuit yourself, every line.',
      ...twoLoopItem({ emf1: 18, emf2: 6, R1: 2, R2: 4, R3: 4 }),
      rubric: [
        'Labeled three currents and wrote the junction rule $I_3 = I_1 + I_2$.',
        'Wrote both loop equations with signs set by walking with or against each labeled current.',
        'Solved the system (substitution or Cramer) with every line shown.',
        'Gave $I_3$ in A with its sign, and interpreted any negative current as the opposite direction.',
      ],
      generate(rand) {
        return twoLoopItem({ emf1: rand.int(6, 24), emf2: rand.int(1, 12), R1: rand.int(1, 6), R2: rand.int(1, 6), R3: rand.int(1, 6) });
      },
    },
    {
      id: 'derive-rules',
      kind: 'workout',
      title: 'Where the formulas come from',
      say: 'Derive both equivalent-resistance formulas from Kirchhoff\'s rules.',
      prompt: 'Use the loop rule to show that resistors $R_1, R_2$ in series across $\\mathcal{E}$ act like $R_1 + R_2$, and use the junction rule to show that in parallel they act like $R$ with $\\dfrac{1}{R} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2}$.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'Define $R_{\\text{eq}}$ as the single resistor that would draw the same battery current: $I = \\mathcal{E}/R_{\\text{eq}}$. Series: one current $I$; walk the loop through the battery and both resistors.',
        'Parallel: each resistor forms its own loop with the battery, so each has voltage $\\mathcal{E}$; the junction splits the battery current.',
        'Parallel: $I = I_1 + I_2 = \\mathcal{E}/R_1 + \\mathcal{E}/R_2$. Set that equal to $\\mathcal{E}/R_{\\text{eq}}$ and divide by $\\mathcal{E}$.',
      ],
      solution: [
        'Series: one path, so one current $I$. Loop rule: $\\mathcal{E} - IR_1 - IR_2 = 0$, so $I = \\dfrac{\\mathcal{E}}{R_1 + R_2}$: the battery sees $R_{\\text{eq}} = R_1 + R_2$.',
        'Parallel: each resistor sits in its own loop with the battery, so $\\mathcal{E} - I_1R_1 = 0$ and $\\mathcal{E} - I_2R_2 = 0$: $I_1 = \\mathcal{E}/R_1$, $I_2 = \\mathcal{E}/R_2$.',
        'Junction rule: $I = I_1 + I_2 = \\mathcal{E}\\left(\\dfrac{1}{R_1} + \\dfrac{1}{R_2}\\right)$. Writing $I = \\mathcal{E}/R_{\\text{eq}}$ gives $\\dfrac{1}{R_{\\text{eq}}} = \\dfrac{1}{R_1} + \\dfrac{1}{R_2}$.',
      ],
      rubric: [
        'Series: used one current for both resistors and the loop rule with $-IR$ terms.',
        'Parallel: used the loop rule to give each resistor the full voltage $\\mathcal{E}$.',
        'Used the junction rule $I = I_1 + I_2$ to add the branch currents.',
        'Identified $R_{\\text{eq}}$ through $I = \\mathcal{E}/R_{\\text{eq}}$ in both cases.',
      ],
    },
    // ------------------------------------------------ traps and meters
    {
      id: 'mistakes',
      title: 'Classic mistakes',
      scene(s) {
        const r = resistor(s, [180, 200], [420, 200], { visible: false });
        const ia = currentArrow(s, [300, 150], 'right', { label: 'I', visible: false });
        const w1 = s.arrow(220, 270, 380, 270, { color: C.yellow, width: 4, visible: false });
        const w1t = s.tex('-IR', { x: 470, y: 270, size: 36, color: C.yellow, anchor: [0, 0.5], visible: false });
        const w2 = s.arrow(380, 330, 220, 330, { color: C.yellow, width: 4, visible: false });
        const w2t = s.tex('+IR', { x: 470, y: 330, size: 36, color: C.yellow, anchor: [0, 0.5], visible: false });
        const neg = s.tex(`I_2 = ${A(TL.I2)}`, { x: 300, y: 450, size: 38, visible: false });
        const guess = s.arrow(560, 450, 640, 450, { color: C.muted, width: 4, head: 16, visible: false });
        const real = s.arrow(760, 450, 680, 450, { color: C.green, width: 4, head: 16, visible: false });
        const realT = s.tex('1\\,\\text{A}', { x: 720, y: 500, size: 32, color: C.green, visible: false });
        return { r, ia, w1, w1t, w2, w2t, neg, guess, real, realT };
      },
      steps: [
        { say: 'A few classic mistakes.', do: (s, o) => s.all(o.r.draw(), o.ia.draw(), o.ia.label.fadeIn()) },
        {
          say: 'Sign errors in the loop rule: the sign of an I R term depends on whether you walk with or against the current you labeled, not on the direction of the loop.',
          do: async (s, o) => {
            await s.all(o.w1.draw(), o.w1t.fadeIn());
            await s.all(o.w2.draw(), o.w2t.fadeIn());
          },
        },
        {
          say: 'When a current comes out negative, don\'t re-solve: the size is right, it just flows the other way.',
          do: async (s, o) => {
            await s.all(o.neg.fadeIn(), o.guess.draw());
            await s.all(o.real.draw(), o.realT.fadeIn());
          },
        },
      ],
    },
    {
      id: 'meter-wiring',
      title: 'Ammeters and voltmeters',
      scene(s) {
        const c = seriesCircuit(s, {
          left: 200, right: 720, top: 200, bottom: 430, visible: false,
          source: bat('\\mathcal{E}'),
          items: [{ id: 'A', kind: 'A' }, { id: 'R', kind: 'R', label: 'R', side: 'below' }],
        });
        const { a, b } = c.slot('R');
        const x1 = a[0] + 20;
        const x2 = b[0] - 20;
        const vw = [wire(s, [[x1, 200], [x1, 100]], { visible: false }), wire(s, [[x2, 200], [x2, 100]], { visible: false })];
        const vm = meter(s, [x1, 100], [x2, 100], 'V', { visible: false });
        const dots = [s.dot(x1, 200, { r: 7, visible: false }), s.dot(x2, 200, { r: 7, visible: false })];
        const tA = s.tex('\\text{ammeter: in series},\\ R_A \\approx 0', { x: 480, y: 490, size: 32, visible: false });
        const tV = s.tex('\\text{voltmeter: across},\\ R_V \\to \\infty', { x: 480, y: 545, size: 32, visible: false });
        return { c, vw, vm, dots, tA, tV };
      },
      steps: [
        {
          say: 'And meters: an ammeter goes in series, so the current passes through it, and a voltmeter goes in parallel, across the element.',
          do: async (s, o) => {
            await o.c.draw();
            await o.c.parts.A.indicate();
            await s.all(o.vw.map((w) => w.draw()), o.dots.map((d) => d.draw()));
            await o.vm.draw();
          },
        },
        {
          say: 'An ideal ammeter has almost no resistance, and an ideal voltmeter almost infinite resistance, so neither one disturbs the circuit.',
          do: (s, o) => s.stagger([() => o.tA.fadeIn({ shift: [0, 8] }), () => o.tV.fadeIn({ shift: [0, 8] })], 1500),
        },
      ],
    },
    {
      id: 'meters',
      kind: 'try',
      title: 'Wiring an ammeter',
      say: 'How do you hook up an ammeter?',
      prompt: 'You want to measure the **current** through a resistor in a working circuit. How do you connect the ammeter?',
      answer: { type: 'choice', value: 'series' },
      choices: [
        { id: 'series', label: 'In series: break the circuit and let the current pass through the meter', why: 'Right: an ammeter counts the charge flowing through it, so the current must pass through it, and its tiny resistance barely changes that current.' },
        { id: 'parallel', label: 'In parallel, across the resistor, like a voltmeter', why: 'An ammeter has almost zero resistance: across the resistor it would short it out and take nearly all the current.' },
        { id: 'either', label: 'Either way gives the same reading', why: 'The two connections measure different things, and the parallel one also changes the circuit by shorting the element.' },
        { id: 'battery', label: 'Across the battery terminals', why: 'A near-zero resistance across a battery is a short circuit: a huge current, a dead battery, maybe a blown meter.' },
      ],
      hint: 'Which quantity is the same for elements in series?',
      solution: [
        'An ammeter counts the charge flowing **through** it, so the current must pass through it: in series with the resistor.',
        'Ideal ammeters have almost zero resistance, so in series they do not change the current, but in parallel they short out whatever they are across.',
        'Voltmeters are the opposite: a huge resistance, connected in parallel across the element.',
      ],
    },
    {
      id: 'voltmeter-series',
      kind: 'try',
      title: 'Voltmeter in the wrong place',
      say: 'And the reverse mistake: a voltmeter wired in series.',
      prompt: 'By mistake, a good voltmeter (resistance about 10 MΩ, close to ideal) is wired **in series** with a 12 Ω bulb on a 12 V battery. What happens?',
      answer: { type: 'choice', value: 'dark-12' },
      choices: [
        { id: 'dark-12', label: 'The bulb goes dark and the meter reads about 12 V', why: `Right: the huge resistance takes the current down to about ${num(VM_I * 1e6, 2)} μA, so almost all of the 12 V drops across the meter (${num(VM_READ, 4)} V).` },
        { id: 'normal-0', label: 'The bulb glows normally and the meter reads 0 V', why: 'A voltmeter is not a wire: its huge resistance in series chokes the current.' },
        { id: 'blows', label: 'The meter burns out from too much current', why: 'That is the ammeter-across-a-battery mistake. A voltmeter in series lets almost no current through.' },
        { id: 'half', label: 'The bulb dims and the meter reads 6 V', why: 'Series voltages split in proportion to resistance; 10 MΩ against 12 Ω gives the meter essentially all of it.' },
      ],
      hint: 'In series the current is the same through both; which one has almost all the resistance?',
      solution: [
        'The meter and the bulb now share one path, so one current flows through both, and their voltages must add to 12 V.',
        `In series, $I = \\dfrac{12\\ \\text{V}}{10^7\\ \\Omega + 12\\ \\Omega} \\approx ${num(VM_I * 1e6, 2)}\\ \\mu\\text{A}$: the bulb gets $I^2R \\approx ${num(VM_I ** 2 * 12 * 1e12, 2)}\\ \\text{pW}$ (picowatts) and is dark.`,
        `Voltages split in proportion to resistance, so the meter gets $IR_V \\approx ${num(VM_READ, 4)}\\ \\text{V}$, essentially the full emf. A voltmeter in series reads the emf and stops the circuit.`,
      ],
    },
    {
      id: 'explain-switch',
      kind: 'explain',
      title: 'Explain it',
      say: 'Last, explain the switch puzzle in your own words.',
      prompt: 'Bulb A is in series with the pair B ∥ C, on an ideal battery. Explain, without computing, why closing C\'s switch makes A brighter and B dimmer, and why the total power drawn from the battery goes up.',
      points: [
        'Adding C in parallel with B adds a lane, so the parallel block\'s resistance and the total resistance go down.',
        'With a fixed emf, a smaller total resistance means a larger battery current, and all of it passes through A: A gets brighter.',
        'A now takes a bigger share of the fixed battery voltage, so less is left across B: B gets dimmer.',
        'The battery delivers $P = \\mathcal{E}I$ with a larger $I$, so the total power rises.',
      ],
    },
  ],
};
