/**
 * Lecture 10 · Velocity, arc length, and line integrals of functions (Workbook 2.2). Design: calc3/PLAN.md § 10.
 * Curves are typed once as text per component and read with core/expr.js; derivatives typed in the narration are
 * checked against calc.js's numeric derivative, arc lengths and ∫_C f ds against calc.arcLength /
 * calc.scalarLineIntegral, and every exact answer key is compiled and compared with the computed value at load.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { add, arcLength, diff, integrate, linspace, norm, scale, scalarLineIntegral, sub, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`curve-calculus.js: ${what}`);
}
const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const sameVec = (a, b, tol) => a.every((x, i) => close(x, b[i], tol));
const T = ['t'];
const TAU = 2 * Math.PI;
const TS = [0.3, 0.7, 1.1, 1.6, 2.2];

/** A curve from one typed string per component: r(t) → [..], `.texts`, `.parts` (TeX), `.tex` (⟨…⟩). */
function curve(texts) {
  const fs = texts.map((c) => compile(c, T));
  const r = (t) => fs.map((f) => f(t));
  r.texts = texts;
  r.parts = texts.map((c) => toTex(parse(c, { vars: T })).replace(/\\left\(/g, '(').replace(/\\right\)/g, ')'));
  r.tex = `\\langle ${r.parts.join(',\\ ')} \\rangle`;
  return r;
}
/** Numeric r′(t), component by component. */
const vel = (r) => (t) => r(t).map((_, i) => diff((s) => r(s)[i], t));
/** Throws unless `d` (typed) is the derivative of `r` at the sample times. */
function isDerivative(d, r, ts, what) {
  for (const t of ts) assert(sameVec(d(t), vel(r)(t), 1e-6), `${what} at t = ${t}`);
}
/** An exact answer string, checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value, 1e-7), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const tex = (text, vars = []) => toTex(parse(text, { vars }));
const ptTex = (p) => `(${p.map((v) => texNum(Math.abs(v) < 1e-12 ? 0 : v)).join(', ')})`;
const vTex = (v) => `\\langle ${v.map((x) => texNum(Math.abs(x) < 1e-12 ? 0 : x)).join(', ')} \\rangle`;

const CAM = [-35, 20];
const L = { x: 46, anchor: [0, 0.5] };
const RAMP = [C.blue, C.teal, C.green, C.yellow, C.orange];

// ---------------------------------------------------------------- data

/** Beats 1, 2: r(t) = ⟨t³, t², 2t⟩ at t = 1. */
const R1 = curve(['t^3', 't^2', '2t']);
const D1 = curve(['3t^2', '2t', '2']);
isDerivative(D1, R1, TS, 'r′ of ⟨t³, t², 2t⟩');
const P1 = R1(1);
const V1 = D1(1);
assert(sameVec(P1, [1, 1, 2]) && sameVec(V1, [3, 2, 2]), 'r(1) = (1,1,2), r′(1) = ⟨3,2,2⟩');
const S1 = norm(V1); // √17
const H0 = 0.45;
const secant = (h) => scale(1 / h, sub(R1(1 + h), P1));

/** Beat 3 (try): r = ⟨t², 2/t, √(t + 8)⟩, tangent line at t = 1, where z = 4. */
const R3 = curve(['t^2', '2/t', 'sqrt(t + 8)']);
const P3 = R3(1);
const V3 = vel(R3)(1);
assert(sameVec(P3, [1, 2, 3]) && sameVec(V3, [2, -2, 1 / 6], 1e-7), 'try-tangent-hit r(1), r′(1)');
const S3 = (4 - P3[2]) / V3[2]; // 6
const HIT3 = add(P3, scale(S3, V3)).map((x) => Math.round(x * 1e9) / 1e9);
assert(sameVec(HIT3, [13, -10, 4]), 'tangent line meets z = 4 at (13, −10, 4)');

/** Beat 4: leaving ⟨2t, t², ln t⟩ at t = 1. */
const R4 = curve(['2t', 't^2', 'ln(t)']);
const P4 = R4(1);
const V4 = vel(R4)(1);
assert(sameVec(P4, [2, 1, 0]) && sameVec(V4, [2, 2, 1], 1e-7), 'leave-curve r(1), r′(1)');
const T4 = 3;
const X4 = add(P4, scale(T4 - 1, V4)).map((x) => Math.round(x * 1e9) / 1e9); // (6, 5, 2)
const X4_WRONG = add(P4, scale(T4, V4)).map((x) => Math.round(x * 1e9) / 1e9); // (8, 7, 3)
assert(sameVec(X4, [6, 5, 2]) && sameVec(X4_WRONG, [8, 7, 3]), 'leave-curve positions');

/** Beat 5: when is ⟨t³ − 3t, t² − 2t, (t − 1)²⟩ at rest? */
const R5 = curve(['t^3 - 3t', 't^2 - 2t', '(t - 1)^2']);
const D5 = curve(['3t^2 - 3', '2t - 2', '2t - 2']);
isDerivative(D5, R5, TS, 'r′ of the at-rest curve');
const Z5 = D5.texts.map((_, i) => linspace(-2, 2, 41).filter((t) => Math.abs(D5(t)[i]) < 1e-9)); // [±1], [1], [1]
assert(Z5[0].length === 2 && Z5[1].length === 1 && Z5[2].length === 1 && close(Z5[1][0], 1) && close(Z5[2][0], 1), 'zero sets');
const REST = Z5[0].filter((t) => Z5[1].includes(t) && Z5[2].includes(t)); // [1]
assert(REST.length === 1 && close(REST[0], 1), 'at rest only at t = 1');
const T5 = [-1.3, 1.9];

/** Beat 6: from a(t) = ⟨12t, 2⟩, v(0) = ⟨0, 1⟩, r(0) = ⟨1, 0⟩. */
const A6 = curve(['12t', '2']);
const V6 = curve(['6t^2', '2t + 1']);
const R6 = curve(['2t^3 + 1', 't^2 + t']);
isDerivative(A6, V6, TS, 'v′ = a');
isDerivative(V6, R6, TS, 'r′ = v');
assert(sameVec(V6(0), [0, 1]) && sameVec(R6(0), [1, 0]) && sameVec(R6(1), [3, 2]), 'from-acceleration initial values and r(1)');

