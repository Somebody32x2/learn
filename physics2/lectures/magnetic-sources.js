import { C } from '../../lectern/src/core/stage.js';
import { wireB, loopCenterB, solenoidB, parallelForcePerLength, wireFlux, loopField, closedLine, lorentz, cross } from '../model/magnetism.js';
import { wireField, isolines } from '../model/fields.js';
import { perpMark, wire, vec, dirName } from '../lib/magnetism.js';

// ---------------------------------------------------------------- data (every number from the model)

const fx = (v, d = 2) => v.toFixed(d).replace('-', '\u2212');
const uT = (B) => B * 1e6;
const mT = (B) => B * 1e3;

// wire scale: 10 A at 2 cm
const B_10_2 = wireB(10, 0.02);
// carried quizzes
const TWICE = wireB(5, 0.06) / wireB(5, 0.03);
const STRETCH = solenoidB(500 / 0.4, 2) / solenoidB(500 / 0.2, 2);
const F_1A1M = parallelForcePerLength(1, 1, 1);
// parallel wires demo: 10 A each, 1 cm apart
const F_DEMO = parallelForcePerLength(10, 10, 0.01);

// ---------------------------------------------------------------- figure helpers

/** A field-line circle around (cx, cy), with arrowheads showing its sense (ccw on screen when ccw). */
function ring(s, cx, cy, r, { ccw = true, color = C.purple, width = 3, arrows = 4, visible = false } = {}) {
  const parts = [s.circle(cx, cy, r, { color, width, visible })];
  const sg = ccw ? 1 : -1;
  for (let k = 0; k < arrows; k++) {
    const th = Math.PI / 4 + (k * 2 * Math.PI) / arrows;
    const px = cx + r * Math.cos(th);
    const py = cy - r * Math.sin(th);
    const tx = -Math.sin(th) * sg;
    const ty = -Math.cos(th) * sg;
    parts.push(s.arrow(px - tx * 10, py - ty * 10, px + tx * 12, py + ty * 12, { color, width, visible }));
  }
  return s.group(...parts);
}

/** SVG path through a polyline. */
const polyD = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

