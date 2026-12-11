/**
 * Lecture 11 · Polar and cylindrical coordinates (Workbook 2.3). Design: calc3/PLAN.md § 11.
 * Every point, angle and key below is computed (atan2 with the quadrant fixed, the conversion formulas) and every
 * curve or surface identity the narration claims is checked at sample points when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { linspace, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const PI = Math.PI;
const TAU = 2 * PI;
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`polar-cylindrical.js: ${what}`);
}
/** A typed key, checked against the computed value. */
function keyed(text, value, what) {
  assert(close(compile(text)(), value), `${what}: ${text} ≠ ${value}`);
  return text;
}
/** A multiple of π as typed text ('5pi/6', 'pi', '0'). */
function piText(x) {
  for (let q = 1; q <= 24; q++) {
    const p = Math.round((x / PI) * q);
    if (Math.abs((p / q) * PI - x) < 1e-9) {
      if (p === 0) return '0';
      const top = p === 1 ? 'pi' : p === -1 ? '-pi' : `${p}pi`;
      return q === 1 ? top : `${top}/${q}`;
    }
  }
  throw new Error(`polar-cylindrical.js: ${x} is not a simple multiple of π`);
}
/** Polar coordinates with r ≥ 0 and 0 ≤ θ < 2π. */
function toPolar(x, y) {
  const t = Math.atan2(y, x);
  return [Math.hypot(x, y), t < 0 ? t + TAU : t];
}
const n = texNum;
const THETAS = linspace(0.1, 3, 9);
const L = { anchor: [0, 0.5] }; // left-anchored rows
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beat 1: the point (2, π/3). */
const P1 = [2, PI / 3];
const XY1 = [P1[0] * Math.cos(P1[1]), P1[0] * Math.sin(P1[1])]; // (1, √3)
assert(close(XY1[0], 1) && close(XY1[1], Math.sqrt(3)), 'beat 1 point');

/** Beat 2: (−1, −1) and the arctan trap. */
const Q2 = [-1, -1];
const [R2, T2] = toPolar(...Q2); // √2, 5π/4
const ATAN2 = Math.atan(Q2[1] / Q2[0]); // π/4: the calculator's answer, quadrant I
assert(close(T2, ATAN2 + PI) && close(R2, Math.SQRT2), 'beat 2 quadrant');

/** Beat 3: (−√3, 1). */
const Q3 = [-Math.sqrt(3), 1];
const [R3, T3] = toPolar(...Q3);
const KEY3 = [keyed(String(Math.round(R3)), R3, 'try-polar r'), keyed(piText(T3), T3, 'try-polar θ')];
const ATAN3 = Math.atan(Q3[1] / Q3[0]); // −π/6: the trap

/** Beat 4: r = 2 cos θ and r = 4 sin θ are circles. */
const CIRC_A = (t) => 2 * Math.cos(t);
const CIRC_B = (t) => 4 * Math.sin(t);
for (const t of THETAS) {
  const [xa, ya] = [CIRC_A(t) * Math.cos(t), CIRC_A(t) * Math.sin(t)];
  assert(close((xa - 1) ** 2 + ya ** 2, 1), 'r = 2cos θ is (x − 1)² + y² = 1');
  const [xb, yb] = [CIRC_B(t) * Math.cos(t), CIRC_B(t) * Math.sin(t)];
  assert(close(xb ** 2 + (yb - 2) ** 2, 4), 'r = 4sin θ is x² + (y − 2)² = 4');
}

/** Beat 5: x² + y² = 6y ⇔ r = 6 sin θ; r = 3 sec θ ⇔ x = 3. */
const KEY5R = '6sin(theta)';
const KEY5X = '3';
{
  const r = compile(KEY5R, ['theta']);
  for (const t of THETAS) {
    const [x, y] = [r(t) * Math.cos(t), r(t) * Math.sin(t)];
    assert(close(x * x + y * y, 6 * y), 'fill r = 6 sin θ');
    if (Math.abs(Math.cos(t)) > 0.1) assert(close((3 / Math.cos(t)) * Math.cos(t), Number(KEY5X)), 'fill x = 3');
  }
}

/** Beat 6: the cylindrical point (2, π/6, 3). */
const P6 = [2, PI / 6, 3];
const XYZ6 = [P6[0] * Math.cos(P6[1]), P6[0] * Math.sin(P6[1]), P6[2]];
assert(close(XYZ6[0], Math.sqrt(3)) && close(XYZ6[1], 1), 'beat 6 point');