/** Beat 7 (blanks): a = ⟨6t, 2, 0⟩, v(0) = ⟨1, −1, 2⟩, r(0) = ⟨0, 3, −1⟩. */
const A7 = curve(['6t', '2', '0']);
const V7 = curve(['3t^2 + 1', '2t - 1', '2']);
const R7 = curve(['t^3 + t', 't^2 - t + 3', '2t - 1']);
isDerivative(A7, V7, TS, 'fill-accel v′ = a');
isDerivative(V7, R7, TS, 'fill-accel r′ = v');
assert(sameVec(V7(0), [1, -1, 2]) && sameVec(R7(0), [0, 3, -1]), 'fill-accel initial values');
const R7_2 = R7(2);
assert(sameVec(R7_2, [10, 5, 3]), 'r(2) = (10, 5, 3)');

/** Beat 8: one turn of ⟨cos t, sin t, 2t⟩. */
const HX = curve(['cos(t)', 'sin(t)', '2t']);
const HX_L = arcLength(HX, 0, TAU);
const HX_KEY = keyed('2pi sqrt(5)', HX_L, 'helix length');
assert(TS.every((t) => close(norm(vel(HX)(t)), Math.sqrt(5))), 'helix speed √5');
const chords = (r, a, b, n) => {
  const ts = linspace(a, b, n + 1);
  return { pts: ts.map(r), sum: ts.slice(1).reduce((s, t, i) => s + norm(sub(r(t), r(ts[i]))), 0) };
};
const HX_N = [4, 8, 16];
const HX_CH = HX_N.map((n) => chords(HX, 0, TAU, n));
assert(HX_CH.every((c, i) => c.sum < HX_L && (i === 0 || c.sum > HX_CH[i - 1].sum)), 'chord sums increase toward the length');

/** Beat 9: ⟨t², 2t, ln t⟩ on [1, e]. */
const R9 = curve(['t^2', '2t', 'ln(t)']);
const SP9 = compile('2t + 1/t', T);
assert(TS.filter((t) => t > 0.2).every((t) => close(norm(vel(R9)(t)), SP9(t), 1e-6)), 'speed is 2t + 1/t');
const L9 = arcLength(R9, 1, Math.E);
const L9_KEY = keyed('e^2', L9, 'arc-length-2');

/** Beat 10 (try): the speed of ⟨3cos t, 3sin t, 4t⟩. */
const R10 = curve(['3cos(t)', '3sin(t)', '4t']);
const SP10 = norm(vel(R10)(0.7));
assert(TS.every((t) => close(norm(vel(R10)(t)), SP10)) && close(SP10, 5), 'speed 5');

/** Beat 11: f = x over the quarter circle of radius 2. */
const QC = curve(['2cos(t)', '2sin(t)', '0']);
const F11 = (x) => x;
const I11 = scalarLineIntegral((x, y, z) => F11(x), QC, 0, Math.PI / 2);
const I11_NOSPEED = integrate((t) => F11(...QC(t)), 0, Math.PI / 2);
const QC_SPEED = norm(vel(QC)(0.4));
assert(close(I11, 4) && close(I11_NOSPEED, 2) && close(QC_SPEED, 2), 'quarter circle: 4, and 2 without the speed');
const QC_BACK = curve(['2sin(t)', '2cos(t)', '0']); // the same arc, from (0, 2) to (2, 0)
const I11_BACK = scalarLineIntegral((x) => F11(x), QC_BACK, 0, Math.PI / 2);
assert(close(I11_BACK, I11), 'the reversed arc gives the same 4');

/** Beat 12: density z on the helix ⟨cos t, sin t, t⟩. */
const H12 = curve(['cos(t)', 'sin(t)', 't']);
const I12 = scalarLineIntegral((x, y, z) => z, H12, 0, TAU);
const I12_KEY = keyed('2sqrt(2)pi^2', I12, 'helix mass');

// ---------------------------------------------------------------- workout: ∫_C f ds on a circle

/** f = a·(odd monomial) + b on the circle of radius R: the odd part integrates to 0, leaving 2πRb. */
const MONO = [
  { text: 'x y^2', f: (x, y) => x * y * y, sub: 'u = \\sin t', trig: '\\cos t\\sin^2 t' },
  { text: 'x^2 y', f: (x, y) => x * x * y, sub: 'u = \\cos t', trig: '\\cos^2 t\\sin t' },
];
/** k·trig as TeX, the coefficient dropped when it is 1. */
const coefTex = (k, body) => `${k === 1 ? '' : k}${body}`;
function dsItem({ m, a, b, R }) {
  const M = MONO[m];
  const fText = `${a === 1 ? '' : a}${M.text} + ${b}`;
  const fTex = tex(fText, ['x', 'y']);
  const circ = (t) => [R * Math.cos(t), R * Math.sin(t)];
  const value = scalarLineIntegral((x, y) => a * M.f(x, y) + b, circ, 0, TAU);
  const key = keyed(`${2 * R * b}pi`, value, `wo-ds ${m} ${a} ${b} ${R}`);
  const circle = R === 1 ? 'the unit circle $x^2 + y^2 = 1$' : `the circle $x^2 + y^2 = ${R * R}$`;
  const r1 = R === 1 ? '' : R;
  const rT = `\\langle ${r1}\\cos t,\\ ${r1}\\sin t\\rangle`;
  const oddOnCurve = coefTex(a * R ** 3, M.trig); // a·(monomial) on the circle
  return {
    prompt: `Evaluate $\\displaystyle\\int_C (${fTex})\\,ds$, where $C$ is ${circle}. Give the exact value.`,
    answer: { type: 'number', value: key },
    hints: [
      `Parametrize $\\vec r(t) = ${rT}$, $0 \\le t \\le 2\\pi$. Then $|\\vec r\\,'(t)| = ${R}$, so $ds = ${r1}\\,dt$.`,
      `On the circle the first term becomes $${oddOnCurve}$, which integrates to $0$ over a full turn: substitute $${M.sub}$ (both limits give the same $u$).`,
    ],
    solution: [
      `With $\\vec r(t) = ${rT}$: $\\vec r\\,'(t) = \\langle -${r1}\\sin t,\\ ${r1}\\cos t\\rangle$ and $|\\vec r\\,'(t)| = ${R}$.`,
      `On the circle $${tex(`${a === 1 ? '' : a}${M.text}`, ['x', 'y'])} = ${oddOnCurve}$, so $$\\int_C (${fTex})\\,ds = \\int_0^{2\\pi} \\big(${oddOnCurve} + ${b}\\big)\\cdot ${R}\\,dt.$$`,
      `The first part: $${M.sub}$ turns it into an integral from $u(0)$ to $u(2\\pi)$, which are equal, so it is $0$. The second: $\\int_0^{2\\pi} ${b}\\cdot ${R}\\,dt = ${texNum(value)}$.`,
      `Check: numerically the integral is $\\approx ${value.toPrecision(6)}$, the same as $${texNum(value)}$.`,
    ],
  };
}
const WO = dsItem({ m: 0, a: 1, b: 3, R: 1 });
assert(WO.answer.value === '6pi', `workout key is PLAN's 6π (got ${WO.answer.value})`);

