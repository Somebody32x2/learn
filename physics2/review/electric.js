/**
 * Final review, section `electric` · Electric fields: charge and Coulomb's law, the electric field, Gauss's law and
 * electric potential (the "Electric fields" unit, Ch. 1–4), as four practice topics with generators. Every number comes
 * from physics2/model/electric.js, model/fields.js or review/_lib.js / _electric.js; physics2/tests/review-electric.test.js
 * re-derives each key by hand, for the fixed items and many seeds of every generator.
 *
 * Topics (ids linked from the lectures) and their items:
 *   charge     q-coulomb-scale, q-quantization, q-touch, q-polarize, n-electrons, n-coulomb, n-zero-force,
 *              wo-net-force (generated), w-force-2d, w-square, w-hanging
 *   field      q-dipole-midpoint, q-zero-point, q-zero-opposite, q-field-lines, q-electron-in-field, n-electron-accel,
 *              wo-midpoint-field (generated), wo-deflection, w-field-2d, w-ring, w-rod
 *   gauss      q-gauss-enclosed, q-flux-angle, q-cube-flux, q-conductor, q-distance-laws, blanks-distance, n-plates,
 *              wo-sphere (generated), wo-line-gauss, w-shell, w-coax
 *   potential  q-equipotential, q-equip-spacing, q-field-from-v, q-electron-speed, q-midpoint-potential, blanks-energy,
 *              n-plates-dv, wo-proton-speed (generated), wo-pair-work (generated), w-potential-points, w-release,
 *              explain-e-v
 * Generators (type → topic): net-force-line, force-2d, charge-share → charge; field-midpoint, field-2d, ring-axis →
 * field; sphere-inside, shell, coax → gauss; proton-speed, pair-work, potential-points, release-speed → potential.
 * Kinds: q-* quick choices (every option explained), n-* typed numbers, wo-* workouts (interlude beats, one checked
 * answer), w-* written problems with checkable parts (practice-bank items: answer / choice parts and parts on paper).
 */
import { C, FILL } from '../../lectern/src/core/stage.js';
import {
  E_CHARGE, M_E, M_P, coulomb, forceRatio, pointE, zeroFieldBetween, zeroForceOutside, lineE, sheetE, platesE, sphereE,
  deflection, gaussFlux, pointV, accelerate, flux, netCoulomb, chargeCount, forceInField, uniformDeltaV,
} from '../model/electric.js';
import { pointCharge, distance, plates, vector } from '../lib/phys.js';
import { fx, sig, sci, num, choices, quick, rad, eFromDrop, pairU } from './_lib.js';
import { ringE, ringPeak, rodE, hanging, shell, coax, fieldAt, potentialAt, angleOf, angSpec, typed } from './_electric.js';

const uC = 1e-6;
const nC = 1e-9;
const kTex = '(8.99 \\times 10^9)';

// ---------------------------------------------------------------- formatting and item pieces

/** A charge with its sign: +2.0 \ μC. */
const chg = (q, u = '\\mu\\text{C}', d = 1) => `${q < 0 ? '-' : '+'}${fx(Math.abs(q), d)}\\ ${u}`;
/** A signed value in TeX with a leading + for positives. */
const pm = (v, n = 3) => `${v > 0 ? '+' : ''}${sci(v, n)}`;
/** A signed number as a term after + or -: negatives in parentheses. */
const term = (v, n) => (v < 0 ? `(${n ? sci(v, n) : fx(v, 1)})` : n ? sci(v, n) : fx(v, 1));
const dirX = (v) => (v > 0 ? '+x' : '-x');
const dirY = (v) => (v > 0 ? '+y' : '-y');
/** A step value: lo..hi times d, rounded to clean decimals. */
const step = (rand, lo, hi, d) => Number((rand.int(lo, hi) * d).toFixed(4));
/** Order of a two- or three-row choice part, from the generator's rand (the right row is row 0). */
const order = (rand, n) => rand.pick(n === 2 ? [[0, 1], [1, 0]] : [[0, 1, 2], [1, 0, 2], [2, 1, 0], [1, 2, 0]]);

const ansPart = (label, prompt, spec, keyTex, solution) => ({ label, prompt, kind: 'answer', ...typed(spec, keyTex), solution: [solution].flat().join('\n\n') });
function choicePart(label, prompt, rows, solution, ord) {
  const c = choices(rows, ord);
  return { label, prompt, kind: 'choice', choices: c.choices, answer: c.answer.value, solution };
}
const paperPart = (label, prompt, solution) => ({ label, prompt, solution: [solution].flat().join('\n\n') });

/** A workout / typed builder's output as a practice-bank short-answer item (for the generators). */
const typedItem = (b, unit, n = 3) => ({ kind: 'answer', prompt: b.prompt, hints: b.hints, solution: b.solution, data: b.data, ...typed(b.answer, `${sci(b.answer.value, n)}\\ ${unit}`) });

/** A written builder's output as a generated practice-bank item (its `stage` draws the figure). */
const gen = (b) => ({ kind: 'written', ...b });

/** A written builder's output as a fixed section item: its stage function becomes the item's `figure(s)`. */
function written(id, title, type, b) {
  const { stage, ...rest } = b;
  return { id, kind: 'written', title, type, ...rest, ...(stage ? { figure: stage } : {}) };
}

// ---------------------------------------------------------------- figures (stage units: 960 × 600, y down)

/**
 * Points in metres [{ x, y, q?, label, at? }] (y up) fitted into the stage with axes through the origin. Charges
 * (q given) are drawn as point charges, other points as a dot with their label; `axes: false` leaves out the axes. marks: [{ a: [x, y], b: [x, y], label, side?, gap?,
 * off: [dx, dy] }] dimension lines (offset in stage px).
 */
function layoutFigure(s, pts, marks = [], { axes = true } = {}) {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(0, ...xs);
  const x1 = Math.max(0, ...xs);
  const y0 = Math.min(0, ...ys);
  const y1 = Math.max(0, ...ys);
  // 320 tall, centred a little high: the labels and dimension line under the lowest row stay above the bottom margin.
  // One scale for both axes, except that a short side is stretched to at least MIN px so close charges' labels clear.
  const MIN = 150;
  const sc = Math.min(520 / (x1 - x0 || 1), 320 / (y1 - y0 || 1));
  const sx = x1 > x0 ? Math.min(520 / (x1 - x0), Math.max(sc, MIN / (x1 - x0))) : sc;
  const sy = y1 > y0 ? Math.min(320 / (y1 - y0), Math.max(sc, MIN / (y1 - y0))) : sc;
  const cx = 480 - ((x0 + x1) / 2) * sx;
  const cy = 290 + ((y0 + y1) / 2) * sy;
  const X = (x) => cx + x * sx;
  const Y = (y) => cy - y * sy;
  if (axes) {
    s.line(X(x0) - 110, Y(0), X(x1) + 110, Y(0), { color: C.faint, width: 2, visible: true });
    s.line(X(0), Y(y0) + 90, X(0), Y(y1) - 70, { color: C.faint, width: 2, visible: true });
    s.tex('x', { x: X(x1) + 130, y: Y(0), size: 28, color: C.muted, visible: true });
    // beside the axis tip (left of it: a point label sits to the right of the top point)
    s.tex('y', { x: X(0) - 26, y: Y(y1) - 60, size: 28, color: C.muted, visible: true });
  }
  for (const m of marks) {
    const [dx, dy] = m.off ?? [0, 0];
    distance(s, X(m.a[0]) + dx, Y(m.a[1]) + dy, X(m.b[0]) + dx, Y(m.b[1]) + dy, { label: m.label, size: 26, side: m.side ?? 1, gap: m.gap ?? 8, visible: true });
  }
  for (const p of pts) {
    if (p.q !== undefined) pointCharge(s, X(p.x), Y(p.y), Math.sign(p.q), { r: 22, label: p.label, labelAt: p.at ?? 'below', size: 28, visible: true });
    else {
      s.circle(X(p.x), Y(p.y), 7, { color: C.ink, width: 0, fill: C.ink, visible: true });
      s.tex(p.label, { x: X(p.x) + 30, y: Y(p.y) - 26, size: 30, visible: true });
    }
  }
}

/** Two charges on the axes (q1 at the origin, q2 at (x2, 0)) and a point P at (0, py): the 2-D field and potential problems. */
const pairPointFigure = (q1, q2, x2, py) => (s) =>
  layoutFigure(
    s,
    [
      { x: 0, y: 0, q: q1, label: 'q_1', at: 'below' },
      { x: x2, y: 0, q: q2, label: 'q_2', at: 'below' },
      { x: 0, y: py, label: 'P' },
    ],
    [
      { a: [0, 0], b: [x2, 0], label: `${fx(x2, 2)}\\ \\text{m}`, off: [0, 70] },
      { a: [0, 0], b: [0, py], label: `${fx(py, 2)}\\ \\text{m}`, off: [-60, 0], side: -1, gap: 34 },
    ],
  );

/** A conductor's cross-section: a shell (or tube) of radii a < b around a central charge (sphere or line seen end-on). */
function shellFigure(s, { a, b, label, q }) {
  const cx = 480;
  const cy = 300;
  const sc = 230 / b;
  s.circle(cx, cy, b * sc, { color: C.ink, width: 3, fill: FILL.ink, visible: true });
  s.circle(cx, cy, a * sc, { color: C.ink, width: 3, fill: C.bg, visible: true });
  pointCharge(s, cx, cy, Math.sign(q), { r: 16, label, labelAt: 'below', size: 28, visible: true });
  distance(s, cx, cy, cx + a * sc * Math.SQRT1_2, cy - a * sc * Math.SQRT1_2, { label: 'a', size: 28, side: -1, visible: true });
  distance(s, cx, cy, cx - b * sc * Math.SQRT1_2, cy - b * sc * Math.SQRT1_2, { label: 'b', size: 28, side: 1, visible: true });
}

// ================================================================ Charge & Coulomb's law

// q-coulomb-scale: both charges doubled, distance tripled
const CS = forceRatio({ q1: 2, q2: 2, r: 3 });
const CS_LINEAR = CS * 3;
const CS_ONE = forceRatio({ q1: 2, q2: 1, r: 3 });
const CS_TIMES = forceRatio({ q1: 2, q2: 2, r: 1 / 3 });

// q-quantization: which net charge is possible (in multiples of e)
const QZ = { ok: 3 * E_CHARGE, half: 1.5 * E_CHARGE, small: 1.0e-19, tiny: 8.0e-20 };

// q-touch: identical metal spheres +6.0 μC and -2.0 μC touched, then put back
const TOUCH_EACH = (6 - 2) / 2;
const TOUCH_RATIO = forceRatio({ q1: TOUCH_EACH, q2: TOUCH_EACH }) / Math.abs(forceRatio({ q1: 6, q2: -2 }));
const TOUCH_WRONG = forceRatio({ q1: 4, q2: 4 }) / Math.abs(forceRatio({ q1: 6, q2: -2 }));

// n-electrons: -4.8 nC of extra electrons, in units of 10^10
const NE = chargeCount(4.8 * nC) / 1e10;
// n-coulomb: +3.0 μC and -5.0 μC, 12 cm apart
const NC = Math.abs(coulomb(3 * uC, -5 * uC, 0.12));
// n-zero-force: +9.0 μC at x = 0, -4.0 μC at x = 0.30 m
const NZ_D = zeroForceOutside(9, -4, 0.3);
const NZ_X = 0.3 + NZ_D;

/** Net force on q3 = +1 μC at x = b from q1 at x = 0 and q2 at x = a (0 < a < b). Charges in μC, distances in m. */
function netForceItem({ Q1, Q2, a, b }) {
  const q3 = 1 * uC;
  const F1 = coulomb(Q1 * uC, q3, b); // + means away from q1, i.e. +x
  const F2 = coulomb(Q2 * uC, q3, b - a); // + means away from q2, i.e. +x (q2 is to the left of q3)
  const Fx = F1 + F2;
  const big = Math.abs(F1) > Math.abs(F2) ? 1 : 2;
  return {
    prompt: `Three point charges lie on the $x$-axis: $q_1 = ${chg(Q1, '\\mu\\text{C}', 0)}$ at $x = 0$, $q_2 = ${chg(Q2, '\\mu\\text{C}', 0)}$ at $x = ${fx(a, 2)}\\ \\text{m}$ and $q_3 = +1\\ \\mu\\text{C}$ at $x = ${fx(b, 2)}\\ \\text{m}$. Use $k = 8.99 \\times 10^9\\ \\text{N}\\cdot\\text{m}^2/\\text{C}^2$. What is the $x$-component of the net force on $q_3$, **in mN** (negative if it points in $-x$)?`,
    answer: num(Fx * 1e3),
    hints: [
      'Superposition: find the force of each charge on $q_3$ separately, as if the other were absent, then add them as signed $x$-components.',
      'Each size is $k|q_iq_3|/r^2$ with $r$ the distance to $q_3$. Both sources sit to the left of $q_3$: a repulsion pushes it toward $+x$, an attraction pulls it toward $-x$.',
      `The separations are $${fx(b, 2)}\\ \\text{m}$ (from $q_1$) and $${fx(b - a, 2)}\\ \\text{m}$ (from $q_2$). Give each force its sign from its direction, then add.`,
    ],
    solution: [
      `**Picture.** All three charges lie on one line, so every force on $q_3$ is along $x$. $q_3$ is to the right of both sources: a repulsion pushes it toward $+x$, an attraction pulls it toward $-x$. $q_1$ ${Q1 > 0 ? 'repels' : 'attracts'} $q_3$ and $q_2$ ${Q2 > 0 ? 'repels' : 'attracts'} it.`,
      '**Law.** Coulomb’s law gives each pair force, $F = k\\dfrac{|q_iq_3|}{r^2}$; superposition says the net force is the vector (here: signed) sum.',
      `**From $q_1$** ($r = ${fx(b, 2)}\\ \\text{m}$): $F_1 = \\dfrac{${kTex}(${Math.abs(Q1)} \\times 10^{-6})(1 \\times 10^{-6})}{(${fx(b, 2)})^2} = ${sci(Math.abs(F1) * 1e3, 3)}\\ \\text{mN}$, toward $${dirX(F1)}$.`,
      `**From $q_2$** ($r = ${fx(b, 2)} - ${fx(a, 2)} = ${fx(b - a, 2)}\\ \\text{m}$): $F_2 = \\dfrac{${kTex}(${Math.abs(Q2)} \\times 10^{-6})(1 \\times 10^{-6})}{(${fx(b - a, 2)})^2} = ${sci(Math.abs(F2) * 1e3, 3)}\\ \\text{mN}$, toward $${dirX(F2)}$.`,
      `**Add.** $F_x = (${pm(F1 * 1e3)}) + (${pm(F2 * 1e3)}) = ${sci(Fx * 1e3, 3)}\\ \\text{mN}$, so the net force points toward $${dirX(Fx)}$.`,
      `**Check.** One source attracts and the other repels, so the two forces oppose and the net is their difference; it points the way of the larger, the force from $q_${big}$${big === 2 ? ' (closer, and distance enters squared)' : ''}.`,
    ],
    data: { Q1, Q2, a, b },
  };
}
function pickNetForce(rand) {
  for (;;) {
    const Q1 = rand.int(1, 9) * rand.pick([1, -1]);
    const Q2 = -Math.sign(Q1) * rand.int(1, 9);
    const a = step(rand, 2, 8, 0.05);
    const b = Number((a + step(rand, 2, 8, 0.05)).toFixed(4));
    const F1 = coulomb(Q1 * uC, uC, b);
    const F2 = coulomb(Q2 * uC, uC, b - a);
    if (Math.abs(F1 + F2) > 0.2 * Math.max(Math.abs(F1), Math.abs(F2))) return { Q1, Q2, a, b };
  }
}

