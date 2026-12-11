/**
 * Lecture 9 · Parametric curves (Workbook 2.1). Design: calc3/PLAN.md § 9.
 * Every curve is typed once as text (one string per component) and read with core/expr.js, so the curve on stage,
 * its TeX and the answer keys share one source. Intersection curves are checked against both surfaces when the module
 * loads; the workout generator checks every draw the same way.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { linspace, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

function assert(ok, what) {
  if (!ok) throw new Error(`parametric-curves.js: ${what}`);
}
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps * Math.max(1, Math.abs(b));
const TAU = 2 * Math.PI;
const TS = linspace(0, TAU, 13).map((t) => t + 0.1);
const T = ['t'];
const lerp = (a, b, k) => a + (b - a) * k;

/** A scalar function from its typed form: callable, with `.text` and `.tex`. */
function fn(text, vars = ['x', 'y']) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.text = text;
  g.tex = toTex(parse(text, { vars }));
  return g;
}
/** A curve r(t) from one typed string per component: r(t) → [..], `.texts`, `.parts` (TeX), `.tex` (⟨…⟩). */
function curve(texts) {
  const fs = texts.map((c) => compile(c, T));
  const r = (t) => fs.map((f) => f(t));
  r.texts = texts;
  r.parts = texts.map((c) => toTex(parse(c, { vars: T })).replace(/\\left\(/g, '(').replace(/\\right\)/g, ')'));
  r.tex = `\\langle ${r.parts.join(',\\ ')} \\rangle`;
  return r;
}
/** A point as TeX. */
const ptTex = (p) => `(${p.map((v) => texNum(Math.abs(v) < 1e-12 ? 0 : v)).join(', ')})`;
/** A shifted square, (x - h)^2 as TeX ('x^2' when h = 0). */
const sqTex = (v, h) => (h === 0 ? `${v}^2` : `(${v} ${h < 0 ? '+' : '-'} ${Math.abs(h)})^2`);
/** h + a·f(t) as typed text, e.g. '-1 + 5cos(t)', '3 - 2sin(t)', '5cos(t)'. */
const affText = (h, a, f) => `${h === 0 ? (a < 0 ? '-' : '') : `${h} ${a < 0 ? '-' : '+'} `}${Math.abs(a) === 1 ? '' : Math.abs(a)}${f}(t)`;

const CAM = [-35, 20];
const L = { x: 46, anchor: [0, 0.5] };

// ---------------------------------------------------------------- data

/** Beat 1: one circle, three schedules. */
const CIRC = curve(['cos(t)', 'sin(t)']);
const FAST = curve(['cos(2t)', 'sin(2t)']);
const CW = curve(['sin(t)', 'cos(t)']);
for (const r of [CIRC, FAST, CW]) assert(TS.every((t) => near(Math.hypot(...r(t)), 1)), `${r.texts} stays on the unit circle`);
assert(near(FAST(Math.PI)[0], 1) && near(FAST(Math.PI)[1] + 1, 1), 'the fast circle is back at (1, 0) at t = π');
/** Orientation of a closed planar curve: the sign of its signed area (shoelace). */
const turn = (r, a = 0, b = TAU) => {
  const ts = linspace(a, b, 400);
  let s = 0;
  for (let i = 1; i < ts.length; i++) {
    const [x0, y0] = r(ts[i - 1]);
    const [x1, y1] = r(ts[i]);
    s += x0 * y1 - x1 * y0;
  }
  return Math.sign(s);
};
assert(turn(CIRC) > 0 && turn(CW) < 0, 'cos/sin runs counterclockwise, sin/cos clockwise');
const QUARTERS = [1, 2, 3, 4].map((k) => (k * Math.PI) / 2);
const Q_TEX = ['\\frac{\\pi}{2}', '\\pi', '\\frac{3\\pi}{2}', '2\\pi'];

/** Beat 2: a segment and a graph. */
const SEG_P = [1, 2];
const SEG_Q = [4, 0];
const SEG_V = [SEG_Q[0] - SEG_P[0], SEG_Q[1] - SEG_P[1]]; // ⟨3, −2⟩
const SEG = curve([`${SEG_P[0]} + ${SEG_V[0]}t`, `${SEG_P[1]} - ${-SEG_V[1]}t`]);
assert(near(SEG(0)[0], SEG_P[0]) && near(SEG(1)[0], SEG_Q[0]) && near(SEG(1)[1], SEG_Q[1]) && near(SEG(0)[1], SEG_P[1]), 'segment ends');
const SEG_MID = SEG(0.5);
const PARAB = curve(['t', 't^2']);

/** Beat 3: the ellipse (x − 2)²/9 + (y + 1)²/4 = 1. */
const EL = { h: 2, k: -1, a: 3, b: 2 };
const ELL = curve([affText(EL.h, EL.a, 'cos'), affText(EL.k, EL.b, 'sin')]);
const ELL_CW = curve([affText(EL.h, EL.a, 'cos'), affText(EL.k, -EL.b, 'sin')]);
const onEll = ([x, y]) => near(((x - EL.h) / EL.a) ** 2 + ((y - EL.k) / EL.b) ** 2, 1);
assert(TS.every((t) => onEll(ELL(t)) && onEll(ELL_CW(t))), 'both parametrizations trace the ellipse');
assert(turn(ELL) > 0 && turn(ELL_CW) < 0, 'ellipse directions');
const EL_START = ELL(0); // (5, −1)
assert(near(EL_START[0], 5) && near(EL_START[1], -1), 'starts at (5, −1)');
/** r′(0) from the formula: ⟨−a sin 0, ±b cos 0⟩. */
const EL_V0 = [0, EL.b];
const EL_V0_CW = [0, -EL.b];

/** Beat 4 (try): ⟨1 + 2cos t, −3 + 2sin t⟩. */
const TD = curve(['1 + 2cos(t)', '-3 + 2sin(t)']);
const TD_DIR = turn(TD) < 0 ? 'yes' : 'no';

