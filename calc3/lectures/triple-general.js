/**
 * Lecture 25 · Triple integrals over general regions (Workbook 4.3). Design: calc3/PLAN.md § 25.
 * Every value on stage and every answer key is computed below with core/calc.js (integrate, integrate2, integrate3,
 * cross, dot) and exact fractions (core/frac.js), and checked against the closed forms the narration speaks; a
 * mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { F } from '../../lectern/src/core/frac.js';
import { integrate, integrate2, integrate3, cross, dot, sub, texNum } from '../../lectern/src/core/calc.js';
import { compile } from '../../lectern/src/core/expr.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- checks

const close = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function assert(ok, what) {
  if (!ok) throw new Error(`triple-general: ${what}`);
}
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const PTS = [0.13, 0.37, 0.5, 0.71, 0.94];
const sq = (x) => Math.sqrt(Math.max(0, x));
const one = () => 1;
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beat 1: under z = 3 − x − y over the triangle 0 ≤ y ≤ x ≤ 1. */
const ROOF = (x, y) => 3 - x - y;
const TRI1 = { x: [0, 1], y: [0, (x) => x] };
const V1 = integrate3(one, 0, 1, 0, (x) => x, 0, ROOF);
keyed('1', V1, 'stick-shadow volume');
for (const x of PTS) for (const y of PTS.filter((y) => y <= x)) assert(ROOF(x, y) > 0, 'roof above the floor');

/** Beats 2, 10: the first-octant tetrahedron under ax + by + cz = d. */
function tetra(a, b, c, d) {
  const [p, q, r] = [d / a, d / b, d / c]; // intercepts
  const top = (x, y) => (d - a * x - b * y) / c;
  const V = integrate3(one, 0, p, 0, (x) => (d - a * x) / b, 0, top);
  return { a, b, c, d, p, q, r, top, V };
}
const T2 = tetra(3, 8, 4, 24);
assert(T2.p === 8 && T2.q === 3 && T2.r === 6, 'intercepts 8, 3, 6');
keyed('24', T2.V, 'tetrahedron volume');
assert(close(T2.V, (T2.p * T2.q * T2.r) / 6), 'a sixth of the box');
assert(close(integrate2(one, 0, T2.p, 0, (x) => (T2.d - T2.a * x) / T2.b), (T2.p * T2.q) / 2), 'the shadow is a triangle of area pq/2');

/** Beats 3, 7, 9: x + y + z ≤ 1. */
const T1 = tetra(1, 1, 1, 1);
keyed('1/6', T1.V, 'unit tetrahedron');
const T1_X = integrate3((x) => x, 0, 1, 0, (x) => 1 - x, 0, (x, y) => 1 - x - y);
keyed('1/24', T1_X, 'triple integral of x');
/** The other order: x-sticks 0 ≤ x ≤ 1 − y − z over 0 ≤ z ≤ 1 − y, 0 ≤ y ≤ 1 (integrate3 sees (y, z, x)). */
const T1_YZ = integrate3(one, 0, 1, 0, (y) => 1 - y, 0, (y, z) => 1 - y - z);
assert(close(T1_YZ, T1.V), 'both orders give 1/6');
const T1_XBAR = T1_X / T1.V; // 1/4: the average of x over the tetrahedron
keyed('1/4', T1_XBAR, 'average x');

/** Beat 4: first-octant solid under z = 9 − y², 0 ≤ x ≤ 2. */
const CYL = (x, y) => 9 - y * y;
const CY_Y = sq(9); // 3: where the cylinder meets the floor
const V4 = integrate3(one, 0, 2, 0, CY_Y, 0, CYL);
keyed('36', V4, 'parabolic cylinder solid');
const V4_SLICE = integrate((y) => CYL(0, y), 0, CY_Y); // 18: the area of each x-slice

/** Beat 5: ∭ z dV over 0 ≤ x ≤ 1, 0 ≤ y ≤ 3x, 0 ≤ z ≤ √(9 − y²). */
const FT_V = integrate3((x, y, z) => z, 0, 1, 0, (x) => 3 * x, 0, (x, y) => sq(9 - y * y));
keyed('45/8', FT_V, 'fill-triple');
for (const y of [0, 0.5, 1.2, 2.9]) assert(close(integrate((z) => z, 0, sq(9 - y * y)), (9 - y * y) / 2), 'inner z integral');

/** Beat 6: an eighth of the unit ball with x-sticks; integrate3 sees (y, z, x). */
const BALL = integrate3(one, 0, 1, 0, (y) => sq(1 - y * y), 0, (y, z) => sq(1 - y * y - z * z));
keyed('pi/6', BALL, 'eighth of a ball');

/** Beat 8: the tetrahedron (0,0,0), (0,1,0), (1,1,0), (0,1,1). */
const V8 = [[0, 0, 0], [0, 1, 0], [1, 1, 0], [0, 1, 1]];
const E8 = [V8[0], V8[2], V8[3]].map((p) => sub(p, V8[1])); // edges from (0, 1, 0)
const DET8 = dot(E8[0], cross(E8[1], E8[2]));
const VOL8 = Math.abs(DET8) / 6;
assert([[0, 1], [0, 2], [1, 2]].every(([i, j]) => dot(E8[i], E8[j]) === 0), 'edges from (0,1,0) are perpendicular');
/** As an iterated integral: x ≥ 0, z ≥ 0, x + z ≤ y ≤ 1 (the face through the origin is y = x + z). */
const N8 = cross(sub(V8[2], V8[0]), sub(V8[3], V8[0]));
assert(V8.every((p) => close(dot(N8, p), 0) || p === V8[1]), 'face through (0,0,0), (1,1,0), (0,1,1)');
const VOL8_IT = integrate3(one, 0, 1, 0, (x) => 1 - x, (x, z) => x + z, 1);
keyed('1/6', VOL8_IT, 'tetra by iterated integral');
assert(close(VOL8, VOL8_IT), 'determinant and iterated integral agree');

/** The intermediate lines shown on the slides and in the solutions, checked against the computed integrals. */
for (const x of PTS) {
  assert(close(integrate((y) => ROOF(x, y), 0, x), 3 * x - 1.5 * x * x), 'beat 1: inner y integral 3x − 3x²/2');
  assert(close(integrate((y) => T2.top(x, y), 0, (24 - 3 * x) / 8), (24 - 3 * x) ** 2 / 64), 'beat 2: y integral (24 − 3x)²/64');
  assert(close(integrate((y) => 1 - x - y, 0, 1 - x), (1 - x) ** 2 / 2), 'x + y + z ≤ 1: (1 − x)²/2');
  assert(close(integrate((y) => x * (1 - x - y), 0, 1 - x), (x * (1 - x) ** 2) / 2), '∭ x dV: x(1 − x)²/2');
  assert(close(integrate((z) => sq(1 - x * x - z * z), 0, sq(1 - x * x), { tol: 1e-12 }), (Math.PI * (1 - x * x)) / 4, 1e-5), 'ball: a quarter disk of radius √(1 − y²)');
}
assert(close(integrate((x) => 3 * x - 1.5 * x * x, 0, 1), V1) && close(3 / 2 - 1 / 2, V1), 'beat 1: 3/2 − 1/2 = 1');
assert(close(24 ** 3 / 576, T2.V) && close(integrate((x) => (24 - 3 * x) ** 2 / 64, 0, 8), T2.V), 'beat 2: 24³/576 = 24');
assert(close(V4_SLICE, 9 * 3 - 27 / 3) && close(2 * V4_SLICE, V4), 'beat 4: [9y − y³/3]₀³ = 18, 2 · 18 = 36');
assert(close(integrate((x) => (x * (1 - x) ** 2) / 2, 0, 1), T1_X) && close((1 / 2 - 2 / 3 + 1 / 4) / 2, T1_X), '½(½ − ⅔ + ¼) = 1/24');
assert(close(integrate((x) => (1 - x) ** 2 / 2, 0, 1), T1.V), '∫ (1 − x)²/2 dx = 1/6');
assert(close((Math.PI / 4) * (2 / 3), BALL), 'ball: π/4 · 2/3 = π/6');
assert(close((27 / 2 - 9 / 4) / 2, FT_V), 'fill-triple: ½(27/2 − 9/4)');
/** The lab task: first-octant solid under x + 2y + 3z = 6. */
const LAB = tetra(1, 2, 3, 6);
assert(close(LAB.V, 6) && close(integrate((x) => (6 - x) ** 2 / 12, 0, 6), 6), 'lab: (6 − x)²/12 integrates to 6');