/** Force on q0 at the origin from q1 at (x1, 0) and q2 at (0, y2) (μC, m): the 2-D superposition problem. */
function force2DItem({ q0, q1, x1, q2, y2 }) {
  const cs = [{ x: 0, y: 0, q: q0 * uC }, { x: x1, y: 0, q: q1 * uC }, { x: 0, y: y2, q: q2 * uC }];
  const [Fx, Fy] = netCoulomb(cs, 0);
  const F1 = Math.abs(coulomb(q0 * uC, q1 * uC, x1));
  const F2 = Math.abs(coulomb(q0 * uC, q2 * uC, y2));
  const F = Math.hypot(Fx, Fy);
  const ang = angleOf(Fx, Fy);
  const rep1 = q0 * q1 > 0;
  const rep2 = q0 * q2 > 0;
  const F1x = rep1 ? -F1 : F1; // q1 is on +x: repulsion pushes q0 toward -x
  const F2y = rep2 ? -F2 : F2;
  const ref = Math.atan2(Math.abs(Fy), Math.abs(Fx)) * (180 / Math.PI);
  const quad = Fx > 0 ? (Fy > 0 ? 'first' : 'fourth') : Fy > 0 ? 'second' : 'third';
  const N = '\\text{N}';
  return {
    prompt: `Three point charges: $q_0 = ${chg(q0)}$ at the origin, $q_1 = ${chg(q1)}$ at $(${fx(x1, 2)}\\ \\text{m}, 0)$ and $q_2 = ${chg(q2)}$ at $(0, ${fx(y2, 2)}\\ \\text{m})$. Find the net electric force on $q_0$. Use $k = 8.99 \\times 10^9\\ \\text{N}\\cdot\\text{m}^2/\\text{C}^2$.`,
    parts: [
      ansPart('(a)', `Magnitude of the force of $q_1$ on $q_0$, in N.`, num(F1), `${sci(F1, 3)}\\ ${N}`,
        `$F_1 = k|q_0q_1|/x_1^2 = ${kTex}(${fx(Math.abs(q0), 1)} \\times 10^{-6})(${fx(Math.abs(q1), 1)} \\times 10^{-6})/(${fx(x1, 2)})^2 = ${sci(F1, 3)}\\ ${N}$, ${rep1 ? 'a repulsion: toward $-x$' : 'an attraction: toward $+x$'}.`),
      ansPart('(b)', `Magnitude of the force of $q_2$ on $q_0$, in N.`, num(F2), `${sci(F2, 3)}\\ ${N}`,
        `$F_2 = k|q_0q_2|/y_2^2 = ${kTex}(${fx(Math.abs(q0), 1)} \\times 10^{-6})(${fx(Math.abs(q2), 1)} \\times 10^{-6})/(${fx(y2, 2)})^2 = ${sci(F2, 3)}\\ ${N}$, ${rep2 ? 'a repulsion: toward $-y$' : 'an attraction: toward $+y$'}.`),
      ansPart('(c)', 'The $x$-component of the net force, in N (with its sign).', num(Fx), `${sci(Fx, 3)}\\ ${N}`,
        `Only $\\vec F_1$ has an $x$-component: $F_x = ${sci(F1x, 3)}\\ ${N}$.`),
      ansPart('(d)', 'The $y$-component of the net force, in N (with its sign).', num(Fy), `${sci(Fy, 3)}\\ ${N}`,
        `Only $\\vec F_2$ has a $y$-component: $F_y = ${sci(F2y, 3)}\\ ${N}$.`),
      ansPart('(e)', 'The magnitude of the net force, in N.', num(F), `${sci(F, 3)}\\ ${N}`,
        `$|\\vec F| = \\sqrt{F_x^2 + F_y^2} = \\sqrt{(${sci(Fx, 3)})^2 + (${sci(Fy, 3)})^2} = ${sci(F, 3)}\\ ${N}$.`),
      ansPart('(f)', 'Its direction, in degrees counterclockwise from $+x$ (between $0$ and $360$).', angSpec(ang), `${fx(ang, 1)}^\\circ`,
        `Reference angle $\\arctan(|F_y|/|F_x|) = ${fx(ref, 1)}^\\circ$; the vector is in the ${quad} quadrant, so $\\theta = ${fx(ang, 1)}^\\circ$.`),
      paperPart('(g)', 'Sketch the three charges, the two forces on $q_0$ (each along the line to its source) and their resultant.',
        `$\\vec F_1$ lies on the $x$-axis pointing ${rep1 ? 'away from' : 'toward'} $q_1$, $\\vec F_2$ on the $y$-axis pointing ${rep2 ? 'away from' : 'toward'} $q_2$; the resultant is the diagonal of the rectangle they span, in the ${quad} quadrant.`),
    ],
    hints: [
      'Superposition: treat each source on its own. A force between two charges always lies along the line joining them.',
      'Here one source is on the $x$-axis and one on the $y$-axis, so each force has only one component. Decide each sense from attract / repel.',
      'Add the components, then $|\\vec F| = \\sqrt{F_x^2 + F_y^2}$ and the angle from $\\arctan(F_y/F_x)$, placed in the right quadrant.',
    ],
    solution: [
      `**Picture.** $q_1$ ${rep1 ? 'repels' : 'attracts'} $q_0$ along the $x$-axis, so $\\vec F_1$ points toward $${rep1 ? '-x' : '+x'}$; $q_2$ ${rep2 ? 'repels' : 'attracts'} it along the $y$-axis, so $\\vec F_2$ points toward $${rep2 ? '-y' : '+y'}$.`,
      '**Law.** Coulomb’s law for each pair, $F = k|q_0q_i|/r^2$, then superposition: add the force vectors by components.',
      `**Sizes.** $F_1 = ${kTex}(${fx(Math.abs(q0), 1)} \\times 10^{-6})(${fx(Math.abs(q1), 1)} \\times 10^{-6})/(${fx(x1, 2)})^2 = ${sci(F1, 3)}\\ ${N}$ and $F_2 = ${kTex}(${fx(Math.abs(q0), 1)} \\times 10^{-6})(${fx(Math.abs(q2), 1)} \\times 10^{-6})/(${fx(y2, 2)})^2 = ${sci(F2, 3)}\\ ${N}$.`,
      `**Components.** $F_x = ${sci(Fx, 3)}\\ ${N}$, $F_y = ${sci(Fy, 3)}\\ ${N}$, so $|\\vec F| = \\sqrt{F_x^2 + F_y^2} = ${sci(F, 3)}\\ ${N}$ at $\\theta = ${fx(ang, 1)}^\\circ$ from $+x$ (reference angle $${fx(ref, 1)}^\\circ$, ${quad} quadrant).`,
      `**Check.** The net force is larger than either piece but smaller than their sum ($${sci(F1 + F2, 3)}\\ ${N}$), as perpendicular vectors must give.`,
    ],
    rubric: [
      'Each force drawn along the line to its source, with the sense from attraction or repulsion.',
      'Resultant drawn as the vector sum, in the quadrant of the computed angle.',
    ],
    data: { q0, q1, x1, q2, y2 },
    stage: (s) =>
      layoutFigure(
        s,
        [
          { x: 0, y: 0, q: q0, label: 'q_0', at: 'below' },
          { x: x1, y: 0, q: q1, label: 'q_1', at: 'below' },
          { x: 0, y: y2, q: q2, label: 'q_2', at: 'right' },
        ],
        [
          { a: [0, 0], b: [x1, 0], label: `${fx(x1, 2)}\\ \\text{m}`, off: [0, 70] },
          { a: [0, 0], b: [0, y2], label: `${fx(y2, 2)}\\ \\text{m}`, off: [-60, 0], side: -1, gap: 34 },
        ],
      ),
  };
}
function pickForce2D(rand) {
  for (;;) {
    const p = { q0: rand.nonzero(-5, 5), q1: rand.nonzero(-9, 9), x1: step(rand, 2, 10, 0.05), q2: rand.nonzero(-9, 9), y2: step(rand, 2, 10, 0.05) };
    const F1 = Math.abs(coulomb(p.q0, p.q1, p.x1));
    const F2 = Math.abs(coulomb(p.q0, p.q2, p.y2));
    if (F1 / F2 > 0.2 && F1 / F2 < 5) return p;
  }
}

/** Four equal charges q (μC) on the corners of a square of side a (m): the force on one corner. */
function squareItem({ q, a }) {
  const cs = [{ x: 0, y: 0, q: q * uC }, { x: a, y: 0, q: q * uC }, { x: 0, y: a, q: q * uC }, { x: a, y: a, q: q * uC }];
  const [Fx, Fy] = netCoulomb(cs, 0);
  const Fadj = coulomb(q * uC, q * uC, a);
  const Fdiag = coulomb(q * uC, q * uC, a * Math.SQRT2);
  const F = Math.hypot(Fx, Fy);
  const N = '\\text{N}';
  return {
    prompt: `Four identical charges $q = ${chg(q)}$ sit on the corners of a square of side $a = ${fx(a, 2)}\\ \\text{m}$. Find the net electric force on the charge at the lower-left corner (take it as the origin, with the square in the first quadrant).`,
    parts: [
      ansPart('(a)', 'Magnitude of the force from **each** of the two adjacent charges, in N.', num(Fadj), `${sci(Fadj, 3)}\\ ${N}`,
        `$F_\\text{adj} = kq^2/a^2 = ${kTex}(${fx(q, 1)} \\times 10^{-6})^2/(${fx(a, 2)})^2 = ${sci(Fadj, 3)}\\ ${N}$, one along $-x$, one along $-y$ (repulsion).`),
      ansPart('(b)', 'Magnitude of the force from the charge on the opposite (diagonal) corner, in N.', num(Fdiag), `${sci(Fdiag, 3)}\\ ${N}`,
        `The diagonal is $a\\sqrt2$, so $F_\\text{diag} = kq^2/(2a^2) = F_\\text{adj}/2 = ${sci(Fdiag, 3)}\\ ${N}$, along the diagonal away from the square.`),
      ansPart('(c)', 'Magnitude of the net force, in N.', num(F), `${sci(F, 3)}\\ ${N}`,
        `Each component: $F_\\text{adj} + F_\\text{diag}\\cos 45^\\circ = ${sci(Math.abs(Fx), 3)}\\ ${N}$, so $|\\vec F| = \\sqrt2 \\times ${sci(Math.abs(Fx), 3)} = ${sci(F, 3)}\\ ${N}$.`),
      choicePart('(d)', 'Which way does the net force point?', [
        { label: 'Along the diagonal, away from the center of the square', why: 'Right: all three forces are repulsions with equal $x$ and $y$ parts, so the sum lies on the diagonal, pointing outward.' },
        { label: 'Along the diagonal, toward the center of the square', why: 'Like charges repel: every force on the corner charge points away from the others, never toward the center.' },
        { label: 'Along $-x$ only', why: 'The square is symmetric about its diagonal: the $y$ part equals the $x$ part, so the force cannot be along one axis.' },
        { label: 'Nowhere: the forces cancel', why: 'Cancelling needs forces in opposite directions; here all three point away from the square.' },
      ], 'By symmetry about the diagonal, $F_x = F_y$ (both negative here): the net force points along the diagonal, away from the square, at $225^\\circ$.', [1, 0, 2, 3]),
      paperPart('(e)', 'Draw the three forces on the corner charge and show how the components add.',
        'Two equal forces along $-x$ and $-y$ plus a half-size force along the outward diagonal; its $45^\\circ$ components add $F_\\text{diag}/\\sqrt2$ to each axis.'),
    ],
    hints: [
      'Superposition: three forces act on the corner charge, all repulsions. Which two are equal?',
      'The diagonal charge is $a\\sqrt2$ away, so its force is half of an adjacent one; split it into components at $45^\\circ$.',
      'By symmetry $F_x = F_y$; each is $F_\\text{adj} + F_\\text{diag}/\\sqrt2$. Then multiply by $\\sqrt2$ for the magnitude.',
    ],
    solution: [
      '**Picture.** Every other charge repels the corner charge, so each force points away from its source: two along the sides ($-x$ and $-y$), one along the diagonal, outward.',
      '**Law.** Coulomb’s law for each pair, $F = kq^2/r^2$, with $r = a$ for the sides and $r = a\\sqrt2$ for the diagonal; then add as vectors.',
      `**Sizes.** $F_\\text{adj} = ${kTex}(${fx(q, 1)} \\times 10^{-6})^2/(${fx(a, 2)})^2 = ${sci(Fadj, 3)}\\ ${N}$; $F_\\text{diag} = F_\\text{adj}/2 = ${sci(Fdiag, 3)}\\ ${N}$.`,
      `**Components.** $|F_x| = |F_y| = ${sci(Fadj, 3)} + ${sci(Fdiag, 3)}\\cos 45^\\circ = ${sci(Math.abs(Fx), 3)}\\ ${N}$, so $|\\vec F| = \\sqrt2\\,(${sci(Math.abs(Fx), 3)}) = ${sci(F, 3)}\\ ${N}$, along the diagonal away from the square.`,
      `**Check.** In closed form $F = \\dfrac{kq^2}{a^2}\\left(\\sqrt2 + \\tfrac12\\right) = ${sig(F / Fadj, 3)}\\,F_\\text{adj}$: more than any single force, less than the plain sum $2.5\\,F_\\text{adj}$.`,
    ],
    rubric: [
      'Three repulsive forces drawn with the right directions (two along the sides, one along the diagonal).',
      'The diagonal force split into equal $x$ and $y$ components.',
    ],
    data: { q, a },
    stage: (s) =>
      layoutFigure(
        s,
        [
          { x: 0, y: 0, q, label: 'q', at: 'below' },
          { x: a, y: 0, q, label: 'q', at: 'below' },
          { x: 0, y: a, q, label: 'q', at: 'above' },
          { x: a, y: a, q, label: 'q', at: 'above' },
        ],
        [{ a: [0, 0], b: [0, a], label: 'a', off: [-60, 0], side: -1 }],
        { axes: false },
      ),
  };
}

/** Two equal charges hung from one point on strings of length L (m), mass m (g), each string at theta (deg) from vertical. */
function hangingItem({ m, L, theta }) {
  const H = hanging({ m: m / 1000, L, theta: rad(theta) });
  return {
    prompt: `Two small identical spheres, each of mass $${fx(m, 1)}\\ \\text{g}$ and carrying the same charge $q$, hang from one point on insulating strings $${fx(L, 2)}\\ \\text{m}$ long. They repel and come to rest with each string at $${theta}^\\circ$ to the vertical. Find $q$ ($g = 9.8\\ \\text{m/s}^2$).`,
    parts: [
      ansPart('(a)', 'The distance between the spheres, in cm.', num(H.r * 100), `${sig(H.r * 100, 3)}\\ \\text{cm}`,
        `Each sphere is $L\\sin\\theta = ${fx(L, 2)}\\sin ${theta}^\\circ$ from the vertical through the support, so $r = 2L\\sin\\theta = ${sig(H.r, 3)}\\ \\text{m} = ${sig(H.r * 100, 3)}\\ \\text{cm}$.`),
      ansPart('(b)', 'The electric force on each sphere, in mN.', num(H.F * 1e3), `${sig(H.F * 1e3, 3)}\\ \\text{mN}`,
        `Balance: $T\\cos\\theta = mg$ and $T\\sin\\theta = F$, so $F = mg\\tan\\theta = (${sci(m / 1000, 3)})(9.8)\\tan ${theta}^\\circ = ${sci(H.F, 3)}\\ \\text{N} = ${sig(H.F * 1e3, 3)}\\ \\text{mN}$.`),
      ansPart('(c)', 'The charge $q$ on each sphere, in nC.', num(H.q / nC), `${sig(H.q / nC, 3)}\\ \\text{nC}`,
        `$F = kq^2/r^2$ gives $q = r\\sqrt{F/k} = (${sig(H.r, 3)})\\sqrt{${sci(H.F, 3)}/(8.99 \\times 10^9)} = ${sci(H.q, 3)}\\ \\text{C} = ${sig(H.q / nC, 3)}\\ \\text{nC}$.`),
      paperPart('(d)', 'Draw the free-body diagram of one sphere and write its two equilibrium equations.',
        'Three forces: weight $mg$ down, tension $T$ along the string, electric force $F$ horizontal, away from the other sphere. Vertical: $T\\cos\\theta = mg$. Horizontal: $T\\sin\\theta = F$.'),
    ],
    hints: [
      'Each sphere is in equilibrium under three forces: gravity, the string’s tension and the electric repulsion (horizontal).',
      'Dividing the horizontal equation by the vertical one removes $T$: $F = mg\\tan\\theta$.',
      'The separation is $2L\\sin\\theta$; then solve Coulomb’s law $F = kq^2/r^2$ for $q$.',
    ],
    solution: [
      '**Picture.** Each sphere hangs at rest: weight down, tension along the string, Coulomb repulsion horizontal (along the line between the spheres).',
      `**Geometry.** $r = 2L\\sin\\theta = 2(${fx(L, 2)})\\sin ${theta}^\\circ = ${sig(H.r, 3)}\\ \\text{m}$.`,
      `**Equilibrium.** $T\\sin\\theta = F$ and $T\\cos\\theta = mg$, so $F = mg\\tan\\theta = (${sci(m / 1000, 3)}\\ \\text{kg})(9.8\\ \\text{m/s}^2)\\tan ${theta}^\\circ = ${sci(H.F, 3)}\\ \\text{N}$.`,
      `**Coulomb.** $q = r\\sqrt{F/k} = (${sig(H.r, 3)})\\sqrt{\\dfrac{${sci(H.F, 3)}}{8.99 \\times 10^9}} = ${sci(H.q, 3)}\\ \\text{C} \\approx ${sig(H.q / nC, 3)}\\ \\text{nC}$.`,
      '**Check.** Tens to hundreds of nanocoulombs is typical for rubbed objects; a bigger charge would push the strings further apart (larger $\\theta$).',
    ],
    rubric: ['Free-body diagram with weight, tension and a horizontal electric force.', 'Both equilibrium equations, $T\\cos\\theta = mg$ and $T\\sin\\theta = F$.'],
    data: { m, L, theta },
  };
}

/** Two identical conducting spheres qa, qb (μC) at r (m), touched and put back. */
function shareItem({ qa, qb, r }, ord = [0, 1, 2]) {
  const each = (qa + qb) / 2;
  const F0 = Math.abs(coulomb(qa * uC, qb * uC, r));
  const F1 = Math.abs(coulomb(each * uC, each * uC, r));
  const before = qa * qb > 0 ? 'repulsive' : 'attractive';
  return {
    prompt: `Two identical small metal spheres carry $${chg(qa)}$ and $${chg(qb)}$ and sit $${fx(r, 2)}\\ \\text{m}$ apart (center to center). They are touched together and then put back at the same separation.`,
    parts: [
      ansPart('(a)', 'The magnitude of the force between them **before** touching, in N.', num(F0), `${sci(F0, 3)}\\ \\text{N}`,
        `$F = k|q_aq_b|/r^2 = ${kTex}(${fx(Math.abs(qa), 1)} \\times 10^{-6})(${fx(Math.abs(qb), 1)} \\times 10^{-6})/(${fx(r, 2)})^2 = ${sci(F0, 3)}\\ \\text{N}$ (${before}).`),
      ansPart('(b)', 'The charge on each sphere after touching, in μC (with its sign).', num(each), `${pm(each, 3)}\\ \\mu\\text{C}`,
        `Charge is conserved and identical conductors share it equally: $(${fx(qa, 1)} + ${term(qb)})/2 = ${pm(each, 3)}\\ \\mu\\text{C}$ each.`),
      ansPart('(c)', 'The magnitude of the force **after** touching, in N.', num(F1), `${sci(F1, 3)}\\ \\text{N}`,
        `$F' = k\\,q'^2/r^2 = ${kTex}(${fx(Math.abs(each), 1)} \\times 10^{-6})^2/(${fx(r, 2)})^2 = ${sci(F1, 3)}\\ \\text{N}$.`),
      choicePart('(d)', 'After touching, the force is…', [
        { label: 'Repulsive', why: 'Right: both spheres now carry the same charge, so they repel whatever happened before.' },
        { label: 'Attractive', why: 'Sharing leaves the two identical spheres with equal charges of one sign: like charges repel.' },
        { label: 'Zero', why: `The total charge is $${pm(qa + qb, 2)}\\ \\mu\\text{C}$, not zero, so each sphere keeps half of it.` },
      ], 'Equal charges of the same sign always repel.', ord),
      paperPart('(e)', 'Explain why the two spheres end up with equal charges, and which law fixes the total.',
        'Charge is conserved, so the total stays $q_a + q_b$. In contact the spheres form one conductor; charge moves until there is no field pushing it from one to the other, and for identical spheres that happens when each carries the same charge, half of the total.'),
    ],
    rubric: ['Charge conservation fixes the total; symmetry of identical spheres gives equal halves.'],
    hints: [
      'Touching lets charge flow until identical spheres are at the same potential: they end with equal charges.',
      'Charge is conserved: the total $q_a + q_b$ is split in half. Then Coulomb’s law again with the new charges.',
    ],
    solution: [
      `**Before.** $F = k|q_aq_b|/r^2 = ${sci(F0, 3)}\\ \\text{N}$, ${before} (${qa * qb > 0 ? 'like' : 'opposite'} signs).`,
      `**Sharing.** Charge is conserved and identical conductors split it equally: $q' = \\dfrac{${fx(qa, 1)} + ${term(qb)}}{2} = ${pm(each, 3)}\\ \\mu\\text{C}$ on each.`,
      `**After.** $F' = kq'^2/r^2 = ${kTex}(${fx(Math.abs(each), 1)} \\times 10^{-6})^2/(${fx(r, 2)})^2 = ${sci(F1, 3)}\\ \\text{N}$, repulsive.`,
      `**Check.** $F'/F = q'^2/|q_aq_b| = ${sig(F1 / F0, 3)}$: the distance is unchanged, so only the product of the charges matters.`,
    ],
    data: { qa, qb, r },
  };
}
function pickShare(rand) {
  for (;;) {
    const qa = rand.nonzero(-9, 9);
    const qb = rand.nonzero(-9, 9);
    if (qa + qb === 0 || qa === qb) continue;
    return { qa, qb, r: step(rand, 2, 10, 0.05) };
  }
}

// ================================================================ The electric field

// q-zero-point: +4q at x = 0, +q at x = d
const ZP = zeroFieldBetween(4, 1, 1);
// q-zero-opposite: +q at x = 0, -4q at x = d: the zero lies outside, beyond the smaller charge
const ZO = zeroForceOutside(-4, 1, 1);
// n-electron-accel: an electron in 3.0 × 10^4 N/C, in 10^15 m/s^2
const EA = Math.abs(forceInField(-E_CHARGE, 3e4)) / M_E / 1e15;