// ---------------------------------------------------------------- scene helpers

const space = (s, range, o = {}) => s.space3d({ x: 700, y: 295, size: 360, range, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false, ...o });
/** The quarter-circle curtain of height f = x (beats 11, 13, 16). */
const curtain = (sp, o = {}) => sp.mesh((u, v) => { const [x, y] = QC(u); return [x, y, v * F11(x)]; }, { u: [0, Math.PI / 2], v: [0, 1], res: [24, 4], color: C.blue, opacity: 0.55, mesh: [8, 0], along: 'u', ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'curve-calculus',
  title: 'Velocity, arc length, and line integrals of functions',
  goals: [
    "Differentiate $\\vec r(t)$ component by component: velocity $\\vec r\\,'(t)$, speed $|\\vec r\\,'(t)|$, acceleration; tangent lines; when a particle is at rest",
    'Recover $\\vec v(t)$ and $\\vec r(t)$ from $\\vec a(t)$ and the initial conditions',
    "Arc length $L = \\int_a^b |\\vec r\\,'(t)|\\,dt$ and $\\int_C f\\,ds = \\int_a^b f(\\vec r(t))\\,|\\vec r\\,'(t)|\\,dt$, which ignores direction and parametrization",
  ],
  beats: [
    // 1
    {
      id: 'velocity',
      title: 'Velocity is the derivative',
      scene(s) {
        const sp = space(s, [[-0.5, 5.5], [-0.5, 3.5], [0, 4.5]], { size: 315, x: 680, yaw: 15 });
        const cv = sp.curve(R1, { t: [0, 1.45], color: C.blue, width: 5, visible: false });
        const mk = cv.marker(0, { velocity: { scale: 0.35, label: '' }, visible: false });
        const p = sp.point(P1, { color: C.ink, r: 8, visible: false });
        const q = sp.point(R1(1 + H0), { color: C.muted, r: 7, visible: false });
        const chord = sp.segment(P1, R1(1 + H0), { color: C.muted, width: 3, dash: true, visible: false });
        const sec = sp.vector(secant(H0), { tail: P1, color: C.yellow, width: 4, visible: false });
        const v = sp.vector(V1, { tail: P1, color: C.red, label: "\\vec r\\,'(1)", visible: false });
        const rows = [
          [`\\vec r(t) = ${R1.tex}`, 34],
          [`\\vec r\\,'(t) = \\col{red}{${D1.tex}}`, 34],
          ["\\col{yellow}{\\dfrac{\\vec r(1 + h) - \\vec r(1)}{h}} \\to \\col{red}{\\vec r\\,'(1)}", 32],
          [`\\vec r\\,'(1) = \\col{red}{${vTex(V1)}}`, 32],
          [`|\\vec r\\,'(1)| = \\sqrt{${V1.map((x) => x * x).join(' + ')}} = \\sqrt{${Math.round(S1 * S1)}}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [80, 150, 250, 380, 445][i], size, visible: false }));
        const hTag = s.tex(`h = ${H0}`, { ...L, y: 322, size: 30, color: C.muted, visible: false });
        return { sp, cv, mk, p, q, chord, sec, v, rows, hTag };
      },
      steps: [
        {
          say: "Here's a curve in space. Its velocity comes from differentiating each component: $\\vec r\\,'(t) = \\langle 3t^2, 2t, 2\\rangle${r prime of t equals three t squared, two t, two}.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.cv.draw({ duration: 1200 });
            await s.all(o.rows[1].write(), o.mk.draw());
            await o.mk.moveT(1.4, { duration: 2400 });
            await o.mk.fadeOut();
          },
        },
        {
          say: 'Why that is the velocity: take the arrow from $\\vec r(1)${r of one} to a nearby point, divided by the time h it took. As h shrinks, the secant arrows turn into the tangent arrow, three, two, two.',
          do: async (s, o) => {
            await s.all(o.p.draw(), o.q.draw(), o.chord.draw(), o.sec.grow(), o.rows[2].write(), o.hTag.fadeIn());
            await s.clock.tween({
              duration: 3200,
              update: (k) => {
                const h = H0 * (1 - k) + 1e-3 * k;
                o.q.coords = R1(1 + h);
                o.q.redraw();
                o.chord.setEnds(P1, R1(1 + h));
                o.sec.setCoords(secant(h));
              },
            });
            await s.all(o.hTag.swap('h \\to 0'), o.v.grow(), o.q.fadeOut(), o.chord.fadeOut(), o.sec.fadeOut());
            await o.rows[3].write();
          },
        },
        {
          say: 'It points along the curve, in the direction of motion. Its length is the speed: the square root of seventeen.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 2
    {
      id: 'tangent-line',
      title: 'Tangent lines',
      scene(s) {
        const sp = space(s, [[-0.5, 5.5], [-0.5, 3.5], [0, 4.5]], { size: 315, x: 680, yaw: 15 });
        const cv = sp.curve(R1, { t: [0, 1.45], color: C.blue, width: 5 });
        const p = sp.point(P1, { color: C.ink, r: 8 });
        const v = sp.vector(V1, { tail: P1, color: C.red, label: "\\vec r\\,'(1)" });
        const ln = sp.segment(add(P1, scale(-0.35, V1)), add(P1, scale(0.85, V1)), { color: C.green, width: 4, visible: false });
        const rows = [
          [`\\text{point: } \\vec r(1) = ${ptTex(P1)}`, 32],
          [`\\text{direction: } \\vec r\\,'(1) = ${vTex(V1)}`, 32],
          [`\\col{green}{L(s) = ${ptTex(P1)} + s${vTex(V1)}}`, 32],
        ].map(([t, size], i) => s.tex(t, { ...L, y: 110 + 80 * i, size, visible: false }));
        return { sp, cv, p, v, ln, rows };
      },
      steps: [
        {
          say: 'A tangent line needs a point and a direction. The point is where the particle is: $\\vec r(1) = (1,1,2)${r of one is the point one, one, two}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.p.indicate();
          },
        },
        {
          say: 'The direction is the velocity there: three, two, two.',
          do: async (s, o) => {
            await o.rows[1].write();
          },
        },
        {
          say: 'The tangent line is point plus s times direction. I use a new letter, s, so it does not get confused with the curve\'s t.',
          do: async (s, o) => {
            await s.all(o.rows[2].write(), o.ln.draw({ duration: 1400 }));
            await o.sp.orbit(30, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-tangent-hit',
      kind: 'try',
      title: 'Your turn',
      say: 'An exam-style tangent line. Find it, then follow it to the plane.',
      prompt: `Let $\\vec r(t) = ${R3.tex}$ and let $L$ be its tangent line at $t = 1$. Where does $L$ meet the plane $z = 4$? Enter the point as \`(x, y, z)\`.`,
      answer: { type: 'point', value: HIT3.map(String) },
      hint: `$\\vec r(1) = ${ptTex(P3)}$ and $\\vec r\\,'(1) = ${vTex(V3)}$.`,
      solution: [
        `$\\vec r\\,'(t) = \\big\\langle 2t,\\ -\\frac{2}{t^2},\\ \\frac{1}{2\\sqrt{t + 8}}\\big\\rangle$, so at $t = 1$ the point is $${ptTex(P3)}$ and the direction is $${vTex(V3)}$.`,
        `$L(s) = \\big(1 + 2s,\\ 2 - 2s,\\ 3 + \\frac{s}{6}\\big)$. Setting $3 + \\frac{s}{6} = 4$ gives $s = ${texNum(S3)}$.`,
        `$L(${texNum(S3)}) = ${ptTex(HIT3)}$.`,
      ],
    },

    // 4
    {
      id: 'leave-curve',
      title: 'Flying off on the tangent',
      scene(s) {
        const sp = space(s, [[0, 6.5], [0, 5.5], [-1.4, 2.4]], { size: 265, x: 700, yaw: -50, pitch: 50 });
        const cv = sp.curve(R4, { t: [0.3, 1], color: C.blue, width: 5, visible: false });
        const ghost = sp.curve(R4, { t: [1, 2.25], color: C.blue, width: 3, dash: true, opacity: 0.45, visible: false });
        const mk = cv.marker(0.3, { velocity: { scale: 0.5, label: '' }, visible: false });
        const fly = sp.point(P4, { color: C.ink, r: 9, visible: false });
        const path = sp.path([P4, P4], { color: C.green, width: 4, visible: false });
        const end = sp.group3d({ visible: false });
        sp.point(X4, { color: C.green, r: 10, parent: end });
        sp.label3d(X4, ptTex(X4), { color: C.green, anchor: 'left', size: 32, backing: true, parent: end });
        const rows = [
          [`\\vec r(t) = ${R4.tex}`, 32],
          [`\\vec r(1) = ${ptTex(P4)},\\ \\ \\vec r\\,'(1) = ${vTex(V4)}`, 30],
          [`\\begin{aligned} &\\vec r(1) + (3 - 1)\\,\\vec r\\,'(1) \\\\ &\\quad = \\col{green}{${ptTex(X4)}} \\end{aligned}`, 30],
          [`\\vec r(1) + 3\\,\\vec r\\,'(1) = ${ptTex(X4_WRONG)}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [90, 170, 280, 400][i], size, visible: false }));
        const why = s.text('$t = 3$ is a clock time: only $2$ seconds have passed since $t = 1$', { ...L, y: 490, size: 30, width: 470, align: 'left', color: C.muted, visible: false });
        return { sp, cv, ghost, mk, fly, path, end, rows, why };
      },
      steps: [
        {
          say: 'A particle rides this curve until t equals one, then the force holding it on lets go. From then on it keeps the velocity it had: two, two, one.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.cv.draw({ duration: 1000 }), o.ghost.draw({ duration: 1000 }), o.mk.draw());
            await o.mk.moveT(1, { duration: 1800 });
            await o.rows[1].write();
          },
        },
        {
          say: 'So at t equals three, two seconds later, it is at $\\vec r(1)${r of one} plus two times that velocity: the point six, five, two.',
          do: async (s, o) => {
            await s.all(o.fly.draw(), o.mk.fadeOut());
            o.path.show();
            await s.all(o.fly.moveTo(X4, { duration: 2000 }), s.clock.tween({ duration: 2000, update: (k) => o.path.setPoints([P4, add(P4, scale(k * (T4 - 1), V4))]) }));
            await s.all(o.end.draw(), o.rows[2].write());
          },
        },
        {
          say: "The common slip is plugging three straight into the line, as if three seconds had passed. That gives eight, seven, three: one velocity too far.",
          do: async (s, o) => {
            await o.rows[3].write();
            await s.strike(o.rows[3], { color: 'red' });
            await o.why.fadeIn();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 5
    {
      id: 'at-rest',
      title: 'At rest means all of it stops',
      scene(s) {
        const sp = space(s, [[-2.4, 2.4], [-1.2, 4.5], [0, 5.5]], { size: 300, x: 690, y: 290 });
        const cv = sp.curve(R5, { t: T5, color: C.blue, width: 5, visible: false });
        const mk = cv.marker(T5[0], { velocity: { scale: 0.35, label: '' }, visible: false });
        const rows = [
          [`\\vec r\\,'(t) = \\langle \\col{orange}{${D5.parts[0]}},\\ \\col{teal}{${D5.parts[1]}},\\ \\col{purple}{${D5.parts[2]}} \\rangle`, 30],
          [`\\col{orange}{${D5.parts[0]} = 0}:\\ t = \\pm 1`, 30],
          [`\\col{teal}{${D5.parts[1]} = 0}:\\ t = 1`, 30],
          [`\\col{purple}{${D5.parts[2]} = 0}:\\ t = 1`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [80, 160, 215, 270][i], size, visible: false }));
        // a number line −2 … 2 with one dot per component zero
        const x0 = 70, x1 = 400, y = 470;
        const X = (t) => x0 + ((t + 2) / 4) * (x1 - x0);
        const axis = s.line(x0, y, x1, y, { color: C.muted, width: 3, visible: false });
        const ticks = [-1, 0, 1].map((t) => s.tex(texNum(t), { x: X(t), y: y + 30, size: 30, color: C.muted, visible: false }));
        const tName = s.tex('t', { x: x1 + 22, y, size: 30, color: C.muted, visible: false });
        const cols = [C.orange, C.teal, C.purple];
        const dots = [];
        Z5.forEach((zs, i) => zs.forEach((t) => {
          const k = Z5.slice(0, i).filter((z) => z.some((u) => close(u, t))).length;
          dots.push({ i, d: s.dot(X(t), y - 22 - 22 * k, { r: 9, color: cols[i], visible: false }) });
        }));
        const ring = s.circle(X(REST[0]), y - 44, 46, { color: C.green, width: 3, visible: false });
        const ans = s.tex(`\\col{green}{\\text{at rest only at } t = ${texNum(REST[0])}}`, { ...L, y: 545, size: 30, visible: false });
        return { sp, cv, mk, rows, axis, ticks, tName, dots, ring, ans };
      },
      steps: [
        {
          say: 'At rest means the velocity vector is zero: every component at once, not just one of them.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.cv.draw({ duration: 1200 }), o.rows[0].write());
            await o.mk.draw();
          },
        },
        {
          say: 'The first component vanishes at plus and minus one; the other two only at one. At t equals minus one the x-velocity is zero, but the particle is still moving.',
          do: async (s, o) => {
            await s.all(o.axis.draw(), ...o.ticks.map((m) => m.fadeIn()), o.tName.fadeIn());
            for (const i of [0, 1, 2]) {
              await o.rows[1 + i].write({ duration: 700 });
              await s.all(...o.dots.filter((d) => d.i === i).map((d) => d.d.draw()));
            }
            await o.mk.moveT(-1, { duration: 1200 });
          },
        },
        {
          say: 'Only t equals one is in all three lists, so that is the one moment the particle stops. See the sharp point in the curve there? That is where it stops and turns back.',
          do: async (s, o) => {
            await s.all(o.ring.draw(), o.ans.write());
            await o.mk.moveT(REST[0], { duration: 2200 });
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'from-acceleration',
      title: 'Undoing the derivative',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 490, h: 520, title: `$\\vec a(t) = ${A6.tex}$`, visible: false });
        const p = s.plane({ x: 735, y: 300, width: 300, height: 250, range: [-0.4, 4.4, -0.5, 3], labels: true, names: ['x', 'y'], visible: false });
        const path = p.parametric(R6, { t: [0, 1], color: C.green, width: 5, visible: false });
        const m = p.mover(path, { t: 0, scale: 0.18, trail: true, vLabel: '', visible: false });
        const start = p.point(R6(0), { color: C.ink, label: ptTex(R6(0)), visible: false });
        const end = p.point(R6(1), { color: C.green, visible: false });
        const endLab = p.label(R6(1), ptTex(R6(1)), { size: 32, color: C.green, anchor: 'above left', visible: false });
        return { pad, p, path, m, start, end, endLab };
      },
      steps: [
        {
          say: 'Now run it backwards. Given the acceleration, integrate each component to get the velocity, with one constant each.',
          do: async (s, o) => {
            await o.pad.reveal();
            await o.pad.add('\\vec v = \\langle 6t^2 + C_1,\\ 2t + C_2\\rangle', { tex: true, color: 'blue' });
          },
        },
        {
          say: 'The initial velocity pins those constants down: $\\vec v(0) = \\langle 0, 1\\rangle${v of zero is zero, one} makes them zero and one.',
          do: async (s, o) => {
            await o.pad.add('\\vec v(0) = \\langle C_1, C_2\\rangle = \\langle 0, 1\\rangle', { tex: true });
            await o.pad.add(`\\vec v = ${V6.tex}`, { tex: true, color: 'green' });
          },
        },
        {
          say: 'Integrate again; now the initial position pins down the new constants. Without $\\vec r(0)${r of zero} you could not finish. Here the particle starts at one, zero and reaches three, two at t equals one.',
          do: async (s, o) => {
            await o.pad.add('\\vec r = \\langle 2t^3 + C_3,\\ t^2 + t + C_4\\rangle', { tex: true, color: 'blue' });
            await o.pad.add('\\vec r(0) = \\langle C_3, C_4\\rangle = \\langle 1, 0\\rangle', { tex: true });
            await o.pad.add(`\\vec r = ${R6.tex}`, { tex: true, color: 'green' });
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 700 }));
            o.path.show();
            await s.all(o.start.draw(), o.m.draw());
            await o.m.moveT(1, { duration: 2000 });
            await s.all(o.m.fadeOut(), o.end.draw(), o.endLab.draw());
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-accel',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Your turn: integrate twice and use both initial conditions.',
      prompt: `$\\vec a(t) = ${A7.tex}$, $\\vec v(0) = ${vTex(V7(0))}$, $\\vec r(0) = ${vTex(R7(0))}$. Enter $\\vec v(t)$ as \`<…, …, …>\` and $\\vec r(2)$ as a point.`,
      lines: [
        ['\\vec v(t) = ', { id: 'v', answer: { type: 'vector', value: V7.texts, vars: T }, hint: 'Integrate each component of $\\vec a$, then choose the constants so that $\\vec v(0)$ matches.' }],
        ['\\vec r(2) = ', { id: 'r2', answer: { type: 'point', value: R7_2.map(String) }, hint: 'Integrate $\\vec v$, fix the constants with $\\vec r(0)$, then plug in $t = 2$.' }],
      ],
      solution: [
        `$\\vec v(t) = \\langle 3t^2 + C_1,\\ 2t + C_2,\\ C_3\\rangle$ and $\\vec v(0) = ${vTex(V7(0))}$ give $\\vec v(t) = ${V7.tex}$.`,
        `$\\vec r(t) = ${R7.tex}$ (the constants come from $\\vec r(0) = ${vTex(R7(0))}$), so $\\vec r(2) = ${ptTex(R7_2)}$.`,
      ],
    },

    // 8
    {
      id: 'arc-length',
      title: 'Length is the integral of speed',
      scene(s) {
        const sp = s.space3d({ x: 730, y: 275, size: 310, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 13]], aspect: [1, 1, 0.25], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const hx = sp.curve(HX, { t: [0, TAU], color: C.blue, width: 4, opacity: 0.5, visible: false });
        const ch = sp.path(HX_CH[0].pts, { color: C.yellow, width: 4.5, visible: false });
        const dots = sp.group3d({ visible: false });
        HX_CH[0].pts.forEach((p) => sp.point(p, { color: C.yellow, r: 6, parent: dots }));
        const rows = [
          [`\\vec r(t) = ${HX.tex},\\ \\ 0 \\le t \\le 2\\pi`, 30],
          ["|\\Delta\\vec r| \\approx |\\vec r\\,'(t)|\\,\\Delta t", 32],
          ["L = \\int_a^b |\\vec r\\,'(t)|\\,dt", 36],
          ["|\\vec r\\,'(t)| = \\sqrt{\\sin^2 t + \\cos^2 t + 4} = \\sqrt5", 28],
          [`L = \\int_0^{2\\pi} \\sqrt5\\,dt = \\col{green}{${tex(HX_KEY)}} \\approx ${HX_L.toFixed(3)}`, 28],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [80, 160, 245, 365, 450][i], size, visible: false }));
        const sum = s.tex(`n = ${HX_N[0]}:\\ \\ \\sum |\\Delta\\vec r| \\approx ${HX_CH[0].sum.toFixed(3)}`, { ...L, y: 545, size: 30, color: C.yellow, visible: false });
        return { sp, hx, ch, dots, rows, sum };
      },
      steps: [
        {
          say: 'How long is one turn of this helix? Chop it into short chords. Over a tiny time the particle moves about speed times time.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.hx.draw({ duration: 1500 }));
            await s.all(o.ch.draw({ duration: 1200 }), o.dots.draw(), o.sum.fadeIn());
            await o.rows[1].write();
          },
        },
        {
          say: 'Add the pieces up and refine. The sums creep up toward the true length, and in the limit the sum becomes an integral: arc length is the integral of speed.',
          do: async (s, o) => {
            await o.dots.fadeOut();
            for (const i of [1, 2]) {
              await s.wait(400);
              o.ch.setPoints(HX_CH[i].pts);
              await o.sum.swap(`n = ${HX_N[i]}:\\ \\ \\sum |\\Delta\\vec r| \\approx ${HX_CH[i].sum.toFixed(3)}`, { duration: 400 });
            }
            await o.rows[2].write();
          },
        },
        {
          say: 'This helix has constant speed, root five, so one turn has length $2\\pi\\sqrt5${two pi root five}, a little over fourteen.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.rows[4].write();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 9
    {
      id: 'arc-length-2',
      title: "A speed that's a perfect square",
      scene(s) {
        const rows = [
          [`\\vec r(t) = ${R9.tex},\\ \\ 1 \\le t \\le e`, 32],
          ["\\vec r\\,'(t) = \\Big\\langle 2t,\\ 2,\\ \\dfrac1t \\Big\\rangle", 32],
          ["|\\vec r\\,'|^2 = 4t^2 + 4 + \\dfrac{1}{t^2}", 32],
          ['= \\Big(2t + \\dfrac1t\\Big)^2', 32],
          ['L = \\int_1^e \\Big(2t + \\dfrac1t\\Big)dt', 32],
          [`= \\Big[t^2 + \\ln t\\Big]_1^e = \\col{green}{${tex(L9_KEY)}}`, 32],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [75, 155, 240, 320, 420, 505][i], size, visible: false }));
        const ax = s.axes({ x: 745, y: 250, width: 290, height: 260, range: [0, 3, 0, 7], names: ['t', "|\\vec r\\,'|"], step: 1, visible: false });
        const g = ax.graph((t) => SP9(t), { domain: [0.35, 2.95], color: C.blue, visible: false });
        const area = g.area(1, Math.E, { color: C.green, visible: false });
        const cap = s.tex(`\\text{area} = L = ${tex(L9_KEY)}`, { x: 745, y: 470, size: 30, color: C.green, visible: false });
        return { rows, ax, g, area, cap };
      },
      steps: [
        {
          say: "Here is a harder one. The velocity is $\\langle 2t, 2, \\frac1t\\rangle${two t, two, one over t}, so the speed squared is $4t^2 + 4 + \\frac{1}{t^2}${four t squared plus four plus one over t squared}.",
          do: async (s, o) => {
            await o.rows[0].write();
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'That is a perfect square: two t plus one over t, squared. So the square root comes out cleanly.',
          do: async (s, o) => {
            await o.rows[3].write();
            await s.all(o.ax.fadeIn({ shift: [0, 0] }), o.ax.draw({ duration: 600 }));
            await o.g.draw();
          },
        },
        {
          say: 'The length is the area under the speed graph from one to e: e squared. Textbook arc lengths are rigged this way, so look for the square.',
          do: async (s, o) => {
            await o.area.draw({ duration: 1400 });
            await o.rows[4].write({ duration: 1000 });
            await s.all(o.rows[5].write({ duration: 1000 }), o.cap.fadeIn());
          },
        },
      ],
    },

    // 10
    {
      id: 'try-speed',
      kind: 'try',
      title: 'Your turn',
      say: 'Quick one: the speed of another helix.',
      prompt: `What is the speed of $\\vec r(t) = ${R10.tex}$?`,
      answer: { type: 'number', value: String(Math.round(SP10)) },
      hint: "Square the components of $\\vec r\\,'(t)$ and use $\\sin^2 t + \\cos^2 t = 1$.",
      solution: [
        "$\\vec r\\,'(t) = \\langle -3\\sin t,\\ 3\\cos t,\\ 4\\rangle$.",
        `$|\\vec r\\,'(t)| = \\sqrt{9\\sin^2 t + 9\\cos^2 t + 16} = \\sqrt{25} = ${texNum(SP10)}$, the same at every time.`,
      ],
    },

    // 11
    {
      id: 'ds-integral',
      title: 'Integrating a function along a curve',
      scene(s) {
        const card = s.defCard({
          x: 280,
          y: 128,
          size: 28,
          title: 'Line integral of a function',
          tex: "\\int_C f\\,ds = \\int_a^b f(\\vec r(t))\\,|\\vec r\\,'(t)|\\,dt",
          visible: false,
        });
        const sp = space(s, [[-0.3, 2.5], [-0.3, 2.5], [0, 2.3]], { x: 700, y: 310, size: 270 });
        const cv = sp.curve(QC, { t: [0, Math.PI / 2], color: C.blue, width: 5, visible: false });
        const wall = curtain(sp, { visible: false });
        const lab = sp.label3d([2, 0, 2.1], 'f = x', { color: C.blue, size: 32, anchor: 'right', backing: true, visible: false });
        const piece = sp.path([QC(0.55), QC(0.75)], { color: C.yellow, width: 8, visible: false });
        const pLab = sp.label3d(QC(0.65), 'ds', { color: C.yellow, size: 32, anchor: 'below', backing: true, visible: false });
        const rows = [
          ['\\vec r(t) = \\langle 2\\cos t,\\ 2\\sin t\\rangle', 30],
          [`ds = |\\vec r\\,'(t)|\\,dt = ${texNum(QC_SPEED)}\\,dt`, 30],
          [`\\int_C x\\,ds = \\int_0^{\\pi/2} 2\\cos t\\cdot ${texNum(QC_SPEED)}\\,dt`, 30],
          [`= \\col{green}{${texNum(I11)}}`, 34],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [255, 325, 420, 500][i], size, visible: false }));
        return { card, sp, cv, wall, lab, piece, pLab, rows };
      },
      steps: [
        {
          say: 'Weight each little piece of a curve by a function f. Think of the mass of a wire with density f, or the area of a curtain of height f standing on the curve. Here the curve is a quarter circle, and f is x.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.cv.draw({ duration: 1000 });
            await s.all(o.wall.grow({ duration: 1600 }), o.lab.draw({ delay: 800 }));
          },
        },
        {
          say: 'Each little piece of curve has length $ds = |\\vec r\\,\'(t)|\\,dt${d s equals the speed times d t}. So the integral becomes an ordinary integral in t.',
          do: async (s, o) => {
            await s.all(o.piece.draw(), o.pLab.draw());
            await o.card.reveal();
            await s.all(o.rows[0].write(), o.rows[1].write({ delay: 500 }));
          },
        },
        {
          say: 'Here the speed is two, and the integral of two cosine t times two, from zero to pi over two, is four.',
          do: async (s, o) => {
            await o.rows[2].write({ duration: 1300 });
            await o.rows[3].write();
            await o.sp.orbit(45, 4000);
          },
        },
      ],
    },

    // 12
    {
      id: 'ds-helix',
      title: 'Along a helix',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 285, size: 330, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 6.6]], aspect: [1, 1, 0.5], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const pieces = RAMP.map((color, i) => sp.curve(H12, { t: [(i * TAU) / 5, ((i + 1) * TAU) / 5], color, width: 6, visible: false }));
        const lab = sp.label3d(H12(TAU), 'f = z', { color: C.orange, size: 32, anchor: 'right', backing: true, visible: false });
        const rows = [
          [`\\vec r(t) = ${H12.tex},\\ \\ f = z`, 32],
          ['f(\\vec r(t)) = t', 32],
          ["|\\vec r\\,'(t)| = \\sqrt{\\sin^2 t + \\cos^2 t + 1} = \\sqrt2", 28],
          [`\\int_0^{2\\pi} t\\sqrt2\\,dt = \\col{green}{${tex(I12_KEY)}}`, 34],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [90, 175, 255, 360][i], size, visible: false }));
        const key = s.text('warmer color = heavier wire', { ...L, y: 450, size: 30, color: C.muted, visible: false });
        return { sp, pieces, lab, rows, key };
      },
      steps: [
        {
          say: 'A wire shaped like a helix, with density equal to its height: heavier near the top. Plug the curve into f: z becomes t.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.stagger(o.pieces.map((m) => () => m.draw({ duration: 600 })), 500);
            await s.all(o.lab.draw(), o.rows[1].write(), o.key.fadeIn());
          },
        },
        {
          say: 'The speed is a constant, root two.',
          do: async (s, o) => {
            await o.rows[2].write();
          },
        },
        {
          say: 'So the mass is the integral of t root two, from zero to two pi: two root two pi squared.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-ds',
      kind: 'lab',
      title: 'Mass of a wire in the lab',
      say: 'Here is the line integral calculator from the lab. Watch it add up $f\\,ds${f d s} along a curve, then find the mass of a wire yourself.',
      prompt: 'The lab\u2019s **line integral calculator** computes $\\int_C f\\,ds$ for any curve you type: the same recipe as on the board, $f(\\vec r(t))$ times the speed $|\\vec r\\,\'(t)|$, integrated over $t$.',
      tool: 'line-integral',
      hide: ['presets', 'notes', 'dim', 'r3', 'Fmode', 'F2', 'F3', 'phi2', 'phi3', 'f3', 'segment', 'levels', 'field'],
      example: {
        values: { dim: '2', Fmode: 'field', r2: ['2cos t', '2sin t'], T: ['0', 'pi/2'], f2: 'x', segment: false, field: false },
        steps: [
          { note: 'The quarter circle of radius $2$: the speed is $|\\vec r\\,\'| = 2$, so the arc length is $\\int_0^{\\pi/2} 2\\,dt = \\pi$.' },
          { note: 'With $f = x$, each bit of length is weighted by its $x$: $\\int_C x\\,ds = \\int_0^{\\pi/2} 2\\cos t \\cdot 2\\,dt = 4$. Read it off the $\\int_C f\\,ds$ row.' },
          { note: 'Run the same quarter circle the other way, $\\vec r(t) = \\langle 2\\sin t, 2\\cos t\\rangle$: $\\int_C x\\,ds$ is still $4$. Direction doesn\u2019t matter for $ds$.', values: { r2: ['2sin t', '2cos t'] } },
        ],
      },
      task: {
        prompt: 'A wire lies along $y = x^2$ from $(0, 0)$ to $(1, 1)$, with density $\\delta(x, y) = x$. Type a parametrization, its $t$-range and the density, and find the wire\u2019s mass.',
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.scalarIntegral !== 'number') return false;
          if (!h.sameExpr(v.f2, 'x', ['x', 'y'])) return 'Set $f$ to the density, $x$.';
          const [x, y] = v.r2 ?? [];
          if (!h.sameExpr(y, `(${x})^2`, ['t'])) return 'The curve must stay on $y = x^2$: make $y(t)$ the square of $x(t)$ (for example $x = t$, $y = t^2$).';
          const ends = [r.start, r.end].map((p) => `${Math.round(p[0] * 1e4) / 1e4},${Math.round(p[1] * 1e4) / 1e4}`).sort().join(' ');
          if (ends !== '0,0 1,1') return 'Run $t$ so the curve goes from $(0, 0)$ to $(1, 1)$.';
          if (!h.near(r.arcLength, (Math.sqrt(5) / 2 + Math.asinh(2) / 4), 1e-3)) return 'Cover the arc exactly once: the length should be about $1.479$.';
          return h.near(r.scalarIntegral, (5 * Math.sqrt(5) - 1) / 12, 1e-4) ? true : `The integral is $${r.scalarIntegral.toFixed(4)}$; check the parametrization and density.`;
        },
        hint: 'Let $x = t$, so $y = t^2$ and $t$ runs from $0$ to $1$.',
        solution: { values: { r2: ['t', 't^2'], T: ['0', '1'], f2: 'x' }, note: 'With $\\vec r(t) = \\langle t, t^2\\rangle$ the speed is $\\sqrt{1 + 4t^2}$, so the mass is $\\int_0^1 t\\sqrt{1 + 4t^2}\\,dt = \\frac{5\\sqrt5 - 1}{12} \\approx 0.848$.' },
        success: '**That\u2019s the mass, $\\frac{5\\sqrt5 - 1}{12}$.** Any parametrization of the same arc, in either direction, gives the same $\\int_C f\\,ds$.',
      },
    },

    // 13
    {
      id: 'mistake-ds',
      title: 'The traps: the missing speed and the direction',
      scene(s) {
        const mk = (x, f, color, title) => {
          const ax = s.axes({ x, y: 230, width: 230, height: 200, range: [0, 1.75, 0, 4.4], names: ['t', null], step: 1, visible: false });
          const g = ax.graph(f, { domain: [0, Math.PI / 2], color, visible: false });
          const area = g.area(0, Math.PI / 2, { color, visible: false });
          const t = s.tex(title, { x, y: 90, size: 30, visible: false });
          return { ax, g, area, t };
        };
        const right = mk(185, (t) => 4 * Math.cos(t), C.green, '2\\cos t\\cdot\\col{green}{2}');
        const wrong = mk(480, (t) => 2 * Math.cos(t), C.yellow, '2\\cos t');
        const back = mk(775, (t) => 4 * Math.sin(t), C.green, '2\\sin t\\cdot 2');
        const vals = [
          [`\\text{right: } ${texNum(I11)}`, 185, C.green],
          [`\\text{no speed: } ${texNum(I11_NOSPEED)}`, 480, C.yellow],
          [`\\text{reversed: } ${texNum(I11_BACK)}`, 775, C.green],
        ].map(([t, x, color]) => s.tex(t, { x, y: 400, size: 32, color, visible: false }));
        const note1 = s.text('off by exactly the speed factor', { x: 480, y: 460, size: 30, color: C.yellow, visible: false });
        const note2 = s.text('direction does not matter for $\\int_C f\\,ds$', { x: 480, y: 525, size: 30, visible: false });
        return { right, wrong, back, vals, note1, note2 };
      },
      steps: [
        {
          say: "Here's the first trap: dropping the speed. Redo the quarter circle without it and you get two, half the truth: off by exactly the speed factor.",
          do: async (s, o) => {
            for (const [k, P] of [[0, o.right], [1, o.wrong]]) {
              await s.all(P.ax.fadeIn({ shift: [0, 0] }), P.ax.draw({ duration: 500 }), P.t.write());
              await P.g.draw({ duration: 700 });
              await s.all(P.area.draw({ duration: 900 }), o.vals[k].fadeIn());
            }
            await o.note1.fadeIn();
          },
        },
        {
          say: 'Second: walk the curve the other way, from the point zero, two to the point two, zero. The integrand changes shape, but the answer is still four: the pieces $ds${d s} are lengths, positive in either direction. That is different from the work integrals in chapter five.',
          do: async (s, o) => {
            const P = o.back;
            await s.all(P.ax.fadeIn({ shift: [0, 0] }), P.ax.draw({ duration: 500 }), P.t.write());
            await P.g.draw({ duration: 700 });
            await s.all(P.area.draw({ duration: 900 }), o.vals[2].fadeIn());
            await o.note2.fadeIn();
          },
        },
      ],
    },

    // 14
    {
      id: 'wo-ds',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full line integral. Parametrize, find ds, then look for symmetry.',
      ...WO,
      generate(rand) {
        return dsItem({ m: rand.int(0, 1), a: rand.pick([1, 2, 3, 5]), b: rand.pick([1, 2, 3, 4, 5]), R: rand.pick([1, 2, 3]) });
      },
    },

    // 15
    {
      id: 'cp-ds',
      kind: 'explain',
      title: 'Explain it back',
      say: "In your own words: why is the speed inside the integral, and why doesn't the direction matter?",
      prompt: "Why does $\\int_C f\\,ds$ include $|\\vec r\\,'(t)|$, and why doesn't the direction of travel matter?",
      points: [
        '$ds$ is the length of a small piece of the curve.',
        "$ds = |\\vec r\\,'(t)|\\,dt$ converts a small time into a small length.",
        "A different parametrization changes $dt$ and $|\\vec r\\,'|$ in compensating ways, so the value is the same.",
        'Lengths are positive in either direction, so reversing the curve does not change the sign.',
      ],
    },

    // 16
    {
      id: 'summary-curve-calc',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 190, y: 245, size: 200, range: [[0, 3], [0, 2.2], [0, 3]], ticks: 0, names: null, floor: true, yaw: 50, pitch: 20, visible: false });
        const aC = a.curve(R1, { t: [0, 1.45], color: C.blue, width: 4, visible: false });
        const aV = a.vector(scale(0.4, V1), { tail: P1, color: C.red, width: 4, visible: false });
        const aL = a.line(P1, V1, { color: C.green, width: 3, visible: false });
        const p = s.plane({ x: 480, y: 245, width: 240, height: 200, range: [-0.4, 3.6, -0.5, 2.8], labels: false, visible: false });
        const pC = p.parametric(R6, { t: [0, 1], color: C.green, width: 5, visible: false });
        const pA = p.point(R6(0), { color: C.ink, visible: false });
        const c = s.space3d({ x: 760, y: 245, size: 195, range: [[-0.3, 2.5], [-0.3, 2.5], [0, 2.3]], ticks: 0, names: null, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const cC = c.curve(QC, { t: [0, Math.PI / 2], color: C.blue, width: 4, visible: false });
        const cW = curtain(c, { visible: false });
        const caps = [
          ['velocity, tangent', 190],
          ['back from acceleration', 480],
          ['arc length, $\\int_C f\\,ds$', 760],
        ].map(([t, x]) => s.text(t, { x, y: 430, size: 30, width: 260, visible: false }));
        const next = s.text('Next: new coordinates for round things', { x: 480, y: 525, size: 30, color: C.muted, visible: false });
        return { a, aC, aV, aL, p, pC, pA, c, cC, cW, caps, next };
      },
      steps: [
        {
          say: 'Velocity is the derivative, speed is its length, and a tangent line is a point plus the velocity. At rest means every component is zero.',
          do: async (s, o) => {
            await s.all(o.a.draw(), o.caps[0].fadeIn(), o.aC.draw());
            await s.all(o.aV.grow(), o.aL.draw({ delay: 300 }));
          },
        },
        {
          say: 'From the acceleration you get back to position by integrating twice, using both initial conditions.',
          do: async (s, o) => {
            await s.all(o.p.fadeIn({ shift: [0, 0] }), o.p.draw({ duration: 500 }), o.caps[1].fadeIn());
            await s.all(o.pA.draw(), o.pC.draw({ duration: 1200 }));
          },
        },
        {
          say: 'Arc length is the integral of speed, and the line integral of a function weights each piece by f. Next: new coordinates for round things.',
          do: async (s, o) => {
            await s.all(o.c.draw(), o.caps[2].fadeIn(), o.cC.draw());
            await o.cW.grow({ duration: 1200 });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
