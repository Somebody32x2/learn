/**
 * Lecture 32 · Vector line integrals and work (Workbook 5.2). Design: calc3/PLAN.md § 32.
 * Every work integral on stage or in a key is computed with core/calc.js (lineIntegral, integrate) and checked against
 * the exact value the narration speaks; the workout generator integrates its polynomials exactly and is checked the
 * same way. A mismatch throws when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile } from '../../lectern/src/core/expr.js';
import { integrate, lineIntegral, texNum } from '../../lectern/src/core/calc.js';

// ---------------------------------------------------------------- helpers

const TAU = 2 * Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`work.js: ${what}`);
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value, 1e-6), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A computed rational as typed text ('5/6', '-1/6'); throws when x is not p/q with q ≤ 64. */
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-8 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`work.js: ${x} is not a simple fraction`);
}
const n = (x) => texNum(Math.abs(x) < 1e-12 ? 0 : x);
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');

// ---------------------------------------------------------------- data

/** Beats 1, 7: the rotation field around the unit circle. */
const ROT = (x, y) => [-y, x];
const CIRCLE = (t) => [Math.cos(t), Math.sin(t)];
const CIRCLE_CW = (t) => [Math.cos(t), -Math.sin(t)];
const W_CIRC = lineIntegral(ROT, CIRCLE, 0, TAU);
keyed('2pi', W_CIRC, 'circulation of ⟨−y, x⟩');
const DOT_CIRC = [0.3, 1.7, 4.1].map((t) => {
  const [x, y] = CIRCLE(t);
  const F = ROT(x, y);
  return F[0] * -Math.sin(t) + F[1] * Math.cos(t);
});
assert(DOT_CIRC.every((d) => close(d, 1)), 'F·r′ ≡ 1 on the circle');
const W_CW = lineIntegral(ROT, CIRCLE_CW, 0, TAU);
keyed('-2pi', W_CW, 'clockwise');

/** Beats 3, 5, 9, 10: F = ⟨y², x⟩ on the segment and on the parabola. */
const F3 = (x, y) => [y * y, x];
const SEG = (t) => [t, t];
const PARA = (t) => [t, t * t];
const SEG_REV = (t) => [1 - t, 1 - t];
const W_SEG = lineIntegral(F3, SEG, 0, 1);
const W_PARA = lineIntegral(F3, PARA, 0, 1);
const W_REV = lineIntegral(F3, SEG_REV, 0, 1);
assert(ratText(W_SEG) === '5/6' && ratText(W_PARA) === '13/15' && ratText(W_REV) === '-5/6', 'segment 5/6, parabola 13/15, reversed −5/6');
assert(close(integrate((t) => t * t + t, 0, 1), W_SEG) && close(integrate((t) => t ** 4 + 2 * t * t, 0, 1), W_PARA), 'scratch integrands');
const W_SPEED = W_SEG * Math.SQRT2; // the trap: × |r′| = √2
/** Beat 5: the same segment traced as ⟨t², t²⟩ (slow start, fast finish): same work. */
const SEG_SLOW = (t) => [t * t, t * t];
const W_SLOW = lineIntegral(F3, SEG_SLOW, 0, 1);
assert(close(W_SLOW, W_SEG) && close(integrate((t) => 2 * t ** 5 + 2 * t ** 3, 0, 1), W_SLOW), 'reparametrized segment: same 5/6');
const SPEED_TEX = n(W_SPEED); // 5√2/6

/** Beat 4: ∫ x² dx + xy dy along (0,0) → (1,2). */
const F4 = (x, y) => [x * x, x * y];
const W4 = lineIntegral(F4, (t) => [t, 2 * t], 0, 1);
const W4_KEY = ratText(W4); // 5/3
assert(W4_KEY === '5/3', 'try-work 5/3');
const W4_SPEED = W4 * Math.sqrt(5);
const W4_SWAP = lineIntegral(F4, (t) => [1 - t, 2 - 2 * t], 0, 1);

/** Beat 6: the helix ⟨cos t, sin t, t⟩ in F = ⟨y, z, x⟩. */
const F6 = (x, y, z) => [y, z, x];
const HELIX = (t) => [Math.cos(t), Math.sin(t), t];
const W_HELIX = lineIntegral(F6, HELIX, 0, TAU);
keyed('-pi', W_HELIX, 'helix work');
const H_PIECES = [integrate((t) => -(Math.sin(t) ** 2), 0, TAU), integrate((t) => t * Math.cos(t), 0, TAU), integrate(Math.cos, 0, TAU)];
assert(close(H_PIECES[0], -Math.PI) && close(H_PIECES[1], 0) && close(H_PIECES[2], 0), 'helix pieces −π, 0, 0');

/** Beat 8: F = ⟨xy, x²⟩ around the triangle (0,0) → (1,0) → (0,1) → (0,0). */
const F8 = (x, y) => [x * y, x * x];
const LEGS = [
  { r: (t) => [t, 0], tex: '\\langle t,\\ 0\\rangle', color: C.orange, name: 'bottom' },
  { r: (t) => [1 - t, t], tex: '\\langle 1 - t,\\ t\\rangle', color: C.teal, name: 'hypotenuse' },
  { r: (t) => [0, 1 - t], tex: '\\langle 0,\\ 1 - t\\rangle', color: C.purple, name: 'left side' },
];
const W_LEGS = LEGS.map((L) => lineIntegral(F8, L.r, 0, 1));
const W_TRI = W_LEGS.reduce((a, b) => a + b, 0);
assert(close(W_LEGS[0], 0) && close(W_LEGS[2], 0) && ratText(W_LEGS[1]) === '1/6' && ratText(W_TRI) === '1/6', 'triangle 0 + 1/6 + 0');
assert(close(integrate((t) => -(1 - t) * t + (1 - t) ** 2, 0, 1), W_LEGS[1]), 'hypotenuse integrand');