/** Beat 7: the coordinate surfaces. */
const CYL_R = 3;
const HP_T = PI / 3;
const SPH_R2 = 25;
const SPH_R = Math.sqrt(SPH_R2);

/** Beat 8: xy²z in cylindrical coordinates. */
for (const t of THETAS) {
  const [r, z] = [1.3, -0.7];
  const [x, y] = [r * Math.cos(t), r * Math.sin(t)];
  assert(close(x * y * y * z, r ** 3 * Math.cos(t) * Math.sin(t) ** 2 * z), 'xy²z in cylindrical');
  assert(close(x * x + y * y + z * z, r * r + z * z), 'r² + z² = ρ²');
}

/** Beat 9: the point with r = −2 at θ = π/3 lands in the opposite half. */
const NEG = [-2, PI / 3];
const NEG_XY = [NEG[0] * Math.cos(NEG[1]), NEG[0] * Math.sin(NEG[1])];
assert(NEG_XY[0] < 0 && NEG_XY[1] < 0, 'negative r points backwards');

/** Beat 10: the workout point (4, 3π/4, −1) and x² + y² = 4z. */
const P10 = [4, (3 * PI) / 4, -1];
const XYZ10 = [P10[0] * Math.cos(P10[1]), P10[0] * Math.sin(P10[1]), P10[2]];
const KEY10 = [keyed('-2sqrt(2)', XYZ10[0], 'wo x'), keyed('2sqrt(2)', XYZ10[1], 'wo y'), keyed(String(P10[2]), XYZ10[2], 'wo z')];

// ---------------------------------------------------------------- scene builders