/** Beat 5: the helix ⟨cos t, sin t, t/2⟩. */
const HELIX = curve(['cos(t)', 'sin(t)', 't/2']);
const HELIX_T = 2 * TAU; // two turns
const HELIX_RISE = HELIX(TAU)[2] - HELIX(0)[2]; // π per turn
assert(near(HELIX_RISE, Math.PI), 'the helix rises π per turn');

/** Beat 6: cylinder x² + y² = 4 and plane z = 3 − x. */
const CYL = fn('x^2 + y^2');
const CYL_R = Math.sqrt(4);
const PL1 = fn('3 - x');
const I1 = curve([`${CYL_R}cos(t)`, `${CYL_R}sin(t)`, '3 - 2cos(t)']);
assert(TS.every((t) => { const [x, y, z] = I1(t); return near(CYL(x, y), 4) && near(z, PL1(x, y)); }), 'intersection 1 lies on both surfaces');
const I1_Z = [Math.min(...linspace(0, TAU, 200).map((t) => I1(t)[2])), Math.max(...linspace(0, TAU, 200).map((t) => I1(t)[2]))]; // [1, 5]

/** Beat 7: paraboloid z = x² + y² and plane z = 2y. */
const PARA = fn('x^2 + y^2');
const PL2 = fn('2y');
const I2_SHADOW = curve(['cos(t)', '1 + sin(t)', '0']);
const I2 = curve(['cos(t)', '1 + sin(t)', '2 + 2sin(t)']);
assert(TS.every((t) => { const [x, y, z] = I2(t); return near(z, PARA(x, y)) && near(z, PL2(x, y)); }), 'intersection 2 lies on both surfaces');

/** Beat 8 (try): x² + z² = 3(y + 4)² and z = 2y + 6. */
const TI_CONE = (x, y, z) => x * x + z * z - 3 * (y + 4) ** 2;
const TI_PL = (x, y, z) => z - (2 * y + 6);
const TI_R2 = 12;
const TI = {
  param: curve(['2sqrt(3)cos(t)', '2sqrt(3)sin(t)', '4sqrt(3)sin(t) + 6']),
  wrongZ: curve(['2sqrt(3)cos(t)', '2sqrt(3)sin(t)', '4sqrt(3)sin(t)']),
  wrongR: curve(['12cos(t)', '12sin(t)', '24sin(t) + 6']),
};
const onBoth = (r) => TS.every((t) => { const p = r(t); return Math.abs(TI_CONE(...p)) < 1e-9 && Math.abs(TI_PL(...p)) < 1e-9; });
assert(onBoth(TI.param) && !onBoth(TI.wrongZ) && !onBoth(TI.wrongR), 'try-intersection: only `param` lies on both');
assert(TS.every((t) => near(TI.param(t)[0] ** 2 + TI.param(t)[1] ** 2, TI_R2)), 'shadow x² + y² = 12');

/** Beat 9: the upper cone z = √(x² + y²) and the plane z = 1 + y. */
const CONE = fn('sqrt(x^2 + y^2)');
const CONE_R = 2.9; // the cone is drawn over the disk r ≤ CONE_R
const PL3 = fn('1 + y');
const SHADOW3 = fn('(x^2 - 1)/2', ['x']);
const I3 = curve(['t', '(t^2 - 1)/2', '(t^2 + 1)/2']);
const I3_T = Math.sqrt(2 * CONE_R - 1); // z = (t² + 1)/2 = CONE_R: the curve ends on the drawn rim
assert(linspace(-I3_T, I3_T, 11).every((t) => { const [x, y, z] = I3(t); return near(z, CONE(x, y)) && near(z, PL3(x, y)) && z > 0 && near(y, SHADOW3(x)); }), 'intersection 3 on the upper cone and the plane');
assert(near(I3(I3_T)[2], CONE_R), 'intersection 3 ends on the cone rim');
const I3_SHADOW = curve(['t', '(t^2 - 1)/2', '0']);

/** Beat 10: the wrong pairing. */
const EIGHT = curve(['cos(t)', 'sin(2t)']);
const TRAP_T = Math.PI / 4;
const TRAP_P = EIGHT(TRAP_T);
const TRAP_R2 = TRAP_P[0] ** 2 + TRAP_P[1] ** 2; // 3/2
assert(near(TRAP_R2, 1.5), 'at t = π/4 the trap point is off the circle: x² + y² = 3/2');
assert(near(TRAP_P[0], Math.SQRT1_2) && near(TRAP_P[1], 1), 'the trap point is (√2/2, 1)');
const TRAP_TEX = '\\big(\\frac{\\sqrt2}{2}, 1\\big)';

/** Beat 12 (blanks): x² + y² = 9 and z = x + y. */
const FI = curve(['3cos(t)', '3sin(t)', '3cos(t) + 3sin(t)']);
assert(TS.every((t) => { const [x, y, z] = FI(t); return near(x * x + y * y, 9) && near(z, x + y); }), 'fill-intersect key');

// ---------------------------------------------------------------- workout: an ellipse with a start and a direction