// ---------------------------------------------------------------- workout: volume under a plane

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a * b) / gcd(a, b);
/** a x + b y + c z = d in TeX, coefficient 1 omitted. */
const planeTex = ({ a, b, c, d }) => `${a === 1 ? '' : a}x + ${b === 1 ? '' : b}y + ${c === 1 ? '' : c}z = ${d}`;
const lin = (k, v) => (k === 1 ? v : `${k}${v}`);

function volumeItem(p, q, r) {
  const d = lcm(lcm(p, q), r);
  const T = tetra(d / p, d / q, d / r, d);
  const V = F(p * q * r, 6);
  assert(close(Number(V.n) / Number(V.d), T.V), `wo-volume ${p} ${q} ${r}`);
  const { a, b, c } = T;
  const zTop = c === 1 ? `${d} - ${lin(a, 'x')} - ${lin(b, 'y')}` : `\\frac{${d} - ${lin(a, 'x')} - ${lin(b, 'y')}}{${c}}`;
  const yTop = b === 1 ? `${d} - ${lin(a, 'x')}` : `\\frac{${d} - ${lin(a, 'x')}}{${b}}`;
  const inner = `\\frac{(${d} - ${lin(a, 'x')})^2}{${2 * b * c}}`;
  assert(close(d ** 3 / (6 * a * b * c), T.V), `wo-volume ${p} ${q} ${r}: d³/(6abc)`);
  const outer = `\\Big[-\\frac{(${d} - ${lin(a, 'x')})^3}{${6 * a * b * c}}\\Big]_0^{${p}} = \\frac{${d ** 3}}{${6 * a * b * c}}`;
  return {
    prompt: `Find the volume of the solid in the first octant under the plane $${planeTex(T)}$ (bounded by it and the three coordinate planes). Give the exact value.`,
    answer: { type: 'number', value: V.toString() },
    hints: [
      `The intercepts: set two variables to $0$. The plane meets the axes at $x = ${p}$, $y = ${q}$, $z = ${r}$.`,
      `A vertical stick runs from $z = 0$ to $z = ${zTop}$. The shadow is the triangle under the trace $${lin(a, 'x')} + ${lin(b, 'y')} = ${d}$: $0 \\le x \\le ${p}$, $0 \\le y \\le ${yTop}$.`,
    ],
    solution: [
      `Stick: $0 \\le z \\le ${zTop}$. Shadow $D$ (set $z = 0$): $0 \\le x \\le ${p}$, $0 \\le y \\le ${yTop}$. So $$V = \\iiint_E 1\\,dV = \\int_0^{${p}}\\!\\int_0^{${yTop}}\\!\\int_0^{${zTop}} dz\\,dy\\,dx.$$`,
      `Along the stick, $\\int_0^{${zTop}} dz$ is the stick's height: $$V = \\int_0^{${p}}\\!\\int_0^{${yTop}} ${zTop}\\,dy\\,dx.$$`,
      `Across the shadow, $y$ from $0$ to $${yTop}$: $$V = \\int_0^{${p}} ${inner}\\,dx = ${outer} = ${V.tex()}.$$`,
      `Check: a corner tetrahedron is a sixth of its box, $\\frac16\\cdot${p}\\cdot${q}\\cdot${r} = ${V.tex()}$.`,
    ],
  };
}
const WO_VOL = volumeItem(2, 4, 4);
assert(WO_VOL.answer.value === '16/3' && WO_VOL.prompt.includes('2x + y + z = 4'), 'wo-volume is PLAN\'s 2x + y + z = 4, 16/3');

// ---------------------------------------------------------------- scene helpers

const L = { x: 46, anchor: [0, 0.5] };
/** A left-aligned line in text style (integral limits beside the sign): compact enough to stack derivations. */
const LI = { ...L, display: false };
const CAM = [-35, 20];
/**
 * A stick along x from the yz-plane to the surface x = far(y, z): `slide([y, z], { duration })` moves it on the
 * stage clock, the far end riding on the surface.
 */
function xStick(s, sp, far, [y0, z0], { color = C.red, visible = false } = {}) {
  const g = sp.group3d({ visible });
  const ends = (y, z) => [[0, y, z], [far(y, z), y, z]];
  const seg = sp.segment(...ends(y0, z0), { color, width: 5, split: 16, parent: g });
  const lo = sp.point(ends(y0, z0)[0], { color, r: 7, parent: g });
  const hi = sp.point(ends(y0, z0)[1], { color, r: 7, parent: g });
  g.yz = [y0, z0];
  const set = ([y, z]) => {
    g.yz = [y, z];
    const [a, b] = ends(y, z);
    seg.setPoints([a, b]);
    lo.coords = a;
    hi.coords = b;
    g.redraw();
  };
  g.slide = (to, { duration = 1200 } = {}) => {
    let from = null;
    return s.clock.tween({ duration, start: () => (from = g.yz.slice()), update: (t) => { from ??= g.yz.slice(); set(from.map((v, i) => v + (to[i] - v) * t)); } });
  };
  return g;
}
/** The triangle y, z ≥ 0, y + z ≤ 1 in the yz-plane, or the quarter disk of radius 1 there. */
const yzTriangle = (sp, o) => sp.mesh((u, v) => [0, u, v * (1 - u)], { res: 12, color: C.yellow, opacity: 0.45, shade: false, strength: 1, outlineWidth: 3, ...o });
const yzQuarter = (sp, o) => sp.mesh((u, v) => [0, u * Math.cos((v * Math.PI) / 2), u * Math.sin((v * Math.PI) / 2)], { res: 16, color: C.yellow, opacity: 0.45, shade: false, strength: 1, outlineWidth: 3, ...o });
const unitSpace = (s, o) => s.space3d({ x: 700, y: 305, size: 300, range: [[0, 1.3], [0, 1.3], [0, 1.3]], ticks: 1, floor: true, ...o });

// ---------------------------------------------------------------- the lecture

