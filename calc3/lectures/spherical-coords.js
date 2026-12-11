/**
 * Lecture 12 · Spherical coordinates (Workbook 2.3). Design: calc3/PLAN.md § 12.
 * φ is measured down from the positive z-axis: x = ρ sin φ cos θ, y = ρ sin φ sin θ, z = ρ cos φ. Every point,
 * angle and key below is computed from these formulas, and every equation the lecture converts is checked at sample
 * points (spherical → Cartesian) when the module loads.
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
  if (!ok) throw new Error(`spherical-coords.js: ${what}`);
}
function keyed(text, value, what, vars = []) {
  assert(close(compile(text, vars)(), value), `${what}: ${text} ≠ ${value}`);
  return text;
}
/** (ρ, θ, φ) → (x, y, z), φ from the north pole. */
const toXYZ = (rho, th, ph) => [rho * Math.sin(ph) * Math.cos(th), rho * Math.sin(ph) * Math.sin(th), rho * Math.cos(ph)];
/** (x, y, z) → (ρ, θ, φ) with 0 ≤ θ < 2π, 0 ≤ φ ≤ π. */
function toSph(x, y, z) {
  const rho = Math.hypot(x, y, z);
  const t = Math.atan2(y, x);
  return [rho, t < 0 ? t + TAU : t, Math.acos(z / rho)];
}
/** A multiple of π as one-line TeX ('\\pi/3', '2\\pi/3'): labels that must stay short. */
const slash = (x) => texNum(x).replace(/\\frac\{(.+)\}\{(\d+)\}/, '$1/$2');
const n = texNum;
const L = { anchor: [0, 0.5] };
const CAM = [-35, 20];
/** Sample directions (θ, φ) away from the poles. */
const DIRS = linspace(0.2, 2.9, 7).flatMap((ph) => linspace(0.1, 6, 7).map((th) => [th, ph]));
/** Inline TeX in scratch lines: full-size fractions. */
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beats 1, 2: (ρ, θ, φ) = (4, π/3, π/6). */
const S1 = [4, PI / 3, PI / 6];
const X1 = toXYZ(...S1); // (1, √3, 2√3)
const R1 = S1[0] * Math.sin(S1[2]); // the shadow's length r = ρ sin φ = 2
assert(close(X1[0], 1) && close(X1[1], Math.sqrt(3)) && close(X1[2], 2 * Math.sqrt(3)), 'beat 1 point');
assert(close(X1[0] ** 2 + X1[1] ** 2 + X1[2] ** 2, S1[0] ** 2), 'beat 2 check ρ²');

/** Beat 3: (0, 2, 2). */
const Q3 = [0, 2, 2];
const S3 = toSph(...Q3);
const KEY3 = [keyed('2sqrt(2)', S3[0], 'try ρ'), keyed('pi/2', S3[1], 'try θ'), keyed('pi/4', S3[2], 'try φ')];

/** Beat 4: coordinate surfaces. */
const RHO4 = 2;
const PHIS4 = [PI / 4, PI / 2, (3 * PI) / 4];
const TH4 = PI / 3;
for (const [th] of DIRS) {
  const [x, y, z] = toXYZ(1.7, th, PHIS4[0]);
  assert(close(z, Math.hypot(x, y)), 'φ = π/4 is z = √(x² + y²)');
  assert(close(toXYZ(1.3, th, PHIS4[1])[2], 0), 'φ = π/2 is the floor');
}

/** Beat 5: x² + y² + z² = 2z ⇔ ρ = 2 cos φ; x² + y² + z² = 4x ⇔ ρ = 4 sin φ cos θ. */
const BALL_A = (th, ph) => toXYZ(2 * Math.cos(ph), th, ph);
const BALL_B = (th, ph) => toXYZ(4 * Math.sin(ph) * Math.cos(th), th, ph);
for (const [th, ph] of DIRS) {
  const [x, y, z] = BALL_A(th, ph);
  assert(close(x * x + y * y + z * z, 2 * z), 'ρ = 2cos φ is x² + y² + z² = 2z');
  const [u, v, w] = BALL_B(th, ph);
  assert(close(u * u + v * v + w * w, 4 * u), 'ρ = 4 sin φ cos θ is x² + y² + z² = 4x');
}
assert(close(2 * Math.cos(PI / 2), 0), 'ρ = 2cos φ reaches the origin at φ = π/2');

/** Beat 6: x² + y² = 3z² is φ = π/3 and φ = 2π/3. */
const K6 = 3;
const PHI6 = Math.atan(Math.sqrt(K6)); // π/3: tan φ = r/z = √3
const PHI6B = PI - PHI6;
assert(close(PHI6, PI / 3), 'cone angle');
for (const [th] of DIRS) for (const ph of [PHI6, PHI6B]) {
  const [x, y, z] = toXYZ(1.4, th, ph);
  assert(close(x * x + y * y, K6 * z * z), 'x² + y² = 3z² on both nappes');
}

