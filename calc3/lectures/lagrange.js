/**
 * Lecture 22 · Lagrange multipliers (Workbook 3.6). Design: calc3/PLAN.md § 22.
 * Every function is typed once as text and read with core/expr.js. Each Lagrange system below is solved in closed form
 * (the way the narration solves it), and the solutions are checked at import: they satisfy ∇f = λ∇g (+ μ∇h) and the
 * constraints, and a dense walk along the constraint finds no larger or smaller value. A mismatch throws.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { cross, dot, gradient, linspace, norm, scale, texNum, unit } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const XY = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const TAU = 2 * Math.PI;

/** A function from its typed form: callable positionally, with `.text` and `.tex` (as expr.js reads it). */
function fn(text, vars = XY) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
function assert(ok, what) {
  if (!ok) throw new Error(`lagrange.js: ${what}`);
}
const near = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const n = (x) => texNum(Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : x);
const nb = (x) => `{${n(x)}}`; // braced: a leading minus stays unary after \text{…}
const pt = (p) => `(${p.map(n).join(', ')})`;
/** λ with ∇f = λ∇g at p (checks that the gradients really are parallel), or throws. */
function multiplier(f, g, p, what) {
  const a = gradient(f, p);
  const b = gradient(g, p);
  const k = dot(a, b) / dot(b, b);
  assert(a.every((v, i) => Math.abs(v - k * b[i]) < 1e-6), `${what}: ∇f not parallel to ∇g at ${p}`);
  return k;
}
/** A walk along the constraint (dense sampling) confirms the claimed max and min: never beaten, closely reached. */
function confirm(f, r, hi, lo, what) {
  const vals = linspace(0, TAU, 2001).map((t) => f(...r(t)));
  const mx = Math.max(...vals);
  const mn = Math.min(...vals);
  assert(mx <= hi + 1e-9 && hi - mx < 1e-4 && mn >= lo - 1e-9 && mn - lo < 1e-4, `${what}: walk finds ${mn}..${mx}`);
  return { hi, lo };
}

/** Runtime: the Lagrange point's arclength parameter u for the polar angle θ on a circle about the origin. */
function circleU(L, th) {
  const u0 = L.paramOf([1, 0]);
  const u1 = L.paramOf([Math.cos(0.3), Math.sin(0.3)]);
  const d = (((u1 - u0) % 1) + 1) % 1;
  return u0 + (d < 0.5 ? 1 : -1) * (th / TAU);
}

const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beats 1, 3, 10: f = xy on the unit circle. */
const XYF = fn('xy');
const CIRC = fn('x^2 + y^2');
const UNIT = (t) => [Math.cos(t), Math.sin(t)];
const ALONG = (t) => XYF(...UNIT(t)); // f along the circle, against θ
const R2 = 1 / Math.SQRT2;
const XY_PTS = [[R2, R2], [-R2, -R2], [R2, -R2], [-R2, R2]];
const XY_LAM = XY_PTS.map((p) => multiplier(XYF, CIRC, p, 'xy on the circle'));
XY_PTS.forEach((p) => assert(near(CIRC(...p), 1), 'xy points on the circle'));
const XY_HI = XYF(R2, R2);
const XY_LO = XYF(R2, -R2);
confirm(XYF, UNIT, XY_HI, XY_LO, 'xy on the circle: max ½, min −½');
const TH_MAX = Math.PI / 4;
const TH_MIN = (3 * Math.PI) / 4;
assert(near(ALONG(TH_MAX), XY_HI) && near(ALONG(TH_MIN), XY_LO), 'xy: angles of the max and min');
assert(near(XY_LAM[0], 0.5) && near(XY_LAM[2], -0.5), 'xy multipliers ±½');

/** Beats 4, 5, 10: f = 2x² + 3y² on x² + y² = 4. */
const ELL = fn('2x^2 + 3y^2');
const C4 = 4;
const R4 = Math.sqrt(C4);
const CASE_X0 = [[0, R4], [0, -R4]];
const CASE_Y0 = [[R4, 0], [-R4, 0]];
const LAM_X0 = multiplier(ELL, CIRC, CASE_X0[0], 'cases x = 0'); // 3
const LAM_Y0 = multiplier(ELL, CIRC, CASE_Y0[0], 'cases y = 0'); // 2
const F_X0 = ELL(...CASE_X0[0]); // 12
const F_Y0 = ELL(...CASE_Y0[0]); // 8
confirm(ELL, (t) => [R4 * Math.cos(t), R4 * Math.sin(t)], F_X0, F_Y0, 'cases: max 12, min 8');
assert(near(LAM_X0, 3) && near(LAM_Y0, 2), 'cases: λ = 3 at the max, 2 at the min');

/** Beat 6: f = xy on x²/8 + y²/2 = 1. */
const ELLIPSE = fn('x^2/8 + y^2/2');
const EA = Math.sqrt(8);
const EB = Math.sqrt(2);
const ER = (t) => [EA * Math.cos(t), EB * Math.sin(t)];
const E_MAX = [[2, 1], [-2, -1]];
const E_MIN = [[2, -1], [-2, 1]];
[...E_MAX, ...E_MIN].forEach((p) => assert(near(ELLIPSE(...p), 1), 'ellipse points'));
const E_LAM = [...E_MAX, ...E_MIN].map((p) => multiplier(XYF, ELLIPSE, p, 'xy on the ellipse'));
assert(E_LAM.every((k) => near(Math.abs(k), 2)), 'ellipse: λ = ±2');
confirm(XYF, ER, XYF(...E_MAX[0]), XYF(...E_MIN[0]), 'ellipse: max 2, min −2');

/** Beat 7: x²y on x² + 2y² = 6. */
const FL_F = fn('x^2 y');
const FL_G = fn('x^2 + 2y^2');
const FL_C = 6;
const FL_MAX = [2, 1];
const FL_MIN = [2, -1];
assert(near(FL_G(...FL_MAX), FL_C) && near(FL_G(...FL_MIN), FL_C), 'fill-lagrange points on the constraint');
multiplier(FL_F, FL_G, FL_MAX, 'fill-lagrange max');
multiplier(FL_F, FL_G, FL_MIN, 'fill-lagrange min');
const FL_EXT = confirm(FL_F, (t) => [Math.sqrt(FL_C) * Math.cos(t), Math.sqrt(FL_C / 2) * Math.sin(t)], FL_F(...FL_MAX), FL_F(...FL_MIN), 'fill-lagrange: max 4, min −4');