/** Field halfway between +q1 at x = 0 and -q2 at x = d (μC, m). */
function midpointItem({ q1, q2, d }) {
  const r = d / 2;
  const E1 = pointE(q1 * uC, r);
  const E2 = pointE(q2 * uC, r);
  const E = E1 + E2;
  return {
    prompt: `A charge $+${q1}\\ \\mu\\text{C}$ sits at $x = 0$ and a charge $-${q2}\\ \\mu\\text{C}$ at $x = ${fx(d, 2)}\\ \\text{m}$. What is the magnitude of the electric field halfway between them, **in kN/C**?`,
    answer: num(E / 1e3),
    hints: [
      'Superposition: find each charge’s field at the midpoint on its own, as an arrow, before adding.',
      'The field of a positive charge points away from it; that of a negative charge points toward it. At the midpoint, which way does each point?',
      `Both are at $r = ${fx(r, 2)}\\ \\text{m}$ and point the same way, so add $k|q|/r^2$ for each.`,
    ],
    solution: [
      `**Picture.** At the midpoint the field of $+${q1}\\ \\mu\\text{C}$ points away from it, toward $+x$; the field of $-${q2}\\ \\mu\\text{C}$ points toward it, also toward $+x$. Same direction, so the sizes add.`,
      `**Law.** Point-charge field $E = k|q|/r^2$ with $r = d/2 = ${fx(r, 2)}\\ \\text{m}$ for both.`,
      `**Each.** $E_1 = \\dfrac{${kTex}(${q1} \\times 10^{-6})}{(${fx(r, 2)})^2} = ${sci(E1, 3)}\\ \\text{N/C}$ and $E_2 = \\dfrac{${kTex}(${q2} \\times 10^{-6})}{(${fx(r, 2)})^2} = ${sci(E2, 3)}\\ \\text{N/C}$.`,
      `**Sum.** $E = ${sci(E1, 3)} + ${sci(E2, 3)} = ${sci(E, 3)}\\ \\text{N/C} = ${sig(E / 1e3, 4)}\\ \\text{kN/C}$, toward the negative charge ($+x$).`,
      `**Check.** In one formula $E = 4k(q_1 + q_2)/d^2$: it grows with both charges and is far bigger than either charge’s field alone would be at $d$.`,
    ],
    data: { q1, q2, d },
  };
}
const pickMidpoint = (rand) => ({ q1: rand.int(1, 9), q2: rand.int(1, 9), d: step(rand, 2, 10, 0.05) });

/** Field at P = (0, py) from q1 at the origin and q2 at (x2, 0) (nC, m). */
function field2DItem({ q1, q2, x2, py }) {
  const c1 = { x: 0, y: 0, q: q1 * nC };
  const c2 = { x: x2, y: 0, q: q2 * nC };
  const [Ex, Ey] = fieldAt([c1, c2], 0, py);
  const E1 = pointE(q1 * nC, py);
  const r2 = Math.hypot(x2, py);
  const E2 = pointE(q2 * nC, r2);
  const [E2x, E2y] = fieldAt([c2], 0, py);
  const E = Math.hypot(Ex, Ey);
  const ang = angleOf(Ex, Ey);
  const ref = Math.atan2(Math.abs(Ey), Math.abs(Ex)) * (180 / Math.PI);
  const quad = Ex > 0 ? (Ey > 0 ? 'first' : 'fourth') : Ey > 0 ? 'second' : 'third';
  const NC = '\\text{N/C}';
  return {
    prompt: `A charge $q_1 = ${chg(q1, '\\text{nC}')}$ sits at the origin and $q_2 = ${chg(q2, '\\text{nC}')}$ at $(${fx(x2, 2)}\\ \\text{m}, 0)$. Find the electric field at $P = (0, ${fx(py, 2)}\\ \\text{m})$.`,
    parts: [
      ansPart('(a)', 'The magnitude of the field of $q_1$ at $P$, in N/C.', num(E1), `${sci(E1, 3)}\\ ${NC}`,
        `$E_1 = k|q_1|/r_1^2 = ${kTex}(${fx(Math.abs(q1), 1)} \\times 10^{-9})/(${fx(py, 2)})^2 = ${sci(E1, 3)}\\ ${NC}$, pointing ${q1 > 0 ? 'away from $q_1$: $+y$' : 'toward $q_1$: $-y$'}.`),
      ansPart('(b)', 'The magnitude of the field of $q_2$ at $P$, in N/C.', num(E2), `${sci(E2, 3)}\\ ${NC}`,
        `$r_2 = \\sqrt{${fx(x2, 2)}^2 + ${fx(py, 2)}^2} = ${sig(r2, 3)}\\ \\text{m}$, so $E_2 = ${kTex}(${fx(Math.abs(q2), 1)} \\times 10^{-9})/(${sig(r2, 3)})^2 = ${sci(E2, 3)}\\ ${NC}$, ${q2 > 0 ? 'away from' : 'toward'} $q_2$.`),
      ansPart('(c)', 'The $x$-component of the net field, in N/C (with its sign).', num(Ex), `${sci(Ex, 3)}\\ ${NC}`,
        `Only $\\vec E_2$ has an $x$-part: $E_{2x} = ${q2 > 0 ? '-' : '+'}E_2\\,\\dfrac{${fx(x2, 2)}}{${sig(r2, 3)}} = ${sci(E2x, 3)}\\ ${NC}$.`),
      ansPart('(d)', 'The $y$-component of the net field, in N/C (with its sign).', num(Ey), `${sci(Ey, 3)}\\ ${NC}`,
        `$E_y = E_{1y} + E_{2y} = (${pm(Ey - E2y)}) + (${pm(E2y)}) = ${sci(Ey, 3)}\\ ${NC}$, with $E_{2y} = ${q2 > 0 ? '+' : '-'}E_2\\,\\dfrac{${fx(py, 2)}}{${sig(r2, 3)}}$.`),
      ansPart('(e)', 'The magnitude of the net field, in N/C.', num(E), `${sci(E, 3)}\\ ${NC}`,
        `$|\\vec E| = \\sqrt{E_x^2 + E_y^2} = ${sci(E, 3)}\\ ${NC}$.`),
      ansPart('(f)', 'Its direction, in degrees counterclockwise from $+x$ (between $0$ and $360$).', angSpec(ang), `${fx(ang, 1)}^\\circ`,
        `Reference angle $\\arctan(|E_y|/|E_x|) = ${fx(ref, 1)}^\\circ$ in the ${quad} quadrant: $\\theta = ${fx(ang, 1)}^\\circ$.`),
      paperPart('(g)', 'Sketch both field vectors at $P$ and their sum.', `$\\vec E_1$ on the $y$-axis (${q1 > 0 ? 'up' : 'down'}), $\\vec E_2$ along the line from $q_2$ to $P$ (${q2 > 0 ? 'away from' : 'toward'} $q_2$); the resultant points into the ${quad} quadrant.`),
    ],
    hints: [
      'Each charge makes its own field at $P$: size $k|q|/r^2$, direction along the line from the charge to $P$ (away from $+$, toward $-$).',
      'For $q_2$ the line to $P$ is slanted: the distance is the hypotenuse, and the components carry the factors $x_2/r_2$ and $p_y/r_2$.',
      'Add the $x$-parts and the $y$-parts separately, then recombine: magnitude by Pythagoras, angle by $\\arctan$ in the right quadrant.',
    ],
    solution: [
      `**Picture.** $\\vec E_1$ is along the $y$-axis (${q1 > 0 ? 'up, away from $q_1$' : 'down, toward $q_1$'}); $\\vec E_2$ is along the slanted line through $q_2$ and $P$ (${q2 > 0 ? 'away from' : 'toward'} $q_2$).`,
      '**Law.** Point-charge fields $E = k|q|/r^2$ added as vectors (superposition), by components.',
      `**Sizes.** $E_1 = ${sci(E1, 3)}\\ ${NC}$ at $r_1 = ${fx(py, 2)}\\ \\text{m}$; $E_2 = ${sci(E2, 3)}\\ ${NC}$ at $r_2 = ${sig(r2, 3)}\\ \\text{m}$.`,
      `**Components.** $\\vec E_2 = (${sci(E2x, 3)}, ${sci(E2y, 3)})\\ ${NC}$, so $\\vec E = (${sci(Ex, 3)}, ${sci(Ey, 3)})\\ ${NC}$: $|\\vec E| = ${sci(E, 3)}\\ ${NC}$ at $${fx(ang, 1)}^\\circ$.`,
      `**Check.** $|\\vec E|$ lies between $|E_1 - E_2| = ${sci(Math.abs(E1 - E2), 3)}$ and $E_1 + E_2 = ${sci(E1 + E2, 3)}\\ ${NC}$, as any sum of two vectors must.`,
    ],
    rubric: ['Each field drawn along the line from its charge to $P$, with the right sense.', 'The resultant drawn as the vector sum.'],
    data: { q1, q2, x2, py },
    stage: pairPointFigure(q1, q2, x2, py),
  };
}
function pickField2D(rand) {
  for (;;) {
    const p = { q1: rand.nonzero(-9, 9), q2: rand.nonzero(-9, 9), x2: step(rand, 2, 10, 0.05), py: step(rand, 2, 10, 0.05) };
    const [Ex, Ey] = fieldAt([{ x: 0, y: 0, q: p.q1 }, { x: p.x2, y: 0, q: p.q2 }], 0, p.py);
    const E = Math.hypot(Ex, Ey);
    if (Math.abs(Ex) > 0.15 * E && Math.abs(Ey) > 0.15 * E) return p;
  }
}

/** Ring of charge Q (nC), radius a (m): field on its axis at x (m). */
function ringItem({ Q, a, x }, ordA = [1, 0, 2, 3], ordC = [0, 1, 2]) {
  const E = Math.abs(ringE(Q * nC, a, x));
  const xm = ringPeak(a);
  const far = pointE(Q * nC, x);
  return {
    prompt: `A thin ring of radius $a = ${fx(a, 2)}\\ \\text{m}$ carries charge $Q = ${chg(Q, '\\text{nC}')}$ spread uniformly. Point $P$ is on the ring’s axis, $x = ${fx(x, 2)}\\ \\text{m}$ from its center.`,
    parts: [
      choicePart('(a)', 'Why does the field at $P$ point along the axis?', [
        { label: 'Each bit of charge has a partner across the ring whose sideways field cancels it', why: 'Right: the perpendicular parts cancel in pairs; only the parts along the axis add.' },
        { label: 'The field of a ring is always along its axis, everywhere in space', why: 'Only on the axis does the symmetry force it; off the axis the field has a sideways part.' },
        { label: 'Because $P$ is far from the ring compared with $a$', why: 'The cancellation is exact at any distance on the axis, not just far away.' },
        { label: 'Because the charges on the ring repel each other', why: 'The charges are held in place on the ring; their mutual forces do not set the field at $P$.' },
      ], 'Pair each element $dq$ with the one diametrically opposite: their fields’ components perpendicular to the axis are equal and opposite.', ordA),
      ansPart('(b)', 'The magnitude of the field at $P$, in N/C.', num(E), `${sci(E, 3)}\\ \\text{N/C}`,
        `$E = \\dfrac{k|Q|x}{(x^2 + a^2)^{3/2}} = \\dfrac{${kTex}(${fx(Math.abs(Q), 1)} \\times 10^{-9})(${fx(x, 2)})}{(${fx(x, 2)}^2 + ${fx(a, 2)}^2)^{3/2}} = ${sci(E, 3)}\\ \\text{N/C}$.`),
      choicePart('(c)', 'What is the field at the center of the ring ($x = 0$)?', [
        { label: 'Zero', why: 'Right: every element’s field is cancelled by the opposite element’s, and the formula has the factor $x = 0$.' },
        { label: '$kQ/a^2$', why: 'That would be the field if all the charge sat at one point a distance $a$ away; around a ring the pieces cancel.' },
        { label: 'The largest anywhere on the axis', why: 'The field is zero at the center and also tends to zero far away, so its maximum is in between.' },
      ], 'At $x = 0$ the contributions all lie in the plane of the ring and cancel in opposite pairs: $E = 0$.', ordC),
      ansPart('(d)', 'At what distance $x$ from the center is the axial field strongest? In cm.', num(xm * 100), `${sig(xm * 100, 3)}\\ \\text{cm}`,
        `Setting $dE/dx = 0$: $(x^2 + a^2) - 3x^2 = 0$, so $x = a/\\sqrt2 = ${sig(xm * 100, 3)}\\ \\text{cm}$.`),
      paperPart('(e)', 'Derive $E(x) = \\dfrac{kQx}{(x^2 + a^2)^{3/2}}$ by integrating over the ring, and show that it becomes $kQ/x^2$ far away.',
        `Each $dq$ is $r = \\sqrt{x^2 + a^2}$ from $P$ and contributes $dE_x = \\dfrac{k\\,dq}{r^2}\\cos\\alpha$ with $\\cos\\alpha = x/r$. All $dq$ have the same $r$ and $\\alpha$, so $E = \\dfrac{kx}{r^3}\\int dq = \\dfrac{kQx}{(x^2+a^2)^{3/2}}$. For $x \\gg a$, $(x^2 + a^2)^{3/2} \\to x^3$ and $E \\to kQ/x^2$ (here $${sci(far, 3)}\\ \\text{N/C}$ at this $x$ if the ring were a point).`),
    ],
    hints: [
      'Split the ring into small pieces $dq$. All of them are the same distance $\\sqrt{x^2 + a^2}$ from $P$.',
      'Only the axial component $dE\\cos\\alpha$ survives, with $\\cos\\alpha = x/\\sqrt{x^2 + a^2}$; it is the same for every piece, so the integral is just $\\int dq = Q$.',
      'For the maximum, differentiate $x/(x^2 + a^2)^{3/2}$ and set it to zero.',
    ],
    solution: [
      `**Picture.** The ring’s charge is ${Q > 0 ? 'positive, so the field on the axis points away from the ring' : 'negative, so the field on the axis points toward the ring'}; sideways parts cancel in opposite pairs.`,
      '**Law.** Superposition by integration: $dE = k\\,dq/r^2$ with $r = \\sqrt{x^2 + a^2}$, keeping only the axial part $\\cos\\alpha = x/r$, gives $E = \\dfrac{kQx}{(x^2 + a^2)^{3/2}}$.',
      `**Substitute.** $E = \\dfrac{${kTex}(${fx(Math.abs(Q), 1)} \\times 10^{-9})(${fx(x, 2)})}{(${fx(x * x + a * a, 4)})^{3/2}} = ${sci(E, 3)}\\ \\text{N/C}$.`,
      `**Special points.** $E = 0$ at the center; the maximum is at $x = a/\\sqrt2 = ${sig(xm * 100, 3)}\\ \\text{cm}$.`,
      `**Check.** Far away the ring looks like a point charge: $kQ/x^2 = ${sci(far, 3)}\\ \\text{N/C}$ here, ${far > E ? 'a bit larger than' : 'close to'} the exact value because at $x = ${fx(x, 2)}\\ \\text{m}$ the ring is ${x > 3 * a ? 'already almost a point' : 'not yet a point'}.`,
    ],
    rubric: ['Same distance and same $\\cos\\alpha$ for every element, so the integral is $\\int dq = Q$.', 'Far limit $x \\gg a$ reduces to $kQ/x^2$.'],
    data: { Q, a, x },
  };
}
const pickRing = (rand) => ({ Q: rand.nonzero(-30, 30), a: step(rand, 5, 20, 0.01), x: step(rand, 5, 40, 0.01) });

/** Rod of length L (m), charge Q (nC): field on its perpendicular bisector at distance y (m). */
function rodItem({ Q, L, y }) {
  const lam = Q / L; // nC/m
  const E = rodE(Q * nC, L, y);
  const Einf = lineE(lam * nC, y);
  return {
    prompt: `A thin rod of length $L = ${fx(L, 2)}\\ \\text{m}$ carries $Q = ${chg(Q, '\\text{nC}')}$ spread uniformly. Point $P$ is on the perpendicular bisector of the rod, $y = ${fx(y, 2)}\\ \\text{m}$ from its midpoint.`,
    parts: [
      ansPart('(a)', 'The linear charge density $\\lambda$, in nC/m.', num(lam), `${sig(lam, 3)}\\ \\text{nC/m}`, `$\\lambda = Q/L = ${fx(Q, 1)}/${fx(L, 2)} = ${sig(lam, 3)}\\ \\text{nC/m}$.`),
      ansPart('(b)', 'The magnitude of the field at $P$, in N/C.', num(E), `${sci(E, 3)}\\ \\text{N/C}`,
        `$E = \\dfrac{kQ}{y\\sqrt{y^2 + (L/2)^2}} = \\dfrac{${kTex}(${fx(Q, 1)} \\times 10^{-9})}{(${fx(y, 2)})\\sqrt{${fx(y, 2)}^2 + ${fx(L / 2, 2)}^2}} = ${sci(E, 3)}\\ \\text{N/C}$.`),
      choicePart('(c)', `Compare with an infinitely long line of the same $\\lambda$, whose field at the same distance is $2k\\lambda/y = ${sci(Einf, 3)}\\ \\text{N/C}$.`, [
        { label: 'The rod’s field is smaller: it lacks the charge beyond its ends', why: 'Right: the finite rod is part of the infinite line, and the missing pieces would only add more field along $y$.' },
        { label: 'The rod’s field is larger, because its charge is closer on average', why: 'The rod’s charge is part of the line’s charge at the same places; the line just has more of it.' },
        { label: 'They are equal: the field of a line does not depend on its length', why: 'Only when $y \\ll L$ is the rod effectively infinite; here the ends are not far away.' },
      ], 'The infinite line adds pieces whose $y$-components are all positive, so its field is larger: $2k\\lambda/y$ is the limit $L \\gg y$ of the rod’s formula.', [1, 2, 0]),
      paperPart('(d)', 'Set up the integral for the field at $P$ and explain why only the $y$-component survives.',
        'Element $dq = \\lambda\\,dx$ at position $x$ along the rod is $r = \\sqrt{x^2 + y^2}$ from $P$. By symmetry the $x$-parts from $+x$ and $-x$ cancel; $dE_y = \\dfrac{k\\lambda\\,dx}{x^2 + y^2}\\cdot\\dfrac{y}{\\sqrt{x^2+y^2}}$. Integrating from $-L/2$ to $L/2$ gives $E = \\dfrac{k\\lambda L}{y\\sqrt{y^2 + (L/2)^2}}$.'),
    ],
    hints: [
      'Cut the rod into elements $dq = \\lambda\\,dx$. On the bisector, the sideways parts from the two halves cancel.',
      'Each element’s $y$-part is $\\dfrac{k\\lambda\\,dx}{x^2 + y^2}\\cdot\\dfrac{y}{\\sqrt{x^2 + y^2}}$; integrate from $-L/2$ to $L/2$.',
      'The result is $E = \\dfrac{kQ}{y\\sqrt{y^2 + (L/2)^2}}$: substitute.',
    ],
    solution: [
      `**Picture.** The rod is symmetric about $P$’s bisector, so the field at $P$ points straight ${Q > 0 ? 'away from' : 'toward'} the rod along $y$.`,
      '**Law.** Superposition by integration: $E_y = \\int_{-L/2}^{L/2} \\dfrac{k\\lambda y\\,dx}{(x^2 + y^2)^{3/2}} = \\dfrac{k\\lambda L}{y\\sqrt{y^2 + (L/2)^2}}$.',
      `**Substitute.** $\\lambda = ${sig(lam, 3)}\\ \\text{nC/m}$; $E = \\dfrac{${kTex}(${fx(Math.abs(Q), 1)} \\times 10^{-9})}{(${fx(y, 2)})(${sig(Math.sqrt(y * y + (L / 2) ** 2), 3)})} = ${sci(E, 3)}\\ \\text{N/C}$.`,
      `**Check.** Smaller than the infinite line’s $2k\\lambda/y = ${sci(Einf, 3)}\\ \\text{N/C}$ (the rod lacks the charge beyond its ends), and far away ($y \\gg L$) the formula becomes a point charge’s $kQ/y^2$ ($${sci(pointE(Q * nC, y), 3)}\\ \\text{N/C}$ at this $y$, too big here because the rod’s ends are farther than its midpoint).`,
    ],
    rubric: ['Element $dq = \\lambda\\,dx$, distance $\\sqrt{x^2+y^2}$, and the $y$-projection factor.', 'Symmetry argument for the cancelling $x$-parts.'],
    data: { Q, L, y },
    stage: (s) => {
      const sc = 520 / Math.max(L, y);
      s.line(480 - (L / 2) * sc, 470, 480 + (L / 2) * sc, 470, { color: Q > 0 ? C.red : C.blue, width: 10, visible: true });
      s.circle(480, 470 - y * sc, 7, { color: C.ink, width: 0, fill: C.ink, visible: true });
      s.tex('P', { x: 510, y: 445 - y * sc, size: 30, visible: true });
      distance(s, 480 - (L / 2) * sc, 520, 480 + (L / 2) * sc, 520, { label: `L = ${fx(L, 2)}\\ \\text{m}`, size: 26, visible: true });
      distance(s, 480, 470, 480, 470 - y * sc, { label: `y = ${fx(y, 2)}\\ \\text{m}`, size: 26, side: -1, visible: true });
    },
  };
}