/** Beat 7: x² + y² + z² − 3y = 0 ⇔ ρ = 3 sin φ sin θ (choice b); the others fail. */
const EQ7 = {
  a: (th, ph) => 3 * Math.sin(th),
  b: (th, ph) => 3 * Math.sin(ph) * Math.sin(th),
  c: (th, ph) => 3 * Math.sin(ph) * Math.cos(th),
};
const on7 = (rho) => DIRS.every(([th, ph]) => {
  const [x, y, z] = toXYZ(rho(th, ph), th, ph);
  return close(x * x + y * y + z * z - 3 * y, 0, 1e-8);
});
const ANS7 = Object.keys(EQ7).filter((k) => on7(EQ7[k]));
assert(ANS7.length === 1 && ANS7[0] === 'b', 'try-sph-eq has one right choice');

/** Beat 8: z = 2, z(x² + y²), z = √(3(x² + y²)). */
const KEY8A = '2/cos(phi)';
const KEY8B = 'rho^3 cos(phi) sin(phi)^2';
const PHI8 = Math.atan(1 / Math.sqrt(3)); // tan φ = r/z = 1/√3
const KEY8C = keyed('pi/6', PHI8, 'fill φ');
{
  const a = compile(KEY8A, ['phi']);
  const b = compile(KEY8B, ['rho', 'phi']);
  for (const [th, ph] of DIRS) {
    if (ph < 1.4) assert(close(toXYZ(a(ph), th, ph)[2], 2), 'z = 2 is ρ = 2/cos φ');
    const [x, y, z] = toXYZ(1.6, th, ph);
    assert(close(z * (x * x + y * y), b(1.6, ph)), 'z(x² + y²)');
    const [u, v, w] = toXYZ(1.6, th, PHI8);
    assert(close(w, Math.sqrt(3 * (u * u + v * v))), 'z = √(3(x² + y²)) is φ = π/6');
  }
}

/** Beat 9: the same numbers with φ (wrongly) measured up from the floor. */
const WRONG = [S1[0] * Math.cos(S1[2]) * Math.cos(S1[1]), S1[0] * Math.cos(S1[2]) * Math.sin(S1[1]), S1[0] * Math.sin(S1[2])]; // (√3, 3, 2)
assert(close(WRONG[2], 2) && !close(WRONG[2], X1[2]), 'the floor-angle point differs');

// ---------------------------------------------------------------- workout (generate)

/** ρ = 2a·(cos φ | sin φ cos θ | sin φ sin θ): the sphere of radius a centered a along z | x | y. */
const WO_KINDS = [
  { rhoTex: '\\cos\\varphi', axis: 'z', mult: 'z', center: (a) => [0, 0, a], sub: '\\rho\\cos\\varphi = z', f: (th, ph) => Math.cos(ph) },
  { rhoTex: '\\sin\\varphi\\cos\\theta', axis: 'x', mult: 'x', center: (a) => [a, 0, 0], sub: '\\rho\\sin\\varphi\\cos\\theta = x', f: (th, ph) => Math.sin(ph) * Math.cos(th) },
  { rhoTex: '\\sin\\varphi\\sin\\theta', axis: 'y', mult: 'y', center: (a) => [0, a, 0], sub: '\\rho\\sin\\varphi\\sin\\theta = y', f: (th, ph) => Math.sin(ph) * Math.sin(th) },
];
const sq = (v, c) => (c === 0 ? `${v}^2` : `(${v} - ${c})^2`);
function sphItem({ k, a }) {
  const K = WO_KINDS[k];
  const [cx, cy, cz] = K.center(a);
  const text = `${sq('x', cx)} + ${sq('y', cy)} + ${sq('z', cz)} = ${a * a}`;
  const eq = compile(`${sq('x', cx)} + ${sq('y', cy)} + ${sq('z', cz)} - ${a * a}`, ['x', 'y', 'z']);
  for (const [th, ph] of DIRS) assert(close(eq(...toXYZ(2 * a * K.f(th, ph), th, ph)), 0, 1e-8), `wo-sph ${k} ${a}`);
  const two = 2 * a;
  return {
    prompt: `Convert $\\rho = ${two}${K.rhoTex}$ to Cartesian coordinates and describe the surface. Enter the Cartesian equation (in \`x\`, \`y\`, \`z\`).`,
    answer: { type: 'equation', value: text, vars: ['x', 'y', 'z'] },
    hints: [`Multiply both sides by $\\rho$: then $\\rho^2 = x^2 + y^2 + z^2$ and $${K.sub}$.`, `Complete the square in $${K.axis}$.`],
    solution: [
      `Multiply by $\\rho$: $\\rho^2 = ${two}\\rho${K.rhoTex}$. Substitute $\\rho^2 = x^2 + y^2 + z^2$ and $${K.sub}$: $$x^2 + y^2 + z^2 = ${two}${K.mult}.$$`,
      `Complete the square: $${K.mult}^2 - ${two}${K.mult} = (${K.mult} - ${a})^2 - ${a * a}$, so $$${text}.$$`,
      `A **sphere** of radius $${a}$ centered at $(${cx}, ${cy}, ${cz})$; it passes through the origin. (Multiplying by $\\rho$ added only the origin, which the original equation already contains.)`,
    ],
  };
}
const WO = sphItem({ k: 0, a: 3 });
assert(WO.answer.value === 'x^2 + y^2 + (z - 3)^2 = 9', `wo-sph is PLAN's: ${WO.answer.value}`);