/** Beats 8, 11: a linear f on a sphere. */
const SPH = fn('x^2 + y^2 + z^2', XYZ);
/** The plane a·x = c as four corners around its point nearest the origin (half-width e). */
function planeCorners(a, c, e) {
  const nn = unit(a);
  const e1 = unit(cross(a, Math.abs(nn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
  const e2 = unit(cross(nn, e1));
  const o = scale(c / dot(a, a), a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => o.map((v, i) => v + e * (s * e1[i] + t * e2[i])));
}
function linearItem({ a, R }) {
  const len = norm(a);
  const ftext = ['x', 'y', 'z'].map((v, i) => [a[i], v]).reduce((s, [k, v]) => (k === 0 ? s : `${s}${s ? (k < 0 ? ' - ' : ' + ') : k < 0 ? '-' : ''}${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}`), '');
  const f = fn(ftext, XYZ);
  const top = a.map((v) => (R * v) / len);
  const bot = top.map((v) => -v);
  assert(near(SPH(...top), R * R) && near(f(...top), R * len) && near(f(...bot), -R * len), `wo-lagrange ${ftext}`);
  multiplier(f, SPH, top, `wo-lagrange ${ftext}`);
  const aTex = `\\langle ${a.join(', ')} \\rangle`;
  return {
    prompt: `Find the maximum and minimum of $f(x, y, z) = ${f.tex}$ on the sphere $x^2 + y^2 + z^2 = ${R * R}$. Enter them as $\\langle \\text{max}, \\text{min} \\rangle$.`,
    answer: { type: 'vector', value: [String(Math.round(R * len)), String(-Math.round(R * len))] },
    hints: [
      `$\\nabla f = ${aTex}$ and $\\nabla g = \\langle 2x, 2y, 2z \\rangle$, so $${aTex} = \\lambda\\langle 2x, 2y, 2z \\rangle$.`,
      `So $(x, y, z) = \\frac{1}{2\\lambda}${aTex}$: a multiple of $${aTex}$. Put it into the constraint.`,
    ],
    solution: [
      `The system is $${aTex} = \\lambda\\langle 2x, 2y, 2z\\rangle$ with $x^2 + y^2 + z^2 = ${R * R}$. Since $\\nabla f \\ne \\vec 0$, $\\lambda \\ne 0$, and $(x, y, z) = \\frac{1}{2\\lambda}${aTex}$.`,
      `Then $x^2 + y^2 + z^2 = \\frac{${len * len}}{4\\lambda^2} = ${R * R}$, so $\\lambda = \\pm\\frac{${len}}{${2 * R}}$ and $(x, y, z) = \\pm\\frac{${R}}{${len}}${aTex}$: the points $${pt(top)}$ and $${pt(bot)}$.`,
      `$f${pt(top)} = ${n(R * len)}$ and $f${pt(bot)} = ${n(-R * len)}$. The sphere is closed and bounded, so these are the max $${n(R * len)}$ and the min $${n(-R * len)}$.`,
      `Check with geometry: $f = ${aTex}\\cdot\\langle x, y, z\\rangle$ is largest when $\\langle x, y, z\\rangle$ points along $${aTex}$; then it equals $|${aTex}|\\cdot ${R} = ${len}\\cdot ${R} = ${n(R * len)}$.`,
    ],
  };
}
const SPH_A = [2, -1, 2];
const SPH_R = 6;
const WO_LAG = linearItem({ a: SPH_A, R: SPH_R });
assert(WO_LAG.answer.value.join() === '18,-18', 'wo-lagrange is not PLAN\'s ⟨18, −18⟩');
const SPH_TOP = SPH_A.map((v) => (SPH_R * v) / norm(SPH_A)); // (4, −2, 4)
const SPH_C = dot(SPH_A, SPH_TOP); // 18
const SPH_F = fn('2x - y + 2z', XYZ);
assert(near(SPH_F(...SPH_TOP), SPH_C) && near(SPH_C, 18), 'three-vars: c = 18 at (4, −2, 4)');
const NICE = [[1, 2, 2], [2, 3, 6], [1, 4, 8], [2, 6, 9], [4, 4, 7], [2, 1, 2]];

/** Beat 9: f = xy + xz + yz on x² + y² + z² = 2, z = 1. */
const TWO_F = fn('xy + xz + yz', XYZ);
const TWO_G = SPH;
const TWO_H = fn('z', XYZ);
const H2 = Math.SQRT2 / 2;
const TWO_PTS = [
  { p: [H2, H2, 1], kind: 'max' },
  { p: [-H2, -H2, 1], kind: 'other' },
  { p: [-1, 0, 1], kind: 'min' },
  { p: [0, -1, 1], kind: 'min' },
];
for (const { p } of TWO_PTS) {
  assert(near(TWO_G(...p), 2) && near(TWO_H(...p), 1), `two constraints: ${p} on the circle`);
  // ∇f = λ∇g + μ∇h: the x and y equations fix λ, the z equation then gives μ
  const gf = gradient(TWO_F, p);
  const lam = Math.abs(p[0]) > 1e-9 ? gf[0] / (2 * p[0]) : gf[1] / (2 * p[1]);
  assert(near(gf[0], 2 * lam * p[0]) && near(gf[1], 2 * lam * p[1]), `two constraints: multipliers at ${p}`);
}
const TWO_R = (t) => [Math.cos(t), Math.sin(t), 1];
confirm(TWO_F, TWO_R, TWO_F(...TWO_PTS[0].p), TWO_F(...TWO_PTS[2].p), 'two constraints');
assert(near(TWO_F(...TWO_PTS[0].p), 0.5 + Math.SQRT2) && near(TWO_F(...TWO_PTS[2].p), -1) && near(TWO_F(...TWO_PTS[1].p), 0.5 - Math.SQRT2), 'two constraints: ½ ± √2 and −1');

// ---------------------------------------------------------------- scene helpers

/** The unit-circle plane of beats 1 and 3 (and its xy contours). */
function circlePlane(s, { x, width = 430, visible = false } = {}) {
  return s.plane({ x, y: 300, width, range: [-1.7, 1.7, -1.7, 1.7], labels: false, visible });
}
const XY_LEVELS = [-1, XY_LO, XY_HI, 1];

/** Beats 5, 10: the circle x² + y² = 4 with the two tangent ellipses of 2x² + 3y². */
function casesPlane(s, { x = 680, shown = false } = {}) {
  const v = shown ? {} : { visible: false };
  const p = s.plane({ x: x + 50, y: 300, width: 340, range: [-3, 3, -3, 3], labels: false, names: ['x', 'y'], ...v });
  const circle = p.parametric((t) => [R4 * Math.cos(t), R4 * Math.sin(t)], { t: [0, TAU], color: C.red, width: 4, ...v });
  const lo = p.levelCurve(ELL, F_Y0, { color: C.blue, ...(shown ? {} : { visible: false }) });
  const hi = p.levelCurve(ELL, F_X0, { color: C.teal, ...(shown ? {} : { visible: false }) });
  const ptsY0 = CASE_Y0.map((q) => p.point(q, { color: C.blue, r: 9, ...v }));
  const ptsX0 = CASE_X0.map((q) => p.point(q, { color: C.teal, r: 9, ...v }));
  return { p, circle, lo, hi, ptsY0, ptsX0 };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'lagrange',
  title: 'Lagrange multipliers',
  goals: [
    'See why, at a constrained max or min of $f$ on $g = c$ (with $\\nabla g \\ne \\vec 0$), $\\nabla f = \\lambda\\nabla g$: the level curve of $f$ is tangent to the constraint',
    'Solve $\\nabla f = \\lambda\\nabla g$, $g = c$ by cases (never dividing by something that could be zero), evaluate $f$ at every solution and compare',
    'Handle three variables and two constraints: $\\nabla f = \\lambda\\nabla g + \\mu\\nabla h$',
  ],
  beats: [
    // 1
    {
      id: 'leash',
      title: 'Optimizing on a leash',
      scene(s) {
        const p = circlePlane(s, { x: 265 });
        const map = p.contours(XYF, XY_LEVELS, { width: 2.5, visible: false });
        // Each level's tag in its curve's colour.
        const tags = [[-1.45, XY_HI, '\\dfrac12'], [1.45, XY_LO, '-\\,\\dfrac12']].map(([x, c, tex]) => p.label([x, c / x], tex, { size: 30, color: map.level(c).color, anchor: x < 0 ? 'below left' : 'below', visible: false }));
        // At the max ∇f and ∇g point the same way and the calculator draws both arrows equally long, so ∇f would hide
        // under ∇g. A longer ∇f, made first (so it sits underneath), sticks out past the ∇g arrow there.
        const fMax = p.vector(scale(0.95, unit(gradient(XYF, XY_PTS[0]))), { tail: XY_PTS[0], color: C.purple, width: 4.5, visible: false });
        const L = p.lagrange(XYF, CIRC, 1, { at: [1, 0], len: 0.6, color: C.red, fColor: C.purple, gColor: C.red, visible: false });
        // The θ-axis runs a little past 2π so the 2π tick can sit right of the graph's end, clear of the curve.
        const ax = s.axes({ x: 715, y: 230, width: 380, height: 200, range: [0, 7, -0.75, 0.75], labels: false, names: ['\\theta', 'f'], visible: false });
        const gr = ax.graph(ALONG, { domain: [0, TAU], color: C.blue, visible: false });
        const km = ax.marker(0, { graph: gr, color: C.purple, visible: false });
        const tk = [
          ax.label([Math.PI, 0], '\\pi', { size: 30, anchor: 'below right', visible: false }),
          ax.label([TAU, 0], '2\\pi', { size: 30, anchor: 'below right', visible: false }),
        ];
        const cap = s.tex('f = xy \\text{ on } x^2 + y^2 = 1', { x: 715, y: 395, size: 32, visible: false });
        const law = s.tex('\\col{purple}{\\nabla f} = \\lambda\\, \\col{red}{\\nabla g}', { x: 715, y: 490, size: 44, visible: false });
        return { p, map, tags, fMax, L, ax, gr, km, tk, cap, law };
      },
      steps: [
        {
          say: 'Walk around the unit circle, and watch $f = xy${f equals x y} as you go. The circle is your leash: you can\'t leave it. The graph on the right records $f${f} as you walk.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.ax.draw({ duration: 700 }), o.cap.fadeIn());
            await s.all(o.map.draw({ duration: 900 }), o.L.draw(), o.tk[0].fadeIn(), o.tk[1].fadeIn(), ...o.tags.map((t) => t.fadeIn({ delay: 600 })));
            await o.km.draw();
            await s.all(o.L.slide(circleU(o.L, TAU), { duration: 6000 }), o.km.slideTo(TAU, { duration: 6000 }), o.gr.draw({ duration: 6000 }));
          },
        },
        {
          say: 'Where $f${f} is biggest, one half, the level curve $xy = \\frac12${x y equals one half} doesn\'t cross the circle. It just kisses it. Anywhere it crossed, you could step across it to a higher level. And look at the arrows: $\\nabla f${grad f} and $\\nabla g${grad g} point the same way.',
          do: async (s, o) => {
            await s.all(o.L.slide(circleU(o.L, TH_MAX), { duration: 2600 }), o.km.slideTo(TH_MAX, { duration: 2600 }));
            await s.all(o.map.highlight(XY_HI, { color: C.yellow }), o.fMax.grow());
          },
        },
        {
          say: 'Two curves that touch like that have the same tangent line, so their normals line up. The normals are the gradients: $\\nabla f = \\lambda\\nabla g${grad f equals lambda grad g}. The same thing happens at the minimum, with the arrows pointing opposite ways.',
          do: async (s, o) => {
            await o.law.write();
            await s.all(o.map.unhighlight(), o.fMax.fadeOut());
            await s.all(o.L.slide(circleU(o.L, TH_MIN), { duration: 2000 }), o.km.slideTo(TH_MIN, { duration: 2000 }));
            await o.map.highlight(XY_LO, { color: C.yellow });
          },
        },
      ],
    },

    // 2
    {
      id: 'lagrange-card',
      title: 'The method',
      scene(s) {
        const card = s.defCard({
          kind: 'theorem',
          title: 'Lagrange multipliers',
          y: 130,
          width: 880,
          body: 'If $f$ has a max or min on the curve $g(x, y) = c$ at a point where $\\nabla g \\ne \\vec 0$, then $\\nabla f = \\lambda \\nabla g$ there for some number $\\lambda$.',
          visible: false,
        });
        const sys = s.tex('\\begin{aligned} f_x &= \\lambda g_x \\\\ f_y &= \\lambda g_y \\\\ g(x, y) &= c \\end{aligned}', { x: 250, y: 380, size: 42, visible: false });
        const brace = s.text('3 equations, 3 unknowns: x, y, λ', { x: 265, y: 515, size: 28, color: C.muted, visible: false });
        const steps = [
          ['1. Solve the system', C.blue, 490],
          ['2. Evaluate f at every solution', C.orange, 490],
          ['3. Compare: largest = max,', C.green, 490],
          ['smallest = min', C.green, 522],
        ].map(([t, c, x], i) => s.text(t, { x, y: 310 + 56 * i, size: 30, color: c, anchor: [0, 0.5], visible: false }));
        const note = s.stamp('candidates, not verdicts', { x: 680, y: 535, color: 'yellow', size: 28, rotate: -3 });
        return { card, sys, brace, steps, note };
      },
      steps: [
        {
          say: 'Here\'s the method. The gradient condition gives two equations, and the constraint itself is the third. Three equations, three unknowns: $x${x}, $y${y}, and the multiplier $\\lambda${lambda}.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sys.write({ duration: 1400 });
            await o.brace.fadeIn();
          },
        },
        {
          say: 'Solve, evaluate $f${f} at every solution, and compare. If the constraint curve is closed and bounded, the largest value is the max and the smallest is the min. The method only finds candidates; comparing decides.',
          do: async (s, o) => {
            await s.stagger(o.steps.map((m) => () => m.fadeIn()), 500);
            await o.note.slam();
          },
        },
      ],
    },

    // 3
    {
      id: 'xy-circle',
      title: 'xy on the unit circle',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 480, h: 520, title: '$f = xy$,  $g = x^2 + y^2 = 1$', visible: false });
        const p = circlePlane(s, { x: 730, width: 390 });
        const circle = p.parametric(UNIT, { t: [0, TAU], color: C.red, width: 4, visible: false });
        const lv = [XY_HI, XY_LO].map((c) => p.levelCurve(XYF, c, { color: c > 0 ? C.green : C.red, visible: false }));
        const dots = XY_PTS.map((q) => p.point(q, { color: XYF(...q) > 0 ? C.green : C.red, r: 9, visible: false }));
        const labs = XY_PTS.map((q) => p.label(q, XYF(...q) > 0 ? '\\dfrac12' : '-\\,\\dfrac12', { size: 32, color: XYF(...q) > 0 ? C.green : C.red, anchor: `${q[1] > 0 ? 'above' : 'below'} ${q[0] > 0 ? 'right' : 'left'}`, visible: false }));
        return { pad, p, circle, lv, dots, labs };
      },
      steps: [
        {
          say: 'Write the system. The gradient of $xy${x y} is $\\langle y, x\\rangle${the vector y, x}, and the gradient of $x^2 + y^2${x squared plus y squared} is $\\langle 2x, 2y\\rangle${the vector two x, two y}. So $y = 2\\lambda x${y equals two lambda x} and $x = 2\\lambda y${x equals two lambda y}, plus the circle.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.p.draw({ duration: 700 }));
            await o.circle.draw({ duration: 900 });
            await o.pad.add('y = 2\\lambda x,\\quad x = 2\\lambda y', { tex: true, color: 'blue' });
          },
        },
        {
          say: 'Could $x${x} be zero? Then the first equation forces $y = 0${y equals zero} too, and the origin isn\'t on the circle. So $x${x} and $y${y} are both nonzero, and now it\'s safe to divide: $\\lambda = \\frac{y}{2x} = \\frac{x}{2y}${lambda equals y over two x equals x over two y}, which gives $x^2 = y^2${x squared equals y squared}.',
          do: async (s, o) => {
            await o.pad.add('x = 0 \\Rightarrow y = 0', { tex: true, color: 'yellow' });
            await o.pad.add('\\text{not on the circle}', { tex: true, color: 'yellow' });
            await o.pad.add('\\lambda = \\dfrac{y}{2x} = \\dfrac{x}{2y} \\Rightarrow x^2 = y^2', { tex: true });
            await o.pad.add('2x^2 = 1:\\ \\ x, y = \\pm\\dfrac{1}{\\sqrt2}', { tex: true });
          },
        },
        {
          say: 'Four candidates. Where $x${x} and $y${y} have the same sign, $f${f} is one half: the max. Where the signs differ, it\'s minus one half: the min. Here $\\lambda${lambda} is one half at the max and minus one half at the min: a negative multiplier is perfectly fine.',
          do: async (s, o) => {
            await s.stagger(o.dots.map((d) => () => d.draw()), 250);
            await s.all(...o.labs.map((l) => l.fadeIn()), o.pad.add('\\col{green}{\\text{max } \\dfrac12},\\ \\ \\col{red}{\\text{min } {-\\,\\dfrac12}}', { tex: true }));
            await s.all(...o.lv.map((c) => c.fadeIn()));
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-lagrange',
      kind: 'lab',
      title: 'Lagrange multipliers in the lab',
      say: 'Here is the Lagrange calculator from the lab. It solves the system for you and shows the level curves of $f${f} touching the constraint.',
      prompt: 'The lab\u2019s **Lagrange calculator** solves $\\nabla f = \\lambda \\nabla g$, $g = c$ for any $f$ and curve you type, and shows why it works: at the max and min a level curve of $f$ just touches the constraint.',
      tool: 'lagrange',
      example: {
        values: { f: 'x y', g: 'x^2 + y^2', c: '1', X: ['-2', '2'], Y: ['-1.25', '1.25'] },
        steps: [
          { note: 'The four candidates from the board: $f = \\frac12$ at $\\pm\\big(\\frac1{\\sqrt2}, \\frac1{\\sqrt2}\\big)$, the max, and $f = -\\frac12$ at the other two, the min.' },
          { note: 'Slide the point along the circle: where $\\nabla f$ and $\\nabla g$ line up the point turns green, and that is exactly at the candidates.' },
        ],
      },
      task: {
        prompt: 'Find the maximum of $f = x + 2y$ on the circle $x^2 + y^2 = 5$, then slide the point to it and see the gradients line up.',
        start: { values: { X: ['-3.6', '3.6'], Y: ['-2.4', '2.4'] } },
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (!h.sameExpr(v.f, 'x + 2y', ['x', 'y'])) return 'Set $f = x + 2y$.';
          if (!h.sameExpr(`(${v.g}) / (${v.c})`, '(x^2 + y^2) / 5', ['x', 'y'])) return 'The constraint should be the circle $x^2 + y^2 = 5$: $g = x^2 + y^2$ and $c = 5$.';
          if (typeof r.max !== 'number') return 'No candidates in the window yet: make sure the whole circle fits.';
          if (!r.bounded) return 'Part of the circle is outside the window; widen it so the max is the absolute max.';
          return h.near(r.max, 5, 1e-4) ? true : `The largest value found is $${r.max.toFixed(3)}$; check $f$ and the window.`;
        },
        hint: '$\\nabla f = \\langle 1, 2\\rangle$ and $\\nabla g = \\langle 2x, 2y\\rangle$, so the candidates lie on the line $y = 2x$.',
        solution: { values: { f: 'x + 2y', g: 'x^2 + y^2', c: '5' }, note: '$1 = 2\\lambda x$, $2 = 2\\lambda y$ give $y = 2x$; on the circle $5x^2 = 5$, so $(1, 2)$ with $f = 5$ (the max) and $(-1, -2)$ with $f = -5$ (the min).' },
        success: '**The max is $5$, at $(1, 2)$.** There the line $x + 2y = 5$ just touches the circle, so $\\nabla f$ and $\\nabla g$ point the same way.',
      },
    },

    // 4
    {
      id: 'try-lagrange-setup',
      kind: 'try',
      title: 'Your turn',
      say: 'Which of these is the right system to solve?',
      prompt: `To optimize $f = ${ELL.tex}$ on the circle $x^2 + y^2 = ${C4}$, which is the Lagrange system?`,
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$4x = 2\\lambda x,\\ \\ 6y = 2\\lambda y,\\ \\ x^2 + y^2 = 4$', why: 'Right: $\\nabla f = \\langle 4x, 6y\\rangle$ and $\\nabla g = \\langle 2x, 2y\\rangle$, plus the constraint.' },
        { id: 'b', label: '$4x = 2\\lambda x,\\ \\ 6y = 2\\lambda y$', why: 'Without the constraint, two equations can\'t pin down three unknowns, and nothing says the point is on the circle.' },
        { id: 'c', label: '$4x = \\lambda,\\ \\ 6y = \\lambda,\\ \\ x^2 + y^2 = 4$', why: '$\\nabla g = \\langle 2x, 2y\\rangle$, not $\\langle 1, 1\\rangle$: that system is for the line $x + y = c$.' },
        { id: 'd', label: '$4x + 6y = 0,\\ \\ x^2 + y^2 = 4$', why: 'That sets $f_x + f_y = 0$; the condition compares $\\nabla f$ with $\\lambda\\nabla g$ component by component.' },
      ],
      hint: 'Write $\\nabla f = \\lambda\\nabla g$ one component at a time, and don\'t forget $g = c$.',
      solution: [
        '$\\nabla f = \\langle 4x, 6y\\rangle$ and $\\nabla g = \\langle 2x, 2y\\rangle$ for $g = x^2 + y^2$.',
        'Componentwise $\\nabla f = \\lambda\\nabla g$ reads $4x = 2\\lambda x$ and $6y = 2\\lambda y$; the third equation is the constraint $x^2 + y^2 = 4$.',
      ],
    },

    // 5
    {
      id: 'cases',
      title: 'Cases, not division',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const rows = [
          '4x = 2\\lambda x,\\ \\ 6y = 2\\lambda y',
          'x\\,(4 - 2\\lambda) = 0,\\ \\ y\\,(6 - 2\\lambda) = 0',
          '\\lambda = 2 \\text{ and } \\lambda = 3\\,?\\ \\text{no}',
          `\\col{teal}{x = 0}:\\ y = \\pm ${n(R4)},\\ \\ \\part{f12}{f = ${n(F_X0)}}`,
          `\\col{blue}{y = 0}:\\ x = \\pm ${n(R4)},\\ \\ \\part{f8}{f = ${n(F_Y0)}}`,
          `\\col{red}{\\text{min } ${n(F_Y0)}},\\ \\col{teal}{\\text{max } ${n(F_X0)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: 110 + 72 * i, size: 30, visible: false }));
        const q = casesPlane(s);
        return { rows, ...q };
      },
      steps: [
        {
          say: 'Now solve $4x = 2\\lambda x${four x equals two lambda x}, $6y = 2\\lambda y${six y equals two lambda y}. Don\'t divide by $x${x}: it might be zero. Move everything to one side and factor. Either $x${x} is zero, or $\\lambda${lambda} is two.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.circle.draw({ duration: 900 }));
            await o.rows[0].write();
            await o.rows[1].write();
          },
        },
        {
          say: 'Likewise $y${y} is zero or $\\lambda${lambda} is three. Lambda can\'t be two and three at once, so $x${x} or $y${y} is zero. And they can\'t both be zero, because of the circle.',
          do: async (s, o) => {
            await o.rows[2].write();
            await s.all(o.rows[3].write(), ...o.ptsX0.map((d) => d.draw()));
            await s.all(o.rows[4].write(), ...o.ptsY0.map((d) => d.draw()));
          },
        },
        {
          say: 'Evaluate: twelve on the y-axis, eight on the x-axis. So the min is eight and the max is twelve, exactly where the ellipses $2x^2 + 3y^2 = 8${two x squared plus three y squared equals eight} and $= 12${equals twelve} touch the circle.',
          do: async (s, o) => {
            await s.all(o.lo.fadeIn(), s.ring([o.rows[4], 'f8'], { color: 'red' }));
            await s.all(o.hi.fadeIn(), s.ring([o.rows[3], 'f12'], { color: 'teal' }));
            await o.rows[5].write();
          },
        },
      ],
    },

    // 6
    {
      id: 'ellipse-xy',
      title: 'xy on an ellipse',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const rows = [
          `g = ${ELLIPSE.tex} = 1`,
          'y = \\lambda\\dfrac{x}{4},\\ \\ x = \\lambda y',
          'y = \\dfrac{\\lambda^2}{4}\\,y,\\ \\ y \\ne 0 \\Rightarrow \\part{lam}{\\lambda = \\pm 2}',
          'y = \\pm\\dfrac{x}{2}:\\ \\ \\dfrac{x^2}{4} = 1',
          `\\col{green}{\\text{max } ${n(XYF(...E_MAX[0]))}}:\\ ${E_MAX.map(pt).join(',\\ ')}`,
          `\\col{red}{\\text{min } ${nb(XYF(...E_MIN[0]))}}:\\ ${E_MIN.map(pt).join(',\\ ')}`,
        ].map((t, i) => s.tex(t, { ...L, y: 95 + 84 * i, size: 32, visible: false }));
        const p = s.plane({ x: 725, y: 300, width: 360, height: 256, range: [-3.3, 3.3, -2.35, 2.35], labels: false, names: ['x', 'y'], visible: false });
        const Lg = p.lagrange(XYF, ELLIPSE, 1, { at: [EA * Math.cos(-0.6), EB * Math.sin(-0.6)], len: 0.8, color: C.red, fColor: C.purple, gColor: C.red, visible: false });
        const lv = [XYF(...E_MAX[0]), XYF(...E_MIN[0])].map((c) => p.levelCurve(XYF, c, { color: c > 0 ? C.green : C.orange, visible: false }));
        const dots = [...E_MAX.map((q) => [q, C.green]), ...E_MIN.map((q) => [q, C.red])].map(([q, c]) => p.point(q, { color: c, r: 8, visible: false }));
        return { rows, p, Lg, lv, dots };
      },
      steps: [
        {
          say: 'Same $f = xy${f equals x y}, now on the ellipse $\\frac{x^2}{8} + \\frac{y^2}{2} = 1${x squared over eight plus y squared over two equals one}. The system: $y = \\lambda\\frac x4${y equals lambda x over four} and $x = \\lambda y${x equals lambda y}. Substitute the second into the first.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.rows[0].write());
            await o.Lg.draw();
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'If $y${y} were zero, $x${x} would be too, and that\'s not on the ellipse. So $\\lambda^2 = 4${lambda squared equals four}: lambda is plus or minus two, and $y = \\pm\\frac x2${y equals plus or minus x over two}. Into the constraint: $x = \\pm 2${x equals plus or minus two}.',
          do: async (s, o) => {
            await s.ring([o.rows[2], 'lam'], { color: 'yellow' });
            await o.rows[3].write();
            await o.Lg.slide(E_MIN[0], { duration: 2000 });
          },
        },
        {
          say: 'The max, two, is at $(2, 1)${two, one} and $(-2, -1)${minus two, minus one}, where the hyperbola $xy = 2${x y equals two} touches the ellipse. The min, minus two, is at the other two points.',
          do: async (s, o) => {
            await s.all(o.lv[0].fadeIn(), o.rows[4].write());
            await s.all(o.lv[1].fadeIn(), o.rows[5].write());
            await s.stagger(o.dots.map((d) => () => d.draw()), 200);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-lagrange',
      kind: 'blanks',
      title: 'Your turn',
      say: 'Solve this one by cases, then fill in the max and the min.',
      prompt: `Use Lagrange multipliers to find the max and min of $f(x, y) = ${FL_F.tex}$ on the ellipse $${FL_G.tex} = ${FL_C}$.`,
      lines: [
        [
          {
            tex: '\\text{max } f = \\blank{mx} \\text{ at } (\\pm 2,\\ \\blank{y})',
            blanks: {
              mx: { answer: { type: 'number', value: n(FL_EXT.hi) }, hint: 'First case: $x = 0$. Otherwise you may cancel $x$.' },
              y: { answer: { type: 'number', value: n(FL_MAX[1]) }, hint: 'With $x \\ne 0$: $y = \\lambda$ and $x^2 = 4\\lambda y = 4y^2$.' },
            },
          },
        ],
        [
          {
            tex: '\\text{min } f = \\blank{mn}',
            blanks: {
              mn: { answer: { type: 'number', value: n(FL_EXT.lo) }, hint: 'The other sign of $y$.' },
            },
          },
        ],
      ],
      solution: [
        `$\\nabla f = \\langle 2xy, x^2 \\rangle$, $\\nabla g = \\langle 2x, 4y\\rangle$: so $2xy = 2\\lambda x$, $x^2 = 4\\lambda y$, $${FL_G.tex} = ${FL_C}$.`,
        `**Case $x = 0$:** then $y = \\pm\\sqrt{3}$ and $f = 0$.`,
        `**Case $x \\ne 0$:** cancel $x$ in the first equation: $y = \\lambda$. Then $x^2 = 4y^2$, and the constraint gives $6y^2 = 6$, so $y = \\pm 1$, $x = \\pm 2$; $f = x^2y = 4y = \\pm 4$.`,
        `Compare $0$, $${n(FL_EXT.hi)}$ and $${n(FL_EXT.lo)}$: the max is $${n(FL_EXT.hi)}$ at $(\\pm 2, ${n(FL_MAX[1])})$, the min is $${n(FL_EXT.lo)}$ at $(\\pm 2, ${n(FL_MIN[1])})$. (The ellipse is closed and bounded, so both exist.)`,
      ],
    },

    // 8
    {
      id: 'three-vars',
      title: 'Three variables',
      scene(s) {
        const L = { x: 45, anchor: [0, 0.5] };
        const rows = [
          `f = ${SPH_F.tex}`,
          `x^2 + y^2 + z^2 = ${SPH_R * SPH_R}`,
          '\\col{purple}{\\langle 2, -1, 2\\rangle} = \\lambda\\,\\col{red}{\\langle 2x, 2y, 2z\\rangle}',
          '(x, y, z) = \\dfrac{1}{2\\lambda}\\langle 2, -1, 2\\rangle',
          `\\col{green}{${pt(SPH_TOP)}:\\ f = ${n(SPH_C)}}`,
          `\\col{red}{${pt(SPH_TOP.map((v) => -v))}:\\ f = ${nb(-SPH_C)}}`,
        ].map((t, i) => s.tex(t, { ...L, y: 90 + 72 * i, size: 32, visible: false }));
        const sp = s.space3d({ x: 700, y: 300, size: 400, range: 7.5, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = sp.parametric(P.sphere({ r: SPH_R }), { color: C.blue, opacity: 0.35, mesh: [12, 6], res: [32, 18], visible: false });
        const pl = sp.quad(planeCorners(SPH_A, 0, 5), { color: C.purple, opacity: 0.3, visible: false });
        const top = sp.point(SPH_TOP, { color: C.green, r: 9, visible: false });
        const bot = sp.point(SPH_TOP.map((v) => -v), { color: C.red, r: 9, visible: false });
        const gf = sp.vector(scale(1.5, SPH_A), { tail: SPH_TOP, color: C.purple, label: '\\nabla f', visible: false });
        const gg = sp.vector(scale(0.2, gradient(SPH, SPH_TOP)), { tail: SPH_TOP, color: C.red, visible: false });
        const cTag = s.tex('2x - y + 2z = c', { x: 700, y: 545, size: 30, color: C.purple, visible: false });
        return { rows, sp, ball, pl, top, bot, gf, gg, cTag };
      },
      steps: [
        {
          say: 'Three variables work the same way. Maximize $f = 2x - y + 2z${f equals two x minus y plus two z} on the sphere of radius six. The level sets of $f${f} are parallel planes; slide one outward until it just touches the sphere.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 400 }));
            await o.ball.grow({ along: 'v', duration: 1200 });
            await s.all(o.pl.fadeIn(), o.cTag.fadeIn());
            await o.pl.morphTo(planeCorners(SPH_A, SPH_C, 5), { duration: 2400 });
          },
        },
        {
          say: 'At the touching point, the gradient of $f${f}, $\\langle 2, -1, 2\\rangle${the vector two, minus one, two}, is parallel to the gradient of the sphere, $\\langle 2x, 2y, 2z\\rangle${the vector two x, two y, two z}. So the point is a multiple of $\\langle 2, -1, 2\\rangle${the vector two, minus one, two} with length six: $(4, -2, 4)${the point four, minus two, four}.',
          do: async (s, o) => {
            await o.rows[2].write();
            await s.all(o.top.draw(), o.gf.grow(), o.gg.grow({ delay: 300 }));
            await o.rows[3].write();
            await o.rows[4].write();
          },
        },
        {
          say: 'There, $f${f} is eighteen: the max. The plane on the far side touches at the opposite point, where $f${f} is minus eighteen: the min.',
          do: async (s, o) => {
            await o.pl.morphTo(planeCorners(SPH_A, -SPH_C, 5), { duration: 2400 });
            await s.all(o.bot.draw(), o.rows[5].write());
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 9
    {
      id: 'two-constraints',
      title: 'Two constraints',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 470, h: 520, title: '$f = xy + xz + yz$', visible: false });
        const sp = s.space3d({ x: 720, y: 300, size: 300, range: 1.75, ticks: 0, yaw: CAM[0], pitch: 30, visible: false });
        const ball = sp.parametric(P.sphere({ r: Math.SQRT2 }), { color: C.blue, opacity: 0.3, mesh: [12, 6], res: [32, 18], visible: false });
        // The plane z = 1 only as wide as it needs to be: across the whole box its corners swing past the stage edge.
        const cut = sp.slicePlane({ axis: 'z', value: 1, extent: [[-1.3, 1.3], [-1.3, 1.3]], color: C.red, opacity: 0.15, visible: false });
        const ring = sp.curve(TWO_R, { t: [0, TAU], color: C.green, width: 5, visible: false });
        const dots = TWO_PTS.map(({ p, kind }) => sp.point(p, { color: kind === 'max' ? C.green : kind === 'min' ? C.red : C.muted, r: 8, visible: false }));
        // Each tag on the side away from the other points (yaw −35° → −10°, pitch 30°): the max is in front, (−1, 0, 1)
        // at the back right, (0, −1, 1) at the back left.
        const tags = [
          sp.label3d(TWO_PTS[0].p, '\\dfrac12 + \\sqrt2', { size: 30, color: C.green, anchor: 'above right', backing: true, visible: false }),
          sp.label3d(TWO_PTS[2].p, '-1', { size: 30, color: C.red, anchor: 'above right', backing: true, visible: false }),
          sp.label3d(TWO_PTS[3].p, '-1', { size: 30, color: C.red, anchor: 'left', backing: true, visible: false }),
        ];
        return { pad, sp, ball, cut, ring, dots, tags };
      },
      steps: [
        {
          say: 'Now two constraints: the sphere $x^2 + y^2 + z^2 = 2${x squared plus y squared plus z squared equals two} and the plane $z = 1${z equals one}. Together they cut out a circle. With two constraints, $\\nabla f${grad f} must be a combination of both constraint gradients: $\\nabla f = \\lambda\\nabla g + \\mu\\nabla h${grad f equals lambda grad g plus mu grad h}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pad.reveal());
            await s.all(o.ball.grow({ along: 'v', duration: 1100 }), o.cut.fadeIn({ shift: [0, 0], delay: 500 }));
            await o.ring.draw({ duration: 1200 });
            await o.pad.add('\\nabla f = \\lambda\\nabla g + \\mu\\nabla h', { tex: true, color: 'blue' });
          },
        },
        {
          say: 'That\'s five equations in five unknowns, but $z = 1${z equals one} simplifies them. The first two become $y + 1 = 2\\lambda x${y plus one equals two lambda x} and $x + 1 = 2\\lambda y${x plus one equals two lambda y}. Subtract and factor: either $x = y${x equals y}, or $\\lambda = -\\frac12${lambda equals minus one half}.',
          do: async (s, o) => {
            await o.pad.add('y + 1 = 2\\lambda x,\\ \\ x + 1 = 2\\lambda y', { tex: true });
            await o.pad.add('(x - y)(1 + 2\\lambda) = 0', { tex: true, color: 'yellow' });
            await o.pad.add('x = y:\\ \\ f = \\dfrac12 \\pm \\sqrt2', { tex: true });
            await o.pad.add('\\lambda = -\\dfrac12:\\ \\ f = -1', { tex: true });
          },
        },
        {
          say: 'Compare. The max is one half plus root two, where $x = y = \\frac{\\sqrt2}{2}${x equals y equals root two over two}. The min, minus one, happens twice, at $(-1, 0, 1)${the point minus one, zero, one} and $(0, -1, 1)${the point zero, minus one, one}. The grey point is the other $x = y${x equals y} solution: there $f${f} is one half minus root two, about minus 0.91, neither.',
          do: async (s, o) => {
            await s.stagger(o.dots.map((d) => () => d.draw()), 250);
            await s.all(...o.tags.map((t) => t.fadeIn()), o.pad.add('\\text{max } \\dfrac12 + \\sqrt2,\\ \\ \\text{min } {-1}', { tex: true, color: 'green' }));
            await o.sp.orbit(25, 4000);
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-which',
      title: 'The trap: thinking Lagrange labels them',
      scene(s) {
        const q = casesPlane(s, { shown: true });
        const L = { x: 45, anchor: [0, 0.5] };
        const lam = [
          s.tex(`\\col{blue}{(\\pm 2, 0)}:\\ \\lambda = ${n(LAM_Y0)}`, { ...L, y: 120, size: 34, visible: false }),
          s.tex(`\\col{teal}{(0, \\pm 2)}:\\ \\lambda = ${n(LAM_X0)}`, { ...L, y: 185, size: 34, visible: false }),
        ];
        const claim = s.tex('\\lambda > 0 \\Rightarrow \\text{max}\\,?', { ...L, y: 270, size: 36, color: C.yellow, visible: false });
        const vals = [
          s.tex(`f(\\pm 2, 0) = ${n(F_Y0)}:\\ \\col{red}{\\text{min}}`, { ...L, y: 380, size: 34, visible: false }),
          s.tex(`f(0, \\pm 2) = ${n(F_X0)}:\\ \\col{green}{\\text{max}}`, { ...L, y: 445, size: 34, visible: false }),
        ];
        const rule = s.text('Evaluate f at every candidate and compare.', { ...L, y: 525, size: 30, color: C.green, visible: false });
        return { ...q, lam, claim, vals, rule };
      },
      steps: [
        {
          say: 'Here\'s the trap: thinking the multiplier tells you which candidate is the max. Back to $2x^2 + 3y^2${two x squared plus three y squared} on the circle. Both multipliers, two and three, are positive. Yet one of these points is the min and the other is the max.',
          do: async (s, o) => {
            await s.stagger(o.lam.map((m) => () => m.write()), 600);
            await o.claim.write();
            await s.strike(o.claim, { color: 'red' });
          },
        },
        {
          say: 'Lagrange only hands you candidates. To label them, evaluate $f${f} at every one and compare: eight is the min, twelve is the max.',
          do: async (s, o) => {
            await s.all(o.vals[0].write(), o.lo.indicate());
            await s.all(o.vals[1].write(), o.hi.indicate());
            await o.rule.fadeIn();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-lagrange',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full problem in three variables. Set up the system, find the points, then compare.',
      ...WO_LAG,
      generate(rand) {
        const a = rand.shuffle(rand.pick(NICE).slice()).map((v) => v * rand.pick([1, -1]));
        return linearItem({ a, R: rand.pick([1, 2, 3, 4, 5, 6]) });
      },
    },

    // 12
    {
      id: 'cp-lagrange',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why are the two gradients parallel at a constrained maximum?',
      prompt: 'Why is $\\nabla f$ parallel to $\\nabla g$ at a maximum of $f$ on the curve $g(x, y) = c$?',
      points: [
        'Moving along the constraint curve, the rate of change of $f$ is zero at the max, so $\\nabla f$ is perpendicular to the curve\'s tangent there.',
        '$\\nabla g$ is perpendicular to its own level curve $g = c$, which is the constraint curve.',
        'In the plane, two vectors perpendicular to the same tangent line are parallel: $\\nabla f = \\lambda\\nabla g$ (when $\\nabla g \\ne \\vec 0$).',
        'Geometrically: the level curve of $f$ through the point is tangent to the constraint; if it crossed, $f$ could still increase along the constraint.',
      ],
    },

    // 13
    {
      id: 'summary-lagrange',
      title: 'What you have now',
      scene(s) {
        const p = s.plane({ x: 250, y: 255, width: 380, height: 270, range: [-3.3, 3.3, -2.35, 2.35], labels: false, visible: false });
        const Lg = p.lagrange(XYF, ELLIPSE, 1, { at: E_MIN[0], len: 0.8, color: C.red, fColor: C.purple, gColor: C.red, visible: false });
        const lv = p.levelCurve(XYF, XYF(...E_MIN[0]), { color: C.orange, visible: false });
        const sp = s.space3d({ x: 715, y: 255, size: 300, range: 1.75, ticks: 0, yaw: CAM[0], pitch: 30, visible: false });
        const ball = sp.parametric(P.sphere({ r: Math.SQRT2 }), { color: C.blue, opacity: 0.3, mesh: [12, 6], res: [32, 18], visible: false });
        const cut = sp.slicePlane({ axis: 'z', value: 1, extent: [[-1.5, 1.5], [-1.5, 1.5]], color: C.red, opacity: 0.15, visible: false });
        const ring = sp.curve(TWO_R, { t: [0, TAU], color: C.green, width: 5, visible: false });
        const top = sp.point(TWO_PTS[0].p, { color: C.green, r: 8, visible: false });
        const caps = [
          ['\\nabla f = \\lambda\\nabla g,\\ \\ g = c', 250],
          ['\\nabla f = \\lambda\\nabla g + \\mu\\nabla h', 715],
        ].map(([t, x]) => s.tex(t, { x, y: 430, size: 32, visible: false }));
        const mid = s.text('cases, then compare values', { x: 480, y: 488, size: 30, color: C.orange, visible: false });
        const next = s.text('Chapter 3 done. Next: integrals', { x: 480, y: 540, size: 30, color: C.muted, visible: false });
        return { p, Lg, lv, sp, ball, cut, ring, top, caps, mid, next };
      },
      steps: [
        {
          say: 'At a constrained max or min, the gradient of $f${f} is a multiple of the gradient of the constraint. Solve that together with the constraint itself.',
          do: async (s, o) => {
            await o.p.draw({ duration: 600 });
            await s.all(o.Lg.draw(), o.lv.fadeIn({ delay: 400 }), o.caps[0].write());
          },
        },
        {
          say: 'Solve by cases, never dividing by something that might be zero. Then evaluate $f${f} at every candidate and compare.',
          do: async (s, o) => {
            await o.mid.fadeIn();
          },
        },
        {
          say: 'With two constraints you get two multipliers: on the circle where the sphere meets the plane, $\\nabla f = \\lambda\\nabla g + \\mu\\nabla h${grad f equals lambda grad g plus mu grad h}. That completes differential calculus; next, we start integrating.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.ball.grow({ along: 'v', duration: 1000 }), o.cut.fadeIn({ shift: [0, 0], delay: 400 }), o.caps[1].write());
            await s.all(o.ring.draw({ duration: 900 }), o.top.draw({ delay: 600 }));
            await s.all(o.next.fadeIn(), o.sp.orbit(45, 4000));
          },
        },
      ],
    },
  ],
};