/** The beat-1 plane (also the summary's first panel). */
function polarPlane(s, opts) {
  return s.plane({ range: [-1.2, 3.2, -1.2, 3.2], grid: false, labels: false, names: ['x', 'y'], ...opts });
}
/** A segment in a plane as a parametric curve (it draws from a to b). */
const seg = (p, a, b, opts) => p.parametric((t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], { t: [0, 1], ...opts });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'polar-cylindrical',
  title: 'Polar and cylindrical coordinates',
  goals: [
    'Convert points between Cartesian and polar coordinates ($x = r\\cos\\theta$, $y = r\\sin\\theta$, $r^2 = x^2 + y^2$, $\\tan\\theta = y/x$), choosing $\\theta$ in the right quadrant',
    'Convert curves both ways ($r = 2\\cos\\theta$ is a circle) and graph simple polar curves',
    'Use cylindrical coordinates $(r, \\theta, z)$: convert points, surfaces ($r = 3$, $\\theta = \\pi/3$, $z = r^2$, $r^2 + z^2 = 25$) and functions',
  ],
  beats: [
    // 1
    {
      id: 'polar-point',
      title: 'Distance and direction',
      scene(s) {
        const p = polarPlane(s, { x: 745, y: 300, width: 340, visible: false });
        const grid = p.polarGrid({ rMax: 3, rStep: 1, thetaStep: PI / 6, visible: false });
        const pt = p.polarPoint(P1, { visible: false });
        const legX = seg(p, [0, 0], [XY1[0], 0], { color: C.orange, width: 5, label: 'x', labelAt: 0.5, visible: false });
        const legY = seg(p, [XY1[0], 0], XY1, { color: C.teal, width: 5, visible: false });
        const yTag = p.label([XY1[0], XY1[1] / 2], 'y', { size: 32, color: C.teal, anchor: 'right', visible: false });
        const tag = p.label(XY1, `(${n(XY1[0])}, ${n(XY1[1])})`, { size: 32, color: C.green, anchor: 'right', offset: [14, 0], visible: false });
        const hero = s.tex(`(r, \\theta) = \\left(${n(P1[0])}, ${n(P1[1])}\\right)`, { ...L, x: 45, y: 80, size: 44, visible: false });
        const card = s.defCard({
          x: 295,
          y: 250,
          width: 510,
          title: 'Polar coordinates',
          tex: '\\begin{aligned} x &= r\\cos\\theta & r^2 &= x^2 + y^2 \\\\ y &= r\\sin\\theta & \\tan\\theta &= \\frac{y}{x} \\end{aligned}',
          visible: false,
        });
        const rows = [
          `x = ${n(P1[0])}\\cos ${n(P1[1])} = \\col{orange}{${n(XY1[0])}}`,
          `y = ${n(P1[0])}\\sin ${n(P1[1])} = \\col{teal}{${n(XY1[1])}}`,
        ].map((t, i) => s.tex(t, { ...L, x: 45, y: 415 + 92 * i, size: 36, visible: false }));
        return { p, grid, pt, legX, legY, yTag, tag, hero, card, rows };
      },
      steps: [
        {
          say: 'Polar coordinates say how far and which way: the distance $r${r} from the origin, and the angle $\\theta${theta} turned from the positive x-axis.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.grid.draw({ duration: 900 });
            await o.pt.draw({ duration: 1800 });
          },
        },
        {
          say: 'To get back to x and y, read the legs of the right triangle: $x = r\\cos\\theta${x equals r cos theta}, and $y = r\\sin\\theta${y equals r sine theta}. Going the other way, $r^2 = x^2 + y^2${r squared equals x squared plus y squared}.',
          do: async (s, o) => {
            await s.all(o.legX.draw({ duration: 900 }), o.legY.draw({ duration: 900, delay: 700 }), o.yTag.draw({ delay: 1300 }));
            await o.card.reveal();
          },
        },
        {
          say: 'For the point two, pi over three: two times cos of pi over three is one, and two times sine of pi over three is root three. So the point is one, root three.',
          do: async (s, o) => {
            await o.rows[0].write();
            await o.rows[1].write();
            await s.all(o.grid.fadeOut(), o.tag.draw());
          },
        },
      ],
    },

    // 2
    {
      id: 'quadrant-trap',
      title: 'Back to polar, and the quadrant trap',
      scene(s) {
        const p = s.plane({ x: 735, y: 300, width: 360, range: [-1.8, 1.8, -1.8, 1.8], grid: false, labels: false, names: ['x', 'y'], visible: false });
        const grid = p.polarGrid({ rMax: 1, rStep: 1, thetaStep: PI / 4, visible: false });
        const dot = p.point(Q2, { color: C.blue, visible: false });
        const tag = p.label(Q2, `(${n(Q2[0])}, ${n(Q2[1])})`, { size: 32, color: C.blue, anchor: 'below', offset: [0, 6], visible: false });
        const bad = p.polarPoint([R2, ATAN2], { color: C.yellow, arcColor: C.yellow, labels: false, visible: false });
        const good = p.polarPoint([R2, T2], { color: C.green, arcColor: C.green, rLabel: null, visible: false });
        const rows = [
          `r = \\sqrt{(${n(Q2[0])})^2 + (${n(Q2[1])})^2} = ${n(R2)}`,
          `\\arctan\\frac{y}{x} = \\arctan ${n(Q2[1] / Q2[0])} = \\col{yellow}{${n(ATAN2)}}`,
          `\\theta = ${n(ATAN2)} + \\pi = \\col{green}{${n(T2)}}`,
        ].map((t, i) => s.tex(t, { ...L, x: 45, y: 130 + 110 * i, size: 34, visible: false }));
        const look = s.text('Always look at the picture.', { ...L, x: 45, y: 500, size: 32, color: C.green, visible: false });
        return { p, grid, dot, tag, bad, good, rows, look };
      },
      steps: [
        {
          say: 'Now the other way. Take the point minus one, minus one. The distance is easy: $r = \\sqrt{x^2 + y^2}${r equals root x squared plus y squared}, which is root two.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.grid.draw({ duration: 900 }));
            await s.all(o.dot.draw(), o.tag.draw());
            await o.rows[0].write();
          },
        },
        {
          say: "Here's the trap. Arctan of y over x is arctan of one, which is pi over four. But pi over four points into the first quadrant, and our point is in the third.",
          do: async (s, o) => {
            await o.rows[1].write();
            await o.bad.draw({ duration: 1400 });
            await s.strike(o.rows[1], { color: 'yellow' });
            await o.bad.fadeOut();
          },
        },
        {
          say: 'Arctan only ever answers between minus pi over two and pi over two. Add pi to turn around: five pi over four. Always look at the picture.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.good.draw({ duration: 1800 });
            await o.look.fadeIn();
          },
        },
      ],
    },

    // 3
    {
      id: 'try-polar',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Find the polar coordinates of this point, and watch the quadrant.',
      prompt: 'Find polar coordinates $(r, \\theta)$ of the point $(-\\sqrt{3}, 1)$ with $r > 0$ and $0 \\le \\theta < 2\\pi$. Enter them as `r, theta` (exact: `pi` and `sqrt` work).',
      figure(s) {
        const p = s.plane({ x: 480, y: 320, width: 800, height: 480, range: [-2.8, 1.2, -0.6, 1.8], grid: false, labels: false, names: ['x', 'y'] });
        p.point(Q3, { color: C.blue, r: 14 });
        p.label(Q3, `(${n(Q3[0])}, ${n(Q3[1])})`, { size: 64, color: C.blue, anchor: 'above' });
      },
      answer: { type: 'point', value: KEY3 },
      hint: 'The point is in quadrant II. What angle does $\\arctan(y/x)$ give, and where does that point?',
      solution: [
        `$r = \\sqrt{3 + 1} = ${n(R3)}$.`,
        `$\\tan\\theta = \\dfrac{1}{-\\sqrt{3}}$, and $\\arctan\\left(-\\tfrac{1}{\\sqrt{3}}\\right) = ${n(ATAN3)}$: that ray points into quadrant IV, but the point is in quadrant II (x negative, y positive).`,
        `Add $\\pi$: $\\theta = ${n(ATAN3)} + \\pi = ${n(T3)}$. So $(r, \\theta) = (${n(R3)}, ${n(T3)})$.`,
        `Check: $${n(R3)}\\cos ${n(T3)} = -\\sqrt{3}$ and $${n(R3)}\\sin ${n(T3)} = 1$.`,
      ],
    },

    // 4
    {
      id: 'polar-curves',
      title: 'Curves in polar',
      scene(s) {
        const p = s.plane({ x: 715, y: 300, width: 390, range: [-2.6, 3, -1.6, 4.9], grid: false, labels: false, names: ['x', 'y'], visible: false });
        const grid = p.polarGrid({ rMax: 4, rStep: 1, thetaStep: PI / 6, visible: false });
        const a = p.polarCurve(CIRC_A, { theta: [0, PI], color: C.blue, width: 5, visible: false });
        const b = p.polarCurve(CIRC_B, { theta: [0, PI], color: C.red, width: 5, visible: false });
        const ca = p.point([1, 0], { color: C.blue, r: 7, visible: false });
        const cb = p.point([0, 2], { color: C.red, r: 7, visible: false });
        const hero = s.tex('r = \\col{blue}{2\\cos\\theta}', { ...L, x: 45, y: 80, size: 44, visible: false });
        const rows = [
          'r^2 = 2r\\cos\\theta',
          'x^2 + y^2 = 2x',
          '\\col{green}{(x - 1)^2 + y^2 = 1}',
        ].map((t, i) => s.tex(t, { ...L, x: 45, y: 170 + 68 * i, size: 36, visible: false }));
        const why = s.text('multiply by r', { ...L, x: 300, y: 170, size: 30, color: C.muted, visible: false });
        const sine = [
          '\\col{red}{r = 4\\sin\\theta} \\;\\Longrightarrow\\; x^2 + y^2 = 4y',
          '\\col{green}{x^2 + (y - 2)^2 = 4}',
        ].map((t, i) => s.tex(t, { ...L, x: 45, y: 420 + 70 * i, size: 30, visible: false }));
        return { p, grid, a, b, ca, cb, hero, rows, why, sine };
      },
      steps: [
        {
          say: 'Sweep the angle and plot the distance. For $r = 2\\cos\\theta${r equals two cos theta}, the point starts at two on the x-axis, swings up, and comes back through the origin at pi over two. Past that, cosine is negative, so r is negative: the point lands behind the ray and traces the lower half, closing a circle.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.grid.draw({ duration: 900 }), o.hero.write());
            await o.a.sweep({ duration: 4200 });
            o.a.hideRay();
          },
        },
        {
          say: 'To prove it, multiply by $r${r}: $r^2 = 2r\\cos\\theta${r squared equals two r cos theta}. That is $x^2 + y^2 = 2x${x squared plus y squared equals two x}, and completing the square gives the circle of radius one centered at one, zero.',
          do: async (s, o) => {
            await s.all(o.rows[0].write(), o.why.fadeIn());
            await o.rows[1].write();
            await o.rows[2].write();
            await o.ca.draw();
          },
        },
        {
          say: 'The sine version sits above the origin. $r = 4\\sin\\theta${r equals four sine theta} becomes $x^2 + y^2 = 4y${x squared plus y squared equals four y}, and completing the square gives $x^2 + (y - 2)^2 = 4${x squared plus y minus two squared equals four}: the circle of radius two centered at zero, two.',
          do: async (s, o) => {
            await o.sine[0].write();
            await o.b.sweep({ duration: 3600 });
            o.b.hideRay();
            await s.all(o.sine[1].write(), o.cb.draw());
          },
        },
      ],
    },

    // 5
    {
      id: 'fill-polar-convert',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Convert both ways. Substitute, then simplify.',
      prompt: 'Convert each curve. Type $\\theta$ as `theta`.',
      lines: [
        ['x^2 + y^2 = 6y \\;\\Longrightarrow\\; r =', { id: 'r', answer: { type: 'expr', value: KEY5R, vars: ['theta'] }, hint: 'Replace $x^2 + y^2$ by $r^2$ and $y$ by $r\\sin\\theta$, then divide by $r$.' }],
        ['r = 3\\sec\\theta \\;\\Longrightarrow\\; x =', { id: 'x', answer: { type: 'number', value: KEY5X }, hint: '$\\sec\\theta = 1/\\cos\\theta$: multiply both sides by $\\cos\\theta$.' }],
      ],
      solution: [
        '$x^2 + y^2 = 6y$ becomes $r^2 = 6r\\sin\\theta$, so $r = 6\\sin\\theta$ (dividing by $r$ loses only the origin, which $r = 6\\sin\\theta$ still reaches at $\\theta = 0$). It is the circle of radius 3 centered at $(0, 3)$.',
        '$r = 3\\sec\\theta$ means $r\\cos\\theta = 3$, that is $x = 3$: a vertical line.',
      ],
    },

    // 6
    {
      id: 'cylindrical',
      title: 'Cylindrical: polar plus height',
      scene(s) {
        const sp = s.space3d({ x: 685, y: 280, size: 330, range: [[-1, 3], [-1, 3], [0, 3.6]], floor: true, yaw: 45, pitch: 24, visible: false });
        const cc = sp.cylCoords(P6, { arc: 0.2, visible: false });
        const tag = sp.label3d(XYZ6, `(${n(XYZ6[0])}, ${n(XYZ6[1])}, ${n(XYZ6[2])})`, { color: C.green, size: 32, anchor: 'right', backing: true, visible: false });
        const card = s.defCard({
          x: 250,
          y: 175,
          width: 420,
          title: 'Cylindrical coordinates',
          tex: '\\begin{aligned} x &= r\\cos\\theta \\\\ y &= r\\sin\\theta \\\\ z &= z \\end{aligned}',
          visible: false,
        });
        const hero = s.tex(`(r, \\theta, z) = (${n(P6[0])}, ${n(P6[1])}, ${n(P6[2])})`, { x: 250, y: 375, size: 34, visible: false });
        const res = s.tex(`(x, y, z) = \\col{green}{(${n(XYZ6[0])}, ${n(XYZ6[1])}, ${n(XYZ6[2])})}`, { x: 250, y: 455, size: 34, visible: false });
        return { sp, cc, tag, card, hero, res };
      },
      steps: [
        {
          say: 'Cylindrical coordinates are polar coordinates with a height. Use $r${r} and $\\theta${theta} for x and y, exactly as in the plane, and keep $z${z}.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.card.reveal();
          },
        },
        {
          say: 'The point two, pi over six, three: walk out two along the floor at angle pi over six, then climb three. In x, y, z it is root three, one, three.',
          do: async (s, o) => {
            await o.hero.write();
            await o.cc.draw({ duration: 2600 });
            await s.all(o.res.write(), o.tag.fadeIn());
            await o.sp.orbit(-35, 4500);
          },
        },
      ],
    },

    // 7
    {
      id: 'cyl-surfaces',
      title: 'Simple equations, round surfaces',
      scene(s) {
        const R = 5.4;
        const sp = s.space3d({ x: 665, y: 300, size: 430, range: [[-R, R], [-R, R], [-R, R]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const cyl = sp.parametric(P.cylinder({ r: CYL_R, h: [-4, 4] }), { color: C.blue, opacity: 0.6, mesh: [12, 4], res: [32, 6], visible: false });
        const hp = sp.parametric(P.halfPlane({ theta: HP_T, r: 5, h: [-4, 4] }), { color: C.blue, opacity: 0.6, mesh: 5, visible: false });
        const hpDir = [Math.cos(HP_T), Math.sin(HP_T), 0];
        const hpRay = sp.segment([0, 0, 0], hpDir.map((c) => 5 * c), { color: C.orange, width: 5, visible: false });
        const hpArc = sp.angleArc([1, 0, 0], hpDir, { r: 1.6, label: '\\theta', color: C.green, visible: false });
        const par = sp.parametric(P.paraboloid({ a: 1, h: 5 }), { color: C.blue, opacity: 0.6, mesh: [12, 5], res: [32, 12], visible: false });
        const cone = sp.parametric(P.cone({ k: 1, h: [0, 5] }), { color: C.red, opacity: 0.55, mesh: [12, 5], res: [32, 10], visible: false });
        const sph = sp.parametric(P.sphere({ r: SPH_R }), { color: C.blue, opacity: 0.6, mesh: [12, 6], res: [32, 18], visible: false });
        const rows = [
          [`r = ${CYL_R}`, 'cylinder'],
          [`\\theta = ${n(HP_T)}`, 'half-plane'],
          ['z = r^2', 'paraboloid'],
          ['\\col{red}{z = r}', 'cone'],
          [`r^2 + z^2 = ${SPH_R2}`, 'sphere'],
        ].map(([eq, name], i) => s.tex(`${eq}:\\ \\text{${name}}`, { ...L, x: 45, y: 110 + 85 * i, size: 36, visible: false }));
        const xyz = s.tex(`\\Longleftrightarrow\\ x^2 + y^2 + z^2 = ${SPH_R2}`, { ...L, x: 75, y: 510, size: 32, color: C.green, visible: false });
        return { sp, cyl, hp, hpRay, hpArc, par, cone, sph, rows, xyz };
      },
      steps: [
        {
          say: 'In cylindrical coordinates simple equations make round surfaces. $r = 3${r equals three} says every point is three from the z-axis, at any angle and any height: a cylinder.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.cyl.grow({ along: 'u', duration: 1600 });
          },
        },
        {
          say: 'Fix the angle instead, $\\theta = \\frac{\\pi}{3}${theta equals pi over three}: every distance and every height, but one direction. With $r \\ge 0${r at least zero}, that is a half-plane hinged on the z-axis.',
          do: async (s, o) => {
            await s.all(o.cyl.fadeOut(), o.rows[1].write());
            await s.all(o.sp.rotate(-10, 28, { duration: 1300 }), o.hpRay.draw({ duration: 900 }), o.hpArc.fadeIn({ delay: 500 }));
            await o.hp.grow({ duration: 1200 });
          },
        },
        {
          say: 'Height equal to $r^2${r squared} is the paraboloid, and height equal to $r${r} is a cone: the height grows linearly with the distance from the axis.',
          do: async (s, o) => {
            await s.all(o.hp.fadeOut(), o.hpRay.fadeOut(), o.hpArc.fadeOut(), o.sp.rotate(...CAM, { duration: 1200 }), o.rows[2].write());
            await o.par.grow({ along: 'v', duration: 1300 });
            await o.rows[3].write();
            await o.cone.grow({ along: 'v', duration: 1300 });
          },
        },
        {
          say: 'And $r^2 + z^2 = 25${r squared plus z squared equals twenty-five} is not a cylinder. Since $r^2 = x^2 + y^2${r squared is x squared plus y squared}, it says $x^2 + y^2 + z^2 = 25${x squared plus y squared plus z squared equals twenty-five}: a sphere of radius five.',
          do: async (s, o) => {
            await s.all(o.par.fadeOut(), o.cone.fadeOut(), o.rows[4].write());
            await o.xyz.write();
            await o.sph.grow({ along: 'v', duration: 1600 });
            await o.sp.orbit(50, 4500);
          },
        },
      ],
    },

    // 8
    {
      id: 'try-cyl-surface',
      kind: 'try',
      title: 'Your turn',
      say: 'Select all the true statements. Some of these are traps.',
      prompt: 'Select **ALL** true statements (cylindrical coordinates, $r \\ge 0$).',
      answer: { type: 'multi', value: ['a', 'c'] },
      choices: [
        { id: 'a', label: '$z = r$ is a cone', why: 'True: the height equals the distance from the z-axis, so every horizontal slice is a circle of radius $z$.' },
        { id: 'b', label: '$r^2 + z^2 = 9$ is a cylinder', why: "It's $x^2 + y^2 + z^2 = 9$: a sphere of radius 3. A cylinder would leave $z$ out." },
        { id: 'c', label: 'In cylindrical coordinates $xy^2z = r^3\\cos\\theta\\sin^2\\theta\\, z$', why: 'True: $x\\,y^2 = (r\\cos\\theta)(r\\sin\\theta)^2 = r^3\\cos\\theta\\sin^2\\theta$, and $z$ stays $z$.' },
        { id: 'd', label: '$\\theta = \\pi/4$ is the whole plane $y = x$', why: 'With $r \\ge 0$ only the half with $x \\ge 0$: a half-plane.' },
      ],
      hint: 'Rewrite each one in x, y, z: $r^2 = x^2 + y^2$, $x = r\\cos\\theta$, $y = r\\sin\\theta$.',
      solution: [
        '**(a)** $z = r$ is $z = \\sqrt{x^2 + y^2}$: the cone opening up. True.',
        '**(b)** $r^2 + z^2 = 9$ is $x^2 + y^2 + z^2 = 9$: a sphere, not a cylinder.',
        '**(c)** Substitute: $xy^2z = r\\cos\\theta\\,(r\\sin\\theta)^2 z = r^3\\cos\\theta\\sin^2\\theta\\,z$. True.',
        '**(d)** With $r \\ge 0$, $\\theta = \\pi/4$ is only the half of the plane $y = x$ where $x \\ge 0$.',
      ],
    },

    // 9
    {
      id: 'mistake-negative-r',
      title: 'The trap: forgetting what r ≥ 0 means',
      scene(s) {
        const mk = (x) => s.space3d({ x, y: 300, size: 300, range: 3, aspect: 'cube', ticks: 0, floor: true, yaw: -20, pitch: 24, visible: false });
        const a = mk(245);
        const b = mk(715);
        const half = a.parametric(P.halfPlane({ theta: HP_T, r: 2.8, h: [-2.5, 2.5] }), { color: C.blue, opacity: 0.6, mesh: 4, visible: false });
        const full = b.parametric(P.halfPlane({ theta: HP_T, r: 2.8, h: [-2.5, 2.5] }), { color: C.blue, opacity: 0.6, mesh: 4, visible: false });
        const other = b.parametric(P.halfPlane({ theta: HP_T, r: 2.8, h: [-2.5, 2.5] }), { u: [-2.8, 0], color: C.yellow, opacity: 0.55, mesh: 4, along: '-u', visible: false });
        const dot = b.point([NEG_XY[0], NEG_XY[1], 0], { color: C.yellow, r: 8, visible: false });
        const dotTag = b.label3d([NEG_XY[0], NEG_XY[1], 0], `r = ${n(NEG[0])}`, { color: C.yellow, size: 30, anchor: 'left', offset: [-20, 0], backing: true, visible: false });
        const tA = s.tex(`\\theta = ${n(HP_T)},\\ r \\ge 0`, { x: 245, y: 72, size: 32, visible: false });
        const tB = s.tex(`\\theta = ${n(HP_T)},\\ r \\text{ any sign}`, { x: 715, y: 72, size: 32, visible: false });
        const cA = s.text('a half-plane', { x: 245, y: 540, size: 30, color: C.green, visible: false });
        const cB = s.text('the whole plane', { x: 715, y: 540, size: 30, color: C.yellow, visible: false });
        return { a, b, half, full, other, dot, dotTag, tA, tB, cA, cB };
      },
      steps: [
        {
          say: "Here's the trap. With the usual convention $r \\ge 0${r at least zero}, a fixed angle gives only half a plane: you can walk out along the ray and up or down, but never behind the z-axis.",
          do: async (s, o) => {
            await s.all(o.a.draw(), o.tA.write());
            await o.half.grow({ duration: 1300 });
            await o.cA.fadeIn();
          },
        },
        {
          say: 'If negative $r${r} is allowed, a negative distance walks backwards through the axis: $r = -2${r equals minus two} at angle pi over three lands on the far side, in yellow. The other half joins in and you get the whole plane. So read the convention before you name the surface.',
          do: async (s, o) => {
            await s.all(o.b.draw(), o.tB.write());
            await o.full.grow({ duration: 1300 });
            await s.all(o.other.grow({ duration: 1300 }), o.dot.draw({ delay: 900 }), o.dotTag.fadeIn({ delay: 900 }));
            await o.cB.fadeIn();
            await s.all(o.a.orbit(40, 4000), o.b.orbit(40, 4000));
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-cyl',
      kind: 'workout',
      title: 'Work it out',
      say: 'Two conversions on paper: a surface into cylindrical coordinates, then a point out of them.',
      prompt: 'Convert $x^2 + y^2 = 4z$ to cylindrical coordinates and identify the surface. Then convert the point $(r, \\theta, z) = \\left(4, \\frac{3\\pi}{4}, -1\\right)$ to Cartesian coordinates and enter it as `(x, y, z)`.',
      answer: { type: 'point', value: KEY10 },
      hints: ['$x^2 + y^2 = r^2$, and $z$ stays $z$.', '$\\cos\\frac{3\\pi}{4} = -\\frac{\\sqrt{2}}{2}$ and $\\sin\\frac{3\\pi}{4} = \\frac{\\sqrt{2}}{2}$.'],
      solution: [
        'Replace $x^2 + y^2$ by $r^2$: $r^2 = 4z$, that is $z = \\tfrac{r^2}{4}$. The height grows like the square of the distance from the axis: a **paraboloid** opening up, with vertex at the origin.',
        `For the point: $x = 4\\cos\\frac{3\\pi}{4} = 4\\cdot\\left(-\\frac{\\sqrt{2}}{2}\\right) = ${n(XYZ10[0])}$, $y = 4\\sin\\frac{3\\pi}{4} = ${n(XYZ10[1])}$, $z = ${n(XYZ10[2])}$.`,
        `So the point is $(${n(XYZ10[0])}, ${n(XYZ10[1])}, ${n(XYZ10[2])})$. Check: $x^2 + y^2 = 8 + 8 = 16 = r^2$, and the point is in quadrant II, like $\\theta = \\frac{3\\pi}{4}$.`,
      ],
    },

    // 11
    {
      id: 'cp-cyl',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why does the same equation give a circle in one setting and a cylinder in the other?',
      prompt: 'Why is $r = 3$ a cylinder in cylindrical coordinates but a circle in polar coordinates?',
      points: [
        'In the plane, $r = 3$ fixes the distance from the origin: a circle of radius 3.',
        'In space, $r$ is the distance from the z-axis, and the equation puts no condition on $z$, so $z$ is free.',
        'So the circle is copied at every height: swept up and down the z-axis it becomes a cylinder.',
        'It is the same "missing variable" rule as $x^2 + y^2 = 9$ in $\\mathbb{R}^3$.',
      ],
    },

    // 12
    {
      id: 'summary-polar',
      title: 'What you have now',
      scene(s) {
        const p1 = polarPlane(s, { x: 175, y: 250, width: 250, visible: false });
        const pt = p1.polarPoint(P1, { labels: false, visible: false });
        const p2 = s.plane({ x: 480, y: 250, width: 250, range: [-0.6, 2.4, -1.5, 1.5], grid: false, labels: false, visible: false });
        const g2 = p2.polarGrid({ rMax: 2, rStep: 1, thetaStep: PI / 6, visible: false });
        const circ = p2.polarCurve(CIRC_A, { theta: [0, PI], color: C.blue, width: 4, visible: false });
        const sp = s.space3d({ x: 770, y: 250, size: 240, range: [[-3.3, 3.3], [-3.3, 3.3], [0, 4]], ticks: 0, floor: true, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ring = sp.curve((t) => [CYL_R * Math.cos(t), CYL_R * Math.sin(t), 0], { t: [0, TAU], color: C.blue, visible: false });
        const cyl = sp.parametric(P.cylinder({ r: CYL_R, h: [0, 3.5] }), { color: C.blue, opacity: 0.6, mesh: [12, 3], res: [32, 4], along: 'v', visible: false });
        const caps = [
          ['polar points', 175],
          ['polar curves', 480],
          ['cylindrical surfaces', 770],
        ].map(([t, x]) => s.text(t, { x, y: 450, size: 30, visible: false }));
        const next = s.text('Next: spherical coordinates', { x: 480, y: 530, size: 32, color: C.muted, visible: false });
        return { p1, pt, p2, g2, circ, sp, ring, cyl, caps, next };
      },
      steps: [
        {
          say: 'Polar points: distance and angle, and the angle has to land in the right quadrant.',
          do: async (s, o) => {
            await s.all(o.p1.draw({ duration: 600 }), o.caps[0].fadeIn());
            await o.pt.draw();
          },
        },
        {
          say: 'Polar curves both ways: multiply by $r${r} and substitute to see what you have.',
          do: async (s, o) => {
            await s.all(o.p2.draw({ duration: 600 }), o.g2.draw({ duration: 600 }), o.caps[1].fadeIn());
            await o.circ.sweep({ duration: 2400 });
            o.circ.hideRay();
          },
        },
        {
          say: 'And cylindrical coordinates: polar plus height, where a circle in the floor becomes a cylinder. Next: spherical coordinates.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.caps[2].fadeIn());
            await o.ring.draw({ duration: 900 });
            await o.cyl.grow({ duration: 1300 });
            await s.all(o.next.fadeIn(), o.sp.orbit(45, 4000));
          },
        },
      ],
    },
  ],
};