export default {
  id: 'triple-general',
  title: 'Triple integrals over general regions',
  goals: [
    'Set up $\\iiint_E f\\,dV$ with a stick (from the bottom surface to the top surface) over the shadow $D$, then a double integral over $D$',
    'Tetrahedra from intercepts; solids bounded by planes, cylinders and paraboloids; volume $= \\iiint_E 1\\,dV$',
    'Read a solid from given limits (a shadow in another coordinate plane) and rewrite it in another order',
  ],
  beats: [
    // 1
    {
      id: 'stick-shadow',
      title: 'Stick, then shadow',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 300, size: 310, range: [[0, 1.3], [0, 1.3], [0, 3.3]], aspect: [1, 1, 0.42], ticks: 1, floor: true });
        const E = sp.solid({ domain: TRI1, top: ROOF, color: C.blue, opacity: 0.45, res: 20, visible: false });
        const st = E.stick(0.75, 0.3, { visible: false });
        const zHi = sp.label3d([0.75, 0.3, ROOF(0.75, 0.3) + 0.15], 'z = 3 - x - y', { color: C.red, size: 30, anchor: 'left', backing: true, visible: false });
        const zLo = sp.label3d([0.75, 0.3, 0], 'z = 0', { color: C.green, size: 30, anchor: 'right', offset: [-12, 8], backing: true, visible: false });
        const shadow = sp.region(TRI1, { visible: false });
        const r1 = s.tex('\\text{stick: } \\col{green}{0} \\le z \\le \\col{red}{3 - x - y}', { ...L, y: 80, size: 32, visible: false });
        const r2 = s.tex('\\text{shadow } D\\text{ on the floor}', { ...L, y: 140, size: 32, visible: false });
        const p = s.plane({ x: 215, y: 330, width: 250, range: [-0.2, 1.3, -0.2, 1.3], step: 0.5, labels: false, names: ['x', 'y'], visible: false });
        const R = p.region({ ...TRI1, tex: { a: '0', b: '1', lo: 'y = 0', hi: 'y = x' } }, { color: C.yellow, visible: false });
        const strip = R.strip(0.6, { visible: false, labels: false });
        const r3 = s.tex('D:\\ 0 \\le x \\le 1,\\ \\ 0 \\le y \\le x', { x: 235, y: 490, size: 30, visible: false });
        const card = s.defCard({ kind: 'theorem', title: 'Stick and shadow', x: 260, y: 170, width: 440, size: 28,
          body: 'If $E$ lies between $z = u_1(x,y)$ and $z = u_2(x,y)$ over the region $D$, then ${\\iiint_E f\\,dV = \\iint_D \\int_{u_1}^{u_2} f\\,dz\\,dA}$.', visible: false });
        const work = [
          '\\iiint_E 1\\,dV = \\int_{\\col{yellow}{0}}^{\\col{yellow}{1}}\\!\\int_{\\col{yellow}{0}}^{\\col{yellow}{x}}\\!\\int_{\\col{green}{0}}^{\\col{red}{3 - x - y}} dz\\,dy\\,dx',
          '= \\int_0^1\\!\\int_0^x (3 - x - y)\\,dy\\,dx',
          dfrac('= \\int_0^1 \\Big[3y - xy - \\frac{y^2}{2}\\Big]_{y=0}^{y=x}\\,dx'),
          dfrac('= \\int_0^1 \\Big(3x - \\frac{3x^2}{2}\\Big)\\,dx'),
          dfrac('= \\Big[\\frac{3x^2}{2} - \\frac{x^3}{2}\\Big]_0^1'),
          dfrac(`= \\frac{3}{2} - \\frac{1}{2} = \\col{green}{${texNum(V1)}}`),
        ].map((t, i) => s.tex(t, { ...LI, y: [70, 140, 220, 305, 390, 475][i], size: 30, color: i && i < 5 ? C.blue : undefined, visible: false }));
        return { sp, E, st, zHi, zLo, shadow, r1, r2, p, R, strip, r3, card, work };
      },
      steps: [
        {
          say: 'Here\'s a solid: under the plane $z = 3 - x - y${z equals three minus x minus y}, above the floor. Push a vertical stick up through it. It enters on the bottom surface and leaves through the top. Those two surfaces are the $z${z} limits.',
          do: async (s, o) => {
            await o.E.draw({ duration: 1400 });
            await o.st.draw({ duration: 900 });
            await s.all(o.zLo.fadeIn(), o.zHi.fadeIn({ delay: 300 }), o.r1.write());
            await o.st.moveTo([0.45, 0.15], { duration: 1200 });
            await o.st.moveTo([0.75, 0.3], { duration: 1200 });
          },
        },
        {
          say: 'Now look straight down. The solid\'s shadow on the floor is a region $D${D}: every stick stands somewhere on it. The shadow is on the floor, not the slanted top.',
          do: async (s, o) => {
            await s.all(o.zHi.fadeOut(), o.zLo.fadeOut(), o.E.fadeOut({ duration: 900 }), o.st.fadeOut());
            await s.all(o.shadow.fadeIn(), o.r2.write());
            await o.sp.rotate(90, 89, { duration: 1400 });
          },
        },
        {
          say: 'Describe $D${D} exactly as you did in two dimensions: vertical strips from $y = 0${y equals zero} up to the line $y = x${y equals x}, for $x${x} from zero to one.',
          do: async (s, o) => {
            await o.p.draw({ duration: 600 });
            await o.R.draw();
            await o.strip.draw();
            await o.strip.sweep(0.9, { duration: 1500 });
            await o.r3.write();
          },
        },
        {
          say: 'So the triple integral is a double integral over the shadow, with an ordinary integral along the stick inside.',
          do: async (s, o) => {
            await s.all(o.p.fadeOut(), o.r3.fadeOut(), o.r2.fadeOut(), o.r1.fadeOut());
            await o.card.reveal();
          },
          hold: 3000,
        },
        {
          say: 'Put in the limits. The stick runs from zero up to $3 - x - y${three minus x minus y}; the shadow has $y${y} from zero to $x${x}, and $x${x} from zero to one. With integrand one, the integral is the volume.',
          do: async (s, o) => {
            await s.all(o.card.fadeOut(), o.sp.rotate(...CAM, { duration: 1400 }), o.shadow.fadeOut(), o.E.fadeIn());
            await o.work[0].write({ duration: 1400 });
          },
          hold: 3000,
        },
        {
          say: 'Inside out. Along the stick, the integral of $dz${d z} is the stick\'s length, $3 - x - y${three minus x minus y}. Then $y${y} from zero to $x${x} leaves $3x - \\frac{3}{2}x^2${three x minus three halves x squared}, and the last integral is one.',
          do: async (s, o) => {
            for (const line of o.work.slice(1)) await line.write();
            await o.sp.orbit(-35, 4000);
          },
          hold: 3000,
        },
      ],
    },

    // 2
    {
      id: 'tetrahedron',
      title: 'A tetrahedron',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 310, size: 360, range: [[0, 10.2], [0, 4.4], [0, 7.6]], ticks: 1, floor: true, yaw: -40, pitch: 22, visible: false });
        const pl = sp.planeIntercepts(T2.p, T2.q, T2.r, { labels: false, visible: false });
        const ints = sp.group3d({ visible: false });
        [[T2.p, 0, 0], [0, T2.q, 0], [0, 0, T2.r]].forEach((p, i) => sp.label3d(p, String(p[i]), { parent: ints, size: 32, color: C.blue, anchor: ['above', 'above', 'left'][i], offset: [[0, -8], [10, -8], [-10, 0]][i], backing: true }));
        const dom = { x: [0, T2.p], y: [0, (x) => (T2.d - T2.a * x) / T2.b] };
        const E = sp.solid({ domain: dom, top: T2.top, color: C.blue, opacity: 0.25, res: 16, walls: false, visible: false });
        const shadow = sp.region(dom, { visible: false });
        const st = E.stick(2.5, 1, { visible: false });
        const r0 = s.tex(planeTex(T2), { ...L, y: 75, size: 36, visible: false });
        const r1 = s.tex(dfrac(`\\text{stick: } 0 \\le z \\le \\frac{${T2.d} - ${T2.a}x - ${T2.b}y}{${T2.c}}`), { ...L, y: 160, size: 30, visible: false });
        const r2 = s.tex(`\\text{shadow: } ${T2.a}x + ${T2.b}y \\le ${T2.d}`, { ...L, y: 245, size: 30, color: C.yellow, visible: false });
        const r2b = s.tex(dfrac(`0 \\le x \\le ${T2.p},\\ \\ 0 \\le y \\le \\frac{${T2.d} - ${T2.a}x}{${T2.b}}`), { ...L, y: 315, size: 30, visible: false });
        const work = [
          'V = \\iiint_E 1\\,dV',
          `= \\int_0^{${T2.p}}\\!\\int_0^{\\col{yellow}{(${T2.d} - ${T2.a}x)/${T2.b}}}\\!\\int_0^{\\col{red}{(${T2.d} - ${T2.a}x - ${T2.b}y)/${T2.c}}} dz\\,dy\\,dx`,
          dfrac(`= \\int_0^{${T2.p}}\\!\\int_0^{(${T2.d} - ${T2.a}x)/${T2.b}} \\frac{${T2.d} - ${T2.a}x - ${T2.b}y}{${T2.c}}\\,dy\\,dx`),
          dfrac(`= \\int_0^{${T2.p}} \\frac{(${T2.d} - ${T2.a}x)^2}{64}\\,dx`),
          dfrac(`= \\Big[-\\frac{(${T2.d} - ${T2.a}x)^3}{576}\\Big]_0^{${T2.p}}`),
          dfrac(`= \\frac{${T2.d}^3}{576} = \\col{green}{${texNum(T2.V)}}`),
          dfrac(`= \\frac{1}{6}\\cdot ${T2.p}\\cdot ${T2.q}\\cdot ${T2.r}`),
        ].map((t, i) => s.tex(t, { ...LI, y: [60, 118, 195, 280, 365, 448, 528][i], size: 30, color: [undefined, undefined, C.blue, C.blue, C.blue, undefined, C.muted][i], visible: false }));
        const sixth = s.text('a sixth of the box', { ...L, x: 262, y: 528, size: 28, color: C.muted, visible: false });
        const box = sp.cuboid([0, 0, 0], [T2.p, T2.q, T2.r], { color: C.muted, opacity: 0.08, visible: false });
        return { sp, pl, ints, E, shadow, st, r0, r1, r2, r2b, work, sixth, box };
      },
      steps: [
        {
          say: 'The plane $3x + 8y + 4z = 24${three x plus eight y plus four z equals twenty-four} cuts off a tetrahedron in the first octant. Set two variables to zero to find the intercepts: eight, three, and six. The top of every stick is the plane solved for $z${z}.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r0.write());
            await o.pl.draw();
            await o.ints.fadeIn();
            await o.r1.write();
            await o.st.draw();
            await o.st.moveTo([5, 0.6], { duration: 1500 });
          },
        },
        {
          say: 'The shadow is the triangle where the plane meets the floor. Put $z = 0${z equals zero}: the line $3x + 8y = 24${three x plus eight y equals twenty-four}. So $y${y} runs up to that line, and $x${x} from zero to eight.',
          do: async (s, o) => {
            await s.all(o.shadow.fadeIn(), o.r2.write());
            await o.r2b.write();
            await o.st.moveTo([1.5, 1.8], { duration: 1500 });
          },
        },
        {
          say: 'Now assemble the volume: the triple integral of one over the solid, with the stick\'s limits innermost, then the shadow\'s limits for $y${y} and for $x${x}.',
          do: async (s, o) => {
            await s.all(o.r0.fadeOut(), o.r1.fadeOut(), o.r2.fadeOut(), o.r2b.fadeOut());
            await o.work[0].write();
            await o.work[1].write({ duration: 1400 });
          },
          hold: 3000,
        },
        {
          say: 'Inside out. The $z${z} integral is the stick\'s height. The $y${y} integral leaves $\\frac{(24 - 3x)^2}{64}${twenty-four minus three x, squared, over sixty-four}, and the last integral gives twenty-four.',
          do: async (s, o) => {
            for (const line of o.work.slice(2, 6)) await line.write();
          },
          hold: 3000,
        },
        {
          say: 'That\'s a sixth of the box with the same corners, eight times three times six, as it is for every corner tetrahedron.',
          do: async (s, o) => {
            await s.all(o.work[6].write(), o.sixth.fadeIn());
            await o.box.fadeIn({ shift: [0, 0] });
            await o.sp.orbit(-35, 4000);
          },
        },
      ],
    },

    // 3
    {
      id: 'try-triple-bounds',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Picture a vertical stick inside this tetrahedron: where does it come out?',
      prompt: 'For the tetrahedron $x + y + z \\le 1$ in the first octant, a vertical stick at $(x, y)$ runs over which $z$ values?',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 315, size: 400, range: [[0, 1.25], [0, 1.25], [0, 1.25]], ticks: 1, floor: true, yaw: CAM[0], pitch: CAM[1] });
        sp.planeIntercepts(1, 1, 1, { labels: false });
        const E = sp.solid({ domain: { x: [0, 1], y: [0, (x) => 1 - x] }, top: T1.top, color: C.blue, opacity: 0.12, walls: false });
        E.stick(0.35, 0.3);
        sp.label3d([1, 0, 0], '1', { size: 42, anchor: 'below' });
        sp.label3d([0, 1, 0], '1', { size: 42, anchor: 'below' });
        sp.label3d([0, 0, 1], '1', { size: 42, anchor: 'left', offset: [-14, 0] });
      },
      answer: { type: 'choice', value: 'a' },
      choices: [
        { id: 'a', label: '$0 \\le z \\le 1 - x - y$', why: 'Right: the stick starts on the floor and leaves through the slanted face $x + y + z = 1$, solved for $z$.' },
        { id: 'b', label: '$0 \\le z \\le 1$', why: 'That\'s the unit cube, not the tetrahedron: the stick would poke out through the slanted face.' },
        { id: 'c', label: '$0 \\le z \\le 1 - x$', why: 'The top depends on $y$ too: the face is $z = 1 - x - y$.' },
        { id: 'd', label: '$x + y \\le z \\le 1$', why: 'That\'s the region above the plane $z = x + y$, a different solid: the tetrahedron sits on the floor.' },
      ],
      hint: 'Solve $x + y + z = 1$ for $z$.',
      solution: [
        'The stick enters on the floor, $z = 0$, and leaves through the slanted face. Solving $x + y + z = 1$ for $z$ gives the top: $z = 1 - x - y$.',
        'The shadow is the triangle $0 \\le x \\le 1$, $0 \\le y \\le 1 - x$. So $$\\iiint_E f\\,dV = \\int_0^1\\!\\!\\int_0^{1-x}\\!\\!\\int_0^{1-x-y} f\\,dz\\,dy\\,dx.$$',
        `With $f = 1$ that's the volume: $$\\iiint_E 1\\,dV = \\int_0^1\\!\\!\\int_0^{1-x} (1 - x - y)\\,dy\\,dx = \\int_0^1 \\frac{(1-x)^2}{2}\\,dx = ${texNum(T1.V)}.$$`,
        `With $f = x$ (constant along the stick): $$\\iiint_E x\\,dV = \\int_0^1\\!\\!\\int_0^{1-x} x(1 - x - y)\\,dy\\,dx = \\int_0^1 \\frac{x(1-x)^2}{2}\\,dx = \\frac12\\Big(\\frac12 - \\frac23 + \\frac14\\Big) = ${texNum(T1_X)}.$$`,
      ],
    },

    // 4
    {
      id: 'cylinder-solid',
      title: 'A solid with curved sides',
      scene(s) {
        const sp = s.space3d({ x: 700, y: 305, size: 315, range: [[0, 2.6], [0, 3.5], [0, 9.6]], aspect: [1, 1, 0.38], ticks: 1, floor: true, yaw: -40, pitch: 20, visible: false });
        const cyl = sp.surface(CYL, { domain: [-0.3, 2.6, 0, 3.2], color: C.blue, opacity: 0.35, mesh: 6, res: 24, visible: false });
        const E = sp.solid({ domain: [0, 2, 0, CY_Y], top: CYL, color: C.teal, opacity: 0.75, res: 20, visible: false });
        const shadow = sp.region([0, 2, 0, CY_Y], { visible: false });
        const st = E.stick(1, 1.2, { visible: false });
        const lab = sp.label3d([2.6, 0, 9], 'z = 9 - y^2', { color: C.blue, size: 32, anchor: 'left', backing: true, visible: false });
        const r1 = s.tex('\\text{no } x\\text{: a parabolic cylinder}', { ...L, y: 80, size: 30, visible: false });
        const r2 = s.tex('\\text{stick: } 0 \\le z \\le 9 - y^2', { ...L, y: 170, size: 32, visible: false });
        const r3 = s.tex(`\\text{shadow: } 0 \\le x \\le 2,\\ 0 \\le y \\le ${texNum(CY_Y)}`, { ...L, y: 240, size: 30, color: C.yellow, visible: false });
        const r4 = s.tex(`\\iiint_E 1\\,dV = \\int_0^2\\!\\int_0^{${texNum(CY_Y)}}\\!\\int_0^{9 - y^2} dz\\,dy\\,dx`, { ...LI, y: 240, size: 30, visible: false });
        const r5 = [
          `= \\int_0^2\\!\\!\\int_0^{${texNum(CY_Y)}} (9 - y^2)\\,dy\\,dx`,
          dfrac(`= \\int_0^2 \\Big[9y - \\frac{y^3}{3}\\Big]_{0}^{${texNum(CY_Y)}}\\,dx`),
          '= \\int_0^2 (27 - 9)\\,dx',
          `= 2\\cdot ${texNum(V4_SLICE)} = \\col{green}{${texNum(V4)}}`,
        ].map((t, i) => s.tex(t, { ...LI, y: [310, 385, 455, 515][i], size: 30, color: i < 3 ? C.blue : undefined, visible: false }));
        return { sp, cyl, E, shadow, st, lab, r1, r2, r3, r4, r5 };
      },
      steps: [
        {
          say: 'The surface $z = 9 - y^2${z equals nine minus y squared} has no $x${x} in it. So every slice $x = c${x equals c} looks the same: it\'s a parabola pushed along the $x${x}-axis, a parabolic cylinder.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.r1.write());
            await s.all(o.cyl.grow({ duration: 1600, along: 'u' }), o.lab.fadeIn({ delay: 1000 }));
          },
        },
        {
          say: 'Cut it off with the planes $x = 0${x equals zero} and $x = 2${x equals two}, in the first octant. A stick runs from the floor up to the cylinder, and the shadow is a rectangle: $y${y} stops where the cylinder hits the floor, at three.',
          do: async (s, o) => {
            await s.all(o.cyl.setOpacity(0.12), o.lab.fadeOut(), o.E.draw({ duration: 1400 }));
            await s.all(o.st.draw(), o.r2.write());
            await s.all(o.shadow.fadeIn(), o.r3.write());
            await o.st.moveTo([1.6, 2.5], { duration: 1400 });
          },
        },
        {
          say: 'Assemble it: the triple integral of one, with the stick innermost, from zero to $9 - y^2${nine minus y squared}, then $y${y} from zero to three and $x${x} from zero to two.',
          do: async (s, o) => {
            await s.all(o.r1.fadeOut(), o.r2.shift(0, -80), o.r3.shift(0, -80));
            await o.r4.write({ duration: 1300 });
          },
          hold: 3000,
        },
        {
          say: 'Up the stick, the integral is its height, $9 - y^2${nine minus y squared}. The $y${y} integral is the area of each slice: twenty-seven minus nine, eighteen. And two units of $x${x} make thirty-six.',
          do: async (s, o) => {
            for (const r of o.r5) await r.write();
            await o.sp.orbit(-30, 4000);
          },
          hold: 3000,
        },
      ],
    },

    // lab
    {
      id: 'lab-triple',
      kind: 'lab',
      title: 'Sticks and shadows in the lab',
      say: 'Let\'s set up a triple integral in the calculator. It draws the solid your bounds describe, so you can see whether the stick and the shadow are right.',
      prompt: 'The lab\u2019s **integrals calculator** draws the solid $E$ from your bounds, $z$ innermost (the stick), then $y$ and $x$ (the shadow). With $f = 1$ the integral is the volume.',
      tool: 'integrals',
      hide: ['presets', 'notes', 'sys', 'riemann', 'n', 'strip'],
      example: {
        values: { sys: 'rect3', f: '1', r3_o: ['0', '2'], r3_m: ['0', '3'], r3_i: ['0', '9 - y^2'], element: true },
        steps: [
          { note: 'The solid from the slide: a stick from the floor $z = 0$ up to the cylinder $z = 9 - y^2$, over the rectangle $0 \\le x \\le 2$, $0 \\le y \\le 3$. The volume is $36$.' },
          { note: 'A slanted roof: the plane $3x + 8y + 4z = 24$. The stick stops at $z = \\frac{24 - 3x - 8y}{4}$; the shadow is the triangle under the line where the roof meets the floor, $3x + 8y = 24$. Volume $24$.', values: { r3_o: ['0', '8'], r3_m: ['0', '(24 - 3x)/8'], r3_i: ['0', '(24 - 3x - 8y)/4'] } },
        ],
      },
      task: {
        prompt: 'Find the volume of the solid in the first octant under the plane $x + 2y + 3z = 6$: type the stick ($z$), then the shadow ($y$, then $x$), with $f = 1$.',
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.value !== 'number') return false;
          if (!h.sameExpr(v.f, '1', ['x', 'y', 'z'])) return 'Use $f = 1$, so the integral is the volume.';
          if (!h.near(v.r3_i?.[0], 0) || !h.sameExpr(v.r3_i?.[1], '(6 - x - 2y)/3', ['x', 'y'])) return 'The stick runs from the floor $z = 0$ up to the plane: solve $x + 2y + 3z = 6$ for $z$.';
          if (!h.near(v.r3_m?.[0], 0) || !h.sameExpr(v.r3_m?.[1], '(6 - x)/2', ['x'])) return 'The stick is right. Now the shadow: the plane meets the floor ($z = 0$) along $x + 2y = 6$; for a fixed $x$, $y$ runs from $0$ up to that line.';
          if (!h.near(v.r3_o?.[0], 0) || !h.near(v.r3_o?.[1], 6)) return 'Last, $x$: from $0$ to where the line $x + 2y = 6$ meets the $x$-axis.';
          return h.near(r.value, 6, 1e-4) || `The value is $${r.value.toFixed(4)}$; check the bounds again.`;
        },
        hint: 'Stick: $0 \\le z \\le \\frac{6 - x - 2y}{3}$. Shadow: the triangle in the $xy$-plane cut off by $x + 2y = 6$.',
        solution: { values: { r3_o: ['0', '6'], r3_m: ['0', '(6 - x)/2'], r3_i: ['0', '(6 - x - 2y)/3'] }, note: 'Stick from $z = 0$ to $z = \\frac{6 - x - 2y}{3}$; shadow $0 \\le y \\le \\frac{6 - x}{2}$, $0 \\le x \\le 6$: $$\\iiint_E 1\\,dV = \\int_0^6\\!\\!\\int_0^{(6-x)/2}\\!\\!\\int_0^{(6-x-2y)/3} dz\\,dy\\,dx = \\int_0^6\\!\\!\\int_0^{(6-x)/2} \\frac{6 - x - 2y}{3}\\,dy\\,dx = \\int_0^6 \\frac{(6-x)^2}{12}\\,dx = 6.$$' },
        success: '**Volume $6$**: $\\int_0^6 \\frac{(6-x)^2}{12}\\,dx = \\frac{6^3}{36} = 6$, which is $\\frac16 \\cdot 6 \\cdot 3 \\cdot 2$, a sixth of the box through the intercepts, as it must be for a tetrahedron. The stick comes from the roof, the shadow from where the roof meets the floor.',
      },
    },

    // 5
    {
      id: 'fill-triple',
      kind: 'blanks',
      title: 'Inside out',
      say: 'Inside first: integrate along the stick, then what\'s left is a double integral.',
      prompt: 'Let $E = \\{(x,y,z) : 0 \\le x \\le 1,\\ 0 \\le y \\le 3x,\\ 0 \\le z \\le \\sqrt{9 - y^2}\\}$. Do the inner integral (an expression in $y$, typed like `(4 - y^2)/3`), then give the value of $\\iiint_E z\\,dV$.',
      lines: [
        ['\\iiint_E z\\,dV = \\int_0^1\\!\\!\\int_0^{3x}\\!\\!\\int_0^{\\sqrt{9 - y^2}} z\\,dz\\,dy\\,dx'],
        [
          {
            tex: '= \\int_0^1\\!\\!\\int_0^{3x} \\blank{inner}\\,dy\\,dx = \\blank{val}',
            blanks: {
              inner: { answer: { type: 'expr', value: '(9 - y^2)/2', vars: ['y'], domain: [-2.9, 2.9] }, width: 4, hint: '$\\int_0^{\\sqrt{9 - y^2}} z\\,dz = \\Big[\\frac{z^2}{2}\\Big]_0^{\\sqrt{9-y^2}}$.' },
              val: { answer: { type: 'number', value: keyed('45/8', FT_V, 'fill key') }, width: 2.6, hint: 'The middle integral is $\\int_0^{3x}\\frac{9 - y^2}{2}\\,dy = \\frac{27x - 9x^3}{2}$.' },
            },
          },
        ],
      ],
      solution: [
        'The limits, read from $E$: $z$ (the stick) from $0$ to $\\sqrt{9 - y^2}$, then $y$ from $0$ to $3x$, then $x$ from $0$ to $1$: $$\\iiint_E z\\,dV = \\int_0^1\\!\\!\\int_0^{3x}\\!\\!\\int_0^{\\sqrt{9-y^2}} z\\,dz\\,dy\\,dx.$$',
        'Along the stick: $\\int_0^{\\sqrt{9-y^2}} z\\,dz = \\Big[\\frac{z^2}{2}\\Big]_0^{\\sqrt{9-y^2}} = \\frac{9 - y^2}{2}$. The square root disappears when you square it.',
        'Then $y$: $\\int_0^{3x} \\frac{9 - y^2}{2}\\,dy = \\Big[\\frac{9y}{2} - \\frac{y^3}{6}\\Big]_0^{3x} = \\frac{27x}{2} - \\frac{27x^3}{6} = \\frac{27x - 9x^3}{2}$.',
        `Last, $x$: $\\int_0^1 \\frac{27x - 9x^3}{2}\\,dx = \\frac12\\Big[\\frac{27x^2}{2} - \\frac{9x^4}{4}\\Big]_0^1 = \\frac12\\left(\\frac{27}{2} - \\frac{9}{4}\\right) = ${texNum(FT_V)}$.`,
      ],
    },

    // 6
    {
      id: 'bounds-to-picture',
      title: 'From limits to a solid',
      scene(s) {
        const sp = unitSpace(s, { x: 700, y: 320, size: 285, yaw: -50, pitch: 20 });
        const disk = yzQuarter(sp, { visible: false });
        const ball = sp.parametric(P.sphere({ r: 1, theta: [0, Math.PI / 2], phi: [0, Math.PI / 2] }), { color: C.blue, opacity: 0.45, mesh: [4, 4], res: [16, 12], visible: false });
        const st = xStick(s, sp, (y, z) => sq(1 - y * y - z * z), [0.35, 0.3]);
        const limTex = (f) => `= \\int_0^1\\!\\!\\int_0^{\\sqrt{1-y^2}}\\!\\!\\int_0^{\\sqrt{1-y^2-z^2}} ${f}\\;\\;\\part{dx}{dx}\\;\\;\\part{dzdy}{dz\\,dy}`;
        const lim0 = s.tex('\\iiint_E f\\,dV', { ...LI, y: 55, size: 30, visible: false });
        const lim = s.tex(limTex('f'), { ...L, y: 125, size: 28, visible: false });
        lim.one = limTex('1');
        const r1 = s.tex('\\text{outer: } 0 \\le y \\le 1,\\ 0 \\le z \\le \\sqrt{1 - y^2}', { ...L, y: 205, size: 28, color: C.yellow, visible: false });
        const r1b = s.text('a quarter disk in the yz-plane', { ...L, y: 255, size: 30, color: C.muted, visible: false });
        const r2 = s.tex('\\text{stick: } 0 \\le x \\le \\sqrt{1 - y^2 - z^2}', { ...L, y: 335, size: 30, color: C.red, visible: false });
        const r2b = s.text('out to the sphere x² + y² + z² = 1', { ...L, y: 385, size: 30, color: C.muted, visible: false });
        const e1 = s.tex('= \\int_0^1\\!\\int_0^{\\sqrt{1-y^2}} \\sqrt{1 - y^2 - z^2}\\,dz\\,dy', { ...LI, y: 215, size: 30, color: C.blue, visible: false });
        const e1n = s.tex('\\text{quarter disk, radius } \\sqrt{1 - y^2}', { ...LI, y: 265, size: 28, color: C.muted, visible: false });
        const e2 = s.tex(dfrac('= \\int_0^1 \\frac{\\pi}{4}(1 - y^2)\\,dy'), { ...LI, y: 330, size: 30, color: C.blue, visible: false });
        const e3 = s.tex(dfrac('= \\frac{\\pi}{4}\\Big[y - \\frac{y^3}{3}\\Big]_0^1'), { ...LI, y: 410, size: 30, color: C.blue, visible: false });
        const e4 = s.tex(dfrac(`= \\frac{\\pi}{4}\\cdot\\frac{2}{3} = \\col{green}{${texNum(BALL)}}`), { ...LI, y: 495, size: 30, visible: false });
        return { sp, disk, ball, st, lim0, lim, r1, r1b, r2, r2b, e1, e1n, e2, e3, e4 };
      },
      steps: [
        {
          say: 'Now go backwards: limits first, picture second. Read the outer two limits. They describe a region in the plane of their variables, here $y${y} and $z${z}: $y${y} from zero to one, and $z${z} from zero up to $\\sqrt{1 - y^2}${root one minus y squared}. A quarter disk, in the $yz${y z}-plane.',
          do: async (s, o) => {
            await s.all(o.lim0.write(), o.lim.write({ duration: 1400 }), o.sp.draw());
            await s.ring([o.lim, 'dzdy'], { color: 'yellow' });
            await o.r1.write();
            await s.all(o.disk.grow({ duration: 1200 }), o.r1b.fadeIn());
          },
        },
        {
          say: 'The inner limit is the stick, and it points along $x${x}: from the $yz${y z}-plane out to $x = \\sqrt{1 - y^2 - z^2}${x equals root one minus y squared minus z squared}. That\'s the sphere of radius one.',
          do: async (s, o) => {
            await s.all(o.r2.write(), s.ring([o.lim, 'dx'], { color: 'red' }));
            await o.st.draw();
            await o.st.slide([0.7, 0.2], { duration: 1300 });
            await o.st.slide([0.15, 0.75], { duration: 1500 });
            await o.r2b.fadeIn();
          },
        },
        {
          say: 'Sweep the stick over the quarter disk and it fills an eighth of the unit ball. With integrand one, the integral is the volume of that solid.',
          do: async (s, o) => {
            await s.all(o.ball.grow({ duration: 1600, along: 'v' }), o.st.slide([0.4, 0.4], { duration: 1600 }), o.r1.fadeOut(), o.r1b.fadeOut(), o.r2.fadeOut(), o.r2b.fadeOut());
            await s.all(o.lim0.swap('\\iiint_E 1\\,dV'), o.lim.swap(o.lim.one));
          },
          hold: 3000,
        },
        {
          say: 'Along the stick, the integral is its length, $\\sqrt{1 - y^2 - z^2}${root one minus y squared minus z squared}. For a fixed $y${y}, the $z${z} integral of that is the area under a quarter circle of radius $\\sqrt{1 - y^2}${root one minus y squared}: $\\frac{\\pi}{4}(1 - y^2)${pi over four times one minus y squared}.',
          do: async (s, o) => {
            await o.e1.write();
            await o.e1n.fadeIn();
            await o.e2.write();
          },
          hold: 3000,
        },
        {
          say: 'The last integral gives $\\frac{\\pi}{4}\\cdot\\frac{2}{3}${pi over four times two thirds}, which is pi over six: an eighth of four thirds pi, the volume of the unit ball.',
          do: async (s, o) => {
            await o.e3.write();
            await o.e4.write();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 7
    {
      id: 'order-change-3d',
      title: 'Another order',
      scene(s) {
        const sp = unitSpace(s, { x: 702, y: 320, size: 280, yaw: -50, pitch: 20 });
        const pl = sp.planeIntercepts(1, 1, 1, { labels: false, opacity: 0.25 });
        const zs = sp.solid({ domain: { x: [0, 1], y: [0, (x) => 1 - x] }, top: T1.top, color: C.blue, opacity: 0.1, walls: false });
        const zst = zs.stick(0.3, 0.3);
        const floor = sp.region({ x: [0, 1], y: [0, (x) => 1 - x] }, { opacity: 0.3 });
        const tri = yzTriangle(sp, { visible: false });
        const st = xStick(s, sp, (y, z) => 1 - y - z, [0.3, 0.3]);
        const a = [
          '\\iiint_E 1\\,dV = \\int_0^1\\!\\!\\int_0^{1-x}\\!\\!\\int_0^{1-x-y} dz\\,dy\\,dx',
          '= \\int_0^1\\!\\!\\int_0^{1-x} (1 - x - y)\\,dy\\,dx',
          dfrac(`= \\int_0^1 \\frac{(1-x)^2}{2}\\,dx = ${texNum(T1.V)}`),
        ].map((t, i) => s.tex(t, { ...LI, y: [55, 112, 178][i], size: 30 }));
        const cap = s.text('z-sticks over the floor', { ...L, y: 240, size: 30, color: C.muted });
        const b = [
          '\\iiint_E 1\\,dV = \\int_0^1\\!\\!\\int_0^{1-y}\\!\\!\\int_0^{1-y-z} dx\\,dz\\,dy',
          '= \\int_0^1\\!\\!\\int_0^{1-y} (1 - y - z)\\,dz\\,dy',
          dfrac(`= \\int_0^1 \\frac{(1-y)^2}{2}\\,dy = \\col{green}{${texNum(T1_YZ)}}`),
        ].map((t, i) => s.tex(t, { ...LI, y: [300, 398, 462][i], size: 30, color: i === 1 ? C.blue : undefined, visible: false }));
        const capb = s.text('x-sticks over the yz-plane', { ...L, y: 348, size: 30, color: C.muted, visible: false });
        const six = s.text('Six orders: stick first, then strip.', { ...L, y: 535, size: 30, width: 440, align: 'left', visible: false });
        return { sp, pl, zs, zst, floor, tri, st, a, cap, b, capb, six };
      },
      steps: [
        {
          say: 'Back to the tetrahedron $x + y + z \\le 1${x plus y plus z at most one}. So far the sticks have been vertical, over a shadow on the floor. Nothing forces that. Turn the sticks to point along $x${x} instead.',
          do: async (s, o) => {
            await s.all(o.zst.fadeOut(), o.floor.fadeOut());
            await s.all(o.tri.grow({ duration: 1200 }), o.st.draw());
            await o.st.slide([0.6, 0.15], { duration: 1300 });
            await o.st.slide([0.15, 0.55], { duration: 1300 });
          },
        },
        {
          say: 'Now each stick runs from the $yz${y z}-plane out to the slanted face, $x = 1 - y - z${x equals one minus y minus z}. The shadow is the triangle in the $yz${y z}-plane under the line $y + z = 1${y plus z equals one}: $z${z} from zero to $1 - y${one minus y}, and $y${y} from zero to one.',
          do: async (s, o) => {
            await s.all(o.b[0].write({ duration: 1400 }), o.capb.fadeIn());
            await o.st.slide([0.3, 0.3], { duration: 1000 });
          },
          hold: 3000,
        },
        {
          say: 'Integrate along the stick, then across the shadow. It\'s the same computation with the letters renamed, so it\'s the same volume: one sixth.',
          do: async (s, o) => {
            await o.b[1].write();
            await o.b[2].write();
          },
          hold: 2500,
        },
        {
          say: 'Any of the six orders works, as long as you redo the stick and the shadow for each one. Pick the order that makes the limits simplest.',
          do: async (s, o) => {
            await o.six.fadeIn();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 8
    {
      id: 'try-tetra-4pts',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Look for a corner where three edges meet at right angles.',
      prompt: 'Find the volume of the tetrahedron with vertices $(0,0,0)$, $(0,1,0)$, $(1,1,0)$ and $(0,1,1)$. Give the exact value.',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 285, size: 380, range: [[0, 1.3], [0, 1.3], [0, 1.3]], ticks: 1, floor: true, yaw: -55, pitch: 24 });
        const [O, A, B, Cc] = V8;
        sp.path({ lines: [[O, A], [O, B], [O, Cc], [A, B], [A, Cc], [B, Cc]] }, { color: C.blue, width: 4 });
        sp.quad([O, B, Cc, Cc], { color: C.blue, opacity: 0.2 });
        sp.quad([A, B, Cc, Cc], { color: C.blue, opacity: 0.2 });
        const at = [{ anchor: 'left', offset: [-10, -16] }, { anchor: 'right', offset: [10, -18] }, { anchor: 'left' }, { anchor: 'above' }];
        V8.forEach((p, i) => {
          sp.point(p, { color: i === 1 ? C.red : C.blue, r: 8 });
          sp.label3d(p, `(${p.join(',')})`, { size: 40, ...at[i], backing: true });
        });
      },
      answer: { type: 'number', value: keyed('1/6', VOL8, 'tetra 4pts') },
      hint: 'From $(0,1,0)$ the edges are $\\langle 0,-1,0\\rangle$, $\\langle 1,0,0\\rangle$ and $\\langle 0,0,1\\rangle$: mutually perpendicular, each of length $1$.',
      solution: [
        'At $(0,1,0)$ three edges meet: $\\langle 0,-1,0\\rangle$, $\\langle 1,0,0\\rangle$, $\\langle 0,0,1\\rangle$. They\'re mutually perpendicular with length $1$, so this is a corner tetrahedron of a unit cube.',
        `Its volume is $\\frac16$ of the box: $\\frac16\\left|\\det\\begin{bmatrix}0&-1&0\\\\1&0&0\\\\0&0&1\\end{bmatrix}\\right| = \\frac16\\cdot${Math.abs(DET8)} = ${texNum(VOL8)}$.`,
        `Check with an iterated integral: the face through the origin is $y = x + z$, so the solid is $x, z \\ge 0$, $x + z \\le y \\le 1$. A stick along $y$ enters on that face, $y = x + z$, and leaves at $y = 1$; its shadow in the $xz$-plane is the triangle $0 \\le x \\le 1$, $0 \\le z \\le 1 - x$. So $$\\iiint_E 1\\,dV = \\int_0^1\\!\\!\\int_0^{1-x}\\!\\!\\int_{x+z}^{1} dy\\,dz\\,dx = \\int_0^1\\!\\!\\int_0^{1-x} (1 - x - z)\\,dz\\,dx = \\int_0^1 \\frac{(1-x)^2}{2}\\,dx = ${texNum(VOL8_IT)}.$$`,
      ],
    },

    // 9
    {
      id: 'mistake-not-volume',
      title: 'The trap: the integrand matters',
      scene(s) {
        const sp = unitSpace(s, { x: 690, size: 290, yaw: -45, pitch: 22 });
        const dom = { x: [0, 1], y: [0, (x) => 1 - x] };
        const plain = sp.solid({ domain: dom, top: T1.top, color: C.blue, opacity: 0.55, res: 16 });
        const dens = sp.solid({ domain: dom, top: T1.top, colorBy: (x) => Math.min(1, Math.max(0, x)), colors: [C.blue, C.teal, C.green, C.yellow, C.orange], opacity: 0.8, res: 16, visible: false });
        const one = s.tex(dfrac(`\\iiint_E 1\\,dV = \\int_0^1\\!\\int_0^{1-x}\\!\\int_0^{1-x-y} dz\\,dy\\,dx = ${texNum(T1.V)}`), { ...LI, y: 68, size: 30 });
        const vol = s.text('the volume', { ...L, y: 122, size: 28, color: C.green });
        const bad = s.tex('\\iiint_E x\\,dV = \\int_0^1\\!\\int_0^{1-x}\\!\\int_0^{1-x-y} x\\,dz\\,dy\\,dx', { ...LI, y: 178, size: 30, color: C.yellow, visible: false });
        const d = [
          '= \\int_0^1\\!\\!\\int_0^{1-x} x(1 - x - y)\\,dy\\,dx',
          dfrac('= \\int_0^1 \\frac{x(1-x)^2}{2}\\,dx'),
          dfrac(`= \\frac12\\Big(\\frac12 - \\frac23 + \\frac14\\Big) = \\col{yellow}{${texNum(T1_X)}}`),
        ].map((t, i) => s.tex(t, { ...LI, y: [235, 305, 385][i], size: 30, color: i < 2 ? C.blue : undefined, visible: false }));
        const stamp = s.stamp('not a volume', { x: 320, y: 470, size: 30 });
        const avg = s.tex(`= \\underbrace{${texNum(T1_XBAR)}}_{\\text{average } x}\\cdot\\underbrace{${texNum(T1.V)}}_{\\text{volume}}`, { ...L, y: 370, size: 34, visible: false });
        const avgNote = s.tex(dfrac('\\text{average } f = \\frac{1}{\\text{vol}(E)}\\iiint_E f\\,dV'), { ...LI, y: 486, size: 28, color: C.muted, visible: false });
        const note = s.text('Only the integrand 1 gives volume.', { ...L, y: 548, size: 30, color: C.muted, visible: false });
        return { sp, plain, dens, one, vol, bad, d, stamp, avg, avgNote, note };
      },
      steps: [
        {
          say: 'Here\'s the trap. Take the same tetrahedron, with the same stick and the same shadow, but integrate $x${x} instead of one.',
          do: async (s, o) => {
            await o.bad.write({ duration: 1300 });
          },
          hold: 2500,
        },
        {
          say: 'Along the stick, $x${x} is a constant, so the inner integral is $x${x} times the stick\'s length. Then integrate over $y${y}, then over $x${x}: one twenty-fourth.',
          do: async (s, o) => {
            for (const line of o.d) await line.write();
          },
          hold: 3000,
        },
        {
          say: 'That number is not a volume. The integral of one is the volume, one sixth; the integral of $x${x} adds up the values of $x${x} over the solid.',
          do: async (s, o) => {
            await o.stamp.slam();
          },
        },
        {
          say: 'Think of $x${x} as a density that grows as you move out along the $x${x}-axis. The integral adds up density times little volume: here it\'s the average value of $x${x}, one quarter, times the volume. Only the integrand one gives volume.',
          do: async (s, o) => {
            await s.all(o.d[0].fadeOut(), o.d[1].fadeOut(), o.stamp.fadeOut(), o.d[2].shift(0, -135), o.plain.fadeOut(), o.dens.fadeIn());
            await o.avg.write({ duration: 1400 });
            await o.avgNote.fadeIn();
            await o.note.fadeIn();
            await o.sp.orbit(-30, 4000);
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-volume',
      kind: 'workout',
      title: 'Work it out',
      say: 'Find the intercepts first, then set up the stick and the shadow.',
      ...WO_VOL,
      generate(rand) {
        for (;;) {
          const [p, q, r] = [rand.int(1, 6), rand.int(1, 6), rand.int(1, 6)];
          const d = lcm(lcm(p, q), r);
          if (d > 24 || (p === q && q === r)) continue;
          return volumeItem(p, q, r);
        }
      },
    },

    // 11
    {
      id: 'cp-stick',
      kind: 'explain',
      title: 'Explain it back',
      say: 'Before we wrap up, explain the method in your own words.',
      prompt: 'Describe the stick-and-shadow method for setting up a triple integral $\\iiint_E f\\,dV$.',
      points: [
        'Pick the stick direction (usually $z$)',
        'Find the surface where the stick enters $E$ and the one where it leaves: those are the inner limits, functions of the other two variables',
        'Project $E$ onto the coordinate plane of the other two variables to get the shadow $D$',
        'Set up the double integral over $D$ with strips, as in two dimensions; the outer limits are constants',
      ],
    },

    // 12
    {
      id: 'summary-triple',
      title: 'What you have now',
      scene(s) {
        const a = s.space3d({ x: 190, y: 255, size: 180, range: [[0, 1.3], [0, 1.3], [0, 3.3]], aspect: [1, 1, 0.42], ticks: 0, floor: true, visible: false });
        const E = a.solid({ domain: TRI1, top: ROOF, color: C.blue, opacity: 0.45, res: 16, visible: false });
        const st = E.stick(0.7, 0.3, { visible: false });
        const p = s.plane({ x: 480, y: 255, width: 220, range: [-0.2, 1.3, -0.2, 1.3], step: 0.5, labels: false, names: ['x', 'y'], visible: false });
        const R = p.region({ ...TRI1, tex: { a: '0', b: '1', lo: 'y = 0', hi: 'y = x' } }, { color: C.yellow, visible: false });
        const strip = R.strip(0.6, { visible: false, labels: false, limits: false });
        const c = s.space3d({ x: 775, y: 255, size: 180, range: [[0, 1.3], [0, 1.3], [0, 1.3]], ticks: 0, floor: true, yaw: -50, visible: false });
        const ball = c.parametric(P.sphere({ r: 1, theta: [0, Math.PI / 2], phi: [0, Math.PI / 2] }), { color: C.blue, opacity: 0.5, mesh: false, res: [14, 10], visible: false });
        const disk = yzQuarter(c, { visible: false });
        const caps = ['the stick', 'the shadow', 'limits to a solid'].map((t, i) => s.text(t, { x: [190, 480, 775][i], y: 430, size: 30, visible: false }));
        const next = s.text('Next: changing variables', { x: 480, y: 520, size: 32, color: C.muted, visible: false });
        return { a, E, st, p, R, strip, c, ball, disk, caps, next };
      },
      steps: [
        {
          say: 'The stick gives the inner limits: where it enters the solid and where it leaves.',
          do: async (s, o) => {
            await o.a.draw();
            await s.all(o.E.draw(), o.caps[0].fadeIn());
            await o.st.draw();
          },
        },
        {
          say: 'The shadow is a region in a plane, and strips describe it exactly as in two dimensions.',
          do: async (s, o) => {
            await o.p.draw({ duration: 600 });
            await s.all(o.R.draw(), o.caps[1].fadeIn());
            await o.strip.draw();
            await o.strip.sweep(0.9, { duration: 1200 });
          },
        },
        {
          say: 'And you can run it backwards, from limits to a solid. Next time: changing variables, so that awkward regions become rectangles.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.disk.grow(), o.caps[2].fadeIn());
            await o.ball.grow({ along: 'v' });
            await o.next.fadeIn();
          },
        },
      ],
    },
  ],
};