// wo-deflection: an electron between plates
const DF_IN = { V: 80, d: 0.01, L: 0.05, v0: 2e7 };
const DF = deflection(DF_IN);

// ================================================================ Gauss's law

// q-gauss-enclosed: +3 nC and -5 nC inside, +6 nC outside
const GF = gaussFlux((3 - 5) * nC);
const GF_ABS = gaussFlux(2 * nC);
const GF_ALL = gaussFlux((3 - 5 + 6) * nC);
const GF_MAG = gaussFlux((3 + 5) * nC);

// q-cube-flux: q at the center of a cube, flux through one face
const CF = { face: 1 / 6, all: 1, sphere: 1 / (4 * Math.PI) };

// q-distance-laws
const DL = { point: pointE(1, 2) / pointE(1, 1), line: lineE(1, 2) / lineE(1, 1), sheet: sheetE(1) / sheetE(1), V: pointV(1, 2) / pointV(1, 1) };

// q-flux-angle: 500 N/C through 0.20 m^2, normal at 60 degrees to the field
const FA = flux(500, 0.2, rad(60));
const FA_SIN = 500 * 0.2 * Math.sin(rad(60));
const FA_FULL = flux(500, 0.2, 0);

// n-plates: two large plates with ±2.0 μC/m^2, in kN/C
const NP = platesE(2 * uC) / 1e3;
const NP_ONE = sheetE(2 * uC) / 1e3;

/** Insulating sphere, charge Q (nC) spread uniformly through radius R (m); field at r = f R inside. */
function sphereItem({ Q, R, f }) {
  const r = f * R;
  const Ein = sphereE(Q * nC, r, R, { shell: false });
  const Eout = sphereE(Q * nC, 2 * R, R, { shell: false });
  const Esurf = sphereE(Q * nC, R, R, { shell: false });
  return {
    prompt: `An insulating sphere of radius $R = ${fx(R, 2)}\\ \\text{m}$ carries $Q = ${Q}\\ \\text{nC}$ spread uniformly through its volume. What is the field magnitude at $r = ${fx(r, 3)}\\ \\text{m}$ from its center, **in N/C**?`,
    answer: num(Ein),
    hints: [
      'Use a spherical Gaussian surface of radius $r < R$, centered on the sphere. How much of the charge does it enclose?',
      'Uniform volume charge: $Q_\\text{enc} = Q\\,r^3/R^3$ (the fraction of the volume inside).',
      'Then $E \\cdot 4\\pi r^2 = Q_\\text{enc}/\\varepsilon_0$, which simplifies to $E = kQr/R^3$.',
    ],
    solution: [
      `**Picture.** The point is inside the ball ($r = ${fx(r, 3)} < R$). By symmetry $E$ is radial and has the same size everywhere on a sphere of radius $r$.`,
      '**Law.** Gauss’s law on that sphere: $E\\,(4\\pi r^2) = Q_\\text{enc}/\\varepsilon_0$, with $Q_\\text{enc} = Q\\,r^3/R^3$ for a uniform ball. Together: $E = \\dfrac{kQr}{R^3}$.',
      `**Substitute.** $E = \\dfrac{${kTex}(${Q} \\times 10^{-9})(${fx(r, 3)})}{(${fx(R, 2)})^3}$.`,
      `**Result.** $E = ${sig(Ein, 4)}\\ \\text{N/C}$, pointing radially outward.`,
      `**Check.** $E$ grows linearly inside: at the surface $kQ/R^2 = ${sig(Esurf, 4)}\\ \\text{N/C}$, so at $r = ${f}R$ we get $${f}$ of that. Outside it falls as $1/r^2$ ($${sig(Eout, 4)}\\ \\text{N/C}$ at $2R$). A conducting sphere with the same $Q$ would have $E = 0$ inside.`,
    ],
    data: { Q, R, f },
  };
}
const pickSphere = (rand) => ({ Q: rand.int(2, 9), R: step(rand, 2, 6, 0.05), f: rand.pick([0.25, 0.5, 0.75]) });

/** Point charge q (nC) at the center of a conducting shell (radii a < b in m, net charge Qs nC); fields at r1 < a < r2 < b < r3. */
function shellItem({ q, Qs, a, b, r3 }, ordD = [0, 1, 2], ordF = [0, 1]) {
  const r1 = a / 2;
  const r2 = (a + b) / 2;
  const S = shell({ q: q * nC, Qs: Qs * nC, a, b });
  const E1 = S.E(r1);
  const E3 = S.E(r3);
  const tot = q + Qs;
  return {
    prompt: `A point charge $q = ${chg(q, '\\text{nC}')}$ sits at the center of a thick conducting spherical shell with inner radius $a = ${fx(a * 100, 1)}\\ \\text{cm}$ and outer radius $b = ${fx(b * 100, 1)}\\ \\text{cm}$. The shell carries a net charge $${chg(Qs, '\\text{nC}')}$. Everything is in equilibrium.`,
    parts: [
      ansPart('(a)', 'The charge on the shell’s **inner** surface, in nC.', num(-q), `${pm(-q, 2)}\\ \\text{nC}`,
        `A Gaussian sphere inside the metal has $E = 0$ on it, so it encloses zero net charge: inner surface $= -q = ${pm(-q, 2)}\\ \\text{nC}$.`),
      ansPart('(b)', 'The charge on the shell’s **outer** surface, in nC.', num(tot), `${pm(tot, 2)}\\ \\text{nC}`,
        `The shell’s net charge is $${fx(Qs, 1)}\\ \\text{nC}$; with $${pm(-q, 2)}$ on the inside, the outer surface holds $${fx(Qs, 1)} - ${term(-q)} = ${pm(tot, 2)}\\ \\text{nC}$.`),
      ansPart('(c)', `The field magnitude at $r = ${fx(r1 * 100, 2)}\\ \\text{cm}$ (inside the cavity), in N/C.`, num(E1), `${sci(E1, 3)}\\ \\text{N/C}`,
        `A Gaussian sphere of radius $r < a$ encloses only $q$: $E = k|q|/r^2 = ${kTex}(${fx(Math.abs(q), 1)} \\times 10^{-9})/(${sig(r1, 3)})^2 = ${sci(E1, 3)}\\ \\text{N/C}$.`),
      choicePart('(d)', `The field at $r = ${fx(r2 * 100, 2)}\\ \\text{cm}$, inside the metal, is…`, [
        { label: 'Zero', why: 'Right: in electrostatic equilibrium the field inside a conductor’s material is zero; any field would move its free charges.' },
        { label: `$k|q|/r^2$, from the central charge`, why: 'The central charge’s field is exactly cancelled inside the metal by the induced charge on the inner surface.' },
        { label: `$k|q + Q_s|/r^2$, from all the charge`, why: 'That is the field outside the shell; inside the metal the field is zero.' },
      ], 'Inside the conducting material $E = 0$: that is what makes the inner surface carry $-q$.', ordD),
      ansPart('(e)', `The field magnitude at $r = ${fx(r3 * 100, 1)}\\ \\text{cm}$ (outside), in N/C.`, num(E3), `${sci(E3, 3)}\\ \\text{N/C}`,
        `A Gaussian sphere outside encloses $q + Q_s = ${pm(tot, 2)}\\ \\text{nC}$: $E = ${kTex}(${fx(Math.abs(tot), 1)} \\times 10^{-9})/(${sig(r3, 3)})^2 = ${sci(E3, 3)}\\ \\text{N/C}$.`),
      choicePart('(f)', 'Outside the shell the field points…', [
        { label: tot > 0 ? 'Radially outward' : 'Radially inward', why: `Right: the total enclosed charge is $${pm(tot, 2)}\\ \\text{nC}$, ${tot > 0 ? 'positive, so field lines leave' : 'negative, so field lines come in'}.` },
        { label: tot > 0 ? 'Radially inward' : 'Radially outward', why: `The direction follows the sign of all the charge inside, $${pm(tot, 2)}\\ \\text{nC}$, not of the central charge alone.` },
      ], `The outside field is that of a point charge $q + Q_s = ${pm(tot, 2)}\\ \\text{nC}$ at the center.`, ordF),
      paperPart('(g)', 'Draw the Gaussian surface you use for each region and say what it encloses.',
        'Three concentric spheres: one in the cavity (encloses $q$), one inside the metal ($E = 0$, so it encloses zero net charge), one outside (encloses $q + Q_s$).'),
    ],
    hints: [
      'Everything is spherically symmetric: use concentric spherical Gaussian surfaces, one in each region.',
      'Inside the metal $E = 0$. What must the inner surface carry so that a sphere in the metal encloses zero charge?',
      'The outer surface holds whatever is left of the shell’s net charge; outside, the field is that of all the charge at the center.',
    ],
    solution: [
      '**Picture.** Spherical symmetry: on any sphere centered on $q$ the field is radial and the same size, so Gauss’s law gives $E\\,(4\\pi r^2) = Q_\\text{enc}/\\varepsilon_0$, i.e. $E = k|Q_\\text{enc}|/r^2$.',
      `**Surface charges.** In the metal $E = 0$, so a sphere there encloses zero: inner surface $-q = ${pm(-q, 2)}\\ \\text{nC}$; outer surface $Q_s + q = ${pm(tot, 2)}\\ \\text{nC}$.`,
      `**Cavity.** $Q_\\text{enc} = q$: $E = ${sci(E1, 3)}\\ \\text{N/C}$ at $${fx(r1 * 100, 2)}\\ \\text{cm}$.`,
      `**Metal.** $E = 0$. **Outside.** $Q_\\text{enc} = ${pm(tot, 2)}\\ \\text{nC}$: $E = ${sci(E3, 3)}\\ \\text{N/C}$ at $${fx(r3 * 100, 1)}\\ \\text{cm}$, ${tot > 0 ? 'outward' : 'inward'}.`,
      '**Check.** The total charge on the shell, $(-q) + (Q_s + q) = Q_s$, is what it was given; the shell hides nothing from outside: there it acts like a point charge $q + Q_s$.',
    ],
    rubric: ['One Gaussian sphere per region, with its enclosed charge.', 'The zero-field condition in the metal used to get the inner surface charge.'],
    data: { q, Qs, a, b, r3 },
    stage: (s) => shellFigure(s, { a, b, q, label: 'q' }),
  };
}
function pickShell(rand) {
  for (;;) {
    const q = rand.nonzero(-9, 9);
    const Qs = rand.nonzero(-9, 9);
    if (q + Qs === 0) continue;
    const a = step(rand, 4, 12, 0.01);
    const b = Number((a + step(rand, 2, 6, 0.01)).toFixed(4));
    const r3 = Number((b + step(rand, 2, 20, 0.01)).toFixed(4));
    return { p: { q, Qs, a, b, r3 }, ordD: order(rand, 3), ordF: order(rand, 2) };
  }
}

/** Line charge l1 (nC/m) on the axis of a long conducting tube (radii a < b in m, net l2 nC/m); fields at a/2, between, r3. */
function coaxItem({ l1, l2, a, b, r3 }, ordD = [1, 0, 2]) {
  const r1 = a / 2;
  const r2 = (a + b) / 2;
  const S = coax({ l1: l1 * nC, l2: l2 * nC, a, b });
  const E1 = S.E(r1);
  const E3 = S.E(r3);
  const tot = l1 + l2;
  const u = '\\text{nC/m}';
  return {
    prompt: `A long thin wire on the axis of a long conducting tube carries $\\lambda_1 = ${chg(l1, u)}$. The tube has inner radius $a = ${fx(a * 100, 1)}\\ \\text{cm}$, outer radius $b = ${fx(b * 100, 1)}\\ \\text{cm}$, and net charge $\\lambda_2 = ${chg(l2, u)}$ (per meter of length).`,
    parts: [
      ansPart('(a)', 'The charge per meter on the tube’s **inner** surface, in nC/m.', num(-l1), `${pm(-l1, 2)}\\ ${u}`,
        `A Gaussian cylinder inside the metal has $E = 0$ on it, so it encloses zero: the inner surface carries $-\\lambda_1 = ${pm(-l1, 2)}\\ ${u}$.`),
      ansPart('(b)', 'The charge per meter on the tube’s **outer** surface, in nC/m.', num(tot), `${pm(tot, 2)}\\ ${u}`,
        `The rest of the tube’s charge: $\\lambda_2 - (-\\lambda_1) = ${fx(l2, 1)} + ${term(l1)} = ${pm(tot, 2)}\\ ${u}$.`),
      ansPart('(c)', `The field magnitude at $r = ${fx(r1 * 100, 2)}\\ \\text{cm}$, in N/C.`, num(E1), `${sci(E1, 3)}\\ \\text{N/C}`,
        `Inside the tube only the wire is enclosed: $E = 2k|\\lambda_1|/r = 2${kTex}(${fx(Math.abs(l1), 1)} \\times 10^{-9})/${sig(r1, 3)} = ${sci(E1, 3)}\\ \\text{N/C}$.`),
      choicePart('(d)', `The field at $r = ${fx(r2 * 100, 2)}\\ \\text{cm}$, inside the metal, is…`, [
        { label: 'Zero', why: 'Right: the conductor is in equilibrium, so the field in its material vanishes.' },
        { label: '$2k|\\lambda_1|/r$', why: 'The wire’s field is cancelled inside the metal by the induced charge on the inner surface.' },
        { label: '$2k|\\lambda_1 + \\lambda_2|/r$', why: 'That is the field outside the tube.' },
      ], 'Inside a conductor’s material in equilibrium, $E = 0$.', ordD),
      ansPart('(e)', `The field magnitude at $r = ${fx(r3 * 100, 1)}\\ \\text{cm}$ (outside the tube), in N/C.`, num(E3), `${sci(E3, 3)}\\ \\text{N/C}`,
        `Outside, the cylinder encloses $\\lambda_1 + \\lambda_2 = ${pm(tot, 2)}\\ ${u}$ per meter: $E = 2k|\\lambda_1 + \\lambda_2|/r = ${sci(E3, 3)}\\ \\text{N/C}$, ${tot > 0 ? 'outward' : 'inward'}.`),
      paperPart('(f)', 'Show with a Gaussian cylinder why the field outside is $2k|\\lambda_\\text{enc}|/r$.',
        'Coaxial cylinder of radius $r$, length $\\ell$: no flux through the flat ends (field radial), $E\\,(2\\pi r\\ell)$ through the side; it encloses $\\lambda_\\text{enc}\\ell$, so $E = \\lambda_\\text{enc}/(2\\pi\\varepsilon_0 r) = 2k\\lambda_\\text{enc}/r$.'),
    ],
    hints: [
      'Cylindrical symmetry: use coaxial Gaussian cylinders of length $\\ell$, one in each region.',
      'Inside the metal $E = 0$, which fixes the inner surface charge; the outer surface gets the rest of the tube’s charge.',
      'In each region $E = 2k|\\lambda_\\text{enc}|/r$ with $\\lambda_\\text{enc}$ the charge per meter inside the cylinder.',
    ],
    solution: [
      '**Picture.** Long and straight, so the field is radial and depends only on $r$: Gauss with a coaxial cylinder gives $E\\,(2\\pi r\\ell) = \\lambda_\\text{enc}\\ell/\\varepsilon_0$, i.e. $E = 2k|\\lambda_\\text{enc}|/r$.',
      `**Surface charges.** $E = 0$ in the metal, so the inner surface holds $-\\lambda_1 = ${pm(-l1, 2)}\\ ${u}$ and the outer one $\\lambda_1 + \\lambda_2 = ${pm(tot, 2)}\\ ${u}$.`,
      `**Inside the tube.** $E = 2(8.99 \\times 10^9)(${fx(Math.abs(l1), 1)} \\times 10^{-9})/${sig(r1, 3)} = ${sci(E1, 3)}\\ \\text{N/C}$.`,
      `**In the metal** $E = 0$. **Outside.** $E = 2(8.99 \\times 10^9)(${fx(Math.abs(tot), 1)} \\times 10^{-9})/${sig(r3, 3)} = ${sci(E3, 3)}\\ \\text{N/C}$, ${tot > 0 ? 'outward' : 'inward'}.`,
      '**Check.** The field falls as $1/r$ (a line), not $1/r^2$; outside, the tube acts like a single line carrying the total charge per meter.',
    ],
    rubric: ['Coaxial Gaussian cylinder with zero flux through the ends, flux $E\\cdot 2\\pi r\\ell$ through the side.', 'Enclosed charge $\\lambda_\\text{enc}\\ell$ and the result $2k\\lambda_\\text{enc}/r$.'],
    data: { l1, l2, a, b, r3 },
    stage: (s) => shellFigure(s, { a, b, q: l1, label: '\\lambda_1' }),
  };
}
function pickCoax(rand) {
  for (;;) {
    const l1 = rand.nonzero(-9, 9);
    const l2 = rand.nonzero(-9, 9);
    if (l1 + l2 === 0) continue;
    const a = step(rand, 5, 20, 0.001);
    const b = Number((a + step(rand, 3, 15, 0.001)).toFixed(4));
    const r3 = Number((b + step(rand, 1, 10, 0.01)).toFixed(4));
    return { p: { l1, l2, a, b, r3 }, ordD: order(rand, 3) };
  }
}