/** b²(x − h)² + a²(y − k)² = a²b², traced once from its rightmost point, clockwise (cw) or counterclockwise. */
function ellipseItem({ h, k, a, b, cw }) {
  const A = a * a;
  const B = b * b;
  const sgn = cw ? -1 : 1;
  const key = [affText(h, a, 'cos'), affText(k, sgn * b, 'sin')];
  const r = curve(key);
  assert(TS.every((t) => near(B * (r(t)[0] - h) ** 2 + A * (r(t)[1] - k) ** 2, A * B)), `workout ${h},${k},${a},${b} on the ellipse`);
  assert(near(r(0)[0], h + a) && near(r(0)[1], k) && turn(r) === (cw ? -1 : 1), 'workout start and direction');
  const eq = `${B === 1 ? '' : B}${sqTex('x', h)} + ${A === 1 ? '' : A}${sqTex('y', k)} = ${A * B}`;
  const dir = cw ? 'clockwise' : 'counterclockwise';
  const sqOver = (v, h0, d) => (d === 1 ? sqTex(v, h0) : `\\frac{${sqTex(v, h0)}}{${d}}`);
  const std = `${sqOver('x', h, A)} + ${sqOver('y', k, B)} = 1`;
  const co = (n) => (n === 1 ? '' : n);
  return {
    prompt: `Parametrize the ellipse $${eq}$, traced once **${dir}** starting at its rightmost point, with $0 \\le t \\le 2\\pi$.`,
    answer: { type: 'vector', value: key, vars: T },
    hints: [
      `Divide by $${A * B}$: $${std}$. The semi-axes are $${a}$ (in $x$) and $${b}$ (in $y$); the center is $${ptTex([h, k])}$.`,
      `Start from $\\langle ${h === 0 ? '' : `${h} + `}${co(a)}\\cos t,\\ ${k === 0 ? '' : `${k} + `}${co(b)}\\sin t\\rangle$, which runs counterclockwise from the rightmost point.${cw ? ' A minus sign on the sine flips the direction.' : ''}`,
    ],
    solution: [
      `Divide by $${A * B}$: $$${std}.$$ Center $${ptTex([h, k])}$, semi-axis $${a}$ in the $x$-direction and $${b}$ in the $y$-direction.`,
      `Scale the unit circle and shift it: $x = ${r.parts[0]}$, $y = ${r.parts[1]}$, so $$\\vec r(t) = ${r.tex},\\quad 0 \\le t \\le 2\\pi.$$`,
      `Check the start: $\\vec r(0) = ${ptTex(r(0))}$, the rightmost point. Check the direction: $\\vec r\\,'(0) = \\langle 0, ${sgn * b}\\rangle$ points ${cw ? 'down' : 'up'} there, so the motion is ${dir}. Check the curve: substituting gives $${B}\\cdot${A}\\cos^2 t + ${A}\\cdot${B}\\sin^2 t = ${A * B}$.`,
    ],
  };
}
const WO_DATA = { h: -1, k: 3, a: 5, b: 2, cw: true };
const WO = ellipseItem(WO_DATA);
assert(WO.answer.value.join('|') === '-1 + 5cos(t)|3 - 2sin(t)', `workout key is PLAN's (got ${WO.answer.value})`);
assert(WO.prompt.includes('4(x + 1)^2 + 25(y - 3)^2 = 100'), 'workout equation is PLAN\'s');

// ---------------------------------------------------------------- scene helpers