// ---------------------------------------------------------------- workout: work along a polynomial path

/** Polynomials in t as Map(power → integer coefficient). */
function tPoly(entries) {
  const m = new Map();
  for (const [p, c] of entries) m.set(p, (m.get(p) ?? 0) + c);
  for (const [p, c] of m) if (c === 0) m.delete(p);
  return m;
}
function tText(m) {
  const ps = [...m.keys()].sort((a, b) => b - a);
  if (!ps.length) return '0';
  return ps.map((p) => {
    const c = m.get(p);
    const v = p === 0 ? '' : p === 1 ? 't' : `t^{${p}}`;
    if (!v) return String(c);
    return `${c === 1 ? '' : c === -1 ? '-' : c}${v}`;
  }).join(' + ').replaceAll('+ -', '- ');
}
/** ∫_0^1 of the polynomial, exactly: [numerator, denominator]. */
function tIntegral(m) {
  let num = 0;
  let den = 1;
  for (const [p, c] of m) {
    const d = p + 1;
    num = num * d + c * den;
    den *= d;
    const g = gcd(num, den) || 1;
    num /= g;
    den /= g;
  }
  return [num, den];
}
const monoTex = (c, i, j) => {
  const v = `${i ? (i === 1 ? 'x' : `x^{${i}}`) : ''}${j ? (j === 1 ? 'y' : `y^{${j}}`) : ''}`;
  if (!v) return String(c);
  return `${c === 1 ? '' : c === -1 ? '-' : c}${v}`;
};
/**
 * F = ⟨cP x^i y^j, cQ x^p y^q⟩ along r(t) = ⟨a t, b t^k⟩, 0 ≤ t ≤ 1 (from (0, 0) to (a, b)): a segment for k = 1,
 * the curve y = b x^k (a = 1) otherwise.
 */
function workItem({ P: [cP, i, j], Q: [cQ, p, q], a, b, k }) {
  const Pt = tPoly([[i + k * j, cP * a ** i * b ** j]]);
  const Qt = tPoly([[p + k * q, cQ * a ** p * b ** q]]);
  const dx = tPoly([[0, a]]);
  const dy = tPoly([[k - 1, k * b]]);
  const mul = (u, v) => tPoly([...u].flatMap(([p1, c1]) => [...v].map(([p2, c2]) => [p1 + p2, c1 * c2])));
  const integrand = tPoly([...mul(Pt, dx), ...mul(Qt, dy)]);
  const [num, den] = tIntegral(integrand);
  const value = num / den;
  const F = (x, y) => [cP * x ** i * y ** j, cQ * x ** p * y ** q];
  const r = (t) => [a * t, b * t ** k];
  assert(close(lineIntegral(F, r, 0, 1), value), 'workout exact vs numeric');
  const key = den === 1 ? String(num) : `${num}/${den}`;
  const Ftex = `\\langle ${monoTex(cP, i, j)},\\ ${monoTex(cQ, p, q)}\\rangle`;
  const xt = a === 1 ? 't' : `${a}t`;
  const yt = `${b === 1 ? '' : b}${k === 1 ? 't' : `t^{${k}}`}`;
  const path = k === 1 ? `the segment from $(0,0)$ to $(${a},${b})$` : `the curve $y = ${b === 1 ? '' : b}x^{${k}}$ from $(0,0)$ to $(1,${b})$`;
  return {
    prompt: `Compute $\\int_C \\vec F\\cdot d\\vec r$ for $\\vec F = ${Ftex}$ along ${path}. Give the exact value.`,
    answer: { type: 'number', value: key },
    hints: [
      `Parametrize: $\\vec r(t) = \\langle ${xt},\\ ${yt}\\rangle$, $0 \\le t \\le 1$.`,
      `Substitute into **both** components: $\\vec F(\\vec r(t)) = \\langle ${tText(Pt)},\\ ${tText(Qt)}\\rangle$, and $\\vec r\\,'(t) = \\langle ${tText(dx)},\\ ${tText(dy)}\\rangle$.`,
    ],
    solution: [
      `Parametrize $C$: $\\vec r(t) = \\langle ${xt},\\ ${yt}\\rangle$ for $0 \\le t \\le 1$, so $\\vec r\\,'(t) = \\langle ${tText(dx)},\\ ${tText(dy)}\\rangle$.`,
      `Substitute $x = ${xt}$, $y = ${yt}$ everywhere: $\\vec F(\\vec r(t)) = \\langle ${tText(Pt)},\\ ${tText(Qt)}\\rangle$.`,
      `Dot with the velocity: $\\vec F(\\vec r(t))\\cdot\\vec r\\,'(t) = ${tText(integrand)}$.`,
      `$$\\int_C \\vec F\\cdot d\\vec r = \\int_0^1 \\left(${tText(integrand)}\\right) dt = ${n(value)}.$$ No speed factor: the dot product with $\\vec r\\,'$ already carries it.`,
    ],
  };
}
const WO_BASE = { P: [1, 0, 2], Q: [1, 1, 0], a: 1, b: 1, k: 2 };
const WO = workItem(WO_BASE);
assert(WO.answer.value === '13/15' && close(compile(WO.answer.value)(), W_PARA), 'wo-work is PLAN\'s 13/15');
const MONO2 = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2]];