// ================================================================ Electric potential

// q-field-from-v: 120 V at x = 0, 40 V at x = 4.0 cm
const FV = eFromDrop(120 - 40, 0.04);
const FV_WRONG = eFromDrop(120, 0.04);
const FV_CM = eFromDrop(120 - 40, 4);

// q-electron-speed: through 500 V from rest
const ES = accelerate(-E_CHARGE, 500, M_E);
const ES_NO2 = ES.v / Math.SQRT2;
const ES_P = accelerate(E_CHARGE, -500, M_P).v;
const ES_SQ = ES.v ** 2;

// n-plates-dv: an electron moves 2.0 cm against a 1500 V/m field: ΔV, then ΔU in eV
const PD_V = uniformDeltaV(1500, 0.02);
const PD_U = (-E_CHARGE * PD_V) / E_CHARGE;

// blanks-energy: a chip blank over increases / decreases / stays the same
const chip = (id, word) => ({ id, chips: ['\\text{increases}', '\\text{decreases}', '\\text{stays the same}'], answer: `\\text{${word}}` });

/** Proton from rest through a potential drop dV (V). */
function protonItem({ dV }) {
  const { K: KE, v } = accelerate(E_CHARGE, -dV, M_P);
  return {
    prompt: `A proton ($m = 1.673 \\times 10^{-27}\\ \\text{kg}$, $q = 1.602 \\times 10^{-19}\\ \\text{C}$) is released from rest at the positive plate and falls through a potential difference of $${dV}\\ \\text{V}$ to the negative plate. How fast is it moving when it arrives, **in km/s**?`,
    answer: num(v / 1e3),
    hints: [
      'Energy conservation: $K_i + qV_i = K_f + qV_f$ with $K_i = 0$.',
      'The kinetic energy gained is the potential energy lost, $q|\\Delta V|$.',
      'Then $v = \\sqrt{2K/m}$ with the proton’s mass; convert m/s to km/s at the end.',
    ],
    solution: [
      '**Picture.** A positive charge released from rest moves toward lower potential: from the $+$ plate to the $-$ plate, turning potential energy into kinetic energy.',
      '**Law.** Energy conservation, $K_i + qV_i = K_f + qV_f$, with $K_i = 0$: $K_f = q(V_i - V_f) = q|\\Delta V|$.',
      `**Energy.** $K = (1.602 \\times 10^{-19}\\ \\text{C})(${dV}\\ \\text{V}) = ${sci(KE, 4)}\\ \\text{J}$ $(= ${dV}\\ \\text{eV})$.`,
      `**Speed.** $v = \\sqrt{\\dfrac{2K}{m}} = \\sqrt{\\dfrac{2(${sci(KE, 4)})}{1.673 \\times 10^{-27}}} = ${sci(v, 4)}\\ \\text{m/s} = ${sig(v / 1e3, 4)}\\ \\text{km/s}$.`,
      '**Check.** Far below the speed of light, so $\\tfrac12mv^2$ is fine; $v$ grows as $\\sqrt{\\Delta V}$ (four times the voltage, twice the speed).',
    ],
    data: { dV },
  };
}
const pickProton = (rand) => ({ dV: rand.int(2, 40) * 100 });

/** Work to bring q (μC) from far away to r (m) from a fixed Q (μC). */
function pairItem({ Q, q, r }) {
  const V = pointV(Q * uC, r);
  const W = pairU(Q * uC, q * uC, r);
  return {
    prompt: `A charge $+${Q}\\ \\mu\\text{C}$ is held fixed. How much work must you do to bring a second charge $+${q}\\ \\mu\\text{C}$ slowly from very far away to a point $${fx(r, 2)}\\ \\text{m}$ from it, **in mJ**?`,
    answer: num(W * 1e3),
    hints: [
      'Bringing a charge in slowly (no kinetic energy), the work you do equals its gain in potential energy: $W = q\\,\\Delta V$.',
      'Take $V = 0$ far away; at the final point the fixed charge makes $V = kQ/r$.',
      'So $W = qkQ/r$, the pair energy $U = kQq/r$.',
    ],
    solution: [
      '**Picture.** Two positive charges repel, so you must push the second one in: your work is positive and is stored as potential energy.',
      '**Law.** Work done slowly = change in potential energy: $W = q(V_f - V_i)$, with $V_i = 0$ at infinity and $V_f = kQ/r$.',
      `**Potential.** $V_f = \\dfrac{${kTex}(${Q} \\times 10^{-6})}{${fx(r, 2)}} = ${sci(V, 4)}\\ \\text{V}$.`,
      `**Work.** $W = (${q} \\times 10^{-6}\\ \\text{C})(${sci(V, 4)}\\ \\text{V}) = ${sci(W, 4)}\\ \\text{J} = ${sig(W * 1e3, 4)}\\ \\text{mJ}$.`,
      '**Check.** Same as the pair energy $U = kQq/r$; positive because like charges were pushed together, and halving $r$ would double it.',
    ],
    data: { Q, q, r },
  };
}
const pickPair = (rand) => ({ Q: rand.int(1, 9), q: rand.int(1, 9), r: step(rand, 2, 12, 0.05) });

/** Potential at P = (0, py) from q1 at the origin and q2 at (x2, 0) (nC, m), and the work to bring q (nC) there. */
function potentialItem({ q1, q2, x2, py, q }, ord = [2, 0, 3, 1]) {
  const r2 = Math.hypot(x2, py);
  const V1 = pointV(q1 * nC, py);
  const V2 = pointV(q2 * nC, r2);
  const V = potentialAt([{ x: 0, y: 0, q: q1 * nC }, { x: x2, y: 0, q: q2 * nC }], 0, py);
  const W = q * nC * V;
  return {
    prompt: `A charge $q_1 = ${chg(q1, '\\text{nC}')}$ sits at the origin and $q_2 = ${chg(q2, '\\text{nC}')}$ at $(${fx(x2, 2)}\\ \\text{m}, 0)$. Point $P$ is at $(0, ${fx(py, 2)}\\ \\text{m})$. Take $V = 0$ far away.`,
    parts: [
      ansPart('(a)', 'The potential at $P$ due to $q_1$ alone, in V (with its sign).', num(V1), `${sci(V1, 3)}\\ \\text{V}`,
        `$V_1 = kq_1/r_1 = ${kTex}(${fx(q1, 1)} \\times 10^{-9})/${fx(py, 2)} = ${sci(V1, 3)}\\ \\text{V}$.`),
      ansPart('(b)', 'The potential at $P$ due to $q_2$ alone, in V (with its sign).', num(V2), `${sci(V2, 3)}\\ \\text{V}`,
        `$r_2 = \\sqrt{${fx(x2, 2)}^2 + ${fx(py, 2)}^2} = ${sig(r2, 3)}\\ \\text{m}$, so $V_2 = kq_2/r_2 = ${sci(V2, 3)}\\ \\text{V}$.`),
      ansPart('(c)', 'The total potential at $P$, in V.', num(V), `${sci(V, 3)}\\ \\text{V}`, `Potentials add as signed numbers: $V = ${sci(V1, 3)} + ${term(V2, 3)} = ${sci(V, 3)}\\ \\text{V}$.`),
      ansPart('(d)', `The work you must do to bring a charge $${chg(q, '\\text{nC}')}$ slowly from far away to $P$, in nJ (with its sign).`, num(W / nC), `${sci(W / nC, 3)}\\ \\text{nJ}`,
        `$W = q\\,(V_P - 0) = (${fx(q, 1)} \\times 10^{-9})(${sci(V, 3)}) = ${sci(W, 3)}\\ \\text{J} = ${sci(W / nC, 3)}\\ \\text{nJ}$.`),
      choicePart('(e)', 'Why were no components needed to find $V$?', [
        { label: 'Potential is a scalar: contributions add as signed numbers', why: 'Right: $V = \\sum kq_i/r_i$ has no direction, so only the distances matter.' },
        { label: 'The components happened to cancel at $P$', why: 'Potential has no components at all; nothing needs to cancel.' },
        { label: 'Because both charges lie on the $x$-axis', why: 'The positions only matter through the distances $r_i$; any layout adds the same way.' },
        { label: 'The signs can be dropped and the magnitudes added', why: 'The signs matter: a negative charge lowers the potential.' },
      ], 'The potential is a signed scalar, so superposition is a plain sum $\\sum kq_i/r_i$ (unlike the field, a vector).', ord),
      paperPart('(f)', 'Does the work in (d) depend on the path taken to $P$? Explain in one or two sentences.',
        'No: the electric force is conservative, so the work done against it depends only on the end points, $W = q(V_P - V_\\infty)$.'),
    ],
    hints: [
      'Potential of a point charge: $V = kq/r$, with its sign. Find each distance from its charge to $P$.',
      'Add the two potentials as numbers (no components).',
      'Work done slowly against the field: $W = q\\,\\Delta V = q(V_P - 0)$.',
    ],
    solution: [
      `**Picture.** $P$ is $${fx(py, 2)}\\ \\text{m}$ from $q_1$ and $\\sqrt{${fx(x2, 2)}^2 + ${fx(py, 2)}^2} = ${sig(r2, 3)}\\ \\text{m}$ from $q_2$.`,
      '**Law.** $V = \\sum kq_i/r_i$ (signed scalars, $V = 0$ at infinity); the work to bring $q$ in slowly is $W = q\\,\\Delta V$.',
      `**Each.** $V_1 = ${kTex}(${fx(q1, 1)} \\times 10^{-9})/${fx(py, 2)} = ${sci(V1, 3)}\\ \\text{V}$, $V_2 = ${kTex}(${fx(q2, 1)} \\times 10^{-9})/${sig(r2, 3)} = ${sci(V2, 3)}\\ \\text{V}$.`,
      `**Sum and work.** $V_P = ${sci(V, 3)}\\ \\text{V}$; $W = (${fx(q, 1)}\\ \\text{nC})(${sci(V, 3)}\\ \\text{V}) = ${sci(W / nC, 3)}\\ \\text{nJ}$.`,
      `**Check.** ${W > 0 ? 'Positive work: the charge is pushed against the net push of the field to a place where its energy $qV$ is higher.' : 'Negative work: the field pulls the charge in, so you hold it back; its energy $qV$ at $P$ is below zero.'}`,
    ],
    rubric: ['Path independence: the electric force is conservative, so only $V_P - V_\\infty$ matters.'],
    data: { q1, q2, x2, py, q },
    stage: pairPointFigure(q1, q2, x2, py),
  };
}
function pickPotential(rand) {
  const orders = [[2, 0, 3, 1], [0, 2, 1, 3], [1, 3, 0, 2], [3, 1, 2, 0]];
  for (;;) {
    const p = { q1: rand.nonzero(-9, 9), q2: rand.nonzero(-9, 9), x2: step(rand, 2, 10, 0.05), py: step(rand, 2, 10, 0.05), q: rand.nonzero(-5, 5) };
    const V1 = pointV(p.q1, p.py);
    const V2 = pointV(p.q2, Math.hypot(p.x2, p.py));
    if (Math.abs(V1 + V2) > 0.15 * Math.max(Math.abs(V1), Math.abs(V2))) return { p, ord: rand.pick(orders) };
  }
}

/** A charge q (μC, mass m g) released from rest at r1 (m) from a fixed like charge Q (μC); its speed at r2 and far away. */
function releaseItem({ Q, q, m, r1, r2 }) {
  const U1 = pairU(Q * uC, q * uC, r1);
  const U2 = pairU(Q * uC, q * uC, r2);
  const mk = m / 1000;
  const v2 = Math.sqrt((2 * (U1 - U2)) / mk);
  const vInf = Math.sqrt((2 * U1) / mk);
  return {
    prompt: `A charge $Q = ${chg(Q)}$ is held fixed. A small sphere of mass $${fx(m, 1)}\\ \\text{g}$ carrying $q = ${chg(q)}$ is released from rest $${fx(r1, 2)}\\ \\text{m}$ from it. Ignore gravity.`,
    parts: [
      ansPart('(a)', 'The potential energy of the pair at the start, in J.', num(U1), `${sci(U1, 3)}\\ \\text{J}`,
        `$U_1 = kQq/r_1 = ${kTex}(${fx(Q, 1)} \\times 10^{-6})(${fx(q, 1)} \\times 10^{-6})/${fx(r1, 2)} = ${sci(U1, 3)}\\ \\text{J}$.`),
      ansPart('(b)', `The potential energy when the sphere is $${fx(r2, 2)}\\ \\text{m}$ away, in J.`, num(U2), `${sci(U2, 3)}\\ \\text{J}`,
        `$U_2 = kQq/r_2 = ${sci(U2, 3)}\\ \\text{J}$: smaller, because the like charges are farther apart.`),
      ansPart('(c)', `The sphere’s speed at $${fx(r2, 2)}\\ \\text{m}$, in m/s.`, num(v2), `${sig(v2, 3)}\\ \\text{m/s}`,
        `$\\tfrac12mv^2 = U_1 - U_2 = ${sci(U1 - U2, 3)}\\ \\text{J}$, so $v = \\sqrt{2(${sci(U1 - U2, 3)})/(${sci(mk, 3)})} = ${sig(v2, 3)}\\ \\text{m/s}$.`),
      ansPart('(d)', 'Its speed when it is very far away, in m/s.', num(vInf), `${sig(vInf, 3)}\\ \\text{m/s}`,
        `Far away $U \\to 0$, so all of $U_1$ becomes kinetic: $v_\\infty = \\sqrt{2U_1/m} = ${sig(vInf, 3)}\\ \\text{m/s}$.`),
      paperPart('(e)', 'Why use energy conservation here rather than $F = ma$ and the constant-acceleration equations?',
        'The Coulomb force falls as $1/r^2$, so the acceleration is not constant and the kinematics equations do not apply; energy conservation needs only the start and end positions.'),
    ],
    hints: [
      'The only force is the (conservative) electric one: $K_1 + U_1 = K_2 + U_2$ with $K_1 = 0$.',
      'Pair energy $U = kQq/r$ at each position; the kinetic energy gained is $U_1 - U_2$.',
      'Then $v = \\sqrt{2K/m}$ with the mass in kilograms; far away $U_2 \\to 0$.',
    ],
    solution: [
      '**Picture.** Like charges repel, so the sphere is pushed away, speeding up as the pair’s potential energy falls.',
      '**Law.** Energy conservation with a conservative force: $0 + U_1 = \\tfrac12mv^2 + U_2$, with $U = kQq/r$.',
      `**Energies.** $U_1 = ${sci(U1, 3)}\\ \\text{J}$ at $${fx(r1, 2)}\\ \\text{m}$, $U_2 = ${sci(U2, 3)}\\ \\text{J}$ at $${fx(r2, 2)}\\ \\text{m}$.`,
      `**Speeds.** $v = \\sqrt{2(U_1 - U_2)/m} = \\sqrt{2(${sci(U1 - U2, 3)})/(${sci(mk, 3)}\\ \\text{kg})} = ${sig(v2, 3)}\\ \\text{m/s}$; far away $v_\\infty = \\sqrt{2U_1/m} = ${sig(vInf, 3)}\\ \\text{m/s}$.`,
      `**Check.** $v < v_\\infty$: the sphere keeps speeding up but ever more slowly, since $U$ has a finite total to give, $${sci(U1, 3)}\\ \\text{J}$.`,
    ],
    rubric: ['Names the varying force (not constant acceleration) and uses energy conservation instead.'],
    data: { Q, q, m, r1, r2 },
  };
}
function pickRelease(rand) {
  const s = rand.pick([1, -1]);
  const r1 = step(rand, 1, 4, 0.05);
  return { Q: s * rand.int(1, 9), q: s * rand.int(1, 9), m: rand.int(1, 5), r1, r2: Number((r1 * rand.int(2, 5)).toFixed(4)) };
}

// ---------------------------------------------------------------- generators: new numbers for 'More like this'

const generators = [
  { type: 'net-force-line', topic: 'charge', title: 'New charges on a line: the net force', generate: (rand) => typedItem(netForceItem(pickNetForce(rand)), '\\text{mN}') },
  { type: 'force-2d', topic: 'charge', title: 'New charges at right angles: the net force vector', generate: (rand) => gen(force2DItem(pickForce2D(rand))) },
  { type: 'charge-share', topic: 'charge', title: 'New spheres: touch, share, and the force before and after', generate: (rand) => gen(shareItem(pickShare(rand), order(rand, 3))) },
  { type: 'field-midpoint', topic: 'field', title: 'New charges: the field between them', generate: (rand) => typedItem(midpointItem(pickMidpoint(rand)), '\\text{kN/C}', 4) },
  { type: 'field-2d', topic: 'field', title: 'New charges: the field at a point off the line', generate: (rand) => gen(field2DItem(pickField2D(rand))) },
  { type: 'ring-axis', topic: 'field', title: 'New ring: the field on its axis', generate: (rand) => gen(ringItem(pickRing(rand), rand.pick([[1, 0, 2, 3], [0, 2, 1, 3], [2, 3, 0, 1], [3, 1, 2, 0]]), order(rand, 3))) },
  { type: 'sphere-inside', topic: 'gauss', title: 'New sphere: the field inside', generate: (rand) => typedItem(sphereItem(pickSphere(rand)), '\\text{N/C}', 4) },
  {
    type: 'shell',
    topic: 'gauss',
    title: 'New conducting shell: surface charges and fields',
    generate(rand) {
      const { p, ordD, ordF } = pickShell(rand);
      return gen(shellItem(p, ordD, ordF));
    },
  },
  {
    type: 'coax',
    topic: 'gauss',
    title: 'New wire in a tube: surface charges and fields',
    generate(rand) {
      const { p, ordD } = pickCoax(rand);
      return gen(coaxItem(p, ordD));
    },
  },
  { type: 'proton-speed', topic: 'potential', title: 'New voltage: a proton’s speed', generate: (rand) => typedItem(protonItem(pickProton(rand)), '\\text{km/s}', 4) },
  { type: 'pair-work', topic: 'potential', title: 'New charges: the work to bring them together', generate: (rand) => typedItem(pairItem(pickPair(rand)), '\\text{mJ}', 4) },
  {
    type: 'potential-points',
    topic: 'potential',
    title: 'New charges: the potential at a point and the work to get there',
    generate(rand) {
      const { p, ord } = pickPotential(rand);
      return gen(potentialItem(p, ord));
    },
  },
  { type: 'release-speed', topic: 'potential', title: 'New release: speed from potential energy', generate: (rand) => gen(releaseItem(pickRelease(rand))) },
];

// ---------------------------------------------------------------- the section