/** Field lines of wires through the page (stage coordinates), as one path: contours of the flux function. */
const WBOX = { x0: 150, y0: 90, x1: 810, y1: 520 };
function wireLinesD(wires) {
  const psi = wireFlux(wires);
  const step = 0.32;
  let lo = Infinity;
  let hi = -Infinity;
  for (let x = WBOX.x0; x < WBOX.x1; x += 16) {
    for (let y = WBOX.y0; y < WBOX.y1; y += 16) {
      if (wires.some((c) => Math.hypot(x - c.x, y - c.y) < 20)) continue;
      const v = psi(x, y);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  }
  const levels = [];
  for (let k = Math.ceil(lo / step); k * step <= hi; k++) levels.push(k * step + step / 2);
  let d = '';
  for (const { segs } of isolines(psi, levels, { ...WBOX, step: 7, maxJump: 0.9 })) {
    for (const [a, b, c, e] of segs) d += `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${e.toFixed(1)}`;
  }
  return d;
}
const W_OPP = [{ x: 380, y: 300, I: 1 }, { x: 580, y: 300, I: -1 }];
const W_SAME = [{ x: 380, y: 300, I: 1 }, { x: 580, y: 300, I: 1 }];
const MID = [480, 300];
/** Screen direction of one wire's field at the midpoint, scaled to `len` px. */
const midVec = (w, len) => {
  const [bx, by] = wireField([w])(...MID);
  const m = Math.hypot(bx, by);
  return [(bx / m) * len, (by / m) * len];
};
const MID_OPP = W_OPP.map((w) => midVec(w, 80));
const MID_SAME = W_SAME.map((w) => midVec(w, 80));
// ratio of the net midpoint field (opposite currents) to one wire's
const MID_RATIO = Math.hypot(...wireField(W_OPP)(...MID)) / Math.hypot(...wireField([W_OPP[0]])(...MID));

/** Coaxial loops seen edge-on, centred on (480, AXIS_Y), and their field lines (Biot–Savart, cached). */
const AXIS_Y = 300;
const LOOP_R = 62;
const STACKS = [{ n: 1, pitch: 0 }, { n: 2, pitch: 78 }, { n: 4, pitch: 40 }, { n: 8, pitch: 24 }];
const loopsOf = ({ n, pitch }) => Array.from({ length: n }, (_, k) => ({ x: 480 + (k - (n - 1) / 2) * pitch, y: AXIS_Y, R: LOOP_R, I: 1 }));
const stackCache = [];
function stackLinesD(k) {
  if (stackCache[k]) return stackCache[k];
  const st = STACKS[k];
  const B = loopField(loopsOf(st), { segs: 40 });
  let d = '';
  for (const f of [-0.84, -0.6, -0.36, -0.12, 0.12, 0.36, 0.6, 0.84]) {
    const seedX = st.n % 2 ? 480 + st.pitch / 2 : 480;
    const { pts } = closedLine(B, [seedX, AXIS_Y + f * LOOP_R], { ds: 3, maxSteps: 1400, bounds: [70, 50, 890, 550] });
    d += polyD(pts);
  }
  stackCache[k] = d;
  return d;
}
/** One stack of loops: the faint loop outlines, ⊙ at the top crossings, ⊗ at the bottom, and its field lines. */
function stack(s, k, { visible = false } = {}) {
  const loops = loopsOf(STACKS[k]);
  const r = k === 3 ? 9 : 11;
  const outline = s.group(...loops.map((L) => s.path(`M${L.x} ${L.y - L.R}a12 ${L.R} 0 0 0 0 ${2 * L.R}`, { color: C.muted, width: 2, opacity: 0.5, visible })));
  const marks = s.group(...loops.flatMap((L) => [perpMark(s, L.x, L.y - L.R, 'out', { r, color: C.teal, width: 2.5, visible }), perpMark(s, L.x, L.y + L.R, 'in', { r, color: C.teal, width: 2.5, visible })]));
  const lines = s.path(stackLinesD(k), { color: C.purple, width: 2.5, opacity: 0.8, visible });
  const xs = loops.map((L) => L.x);
  return { outline, marks, lines, left: Math.min(...xs), right: Math.max(...xs) };
}
const stackIn = (s, st) => s.all(st.outline.fadeIn(), st.marks.fadeIn(), st.lines.fadeIn({ duration: 900 }));
const stackOut = (s, st) => s.all(st.outline.fadeOut(), st.marks.fadeOut(), st.lines.fadeOut());

// parallel wires: wire 1 (left) carries current up; its field at wire 2 and the forces, from the model
// Wire 1 along -y (up). Its field at wire 2 (to its right) points along dl x r_hat = (0,-1,0) x (1,0,0).
const B1dir = cross([0, -1, 0], [1, 0, 0]); // [0, 0, 1]: into the page
const F2_SAME = lorentz(1, [0, -1, 0], B1dir); // wire 2 current up
const F2_OPP = lorentz(1, [0, 1, 0], B1dir); // wire 2 current down
const F_SAME_DIR = dirName(F2_SAME); // 'left': toward wire 1
const F_OPP_DIR = dirName(F2_OPP); // 'right': away

// ---------------------------------------------------------------- interlude data

/** wire-dir quiz: current out of the page at QW, point P to its right. */
const QW = { x: 260, y: 300, I: 1 };
const QP = [600, 300];
const WIRE_DIR = dirName([...wireField([QW])(...QP), 0]);
const ARROWS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ARROW_N = { up: 1, right: 2, down: 3, left: 4 };

/** triple-double: current x3, distance x2. */
const TD = wireB(3, 2) / wireB(1, 1);
const TD_CHOICES = [
  { id: 'x15', v: 1.5, label: '$1.5\\,B$', why: 'Right: $B \\propto I/r$, so tripling $I$ and doubling $r$ gives $3/2 = 1.5$ times the field.' },
  { id: 'x075', v: 0.75, label: '$0.75\\,B$', why: 'That uses $1/r^2$, the point-charge law. A long wire\'s field falls as $1/r$.' },
  { id: 'x6', v: 6, label: '$6\\,B$', why: 'That multiplies by the distance factor instead of dividing: moving away weakens the field.' },
  { id: 'x3', v: 3, label: '$3\\,B$', why: 'That keeps the current factor but forgets that $r$ doubled.' },
];
const TD_ANSWER = TD_CHOICES.find((c) => Math.abs(c.v - TD) < 1e-9).id;

/** midpoint of two wires with opposite currents. */
const MID_CHOICES = [
  { id: 'zero', v: 0, label: 'Zero', why: 'Cancellation happens for currents in the same direction: then the two circles point opposite ways between the wires.' },
  { id: 'double', v: 2, label: 'Twice the field of one wire', why: 'Right: with opposite currents both fields point the same way between the wires, so the equal magnitudes add.' },
  { id: 'single', v: 1, label: 'The same as one wire alone', why: 'Both wires are the same distance away and both contribute; neither field shields the other.' },
  { id: 'half', v: 0.5, label: 'Half the field of one wire', why: 'Fields of separate currents add as vectors; nothing averages them.' },
];
const MID_ANSWER = MID_CHOICES.find((c) => Math.abs(c.v - MID_RATIO) < 1e-9).id;

/** enclosed current: 3 A into the page and 5 A out inside the path, 4 A outside it. */
const ENC = Math.abs(5 - 3);
const ENC_CHOICES = [
  { id: 'i2', v: 2, label: '$\\mu_0 \\cdot 2\\ \\text{A}$', why: 'Right: only currents through the path count, and opposite directions cancel: $5 - 3 = 2$ A net.' },
  { id: 'i8', v: 8, label: '$\\mu_0 \\cdot 8\\ \\text{A}$', why: 'That adds the two enclosed currents as if they pointed the same way. Directions count: in and out cancel.' },
  { id: 'i12', v: 12, label: '$\\mu_0 \\cdot 12\\ \\text{A}$', why: 'That adds every current, including the one outside the path, and ignores directions.' },
  { id: 'i6', v: 6, label: '$\\mu_0 \\cdot 6\\ \\text{A}$', why: 'The outside wire changes B along the path, but its contributions to the circulation add up to zero. Only enclosed current counts.' },
];
const ENC_ANSWER = ENC_CHOICES.find((c) => c.v === ENC).id;

/** rank three solenoids by B inside. */
const SOLS = { A: { N: 200, L: 0.1, I: 1 }, B: { N: 400, L: 0.4, I: 2 }, C: { N: 100, L: 0.05, I: 3 } };
const SOL_B = Object.fromEntries(Object.entries(SOLS).map(([k, v]) => [k, solenoidB(v.N / v.L, v.I)]));
const RANK_KEY = (() => {
  const eq = (a, b) => Math.abs(SOL_B[a] - SOL_B[b]) < 1e-12;
  if (SOL_B.C > SOL_B.A && eq('A', 'B')) return 'c-ab';
  if (eq('A', 'C') && SOL_B.A > SOL_B.B) return 'ac-b';
  if (SOL_B.B > SOL_B.C && SOL_B.C > SOL_B.A) return 'b-c-a';
  return 'equal';
})();

/** force ratio: both currents doubled, separation doubled. */
const FR = parallelForcePerLength(2, 2, 2) / parallelForcePerLength(1, 1, 1);
const FR_CHOICES = [
  { id: 'f2', v: 2, label: 'Twice as large', why: 'Right: $F/L \\propto I_1 I_2 / d$, so $2 \\cdot 2 / 2 = 2$.' },
  { id: 'f4', v: 4, label: 'Four times as large', why: 'That counts both currents but forgets that the wires moved apart, which halves the force.' },
  { id: 'f1', v: 1, label: 'The same', why: 'Doubling the separation cancels only one of the two doubled currents, not both.' },
  { id: 'f8', v: 8, label: 'Eight times as large', why: 'That multiplies by the distance factor; a bigger separation weakens the force, it does not strengthen it.' },
];
const FR_ANSWER = FR_CHOICES.find((c) => Math.abs(c.v - FR) < 1e-9).id;

/** loop centre field for the blanks: 4 A, R = 5 cm. */
const LOOP_B = uT(loopCenterB(4, 0.05));

/** Two-wire superposition at the midpoint. d in cm, answer in μT. */
function twoWireItem({ I1, I2, d, same }) {
  const r = d / 200;
  const B1 = uT(wireB(I1, r));
  const B2 = uT(wireB(I2, r));
  const B = same ? Math.abs(B1 - B2) : B1 + B2;
  const sense = same ? 'in the same direction' : 'in opposite directions';
  const netDir = same ? (I1 > I2 ? 'up' : 'down') : 'up';
  return {
    prompt: `Two long parallel wires are $${d}\\ \\text{cm}$ apart. One carries $I_1 = ${I1}\\ \\text{A}$, the other $I_2 = ${I2}\\ \\text{A}$, ${sense}. Find the magnitude of the net magnetic field at the point midway between them, **in μT**. ($\\mu_0 = 4\\pi\\times10^{-7}\\ \\text{T·m/A}$)`,
    answer: { type: 'number', value: B, tol: Math.max(0.05, B * 0.015) },
    hints: [
      'Superposition: find each wire\'s field at the midpoint on its own (size and direction), then add them as vectors.',
      `Each wire is $r = ${fx(d / 2, 1)}\\ \\text{cm} = ${fx(r, 3)}\\ \\text{m}$ from the midpoint: use $B = \\dfrac{\\mu_0 I}{2\\pi r}$ for each.`,
      same
        ? 'Grip rule: with currents in the same direction the two circles point opposite ways between the wires, so the net field is the difference of the two sizes.'
        : 'Grip rule: with opposite currents both fields point the same way between the wires, so the net field is the sum of the two sizes.',
    ],
    solution: [
      `**Picture.** Draw the wires through the page, wire 1 on the left with $I_1$ out of the page (${same ? 'wire 2 also out' : 'wire 2 into the page'}). Grip rule at the midpoint: wire 1's field points up the page; wire 2's points ${same ? 'down' : 'up'}. So the two fields ${same ? 'oppose each other' : 'add'}.`,
      `**Law.** Each wire is a long straight wire, $B = \\dfrac{\\mu_0 I}{2\\pi r}$, with $r = ${fx(d / 2, 1)}\\ \\text{cm} = ${fx(r, 3)}\\ \\text{m}$ for both (half the separation).`,
      `**Substitute.** $B_1 = \\dfrac{(4\\pi\\times10^{-7}\\ \\text{T·m/A})(${I1}\\ \\text{A})}{2\\pi(${fx(r, 3)}\\ \\text{m})} = ${fx(B1, 1)}\\ \\mu\\text{T}$, and $B_2 = \\dfrac{(4\\pi\\times10^{-7}\\ \\text{T·m/A})(${I2}\\ \\text{A})}{2\\pi(${fx(r, 3)}\\ \\text{m})} = ${fx(B2, 1)}\\ \\mu\\text{T}$.`,
      same
        ? `**Result.** $B = |B_1 - B_2| = |${fx(B1, 1)} - ${fx(B2, 1)}|\\ \\mu\\text{T} = ${fx(B, 1)}\\ \\mu\\text{T}$, pointing ${netDir} (the stronger wire's way).`
        : `**Result.** $B = B_1 + B_2 = (${fx(B1, 1)} + ${fx(B2, 1)})\\ \\mu\\text{T} = ${fx(B, 1)}\\ \\mu\\text{T}$, pointing ${netDir}.`,
      `**Check.** A shortcut: $B = \\dfrac{\\mu_0}{2\\pi r}${same ? '|I_1 - I_2|' : '(I_1 + I_2)'}$ with $\\dfrac{\\mu_0}{2\\pi r} = ${fx(uT(wireB(1, r)), 2)}\\ \\mu\\text{T}$ per amp gives the same. Amps at centimeters give tens to hundreds of μT, the same order as Earth's $50\\ \\mu\\text{T}$, so the size is sensible.`,
    ],
    data: { I1, I2, d, same, B },
  };
}
const TWO_WIRE = twoWireItem({ I1: 8, I2: 3, d: 4, same: false });

/** Solenoid workout: N turns, length L (cm), current I. */
const SOLW = { N: 600, Lcm: 25, I: 1.5 };
const SOLW_n = SOLW.N / (SOLW.Lcm / 100);
const SOLW_B = mT(solenoidB(SOLW_n, SOLW.I));

// ---------------------------------------------------------------- lecture

export default {
  id: 'magnetic-sources',
  title: 'Where magnetic fields come from',
  goals: [
    'Explain that moving charges (currents) are the source of magnetic fields.',
    'Find the direction of a straight wire\'s field with the right-hand grip rule and its size from $B = \\mu_0 I/(2\\pi r)$.',
    'Add the fields of several wires as vectors.',
    'Describe the field of a loop and of a solenoid, and use $B = \\mu_0 n I$.',
    'State Ampère\'s law and use it to derive the fields of a wire and a solenoid.',
    'Find the force between parallel currents and its direction.',
  ],
  beats: [
    // ------------------------------------------------ currents make B
    {
      id: 'moving-charges',
      title: 'Currents make magnetic fields',
      scene(s) {
        const recap = s.tex('\\vec F = q\\,\\vec v\\times\\vec B', { x: 240, y: 110, size: 40, color: C.muted, visible: false });
        const q = s.tex('\\vec B\\ \\text{comes from?}', { x: 240, y: 180, size: 36, visible: false });
        const w = wire(s, 600, 520, 600, 90, { I: 1, label: 'I', dots: false });
        const left = s.group(...[180, 300, 420].map((y) => perpMark(s, 520, y, 'out', { r: 13 })));
        const right = s.group(...[180, 300, 420].map((y) => perpMark(s, 690, y, 'in', { r: 13 })));
        const atom = s.circle(240, 350, 90, { color: C.muted, width: 3, dash: true, visible: false });
        const nucl = s.dot(240, 350, { r: 10, color: C.red, visible: false });
        const el = s.dot(330, 350, { r: 9, color: C.blue, visible: false });
        const atomLab = s.text('magnet: electrons in atoms', { x: 240, y: 485, size: 30, color: C.muted, visible: false });
        const dEdt = s.tex('\\text{also: changing } \\vec E', { x: 240, y: 560 - 20, size: 30, color: C.muted, visible: false });
        return { recap, q, w, left, right, atom, nucl, el, atomLab, dEdt };
      },
      steps: [
        {
          say: 'The last chapter took B as given. Here\'s where it comes from: moving charges.',
          do: async (s, o) => {
            await o.recap.fadeIn();
            await o.q.write();
          },
        },
        {
          say: 'Every current makes a magnetic field, and almost every magnetic field in this course is made by currents.',
          do: async (s, o) => {
            await o.w.draw();
            await s.all(o.left.fadeIn(), o.right.fadeIn());
          },
        },
        {
          say: 'Even in a permanent magnet, the "currents" are electrons spinning and orbiting inside the atoms, all lined up.',
          do: async (s, o) => {
            await s.all(o.q.fadeOut(), o.atom.fadeIn(), o.nucl.draw());
            await s.all(o.el.draw(), o.atomLab.fadeIn());
          },
        },
        {
          say: 'The one exception, a changing electric field, comes up in the electromagnetic waves chapter.',
          do: (s, o) => s.all(o.atomLab.shift(0, -30), o.dEdt.fadeIn()),
        },
      ],
    },
    {
      id: 'grip-rule',
      title: 'Circles around a wire',
      scene(s) {
        const make = s.tex('\\text{moving charges: make } \\vec B,\\ \\text{feel } \\vec F', { x: 480, y: 70, size: 34, visible: false });
        const cx = 330;
        const cy = 320;
        const mark = perpMark(s, cx, cy, 'out', { r: 20, color: C.teal, width: 4 });
        const ccw = s.group(...[70, 125, 185].map((r) => ring(s, cx, cy, r, { ccw: true })));
        const cw = s.group(...[70, 125, 185].map((r) => ring(s, cx, cy, r, { ccw: false })));
        const thumb = s.tex('\\text{thumb} = I\\ \\odot', { x: 720, y: 230, size: 34, color: C.teal, visible: false });
        const fingers = s.tex('\\text{fingers} = \\vec B\\ \\circlearrowleft', { x: 720, y: 300, size: 34, color: C.purple, visible: false });
        const thumb2 = s.tex('I\\ \\otimes \\Rightarrow \\vec B\\ \\circlearrowright', { x: 720, y: 400, size: 34, visible: false });
        return { make, mark, ccw, cw, thumb, fingers, thumb2 };
      },
      steps: [
        {
          say: 'So moving charges both make magnetic fields and feel them, the same way static charges make and feel electric fields.',
          do: (s, o) => o.make.write(),
        },
        {
          say: 'The simplest source is a long straight wire, and its field lines are circles around the wire.',
          do: async (s, o) => {
            await o.mark.fadeIn();
            await o.ccw.stagger('fadeIn', 350);
          },
        },
        {
          say: 'For the direction, grip the wire with your right hand, thumb along the current. Your fingers curl the way B goes.',
          do: async (s, o) => {
            await o.thumb.fadeIn({ shift: [-20, 0] });
            await o.fingers.fadeIn({ shift: [-20, 0] });
          },
        },
        {
          say: 'That\'s the right-hand grip rule.',
          do: async (s, o) => {
            o.mark.setDir('in');
            await s.all(o.ccw.fadeOut(), o.cw.fadeIn(), o.thumb2.fadeIn());
          },
        },
      ],
    },
    {
      id: 'wire-formula',
      title: 'How strong: B = μ₀I / 2πr',
      scene(s) {
        const eq = s.tex('B = \\dfrac{\\mu_0\\, I}{2\\pi\\, r}', { x: 220, y: 150, size: 54, visible: false });
        const ax = s.axes({ x: 640, y: 320, width: 420, height: 300, range: [0, 4.2, 0, 2.2], labels: false, visible: false });
        const inv = ax.graph((x) => 1 / x, { domain: [0.46, 4.1], color: C.purple, width: 4, visible: false });
        const inv2 = ax.graph((x) => 1 / (x * x), { domain: [0.68, 4.1], color: C.muted, width: 3, dash: true, visible: false });
        const t = (tex, x, y, color = C.muted) => s.tex(tex, { x, y, size: 30, color, visible: false });
        const [ox, oy] = ax.toStage([0, 0]);
        const frame = s.group(t('B', ox - 20, oy - 290), t('r', ox + 430, oy + 6));
        const p1 = ax.toStage([1, 1]);
        const p2 = ax.toStage([2, 0.5]);
        const d1 = s.dot(...p1, { r: 8, color: C.ink, visible: false });
        const d2 = s.dot(...p2, { r: 8, color: C.ink, visible: false });
        const l1 = t('r,\\ B', p1[0] + 50, p1[1] - 10, C.ink);
        const l2 = s.tex('2r,\\ \\tfrac12 B', { x: p2[0] + 66, y: p2[1] - 30, size: 36, color: C.ink, visible: false });
        const lab2 = t('1/r^2', ...ax.toStage([1.5, 0.12]));
        const prop = s.tex('B \\propto \\dfrac{1}{r}', { x: 220, y: 300, size: 40, color: C.purple, visible: false });
        const mu = s.tex('\\mu_0 = 4\\pi\\times10^{-7}\\ \\tfrac{\\text{T·m}}{\\text{A}}', { x: 220, y: 450, size: 34, visible: false });
        return { eq, ax, inv, inv2, frame, d1, d2, l1, l2, lab2, prop, mu };
      },
      steps: [
        { say: 'The field strength is $B = \\frac{\\mu_0 I}{2\\pi r}${mu naught I, over two pi r}.', do: (s, o) => o.eq.write() },
        {
          say: 'It\'s proportional to the current, and falls off as one over r: twice as far, half the field.',
          do: async (s, o) => {
            await s.all(o.ax.fadeIn(), o.frame.fadeIn(), o.prop.fadeIn());
            await o.inv.draw();
            await s.all(o.d1.draw(), o.l1.fadeIn());
            await s.all(o.d2.draw(), o.l2.fadeIn());
          },
        },
        {
          say: 'That\'s slower than a point charge\'s one over r squared, because a wire is spread out.',
          do: async (s, o) => {
            await o.inv2.draw();
            await o.lab2.fadeIn();
          },
        },
        { say: 'Mu naught is the magnetic constant, four pi times ten to the minus seven.', do: (s, o) => o.mu.write() },
      ],
    },
    {
      id: 'wire-scale',
      title: 'A sense of scale',
      scene(s) {
        const l1 = s.tex('B = \\dfrac{(4\\pi\\times10^{-7})(10)}{2\\pi\\,(0.02)}\\ \\text{T}', { x: 60, y: 110, size: 38, anchor: [0, 0.5], visible: false });
        const l2 = s.tex(`B = ${fx(uT(B_10_2), 0)}\\ \\mu\\text{T}`, { x: 60, y: 210, size: 40, color: C.green, anchor: [0, 0.5], visible: false });
        const l3 = s.tex(`\\approx ${fx(uT(B_10_2) / 50, 0)}\\times B_{\\text{Earth}}\\ \\ (B_{\\text{Earth}}\\approx 50\\ \\mu\\text{T})`, { x: 60, y: 290, size: 32, anchor: [0, 0.5], visible: false });
        const cord1 = perpMark(s, 245, 430, 'out', { r: 16, color: C.teal });
        const cord2 = perpMark(s, 295, 430, 'in', { r: 16, color: C.teal });
        const cordLab = s.tex('+I,\\ -I:\\ \\text{fields nearly cancel}', { x: 270, y: 500, size: 30, color: C.muted, visible: false });
        const coil = s.group(...Array.from({ length: 7 }, (_, k) => s.path(`M${560 + k * 36} 370a14 70 0 1 0 0 140a14 70 0 1 0 0 -140`, { color: C.teal, width: 3, visible: false })));
        const coilLab = s.tex('N\\ \\text{turns: } N\\times B', { x: 670, y: 545, size: 32, visible: false });
        return { l1, l2, l3, cord1, cord2, cordLab, coil, coilLab };
      },
      steps: [
        {
          say: 'For a sense of scale: ten amps, two centimeters away, makes about a hundred microtesla.',
          do: async (s, o) => {
            await o.l1.write();
            await o.l2.fadeIn();
          },
        },
        { say: 'That\'s about twice Earth\'s field, enough to swing a compass held right next to a single wire.', do: (s, o) => o.l3.fadeIn() },
        {
          say: 'A power cord barely affects a compass, because its two conductors carry equal and opposite currents.',
          do: async (s, o) => {
            await s.all(o.cord1.fadeIn(), o.cord2.fadeIn());
            await o.cordLab.fadeIn();
          },
        },
        {
          say: 'It\'s also why real electromagnets use many turns of wire.',
          do: async (s, o) => {
            await o.coil.stagger('fadeIn', 120);
            await o.coilLab.fadeIn();
          },
        },
      ],
    },
    {
      id: 'twice-distance',
      kind: 'try',
      title: 'Twice as far',
      say: 'Quick check: what happens to the field when you double the distance?',
      prompt: 'At 3 cm from a long straight wire the field is $B$. What is the field at 6 cm from the same wire, **as a multiple of $B$**?',
      answer: { type: 'number', value: TWICE, tol: 0.01 },
      hint: 'How does a straight wire\'s field depend on $r$: $1/r$ or $1/r^2$?',
      solution: [
        'Same wire, same current; only the distance changes. A long straight wire has $B = \\dfrac{\\mu_0 I}{2\\pi r}$, which falls off as $1/r$, not $1/r^2$ (that is the point charge).',
        `Why $1/r$: by symmetry the field is spread around a circle of circumference $2\\pi r$, and the circulation $B(2\\pi r)$ is fixed at $\\mu_0 I$. Doubling $r$ from 3 cm to 6 cm therefore divides the field by 2: $B_6 = ${fx(TWICE, 1)}\\,B$.`,
        `Check with numbers, for a 5 A wire: $${fx(uT(wireB(5, 0.03)), 1)}\\ \\mu\\text{T}$ at 3 cm, $${fx(uT(wireB(5, 0.06)), 1)}\\ \\mu\\text{T}$ at 6 cm.`,
      ],
    },
    {
      id: 'wire-dir',
      kind: 'try',
      title: 'Which way at P?',
      say: 'Use the grip rule on this one.',
      prompt: 'A long wire carries current **out of the page** ($\\odot$). Which numbered arrow shows the direction of its magnetic field at point P?',
      figure(s) {
        perpMark(s, QW.x, QW.y, 'out', { r: 30, color: C.teal, width: 5, visible: true });
        s.tex('I', { x: QW.x, y: QW.y + 70, size: 50, color: C.teal });
        s.dot(QP[0], QP[1], { r: 10, color: C.ink });
        s.tex('P', { x: QP[0] - 40, y: QP[1] + 40, size: 50 });
        for (const [k, [ux, uy]] of Object.entries(ARROWS)) {
          s.arrow(QP[0] + ux * 20, QP[1] + uy * 20, QP[0] + ux * 150, QP[1] + uy * 150, { color: C.purple, width: 6 });
          s.tex(String(ARROW_N[k]), { x: QP[0] + ux * 190, y: QP[1] + uy * 190, size: 54, color: C.purple });
        }
      },
      answer: { type: 'choice', value: WIRE_DIR },
      choices: [
        { id: 'up', label: 'Arrow 1 (up the page)', why: 'Right: thumb out of the page, fingers curl counterclockwise, and counterclockwise on the right side of the wire is up.' },
        { id: 'right', label: 'Arrow 2 (away from the wire)', why: 'Pointing away from the wire is what a positive line charge\'s electric field does. B circles the wire.' },
        { id: 'down', label: 'Arrow 3 (down the page)', why: 'That is the clockwise sense, which belongs to a current into the page (or the left hand).' },
        { id: 'left', label: 'Arrow 4 (toward the wire)', why: 'B never points toward or away from a straight wire; it is tangent to circles around it.' },
      ],
      hint: 'Point your right thumb toward you (out of the page). Which way do your fingers go on the right side of the wire?',
      solution: [
        'Grip the wire with your right thumb pointing out of the page, toward you: your fingers curl **counterclockwise**.',
        `B is tangent to the circle through P. On the right side of the wire, counterclockwise means **${WIRE_DIR}**: arrow ${ARROW_N[WIRE_DIR]}.`,
        'The field circles the wire; it never points toward or away from it. That radial pattern belongs to the electric field of a line of charge.',
      ],
    },
    {
      id: 'triple-double',
      kind: 'try',
      title: 'More current, farther away',
      say: 'Now change two things at once.',
      prompt: 'At distance $r$ from a long wire with current $I$ the field is $B$. You triple the current and move to $2r$. The field there is…',
      answer: { type: 'choice', value: TD_ANSWER },
      choices: TD_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Write $B \\propto I/r$ and apply both factors.',
      solution: [
        '$B = \\dfrac{\\mu_0 I}{2\\pi r}$: everything except $I$ and $r$ is a constant, so $B$ scales as $I/r$ and we can work with ratios.',
        `New field: $\\dfrac{B'}{B} = \\dfrac{3I/(2r)}{I/r} = \\dfrac32$, so $B' = ${fx(TD, 1)}\\,B$.`,
        'Check: more current strengthens the field, distance weakens it, and the tripling wins over the halving. The common slip is $1/r^2$ (giving $0.75\\,B$), which belongs to a point charge, not a long wire.',
      ],
    },
    // ------------------------------------------------ superposition
    {
      id: 'two-wires',
      title: 'Fields add as vectors',
      scene(s) {
        const opp = s.path(wireLinesD(W_OPP), { color: C.purple, width: 2, opacity: 0.75, visible: false });
        const same = s.path(wireLinesD(W_SAME), { color: C.purple, width: 2, opacity: 0.75, visible: false });
        const m1 = perpMark(s, W_OPP[0].x, W_OPP[0].y, 'out', { r: 18, color: C.teal, width: 3.5 });
        const m2 = perpMark(s, W_OPP[1].x, W_OPP[1].y, 'in', { r: 18, color: C.teal, width: 3.5 });
        const [mx, my] = MID;
        const b1 = vec(s, mx - 30, my, mx - 30 + MID_OPP[0][0], my + MID_OPP[0][1], { color: C.purple, width: 5, label: '\\vec B_1', size: 30 });
        const b2 = vec(s, mx + 30, my, mx + 30 + MID_OPP[1][0], my + MID_OPP[1][1], { color: C.purple, width: 5, label: '\\vec B_2', size: 30 });
        const sum = s.tex('B = B_1 + B_2', { x: 480, y: 530, size: 34, color: C.green, visible: false });
        const zero = s.tex('B = 0\\ \\text{midway}', { x: 480, y: 530, size: 34, color: C.green, visible: false });
        const net = s.tex('\\text{far away: like one wire with } 2I', { x: 480, y: 50, size: 32, visible: false });
        return { opp, same, m1, m2, b1, b2, sum, zero, net };
      },
      steps: [
        {
          say: 'Put two wires through the page, with opposite currents: one out of the page, one into it.',
          do: async (s, o) => {
            await s.all(o.m1.fadeIn(), o.m2.fadeIn());
            await o.opp.fadeIn({ duration: 900 });
          },
        },
        {
          say: 'Near each wire, the field circles that wire. Between them, both fields point the same way, so they add, and the lines crowd together.',
          do: async (s, o) => {
            await o.b1.draw();
            await o.b2.draw();
            await o.sum.fadeIn();
          },
        },
        {
          say: 'Now give both wires the same current. Between them, the two fields point opposite ways and cancel.',
          do: async (s, o) => {
            o.m2.setDir('out');
            await s.all(o.opp.fadeOut(), o.same.fadeIn({ duration: 900 }), o.sum.fadeOut());
            const [mx, my] = MID;
            await o.b2.pointTo(mx + 30, my, mx + 30 + MID_SAME[1][0], my + MID_SAME[1][1]);
            await o.zero.fadeIn();
          },
        },
        {
          say: 'Far away, the lines circle the whole pair, as if it were one wire carrying the total current.',
          do: async (s, o) => {
            await s.all(o.b1.fadeOut(), o.b2.fadeOut());
            await o.net.fadeIn();
          },
        },
      ],
    },
    {
      id: 'no-monopoles',
      title: 'Magnetic field lines never end',
      scene(s) {
        const pos = s.dot(130, 230, { r: 22, color: C.red, visible: false });
        const neg = s.dot(370, 230, { r: 22, color: C.blue, visible: false });
        const eLines = s.group(
          s.arrow(155, 230, 345, 230, { color: C.orange, width: 3, visible: false }),
          ...[-80, -40, 40, 80].map((h) => s.path(`M150 ${230 + Math.sign(h) * 12}Q250 ${230 + h * 1.6} 350 ${230 + Math.sign(h) * 12}`, { color: C.orange, width: 3, visible: false })),
        );
        const eLab = s.tex('\\vec E:\\ \\text{starts at } +,\\ \\text{ends at } -', { x: 250, y: 380, size: 30, visible: false });
        const wm = perpMark(s, 700, 230, 'out', { r: 14, color: C.teal });
        const loops = s.group(...[50, 95, 140].map((r) => ring(s, 700, 230, r)));
        const bLab = s.tex('\\vec B:\\ \\text{closed loops}', { x: 700, y: 410, size: 30, visible: false });
        const mag = s.group(
          s.rect(300, 470, 180, 60, { color: C.red, width: 3, visible: false }),
          s.rect(480, 470, 180, 60, { color: C.blue, width: 3, visible: false }),
          s.tex('N', { x: 390, y: 500, size: 34, color: C.red, visible: false }),
          s.tex('S', { x: 570, y: 500, size: 34, color: C.blue, visible: false }),
        );
        const halfA = s.group(
          s.rect(200, 470, 120, 60, { color: C.red, width: 3, visible: false }),
          s.rect(320, 470, 120, 60, { color: C.blue, width: 3, visible: false }),
          s.tex('N', { x: 260, y: 500, size: 32, color: C.red, visible: false }),
          s.tex('S', { x: 380, y: 500, size: 32, color: C.blue, visible: false }),
        );
        const halfB = s.group(
          s.rect(520, 470, 120, 60, { color: C.red, width: 3, visible: false }),
          s.rect(640, 470, 120, 60, { color: C.blue, width: 3, visible: false }),
          s.tex('N', { x: 580, y: 500, size: 32, color: C.red, visible: false }),
          s.tex('S', { x: 700, y: 500, size: 32, color: C.blue, visible: false }),
        );
        return { pos, neg, eLines, eLab, wm, loops, bLab, mag, halfA, halfB };
      },
      steps: [
        {
          say: 'Notice something about those lines. Electric field lines start on plus charges and end on minus charges.',
          do: async (s, o) => {
            await s.all(o.pos.draw(), o.neg.draw());
            await o.eLines.fadeIn();
            await o.eLab.fadeIn();
          },
        },
        {
          say: 'Magnetic field lines have no ends. They always close on themselves, because there are no magnetic "charges", no monopoles.',
          do: async (s, o) => {
            await o.wm.fadeIn();
            await o.loops.fadeIn();
            await o.bLab.fadeIn();
          },
        },
        {
          say: 'Cut a bar magnet in half, and you just get two smaller magnets, each with a north and a south.',
          do: async (s, o) => {
            await o.mag.fadeIn();
            await s.all(o.mag.fadeOut(), o.halfA.fadeIn(), o.halfB.fadeIn());
          },
        },
      ],
    },
    {
      id: 'midpoint',
      kind: 'try',
      title: 'Midway between two wires',
      say: 'Which way do the two fields point between the wires?',
      prompt: 'Two long parallel wires, 10 cm apart, carry **equal currents in opposite directions**. At the point midway between them, the net magnetic field is…',
      answer: { type: 'choice', value: MID_ANSWER },
      choices: MID_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Use the grip rule on each wire separately at the midpoint, then add the two vectors.',
      solution: [
        'Each wire alone gives the same magnitude at the midpoint, $\\dfrac{\\mu_0 I}{2\\pi (5\\ \\text{cm})}$, because both are 5 cm away.',
        'Grip rule: with one current out of the page and one into it, both circles point the same way in the gap between the wires (for out on the left and in on the right, both point up the page).',
        `So the vectors add: the net field is $${fx(MID_RATIO, 0)}$ times one wire's field. With equal currents in the same direction they would cancel instead.`,
      ],
    },
    {
      id: 'two-wire-workout',
      kind: 'workout',
      title: 'Superposing two wires',
      say: 'Put numbers on it: add the fields of two wires.',
      prompt: TWO_WIRE.prompt,
      answer: TWO_WIRE.answer,
      hints: TWO_WIRE.hints,
      solution: TWO_WIRE.solution,
      rubric: [
        'Used the distance from each wire to the midpoint ($d/2$), in meters.',
        'Computed each field with $B = \\mu_0 I/(2\\pi r)$.',
        'Decided from the grip rule whether the fields add or subtract between the wires.',
        'Converted tesla to microtesla.',
      ],
      generate(rand) {
        const I1 = rand.int(2, 12);
        let I2 = rand.int(1, 12);
        while (I2 === I1) I2 = rand.int(1, 12);
        return twoWireItem({ I1, I2, d: rand.pick([2, 4, 5, 8, 10]), same: rand.pick([true, false]) });
      },
    },
    // ------------------------------------------------ loops and solenoids
    {
      id: 'biot-savart',
      title: 'Adding up the pieces',
      scene(s) {
        const cx = 330;
        const cy = 310;
        const R = 170;
        const loop = s.circle(cx, cy, R, { color: C.ink, width: 6, visible: false });
        const curr = s.group(...[0, 1, 2, 3].map((k) => {
          const th = (k * Math.PI) / 2 + Math.PI / 4;
          const px = cx + R * Math.cos(th);
          const py = cy - R * Math.sin(th);
          const tx = -Math.sin(th);
          const ty = -Math.cos(th);
          return s.arrow(px - tx * 25, py - ty * 25, px + tx * 25, py + ty * 25, { color: C.teal, width: 5, visible: false });
        }));
        const pieces = Array.from({ length: 8 }, (_, k) => {
          const a = (k * Math.PI) / 4;
          const a2 = a + 0.25;
          const p = (t) => `${(cx + R * Math.cos(t)).toFixed(1)} ${(cy - R * Math.sin(t)).toFixed(1)}`;
          return s.path(`M${p(a)}A${R} ${R} 0 0 0 ${p(a2)}`, { color: C.yellow, width: 12, visible: false });
        });
        const center = perpMark(s, cx, cy, 'out', { r: 10, color: C.purple, width: 3 });
        const law = s.tex('d\\vec B \\propto \\dfrac{I\\, d\\vec\\ell \\times \\hat r}{r^2}', { x: 720, y: 168, size: 40, visible: false });
        const name = s.text('Biot–Savart law', { x: 720, y: 80, size: 32, color: C.muted, visible: false });
        const sum = s.tex('\\vec B = \\textstyle\\sum d\\vec B', { x: 720, y: 270, size: 38, visible: false });
        const res = s.tex('B_{\\text{center}} = \\dfrac{\\mu_0 I}{2R}', { x: 720, y: 400, size: 44, color: C.green, visible: false });
        return { loop, curr, pieces, center, law, name, sum, res };
      },
      steps: [
        {
          say: 'For any other shape of wire, the rule is the Biot-Savart law. Chop the wire into tiny pieces.',
          do: async (s, o) => {
            await s.all(o.loop.draw(), o.curr.fadeIn());
            await s.all(o.name.fadeIn(), o.law.write());
            await s.stagger(o.pieces.map((p) => () => p.fadeIn({ duration: 200 })), 120);
          },
        },
        {
          say: 'Each piece of current makes a little field, and you add up the contributions from every piece: the magnetic version of superposition.',
          do: async (s, o) => {
            await o.center.fadeIn();
            await o.center.scaleTo(2.6, { duration: 1600 });
            await o.sum.fadeIn();
          },
        },
        { say: 'For a circular loop, it gives $\\frac{\\mu_0 I}{2R}${mu naught I over two R} at the center.', do: (s, o) => o.res.write() },
        {
          say: 'The next figure computes its field lines exactly that way.',
          do: (s, o) => s.all(...o.pieces.map((p) => p.fadeOut()), o.res.indicate()),
        },
      ],
    },
    {
      id: 'one-loop',
      title: 'One loop, seen edge-on',
      scene(s) {
        const st = stack(s, 0);
        const right = s.arrow(440, AXIS_Y, 540, AXIS_Y, { color: C.purple, width: 6, visible: false });
        const magnet = s.group(
          s.rect(380, AXIS_Y - 22, 100, 44, { color: C.muted, width: 2, dash: true, visible: false }),
          s.rect(480, AXIS_Y - 22, 100, 44, { color: C.muted, width: 2, dash: true, visible: false }),
          s.tex('S', { x: 430, y: AXIS_Y + 50, size: 30, color: C.muted, visible: false }),
          s.tex('N', { x: 530, y: AXIS_Y + 50, size: 30, color: C.muted, visible: false }),
        );
        return { st, right, magnet };
      },
      steps: [
        {
          say: 'Here\'s one loop of wire, seen edge-on. Current comes out of the page at the top, and goes in at the bottom.',
          do: async (s, o) => {
            await o.st.outline.fadeIn();
            await o.st.marks.fadeIn();
          },
        },
        {
          say: 'Near each crossing, the field circles the wire. Through the middle of the loop, all those circles point the same way: to the right.',
          do: async (s, o) => {
            await o.st.lines.fadeIn({ duration: 1200 });
            await o.right.draw();
          },
        },
        {
          say: 'And far away, the pattern is a dipole, the same shape as a bar magnet\'s.',
          do: async (s, o) => {
            await o.right.fadeOut();
            await o.magnet.fadeIn();
          },
        },
      ],
    },
    {
      id: 'solenoid',
      title: 'Stacking loops into a solenoid',
      scene(s) {
        const sts = [0, 1, 2, 3].map((k) => stack(s, k));
        for (const k of ['outline', 'marks', 'lines']) sts[0][k].show();
        const labels = [1, 2, 4, 8].map((n) => s.tex(`${n}\\ \\text{loop${n > 1 ? 's' : ''}}`, { x: 60, y: 52, size: 34, anchor: [0, 0.5], visible: n === 1 }));
        const inside = s.text('uniform inside', { x: 790, y: 52, size: 30, color: C.purple, visible: false });
        return { sts, labels, inside };
      },
      steps: [
        {
          say: 'Two loops with the same current. Their fields add up inside, where they point the same way, and partly cancel in the gap outside.',
          do: (s, o) => s.all(stackOut(s, o.sts[0]), o.labels[0].fadeOut(), stackIn(s, o.sts[1]), o.labels[1].fadeIn()),
        },
        {
          say: 'Four loops. The field inside is getting straighter and more even. The lines now enter at the left end and leave at the right, like a stubby magnet.',
          do: (s, o) => s.all(stackOut(s, o.sts[1]), o.labels[1].fadeOut(), stackIn(s, o.sts[2]), o.labels[2].fadeIn()),
        },
        {
          say: 'Eight closely spaced loops make a solenoid. Inside, the lines are nearly parallel and evenly spaced: a uniform field. Outside, the same lines spread over a huge area, so the field there is weak.',
          do: async (s, o) => {
            await s.all(stackOut(s, o.sts[2]), o.labels[2].fadeOut(), stackIn(s, o.sts[3]), o.labels[3].fadeIn());
            await o.inside.fadeIn();
          },
          hold: 2500,
        },
      ],
    },
    {
      id: 'electromagnet',
      title: 'An electromagnet',
      scene(s) {
        const st = stack(s, 3, { visible: true });
        const N = s.tex('N', { x: st.right + 60, y: AXIS_Y - LOOP_R - 30, size: 40, color: C.red, visible: false });
        const S = s.tex('S', { x: st.left - 60, y: AXIS_Y - LOOP_R - 30, size: 40, color: C.blue, visible: false });
        const ctrl = s.tex('\\text{off}\\ \\cdot\\ \\text{reverse}\\ \\cdot\\ B \\propto I', { x: 480, y: 545, size: 34, visible: false });
        return { st, N, S, ctrl };
      },
      steps: [
        {
          say: 'A long, tightly wound solenoid behaves like a bar magnet: lines come out of one end, north, and go back in at the other, south.',
          do: async (s, o) => {
            await o.N.fadeIn();
            await o.S.fadeIn();
          },
        },
        {
          say: 'But unlike a magnet, you can switch it off, reverse it, and set its strength with the current.',
          do: async (s, o) => {
            await o.ctrl.fadeIn();
            await o.st.lines.animate({ opacity: 0.15 }, { duration: 500 });
            await o.st.lines.animate({ opacity: 0.8 }, { duration: 500 });
          },
        },
        { say: 'That\'s an electromagnet. And every line is a closed loop.', do: (s, o) => o.st.lines.indicate() },
      ],
    },
    {
      id: 'solenoid-field',
      title: 'B inside a solenoid',
      scene(s) {
        const eq = s.tex('B = \\mu_0\\, \\part{n}{n}\\, I', { x: 480, y: 130, size: 60, visible: false });
        const nDef = s.tex('n = \\dfrac{N}{\\ell}\\ \\ \\text{turns per meter}', { x: 480, y: 260, size: 40, color: C.yellow, visible: false });
        const box = s.rect(240, 360, 480, 120, { color: C.muted, width: 3, visible: false });
        const field = s.group(...[385, 420, 455].map((y) => s.arrow(270, y, 690, y, { color: C.purple, width: 4, visible: false })));
        const out = s.text('outside: B ≈ 0', { x: 480, y: 540, size: 30, color: C.muted, visible: false });
        return { eq, nDef, box, field, out };
      },
      steps: [
        { say: 'Inside a long solenoid, B equals mu naught n I.', do: (s, o) => o.eq.write() },
        {
          say: 'The field is uniform, the same everywhere inside, and it depends only on the current and n, the number of turns per meter.',
          do: async (s, o) => {
            await s.all(o.box.fadeIn(), o.field.fadeIn());
            o.eq.color('n', C.yellow);
            await o.nDef.fadeIn();
          },
        },
        {
          say: 'Not the total number of turns. Outside, the field is nearly zero.',
          do: async (s, o) => {
            await s.ring([o.eq, 'n'], { color: 'yellow' });
            await o.out.fadeIn();
          },
        },
      ],
    },
    {
      id: 'stretch',
      kind: 'try',
      title: 'Stretching a solenoid',
      say: 'Here\'s the classic trap about solenoids.',
      prompt: 'A solenoid with 500 turns, 20 cm long, carries 2 A. You stretch it to 40 cm (same 500 turns, same current). The field inside…',
      answer: { type: 'choice', value: ['doubles', 'same', 'halves', 'quarter'][[2, 1, 0.5, 0.25].findIndex((r) => Math.abs(r - STRETCH) < 1e-9)] },
      choices: [
        { id: 'doubles', label: 'doubles, because it is longer', why: 'Length is in the denominator of $n = N/\\ell$: a longer coil with the same turns has fewer turns per meter.' },
        { id: 'same', label: 'stays the same, since $N$ and $I$ did not change', why: 'The field depends on turns per meter, $n$, not on the total $N$.' },
        { id: 'halves', label: 'halves', why: 'Right: $n = N/\\ell$ halves when $\\ell$ doubles, and $B = \\mu_0 n I$ halves with it.' },
        { id: 'quarter', label: 'drops to a quarter', why: '$B$ is proportional to $n$, not $n^2$, and $n$ only halved.' },
      ],
      hint: 'Which quantity in $B = \\mu_0 n I$ changed when you stretched the coil?',
      solution: [
        'Inside a long solenoid $B = \\mu_0 n I$, where $n = N/\\ell$ is the number of turns **per meter**: Ampère\'s law counts the turns a path of length $\\ell$ encloses, so the density of turns is what matters.',
        `Stretching takes $n$ from $500/(0.20\\ \\text{m}) = 2500\\ \\text{m}^{-1}$ to $500/(0.40\\ \\text{m}) = 1250\\ \\text{m}^{-1}$, so $B$ goes from $${fx(mT(solenoidB(2500, 2)), 2)}$ mT to $${fx(mT(solenoidB(1250, 2)), 2)}$ mT: **halved**.`,
        'Check: the same current through turns spaced twice as far apart gives half the field; the solenoid\'s radius does not appear at all.',
      ],
    },
    {
      id: 'rank-solenoids',
      kind: 'try',
      title: 'Rank the solenoids',
      say: 'Rank these three by the field inside.',
      prompt: 'Three long solenoids. **A**: 200 turns, 10 cm long, 1 A. **B**: 400 turns, 40 cm long, 2 A. **C**: 100 turns, 5 cm long, 3 A. Rank the fields inside, largest first.',
      answer: { type: 'choice', value: RANK_KEY },
      choices: [
        { id: 'c-ab', label: '$C > A = B$', why: 'Right: $nI$ is $2000\\cdot1 = 2000$, $1000\\cdot2 = 2000$ and $2000\\cdot3 = 6000$ ampere-turns per meter.' },
        { id: 'b-c-a', label: '$B > C > A$', why: 'That ranks by total turns times current, $NI$. The field depends on turns per meter.' },
        { id: 'ac-b', label: '$A = C > B$', why: 'That compares turns per meter only and forgets the current: C carries three times A\'s current.' },
        { id: 'equal', label: 'All equal', why: 'Their $nI$ values differ: work out $N/\\ell$ times $I$ for each.' },
      ],
      hint: 'Compute $nI = (N/\\ell)\\,I$ for each solenoid.',
      solution: [
        '$B = \\mu_0 n I$, so compare $nI$ with $n = N/\\ell$.',
        'A: $n = 200/0.10 = 2000\\ \\text{m}^{-1}$, $nI = 2000$. B: $n = 400/0.40 = 1000\\ \\text{m}^{-1}$, $nI = 2000$. C: $n = 100/0.05 = 2000\\ \\text{m}^{-1}$, $nI = 6000$.',
        `So $B_C = ${fx(mT(SOL_B.C), 2)}$ mT $> B_A = B_B = ${fx(mT(SOL_B.A), 2)}$ mT.`,
        'Check: B has half A\'s turns per meter but twice the current, so they tie; C packs turns as densely as A and carries three times the current.',
      ],
    },
    {
      id: 'formulas',
      kind: 'blanks',
      title: 'The source formulas',
      say: 'Fill in the missing pieces.',
      prompt: 'Complete each formula, then evaluate the loop: $I = 4\\ \\text{A}$, $R = 5\\ \\text{cm}$ (answer in μT).',
      lines: [
        [{ tex: 'B_{\\text{wire}} = \\dfrac{\\mu_0 I}{\\blank{a}}', blanks: { a: { chips: ['2\\pi r', '4\\pi r^2', '2r', 'r^2'], answer: '2\\pi r', hint: 'The field spreads over a circle of circumference $2\\pi r$.' } } }],
        [{ tex: 'B_{\\text{solenoid}} = \\mu_0\\, \\blank{b}\\, I', blanks: { b: { chips: ['n', 'N', '\\ell', 'R'], answer: 'n', hint: 'Turns per meter.' } } }],
        [{ tex: '\\oint \\vec B\\cdot d\\vec\\ell = \\mu_0\\, \\blank{c}', blanks: { c: { chips: ['I_{\\text{enc}}', 'I_{\\text{total}}', 'Q_{\\text{enc}}'], answer: 'I_{\\text{enc}}', hint: 'Only current through the path counts.' } } }],
        [{ tex: 'B_{\\text{loop}} = \\dfrac{\\mu_0 I}{\\blank{d}} = \\blank{v}\\ \\mu\\text{T}', blanks: { d: { chips: ['2R', '2\\pi R', 'R^2'], answer: '2R' }, v: { answer: { type: 'number', value: LOOP_B, tol: LOOP_B * 0.015 }, hint: '$\\mu_0 (4)/(2 \\cdot 0.05)$ in tesla, times $10^6$.' } } }],
      ],
      solution: [
        'Wire: $B = \\mu_0 I/(2\\pi r)$, because Ampère\'s circle of circumference $2\\pi r$ around the wire has $B(2\\pi r) = \\mu_0 I$.',
        'Solenoid: $B = \\mu_0 n I$ with $n$ turns **per meter** (not the total $N$): a rectangular path of length $\\ell$ encloses $n\\ell$ turns.',
        'Ampère: the circulation equals $\\mu_0 I_{\\text{enc}}$, the net current through the path; currents outside it do not count.',
        `Loop center (Biot–Savart): $B = \\dfrac{\\mu_0 I}{2R} = \\dfrac{(4\\pi\\times10^{-7}\\ \\text{T·m/A})(4\\ \\text{A})}{2(0.05\\ \\text{m})} = ${fx(LOOP_B / 1e6 * 1e5, 2)}\\times10^{-5}\\ \\text{T} = ${fx(LOOP_B, 1)}\\ \\mu\\text{T}$.`,
        `Check: a straight wire with the same 4 A gives $\\mu_0 I/(2\\pi r) = ${fx(uT(wireB(4, 0.05)), 1)}\\ \\mu\\text{T}$ at 5 cm; the loop is $\\pi$ times stronger at its center because all of its wire is wrapped around that point.`,
      ],
    },
    {
      id: 'solenoid-workout',
      kind: 'workout',
      title: 'Field of a coil',
      say: 'Work out the field inside a real coil.',
      prompt: `A solenoid is $${SOLW.Lcm}\\ \\text{cm}$ long and has $${SOLW.N}$ turns carrying $I = ${SOLW.I}\\ \\text{A}$. Find the magnetic field near its center, **in mT**. ($\\mu_0 = 4\\pi\\times10^{-7}\\ \\text{T·m/A}$)`,
      answer: { type: 'number', value: SOLW_B, tol: SOLW_B * 0.015 },
      hints: [
        'Near the center of a long solenoid the field is uniform and given by Ampère\'s law: which formula, and which quantity in it is not the total number of turns?',
        'Use turns per meter: $n = N/\\ell$ with $\\ell$ in meters.',
        '$B = \\mu_0 n I$ gives tesla; multiply by 1000 for millitesla.',
      ],
      solution: [
        '**Picture.** Near the center of a long solenoid the field is uniform and along the axis; a rectangular Ampère path gives $B = \\mu_0 n I$ with $n$ the turns per meter.',
        `**Turns per meter.** $n = \\dfrac{N}{\\ell} = \\dfrac{${SOLW.N}}{${fx(SOLW.Lcm / 100, 2)}\\ \\text{m}} = ${fx(SOLW_n, 0)}\\ \\text{m}^{-1}$.`,
        `**Substitute.** $B = \\mu_0 n I = (4\\pi\\times10^{-7}\\ \\text{T·m/A})(${fx(SOLW_n, 0)}\\ \\text{m}^{-1})(${SOLW.I}\\ \\text{A}) = ${fx(SOLW_B / 1000, 5)}\\ \\text{T}$.`,
        `**Result.** $B \\approx ${fx(SOLW_B, 2)}\\ \\text{mT}$, the same anywhere near the center; the coil's radius does not enter.`,
        `**Check.** Units: $\\text{T·m/A}\\cdot\\text{m}^{-1}\\cdot\\text{A} = \\text{T}$. A few mT is about a hundred times Earth's field, typical of a lab coil. Using the total $N$ instead of $n$ would give $\\mu_0 NI$, which is not even in tesla (it is T·m): a sure sign of the wrong formula.`,
      ],
      rubric: [
        'Converted the length to meters and divided turns by length.',
        'Used $B = \\mu_0 n I$, not $\\mu_0 N I$.',
        'Gave the answer in mT with a sensible size (a few mT).',
      ],
    },
    // ------------------------------------------------ Ampère's law
    {
      id: 'ampere',
      title: 'Ampère\'s law',
      scene(s) {
        const path = s.path('M300 160C440 90 640 130 660 260C680 400 520 470 380 440C220 410 170 230 300 160Z', { color: C.ink, width: 3, dash: true, visible: false });
        const dl = s.group(...[[470, 117, 1, -0.05], [668, 300, 0.05, 1], [300, 432, -1, -0.3], [215, 280, 0.2, -1]].map(([x, y, ux, uy]) => s.arrow(x - ux * 22, y - uy * 22, x + ux * 26, y + uy * 26, { color: C.purple, width: 5, visible: false })));
        const iOut = perpMark(s, 400, 280, 'out', { r: 18, color: C.teal, width: 3.5 });
        const iIn = perpMark(s, 520, 330, 'in', { r: 18, color: C.teal, width: 3.5 });
        const iFar = perpMark(s, 820, 200, 'out', { r: 18, color: C.muted, width: 3.5 });
        const law = s.tex('\\oint \\vec B\\cdot d\\vec\\ell = \\mu_0\\, I_{\\text{enc}}', { x: 480, y: 508, size: 44, visible: false });
        const gauss = s.tex('\\text{like Gauss for } \\vec E', { x: 160, y: 60, size: 30, color: C.muted, visible: false });
        const no = s.tex('\\text{outside: no}', { x: 820, y: 250, size: 30, color: C.muted, visible: false });
        const shapes = s.tex('\\bigcirc\\ \\text{wire}\\quad \\square\\ \\text{solenoid}', { x: 740, y: 70, size: 30, color: C.green, visible: false });
        return { path, dl, iOut, iIn, iFar, law, gauss, no, shapes };
      },
      steps: [
        {
          say: 'For the wire and the solenoid there\'s a shortcut. Ampere\'s law plays the role for B that Gauss\'s law played for E.',
          do: (s, o) => o.gauss.fadeIn(),
        },
        {
          say: 'Draw any closed loop, and walk around it, adding up the part of B along your path.',
          do: async (s, o) => {
            await o.path.draw({ duration: 1200 });
            await o.dl.stagger('fadeIn', 250);
          },
        },
        {
          say: 'The total equals mu naught, times the current poking through the loop.',
          do: async (s, o) => {
            await o.iOut.fadeIn();
            await o.law.write();
          },
        },
        {
          say: 'Currents outside the path don\'t count, and currents through it in opposite directions cancel.',
          do: async (s, o) => {
            await s.all(o.iFar.fadeIn(), o.no.fadeIn());
            await o.iIn.fadeIn();
          },
        },
        { say: 'With a symmetric path, like a circle around a wire, or a rectangle through a solenoid, it hands you B directly.', do: (s, o) => o.shapes.fadeIn() },
      ],
    },
    {
      id: 'enclosed',
      kind: 'try',
      title: 'What counts as enclosed?',
      say: 'Which currents count?',
      prompt: 'A closed path encloses a wire with 3 A **into** the page and a wire with 5 A **out of** the page. A third wire with 4 A out of the page runs outside the path. The magnitude of $\\oint \\vec B\\cdot d\\vec\\ell$ around the path is…',
      answer: { type: 'choice', value: ENC_ANSWER },
      choices: ENC_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Only currents piercing the path count, with signs for direction.',
      solution: [
        'Ampère\'s law: $\\oint \\vec B\\cdot d\\vec\\ell = \\mu_0 I_{\\text{enc}}$, where $I_{\\text{enc}}$ is the **net** current piercing the path, counting one direction as positive and the other as negative.',
        'Inside: 5 A out and 3 A in, so $I_{\\text{enc}} = 5\\ \\text{A} - 3\\ \\text{A} = 2\\ \\text{A}$ (out of the page).',
        `So $\\left|\\oint \\vec B\\cdot d\\vec\\ell\\right| = \\mu_0\\cdot ${ENC}\\ \\text{A}$.`,
        'The 4 A wire outside does change $\\vec B$ along the path, but its contributions around the closed loop sum to zero.',
      ],
    },
    {
      id: 'ampere-wire',
      title: 'Ampère for a long wire',
      scene(s) {
        const cx = 260;
        const cy = 310;
        const m = perpMark(s, cx, cy, 'out', { r: 18, color: C.teal, width: 3.5, visible: true });
        const circ = s.circle(cx, cy, 150, { color: C.ink, width: 3, dash: true, visible: false });
        const field = ring(s, cx, cy, 150, { arrows: 6 });
        const rr = s.line(cx, cy, cx + 150, cy, { color: C.muted, width: 3, visible: false });
        const rl = s.tex('r', { x: cx + 75, y: cy - 22, size: 32, color: C.muted, visible: false });
        const l1 = s.tex('\\oint \\vec B\\cdot d\\vec\\ell = B\\,(2\\pi r)', { x: 500, y: 180, size: 40, anchor: [0, 0.5], visible: false });
        const l2 = s.tex('B\\,(2\\pi r) = \\mu_0 I', { x: 500, y: 290, size: 40, anchor: [0, 0.5], visible: false });
        const l3 = s.tex('B = \\dfrac{\\mu_0 I}{2\\pi r}', { x: 500, y: 410, size: 46, color: C.green, anchor: [0, 0.5], visible: false });
        return { m, circ, field, rr, rl, l1, l2, l3 };
      },
      steps: [
        {
          say: 'Take a circle of radius r, centered on the wire.',
          do: async (s, o) => {
            await o.circ.draw();
            await s.all(o.rr.draw(), o.rl.fadeIn());
          },
        },
        {
          say: 'By symmetry, B has the same size all the way around, and it points along the circle, so the circulation is just $B \\cdot 2\\pi r${B times two pi r}.',
          do: async (s, o) => {
            await s.all(o.circ.fadeOut(), o.field.fadeIn());
            await o.l1.write();
          },
        },
        {
          say: 'That equals $\\mu_0 I${mu naught I}, so $B = \\frac{\\mu_0 I}{2\\pi r}${B equals mu naught I over two pi r}: the wire\'s field, in two lines.',
          do: async (s, o) => {
            await o.l2.write();
            await o.l3.write();
          },
        },
      ],
    },
    {
      id: 'ampere-solenoid',
      title: 'Ampère for a solenoid',
      scene(s) {
        const xs = Array.from({ length: 11 }, (_, k) => 230 + k * 50);
        const top = s.group(...xs.map((x) => perpMark(s, x, 240, 'out', { r: 12, color: C.teal, width: 2.5 })));
        const bot = s.group(...xs.map((x) => perpMark(s, x, 420, 'in', { r: 12, color: C.teal, width: 2.5 })));
        top.show();
        bot.show();
        const field = s.group(...[290, 330, 370].map((y) => s.arrow(220, y, 740, y, { color: C.purple, width: 3.5, visible: false })));
        const rect = s.rect(370, 180, 200, 150, { color: C.ink, width: 3, dash: true, visible: false });
        const lb = s.brace(370, 170, 570, 170, { label: '\\ell', side: 'above', size: 32 });
        lb.hide();
        const l1 = s.tex('\\oint \\vec B\\cdot d\\vec\\ell = B\\,\\ell', { x: 300, y: 505, size: 38, visible: false });
        const l2 = s.tex('I_{\\text{enc}} = (n\\ell)\\, I', { x: 680, y: 505, size: 38, visible: false });
        const l3 = s.tex('B\\ell = \\mu_0 n \\ell I \\;\\Rightarrow\\; B = \\mu_0 n I', { x: 480, y: 62, size: 40, color: C.green, visible: false });
        return { top, bot, field, rect, lb, l1, l2, l3 };
      },
      steps: [
        {
          say: 'Now a long solenoid, cut lengthwise. Draw a rectangle with one long side of length ell inside, where the field is uniform, and the other side outside.',
          do: async (s, o) => {
            await o.field.fadeIn();
            await o.rect.draw();
            await o.lb.fadeIn();
          },
        },
        {
          say: 'Outside, B is nearly zero, and along the short sides it is perpendicular to the path, so only the inside side counts: $B\\ell${B times ell}.',
          do: (s, o) => o.l1.write(),
        },
        {
          say: 'The rectangle encloses $n\\ell${n ell} turns, each carrying I. So $B\\ell = \\mu_0 n \\ell I${B ell equals mu naught n ell I}, and B equals mu naught n I.',
          do: async (s, o) => {
            await o.l2.write();
            await o.l3.write();
          },
        },
      ],
    },
    {
      id: 'ampere-derivation',
      kind: 'workout',
      title: 'Inside a thick wire',
      say: 'Now use Ampère\'s law yourself, inside a wire.',
      prompt: 'A long straight wire of radius $R$ carries current $I$ spread **uniformly** over its cross-section. Use Ampère\'s law to derive the magnitude of $\\vec B$ at distance $r$ from the axis, both **inside** ($r < R$) and **outside** ($r > R$). Say where the field is largest.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'By symmetry B is tangent to circles around the axis with the same size all the way round: take a circle of radius $r$ as the path.',
        'Inside, only part of the current passes through the circle: the fraction of the area, $\\pi r^2/\\pi R^2$.',
        'Set $B(2\\pi r) = \\mu_0 I_{\\text{enc}}$ in each region and solve for $B$; then compare the two answers at $r = R$.',
      ],
      solution: [
        '**Path.** By cylindrical symmetry $\\vec B$ is tangent to circles about the axis and has the same magnitude all the way around one. Take a circle of radius $r$: $\\oint \\vec B\\cdot d\\vec\\ell = B\\,(2\\pi r)$.',
        '**Outside** ($r > R$): the circle encloses all the current, so $B(2\\pi r) = \\mu_0 I$ and $B = \\dfrac{\\mu_0 I}{2\\pi r}$, the same as a thin wire.',
        '**Inside** ($r < R$): the current density is uniform, so $I_{\\text{enc}} = I\\,\\dfrac{\\pi r^2}{\\pi R^2} = I\\,\\dfrac{r^2}{R^2}$. Then $B(2\\pi r) = \\mu_0 I \\dfrac{r^2}{R^2}$, so $B = \\dfrac{\\mu_0 I\\, r}{2\\pi R^2}$.',
        '**Shape.** $B$ grows linearly from zero on the axis, reaches its maximum $\\dfrac{\\mu_0 I}{2\\pi R}$ at the surface (both formulas agree at $r = R$), then falls as $1/r$.',
      ],
      rubric: [
        'Chose a circular Amperian path coaxial with the wire and justified $B$ constant and tangent on it.',
        'Wrote the circulation as $B(2\\pi r)$.',
        'Outside: used the full current and got $\\mu_0 I/(2\\pi r)$.',
        'Inside: enclosed current $I r^2/R^2$, giving $B = \\mu_0 I r/(2\\pi R^2)$.',
        'Checked the two results agree at $r = R$ and identified the maximum at the surface.',
      ],
    },
    // ------------------------------------------------ parallel currents
    {
      id: 'parallel-wires',
      title: 'Two wires push on each other',
      scene(s) {
        const w1 = wire(s, 300, 520, 300, 140, { I: 1, label: 'I_1', dots: false, side: -1 });
        const w2 = wire(s, 560, 520, 560, 140, { I: 1, label: 'I_2', dots: false, side: 1 });
        const bAt2 = s.group(...[200, 460].map((y) => perpMark(s, 600, y, 'in', { r: 12, fill: false })));
        const bLab = s.tex('\\vec B_1', { x: 650, y: 200, size: 32, color: C.purple, visible: false });
        const dB = s.brace(300, 120, 560, 120, { label: 'd', side: 'above', size: 30 });
        dB.hide();
        const e1 = s.tex('B_1 = \\dfrac{\\mu_0 I_1}{2\\pi d}', { x: 800, y: 90, size: 34, visible: false });
        const e2 = s.tex('F = I_2 \\ell B_1', { x: 800, y: 190, size: 34, visible: false });
        const e3 = s.tex('\\dfrac{F}{\\ell} = \\dfrac{\\mu_0 I_1 I_2}{2\\pi d}', { x: 800, y: 300, size: 38, color: C.green, visible: false });
        return { w1, w2, bAt2, bLab, dB, e1, e2, e3 };
      },
      steps: [
        {
          say: 'Since currents make fields, and currents feel fields, two wires push on each other.',
          do: async (s, o) => {
            await o.w1.draw();
            await o.w2.draw();
          },
        },
        {
          say: 'Wire one\'s field at wire two is $\\frac{\\mu_0 I_1}{2\\pi d}${mu naught I one over two pi d}.',
          do: async (s, o) => {
            await s.all(o.bAt2.fadeIn(), o.bLab.fadeIn(), o.dB.fadeIn());
            await o.e1.write();
          },
        },
        {
          say: 'Wire two feels a force from it, so the force per meter is $\\frac{\\mu_0 I_1 I_2}{2\\pi d}${mu naught, times I one, times I two, over two pi d}.',
          do: async (s, o) => {
            await o.e2.write();
            await o.e3.write();
          },
        },
      ],
    },
    {
      id: 'attract-repel',
      title: 'Same way attract, opposite repel',
      scene(s) {
        const w1 = wire(s, 300, 520, 300, 140, { I: 1, label: 'I_1', dots: false, side: -1, visible: true });
        const w2 = wire(s, 560, 520, 560, 140, { I: 1, label: 'I_2', dots: false, side: 1, visible: true });
        const bAt2 = s.group(...[200, 460].map((y) => perpMark(s, 600, y, 'in', { r: 12, fill: false, visible: true })));
        const sgn = F_SAME_DIR === 'left' ? -1 : 1;
        const f2 = vec(s, 560, 270, 560, 270, { color: C.ink, width: 7, label: '\\vec F_2', size: 32 });
        const f1 = vec(s, 300, 270, 300, 270, { color: C.ink, width: 7, label: '\\vec F_1', size: 32 });
        const num = s.tex(`10\\ \\text{A},\\ 1\\ \\text{cm}:\\ F/\\ell = ${fx(mT(F_DEMO), 1)}\\ \\text{mN/m}`, { x: 480, y: 60, size: 34, visible: false });
        const att = s.text('attract', { x: 430, y: 560 - 10, size: 32, color: C.green, visible: false });
        const rep = s.text('repel', { x: 430, y: 560 - 10, size: 32, color: C.green, visible: false });
        const trap = s.tex('\\text{charges: like repel} \\ne \\text{currents: like attract}', { x: 480, y: 108, size: 30, color: C.yellow, visible: false });
        return { w1, w2, bAt2, f1, f2, num, att, rep, trap, sgn };
      },
      steps: [
        { say: 'Here are two wires a centimeter apart, each carrying ten amps.', do: (s, o) => o.num.fadeIn() },
        {
          say: 'With currents in the same direction, they attract, with about two thousandths of a newton per meter.',
          do: async (s, o) => {
            o.f1.show();
            o.f2.show();
            await s.all(o.f2.pointTo(560, 270, 560 + o.sgn * 65, 270), o.f1.pointTo(300, 270, 300 - o.sgn * 65, 270));
            await o.att.fadeIn();
          },
        },
        {
          say: 'Switch wire two to the opposite direction, and they repel.',
          do: async (s, o) => {
            await o.w2.setCurrent(-1);
            const r = F_OPP_DIR === 'right' ? 1 : -1;
            await s.all(o.att.fadeOut(), o.f2.pointTo(560, 270, 560 + r * 90, 270), o.f1.pointTo(300, 270, 300 - r * 90, 270));
            await o.rep.fadeIn();
          },
        },
        { say: 'The opposite of what you\'d guess from like charges.', do: (s, o) => o.trap.fadeIn() },
      ],
    },
    {
      id: 'parallel',
      kind: 'try',
      title: 'Parallel currents',
      say: 'Check the direction rule.',
      prompt: 'Two long parallel wires carry currents in the **same** direction. What do they do?',
      answer: { type: 'choice', value: 'attract' },
      choices: [
        { id: 'attract', label: 'Attract each other', why: 'Right: each wire\'s field at the other gives $I\\vec\\ell\\times\\vec B$ pointing toward the first wire.' },
        { id: 'repel', label: 'Repel each other, like charges do', why: 'The like-charges rule is for electric forces. For currents, parallel attract and antiparallel repel.' },
        { id: 'nothing', label: 'Nothing: the field of each wire is parallel to the other wire', why: 'The field circles wire 1, so at wire 2 it is perpendicular to wire 2, and $\\vec F = I\\vec\\ell\\times\\vec B$ is not zero.' },
        { id: 'twist', label: 'Twist until the currents are opposite', why: 'The forces are along the line joining the wires, so there is no torque to twist them.' },
      ],
      hint: 'Find wire 1\'s field at wire 2 with the grip rule, then use $\\vec F = I\\vec\\ell\\times\\vec B$.',
      solution: [
        'Picture: both wires vertical in the page with current **up**, wire 1 on the left. Each wire sits in the other\'s field and feels $\\vec F = I\\vec\\ell\\times\\vec B$.',
        `Grip rule on wire 1 (thumb up): on its right side, where wire 2 is, $\\vec B_1$ points **into** the page. Then for wire 2: fingers up along $I_2$, curl into the page, thumb points **${F_SAME_DIR}**, toward wire 1.`,
        'By the same argument (or Newton\'s third law) wire 1 is pulled toward wire 2. **Parallel currents attract**, antiparallel currents repel: the opposite of the rule for charges.',
        `Check the size: $F/\\ell = \\mu_0 I_1 I_2/(2\\pi d)$; two wires 1 m apart carrying 1 A each pull with $${fx(F_1A1M * 1e7, 1)}\\times10^{-7}$ N per meter.`,
      ],
    },
    {
      id: 'force-ratio',
      kind: 'try',
      title: 'Scaling the force',
      say: 'One more scaling question.',
      prompt: 'Two parallel wires attract with force per meter $F/\\ell$. You double **both** currents and double the separation. The new force per meter is…',
      answer: { type: 'choice', value: FR_ANSWER },
      choices: FR_CHOICES.map(({ id, label, why }) => ({ id, label, why })),
      hint: 'Use $F/\\ell = \\mu_0 I_1 I_2 / (2\\pi d)$ and apply each factor.',
      solution: [
        '$F/\\ell = \\dfrac{\\mu_0 I_1 I_2}{2\\pi d}$.',
        `Doubling both currents multiplies the top by $2\\cdot2 = 4$; doubling $d$ divides by 2. Net: $4/2 = ${fx(FR, 0)}$.`,
        'Why each factor: the force on wire 2 is $I_2\\ell B_1$, and $B_1 = \\mu_0 I_1/(2\\pi d)$ grows with $I_1$ and falls as $1/d$. So each current counts once and the distance once, in the denominator.',
      ],
    },
    {
      id: 'mistakes',
      title: 'Four classic mistakes',
      scene(s) {
        const row = (tex, y) => s.tex(tex, { x: 80, y, size: 34, anchor: [0, 0.5], visible: false });
        const rows = [
          row('1.\\ \\text{wire: } B \\propto 1/r,\\ \\text{not } 1/r^2', 120),
          row('2.\\ \\vec B\\ \\text{circles the wire, never radial}', 220),
          row('3.\\ n = N/\\ell\\ \\text{(per meter), not } N', 320),
          row('4.\\ \\text{parallel currents attract}', 420),
        ];
        return { rows };
      },
      steps: [
        { say: 'Four classic mistakes. One: using one over r squared for a wire\'s field; for a long wire, it\'s one over r.', do: (s, o) => o.rows[0].fadeIn({ shift: [-20, 0] }) },
        { say: 'Two: drawing B pointing toward or away from the wire; it circles it.', do: (s, o) => o.rows[1].fadeIn({ shift: [-20, 0] }) },
        { say: 'Three: using the total number of turns in mu naught n I, instead of turns per meter.', do: (s, o) => o.rows[2].fadeIn({ shift: [-20, 0] }) },
        { say: 'And four: expecting parallel currents to repel like charges do. They attract.', do: (s, o) => o.rows[3].fadeIn({ shift: [-20, 0] }) },
      ],
    },
    {
      id: 'explain-solenoid',
      kind: 'explain',
      title: 'Why a solenoid\'s field is uniform',
      say: 'Last, explain it in your own words.',
      prompt: 'Using Ampère\'s law, explain why the field inside a long solenoid depends only on $n$ and $I$ (not on the radius, or on where you are inside), and why stretching the coil with the same turns weakens it.',
      points: [
        'A rectangular path with one side inside and one outside picks up only $B\\ell$ from the inside side (outside B ≈ 0, short sides perpendicular).',
        'It encloses $n\\ell$ turns, so $B\\ell = \\mu_0 n\\ell I$ and $B = \\mu_0 n I$.',
        'The inside side can sit at any distance from the axis and the result is the same, so B is uniform and the radius never appears.',
        'Stretching with the same $N$ lowers $n = N/\\ell$, so fewer turns are enclosed per meter of path and $B$ drops.',
      ],
    },
  ],
};