// ---------------------------------------------------------------- scene helpers

const left = (s, tex, y, opts = {}) => s.tex(tex, { x: 50, y, size: 32, anchor: [0, 0.5], visible: false, ...opts });
const unitPlane = (s, o) => s.plane({ range: [-0.25, 1.35, -0.25, 1.35], step: 0.5, labels: false, names: ['x', 'y'], ...o });
/** Field arrows on the lattice 0, 0.25, …, 1 only: the row and column at 1.25 ran through the axis names. */
const UNIT_DOM = [-0.25, 1.2, -0.25, 1.2];

// ---------------------------------------------------------------- the lecture

export default {
  id: 'work',
  title: 'Vector line integrals and work',
  goals: [
    'Compute work $\\int_C \\vec F\\cdot d\\vec r = \\int_a^b \\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)\\,dt = \\int_C \\vec F\\cdot\\hat T\\,ds$, also written $\\int_C P\\,dx + Q\\,dy\\ (+\\,R\\,dz)$',
    'Work along segments, arcs, graphs and piecewise paths; reversing the orientation flips the sign, the speed of the parametrization does not matter',
    'Compute circulation $\\oint_C$ around closed curves, and see that in general the path matters',
  ],
  beats: [
    // 1
    {
      id: 'walker',
      title: 'Pushing along the path',
      scene(s) {
        const p = s.plane({ x: 260, y: 300, width: 420, height: 420, range: [-1.6, 1.6, -1.6, 1.6], step: 1, labels: false, names: ['x', 'y'], visible: false });
        // step 0.4 keeps the arrows inside ±1.2, clear of the axis names at the ends of the axes
        const field = p.vectorField(ROT, { step: 0.4, scale: 0.16, colorBy: null, color: C.muted, width: 2.5, visible: false });
        // the plot's own axis names sit on the constant integrand (y = 1) and under the end marker (t = 2π): label it here
        const w = p.walker(ROT, CIRCLE, { t: [0, TAU], against: 't', Fscale: 0.5, readout: { x: 720, y: 80 }, plot: { x: 720, y: 420, width: 340, height: 200, names: [null, null] }, visible: false });
        const yName = s.tex("\\vec F\\cdot\\vec r\\,'", { x: 562, y: 298, size: 28, anchor: [0, 0.5], visible: false });
        const tName = s.tex('t', { x: 906, y: 506, size: 28, visible: false });
        const res = s.tex(`W = \\int_0^{2\\pi} 1\\,dt = \\col{green}{${n(W_CIRC)}}`, { x: 720, y: 205, size: 30, visible: false });
        return { p, field, w, yName, tName, res };
      },
      steps: [
        {
          say: 'Walk around the unit circle while the field $\\langle -y, x\\rangle${the vector minus y, x} pushes on you. Work adds up only the part of the force along the direction you\'re moving.',
          do: async (s, o) => {
            await o.p.draw({ duration: 700 });
            await o.field.draw({ duration: 900 });
            await s.all(o.w.draw(), o.yName.fadeIn(), o.tName.fadeIn());
          },
        },
        {
          say: 'At each instant that\'s the dot product $\\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)${F of r of t, dot r prime of t}: the force where you are, dotted with your velocity. The plot on the right is that integrand, and its area so far is the work so far.',
          do: async (s, o) => {
            await o.w.go(Math.PI, { duration: 4000 });
          },
        },
        {
          say: 'Here the field always pushes straight along the circle, so the integrand is one the whole way. Once around, the work is two pi.',
          do: async (s, o) => {
            await o.w.go(TAU, { duration: 4000 });
            await o.res.write();
          },
        },
      ],
    },

    // 2
    {
      id: 'work-formula',
      title: 'The recipe',
      scene(s) {
        const card = s.defCard({ kind: 'definition', title: 'Work along C', y: 95, width: 880, tex: '\\int_C \\vec F\\cdot d\\vec r = \\int_a^b \\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)\\,dt = \\int_C P\\,dx + Q\\,dy', visible: false });
        const steps = [
          '1.\\ \\text{parametrize } C \\text{ in its direction: } \\vec r(t),\\ a \\le t \\le b',
          '2.\\ \\text{substitute } x(t), y(t) \\text{ into every slot of } \\vec F',
          '3.\\ \\text{dot with the velocity } \\vec r\\,\'(t)',
          '4.\\ \\text{integrate in } t',
        ].map((t, i) => s.tex(t, { x: 90, y: 225 + 72 * i, size: 32, anchor: [0, 0.5], visible: false }));
        const no = s.tex('\\text{no } |\\vec r\\,\'(t)| \\text{ here}', { x: 90, y: 525, size: 32, anchor: [0, 0.5], color: C.yellow, visible: false });
        return { card, steps, no };
      },
      steps: [
        {
          say: 'Here is the recipe. Step one: parametrize the path, with $t${t} running from $a${a} to $b${b} the way $C${C} goes.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.steps[0].fadeIn();
          },
        },
        {
          say: 'Step two: plug $x(t)${x of t} and $y(t)${y of t} into $\\vec F${F}, everywhere an $x${x} or a $y${y} appears.',
          do: async (s, o) => {
            await o.steps[1].fadeIn();
          },
        },
        {
          say: 'Step three: dot with the velocity $\\vec r\\,\'(t)${r prime of t}.',
          do: async (s, o) => {
            await o.steps[2].fadeIn();
          },
        },
        {
          say: 'Step four: integrate in $t${t}. And notice what\'s missing: no $|\\vec r\\,\'(t)|${length of r prime} factor. The velocity in the dot product already carries the speed.',
          do: async (s, o) => {
            await o.steps[3].fadeIn();
            await o.no.fadeIn();
          },
        },
        {
          say: 'Here\'s why. Velocity is speed times the unit tangent, so $\\vec F\\cdot\\vec r\\,\'\\,dt${F dot r prime d t} is $\\vec F\\cdot\\hat T${F dot T hat} times $|\\vec r\\,\'|\\,dt${speed d t}, which is $ds${d s}. Work is the tangential part of the force, integrated against arc length.',
          do: async (s, o) => {
            await o.no.swap('\\vec F\\cdot\\vec r\\,\'\\,dt = \\vec F\\cdot\\hat T\\;|\\vec r\\,\'|\\,dt = \\vec F\\cdot\\hat T\\,ds');
          },
        },
      ],
    },

    // 3
    {
      id: 'two-paths',
      title: 'Same endpoints, different work',
      scene(s) {
        const p = unitPlane(s, { x: 230, y: 300, width: 380, visible: false });
        const field = p.vectorField(F3, { step: 0.25, domain: UNIT_DOM, scale: 0.12, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const c1 = p.parametric(SEG, { t: [0, 1], color: C.blue, arrows: 2, visible: false });
        const c2 = p.parametric(PARA, { t: [0, 1], color: C.red, arrows: 2, visible: false });
        const m1 = p.mover(c1, { velocity: true, scale: 0.3, visible: false });
        const m2 = p.mover(c2, { velocity: true, scale: 0.3, visible: false });
        const hero = s.tex('\\vec F = \\langle y^2,\\ x\\rangle', { x: 230, y: 70, size: 36, visible: false });
        const a = [
          '\\col{blue}{\\vec r = \\langle t, t\\rangle}:\\ \\vec F\\cdot\\vec r\\,\' = t^2 + t',
          dfrac(`\\int_0^1 (t^2 + t)\\,dt = \\col{green}{${n(W_SEG)}}`),
          '\\col{red}{\\vec r = \\langle t, t^2\\rangle}:\\ \\langle t^4, t\\rangle\\cdot\\langle 1, 2t\\rangle',
          dfrac(`\\int_0^1 (t^4 + 2t^2)\\,dt = \\col{green}{${n(W_PARA)}}`),
        ].map((t, i) => s.tex(t, { x: 470, y: [90, 175, 300, 385][i], size: 32, anchor: [0, 0.5], visible: false }));
        const vs = s.tex(`${n(W_SEG)} \\ne ${n(W_PARA)}`, { x: 690, y: 500, size: 40, color: C.yellow, visible: false });
        return { p, field, c1, c2, m1, m2, hero, a, vs };
      },
      steps: [
        {
          say: 'Take $\\vec F = \\langle y^2, x\\rangle${F equals the vector y squared, x}, from the origin to $(1, 1)${one, one}. First along the straight segment $\\langle t, t\\rangle${the vector t, t}: the dot product is $t^2 + t${t squared plus t}, and the work is five sixths.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.field.draw({ duration: 800 });
            await o.c1.draw();
            await o.m1.draw();
            await s.all(o.m1.moveT(1, { duration: 2000 }), o.a[0].write());
            await o.a[1].write();
          },
        },
        {
          say: 'Now along the parabola $\\langle t, t^2\\rangle${the vector t, t squared}. $\\vec F${F} becomes $\\langle t^4, t\\rangle${the vector t to the fourth, t}, the velocity is $\\langle 1, 2t\\rangle${the vector one, two t}, and the work is thirteen fifteenths.',
          do: async (s, o) => {
            await o.c2.draw();
            await s.all(o.m1.fadeOut(), o.m2.draw());
            await s.all(o.m2.moveT(1, { duration: 2000 }), o.a[2].write());
            await o.a[3].write();
          },
        },
        {
          say: 'Same start, same finish, different work. For most fields, the path matters.',
          do: async (s, o) => {
            await o.vs.write();
            await s.all(o.c1.indicate(), o.c2.indicate());
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-work',
      kind: 'lab',
      title: 'Work along a path in the lab',
      say: 'Let\'s race the two paths in the line integral calculator, then find a path that does even better.',
      prompt: 'The lab\u2019s **line integral calculator** walks a marker along $\\vec r(t)$, plots the integrand $\\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)$ and adds it up into the work, so you can compare paths between the same two points.',
      tool: 'line-integral',
      hide: ['presets', 'notes', 'dim', 'r3', 'F3', 'Fmode', 'phi2', 'phi3', 'f2', 'f3', 'levels'],
      example: {
        values: { dim: '2', Fmode: 'field', F2: ['y^2', 'x'], r2: ['t', 't'], T: ['0', '1'], field: true },
        steps: [
          { note: 'The straight segment from $(0, 0)$ to $(1, 1)$ in $\\vec F = \\langle y^2, x\\rangle$: the integrand is $t^2 + t$ and the work is $\\frac56 \\approx 0.8333$. Drag the marker to watch the running total.' },
          { note: 'The parabola $\\langle t, t^2\\rangle$, same end points: the work is $\\frac{13}{15} \\approx 0.8667$. The path matters.', values: { r2: ['t', 't^2'] } },
        ],
      },
      task: {
        prompt: 'Find a path from $(0, 0)$ to $(1, 1)$ along which $\\vec F = \\langle y^2, x\\rangle$ does **more work** than along the parabola, more than $\\frac{13}{15} \\approx 0.8667$.',
        check(snap, h) {
          const r = snap.results;
          const v = snap.values;
          if (r.error) return r.error;
          if (typeof r.work !== 'number' || !Array.isArray(r.start) || !Array.isArray(r.end)) return false;
          if (!h.sameExpr(v.F2?.[0], 'y^2', ['x', 'y']) || !h.sameExpr(v.F2?.[1], 'x', ['x', 'y'])) return 'Keep the field $\\vec F = \\langle y^2, x\\rangle$ and change the path.';
          if (!h.near(r.start[0], 0) || !h.near(r.start[1], 0)) return 'The path must start at $(0, 0)$.';
          if (!h.near(r.end[0], 1) || !h.near(r.end[1], 1)) return 'The path must end at $(1, 1)$.';
          if (r.work > 13 / 15 + 1e-3) return true;
          return `The work along this path is $${r.work.toFixed(4)}$, not more than $\\frac{13}{15}$ yet.`;
        },
        hint: 'The push $Q = x$ in the $y$-direction is strongest where $x$ is large. Stay low first and climb late: try $y = t^3$ or a higher power.',
        solution: { values: { r2: ['t', 't^3'], T: ['0', '1'] }, note: 'Along $\\langle t, t^3\\rangle$: $\\vec F\\cdot\\vec r\\,\' = t^6 + 3t^3$, so the work is $\\frac17 + \\frac34 = \\frac{25}{28} \\approx 0.8929$.' },
        success: '**More work, same end points.** For this field the work depends on the whole path, not just where it starts and ends: $\\vec F$ is not conservative.',
      },
    },

    // 4
    {
      id: 'try-work',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. This one is written in component form: substitute for d x and d y too.',
      prompt: 'Compute $\\displaystyle\\int_C x^2\\,dx + xy\\,dy$ along the segment from $(0,0)$ to $(1,2)$. Give the exact value.',
      figure(s) {
        const p = s.plane({ x: 480, y: 300, width: 400, height: 540, range: [-0.4, 1.6, -0.4, 2.4], step: 1, labels: false, names: ['x', 'y'] });
        p.parametric((t) => [t, 2 * t], { t: [0, 1], color: C.blue, width: 6, arrows: 2 });
        p.label([1, 2], '(1, 2)', { size: 52, anchor: 'right' });
      },
      answer: { type: 'number', value: W4_KEY },
      hint: '$x = t$, $y = 2t$, so $dx = dt$ and $dy = 2\\,dt$, for $0 \\le t \\le 1$.',
      solution: [
        'Parametrize: $x = t$, $y = 2t$, $0 \\le t \\le 1$, so $dx = dt$ and $dy = 2\\,dt$.',
        `Substitute everything: $x^2\\,dx + xy\\,dy = t^2\\,dt + t(2t)(2\\,dt) = 5t^2\\,dt$, and $\\int_0^1 5t^2\\,dt = ${n(W4)}$.`,
        `Typical slips: multiplying by the speed $\\sqrt5$ gives $${n(W4_SPEED)}$; walking from $(1,2)$ back to the origin gives $${n(W4_SWAP)}$.`,
      ],
    },

    // 5
    {
      id: 'reverse',
      title: 'Turn around, change sign',
      scene(s) {
        const p = unitPlane(s, { x: 230, y: 300, width: 380 });
        const field = p.vectorField(F3, { step: 0.25, domain: UNIT_DOM, scale: 0.12, colorBy: null, color: C.muted, width: 2.5 });
        const fwd = p.parametric(SEG, { t: [0, 1], color: C.blue, arrows: 2 });
        const back = p.parametric(SEG_REV, { t: [0, 1], color: C.orange, arrows: 2, visible: false });
        const m = p.mover(back, { velocity: true, scale: 0.15, visible: false });
        const r1 = left(s, '\\vec r(t) = \\langle 1 - t,\\ 1 - t\\rangle', 85, { x: 450 });
        const r1b = left(s, '\\vec r\\,\'(t) = \\langle -1,\\ -1\\rangle', 150, { x: 450 });
        const r2 = left(s, '\\vec F\\cdot\\vec r\\,\' = -(1-t)^2 - (1 - t)', 215, { x: 450 });
        const r3 = left(s, `\\int_0^1 \\cdots\\,dt = \\col{green}{${n(W_REV)}}`, 305, { x: 450 });
        const card = s.defCard({ kind: 'theorem', title: 'Orientation', x: 680, y: 460, width: 460, tex: '\\int_{-C} \\vec F\\cdot d\\vec r = -\\int_C \\vec F\\cdot d\\vec r', visible: false });
        const slow = p.parametric(SEG_SLOW, { t: [0, 1], color: C.blue, arrows: 2, visible: false });
        const ms = p.mover(slow, { velocity: true, scale: 0.15, visible: false });
        const s1 = left(s, '\\vec r(t) = \\langle t^2,\\ t^2\\rangle,\\ \\ \\vec r\\,\' = \\langle 2t,\\ 2t\\rangle', 85, { x: 450, size: 30 });
        const s2 = left(s, '\\vec F\\cdot\\vec r\\,\' = 2t^5 + 2t^3', 160, { x: 450 });
        const s3 = left(s, `\\int_0^1 (2t^5 + 2t^3)\\,dt = \\col{green}{${n(W_SLOW)}}`, 250, { x: 450 });
        const s4 = s.text('same path and direction, same work', { x: 450, y: 345, size: 26, anchor: [0, 0.5], color: C.muted, visible: false });
        return { p, field, fwd, back, m, r1, r1b, r2, r3, card, slow, ms, s1, s2, s3, s4 };
      },
      steps: [
        {
          say: 'Walk the same segment backward, from $(1, 1)${one, one} to the origin. The velocity flips, so every dot product flips sign.',
          do: async (s, o) => {
            await s.all(o.fwd.fadeOut(), o.back.draw());
            await o.m.draw();
            await s.all(o.m.moveT(1, { duration: 2000 }), o.r1.write());
            await o.r1b.write();
            await s.all(o.m.fadeOut(), o.r2.write());
          },
        },
        {
          say: 'The work is minus five sixths. Unlike $\\int_C f\\,ds${the integral of f d s}, the vector line integral cares which way you go.',
          do: async (s, o) => {
            await o.r3.write();
            await o.card.reveal();
          },
        },
        {
          say: 'Speed, on the other hand, doesn\'t matter. Trace the forward segment as $\\langle t^2, t^2\\rangle${the vector t squared, t squared}: slow at first, fast at the end. The dot product is $2t^5 + 2t^3${two t to the fifth plus two t cubed}, and the work is five sixths again.',
          do: async (s, o) => {
            await s.all(o.r1.fadeOut(), o.r1b.fadeOut(), o.r2.fadeOut(), o.r3.fadeOut(), o.card.fadeOut(), o.back.fadeOut());
            await o.slow.draw();
            await o.ms.draw();
            await s.all(o.ms.moveT(1, { duration: 2400, ease: (x) => x }), o.s1.write());
            await s.all(o.ms.fadeOut(), o.s2.write());
            await o.s3.write();
            await o.s4.fadeIn();
          },
        },
      ],
    },

    // 6
    {
      id: 'helix-work',
      title: 'Work in space',
      scene(s) {
        const sp = s.space3d({ x: 750, y: 290, size: 340, range: [[-1.4, 1.4], [-1.4, 1.4], [0, 6.5]], aspect: [1, 1, 0.5], ticks: 0, yaw: -35, pitch: 18, visible: false });
        const h = sp.curve(HELIX, { t: [0, TAU], color: C.blue, arrows: 4, visible: false });
        const mk = h.marker(0, { velocity: { scale: 0.6, label: '' }, visible: false });
        // short arrows on a narrow grid: the field stays right of the derivation rows through the orbit
        const field = sp.field(F6, { grid: [3, 3, 3], bounds: [[-0.8, 0.8], [-0.8, 0.8], [0.8, 5.6]], scale: 0.13, color: C.orange, width: 3, visible: false });
        const rows = [
          '\\vec r = \\langle \\cos t,\\ \\sin t,\\ t\\rangle,\\ 0 \\le t \\le 2\\pi',
          '\\vec F = \\langle y, z, x\\rangle \\to \\langle \\sin t,\\ t,\\ \\cos t\\rangle',
          '\\vec r\\,\' = \\langle -\\sin t,\\ \\cos t,\\ 1\\rangle',
          '\\vec F\\cdot\\vec r\\,\' =\\;\\; \\part{a}{-\\sin^2 t} \\;\\;+\\;\\; \\part{b}{t\\cos t + \\cos t}',
          `\\int_0^{2\\pi}\\!\\cdots\\,dt = ${n(H_PIECES[0])} + ${n(H_PIECES[1] + H_PIECES[2])} = \\col{green}{${n(W_HELIX)}}`,
        ].map((t, i) => left(s, t, 80 + 95 * i, { size: 30 }));
        return { sp, h, mk, field, rows };
      },
      steps: [
        {
          say: 'In space nothing changes. Climb the helix $\\langle \\cos t, \\sin t, t\\rangle${the vector cosine t, sine t, t} through $\\vec F = \\langle y, z, x\\rangle${F equals the vector y, z, x}. Substitute: $\\vec F${F} becomes $\\langle \\sin t, t, \\cos t\\rangle${the vector sine t, t, cosine t}.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.field.grow();
            await s.all(o.mk.draw(), o.h.trace({ marker: o.mk, duration: 2600 }));
            await o.rows[0].write();
            await o.rows[1].write();
          },
        },
        {
          say: 'Dot with the velocity $\\langle -\\sin t, \\cos t, 1\\rangle${the vector minus sine t, cosine t, one}.',
          do: async (s, o) => {
            await o.rows[2].write();
            await o.rows[3].write();
          },
        },
        {
          say: 'Over a full turn, $t\\cos t${t cosine t} and $\\cos t${cosine t} integrate to zero, and minus sine squared gives minus pi. The work is $-\\pi${minus pi}: overall the field pushed against the climb.',
          do: async (s, o) => {
            await s.ring([o.rows[3], 'b'], { color: 'muted' });
            await s.ring([o.rows[3], 'a'], { color: 'yellow' });
            await o.rows[4].write();
            await o.sp.orbit(-40, 3500);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-work',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Back to the rotation field around the unit circle. Fill in the integrand and the circulation, both ways around.',
      prompt: 'Take $\\vec F = \\langle -y,\\ x\\rangle$ and the unit circle $\\vec r(t) = \\langle \\cos t, \\sin t\\rangle$, $0 \\le t \\le 2\\pi$, traced counterclockwise. Give exact values (type `pi` for $\\pi$).',
      lines: [
        [{ tex: '\\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t) = \\blank{dot}', blanks: { dot: { answer: { type: 'number', value: ratText(DOT_CIRC[0]) }, hint: '$\\langle -\\sin t, \\cos t\\rangle\\cdot\\langle -\\sin t, \\cos t\\rangle$.' } } }],
        [{ tex: '\\oint_C \\vec F\\cdot d\\vec r = \\blank{ccw}', blanks: { ccw: { answer: { type: 'number', value: keyed('2pi', W_CIRC, 'fill ccw') }, width: 2.8, hint: 'Integrate the constant over $[0, 2\\pi]$.' } } }],
        [{ tex: '\\text{clockwise: }\\oint_{-C} \\vec F\\cdot d\\vec r = \\blank{cw}', blanks: { cw: { answer: { type: 'number', value: keyed('-2pi', W_CW, 'fill cw') }, width: 2.8, hint: 'Reversing the orientation flips the sign.' } } }],
      ],
      solution: [
        '$\\vec F(\\vec r(t)) = \\langle -\\sin t, \\cos t\\rangle$ and $\\vec r\\,\'(t) = \\langle -\\sin t, \\cos t\\rangle$: the same vector, so the dot product is $\\sin^2 t + \\cos^2 t = 1$.',
        `Counterclockwise: $\\int_0^{2\\pi} 1\\,dt = ${n(W_CIRC)}$. Clockwise the velocity flips at every point: $${n(W_CW)}$.`,
      ],
    },

    // 8
    {
      id: 'piecewise',
      title: 'Piecewise paths',
      scene(s) {
        const p = unitPlane(s, { x: 230, y: 300, width: 380, visible: false });
        const field = p.vectorField(F8, { step: 0.25, domain: UNIT_DOM, scale: 0.12, colorBy: null, color: C.muted, width: 2.5, visible: false });
        const legs = LEGS.map((L) => p.parametric(L.r, { t: [0, 1], color: L.color, width: 5, arrows: 1, visible: false }));
        const hero = s.tex('\\vec F = \\langle xy,\\ x^2\\rangle', { x: 230, y: 70, size: 36, visible: false });
        const rows = [
          `\\col{orange}{\\langle t, 0\\rangle}:\\ \\langle 0, t^2\\rangle\\cdot\\langle 1, 0\\rangle = 0 \\Rightarrow ${n(W_LEGS[0])}`,
          '\\col{teal}{\\langle 1 - t, t\\rangle}:\\ (1 - t)(1 - 2t)',
          dfrac(`\\int_0^1 (1 - t)(1 - 2t)\\,dt = ${n(W_LEGS[1])}`),
          `\\col{purple}{\\langle 0, 1 - t\\rangle}:\\ \\langle 0, 0\\rangle \\Rightarrow ${n(W_LEGS[2])}`,
          dfrac(`\\oint_C \\vec F\\cdot d\\vec r = 0 + ${n(W_LEGS[1])} + 0 = \\col{green}{${n(W_TRI)}}`),
        ].map((t, i) => left(s, t, [90, 180, 260, 350, 460][i], { x: 470, size: 30 }));
        return { p, field, legs, hero, rows };
      },
      steps: [
        {
          say: 'Go around the triangle from the origin to $(1, 0)${one, zero}, up to $(0, 1)${zero, one}, and back down, in $\\vec F = \\langle xy, x^2\\rangle${F equals the vector x y, x squared}. Break the loop into its three sides and parametrize each one from zero to one.',
          do: async (s, o) => {
            await s.all(o.p.draw({ duration: 700 }), o.hero.write());
            await o.field.draw({ duration: 800 });
            await s.stagger(o.legs.map((l) => () => l.draw({ duration: 900 })), 900);
          },
        },
        {
          say: 'On the bottom, $y = 0${y equals zero} and $dy = 0${d y equals zero}: nothing. On the left side, $x = 0${x equals zero} kills the whole field. Both contribute zero.',
          do: async (s, o) => {
            await s.all(o.legs[0].indicate(), o.rows[0].write());
            await s.all(o.legs[2].indicate(), o.rows[3].write());
          },
        },
        {
          say: 'The hypotenuse does all the work: one sixth. So the circulation is one sixth. Keep this number: Green\'s theorem will get it without parametrizing anything.',
          do: async (s, o) => {
            await s.all(o.legs[1].indicate(), o.rows[1].write());
            await o.rows[2].write();
            await o.rows[4].write();
          },
        },
      ],
    },

    // 9
    {
      id: 'mistake-ds',
      title: 'The trap: the stray speed',
      scene(s) {
        const good = left(s, dfrac(`\\int_0^1 (t^2 + t)\\,dt = \\col{green}{${n(W_SEG)}}`), 90, { x: 90, size: 36 });
        const bad1 = left(s, dfrac(`\\int_0^1 (t^2 + t)\\,\\part{s}{\\sqrt2}\\,dt = ${SPEED_TEX}`), 205, { x: 90, size: 36, color: C.yellow });
        const why1 = s.text('the dot with r′(t) already includes the speed', { x: 610, y: 290, size: 30, color: C.muted, visible: false });
        const bad2 = left(s, dfrac('\\int_0^1 (\\part{y}{y^2} + t)\\,dt = y^2 + \\frac{1}{2}'), 390, { x: 90, size: 36, color: C.yellow });
        const why2 = s.text('every x and y must become a function of t', { x: 610, y: 475, size: 30, color: C.muted, visible: false });
        return { good, bad1, why1, bad2, why2 };
      },
      steps: [
        {
          say: 'Here\'s the trap: multiplying by the speed, as you would in $\\int_C f\\,ds${the integral of f d s}. On the segment $\\langle t, t\\rangle${the vector t, t} from before, the speed is $\\sqrt{2}${root two}, and the result becomes five root two over six. Wrong: the dot product with $\\vec r\\,\'${r prime} already includes the speed.',
          do: async (s, o) => {
            await o.good.write();
            await o.bad1.write();
            await s.ring([o.bad1, 's'], { color: 'red' });
            await s.strike(o.bad1, { color: 'red' });
            await o.why1.fadeIn();
          },
        },
        {
          say: 'The other trap: substituting for $x${x} but leaving $y${y} as $y${y}. Then the answer still has a $y${y} in it, which can\'t be right for a number. Every $x${x} and $y${y} in $\\vec F${F} must become a function of $t${t}.',
          do: async (s, o) => {
            await o.bad2.write();
            await s.ring([o.bad2, 'y'], { color: 'red' });
            await s.strike(o.bad2, { color: 'red' });
            await o.why2.fadeIn();
          },
        },
      ],
    },

    // 10
    {
      id: 'wo-work',
      kind: 'workout',
      title: 'Work it out',
      say: 'A full work integral. Parametrize, substitute, dot, integrate.',
      ...WO,
      generate(rand) {
        const k = rand.pick([1, 1, 2, 3]);
        const a = k === 1 ? rand.pick([1, 2]) : 1;
        const b = rand.pick([1, 2]);
        const P = [rand.pick([1, 2, 3, -1]), ...rand.pick(MONO2)];
        const Q = [rand.pick([1, 2, 3, -1]), ...rand.pick(MONO2)];
        return workItem({ P, Q, a, b, k });
      },
    },

    // 11
    {
      id: 'cp-work',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: why does the direction matter here but not for a line integral of a function?',
      prompt: 'Why does reversing the direction of $C$ change the sign of $\\int_C \\vec F\\cdot d\\vec r$ but not of $\\int_C f\\,ds$?',
      points: [
        'The work integrand $\\vec F(\\vec r(t))\\cdot\\vec r\\,\'(t)$ uses the direction of the velocity.',
        'Walking the other way flips $\\vec r\\,\'$ at every point, so every dot product, and the integral, changes sign.',
        '$ds = |\\vec r\\,\'(t)|\\,dt$ is a length, positive whichever way you walk, so $\\int_C f\\,ds$ does not change.',
      ],
    },

    // 12
    {
      id: 'summary-work',
      title: 'What you have now',
      scene(s) {
        const steps = s.tex('\\text{parametrize} \\to \\text{substitute} \\to \\text{dot} \\to \\text{integrate}', { x: 480, y: 80, size: 36, visible: false });
        const mk = (x) => unitPlane(s, { x, y: 300, width: 260, names: null, visible: false });
        const a = mk(250);
        const b = mk(710);
        const fw = a.parametric(SEG, { t: [0, 1], color: C.blue, arrows: 2, visible: false });
        const bw = a.parametric(SEG_REV, { t: [0, 1], color: C.orange, arrows: 2, visible: false });
        const p1 = b.parametric(SEG, { t: [0, 1], color: C.blue, arrows: 2, visible: false });
        const p2 = b.parametric(PARA, { t: [0, 1], color: C.red, arrows: 2, visible: false });
        const ca = s.tex(`\\int_{-C} = -\\int_C`, { x: 250, y: 465, size: 30, visible: false });
        const cb = s.tex(`${n(W_SEG)} \\ne ${n(W_PARA)}`, { x: 710, y: 465, size: 30, visible: false });
        const next = s.text('Next: when the path doesn\'t matter', { x: 480, y: 552, size: 30, color: C.muted, visible: false });
        return { steps, a, b, fw, bw, p1, p2, ca, cb, next };
      },
      steps: [
        {
          say: 'Parametrize, substitute, dot with the velocity, integrate.',
          do: async (s, o) => {
            await o.steps.write({ duration: 1500 });
          },
        },
        {
          say: 'Reversing the orientation flips the sign.',
          do: async (s, o) => {
            await o.a.draw({ duration: 500 });
            await o.fw.draw();
            await s.all(o.fw.fadeOut(), o.bw.draw(), o.ca.fadeIn());
          },
        },
        {
          say: 'And in general the path matters. Next time: the fields where it doesn\'t.',
          do: async (s, o) => {
            await o.b.draw({ duration: 500 });
            await s.all(o.p1.draw(), o.p2.draw());
            await s.all(o.cb.fadeIn(), o.next.fadeIn());
          },
        },
      ],
    },
  ],
};