export default {
  id: 'electric',
  title: 'Electric fields',
  guide: [
    '#### What the exam asks\n- **Charge & Coulomb’s law (Ch. 1):** forces between point charges by superposition in one and two dimensions, charge conservation and quantization, sharing charge between conductors, equilibrium problems (hanging spheres).\n- **The electric field (Ch. 2):** fields of point charges added as vectors, zero-field points, continuous charge (ring on its axis, rod on its bisector), charges moving in uniform fields.\n- **Gauss’s law (Ch. 3):** flux, choosing a sphere, cylinder or pillbox, insulating spheres, conductors and their surface charges, coaxial shells.\n- **Electric potential (Ch. 4):** $V$ of point charges (signed sums), work and potential energy, energy conservation, equipotentials, $E$ as the downhill slope of $V$, uniform fields between plates.',
    '#### Charge & Coulomb’s law: method\n1. Sketch every charge; mark the one you want the force on.\n2. For each other charge: size $F = k|q_1q_2|/r^2$ (SI units, $r$ squared), direction along the line joining them, away for like signs, toward for unlike.\n3. Split into $x$ and $y$ components, add, then recombine: $|\\vec F| = \\sqrt{F_x^2 + F_y^2}$, angle from $\\arctan$ placed in the right quadrant.\n4. Conductors that touch share charge (identical spheres: equally); total charge is conserved and comes in multiples of $e$.\n5. Equilibrium: free-body diagram, $\\sum \\vec F = 0$ by components (hanging spheres: $F = mg\\tan\\theta$).',
    '#### The electric field: method\n1. $\\vec E$ is force per coulomb: $\\vec F = q\\vec E$ (opposite to $\\vec E$ for negative $q$).\n2. Point charges: $E = k|q|/r^2$, away from $+$, toward $-$; add as vectors, exactly as forces.\n3. Zero-field points: between like charges, or outside beyond the smaller of unlike charges; set the magnitudes equal and take square roots.\n4. Continuous charge: cut into $dq$, use symmetry to keep one component, integrate. Ring on axis $E = kQx/(x^2 + a^2)^{3/2}$; rod on its bisector $E = kQ/(y\\sqrt{y^2 + (L/2)^2})$; long line $2k\\lambda/r$.\n5. Uniform field: constant acceleration $a = |q|E/m$; projectile-style motion between plates.',
    '#### Gauss’s law: method\n1. Flux $\\Phi_E = EA\\cos\\theta$ ($\\theta$ from the normal); through a closed surface $\\Phi_E = Q_\\text{enc}/\\varepsilon_0$, whatever lies outside.\n2. Pick a surface matching the symmetry: sphere (point, ball, shell), coaxial cylinder (line, tube), pillbox (sheet).\n3. On it $E$ is constant and along the normal (or parallel to the surface, zero flux), so $E\\cdot A = Q_\\text{enc}/\\varepsilon_0$.\n4. Find $Q_\\text{enc}$ for the region: uniform ball $Q r^3/R^3$; conductors: $E = 0$ in the metal, which fixes the induced surface charges ($-q$ inside, the rest outside).\n5. Results: sphere $kQ/r^2$ outside, $kQr/R^3$ inside a uniform ball; line $2k\\lambda/r$; sheet $\\sigma/(2\\varepsilon_0)$; between plates $\\sigma/\\varepsilon_0$.',
    '#### Electric potential: method\n1. $V = \\sum kq_i/r_i$: signed numbers, no components, $V = 0$ far away.\n2. Energy: $U = qV$, pair energy $U = kq_1q_2/r$; the work you do slowly is $\\Delta U = q\\,\\Delta V$, the field’s work is $-\\Delta U$.\n3. Energy conservation $K_i + qV_i = K_f + qV_f$ for anything moving under electric forces (the force varies, so no constant-acceleration formulas).\n4. $\\vec E$ points toward lower $V$, perpendicular to equipotentials; in a uniform field $|\\Delta V| = Ed$; closer equipotentials mean a stronger field.\n5. Moving along an equipotential takes no work; $1\\ \\text{eV} = 1.602 \\times 10^{-19}\\ \\text{J}$ is the energy gained crossing $1\\ \\text{V}$.',
    '#### Key equations (SI units)\n| Equation | Symbols | Units |\n| --- | --- | --- |\n| $F = k\\dfrac{\\lvert q_1q_2\\rvert}{r^2}$ | $k = 8.99 \\times 10^9$ | N |\n| $\\vec F = q\\vec E$ | force on $q$ in field $\\vec E$ | N |\n| $E = k\\dfrac{\\lvert q\\rvert}{r^2}$ | point charge (or outside a sphere) | N/C |\n| $E = \\dfrac{kQx}{(x^2 + a^2)^{3/2}}$ | ring of radius $a$, on its axis | N/C |\n| $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$, $E = \\dfrac{\\sigma}{2\\varepsilon_0}$ | long line ($\\lambda$ in C/m), large sheet ($\\sigma$ in C/m²) | N/C |\n| $\\Phi_E = EA\\cos\\theta$, $\\oint \\vec E\\cdot d\\vec A = \\dfrac{Q_\\text{enc}}{\\varepsilon_0}$ | $\\varepsilon_0 = 8.85 \\times 10^{-12}$ | N·m²/C |\n| $V = k\\dfrac{q}{r}$, $U = k\\dfrac{q_1q_2}{r}$ | signed scalars | V, J |\n| $\\Delta U = q\\,\\Delta V$, $\\lvert\\Delta V\\rvert = Ed$ | uniform field over distance $d$ | J, V |\n| $K_i + qV_i = K_f + qV_f$ | energy conservation | J |',
    '#### Traps\n- Square the distance; convert μC, nC and cm before substituting.\n- Field vectors add as vectors; potentials add as signed numbers.\n- Only enclosed charge sets the net flux, but all charges shape the field.\n- $\\vec E$ points toward lower potential; a negative charge feels a force opposite to $\\vec E$.\n- Inside a conductor in equilibrium $E = 0$; inside an insulating sphere it is not.\n- Angles: place $\\arctan(F_y/F_x)$ in the quadrant the components say.',
  ],
  topics: [
    { id: 'charge', title: 'Charge & Coulomb’s law', items: ['q-coulomb-scale', 'q-quantization', 'q-touch', 'q-polarize', 'n-electrons', 'n-coulomb', 'n-zero-force', 'wo-net-force', 'w-force-2d', 'w-square', 'w-hanging'] },
    { id: 'field', title: 'The electric field', items: ['q-dipole-midpoint', 'q-zero-point', 'q-zero-opposite', 'q-field-lines', 'q-electron-in-field', 'n-electron-accel', 'wo-midpoint-field', 'wo-deflection', 'w-field-2d', 'w-ring', 'w-rod'] },
    { id: 'gauss', title: 'Gauss’s law', items: ['q-gauss-enclosed', 'q-flux-angle', 'q-cube-flux', 'q-conductor', 'q-distance-laws', 'blanks-distance', 'n-plates', 'wo-sphere', 'wo-line-gauss', 'w-shell', 'w-coax'] },
    { id: 'potential', title: 'Electric potential', items: ['q-equipotential', 'q-equip-spacing', 'q-field-from-v', 'q-electron-speed', 'q-midpoint-potential', 'blanks-energy', 'n-plates-dv', 'wo-proton-speed', 'wo-pair-work', 'w-potential-points', 'w-release', 'explain-e-v'] },
  ],
  generators,
  items: [
    // ============================================================ charge
    {
      id: 'q-coulomb-scale',
      kind: 'try',
      title: 'Quick: scaling Coulomb\'s law',
      prompt: 'Two point charges exert a force $F$ on each other. Both charges are doubled and their separation is tripled. What is the new force?',
      ...choices([
        { label: `$${sig(CS, 3)}\\,F$`, why: `Right: $F \\propto q_1q_2/r^2$, so the factor is $(2 \\cdot 2)/3^2 = ${sig(CS, 3)}$.` },
        { label: `$${sig(CS_LINEAR, 3)}\\,F$`, why: 'This divides by $r$ instead of $r^2$: the force falls as the square of the distance.' },
        { label: `$${sig(CS_ONE, 3)}\\,F$`, why: 'Only one charge was doubled here; doubling both multiplies the product $q_1q_2$ by 4.' },
        { label: `$${sig(CS_TIMES, 3)}\\,F$`, why: 'This multiplies by $r^2$; a larger separation weakens the force.' },
      ]),
      hint: 'Write the new force as $k(2q_1)(2q_2)/(3r)^2$ and compare with $kq_1q_2/r^2$.',
      solution: [
        '**Law.** Coulomb’s law $F = kq_1q_2/r^2$: the force is proportional to each charge and to $1/r^2$, so a ratio needs no numbers.',
        `**Ratio.** $\\dfrac{F'}{F} = \\dfrac{(2q_1)(2q_2)/(3r)^2}{q_1q_2/r^2} = \\dfrac{4}{9} = ${sig(CS, 3)}$, so $F' = ${sig(CS, 3)}\\,F$.`,
        '**Check.** The charges multiply the force by 4, the distance divides it by 9: the distance wins, so the force drops.',
      ],
    },
    quick('q-quantization', 'which charge is possible?', 'An oil drop is charged by gaining or losing electrons. Which of these could be its net charge? ($e = 1.602 \\times 10^{-19}\\ \\text{C}$)', [
      { label: `$${sci(QZ.ok, 3)}\\ \\text{C}$`, why: `Right: $${sci(QZ.ok, 3)}/(1.602 \\times 10^{-19}) = ${sig(chargeCount(QZ.ok), 3)}$, a whole number of elementary charges.` },
      { label: `$${sci(QZ.half, 3)}\\ \\text{C}$`, why: `That is $${sig(chargeCount(QZ.half), 3)}\\,e$: no object can gain half an electron.` },
      { label: `$${sci(QZ.small, 3)}\\ \\text{C}$`, why: `That is $${sig(chargeCount(QZ.small), 3)}\\,e$, less than one elementary charge: impossible for a net charge.` },
      { label: `$${sci(QZ.tiny, 3)}\\ \\text{C}$`, why: `That is $${sig(chargeCount(QZ.tiny), 3)}\\,e$: half an elementary charge does not exist on a free object.` },
    ], 'Divide each charge by $e$: a real net charge is a whole number of elementary charges.', [
      '**Law.** Charge is quantized: any net charge is $q = ne$ with $n$ a whole number (positive or negative).',
      `**Test.** $n = q/e$: $${sig(chargeCount(QZ.ok), 3)}$, $${sig(chargeCount(QZ.half), 3)}$, $${sig(chargeCount(QZ.small), 3)}$, $${sig(chargeCount(QZ.tiny), 3)}$. Only the first is whole: three electrons lost (or gained, with a minus sign).`,
    ]),
    quick('q-touch', 'touching identical spheres', 'Two identical small metal spheres carry $+6.0\\ \\mu\\text{C}$ and $-2.0\\ \\mu\\text{C}$ and attract each other with force $F$. They are touched together and put back at the same separation. What happens?', [
      { label: `Each has $+${fx(TOUCH_EACH, 1)}\\ \\mu\\text{C}$; they repel with $${sig(TOUCH_RATIO, 2)}\\,F$`, why: `Right: the total $+4.0\\ \\mu\\text{C}$ is shared equally, and $(2.0)^2/|6.0 \\times (-2.0)| = ${sig(TOUCH_RATIO, 2)}$.` },
      { label: `Each has $+4.0\\ \\mu\\text{C}$; they repel with $${sig(TOUCH_WRONG, 3)}\\,F$`, why: 'The magnitudes were added ($6 + 2$) before sharing; charges add with their signs: $+6 - 2 = +4$ in total, $+2$ each.' },
      { label: `Each has $+${fx(TOUCH_EACH, 1)}\\ \\mu\\text{C}$; they still attract with $${sig(TOUCH_RATIO, 2)}\\,F$`, why: 'After sharing both spheres carry the same sign, so the force is a repulsion.' },
      { label: 'Nothing changes: metal spheres keep their own charge', why: 'In contact, charge flows freely between conductors until identical spheres hold equal charges.' },
    ], 'Charge is conserved; identical conductors in contact share it equally. Then compare $q_1q_2$ before and after.', [
      '**Sharing.** Total charge $+6.0 + (-2.0) = +4.0\\ \\mu\\text{C}$ is conserved; identical spheres end with equal shares, $+2.0\\ \\mu\\text{C}$ each.',
      `**Force.** Same distance, so $F'/F = (2.0 \\times 2.0)/|6.0 \\times (-2.0)| = ${sig(TOUCH_RATIO, 2)}$, and like charges now repel.`,
    ]),
    quick('q-polarize', 'a neutral scrap attracted', 'A charged rod is brought near a small neutral scrap of paper, which jumps toward the rod. Why?', [
      { label: 'The rod polarizes the paper: its near side gets charge of the opposite sign, which is closer and so pulled harder', why: 'Right: the net charge stays zero, but the attracted side is nearer, and Coulomb forces grow as $1/r^2$.' },
      { label: 'The rod gives the paper a net charge of the opposite sign before they touch', why: 'No charge crosses the air gap; the paper stays neutral and only its charges shift.' },
      { label: 'Neutral objects are attracted by gravity to charged ones', why: 'Gravity between a rod and a scrap is far too weak; the effect is electric.' },
      { label: 'It would be repelled if the rod were negative instead', why: 'Either sign of rod induces the opposite sign on the near side, so a neutral object is always attracted.' },
    ], 'The paper stays neutral. What can happen to the charges inside it?', [
      '**Picture.** The rod pulls the paper’s opposite charges slightly toward it and pushes the like charges slightly away (polarization).',
      '**Law.** Coulomb’s force falls as $1/r^2$, so the attraction on the near side beats the repulsion on the far side: a net pull toward the rod, whatever the rod’s sign.',
    ]),
    {
      id: 'n-electrons',
      kind: 'try',
      title: 'Count the electrons',
      prompt: 'A plastic rod rubbed with fur ends up with a charge of $-4.8\\ \\text{nC}$. How many extra electrons does it carry, **in units of $10^{10}$**?',
      answer: num(NE),
      hint: 'Each electron carries $-e = -1.602 \\times 10^{-19}\\ \\text{C}$; the number is $|q|/e$.',
      solution: [
        '**Law.** Charge is quantized: $q = -ne$, so $n = |q|/e$.',
        `**Substitute.** $n = \\dfrac{4.8 \\times 10^{-9}\\ \\text{C}}{1.602 \\times 10^{-19}\\ \\text{C}} = ${sci(NE * 1e10, 3)} = ${sig(NE, 3)} \\times 10^{10}$ electrons.`,
        '**Check.** Tens of billions of electrons sounds huge, but it is a tiny fraction of the rod’s $\\sim 10^{23}$ atoms: everyday charges are small imbalances.',
      ],
    },
    {
      id: 'n-coulomb',
      kind: 'try',
      title: 'Coulomb’s law with units',
      type: 'charge-share',
      prompt: 'A $+3.0\\ \\mu\\text{C}$ charge and a $-5.0\\ \\mu\\text{C}$ charge are $12\\ \\text{cm}$ apart. What is the magnitude of the force between them, **in N**?',
      answer: num(NC),
      hint: '$F = k|q_1q_2|/r^2$ with the charges in coulombs and $r$ in meters.',
      solution: [
        '**Picture.** Opposite signs: an attraction, along the line joining them.',
        '**Law.** Coulomb’s law $F = k|q_1q_2|/r^2$, with $3.0\\ \\mu\\text{C} = 3.0 \\times 10^{-6}\\ \\text{C}$ and $r = 0.12\\ \\text{m}$.',
        `**Substitute.** $F = \\dfrac{${kTex}(3.0 \\times 10^{-6})(5.0 \\times 10^{-6})}{(0.12)^2} = ${sig(NC, 3)}\\ \\text{N}$.`,
        '**Check.** About the weight of a 1 kg mass: microcoulombs a few centimeters apart give forces of order newtons.',
      ],
    },
    {
      id: 'n-zero-force',
      kind: 'try',
      title: 'Where a third charge feels no force',
      prompt: 'A $+9.0\\ \\mu\\text{C}$ charge sits at $x = 0$ and a $-4.0\\ \\mu\\text{C}$ charge at $x = 0.30\\ \\text{m}$. At what position $x$ on the axis (other than infinity) would a third charge feel no net force, **in m**?',
      answer: num(NZ_X),
      hint: 'Between unlike charges both forces point the same way. Look outside, beyond the smaller charge, and set $9/(d + x_0)^2 = 4/x_0^2$.',
      solution: [
        '**Picture.** Between the charges the two forces on a test charge point the same way, so no zero there. Outside, the forces oppose; the balance point must be nearer the smaller charge ($-4.0$), i.e. to its right.',
        '**Law.** Equal magnitudes: $\\dfrac{k(9.0)}{(0.30 + s)^2} = \\dfrac{k(4.0)}{s^2}$ with $s$ the distance beyond $-4.0\\ \\mu\\text{C}$; square roots: $\\dfrac{3}{0.30 + s} = \\dfrac{2}{s}$.',
        `**Solve.** $3s = 0.60 + 2s$, so $s = ${sig(NZ_D, 3)}\\ \\text{m}$ and $x = 0.30 + ${sig(NZ_D, 3)} = ${sig(NZ_X, 3)}\\ \\text{m}$.`,
        '**Check.** At $x = 0.90$: $9/0.90^2 = 11.1$ and $4/0.60^2 = 11.1$: equal, and the result does not depend on the third charge’s sign or size.',
      ],
    },
    {
      id: 'wo-net-force',
      kind: 'workout',
      title: 'Problem: the net force on a third charge',
      type: 'net-force-line',
      ...netForceItem({ Q1: 4, Q2: -2, a: 0.3, b: 0.6 }),
      rubric: [
        'Each pair force computed with $k|q_1q_2|/r^2$ and the correct separation, in SI units (2 points).',
        'Each direction decided from attraction or repulsion (2 points).',
        'Signed components added, answer in mN with its sign (1 point).',
      ],
      generate: (rand) => netForceItem(pickNetForce(rand)),
    },
    written('w-force-2d', 'Problem: the net force in two dimensions', 'force-2d', force2DItem({ q0: 2, q1: -3, x1: 0.2, q2: 5, y2: 0.3 })),
    written('w-square', 'Problem: four charges on a square', 'force-2d', squareItem({ q: 2, a: 0.1 })),
    written('w-hanging', 'Problem: two charged spheres on strings', undefined, hangingItem({ m: 2, L: 0.5, theta: 10 })),

    // ============================================================ field
    {
      id: 'q-dipole-midpoint',
      kind: 'try',
      title: 'Quick: the field between opposite charges',
      type: 'field-midpoint',
      prompt: 'Equal and opposite charges $+q$ and $-q$ sit a distance $d$ apart. Which way does the electric field point at the midpoint?',
      ...choices([
        { label: 'Along the line, toward $-q$', why: 'Right: the field of $+q$ points away from it (toward $-q$) and the field of $-q$ points toward it (also toward $-q$). They add.' },
        { label: 'Along the line, toward $+q$', why: 'Field lines leave positive charges and end on negative ones, so the field runs from $+q$ to $-q$.' },
        { label: 'It is zero: the two fields cancel', why: 'The magnitudes are equal but the directions are the same, not opposite. It is the potential that is zero here.' },
        { label: 'Perpendicular to the line joining them', why: 'On the line itself both fields lie along the line; there is no perpendicular component.' },
      ]),
      hint: 'Draw the field of each charge at the midpoint separately.',
      solution: [
        '**Picture.** The field of $+q$ points away from $+q$, i.e. toward $-q$; the field of $-q$ points toward $-q$. Both arrows point the same way.',
        '**Sum.** Each has size $kq/(d/2)^2 = 4kq/d^2$; same direction, so $E = 8kq/d^2$ toward $-q$. (The potential, a signed scalar, is zero there instead.)',
      ],
    },
    {
      id: 'q-zero-point',
      kind: 'try',
      title: 'Quick: where the field vanishes',
      prompt: 'A charge $+4q$ sits at $x = 0$ and a charge $+q$ at $x = d$. Where between them is the electric field zero?',
      ...choices([
        { label: `$x = ${fx(ZP, 3)}\\,d$`, why: `Right: $\\dfrac{4q}{x^2} = \\dfrac{q}{(d - x)^2}$ gives $x = 2(d - x)$, so $x = ${fx(ZP, 3)}\\,d$: closer to the smaller charge.` },
        { label: `$x = ${fx(1 - ZP, 3)}\\,d$`, why: 'That point is the right distance from the wrong charge: the zero must be closer to the smaller charge $+q$.' },
        { label: `$x = ${fx(0.5, 3)}\\,d$`, why: 'At the midpoint the larger charge wins: $4q$ at the same distance makes four times the field.' },
        { label: `$x = ${fx(0.8, 3)}\\,d$`, why: 'This splits the distance in the ratio $4 : 1$. The fields go as $1/r^2$, so distances split as $\\sqrt{4} : 1 = 2 : 1$.' },
      ]),
      hint: 'Set the two magnitudes equal: $k(4q)/x^2 = kq/(d - x)^2$, then take square roots.',
      solution: [
        '**Picture.** Between two like charges the fields point in opposite directions (each away from its charge), so a zero is possible there, closer to the smaller charge.',
        `**Solve.** $\\dfrac{4}{x^2} = \\dfrac{1}{(d - x)^2} \\Rightarrow \\dfrac{2}{x} = \\dfrac{1}{d - x} \\Rightarrow 2d - 2x = x \\Rightarrow x = \\tfrac{2}{3}d = ${fx(ZP, 3)}\\,d$.`,
        '**Check.** The distances are in the ratio $2 : 1$, the square root of the charge ratio $4 : 1$.',
      ],
    },
    quick('q-zero-opposite', 'zero field near unlike charges', 'A charge $+q$ sits at $x = 0$ and a charge $-4q$ at $x = d$. Where on the $x$-axis is the electric field zero (other than infinitely far away)?', [
      { label: `$x = -${fx(ZO, 0)}\\,d$, to the left of $+q$`, why: `Right: outside, beyond the smaller charge, the fields oppose; $\\dfrac{1}{s^2} = \\dfrac{4}{(s + d)^2}$ gives $s = ${fx(ZO, 0)}\\,d$.` },
      { label: '$x = d/3$, between the charges', why: 'Between unlike charges both fields point the same way (toward $-4q$), so they cannot cancel there.' },
      { label: '$x = 2d$, to the right of $-4q$', why: 'Beyond the larger charge its field always dominates: it is both bigger and closer.' },
      { label: 'Nowhere on the axis', why: 'Unlike charges of different sizes do have a zero-field point, outside, beyond the smaller one.' },
    ], 'Where do the two fields point in opposite directions, and which charge must the point be closer to?', [
      '**Picture.** Between the charges both fields point toward $-4q$: no cancellation. Outside, they oppose; a balance needs the point closer to the smaller charge, so to the left of $+q$.',
      `**Solve.** With $s$ the distance left of $+q$: $\\dfrac{kq}{s^2} = \\dfrac{4kq}{(s + d)^2} \\Rightarrow s + d = 2s \\Rightarrow s = d$, so $x = -${fx(ZO, 0)}\\,d$.`,
    ]),
    {
      id: 'q-field-lines',
      kind: 'try',
      title: 'Quick: reading field lines',
      prompt: 'Which statement about electric field lines is correct?',
      ...choices([
        { label: 'Where the lines are closer together, the field is stronger', why: 'Right: the number of lines through a unit area is proportional to the field strength.' },
        { label: 'A charge released from rest moves along the field line through its starting point', why: 'Its acceleration is along the line, but once it moves its velocity need not follow a curved line.' },
        { label: 'Two field lines cross where two charges\' fields meet', why: 'The net field has one direction at each point, so lines never cross.' },
        { label: 'Field lines start on negative charges and end on positive ones', why: 'Backwards: lines leave positive charges and end on negative charges.' },
      ]),
      hint: 'Think about what line density and line direction each encode.',
      solution: [
        '**What lines encode.** A line is tangent to the net $\\vec E$ (one direction per point, so lines never cross) and the density of lines shows $|\\vec E|$.',
        '**Where they go.** They begin on positive charge and end on negative charge. They are not trajectories: the force sets the acceleration, not the velocity.',
      ],
    },
    {
      id: 'q-electron-in-field',
      kind: 'try',
      title: 'Quick: an electron let go in a field',
      prompt: 'An electron is released from rest in a uniform electric field that points to the right. What happens?',
      ...choices([
        { label: 'It accelerates to the left, toward higher potential, and its potential energy decreases', why: 'Right: $\\vec F = q\\vec E$ with $q < 0$ points left; left is uphill in $V$, and $\\Delta U = q\\,\\Delta V < 0$.' },
        { label: 'It accelerates to the right and its potential energy decreases', why: 'A negative charge feels a force opposite to $\\vec E$.' },
        { label: 'It accelerates to the left and its potential energy increases', why: 'Released from rest, it speeds up, so its kinetic energy grows and its potential energy must fall.' },
        { label: 'It moves left at constant speed', why: 'A uniform field gives a constant force, hence a constant acceleration, not a constant velocity.' },
      ]),
      hint: '$\\vec F = q\\vec E$ and $\\Delta U = q\\,\\Delta V$; both carry the sign of $q$.',
      solution: [
        '**Force.** $\\vec F = q\\vec E$ with $q = -e$: opposite to $\\vec E$, so the electron accelerates to the left, with constant acceleration (uniform field).',
        '**Energy.** $\\vec E$ points toward lower $V$, so left is toward higher $V$: $\\Delta V > 0$ and $\\Delta U = q\\,\\Delta V < 0$. Potential energy turns into kinetic energy.',
      ],
    },
    {
      id: 'n-electron-accel',
      kind: 'try',
      title: 'An electron in a uniform field',
      prompt: 'An electron sits in a uniform electric field of $3.0 \\times 10^4\\ \\text{N/C}$. What is the magnitude of its acceleration, **in units of $10^{15}\\ \\text{m/s}^2$**? ($m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$, $e = 1.602 \\times 10^{-19}\\ \\text{C}$.)',
      answer: num(EA),
      hint: 'The force is $F = |q|E$; Newton’s second law gives $a = F/m$.',
      solution: [
        '**Picture.** The force on the electron is opposite to $\\vec E$ and constant, so it accelerates uniformly.',
        '**Law.** $F = |q|E$ and $a = F/m = eE/m_e$.',
        `**Substitute.** $a = \\dfrac{(1.602 \\times 10^{-19})(3.0 \\times 10^4)}{9.109 \\times 10^{-31}} = ${sci(EA * 1e15, 3)}\\ \\text{m/s}^2 = ${sig(EA, 3)} \\times 10^{15}\\ \\text{m/s}^2$.`,
        '**Check.** Enormous compared with $g$: the electron is so light that gravity is negligible next to any lab field.',
      ],
    },
    {
      id: 'wo-midpoint-field',
      kind: 'workout',
      title: 'Problem: the field between two charges',
      type: 'field-midpoint',
      ...midpointItem({ q1: 2, q2: 3, d: 0.2 }),
      rubric: [
        'Each field magnitude from $k|q|/r^2$ with $r = d/2$ (2 points).',
        'Both directions identified as toward the negative charge (2 points).',
        'Magnitudes added and converted to kN/C (1 point).',
      ],
      generate: (rand) => midpointItem(pickMidpoint(rand)),
    },
    {
      id: 'wo-deflection',
      kind: 'workout',
      title: 'Problem: deflecting an electron beam',
      prompt: `An electron enters the gap between two parallel plates along the midline, moving parallel to them at $v_0 = 2.0 \\times 10^7\\ \\text{m/s}$. The plates are $L = ${fx(DF_IN.L * 100, 1)}\\ \\text{cm}$ long and $d = ${fx(DF_IN.d * 100, 1)}\\ \\text{cm}$ apart, with $${DF_IN.V}\\ \\text{V}$ between them. How far sideways has the electron moved when it leaves the plates, **in mm**? ($m_e = 9.109 \\times 10^{-31}\\ \\text{kg}$, $e = 1.602 \\times 10^{-19}\\ \\text{C}$.)`,
      figure(s) {
        plates(s, { cx: 540, cy: 300, gap: 240, len: 520, orient: 'horizontal', arrows: 5, visible: true });
        pointCharge(s, 150, 300, -1, { r: 16, visible: true });
        vector(s, 172, 300, 262, 300, { kind: 'v', label: '\\vec v_0', size: 28, visible: true });
      },
      answer: num(DF.y * 1e3),
      hints: [
        'Treat it like projectile motion: the field between the plates is uniform, $E = V/d$, and the force is sideways only, so the forward speed stays $v_0$.',
        'Time in the plates $t = L/v_0$; sideways acceleration $a = eE/m_e$.',
        'Deflection $y = \\tfrac12 a t^2$; convert to mm and compare with $d/2$.',
      ],
      solution: [
        '**Picture.** The field points from the $+$ plate to the $-$ plate; the electron feels a constant force the other way (toward the $+$ plate), perpendicular to its velocity: a sideways "fall", like a projectile.',
        `**Field and acceleration.** $E = V/d = ${DF_IN.V}/${fx(DF_IN.d, 3)} = ${sig(DF.E, 3)}\\ \\text{V/m}$; $a = eE/m_e = (1.602 \\times 10^{-19})(${sig(DF.E, 3)})/(9.109 \\times 10^{-31}) = ${sci(DF.a, 4)}\\ \\text{m/s}^2$.`,
        `**Time.** No force along the plates, so $t = L/v_0 = ${fx(DF_IN.L, 3)}/(2.0 \\times 10^7) = ${sci(DF.t, 3)}\\ \\text{s}$.`,
        `**Deflection.** $y = \\tfrac12 a t^2 = \\tfrac12(${sci(DF.a, 4)})(${sci(DF.t, 3)})^2 = ${sci(DF.y, 4)}\\ \\text{m} = ${sig(DF.y * 1e3, 3)}\\ \\text{mm}$.`,
        `**Check.** $${sig(DF.y * 1e3, 3)}\\ \\text{mm} < d/2 = ${fx(DF_IN.d * 500, 1)}\\ \\text{mm}$, so it clears the plate. Doubling the voltage would double $y$.`,
      ],
      rubric: [
        '$E = V/d$ and $a = eE/m$ (2 points).',
        'Forward motion at constant $v_0$, so $t = L/v_0$ (1 point).',
        '$y = \\tfrac12 at^2$ evaluated in mm (1 point), checked against $d/2$ (1 point).',
      ],
    },
    written('w-field-2d', 'Problem: the field at a point off the line', 'field-2d', field2DItem({ q1: 5, q2: -3, x2: 0.4, py: 0.3 })),
    written('w-ring', 'Problem: the field on the axis of a ring', 'ring-axis', ringItem({ Q: 20, a: 0.1, x: 0.2 })),
    written('w-rod', 'Problem: the field of a charged rod', undefined, rodItem({ Q: 8, L: 0.4, y: 0.15 })),

    // ============================================================ gauss
    {
      id: 'q-gauss-enclosed',
      kind: 'try',
      title: 'Quick: flux through a closed surface',
      prompt: 'A closed surface encloses charges $+3.0\\ \\text{nC}$ and $-5.0\\ \\text{nC}$. A charge $+6.0\\ \\text{nC}$ sits just outside it. What is the net electric flux out of the surface?',
      ...choices([
        { label: `$${sig(GF, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: `Right: $\\Phi = Q_\\text{enc}/\\varepsilon_0 = (-2.0 \\times 10^{-9})/(8.85 \\times 10^{-12}) = ${sig(GF, 3)}$; negative means more flux enters than leaves.` },
        { label: `$${sig(GF_ABS, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: 'The enclosed charge is negative, so the net flux is inward: negative.' },
        { label: `$${sig(GF_ALL, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: 'The outside charge sends as much flux in as out; it contributes nothing to the net flux.' },
        { label: `$${sig(GF_MAG, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: 'Charges add with their signs: $+3 - 5 = -2\\ \\text{nC}$, not $8\\ \\text{nC}$.' },
      ]),
      hint: 'Gauss\'s law counts only the charge inside, with its sign.',
      solution: [
        '**Law.** Gauss’s law: net flux out of a closed surface $= Q_\\text{enc}/\\varepsilon_0$. Charges outside send in as much flux as they send out.',
        `**Substitute.** $Q_\\text{enc} = +3.0 - 5.0 = -2.0\\ \\text{nC}$, so $\\Phi_E = (-2.0 \\times 10^{-9})/(8.85 \\times 10^{-12}) = ${sig(GF, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$: net inward.`,
      ],
    },
    {
      id: 'q-flux-angle',
      kind: 'try',
      title: 'Quick: flux through a tilted area',
      prompt: 'A uniform field of $500\\ \\text{N/C}$ passes through a flat area of $0.20\\ \\text{m}^2$ whose normal makes $60^\\circ$ with the field. What is the flux?',
      ...choices([
        { label: `$${sig(FA, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: `Right: $\\Phi = EA\\cos 60^\\circ = (500)(0.20)(0.5) = ${sig(FA, 3)}$.` },
        { label: `$${sig(FA_SIN, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: 'The angle is measured from the normal, so the factor is $\\cos\\theta$, not $\\sin\\theta$.' },
        { label: `$${sig(FA_FULL, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$`, why: 'That is the flux when the field is along the normal; a tilted area catches less.' },
        { label: '$0$', why: 'Zero flux needs the field parallel to the surface (normal at $90^\\circ$); at $60^\\circ$ some field still passes through.' },
      ]),
      hint: '$\\Phi_E = EA\\cos\\theta$ with $\\theta$ between $\\vec E$ and the normal.',
      solution: [
        '**Law.** Flux of a uniform field through a flat area: $\\Phi_E = EA\\cos\\theta$, $\\theta$ measured from the normal (only the field component along the normal goes through).',
        `**Substitute.** $\\Phi_E = (500)(0.20)\\cos 60^\\circ = ${sig(FA, 3)}\\ \\text{N}\\cdot\\text{m}^2/\\text{C}$, half the head-on value $${sig(FA_FULL, 3)}$.`,
      ],
    },
    quick('q-cube-flux', 'a charge at the center of a cube', 'A point charge $q$ sits at the center of a cube. What is the electric flux through **one** face of the cube?', [
      { label: '$\\dfrac{q}{6\\varepsilon_0}$', why: `Right: the total flux $q/\\varepsilon_0$ is shared equally by six identical faces: a fraction $${sig(CF.face, 3)}$ each.` },
      { label: '$\\dfrac{q}{\\varepsilon_0}$', why: 'That is the flux through the whole closed cube; one face gets a sixth of it.' },
      { label: '$\\dfrac{q}{4\\pi\\varepsilon_0}$', why: 'That is $kq$, a factor from the point-charge field, not a flux share; the faces split $q/\\varepsilon_0$ six ways.' },
      { label: 'It cannot be found without integrating $E$ over the face', why: 'Symmetry does the work: all six faces are equivalent, so each takes the same share of the total.' },
    ], 'Gauss gives the total through the closed cube. How do the faces share it?', [
      '**Law.** Through the whole cube, $\\Phi = q/\\varepsilon_0$ (Gauss).',
      '**Symmetry.** The charge sits at the center, so all six faces are identical: each gets $\\dfrac{q}{6\\varepsilon_0}$.',
    ]),
    {
      id: 'q-conductor',
      kind: 'try',
      title: 'Quick: inside a conductor',
      type: 'shell',
      prompt: 'A solid metal sphere carries an excess charge $+Q$ and is in electrostatic equilibrium. Which statement is true?',
      ...choices([
        { label: 'The field inside is zero and all of $+Q$ sits on the outer surface', why: 'Right: any field inside would push free electrons until it vanished; a Gaussian surface just inside then encloses no charge.' },
        { label: 'The charge spreads uniformly through the volume', why: 'That describes an insulating sphere with built-in charge. In a conductor the charges are free to move and push each other to the surface.' },
        { label: 'The field inside grows linearly with distance from the center', why: 'That is the field inside a uniformly charged insulating sphere.' },
        { label: 'The potential inside is zero', why: 'The field is zero, so the potential is constant inside, equal to the surface value $kQ/R$, not zero.' },
      ]),
      hint: 'What would free electrons do if there were a field inside?',
      solution: [
        '**Equilibrium.** The free charges are at rest, so no force acts on them: $E = 0$ everywhere in the metal.',
        '**Gauss.** A Gaussian surface just inside the metal has zero flux, so it encloses no net charge: the excess $+Q$ lies on the surface.',
        '**Potential.** With $E = 0$ inside, $V$ is constant throughout the conductor, equal to its surface value $kQ/R$.',
      ],
    },
    {
      id: 'q-distance-laws',
      kind: 'try',
      title: 'Quick: point, line and sheet',
      prompt: 'You move from distance $r$ to $2r$ from (i) a point charge, (ii) a long uniform line of charge and (iii) a large uniform sheet of charge. By what factor does each field change?',
      ...choices([
        { label: `(i) $\\times ${sig(DL.point, 2)}$, (ii) $\\times ${sig(DL.line, 2)}$, (iii) $\\times ${sig(DL.sheet, 2)}$`, why: 'Right: $E \\propto 1/r^2$ for a point, $1/r$ for a line, and a sheet\'s field does not depend on distance.' },
        { label: `(i) $\\times ${sig(DL.point, 2)}$, (ii) $\\times ${sig(DL.point, 2)}$, (iii) $\\times ${sig(DL.point, 2)}$`, why: 'Only a point (or sphere) gives $1/r^2$. A line spreads its flux over a cylinder ($\\propto r$), a sheet over a fixed area.' },
        { label: `(i) $\\times ${sig(DL.line, 2)}$, (ii) $\\times ${sig(DL.point, 2)}$, (iii) $\\times ${sig(DL.line, 2)}$`, why: 'The point and line laws are swapped, and the sheet field is constant.' },
        { label: `(i) $\\times ${sig(DL.point, 2)}$, (ii) $\\times ${sig(DL.line, 2)}$, (iii) $\\times ${sig(DL.line, 2)}$`, why: 'The sheet\'s field is $\\sigma/(2\\varepsilon_0)$ at every distance (while the sheet still looks infinite).' },
      ]),
      hint: 'Gauss: the flux spreads over a sphere ($4\\pi r^2$), a cylinder ($2\\pi rL$) or a fixed pillbox area.',
      solution: [
        '**Why.** By Gauss, the same flux spreads over a sphere ($\\propto r^2$), a cylinder ($\\propto r$) or a pillbox face (fixed area).',
        '**Laws.** Point $E = kq/r^2$, line $E = \\lambda/(2\\pi\\varepsilon_0 r)$, sheet $E = \\sigma/(2\\varepsilon_0)$. Doubling $r$ multiplies them by $1/4$, $1/2$ and $1$.',
      ],
    },
    {
      id: 'blanks-distance',
      kind: 'blanks',
      title: 'Fill in: how things scale with distance',
      prompt: 'You double your distance $r$ from each source. Enter the factor by which each quantity is multiplied (decimals are fine).',
      lines: [
        [{ tex: `E_\\text{point}:\\ \\times\\,\\blank{p} \\qquad E_\\text{line}:\\ \\times\\,\\blank{l} \\qquad E_\\text{sheet}:\\ \\times\\,\\blank{s}`, blanks: { p: { answer: { type: 'number', value: DL.point } }, l: { answer: { type: 'number', value: DL.line } }, s: { answer: { type: 'number', value: DL.sheet } } } }],
        [{ tex: `V_\\text{point}:\\ \\times\\,\\blank{v} \\qquad F_\\text{Coulomb}:\\ \\times\\,\\blank{f}`, blanks: { v: { answer: { type: 'number', value: DL.V } }, f: { answer: { type: 'number', value: forceRatio({ r: 2 }) } } } }],
      ],
      solution: [
        '**Fields (Gauss).** Point: $E = kq/r^2$ gives $1/4 = 0.25$. Line: $E = \\lambda/(2\\pi\\varepsilon_0 r)$ gives $1/2$. Sheet: $E = \\sigma/(2\\varepsilon_0)$ does not change: $1$.',
        '**Potential and force.** $V = kq/r$ is one power of $r$ gentler than its field: $1/2$. The Coulomb force between two charges falls like the field: $1/4$.',
      ],
    },
    {
      id: 'n-plates',
      kind: 'try',
      title: 'The field between charged plates',
      prompt: 'Two large parallel plates carry surface charge densities $+2.0\\ \\mu\\text{C/m}^2$ and $-2.0\\ \\mu\\text{C/m}^2$. What is the field between them (far from the edges), **in kN/C**?',
      answer: num(NP),
      hint: 'Each sheet gives $\\sigma/(2\\varepsilon_0)$; between oppositely charged plates the two fields point the same way.',
      solution: [
        '**Picture.** The $+$ sheet’s field points away from it, the $-$ sheet’s toward it: between the plates both point from $+$ to $-$ and add; outside they cancel.',
        '**Law.** Gauss with a pillbox: one sheet gives $\\sigma/(2\\varepsilon_0)$, so between the plates $E = \\sigma/\\varepsilon_0$.',
        `**Substitute.** $E = \\dfrac{2.0 \\times 10^{-6}}{8.85 \\times 10^{-12}} = ${sci(NP * 1e3, 3)}\\ \\text{N/C} = ${sig(NP, 3)}\\ \\text{kN/C}$.`,
        `**Check.** Twice one sheet’s $${sig(NP_ONE, 3)}\\ \\text{kN/C}$, and independent of the gap (that is why plates make uniform fields).`,
      ],
    },
    {
      id: 'wo-sphere',
      kind: 'workout',
      title: 'Problem: inside a charged insulating sphere',
      type: 'sphere-inside',
      ...sphereItem({ Q: 6, R: 0.1, f: 0.5 }),
      rubric: [
        'Spherical Gaussian surface of radius $r < R$ with $E$ constant and radial on it (2 points).',
        'Enclosed charge $Q r^3/R^3$ (2 points).',
        '$E = kQr/R^3$ evaluated in N/C (1 point).',
      ],
      generate: (rand) => sphereItem(pickSphere(rand)),
    },
    {
      id: 'wo-line-gauss',
      kind: 'workout',
      title: 'Derivation: the field of a long line of charge',
      type: 'coax',
      prompt: 'A very long straight line carries uniform charge $\\lambda$ per meter. Use Gauss\'s law to derive the field at distance $r$ from it, $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$, and show that this equals $\\dfrac{2k\\lambda}{r}$. Explain why the ends of your Gaussian surface contribute no flux.',
      answer: { type: 'proof', noun: 'derivation' },
      hints: [
        'By symmetry the field points radially away from the line and has the same size at the same $r$. Which closed surface matches that?',
        'A coaxial cylinder of radius $r$ and length $L$: the curved side has area $2\\pi rL$; it encloses charge $\\lambda L$.',
        'On the flat ends, is $\\vec E$ along the normal or in the surface?',
      ],
      solution: [
        '**Symmetry.** The line looks the same from every angle around it and from every point along it, so $\\vec E$ points radially outward (for $\\lambda > 0$) and depends only on $r$.',
        '**Surface.** Choose a closed cylinder of radius $r$ and length $L$, coaxial with the line.',
        '**Flux.** On the two flat ends $\\vec E$ lies in the surface (perpendicular to the normal), so $\\vec E \\cdot d\\vec A = 0$ there. On the curved side $\\vec E$ is parallel to the normal and has the same size everywhere, so $\\Phi_E = E\\,(2\\pi r L)$.',
        '**Charge.** The cylinder encloses a length $L$ of the line: $Q_\\text{enc} = \\lambda L$.',
        '**Gauss.** $E\\,(2\\pi rL) = \\dfrac{\\lambda L}{\\varepsilon_0}$, so $E = \\dfrac{\\lambda}{2\\pi\\varepsilon_0 r}$. Since $k = \\dfrac{1}{4\\pi\\varepsilon_0}$, $\\dfrac{1}{2\\pi\\varepsilon_0} = 2k$ and $E = \\dfrac{2k\\lambda}{r}$.',
        '**Check.** $L$ cancels, as it must for an infinite line, and $E \\propto 1/r$: gentler than a point charge’s $1/r^2$.',
      ],
      rubric: [
        'Symmetry argument: radial field depending only on $r$ (2 points).',
        'Coaxial cylinder chosen; zero flux through the ends with the reason (2 points).',
        'Flux $E \\cdot 2\\pi rL$ and enclosed charge $\\lambda L$ (2 points).',
        'Solved for $E$ and rewritten as $2k\\lambda/r$ (2 points).',
      ],
    },
    written('w-shell', 'Problem: a charge inside a conducting shell', 'shell', shellItem({ q: 3, Qs: -5, a: 0.1, b: 0.15, r3: 0.3 })),
    written('w-coax', 'Problem: a charged wire inside a conducting tube', 'coax', coaxItem({ l1: 4, l2: -6, a: 0.01, b: 0.02, r3: 0.05 })),

    // ============================================================ potential
    {
      id: 'q-equipotential',
      kind: 'try',
      title: 'Quick: along an equipotential',
      prompt: 'A charge $q$ is carried along an equipotential surface from one point to another. How much work does the electric field do on it?',
      ...choices([
        { label: 'Zero', why: 'Right: $W = -q\\,\\Delta V$ and $\\Delta V = 0$. The field is perpendicular to the surface, so it has no component along the path.' },
        { label: '$qEd$, with $d$ the distance moved', why: '$qEd$ is the work only when the motion is along the field. Along an equipotential the motion is perpendicular to it.' },
        { label: '$qV$, with $V$ the potential of the surface', why: 'Work depends on the potential difference, not on the value of $V$.' },
        { label: 'It depends on the path taken', why: 'The electric force is conservative: the work depends only on the start and end potentials.' },
      ]),
      hint: 'Work by the field is $-q\\,\\Delta V$.',
      solution: [
        '**Law.** The field’s work is $W = -q(V_f - V_i)$, for any path (the electric force is conservative).',
        '**Apply.** On an equipotential $V_f = V_i$, so $W = 0$; equivalently $\\vec E$ is perpendicular to the surface and has no component along the motion.',
      ],
    },
    quick('q-equip-spacing', 'reading equipotentials', 'A map shows equipotential lines drawn every $10\\ \\text{V}$. Where is the electric field strongest, and which way does it point?', [
      { label: 'Where the lines are closest together, pointing across them toward lower $V$', why: 'Right: $|E| \\approx |\\Delta V|/\\Delta s$, so the smallest spacing for the same $10\\ \\text{V}$ step means the largest field; $\\vec E$ points downhill, perpendicular to the lines.' },
      { label: 'Where the lines are farthest apart, pointing toward higher $V$', why: 'Wide spacing means $V$ changes slowly: a weak field. And $\\vec E$ points toward lower potential.' },
      { label: 'Where $V$ is largest, pointing along the lines', why: 'The value of $V$ does not set the field, its rate of change does; and $\\vec E$ is perpendicular to equipotentials.' },
      { label: 'Where the lines are closest together, pointing along the lines', why: 'Moving along an equipotential does not change $V$, so $\\vec E$ has no component along it.' },
    ], 'The field is the steepness of the potential, $|E| = |\\Delta V|/\\Delta s$, pointing downhill.', [
      '**Law.** $E_s = -\\Delta V/\\Delta s$: the field is how fast $V$ falls per meter, and points toward lower $V$.',
      '**Read the map.** Same $10\\ \\text{V}$ between neighbors, so the smallest gap $\\Delta s$ gives the largest $|E|$; the direction is perpendicular to the lines, downhill.',
    ]),
    {
      id: 'q-field-from-v',
      kind: 'try',
      title: 'Quick: field from potential',
      prompt: 'In a region of uniform field, $V = 120\\ \\text{V}$ at $x = 0$ and $V = 40\\ \\text{V}$ at $x = 4.0\\ \\text{cm}$. What is the electric field?',
      ...choices([
        { label: `$${sig(FV, 3)}\\ \\text{V/m}$ toward $+x$`, why: `Right: $E = \\Delta V/d = 80\\ \\text{V}/0.040\\ \\text{m} = ${sig(FV, 3)}\\ \\text{V/m}$, pointing toward lower potential.` },
        { label: `$${sig(FV, 3)}\\ \\text{V/m}$ toward $-x$`, why: 'The field points downhill in potential: from $120\\ \\text{V}$ toward $40\\ \\text{V}$, i.e. toward $+x$.' },
        { label: `$${sig(FV_WRONG, 3)}\\ \\text{V/m}$ toward $+x$`, why: 'Use the potential difference ($80\\ \\text{V}$), not the value at one point.' },
        { label: `$${sig(FV_CM, 3)}\\ \\text{V/m}$ toward $+x$`, why: 'The distance must be in meters: $4.0\\ \\text{cm} = 0.040\\ \\text{m}$.' },
      ]),
      hint: '$E = -\\dfrac{dV}{dx}$: the size is the drop per meter, the direction is toward lower $V$.',
      solution: [
        '**Law.** In a uniform field $E_x = -\\Delta V/\\Delta x$: the field points toward lower potential.',
        `**Substitute.** $E_x = -\\dfrac{40 - 120}{0.040} = +${sig(FV, 3)}\\ \\text{V/m}$, so the field is $${sig(FV, 3)}\\ \\text{V/m}$ toward $+x$ (from $120\\ \\text{V}$ toward $40\\ \\text{V}$).`,
      ],
    },
    {
      id: 'q-electron-speed',
      kind: 'try',
      title: 'Quick: an electron gun',
      type: 'proton-speed',
      prompt: 'An electron starts from rest and is accelerated through a potential difference of $500\\ \\text{V}$. How fast is it going?',
      ...choices([
        { label: `$${sci(ES.v, 3)}\\ \\text{m/s}$`, why: `Right: $K = 500\\ \\text{eV} = ${sci(ES.K, 3)}\\ \\text{J}$ and $v = \\sqrt{2K/m_e}$.` },
        { label: `$${sci(ES_NO2, 3)}\\ \\text{m/s}$`, why: 'This used $v = \\sqrt{K/m}$: kinetic energy is $\\tfrac12 mv^2$, so $v = \\sqrt{2K/m}$.' },
        { label: `$${sci(ES_P, 3)}\\ \\text{m/s}$`, why: 'That is a proton\'s speed: the electron is about 1836 times lighter, so it is much faster.' },
        { label: `$${sci(ES_SQ, 3)}\\ \\text{m/s}$`, why: 'This is $2K/m$, which is $v^2$: take the square root.' },
      ]),
      hint: '$K = e\\,\\Delta V$, then $\\tfrac12 m v^2 = K$.',
      solution: [
        '**Law.** Energy conservation: the electron gains $K = e\\,\\Delta V$ (it falls "uphill" in $V$, losing potential energy).',
        `**Energy.** $K = (1.602 \\times 10^{-19})(500) = ${sci(ES.K, 3)}\\ \\text{J}$.`,
        `**Speed.** $v = \\sqrt{2K/m_e} = \\sqrt{2(${sci(ES.K, 3)})/(9.109 \\times 10^{-31})} = ${sci(ES.v, 3)}\\ \\text{m/s}$, about 4 % of light speed, so non-relativistic is fine.`,
      ],
    },
    {
      id: 'q-midpoint-potential',
      kind: 'try',
      title: 'Quick: potential versus field',
      type: 'potential-points',
      prompt: 'At the midpoint between charges $+q$ and $-q$, which is true?',
      ...choices([
        { label: '$V = 0$ but $E \\ne 0$', why: 'Right: the potentials $kq/r$ and $-kq/r$ cancel as signed numbers, but the field vectors point the same way and add.' },
        { label: '$V = 0$ and $E = 0$', why: 'Zero potential does not mean zero field: the field is the slope of $V$, and $V$ is changing steeply there.' },
        { label: '$V \\ne 0$ but $E = 0$', why: 'Both fields point toward $-q$, so they cannot cancel; the potentials do cancel.' },
        { label: '$V \\ne 0$ and $E \\ne 0$', why: 'Potential is a signed scalar: $+kq/r$ and $-kq/r$ add to zero.' },
      ]),
      hint: 'Add the potentials as numbers and the fields as arrows.',
      solution: [
        '**Potential.** A signed scalar: $V = kq/r + k(-q)/r = 0$.',
        '**Field.** A vector: both fields point toward $-q$, so $E = 2kq/r^2 \\ne 0$. A point of zero potential need not be a point of zero field (and vice versa).',
      ],
    },
    {
      id: 'blanks-energy',
      kind: 'blanks',
      title: 'Fill in: signs of energy and work',
      prompt: 'Choose the word that completes each statement ($U$ is potential energy, $K$ kinetic energy).',
      lines: [
        ['\\text{A proton moves from } {+100\\ \\text{V}} \\text{ to } 0\\ \\text{V}\\text{: its } U', chip('pU', 'decreases'), '\\text{and the field does}', { id: 'pW', chips: ['\\text{positive}', '\\text{negative}', '\\text{zero}'], answer: '\\text{positive}' }, '\\text{work.}'],
        ['\\text{An electron moves from } 0\\ \\text{V} \\text{ to } {+100\\ \\text{V}}\\text{: its } U', chip('eU', 'decreases'), '\\text{and its } K', chip('eK', 'increases')],
        ['\\text{Two positive charges are pushed closer: } U = kq_1q_2/r', chip('uU', 'increases')],
      ],
      solution: [
        '**Proton.** $\\Delta U = q\\,\\Delta V = (+e)(-100\\ \\text{V}) < 0$; the field does work $W = -\\Delta U > 0$.',
        '**Electron.** $\\Delta U = (-e)(+100\\ \\text{V}) < 0$, so it gains kinetic energy: negative charges fall uphill in $V$.',
        '**Like charges.** $U = kq_1q_2/r > 0$ grows as $r$ shrinks; you must do positive work to push them together.',
      ],
    },
    {
      id: 'n-plates-dv',
      kind: 'try',
      title: 'Energy change in a uniform field',
      prompt: 'An electron moves $2.0\\ \\text{cm}$ in the direction **opposite** to a uniform $1500\\ \\text{V/m}$ field. By how much does its potential energy change, **in eV** (negative for a decrease)?',
      answer: num(PD_U),
      hint: 'First $\\Delta V$ (moving against $\\vec E$ goes uphill in $V$, by $Ed$), then $\\Delta U = q\\,\\Delta V$ with $q = -e$.',
      solution: [
        '**Picture.** $\\vec E$ points toward lower $V$, so moving against it goes to higher $V$: $\\Delta V > 0$.',
        `**Law.** Uniform field: $|\\Delta V| = Ed = (1500\\ \\text{V/m})(0.020\\ \\text{m}) = ${sig(PD_V, 3)}\\ \\text{V}$, so $\\Delta V = +${sig(PD_V, 3)}\\ \\text{V}$.`,
        `**Energy.** $\\Delta U = q\\,\\Delta V = (-e)(+${sig(PD_V, 3)}\\ \\text{V}) = ${sig(PD_U, 3)}\\ \\text{eV}$.`,
        '**Check.** A decrease: the field pushes the electron against $\\vec E$, so it does positive work and the electron’s potential energy falls, like a ball rolling downhill.',
      ],
    },
    {
      id: 'wo-proton-speed',
      kind: 'workout',
      title: 'Problem: a proton between plates',
      type: 'proton-speed',
      ...protonItem({ dV: 1500 }),
      rubric: [
        'Energy conservation with $K_i = 0$: $K_f = q|\\Delta V|$ (2 points).',
        'Kinetic energy in joules (1 point).',
        '$v = \\sqrt{2K/m}$ with the proton mass, converted to km/s (2 points).',
      ],
      generate: (rand) => protonItem(pickProton(rand)),
    },
    {
      id: 'wo-pair-work',
      kind: 'workout',
      title: 'Problem: assembling two charges',
      type: 'pair-work',
      ...pairItem({ Q: 5, q: 2, r: 0.3 }),
      rubric: [
        'Potential of the fixed charge $kQ/r$, zero at infinity (2 points).',
        '$W = q\\,\\Delta V$ (equivalently $kQq/r$) with SI units (2 points).',
        'Answer in mJ, positive (1 point).',
      ],
      generate: (rand) => pairItem(pickPair(rand)),
    },
    written('w-potential-points', 'Problem: potential and work at a point', 'potential-points', potentialItem({ q1: 6, q2: -4, x2: 0.4, py: 0.3, q: 2 })),
    written('w-release', 'Problem: released from rest near a charge', 'release-speed', releaseItem({ Q: 5, q: 2, m: 1, r1: 0.1, r2: 0.4 })),
    {
      id: 'explain-e-v',
      kind: 'explain',
      title: 'Explain it back',
      prompt: 'Explain the difference between the electric field and the electric potential of a set of charges: what kind of quantity each is, how you add contributions, how they fall off for a point charge, and how one is found from the other.',
      points: [
        'The field is a vector (N/C = V/m): contributions add as arrows, by components. The potential is a signed scalar (V): contributions add as numbers.',
        'For a point charge $E = k|q|/r^2$ but $V = kq/r$: the potential falls off one power of $r$ more slowly.',
        '$\\vec E$ is the downhill slope of $V$ ($E_x = -dV/dx$): it points toward lower potential, perpendicular to equipotentials; in a uniform field $|\\Delta V| = Ed$.',
        'One can be zero where the other is not, e.g. the midpoint of $+q$ and $-q$ has $V = 0$ but $E \\ne 0$.',
      ],
    },
  ],
};