// ---------------------------------------------------------------- scene helpers

/** The φ arc from +z to a direction (or any arc between two unit vectors) at radius R, as 3D points. */
function arcPts(u, v, R, steps = 40) {
  const ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])));
  const w = v.map((c, i) => c - Math.cos(ang) * u[i]);
  const wl = Math.hypot(...w) || 1;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = (ang * i) / steps;
    return u.map((c, j) => R * (Math.cos(t) * c + (Math.sin(t) * w[j]) / wl));
  });
}
/** A spherical-coordinates construction drawn piece by piece (pieces hidden until drawn). */
function construction(sp, S) {
  const c = sp.sphCoords([S[0], S[1], S[2]]);
  const parts = [c.rho, c.phi, c.drop, c.shadow, c.theta, c.point, ...c.labels];
  for (const m of parts) m.hide();
  return c;
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'spherical-coords',
  title: 'Spherical coordinates',
  goals: [
    'Know $(\\rho, \\theta, \\varphi)$: the distance to the origin, the polar angle in the floor, and the angle down from the positive z-axis; $x = \\rho\\sin\\varphi\\cos\\theta$, $y = \\rho\\sin\\varphi\\sin\\theta$, $z = \\rho\\cos\\varphi$, $\\rho^2 = x^2 + y^2 + z^2$, $r = \\rho\\sin\\varphi$',
    'Convert points and equations both ways',
    'Recognize $\\rho = c$ (spheres), $\\varphi = c$ (cones), $\\theta = c$ (half-planes), $\\rho = 2\\cos\\varphi$ and $\\rho\\cos\\varphi = c$',
  ],
  beats: [
    // 1
    {
      id: 'sph-def',
      title: 'Distance and two angles',
      scene(s) {
        const sp = s.space3d({ x: 665, y: 290, size: 340, range: [[-0.6, 2.6], [-0.6, 2.6], [0, 4.2]], floor: true, yaw: 15, pitch: 26, visible: false });
        const c = construction(sp, S1);
        const O = [0, 0, 0];
        const Q = [X1[0], X1[1], 0];
        const legR = sp.segment(O, Q, { color: C.muted, width: 5, visible: false });
        const legZ = sp.segment(Q, X1, { color: C.muted, width: 5, visible: false });
        const tagR = sp.label3d([Q[0], Q[1], 0], 'r = \\rho\\sin\\varphi', { color: C.green, size: 30, anchor: 'below', offset: [60, 16], backing: true, visible: false });
        const tagZ = sp.label3d([Q[0], Q[1], X1[2] / 2], 'z = \\rho\\cos\\varphi', { color: C.green, size: 30, anchor: 'right', offset: [12, 0], backing: true, visible: false });
        const rows = [
          '\\col{orange}{\\rho}:\\ \\text{distance to the origin}',
          '\\col{purple}{\\varphi}:\\ \\text{down from } {+z},\\ 0 \\le \\varphi \\le \\pi',
          '\\col{green}{\\theta}:\\ \\text{the polar angle}',
        ].map((t, i) => s.tex(t, { ...L, x: 40, y: 85 + 62 * i, size: 31, visible: false }));
        const card = s.defCard({
          x: 215,
          y: 420,
          width: 350,
          title: 'Spherical coordinates',
          tex: '\\begin{aligned} x &= \\rho\\sin\\varphi\\cos\\theta \\\\ y &= \\rho\\sin\\varphi\\sin\\theta \\\\ z &= \\rho\\cos\\varphi \\end{aligned}',
          visible: false,
        });
        return { sp, c, legR, legZ, tagR, tagZ, rows, card };
      },
      steps: [
        {
          say: 'Spherical coordinates locate a point by a distance and two angles. $\\rho${Rho} is the distance straight from the origin to the point.',
          do: async (s, o) => {
            await o.sp.draw();
            await s.all(o.c.rho.draw({ duration: 1000 }), o.c.point.draw({ delay: 900 }), o.rows[0].write());
            await o.c.labels[0].draw();
          },
        },
        {
          say: '$\\varphi${Phi} is the angle down from the north pole, the positive z-axis. It runs from zero, straight up, to pi, straight down.',
          do: async (s, o) => {
            await s.all(o.c.phi.draw({ duration: 1000 }), o.rows[1].write());
            await o.c.labels[1].draw();
          },
        },
        {
          say: '$\\theta${Theta} is the same polar angle as before: drop the point to the floor, and measure the shadow\'s angle from the x-axis.',
          do: async (s, o) => {
            await o.c.drop.draw({ duration: 700 });
            await o.c.shadow.draw({ duration: 700 });
            await s.all(o.c.theta.draw({ duration: 900 }), o.rows[2].write());
            await o.c.labels[2].draw();
          },
        },
        {
          say: 'Now one right triangle gives everything. The vertical leg is $z = \\rho\\cos\\varphi${z equals rho cos phi}, the shadow is $r = \\rho\\sin\\varphi${r equals rho sine phi}, and polar coordinates on the shadow finish x and y.',
          do: async (s, o) => {
            await s.all(o.legZ.draw({ duration: 800 }), o.tagZ.fadeIn({ delay: 500 }));
            await s.all(o.legR.draw({ duration: 800 }), o.tagR.fadeIn({ delay: 500 }));
            await o.card.reveal();
            await o.sp.orbit(-40, 4500);
          },
        },
      ],
    },

    // 2
    {
      id: 'sph-point',
      title: 'A point to Cartesian',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 440, h: 520, title: `$(\\rho, \\theta, \\varphi) = \\left(${n(S1[0])}, ${n(S1[1])}, ${n(S1[2])}\\right)$`.replaceAll('\\frac', '\\dfrac'), visible: false });
        const sp = s.space3d({ x: 690, y: 295, size: 345, range: [[-0.6, 2.6], [-0.6, 2.6], [0, 4.2]], floor: true, yaw: 15, pitch: 26, visible: false });
        const c = sp.sphCoords([S1[0], S1[1], S1[2]], { labels: false, visible: false });
        const tag = sp.label3d(X1, `(${n(X1[0])}, ${n(X1[1])}, ${n(X1[2])})`, { color: C.green, size: 32, anchor: 'above', offset: [30, -10], backing: true, visible: false });
        return { pad, sp, c, tag };
      },
      steps: [
        {
          say: 'Convert four, pi over three, pi over six. Plug into the three formulas: sine of pi over six is one half, cos of pi over three is one half.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.c.draw({ duration: 2000 });
            await o.pad.add(dfrac(`x = 4\\cdot\\frac12\\cdot\\frac12 = ${n(X1[0])}`), { color: 'blue', tex: true });
            await o.pad.add(dfrac(`y = 4\\cdot\\frac12\\cdot\\frac{\\sqrt3}{2} = ${n(X1[1])}`), { color: 'blue', tex: true });
            await o.pad.add(dfrac(`z = 4\\cdot\\frac{\\sqrt3}{2} = ${n(X1[2])}`), { color: 'blue', tex: true });
          },
        },
        {
          say: 'So the point is one, root three, two root three. Check: one plus three plus twelve is sixteen, which is $\\rho^2${rho squared}.',
          do: async (s, o) => {
            await s.all(o.tag.fadeIn(), o.c.point.indicate());
            await o.pad.add(`1 + 3 + 12 = ${n(S1[0] ** 2)} = \\rho^2\\ \\checkmark`, { color: 'green', tex: true });
            await o.sp.orbit(-35, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-sph-point',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Go the other way: from x, y, z to spherical coordinates.',
      prompt: 'Find the spherical coordinates of the point $(0, 2, 2)$. Enter them in the order $(\\rho, \\theta, \\varphi)$, with $0 \\le \\theta < 2\\pi$ and $0 \\le \\varphi \\le \\pi$ (`pi`, `sqrt` work).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 290, size: 470, range: [[-0.5, 2.6], [-0.5, 2.6], [0, 2.6]], floor: true, yaw: 25, pitch: 20 });
        sp.coordBox(Q3);
        sp.label3d(Q3, '(0, 2, 2)', { size: 56, color: C.red, anchor: 'above', offset: [0, -12], backing: true });
        sp.segment([0, 0, 0], Q3, { color: C.orange, width: 4, dash: true });
      },
      answer: { type: 'point', value: KEY3 },
      hint: 'First $\\rho = \\sqrt{x^2 + y^2 + z^2}$. The point lies in the yz-plane, halfway between the positive y- and z-axes.',
      solution: [
        `$\\rho = \\sqrt{0 + 4 + 4} = \\sqrt{8} = ${n(S3[0])}$.`,
        `$\\cos\\varphi = \\dfrac{z}{\\rho} = \\dfrac{2}{${n(S3[0])}} = \\dfrac{\\sqrt{2}}{2}$, so $\\varphi = ${n(S3[2])}$: halfway down from the north pole to the floor.`,
        `The shadow $(0, 2)$ lies on the positive y-axis, so $\\theta = ${n(S3[1])}$.`,
        `Answer: $(\\rho, \\theta, \\varphi) = (${n(S3[0])}, ${n(S3[1])}, ${n(S3[2])})$. Check: $z = \\rho\\cos\\varphi = ${n(S3[0])}\\cdot\\tfrac{\\sqrt2}{2} = 2$ ✓.`,
      ],
    },

    // 4
    {
      id: 'sph-surfaces',
      title: 'The surfaces spherical makes easy',
      scene(s) {
        const sp = s.space3d({ x: 695, y: 300, size: 400, range: 2.7, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = sp.parametric(P.sphere({ r: RHO4, theta: [PI / 2, TAU] }), { color: C.blue, opacity: 0.6, mesh: [12, 6], res: [32, 18], visible: false });
        const colors = [C.blue, C.teal, C.red];
        const coneFns = PHIS4.map((phi) => P.coneAngle({ phi, rho: 2.5 }).fn);
        const cone = sp.parametric(P.coneAngle({ phi: PHIS4[0], rho: 2.5 }), { color: colors[0], opacity: 0.55, mesh: [12, 4], res: [32, 8], visible: false });
        const hp = sp.parametric(P.halfPlane({ theta: TH4, r: 2.4, h: [-2.2, 2.2] }), { color: C.blue, opacity: 0.6, mesh: 4, visible: false });
        const hpDir = [Math.cos(TH4), Math.sin(TH4), 0];
        const hpRay = sp.segment([0, 0, 0], hpDir.map((c) => 2.4 * c), { color: C.orange, width: 5, visible: false });
        const hpArc = sp.angleArc([1, 0, 0], hpDir, { r: 1, label: '\\theta', color: C.green, visible: false });
        const rows = [
          `\\rho = ${n(RHO4)}:\\ \\text{sphere}`,
          `\\col{blue}{\\varphi = ${n(PHIS4[0])}}:\\ z = \\sqrt{x^2 + y^2}`,
          `\\col{teal}{\\varphi = ${n(PHIS4[1])}}:\\ \\text{the xy-plane}`,
          `\\col{red}{\\varphi = ${n(PHIS4[2])}}:\\ \\text{opens downward}`,
          `\\theta = ${n(TH4)}:\\ \\text{half-plane}`,
        ].map((t, i) => s.tex(t, { ...L, x: 40, y: 95 + 92 * i, size: 32, visible: false }));
        return { sp, ball, cone, coneFns, colors, hp, hpRay, hpArc, rows };
      },
      steps: [
        {
          say: 'Hold rho constant and let both angles run: every point at distance two from the origin. That is a sphere.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write());
            await o.ball.grow({ along: 'v', duration: 1600 });
          },
        },
        {
          say: 'Hold phi constant: a fixed angle from the z-axis, swept all the way around. That is a cone. Pi over four is the cone $z = \\sqrt{x^2 + y^2}${z equals root x squared plus y squared}; pi over two is flat, the floor itself; past that the cone opens downward.',
          do: async (s, o) => {
            await o.ball.fadeOut();
            await s.all(o.cone.grow({ along: 'v', duration: 1200 }), o.rows[1].write());
            for (const i of [1, 2]) await s.all(o.cone.setFn(o.coneFns[i], { duration: 1600 }), o.cone.recolor(o.colors[i]), o.rows[1 + i].write());
          },
        },
        {
          say: 'And theta constant is the same half-plane as in cylindrical coordinates, hinged on the z-axis.',
          do: async (s, o) => {
            await s.all(o.cone.fadeOut(), o.rows[4].write(), o.sp.rotate(CAM[0], 30, { duration: 1000 }));
            await s.all(o.hpRay.draw({ duration: 800 }), o.hpArc.fadeIn({ delay: 400 }));
            await o.hp.grow({ duration: 1200 });
            await o.sp.orbit(25, 3500);
          },
        },
      ],
    },

    // 5
    {
      id: 'sph-convert-eq',
      title: 'Converting equations',
      scene(s) {
        const pad = s.scratch({ x: 40, y: 40, w: 440, h: 520, title: 'Spherical form', visible: false });
        const sp = s.space3d({ x: 685, y: 300, size: 380, range: [[-2.3, 4.3], [-2.3, 2.3], [-2.3, 2.3]], ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const a = sp.parametric(BALL_A, { u: [0, TAU], v: [0, PI / 2], color: C.blue, opacity: 0.7, mesh: [12, 6], res: [32, 16], along: 'v', visible: false });
        const b = sp.parametric(BALL_B, { u: [-PI / 2, PI / 2], v: [0, PI], color: C.red, opacity: 0.55, mesh: [12, 6], res: [32, 18], visible: false });
        const O = sp.point([0, 0, 0], { color: C.yellow, r: 8, visible: false });
        return { pad, sp, a, b, O };
      },
      steps: [
        {
          say: 'Convert $x^2 + y^2 + z^2 = 2z${x squared plus y squared plus z squared equals two z}. Replace the sum of squares by $\\rho^2${rho squared}, and $z${z} by $\\rho\\cos\\varphi${rho cos phi}.',
          do: async (s, o) => {
            await s.all(o.pad.reveal(), o.sp.draw());
            await o.pad.add('x^2 + y^2 + z^2 = 2z', { tex: true });
            await o.pad.add('\\rho^2 = 2\\rho\\cos\\varphi', { color: 'blue', tex: true });
          },
        },
        {
          say: 'Divide by rho. You only lose the origin, and $\\rho = 2\\cos\\varphi${rho equals two cos phi} still contains it, at $\\varphi = \\frac{\\pi}{2}${phi equals pi over two}. As phi sweeps down, the surface closes into a sphere of radius one sitting on the origin.',
          do: async (s, o) => {
            await o.pad.add('\\col{green}{\\rho = 2\\cos\\varphi}', { tex: true });
            await o.a.grow({ duration: 2200 });
            await o.O.draw();
          },
        },
        {
          say: 'Same idea with $x${x}: $x^2 + y^2 + z^2 = 4x${x squared plus y squared plus z squared equals four x} becomes $\\rho = 4\\sin\\varphi\\cos\\theta${rho equals four sine phi cosine theta}, a sphere of radius two centered at two, zero, zero. It passes through the origin too.',
          do: async (s, o) => {
            await o.pad.add('x^2 + y^2 + z^2 = 4x', { tex: true });
            await o.pad.add('\\rho^2 = 4\\rho\\sin\\varphi\\cos\\theta', { color: 'blue', tex: true });
            await o.pad.add('\\col{red}{\\rho = 4\\sin\\varphi\\cos\\theta}', { tex: true });
            await s.all(o.a.fadeOut(), o.sp.rotate(40, 15, { duration: 1200 }));
            await o.b.grow({ duration: 1800 });
            await o.sp.orbit(20, 3000);
          },
        },
      ],
    },

    // 6
    {
      id: 'sph-cone',
      title: 'Cones: which tangent?',
      scene(s) {
        const p = s.plane({ x: 700, y: 300, width: 440, range: [-3, 3, -3, 3], grid: false, labels: false, names: ['y', 'z'], visible: false });
        const k = 1 / Math.sqrt(K6);
        const ray = (sx, sz) => p.parametric((t) => [sx * t, sz * k * t], { t: [0, 3], color: sz > 0 ? C.blue : C.red, width: 5, visible: false });
        const rays = [ray(1, 1), ray(-1, 1), ray(1, -1), ray(-1, -1)];
        const arc = (R, a0, a1, color) => p.parametric((t) => [R * Math.cos(t), R * Math.sin(t)], { t: [a0, a1], color, width: 4, visible: false });
        const arcA = arc(1.1, PI / 2, PI / 2 + PHI6, C.purple);
        const arcB = arc(0.6, PI / 2, PI / 2 + PHI6B, C.purple);
        const tagA = p.label([-0.3, 2.5], `\\varphi = ${slash(PHI6)}`, { size: 32, color: C.purple, anchor: 'left', visible: false });
        const tagB = p.label([-0.3, -2.5], `\\varphi = ${slash(PHI6B)}`, { size: 32, color: C.purple, anchor: 'left', visible: false });
        const zTop = 3 * k; // the r leg sits at the height where the upper-left ray leaves the frame (y = −3)
        const rLeg = p.parametric((t) => [-t * 3, zTop], { t: [0, 1], color: C.orange, width: 4, visible: false });
        const rTag = p.label([-1.5, zTop], 'r', { size: 32, color: C.orange, anchor: 'below', visible: false });
        const zLeg = p.parametric((t) => [0, t * zTop], { t: [0, 1], color: C.teal, width: 4, visible: false });
        const zTag = p.label([0, zTop / 2], 'z', { size: 32, color: C.teal, anchor: 'right', visible: false });
        const rows = [
          'x^2 + y^2 = 3z^2',
          '\\rho^2\\sin^2\\varphi = 3\\rho^2\\cos^2\\varphi',
          '\\tan^2\\varphi = 3',
          `\\col{green}{\\varphi = ${n(PHI6)}\\ \\text{or}\\ ${n(PHI6B)}}`,
          `\\tan\\varphi = \\frac{r}{z} = ${n(3 / zTop)}\\ (z > 0)`,
        ].map((t, i) => s.tex(t, { ...L, x: 40, y: 95 + 95 * i, size: 34, visible: false }));
        return { p, rays, arcA, arcB, tagA, tagB, rLeg, rTag, zLeg, zTag, rows };
      },
      steps: [
        {
          say: 'Take the cone $x^2 + y^2 = 3z^2${x squared plus y squared equals three z squared}. Substitute: $\\rho^2\\sin^2\\varphi = 3\\rho^2\\cos^2\\varphi${rho squared sine squared phi equals three rho squared cos squared phi}, so $\\tan^2\\varphi = 3${tan squared phi equals three}.',
          do: async (s, o) => {
            await o.rows[0].write();
            await s.all(o.p.draw({ duration: 700 }), s.stagger(o.rays.map((r) => () => r.draw({ duration: 900 })), 200));
            await o.rows[1].write();
            await o.rows[2].write();
          },
        },
        {
          say: 'So the tangent is plus or minus root three. Phi is pi over three for the upper half, and two pi over three for the lower half, both measured down from the same north pole.',
          do: async (s, o) => {
            await o.rows[3].write();
            await s.all(o.arcA.draw({ duration: 900 }), o.tagA.draw({ delay: 600 }));
            await s.all(o.arcB.draw({ duration: 1200 }), o.tagB.draw({ delay: 900 }));
          },
        },
        {
          say: 'Picture check: tan phi is horizontal over vertical, $r${r} over $z${z}, because phi starts at the vertical axis. On the upper half of this cone that ratio is root three.',
          do: async (s, o) => {
            await o.rows[4].write();
            await s.all(o.zLeg.draw({ duration: 800 }), o.zTag.draw({ delay: 500 }));
            await s.all(o.rLeg.draw({ duration: 800 }), o.rTag.draw({ delay: 500 }));
          },
        },
      ],
    },

    // 7
    {
      id: 'try-sph-eq',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Which spherical equation is this sphere?',
      prompt: 'Which is $x^2 + y^2 + z^2 - 3y = 0$ in spherical coordinates?',
      answer: { type: 'choice', value: ANS7[0] },
      choices: [
        { id: 'a', label: '$\\rho = 3\\sin\\theta$', why: '$y$ is $\\rho\\sin\\varphi\\sin\\theta$; the $\\sin\\varphi$ is missing.' },
        { id: 'b', label: '$\\rho = 3\\sin\\varphi\\sin\\theta$', why: 'Right: $\\rho^2 = 3\\rho\\sin\\varphi\\sin\\theta$, then divide by $\\rho$.' },
        { id: 'c', label: '$\\rho = 3\\sin\\varphi\\cos\\theta$', why: "That's $x$, not $y$: the sphere centered on the x-axis." },
        { id: 'd', label: '$\\varphi = \\pi/4$', why: 'A constant $\\varphi$ is a cone, not a sphere.' },
      ],
      hint: 'Replace $x^2 + y^2 + z^2$ by $\\rho^2$, and $y$ by its spherical formula.',
      solution: [
        '$x^2 + y^2 + z^2 = \\rho^2$ and $y = \\rho\\sin\\varphi\\sin\\theta$, so the equation is $\\rho^2 = 3\\rho\\sin\\varphi\\sin\\theta$.',
        'Divide by $\\rho$ (losing only the origin, which the result still contains): $\\rho = 3\\sin\\varphi\\sin\\theta$.',
        'Completing the square instead: $x^2 + (y - \\tfrac32)^2 + z^2 = \\tfrac94$, the sphere of radius $\\tfrac32$ centered at $(0, \\tfrac32, 0)$.',
      ],
    },

    // 8
    {
      id: 'fill-sph',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Three quick conversions into spherical coordinates.',
      prompt: 'Convert to spherical coordinates. Type $\\rho$ as `rho` and $\\varphi$ as `phi`.',
      lines: [
        ['z = 2 \\;\\Longrightarrow\\; \\rho =', { id: 'plane', answer: { type: 'expr', value: KEY8A, vars: ['phi'], domain: [0, 1.4] }, hint: '$z = \\rho\\cos\\varphi$; solve for $\\rho$.' }],
        ['z\\,(x^2 + y^2) =', { id: 'fn', answer: { type: 'expr', value: KEY8B, vars: ['rho', 'phi'], domain: [0.2, 2.5] }, hint: '$x^2 + y^2 = r^2 = \\rho^2\\sin^2\\varphi$.' }],
        ['z = \\sqrt{3(x^2 + y^2)} \\;\\Longrightarrow\\; \\varphi =', { id: 'cone', answer: { type: 'number', value: KEY8C }, hint: '$\\tan\\varphi = r/z$. What is $r/z$ on this cone?' }],
      ],
      solution: [
        '$z = 2$ is $\\rho\\cos\\varphi = 2$, so $\\rho = \\dfrac{2}{\\cos\\varphi} = 2\\sec\\varphi$.',
        '$z\\,(x^2 + y^2) = z\\cdot r^2 = \\rho\\cos\\varphi\\cdot\\rho^2\\sin^2\\varphi = \\rho^3\\cos\\varphi\\sin^2\\varphi$.',
        `On the cone $z = \\sqrt{3}\\,r$, so $\\tan\\varphi = \\dfrac{r}{z} = \\dfrac{1}{\\sqrt3}$ and $\\varphi = ${n(PHI8)}$: a narrow cone (not $\\tfrac{\\pi}{3}$, which is where $\\tan\\varphi = \\sqrt3$).`,
      ],
    },

    // 9
    {
      id: 'mistake-phi',
      title: 'The trap: phi from the floor',
      scene(s) {
        const sp = s.space3d({ x: 685, y: 290, size: 330, range: [[-0.6, 3.2], [-0.6, 3.2], [0, 4.2]], floor: true, yaw: 15, pitch: 26, visible: false });
        const dir = (p) => p.map((c) => c / Math.hypot(...p));
        const good = sp.segment([0, 0, 0], X1, { color: C.orange, width: 4, visible: false });
        const goodArc = sp.path(arcPts([0, 0, 1], dir(X1), 1.1), { color: C.purple, width: 4, visible: false });
        const goodPt = sp.point(X1, { color: C.green, visible: false });
        const goodTag = sp.label3d(X1, `(${n(X1[0])}, ${n(X1[1])}, ${n(X1[2])})`, { color: C.green, size: 30, anchor: 'above', offset: [26, -10], backing: true, visible: false });
        const shadow = [Math.cos(S1[1]), Math.sin(S1[1]), 0];
        const bad = sp.segment([0, 0, 0], WRONG, { color: C.yellow, width: 4, visible: false });
        const badArc = sp.path(arcPts(shadow, dir(WRONG), 1.1), { color: C.yellow, width: 4, visible: false });
        const badShadow = sp.segment([0, 0, 0], [3 * shadow[0], 3 * shadow[1], 0], { color: C.muted, width: 3, dash: true, visible: false });
        const badPt = sp.point(WRONG, { color: C.yellow, visible: false });
        const badTag = sp.label3d(WRONG, `(${n(WRONG[0])}, ${n(WRONG[1])}, ${n(WRONG[2])})`, { color: C.yellow, size: 30, anchor: 'above', offset: [0, -10], backing: true, visible: false });
        const hero = s.tex(`(\\rho, \\theta, \\varphi) = \\left(${n(S1[0])}, ${n(S1[1])}, ${n(S1[2])}\\right)`, { ...L, x: 40, y: 80, size: 36, visible: false });
        const wrong = s.tex(`\\text{from the floor: } z = \\rho\\sin\\varphi = ${n(WRONG[2])}`, { ...L, x: 40, y: 200, size: 30, color: C.yellow, visible: false });
        const right = s.tex(`\\text{from } {+z}\\text{: } z = \\rho\\cos\\varphi = ${n(X1[2])}`, { ...L, x: 40, y: 300, size: 30, color: C.green, visible: false });
        const note = s.text('Measured from the floor, sine and cosine trade places.', { ...L, x: 40, y: 430, size: 30, width: 400, visible: false });
        return { sp, good, goodArc, goodPt, goodTag, bad, badArc, badShadow, badPt, badTag, hero, wrong, right, note };
      },
      steps: [
        {
          say: "Here's the trap: measuring phi up from the floor, the way latitude works on a globe. With phi equal to pi over six, that tips the point only a little off the floor, and z comes out as two.",
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.badShadow.draw({ duration: 600 });
            await s.all(o.badArc.draw({ duration: 900 }), o.bad.draw({ duration: 900 }));
            await s.all(o.badPt.draw(), o.badTag.fadeIn(), o.wrong.write());
          },
        },
        {
          say: 'Our phi starts at the north pole, so pi over six is close to the z-axis, and z is two root three. Measure from the floor and sine and cosine trade places: every answer is wrong.',
          do: async (s, o) => {
            await s.all(o.goodArc.draw({ duration: 900 }), o.good.draw({ duration: 900 }));
            await s.all(o.goodPt.draw(), o.goodTag.fadeIn(), o.right.write());
            await s.strike(o.wrong, { color: 'red' });
            await o.note.fadeIn();
            await o.sp.orbit(-35, 4000);
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-sph',
      kind: 'workout',
      title: 'Work it out',
      say: 'Turn this spherical equation into x, y and z, and name the surface.',
      ...WO,
      generate(rand) {
        return sphItem({ k: rand.int(0, WO_KINDS.length - 1), a: rand.int(1, 5) });
      },
    },

    // 11
    {
      id: 'cp-sph',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why is phi equals a constant a cone, and how do you find the constant for a given cone?',
      prompt: 'Why is $\\varphi = c$ a cone, and how do you find $c$ for the cone $z = k\\sqrt{x^2 + y^2}$?',
      points: [
        'Fixing $\\varphi$ fixes the angle from the positive z-axis; $\\rho$ and $\\theta$ are free.',
        'So it is a ray at that angle swept around the z-axis (a surface of revolution of a ray): a cone with its vertex at the origin.',
        'In a vertical slice the cone $z = k\\sqrt{x^2 + y^2}$ is the line $z = kr$.',
        '$\\varphi$ is measured from the vertical, so $\\tan\\varphi = r/z = 1/k$ (not $k$).',
      ],
    },

    // 12
    {
      id: 'summary-sph',
      title: 'What you have now',
      scene(s) {
        const sp = s.space3d({ x: 750, y: 300, size: 330, range: 2.7, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const ball = sp.parametric(P.sphere({ r: RHO4, theta: [PI / 2, TAU] }), { color: C.blue, opacity: 0.5, mesh: [12, 6], res: [32, 18], visible: false });
        const cone = sp.parametric(P.coneAngle({ phi: PHIS4[0], rho: 2.5 }), { color: C.purple, opacity: 0.55, mesh: [12, 4], res: [32, 8], visible: false });
        const hp = sp.parametric(P.halfPlane({ theta: TH4, r: 2.4, h: [-2.2, 2.2] }), { color: C.green, opacity: 0.5, mesh: 4, visible: false });
        const rows = [
          '\\text{one right triangle:}',
          'z = \\rho\\cos\\varphi,\\ \\ r = \\rho\\sin\\varphi',
          '\\text{points, equations: both ways}',
          '\\col{blue}{\\rho = c},\\ \\col{purple}{\\varphi = c},\\ \\col{green}{\\theta = c}',
        ].map((t, i) => s.tex(t, { ...L, x: 40, y: 130 + 85 * i, size: 30, visible: false }));
        const next = s.text('Next: surfaces as maps from a flat domain', { ...L, x: 40, y: 520, size: 30, color: C.muted, visible: false });
        return { sp, ball, cone, hp, rows, next };
      },
      steps: [
        {
          say: 'Every spherical formula comes from one right triangle: $z = \\rho\\cos\\varphi${z equals rho cos phi} and $r = \\rho\\sin\\varphi${r equals rho sine phi}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.rows[0].write(), o.rows[1].write({ delay: 500 }));
          },
        },
        {
          say: 'With them you convert points and equations both ways; multiply or divide by rho when it helps, and watch the origin.',
          do: async (s, o) => {
            await o.rows[2].write();
          },
        },
        {
          say: 'And the three coordinate surfaces: spheres, cones and half-planes. Next: surfaces as maps from a flat domain.',
          do: async (s, o) => {
            await s.all(o.rows[3].write(), s.stagger([o.ball, o.cone, o.hp].map((m) => () => m.grow({ duration: 1100 })), 500));
            await s.all(o.next.fadeIn(), o.sp.orbit(-40, 4500));
          },
        },
      ],
    },
  ],
};