/** The 3D intersection scene of beat 6 (also the summary's right panel). */
function cylinderScene(sp, { visible = false } = {}) {
  const cyl = sp.parametric(P.cylinder({ r: CYL_R, h: [0, 5.6] }), { color: C.blue, opacity: 0.35, mesh: [12, 4], res: [40, 6], visible });
  const pl = sp.surface(PL1, { domain: [-2.1, 2.1, -2.1, 2.1], color: C.red, opacity: 0.35, mesh: 6, res: 12, visible });
  const cv = sp.curve(I1, { t: [0, TAU], color: C.green, width: 5.5, visible });
  return { cyl, pl, cv };
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'parametric-curves',
  title: 'Parametric curves',
  goals: [
    'Read $\\vec r(t)$ as a moving point: its image is the curve; the parametrization adds a start, a direction and a speed',
    'Parametrize lines, segments, graphs, circles and ellipses (with a chosen start and direction) and helices',
    'Parametrize the curve where two surfaces meet: substitute, recognize the shadow, lift it',
  ],
  beats: [
    // 1
    {
      id: 'moving-point',
      title: 'A curve is a point in motion',
      scene(s) {
        const p = s.plane({ x: 700, y: 272, width: 420, range: [-1.6, 1.6, -1.6, 1.6], step: 0.5, labels: false, names: ['x', 'y'], visible: false });
        const c1 = p.parametric(CIRC, { t: [0, TAU], color: C.blue, width: 5, visible: false });
        const m1 = p.mover(c1, { velocity: false, trail: true, visible: false });
        const c2 = p.parametric(FAST, { t: [0, Math.PI], color: C.teal, width: 5, visible: false });
        const m2 = p.mover(c2, { velocity: false, trail: true, color: C.teal, visible: false });
        const c3 = p.parametric(CW, { t: [0, TAU], color: C.red, width: 5, arrows: 4, visible: false });
        const m3 = p.mover(c3, { velocity: false, trail: true, color: C.red, visible: false });
        const rows = [
          [`\\col{blue}{\\vec r(t) = ${CIRC.tex}}`, '0 \\le t \\le 2\\pi'],
          [`\\col{teal}{\\vec r(t) = ${FAST.tex}}`, '0 \\le t \\le \\pi'],
          [`\\col{red}{\\vec r(t) = ${CW.tex}}`, `\\text{clockwise from } ${ptTex(CW(0))}`],
        ].map(([a, b], i) => [s.tex(a, { ...L, y: 90 + 135 * i, size: 34, visible: false }), s.tex(b, { ...L, y: 145 + 135 * i, size: 30, color: C.muted, visible: false })]);
        const clock = s.tex(`t = 0:\\ \\ ${ptTex(CIRC(0))}`, { x: 700, y: 528, size: 32, visible: false });
        return { p, c1, m1, c2, m2, c3, m3, rows, clock };
      },
      steps: [
        {
          say: 'Think of $\\vec r(t)${r of t} as where a particle is at time t. Here it starts at one, zero, and as t runs from zero to two pi it goes once around the unit circle. The curve is the trail it leaves.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            o.c1.show();
            await s.all(o.rows[0][0].write(), o.m1.draw(), o.clock.fadeIn());
            for (const [i, t] of QUARTERS.entries()) {
              await o.m1.moveT(t, { duration: 900 });
              await o.clock.swap(`t = ${Q_TEX[i]}:\\ \\ ${ptTex(CIRC(t))}`, { duration: 300 });
            }
            await o.rows[0][1].fadeIn();
          },
        },
        {
          say: 'The same circle can be traced faster. With $\\langle \\cos 2t, \\sin 2t\\rangle${cosine two t, sine two t}, the particle is back where it started by t equals pi.',
          do: async (s, o) => {
            await s.all(o.m1.fadeOut(), o.c1.animate({ opacity: 0.35 }));
            o.c2.show();
            await s.all(o.rows[1][0].write(), o.m2.draw(), o.clock.swap(`t = 0:\\ \\ ${ptTex(FAST(0))}`, { duration: 300 }));
            await o.m2.moveT(Math.PI, { duration: 1800 });
            await s.all(o.clock.swap(`t = \\pi:\\ \\ ${ptTex(FAST(Math.PI))}`, { duration: 300 }), o.rows[1][1].fadeIn());
          },
        },
        {
          say: 'Or the other way around. $\\langle \\sin t, \\cos t\\rangle${sine t, cosine t} starts at the top and runs clockwise. Same curve, different schedule: a parametrization is the curve plus a schedule.',
          do: async (s, o) => {
            await s.all(o.m2.fadeOut(), o.c2.animate({ opacity: 0.35 }));
            o.c3.show();
            await s.all(o.rows[2][0].write(), o.m3.draw(), o.clock.swap(`t = 0:\\ \\ ${ptTex(CW(0))}`, { duration: 300 }));
            await o.m3.moveT(TAU, { duration: 2600 });
            await o.clock.swap(`t = 2\\pi:\\ \\ ${ptTex(CW(TAU))}`, { duration: 300 });
            await o.rows[2][1].fadeIn();
          },
        },
      ],
    },

    // 2
    {
      id: 'lines-graphs',
      title: 'Lines, segments, graphs',
      scene(s) {
        const p = s.plane({ x: 690, y: 290, width: 440, height: 330, range: [-2.4, 5.6, -0.7, 5.3], labels: false, names: ['x', 'y'], visible: false });
        const P0 = p.point(SEG_P, { color: C.blue, visible: false });
        const Plab = p.label(SEG_P, `P${ptTex(SEG_P)}`, { size: 32, color: C.blue, anchor: 'above right', visible: false });
        const Q0 = p.point(SEG_Q, { color: C.blue, visible: false });
        const Qlab = p.label(SEG_Q, `Q${ptTex(SEG_Q)}`, { size: 32, color: C.blue, anchor: 'below', visible: false });
        const v = p.vector(SEG_V, { tail: SEG_P, color: C.orange, label: '\\vec v', visible: false });
        const seg = p.parametric(SEG, { t: [0, 1], color: C.blue, width: 5, visible: false });
        const ms = p.mover(seg, { velocity: false, trail: true, visible: false });
        const par = p.parametric(PARAB, { t: [-2, 2], color: C.teal, width: 5, visible: false });
        const mp = p.mover(par, { velocity: false, trail: true, color: C.teal, visible: false });
        const rows = [
          ['\\vec r(t) = P + t\\vec v', 32],
          [`\\col{blue}{\\vec r(t) = ${SEG.tex}}`, 32],
          ['\\col{blue}{0 \\le t \\le 1}', 32],
          [`y = x^2:\\ \\ \\col{teal}{\\vec r(t) = ${PARAB.tex}}`, 32],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [90, 160, 220, 370][i], size, visible: false }));
        const tag = s.tex('t = 0', { x: 690, y: 530, size: 30, color: C.muted, visible: false });
        return { p, P0, Plab, Q0, Qlab, v, seg, ms, par, mp, rows, tag };
      },
      steps: [
        {
          say: 'A line is a point plus t times a direction: $P + t\\vec v${P plus t v}. Take the direction from P to Q. Restrict t to the interval from zero to one, and you get exactly the segment from P to Q.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await s.all(o.P0.draw(), o.Plab.draw(), o.Q0.draw({ delay: 200 }), o.Qlab.draw({ delay: 200 }), o.rows[0].write());
            await o.v.grow();
            o.seg.show();
            await s.all(o.rows[1].write(), o.v.fadeOut({ delay: 600 }), o.ms.draw(), o.tag.fadeIn());
            await o.ms.moveT(0.5, { duration: 1100 });
            await o.tag.swap(`t = \\frac12:\\ \\ ${ptTex(SEG_MID)}`, { duration: 300 });
            await o.ms.moveT(1, { duration: 1100 });
            await s.all(o.tag.swap(`t = 1:\\ \\ ${ptTex(SEG_Q)}`, { duration: 300 }), o.rows[2].write());
          },
        },
        {
          say: 'Any graph $y = f(x)${y equals f of x} is a curve too: let x itself be the parameter. The parabola $y = x^2${y equals x squared} becomes $\\langle t, t^2\\rangle${t, t squared}.',
          do: async (s, o) => {
            await s.all(o.tag.fadeOut(), o.rows[3].write());
            o.par.show();
            await s.all(o.seg.animate({ opacity: 0.3 }), o.ms.fadeOut(), o.P0.fadeOut(), o.Plab.fadeOut(), o.Q0.animate({ opacity: 0.3 }), o.Qlab.animate({ opacity: 0.3 }));
            await o.mp.draw();
            await o.mp.moveT(2, { duration: 2400 });
          },
        },
      ],
    },

    // 3
    {
      id: 'ellipse-direction',
      title: 'Ellipses with a start and a direction',
      scene(s) {
        const p = s.plane({ x: 720, y: 300, width: 380, height: 304, range: [-1.4, 5.6, -3.8, 1.8], labels: false, names: ['x', 'y'], visible: false });
        const unit = p.parametric(CIRC, { t: [0, TAU], color: C.muted, width: 3, dash: true, visible: false });
        const live = p.parametric(CIRC, { t: [0, TAU], color: C.blue, width: 5, arrows: 3, visible: false });
        const ctr = p.point([EL.h, EL.k], { color: C.ink, r: 6, visible: false });
        const m = p.mover(ELL, { t: 0, scale: 0.6, vLabel: '', visible: false });
        const cw = p.parametric(ELL_CW, { t: [0, TAU], color: C.red, width: 5, arrows: 3, visible: false });
        const mcw = p.mover(cw, { t: 0, scale: 0.6, vLabel: '', visible: false });
        const rows = [
          [`\\frac{${sqTex('x', EL.h)}}{${EL.a ** 2}} + \\frac{${sqTex('y', EL.k)}}{${EL.b ** 2}} = 1`, 34],
          [`\\col{blue}{${ELL.tex}}`, 30],
          [`\\vec r(0) = ${ptTex(EL_START)}`, 30],
          [`\\vec r\\,'(0) = \\langle ${EL_V0.join(', ')} \\rangle\\ \\uparrow`, 30],
          [`\\col{red}{${ELL_CW.tex}}`, 30],
          [`\\vec r\\,'(0) = \\langle ${EL_V0_CW.join(', ')} \\rangle\\ \\downarrow:\\ \\text{clockwise}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [80, 175, 235, 290, 390, 450][i], size, visible: false }));
        return { p, unit, live, ctr, m, cw, mcw, rows };
      },
      steps: [
        {
          say: 'Start from the unit circle, $\\langle \\cos t, \\sin t\\rangle${cosine t, sine t}. Stretch it by the semi-axes, three across and two up, then move the center to two, minus one.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.rows[0].write());
            await o.unit.draw({ duration: 900 });
            o.live.show();
            o.live.redraw();
            const morph = (k) => (t) => [lerp(1, EL.a, Math.min(1, 2 * k)) * Math.cos(t) + lerp(0, EL.h, Math.max(0, 2 * k - 1)), lerp(1, EL.b, Math.min(1, 2 * k)) * Math.sin(t) + lerp(0, EL.k, Math.max(0, 2 * k - 1))];
            await s.clock.tween({ duration: 2600, update: (k) => { o.live.r = k >= 1 ? ELL : morph(k); o.live.redraw(); } });
            await s.all(o.ctr.draw(), o.rows[1].write());
          },
        },
        {
          say: 'At t equals zero the cosine is one and the sine is zero, so we start at the rightmost point, five, minus one. The velocity there points straight up, so this one runs counterclockwise.',
          do: async (s, o) => {
            await o.m.draw();
            await o.rows[2].write();
            await o.rows[3].write();
            await o.m.moveT(TAU, { duration: 2600 });
          },
        },
        {
          say: 'Put a minus sign on the sine and the direction flips. Same start, but now the velocity at t equals zero points down: clockwise.',
          do: async (s, o) => {
            await s.all(o.m.fadeOut(), o.live.fadeOut(), o.unit.fadeOut());
            await s.all(o.rows[4].write(), o.cw.draw({ duration: 1600 }));
            await s.all(o.mcw.draw(), o.rows[5].write());
            await o.mcw.moveT(TAU, { duration: 2600 });
          },
        },
      ],
    },

    // 4
    {
      id: 'try-direction',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Which way does this one go?',
      prompt: `Does $\\vec r(t) = ${TD.tex}$, $0 \\le t \\le 2\\pi$, trace its circle **clockwise**?`,
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 560, height: 482, range: [-1.8, 5.4, -5.9, 0.3], labels: false, names: ['x', 'y'] });
        p.parametric(TD, { t: [0, TAU], color: C.blue, width: 6 });
        p.point(TD(0), { color: C.red, r: 12 });
        p.point([1, -3], { color: C.ink, r: 8 });
        p.label(TD(0), 't = 0', { size: 52, anchor: 'right', offset: [24, 0] });
      },
      answer: { type: 'choice', value: TD_DIR },
      choices: [
        { id: 'yes', label: 'Yes, clockwise', why: 'At $t = 0$ it is at the rightmost point $(3, -3)$ with velocity $\\langle 0, 2\\rangle$: moving up, so counterclockwise.' },
        { id: 'no', label: 'No, counterclockwise', why: 'Right: $\\vec r\\,\'(0) = \\langle 0, 2\\rangle$ points up at the rightmost point, which is counterclockwise.' },
      ],
      hint: 'Find the starting point $\\vec r(0)$ and the velocity $\\vec r\\,\'(0)$ there.',
      solution: [
        `$\\vec r(0) = ${ptTex(TD(0))}$: the rightmost point of the circle with center $(1, -3)$ and radius $2$.`,
        "$\\vec r\\,'(t) = \\langle -2\\sin t, 2\\cos t\\rangle$, so $\\vec r\\,'(0) = \\langle 0, 2\\rangle$: straight up. Moving up at the rightmost point means **counterclockwise**, so the answer is no.",
        'Shortcut: $\\langle \\cos t, \\sin t\\rangle$ scaled and shifted (positive coefficients) always runs counterclockwise.',
      ],
    },

    // 5
    {
      id: 'helix',
      title: 'A helix',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 285, size: 390, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 6.6]], aspect: [1, 1, 0.5], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const hx = sp.curve(HELIX, { t: [0, HELIX_T], color: C.blue, width: 5, visible: false });
        const mk = hx.marker(0, { color: C.ink, visible: false });
        const shadow = sp.curve((t) => [Math.cos(t), Math.sin(t), 0], { t: [0, HELIX_T], color: C.muted, width: 3, dash: true, visible: false });
        const smk = shadow.marker(0, { color: C.muted, r: 7, visible: false });
        const drop = sp.segment(HELIX(0), [1, 0, 0], { color: C.muted, width: 2, dash: true, visible: false });
        const rows = [
          [`\\vec r(t) = \\langle \\col{orange}{${HELIX.parts[0]}},\\ \\col{orange}{${HELIX.parts[1]}},\\ \\col{blue}{${HELIX.parts[2]}} \\rangle`, 34],
          ['\\col{orange}{(x, y)}:\\ \\text{around the unit circle}', 30],
          [`\\col{blue}{z}:\\ \\text{up } ${texNum(HELIX_RISE)} \\text{ per turn}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [110, 200, 260][i], size, visible: false }));
        return { sp, hx, mk, shadow, smk, drop, rows };
      },
      steps: [
        {
          say: 'In space, add a third component. Watch $\\langle \\cos t, \\sin t, t/2\\rangle${cosine t, sine t, t over two}: the particle circles around and climbs steadily at the same time. That is a helix, like a spring.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await s.all(o.mk.draw(), o.smk.draw());
            const dropTo = (t) => o.drop.setEnds(HELIX(t), [Math.cos(t), Math.sin(t), 0]);
            o.drop.show();
            await s.all(o.hx.trace({ marker: o.mk, duration: 4200 }), o.shadow.trace({ marker: o.smk, duration: 4200 }), s.clock.tween({ duration: 4200, update: (k) => dropTo(k * HELIX_T) }));
          },
        },
        {
          say: 'The first two components only go around: look down from above and the shadow is the unit circle, traced twice. The third component rises in proportion to t, pi for every turn.',
          do: async (s, o) => {
            await s.all(o.rows[1].write(), o.sp.rotate(...[90, 89], { duration: 1600 }));
            await s.wait(600);
            await s.all(o.rows[2].write(), o.sp.rotate(...CAM, { duration: 1600 }));
            await o.sp.orbit(70, 5000);
          },
        },
      ],
    },

    // 6
    {
      id: 'intersection-1',
      title: 'Where a cylinder meets a plane',
      scene(s) {
        const sp = s.space3d({ x: 710, y: 280, size: 340, range: [[-2.6, 2.6], [-2.6, 2.6], [0, 5.8]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const o = cylinderScene(sp);
        const mk = o.cv.marker(0, { color: C.green, visible: false });
        const rows = [
          [`\\col{blue}{${CYL.tex} = ${CYL_R ** 2}}`, 34],
          [`\\col{red}{z = ${PL1.tex}}`, 34],
          [`x = ${I1.parts[0]},\\ \\ y = ${I1.parts[1]}`, 30],
          [`z = 3 - x = ${I1.parts[2]}`, 30],
          ['\\col{green}{\\vec r(t) =}', 30],
          [`\\col{green}{${I1.tex}}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [75, 135, 225, 290, 380, 435][i], size, visible: false }));
        return { sp, ...o, mk, rows };
      },
      steps: [
        {
          say: 'A cylinder of radius two around the z-axis, and the tilted plane $z = 3 - x${z equals three minus x}. They meet in a closed curve. Let\'s parametrize it.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.cyl.grow({ along: 'u' }));
            await s.all(o.rows[1].write(), o.pl.grow());
          },
        },
        {
          say: 'The cylinder only cares about x and y: they move on a circle of radius two. So set $x = 2\\cos t${x equals two cosine t} and $y = 2\\sin t${y equals two sine t}.',
          do: async (s, o) => {
            await o.rows[2].write();
            await s.all(o.sp.rotate(90, 89, { duration: 1500 }), o.pl.setOpacity(0.08));
            await s.wait(500);
            await s.all(o.sp.rotate(...CAM, { duration: 1500 }), o.pl.setOpacity(0.35));
          },
        },
        {
          say: 'The plane says what z must be: three minus x, which is $3 - 2\\cos t${three minus two cosine t}. Put them together and the curve is an ellipse, tilted in space.',
          do: async (s, o) => {
            await o.rows[3].write();
            await s.all(o.rows[4].write(), o.rows[5].write({ delay: 300 }));
            await o.mk.draw();
            await o.cv.trace({ marker: o.mk, duration: 2600 });
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 7
    {
      id: 'intersection-2',
      title: 'Substitute, recognize, parametrize',
      scene(s) {
        const sp = s.space3d({ x: 690, y: 285, size: 335, range: [[-2.2, 2.2], [-2.2, 2.6], [0, 4.6]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const par = sp.surface(PARA, { domain: { disk: 2.1 }, color: C.blue, opacity: 0.4, mesh: 8, res: 28, visible: false });
        const pl = sp.surface(PL2, { domain: [-1.8, 1.8, -0.4, 2.3], color: C.red, opacity: 0.32, mesh: 6, res: 12, visible: false });
        const cv = sp.curve(I2_SHADOW, { t: [0, TAU], color: C.green, width: 5.5, visible: false });
        const pad = s.scratch({ x: 40, y: 40, w: 425, h: 520, title: `$z = ${PARA.tex}$ and $z = ${PL2.tex}$`, visible: false });
        return { sp, par, pl, cv, pad };
      },
      steps: [
        {
          say: 'The bowl $z = x^2 + y^2${z equals x squared plus y squared} and the plane $z = 2y${z equals two y}. Both give z, so set them equal: $x^2 + y^2 = 2y${x squared plus y squared equals two y}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.pad.reveal());
            await s.all(o.par.grow(), o.pl.grow({ delay: 400 }));
            await o.pad.add('x^2 + y^2 = 2y', { tex: true, color: 'blue' });
          },
        },
        {
          say: 'Complete the square: $x^2 + (y - 1)^2 = 1${x squared plus the quantity y minus one squared equals one}. A circle of radius one centered at zero, one. That is the curve\'s shadow on the floor.',
          do: async (s, o) => {
            await o.pad.add('x^2 + (y - 1)^2 = 1', { tex: true, color: 'blue' });
            await s.all(o.par.setOpacity(0.15), o.pl.setOpacity(0.12));
            await o.cv.draw({ duration: 1400 });
          },
        },
        {
          say: 'Parametrize the shadow, $x = \\cos t${x equals cosine t} and $y = 1 + \\sin t${y equals one plus sine t}, then get z from either surface. The plane is easiest: $z = 2y = 2 + 2\\sin t${z equals two y, which is two plus two sine t}.',
          do: async (s, o) => {
            await o.pad.add(`x = ${I2.parts[0]},\\ \\ y = ${I2.parts[1]}`, { tex: true });
            await o.pad.add(`z = 2y = ${I2.parts[2]}`, { tex: true });
            await s.all(o.cv.setFn(I2, { duration: 1800 }), o.par.setOpacity(0.4), o.pl.setOpacity(0.32));
            await o.pad.add(`\\vec r(t) = \\langle ${I2.parts[0]},\\ ${I2.parts[1]},`, { tex: true, color: 'green' });
            await o.pad.add(`\\qquad ${I2.parts[2]} \\rangle`, { tex: true, color: 'green' });
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'try-intersection',
      kind: 'try',
      title: 'Your turn',
      say: 'An exam-style one. Select the two true statements.',
      prompt: 'The surfaces $x^2 + z^2 = 3(y + 4)^2$ and $z = 2y + 6$ meet in a curve $C$. Select the **two** true statements.',
      answer: { type: 'multi', value: ['circle', 'param'] },
      choices: [
        { id: 'circle', label: "$C$'s shadow in the xy-plane is a circle", why: `Right: substituting $z = 2y + 6$ gives $x^2 + y^2 = ${TI_R2}$.` },
        { id: 'parabola', label: '$C$ is a parabola', why: `Substituting gives $x^2 + y^2 = ${TI_R2}$: a bounded, closed curve, not a parabola.` },
        { id: 'param', label: `$\\vec r(t) = ${TI.param.tex}$ parametrizes $C$`, why: `Right: $x^2 + y^2 = ${TI_R2}$ and $z = 2y + 6$ both hold.` },
        { id: 'wrong-z', label: `$\\vec r(t) = ${TI.wrongZ.tex}$ parametrizes $C$`, why: 'The plane says $z = 2y + 6$: the $+6$ is missing.' },
        { id: 'wrong-r', label: `$\\vec r(t) = ${TI.wrongR.tex}$ parametrizes $C$`, why: `The radius is $\\sqrt{${TI_R2}} = ${texNum(Math.sqrt(TI_R2))}$, not $${TI_R2}$.` },
      ],
      hint: 'Substitute $z = 2y + 6$ into the first equation and simplify.',
      solution: [
        'Substitute $z = 2y + 6$: $x^2 + (2y + 6)^2 = 3(y + 4)^2$, that is $x^2 + 4y^2 + 24y + 36 = 3y^2 + 24y + 48$.',
        `Everything with $y$ cancels except $y^2$: $x^2 + y^2 = ${TI_R2}$. The shadow is a circle of radius $${texNum(Math.sqrt(TI_R2))}$.`,
        `Parametrize the shadow, $x = ${TI.param.parts[0]}$, $y = ${TI.param.parts[1]}$, and lift with the plane: $z = 2y + 6 = ${TI.param.parts[2]}$.`,
      ],
    },

    // 9
    {
      id: 'cone-plane',
      title: "When the shadow isn't a circle",
      scene(s) {
        const sp = s.space3d({ x: 690, y: 300, size: 340, range: [[-3, 3], [-3, 3], [0, 3.6]], floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const cone = sp.surface(CONE, { domain: { disk: CONE_R }, color: C.blue, opacity: 0.38, mesh: 8, res: 28, visible: false });
        const pl = sp.surface(PL3, { domain: [-3, 3, -1, 2.6], color: C.red, opacity: 0.3, mesh: 6, res: 12, visible: false });
        const cv = sp.curve(I3_SHADOW, { t: [-I3_T, I3_T], color: C.green, width: 5.5, visible: false });
        const rows = [
          [`\\col{blue}{${CONE.tex}} = \\col{red}{${PL3.tex}}`, 32],
          ['x^2 + y^2 = 1 + 2y + y^2', 30],
          [`y = ${SHADOW3.tex}`, 32],
          [`\\col{green}{\\vec r(t) = \\big\\langle ${I3.parts.join(',\\ ')} \\big\\rangle}`, 30],
          [`z = ${I3.parts[2]} > 0\\ \\col{green}{\\checkmark}`, 30],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [80, 150, 225, 330, 425][i], size, visible: false }));
        return { sp, cone, pl, cv, rows };
      },
      steps: [
        {
          say: 'The upper cone $z = \\sqrt{x^2 + y^2}${z equals root x squared plus y squared} and the plane $z = 1 + y${z equals one plus y}. Set them equal and square both sides: the $y^2${y squared} terms cancel, leaving $y = \\frac{x^2 - 1}{2}${y equals x squared minus one, over two}. This shadow is a parabola.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.cone.grow(), o.pl.grow({ delay: 400 }), o.rows[0].write());
            await o.rows[1].write();
            await o.rows[2].write();
            await s.all(o.cone.setOpacity(0.15), o.pl.setOpacity(0.12), o.cv.draw({ duration: 1300 }));
          },
        },
        {
          say: 'No circle this time, so let x be the parameter: $x = t${x equals t}. Then y comes from the shadow, and z from the plane: $z = 1 + y = \\frac{t^2 + 1}{2}${z equals one plus y, which is t squared plus one, over two}.',
          do: async (s, o) => {
            await o.rows[3].write({ duration: 1200 });
            await s.all(o.cv.setFn(I3, { duration: 1800 }), o.cone.setOpacity(0.38), o.pl.setOpacity(0.3));
          },
        },
        {
          say: 'One check. Squaring can sneak in points of the lower cone, where z is negative. Here z is always positive, so every point is on the upper cone and nothing extra came in.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // 10
    {
      id: 'mistake-swap',
      title: 'The trap: the wrong pairing',
      scene(s) {
        const p = s.plane({ x: 710, y: 300, width: 390, range: [-1.6, 1.6, -1.6, 1.6], step: 0.5, labels: false, names: ['x', 'y'], visible: false });
        const circ = p.parametric(CIRC, { t: [0, TAU], color: C.blue, width: 5, visible: false });
        const eight = p.parametric(EIGHT, { t: [0, TAU], color: C.yellow, width: 5, visible: false });
        const m = p.mover(eight, { t: 0, velocity: false, trail: true, color: C.yellow, visible: false });
        const pt = p.point(TRAP_P, { color: C.yellow, visible: false });
        const ptLab = p.label(TRAP_P, TRAP_TEX, { size: 28, color: C.yellow, anchor: 'above right', offset: [2, 0], visible: false });
        const square = p.polygon([[-1, -1], [1, -1], [1, 1], [-1, 1]], { color: C.yellow, visible: false });
        const rows = [
          ['\\col{blue}{\\cos^2 t + \\sin^2 t = 1}', 32],
          [`\\col{yellow}{${EIGHT.tex}}`, 32],
          [`t = \\frac{\\pi}{4}:\\ \\ x^2 + y^2 = ${texNum(TRAP_R2)} \\ne 1`, 30],
          ['\\col{yellow}{\\langle \\cos u, \\sin v\\rangle}:\\ \\text{a square}', 30],
          ['\\text{same angle in both!}', 32],
        ].map(([t, size], i) => s.tex(t, { ...L, y: [90, 180, 240, 360, 470][i], size, visible: false }));
        return { p, circ, eight, m, pt, ptLab, square, rows };
      },
      steps: [
        {
          say: "Here's the trap: the cosine and the sine must share the same angle. With the same t, $\\cos^2 t + \\sin^2 t = 1${cosine squared t plus sine squared t equals one}, and that is the circle.",
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await s.all(o.circ.draw(), o.rows[0].write());
          },
        },
        {
          say: 'Change the angle in one of them, $\\langle \\cos t, \\sin 2t\\rangle${cosine t, sine two t}, and you leave the circle at once. At t equals pi over four, $x^2 + y^2${x squared plus y squared} is three halves. The curve is a figure eight.',
          do: async (s, o) => {
            o.eight.show();
            await s.all(o.rows[1].write(), o.m.draw());
            await o.m.moveT(TRAP_T, { duration: 1100 });
            await s.all(o.pt.draw(), o.ptLab.draw(), o.rows[2].write());
            await o.m.moveT(TAU, { duration: 2600 });
          },
        },
        {
          say: 'The exam version: $\\langle \\cos u, \\sin v\\rangle${cosine u, sine v} with two different letters. Now x and y are independent, and they fill a whole square. Same angle in both, always.',
          do: async (s, o) => {
            await s.all(o.eight.animate({ opacity: 0.3 }), o.m.fadeOut(), o.pt.fadeOut(), o.ptLab.fadeOut(), o.rows[3].write());
            await o.square.draw();
            await o.rows[4].write();
          },
        },
      ],
    },

    // 11
    {
      id: 'wo-ellipse',
      kind: 'workout',
      title: 'Work it out',
      say: 'Now an ellipse with a prescribed start and direction. Find the semi-axes first.',
      ...WO,
      generate(rand) {
        const a = rand.int(1, 6);
        let b = rand.int(1, 5);
        if (b >= a) b += 1;
        return ellipseItem({ h: rand.int(-4, 4), k: rand.int(-4, 4), a, b, cw: rand.int(0, 1) === 1 });
      },
    },

    // 12
    {
      id: 'fill-intersect',
      kind: 'blanks',
      title: 'Fill in the blank',
      say: 'Same method, one more time: shadow first, then lift.',
      prompt: 'The curve where the cylinder $x^2 + y^2 = 9$ meets the plane $z = x + y$, with $x = 3\\cos t$ and the shadow traced counterclockwise seen from above ($y$ increasing at $t = 0$). Enter $\\vec r(t)$ as `<x(t), y(t), z(t)>`.',
      lines: [
        ['\\vec r(t) = ', { id: 'r', answer: { type: 'vector', value: FI.texts, vars: T }, hint: 'The cylinder fixes $x$ and $y$ on a circle of radius 3; the plane gives $z$.' }],
      ],
      solution: [
        'The cylinder says $(x, y)$ moves on the circle of radius $3$: $x = 3\\cos t$, $y = 3\\sin t$.',
        `The plane gives $z = x + y = ${FI.parts[2]}$. So $\\vec r(t) = ${FI.tex}$, $0 \\le t \\le 2\\pi$.`,
      ],
    },

    // 13
    {
      id: 'cp-param',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: what is the difference between a curve and a parametrization of it?',
      prompt: 'What is the difference between a curve and a parametrization of it? Use an example.',
      points: [
        'The curve is a set of points (an image): what you see drawn.',
        'A parametrization is a function $\\vec r(t)$ whose image is that set: a schedule for visiting it.',
        'Many parametrizations give the same curve: they can differ in speed, starting point and direction (e.g. $\\langle\\cos t, \\sin t\\rangle$, $\\langle\\cos 2t, \\sin 2t\\rangle$, $\\langle\\sin t, \\cos t\\rangle$).',
        'Direction and starting point matter later, for line integrals and orientation.',
      ],
    },

    // 14
    {
      id: 'summary-curves',
      title: 'What you have now',
      scene(s) {
        const p = s.plane({ x: 250, y: 255, width: 380, height: 300, range: [-1.6, 5.8, -3.8, 2], labels: false, names: ['x', 'y'], visible: false });
        const e = p.parametric(ELL_CW, { t: [0, TAU], color: C.blue, width: 5, arrows: 3, visible: false });
        const start = p.point(EL_START, { color: C.ink, visible: false });
        const sp = s.space3d({ x: 690, y: 235, size: 290, range: [[-2.6, 2.6], [-2.6, 2.6], [0, 5.8]], floor: true, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const o = cylinderScene(sp);
        const caps = [
          ['any start, any direction', 250, 400],
          ['intersections: shadow, then lift', 690, 440],
        ].map(([t, x, width]) => s.text(t, { x, y: 500, size: 30, width, visible: false }));
        const next = s.text('Next: calculus on curves', { x: 480, y: 555, size: 30, color: C.muted, visible: false });
        return { p, e, start, sp, ...o, caps, next };
      },
      steps: [
        {
          say: 'You can parametrize circles and ellipses with any start and direction you are asked for, and lines and graphs too.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 600 }), o.caps[0].fadeIn());
            await s.all(o.e.draw({ duration: 1500 }), o.start.draw({ delay: 400 }));
          },
        },
        {
          say: 'And where two surfaces meet: substitute, recognize the shadow, parametrize it, and lift it with either surface. Next: calculus on curves.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.caps[1].fadeIn(), o.cyl.grow({ along: 'u' }), o.pl.grow({ delay: 300 }));
            await o.cv.draw({ duration: 1500 });
            await s.all(o.next.fadeIn(), o.sp.orbit(50, 4000));
          },
        },
      ],
    },
  ],
};
