/**
 * Lecture 30 · Surface area and surface integrals (Workbook 4.7). Design: calc3/PLAN.md § 30.
 * Every area, normal length and integral on stage or in a key is computed below with core/calc.js (surfaceArea,
 * surfaceIntegral, jacobian, integrate2) and checked against the closed form the narration speaks; a mismatch throws
 * when the module loads.
 */
import { C } from '../../lectern/src/core/stage.js';
import { compile, parse, toTex } from '../../lectern/src/core/expr.js';
import { cross, gradient, integrate, integrate2, jacobian, linspace, norm, surfaceArea, surfaceIntegral, texNum } from '../../lectern/src/core/calc.js';
import { P } from '../../lectern/src/viz/surface.js';

// ---------------------------------------------------------------- helpers

const TAU = 2 * Math.PI;
const PI = Math.PI;
function assert(ok, what) {
  if (!ok) throw new Error(`surface-integrals.js: ${what}`);
}
const close = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
/** An exact answer string (what a learner types), checked against the computed value. */
function keyed(text, value, what) {
  const v = compile(text)();
  assert(close(v, value, 1e-6), `${what}: ${text} = ${v}, computed ${value}`);
  return text;
}
/** A computed rational as typed text ('4/3', '6'); throws when x is not p/q with q ≤ 64. */
function ratText(x) {
  for (let q = 1; q <= 64; q++) {
    const p = Math.round(x * q);
    if (Math.abs(p / q - x) < 1e-7 * Math.max(1, Math.abs(x))) return q === 1 ? String(p) : `${p}/${q}`;
  }
  throw new Error(`surface-integrals.js: ${x} is not a simple fraction`);
}
/** The integer a computed value must be (throws otherwise). */
function intOf(x, what) {
  const r = Math.round(x);
  assert(close(x, r, 1e-6), `${what}: ${x} is not an integer`);
  return r;
}
/** A function from its typed form: callable positionally, with `.tex`. */
function fn(text, vars = ['x', 'y']) {
  const f = compile(text, vars);
  const g = (...a) => f(...a);
  g.tex = toTex(parse(text, { vars }));
  return g;
}
/** The normal Φ_u × Φ_v of a parametrization at (u, v), from its derivative matrix. */
function normalOf(Phi, u, v) {
  const J = jacobian((a, b) => Phi(a, b), [u, v]);
  return cross([J[0][0], J[1][0], J[2][0]], [J[0][1], J[1][1], J[2][1]]);
}
/** Graph z = g(x, y): |N| = √(1 + g_x² + g_y²). */
const tilt = (g, x, y) => Math.hypot(1, ...gradient(g, [x, y]));
const dfrac = (tex) => tex.replaceAll('\\frac', '\\dfrac');
const CAM = [-35, 20];

// ---------------------------------------------------------------- data

/** Beats 1, 3, 8: the bowl z = x² + y². */
const BOWL = fn('x^2 + y^2');
const graphPhi = (g) => (u, v) => [u, v, g(u, v)];
/** Beat 1: the patch [u0, u0 + du] × [v0, v0 + dv] on the front of the bowl. */
const P1 = [0.7, -0.1];
const D1 = 0.5;
const DU = D1;
const DV = D1;
const N1 = normalOf(graphPhi(BOWL), ...P1);
const N1SQ = intOf(norm(N1) ** 2, 'patch |N|²'); // 3
const N1TEX = texNum(Math.sqrt(N1SQ)); // √3
assert(N1TEX === '\\sqrt{3}', 'patch-area corner has |N| = √3 (narration)');
const PHI_U1 = [DU, 0, DU * 2 * P1[0]]; // Φ_u du = ⟨1, 0, 2u⟩ du
const PHI_V1 = [0, DV, DV * 2 * P1[1]];
assert(close(norm(cross(PHI_U1, PHI_V1)), norm(N1) * D1 * D1), 'patch parallelogram = |N| du dv');
/** Beat 1, last steps: N = ⟨−2u, −2v, 1⟩ at the corner P1 (one decimal) and its squared entries. */
const N1R = N1.map((c) => Number(c.toFixed(1)));
assert(N1R.every((c, i) => close(c, N1[i], 1e-6)), 'patch normal has one-decimal entries');
assert(close(N1R[0], -2 * P1[0]) && close(N1R[1], -2 * P1[1]) && N1R[2] === 1, 'patch N = ⟨−2u, −2v, 1⟩');
const N1SQS = N1R.map((c) => Number((c * c).toFixed(2)));
assert(intOf(N1SQS.reduce((a, b) => a + b, 0), 'patch |N|² terms') === N1SQ, 'patch |N|² terms add up');

/** Beat 2: the sphere of radius R in (φ, θ). */
const sph = (R) => (phi, th) => [R * Math.sin(phi) * Math.cos(th), R * Math.sin(phi) * Math.sin(th), R * Math.cos(phi)];
for (const R of [1, 2]) {
  for (const phi of [0.3, 1, 2.2]) {
    const nv = normalOf(sph(R), phi, 0.7);
    assert(close(norm(nv), R * R * Math.sin(phi)), 'sphere |N| = R² sin φ');
    const sv = sph(R)(phi, 0.7).map((c) => R * Math.sin(phi) * c);
    assert(nv.every((c, i) => close(c, sv[i])), 'sphere N = R sin φ · Φ (outward)');
  }
}
const SPH_AREA1 = surfaceArea(sph(1), 0, PI, 0, TAU);
assert(close(SPH_AREA1, 4 * PI), 'unit sphere area 4π');
const SPH_INNER = integrate(Math.sin, 0, PI); // 2
assert(close(SPH_INNER, 2), 'sphere inner integral 2');
const R_PIC = 2;
/** The two patches: same dθ, dφ, one at the equator and one near the pole (θ, φ ranges). θ is centred between the
 *  camera's start (θ ≈ 0.61, yaw −35°) and end (θ ≈ −0.44 after the 60° orbit) so both stay face-on. */
const TH_P = [-0.1, 0.3];
const PHI_EQ = [PI / 2 - 0.2, PI / 2 + 0.2];
const PHI_POLE = [0.25, 0.65];

/** Beats 3, 8: the bowl under z = 2. */
const H3 = 2;
const R3 = Math.sqrt(H3);
const polarPhi = (g) => (r, th) => [r * Math.cos(th), r * Math.sin(th), g(r * Math.cos(th), r * Math.sin(th))];
const PARA_A = surfaceArea(polarPhi(BOWL), 0, R3, 0, TAU);
keyed('13pi/3', PARA_A, 'paraboloid area');
for (const r of linspace(0.1, 1.4, 5)) assert(close(tilt(BOWL, r * 0.6, r * 0.8), Math.sqrt(1 + 4 * r * r)), 'bowl |N| = √(1 + 4r²)');
const TOP27 = (1 + 4 * R3 * R3) ** 1.5; // 27
assert(close(TOP27, 27), '(1 + 4·2)^{3/2} = 27');
const SHADOW = integrate2((th, r) => r, 0, TAU, 0, R3); // ∫∫ r dr dθ over the disk
keyed('2pi', SHADOW, 'shadow area');

/** Lab: the same bowl up to z = 6 (the task, three times as high), and the sphere of radius 2 (the second example). */
const LAB_H = 6;
assert(LAB_H / H3 === 3, 'lab success text says "three times the height"');
const LAB_A = surfaceArea(polarPhi(BOWL), 0, Math.sqrt(LAB_H), 0, TAU);
keyed('62pi/3', LAB_A, 'lab bowl to z = 6');
const LAB_TOP = intOf(1 + 4 * LAB_H, 'lab 1 + 4u² at the rim'); // 25
assert(LAB_A / PARA_A > 4.5 && LAB_A / PARA_A < 5, 'lab: "almost five times the area"');
const LAB_SPH = surfaceArea(sph(2), 0, PI, 0, TAU);
keyed('16pi', LAB_SPH, 'lab sphere of radius 2');
/** A computed rational multiple of π in TeX ('\frac{62\pi}{3}', '16\pi'). */
function piTex(x) {
  const [p, q] = ratText(x / PI).split('/');
  return q ? `\\frac{${p}\\pi}{${q}}` : `${p}\\pi`;
}

/** Beat 4: the cone z = √(x² + y²), 0 ≤ z ≤ 2. */
const CONE = fn('sqrt(x^2 + y^2)');
const CONE_H = 2;
const CONE_A = surfaceArea(polarPhi(CONE), 0, CONE_H, 0, TAU);
const CONE_KEY = keyed('4sqrt(2)pi', CONE_A, 'cone area');
const CONE_TILT = tilt(CONE, 0.6, 0.8);
assert(close(CONE_TILT, Math.SQRT2), 'cone tilt √2');
const CONE_SHADOW = PI * CONE_H * CONE_H;

/** Beat 5: f = z over the upper unit hemisphere. */
const ZF = fn('z', ['x', 'y', 'z']);
const HEMI = surfaceIntegral(ZF, sph(1), 0, PI / 2, 0, TAU);
keyed('pi', HEMI, 'hemisphere ∬ z dS');
const HEMI_INNER = integrate((p) => Math.cos(p) * Math.sin(p), 0, PI / 2); // 1/2
assert(close(HEMI_INNER, 0.5) && close(TAU * HEMI_INNER, HEMI), 'hemisphere: inner 1/2, times 2π');

/** Beat 6: f = x² + y² on the cylinder r = 2, 0 ≤ z ≤ 3. */
const CYL_R = 2;
const CYL_H = 3;
const cylPhi = (th, z) => [CYL_R * Math.cos(th), CYL_R * Math.sin(th), z];
const CYL_N = intOf(norm(normalOf(cylPhi, 0.9, 1)), 'cylinder |N|'); // 2
const RSQ = fn('x^2 + y^2', ['x', 'y', 'z']);
const CYL_F = intOf(RSQ(...cylPhi(0.4, 1)), 'x² + y² on the cylinder'); // 4
const CYL_I = surfaceIntegral(RSQ, cylPhi, 0, TAU, 0, CYL_H);
keyed('48pi', CYL_I, 'cylinder integral');
assert(CYL_R === 2 && CYL_N === CYL_R, 'cylinder rows on stage are written for radius 2');
const CYL_INNER = intOf(CYL_F * CYL_N * CYL_H, 'cylinder inner integral'); // 24
assert(close(TAU * CYL_INNER, CYL_I), 'cylinder: 2π · 24 = 48π');

/** Beat 7: the plane Φ = ⟨u, v, 3 − u − v⟩ over the unit square. */
const PL = (u, v) => [u, v, 3 - u - v];
const PL_N = normalOf(PL, 0.3, 0.6).map((c, i) => intOf(c, `plane N${i}`));
assert(PL_N.join() === '1,1,1', 'fill-ds solution writes the cross product out for ⟨1, 1, 1⟩');
const PL_LEN = norm(PL_N);
const PL_A = surfaceArea(PL, 0, 1, 0, 1);
const PL_KEY = keyed('sqrt(3)', PL_LEN, 'plane |N|');
keyed('sqrt(3)', PL_A, 'plane area');

/** Beat 8: tilt factors at the centre and near the rim. */
const T_IN = tilt(BOWL, 0, 0);
const OUT_X = 1.15; // centre of the outer patch, on the front of the bowl
const T_OUT = tilt(BOWL, OUT_X, 0);
const T_RIM = tilt(BOWL, R3, 0); // 3
const T_IN_I = intOf(T_IN, 'tilt at the bottom'); // 1
const T_RIM_I = intOf(T_RIM, 'tilt at the rim'); // 3
const RIM_4R2 = intOf(4 * H3, '4r² at the rim'); // 8
const SH_INNER = intOf(integrate((r) => r, 0, R3), 'shadow inner integral'); // 1

// ---------------------------------------------------------------- workout: area of a plane over a region

const gcd = (p, q) => (q ? gcd(q, p % q) : p);
/** p/q as the TeX coefficient of a variable: '' for 1, '2', '\tfrac{1}{2}'. */
function coefTex(p, q) {
  const d = gcd(p, q);
  const [num, den] = [p / d, q / d];
  if (den === 1) return num === 1 ? '' : String(num);
  return `\\tfrac{${num}}{${den}}`;
}
/**
 * The plane z = c − a x − b y over a rectangle [0, m] × [0, n] or the triangle (0,0), (m,0), (0,n). |N| =
 * √(1 + a² + b²) is constant, so the area is |N| times the shadow's area; checked with surfaceArea.
 */
function areaItem({ a, b, c, m, n, tri }) {
  const Phi = (u, v) => [u, v, c - a * u - b * v];
  const k = intOf(norm(normalOf(Phi, 0.2, 0.3)), 'plane factor');
  const shadow = tri ? (m * n) / 2 : m * n;
  const value = tri ? surfaceArea(Phi, 0, m, 0, (u) => n * (1 - u / m)) : surfaceArea(Phi, 0, m, 0, n);
  assert(close(value, k * shadow, 1e-6), 'workout area');
  const key = ratText(value);
  const plane = `${a}x + ${b}y + z = ${c}`;
  const region = tri
    ? m === n ? `the triangle $x, y \\ge 0$, $\{x + y \\le ${m}}$` : `the triangle with vertices $(0,0)$, $(${m},0)$, $(0,${n})$`
    : `the rectangle $0 \\le x \\le ${m}$, $0 \\le y \\le ${n}$`;
  const shadowTex = tri ? `\\tfrac12\\cdot ${m}\\cdot ${n} = ${texNum(shadow)}` : `${m}\\cdot ${n} = ${shadow}`;
  const top = tri ? `${n} - ${coefTex(n, m)}x` : `${n}`;
  const outer = `${coefTex(n, 1)}x - ${coefTex(n, 2 * m)}x^2`;
  const iter = tri
    ? `\\begin{aligned} A &= \\int_0^{${m}}\\!\\!\\int_0^{${top}} ${k}\\,dy\\,dx = ${k}\\int_0^{${m}} \\big(${top}\\big)\\,dx \\\\ &= ${k}\\Big[${outer}\\Big]_0^{${m}} = ${k}\\cdot ${texNum(shadow)} = ${texNum(value)} \\end{aligned}`
    : `A = \\int_0^{${m}}\\!\\!\\int_0^{${n}} ${k}\\,dy\\,dx = ${k}\\cdot ${m}\\cdot ${n} = ${texNum(value)}`;
  return {
    prompt: `Find the area of the part of the plane $${plane}$ whose projection onto the $xy$-plane is ${region}. Give the exact value.`,
    answer: { type: 'number', value: key },
    hints: [
      `Write the plane as a graph: $z = ${c} - ${a}x - ${b}y$. Then $|\\vec N| = \\sqrt{1 + g_x^2 + g_y^2}$.`,
      'For a plane that factor is a constant, so the area is the factor times the area of the shadow.',
    ],
    solution: [
      `As a graph, $z = g(x, y) = ${c} - ${a}x - ${b}y$, so $g_x = -${a}$, $g_y = -${b}$ and $|\\vec N| = \\sqrt{1 + (-${a})^2 + (-${b})^2} = \\sqrt{${1 + a * a + b * b}} = ${k}$.`,
      tri
        ? `The shadow $D$ is ${region}: $0 \\le x \\le ${m}$ and, above each $x$, $0 \\le y \\le ${top}$. So $$A = \\iint_D |\\vec N|\\,dA = \\iint_D ${k}\\,dA:$$`
        : `The shadow $D$ is ${region}. So $$A = \\iint_D |\\vec N|\\,dA = \\iint_D ${k}\\,dA:$$`,
      `$$${iter}.$$`,
      `Check: the shadow has area $${shadowTex}$, and a plane tilts the same amount everywhere, so $A = ${k}\\cdot ${texNum(shadow)} = ${texNum(value)}$: ${k} times the shadow, as it must be.`,
    ],
  };
}
const WO_AREA = areaItem({ a: 2, b: 2, c: 8, m: 2, n: 2, tri: true });
assert(WO_AREA.answer.value === '6', 'wo-surface-area is PLAN\'s 6');

// ---------------------------------------------------------------- scene helpers

const left = (s, tex, y, opts = {}) => s.tex(tex, { x: 50, y, size: 34, anchor: [0, 0.5], visible: false, ...opts });

function bowlSpace(s, { x = 670, y = 270, size = 390, floor = true, visible = false } = {}) {
  return s.space3d({ x, y, size, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.8]], floor, yaw: CAM[0], pitch: CAM[1], visible });
}

// ---------------------------------------------------------------- the lecture

export default {
  id: 'surface-integrals',
  title: 'Surface area and surface integrals',
  goals: [
    'Explain and use $dS = |\\Phi_u\\times\\Phi_v|\\,du\\,dv$, the surface version of $ds = |\\vec r\\,\'(t)|\\,dt$; area $= \\iint_S 1\\,dS$',
    'Know the standard normal lengths: a graph $z = g(x,y)$ has $\\sqrt{1 + g_x^2 + g_y^2}$, a sphere of radius $R$ has $R^2\\sin\\varphi$, a cylinder of radius $R$ has $R$',
    'Evaluate scalar surface integrals $\\iint_S f\\,dS$ (the mass of a sheet) and know they do not depend on orientation',
  ],
  beats: [
    // 1
    {
      id: 'patch-area',
      title: 'How big is a little patch?',
      scene(s) {
        const sp = s.space3d({ x: 676, y: 270, size: 430, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.4]], floor: true, yaw: CAM[0], pitch: 30, visible: false });
        const S = sp.surface(BOWL, { domain: { disk: 1.5 }, color: C.blue, opacity: 0.3, mesh: 8, res: 30, visible: false });
        const [u0, v0] = P1;
        const box = [Math.min(u0, u0 + DU), Math.max(u0, u0 + DU), Math.min(v0, v0 + DV), Math.max(v0, v0 + DV)];
        const shadow = sp.region(box, { color: C.yellow, opacity: 0.5, visible: false });
        const patch = S.patch(...box, { color: C.yellow, opacity: 0.7, visible: false });
        const corners = [[u0, v0], [u0 + DU, v0], [u0 + DU, v0 + DV], [u0, v0 + DV]];
        const drops = sp.group3d({ visible: false });
        for (const [x, y] of corners) sp.path([[x, y, 0], [x, y, BOWL(x, y)]], { color: C.muted, width: 2, dash: true, parent: drops });
        const at = [u0, v0, BOWL(u0, v0)];
        const vu = sp.vector(PHI_U1, { tail: at, color: C.orange, visible: false });
        const vv = sp.vector(PHI_V1, { tail: at, color: C.teal, visible: false });
        const vl = sp.group3d({ visible: false });
        sp.label3d(at.map((c, i) => c + PHI_U1[i]), '\\Phi_u\\,du', { size: 30, color: C.orange, anchor: 'below', offset: [-20, 55], backing: true, parent: vl });
        sp.label3d(at.map((c, i) => c + PHI_V1[i] + [0, 0.2, 0.15][i]), '\\Phi_v\\,dv', { size: 30, color: C.teal, anchor: 'right', backing: true, parent: vl });
        const par = sp.parallelogram(PHI_U1, PHI_V1, { at, color: C.green, opacity: 0.6, visible: false });
        const hero = left(s, '\\Phi(u, v) = \\langle u,\\ v,\\ u^2 + v^2\\rangle', 70, { size: 32 });
        const r1 = left(s, '\\Delta S \\approx \\big|\\col{orange}{\\Phi_u\\,du} \\times \\col{teal}{\\Phi_v\\,dv}\\big|', 160);
        const r2 = left(s, '= |\\Phi_u \\times \\Phi_v|\\,du\\,dv', 230);
        const r3 = left(s, '\\col{green}{dS = |\\Phi_u \\times \\Phi_v|\\,du\\,dv}', 315, { size: 38 });
        const r4 = left(s, '\\text{curves: } ds = |\\vec r\\,\'(t)|\\,dt', 390, { size: 30, color: C.muted });
        const t1 = left(s, '\\col{orange}{\\Phi_u = \\langle 1,\\ 0,\\ 2u\\rangle}', 215, { size: 30 });
        const t2 = left(s, '\\col{teal}{\\Phi_v = \\langle 0,\\ 1,\\ 2v\\rangle}', 270, { size: 30 });
        const t3 = left(s, '\\vec N = \\Phi_u \\times \\Phi_v = \\langle -2u,\\ -2v,\\ 1\\rangle', 330, { size: 30 });
        const t4 = left(s, `\\vec N(${P1[0]},\\ ${P1[1]}) = \\langle ${N1R.join(',\\ ')}\\rangle`, 410, { size: 30 });
        const r5 = left(s, `|\\vec N| = \\sqrt{${N1SQS.join(' + ')}} = \\col{yellow}{${N1TEX}}`, 478, { size: 30 });
        return { sp, S, shadow, patch, drops, vu, vv, vl, par, hero, r1, r2, r3, r4, t1, t2, t3, t4, r5 };
      },
      steps: [
        {
          say: 'Here is the bowl $z = x^2 + y^2${z equals x squared plus y squared}, written as a parametric surface: $\\Phi(u, v) = \\langle u, v, u^2 + v^2\\rangle${phi of u v equals the vector u, v, u squared plus v squared}. Take a small rectangle of parameters, $du${d u} by $dv${d v}: its shadow on the floor. Phi lifts it onto the bowl as a small curved patch.',
          do: async (s, o) => {
            await s.all(o.sp.draw(), o.hero.write());
            await o.S.grow({ duration: 1200 });
            await o.shadow.fadeIn({ shift: [0, 0] });
            await o.drops.draw({ lag: 120 });
            await o.patch.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'Up close the patch is almost flat. It is nearly the parallelogram spanned by the two edge vectors, $\\Phi_u\\,du${phi sub u, d u} and $\\Phi_v\\,dv${phi sub v, d v}.',
          do: async (s, o) => {
            await s.all(o.vu.grow(), o.vv.grow({ delay: 300 }), o.vl.fadeIn({ delay: 600 }));
            await o.par.fadeIn({ shift: [0, 0] });
            await o.r1.write();
          },
        },
        {
          say: 'The area of a parallelogram is the length of a cross product. So the patch has area $|\\Phi_u \\times \\Phi_v|\\,du\\,dv${the length of phi sub u cross phi sub v, times d u d v}. That is $dS${d S}: the same idea as $ds = |\\vec r\\,\'(t)|\\,dt${d s equals the speed, d t} for a curve.',
          do: async (s, o) => {
            await o.r2.write();
            await o.r3.write();
            await o.r4.fadeIn();
          },
          hold: 2500,
        },
        {
          say: 'For this bowl, $\\Phi_u = \\langle 1, 0, 2u\\rangle${phi sub u is the vector one, zero, two u} and $\\Phi_v = \\langle 0, 1, 2v\\rangle${phi sub v is the vector zero, one, two v}. Their cross product is the normal, $\\vec N = \\langle -2u, -2v, 1\\rangle${N, the vector minus two u, minus two v, one}.',
          do: async (s, o) => {
            await s.all(o.r1.fadeOut(), o.r2.fadeOut(), o.r4.fadeOut());
            await o.r3.animate({ y: o.r3.y - 165, scale: 0.84 });
            await o.t1.write();
            await o.t2.write();
            await o.t3.write();
          },
          hold: 2500,
        },
        {
          say: 'At the corner where the arrows start, the normal has length $\\sqrt{3}${root three}: the green parallelogram is about one point seven times the size of its shadow on the floor. The bowl is tilted there, and tilt stretches area.',
          do: async (s, o) => {
            await o.t4.write();
            await o.r5.write();
            await s.all(o.shadow.indicate(), o.par.indicate());
            await o.sp.orbit(25, 3500);
          },
        },
      ],
    },

    // 2
    {
      id: 'sphere-area',
      title: 'The area of a sphere',
      scene(s) {
        const sp = s.space3d({ x: 730, y: 290, size: 360, range: 2.4, ticks: 0, axes: false, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(P.sphere({ r: R_PIC }), { color: C.blue, opacity: 0.4, mesh: [12, 8], res: [32, 18], visible: false });
        const eq = S.patch(TH_P[0], TH_P[1], PHI_EQ[0], PHI_EQ[1], { color: C.yellow, visible: false });
        const pole = S.patch(TH_P[0], TH_P[1], PHI_POLE[0], PHI_POLE[1], { color: C.yellow, visible: false });
        const Phi2 = (th, ph) => sph(R_PIC)(ph, th);
        const thM = (TH_P[0] + TH_P[1]) / 2;
        const phM = (PHI_EQ[0] + PHI_EQ[1]) / 2;
        const labs = sp.group3d({ visible: false });
        sp.label3d(Phi2(TH_P[0], phM).map((c) => c * 1.12), 'R\\,d\\varphi', { size: 30, color: C.teal, anchor: 'left', backing: true, parent: labs });
        sp.label3d(Phi2(thM, PHI_EQ[1]).map((c) => c * 1.12), 'R\\sin\\varphi\\,d\\theta', { size: 30, color: C.orange, anchor: 'below', backing: true, parent: labs });
        const rows = [
          ['\\Phi = R\\,\\langle \\sin\\varphi\\cos\\theta,\\ \\sin\\varphi\\sin\\theta,\\ \\cos\\varphi\\rangle', 75],
          ['dS = \\col{teal}{(R\\,d\\varphi)}\\,\\col{orange}{(R\\sin\\varphi\\,d\\theta)}', 172],
          ['\\col{blue}{\\Phi_\\varphi \\times \\Phi_\\theta = R\\sin\\varphi\\;\\Phi}', 232],
          ['\\col{blue}{|\\Phi_\\varphi \\times \\Phi_\\theta| = R^2\\sin\\varphi}', 292],
          ['A = \\int_0^{2\\pi}\\!\\!\\int_0^{\\pi} R^2\\sin\\varphi\\,d\\varphi\\,d\\theta', 275],
          [`\\text{inner: } \\Big[-\\cos\\varphi\\Big]_0^{\\pi} = 1 + 1 = ${texNum(SPH_INNER)}`, 372, 30],
          [`A = 2\\pi R^2\\cdot ${texNum(SPH_INNER)} = \\col{green}{${texNum(SPH_AREA1 / PI)}\\pi R^2}`, 460],
        ].map(([t, y, size = 32]) => left(s, t, y, { size }));
        const note = left(s, '\\varphi\\text{: angle down from the } z\\text{-axis}', 118, { size: 28, color: C.muted });
        return { sp, S, eq, pole, labs, rows, note };
      },
      steps: [
        {
          say: 'The sphere of radius $R${R}, parametrized by the spherical angles $\\varphi${phi} and $\\theta${theta}. Equal steps in the angles don\'t give equal patches: the patch near the pole is pinched.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ along: 'v', duration: 1400 });
            await s.all(o.rows[0].write(), o.note.fadeIn({ delay: 600 }));
            await o.eq.fadeIn({ shift: [0, 0] });
            await o.pole.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'A patch has sides $R\\,d\\varphi${R d phi} down the meridian and $R\\sin\\varphi\\,d\\theta${R sine phi d theta} around the circle of latitude. The cross product agrees: $\\Phi_\\varphi \\times \\Phi_\\theta${phi sub phi cross phi sub theta} is $R\\sin\\varphi${R sine phi} times $\\Phi${phi} itself, with length $R^2\\sin\\varphi${R squared sine phi}.',
          do: async (s, o) => {
            await o.labs.fadeIn();
            await o.rows[1].write();
            await o.rows[2].write();
            await o.rows[3].write();
          },
          hold: 3000,
        },
        {
          say: 'Integrate $\\varphi${phi} from zero to $\\pi${pi} and $\\theta${theta} all the way around. The inner integral of sine is two, so the area is $4\\pi R^2${four pi R squared}.',
          do: async (s, o) => {
            await s.all(o.rows[1].fadeOut(), o.rows[2].fadeOut());
            await o.rows[3].shift(0, 172 - 292);
            await o.rows[4].write();
            await o.rows[5].write();
            await o.rows[6].write();
            await o.sp.orbit(60, 4500);
          },
        },
      ],
    },

    // 3
    {
      id: 'paraboloid-area',
      title: "A paraboloid's area",
      scene(s) {
        const sp = bowlSpace(s, { x: 730, size: 340 });
        const S = sp.surface(BOWL, { domain: { disk: R3 }, color: C.blue, opacity: 0.7, mesh: 8, res: 30, visible: false });
        const shadow = sp.region({ disk: R3 }, { color: C.yellow, opacity: 0.4, visible: false });
        const rimFront = -75 * (PI / 180); // the shadow's rim point that sits front-left once the orbit ends (yaw 20°)
        const sLab = sp.label3d([R3 * Math.cos(rimFront), R3 * Math.sin(rimFront), 0], `\\text{shadow } ${texNum(SHADOW)}`, { size: 30, color: C.yellow, anchor: 'below', backing: true, visible: false });
        const rows = [
          ['\\vec N = \\langle -g_x,\\ -g_y,\\ 1\\rangle', 65],
          ['|\\vec N| = \\sqrt{1 + g_x^2 + g_y^2}', 135],
          ['\\text{graph: } \\Phi = \\langle x,\\ y,\\ g(x, y)\\rangle', 190, 28, C.muted],
          ['g = x^2 + y^2\\!:\\ \\ g_x = 2x,\\ g_y = 2y', 255, 30],
          ['\\col{blue}{|\\vec N| = \\sqrt{1 + 4x^2 + 4y^2}}', 325],
          [`x^2 + y^2 = z \\le ${H3} \\;\\Rightarrow\\; 0 \\le r \\le \\sqrt${H3}`, 135, 30],
          ['x^2 + y^2 = r^2,\\quad dA = r\\,dr\\,d\\theta', 180, 28, C.muted],
          ['A = \\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} \\sqrt{1 + 4r^2}\\;r\\,dr\\,d\\theta', 275],
          ['u = 1 + 4r^2,\\quad du = 8r\\,dr', 375, 30],
          ['\\int \\sqrt{u}\\,\\frac{du}{8} = \\frac{1}{12}\\,u^{3/2}', 290, 30],
          ['A = 2\\pi\\cdot\\frac{1}{12}\\Big[(1 + 4r^2)^{3/2}\\Big]_0^{\\sqrt2}', 385],
          [`= \\frac{\\pi}{6}(${texNum(TOP27)} - 1) = \\col{green}{${texNum(PARA_A)}}`, 480],
        ].map(([t, y, size = 32, color]) => left(s, t, y, color ? { size, color } : { size }));
        return { sp, S, shadow, sLab, rows };
      },
      steps: [
        {
          say: 'The bowl $z = x^2 + y^2${z equals x squared plus y squared}, cut off at height two. For any graph, the normal is $\\langle -g_x, -g_y, 1\\rangle${the vector minus g x, minus g y, one}, with length $\\sqrt{1 + g_x^2 + g_y^2}${root of one plus g x squared plus g y squared}.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ duration: 1200 });
            await o.rows[0].write();
            await o.rows[1].write();
            await o.rows[2].fadeIn();
          },
        },
        {
          say: 'Here $g = x^2 + y^2${g equals x squared plus y squared}, so $g_x = 2x${g x equals two x} and $g_y = 2y${g y equals two y}. Square them and add one: the normal has length $\\sqrt{1 + 4x^2 + 4y^2}${root of one plus four x squared plus four y squared}.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.rows[4].write();
          },
          hold: 2000,
        },
        {
          say: 'The shadow is a disk of radius $\\sqrt{2}${root two}, so go polar, and remember the extra $r${r}. Then substitute $u = 1 + 4r^2${u equals one plus four r squared}.',
          do: async (s, o) => {
            await s.all(...[0, 1, 2, 3].map((i) => o.rows[i].fadeOut()));
            await o.rows[4].shift(0, 65 - 325);
            await o.shadow.fadeIn({ shift: [0, 0] });
            await o.rows[5].write();
            await o.rows[6].fadeIn();
            await o.rows[7].write();
            await o.rows[8].write();
          },
          hold: 3000,
        },
        {
          say: 'With $du = 8r\\,dr${d u equals eight r d r}, the inner integral becomes $\\int \\sqrt{u}\\,\\frac{du}{8}${the integral of root u, d u over eight}, which is $\\frac{1}{12}u^{3/2}${one twelfth, u to the three halves}. The outer integral just multiplies by $2\\pi${two pi}.',
          do: async (s, o) => {
            await s.all(...[4, 5, 6].map((i) => o.rows[i].fadeOut()));
            await s.all(o.rows[7].shift(0, 100 - 275), o.rows[8].shift(0, 195 - 375));
            await o.rows[9].write();
            await o.rows[10].write();
          },
          hold: 2000,
        },
        {
          say: 'That gives $\\frac{\\pi}{6}(27 - 1)${pi over six, times twenty-seven minus one}: thirteen pi over three. More than the shadow\'s two pi, because the surface tilts.',
          do: async (s, o) => {
            await o.rows[11].write();
            await o.sp.orbit(55, 4500);
            await o.sLab.fadeIn();
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-surface-area',
      kind: 'lab',
      title: 'Surface area in the lab',
      say: 'This lab tool measures surface area. Compare the bowl with its shadow, then make the bowl taller.',
      prompt: 'This lab tool is built for a chapter 5 topic, but here we only use what it says about the surface: it takes any parametrization $\\Phi(u, v)$ and works out $|\\Phi_u\\times\\Phi_v|$ and the surface area $\\iint_D |\\Phi_u\\times\\Phi_v|\\,du\\,dv$ for you.',
      tool: 'flux',
      hide: ['presets', 'notes', 'flip', 'arrows', 'normals', 'ambient', 'boundary', 'F'],
      example: {
        values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', 'sqrt(2)'], V: ['0', '2pi'], F: ['0', '0', '1'], flip: false },
        steps: [
          { note: `The bowl $z = x^2 + y^2$ up to height $${H3}$, in polar parameters ($x = u\\cos v$, $y = u\\sin v$). Its area is $${texNum(PARA_A)} \\approx ${PARA_A.toFixed(2)}$, against $${texNum(SHADOW)} \\approx ${SHADOW.toFixed(2)}$ for its shadow, the disk of radius $\\sqrt2$: the tilt makes the difference.` },
          { note: `Any surface works: the sphere of radius $2$ has area $${piTex(LAB_SPH)} \\approx ${LAB_SPH.toFixed(2)}$.`, values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { R: 2 } },
        ],
      },
      task: {
        prompt: `Back to the bowl $z = x^2 + y^2$. Find the area of the part **up to height $z = ${LAB_H}$**.`,
        start: { values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', 'sqrt(2)'], V: ['0', '2pi'] } },
        check(snap, h) {
          const r = snap.results;
          const P = snap.values.Phi ?? [];
          if (r.error) return r.error;
          if (typeof r.area !== 'number') return false;
          if (!h.sameExpr(P[2], `(${P[0]})^2 + (${P[1]})^2`, ['u', 'v'])) return 'Keep the surface on the bowl: $z$ must equal $x^2 + y^2$.';
          if (h.near(r.area, LAB_A, 1e-4)) return true;
          return `The area is $${r.area.toFixed(3)}$. Make the bowl reach height $${LAB_H}$: the height is $u^2$, so how far does $u$ go? Keep $v$ all the way around.`;
        },
        hint: `Only the $u$-range changes: the rim is where $u^2 = ${LAB_H}$.`,
        solution: { values: { U: ['0', `sqrt(${LAB_H})`] }, note: `With $0 \\le u \\le \\sqrt${LAB_H}$: $\\int_0^{2\\pi}\\!\\int_0^{\\sqrt${LAB_H}} u\\sqrt{1 + 4u^2}\\,du\\,dv = \\frac{\\pi}{6}\\big(${LAB_TOP}^{3/2} - 1\\big) = ${piTex(LAB_A)} \\approx ${LAB_A.toFixed(2)}$.` },
        success: `**$${piTex(LAB_A)}$.** Three times the height gives almost five times the area: the bowl gets steeper as it rises, so each ring of the shadow stands for more and more surface.`,
      },
    },

    // 4
    {
      id: 'try-cone-area',
      kind: 'try',
      title: 'Your turn',
      say: 'Your turn. Find the area of this cone. Use the graph formula.',
      prompt: `Find the area of the cone $z = \\sqrt{x^2 + y^2}$ for $0 \\le z \\le ${CONE_H}$. Give the exact value (\`sqrt\` and \`pi\` work).`,
      figure(s) {
        const sp = s.space3d({ x: 480, y: 310, size: 520, range: [[-2.2, 2.2], [-2.2, 2.2], [0, 2.3]], floor: true, ticks: 0, yaw: CAM[0], pitch: 24 });
        sp.surface(CONE, { domain: { disk: CONE_H }, color: C.blue, opacity: 0.7, mesh: 8, res: 30 });
        sp.label3d([0, 0, CONE_H + 0.15], `z = ${CONE_H}`, { size: 40, anchor: 'above', backing: true });
      },
      answer: { type: 'number', value: CONE_KEY },
      hint: `$\\sqrt{1 + g_x^2 + g_y^2}$ is the same number at every point; the shadow is a disk of radius $${CONE_H}$.`,
      solution: [
        `With $g = \\sqrt{x^2 + y^2}$: $g_x = \\frac{x}{\\sqrt{x^2+y^2}}$, $g_y = \\frac{y}{\\sqrt{x^2+y^2}}$, so $g_x^2 + g_y^2 = \\frac{x^2 + y^2}{x^2 + y^2} = 1$ and $|\\vec N| = \\sqrt{1 + 1} = ${texNum(CONE_TILT)}$ everywhere.`,
        `The shadow: $z = \\sqrt{x^2 + y^2} = r \\le ${CONE_H}$, the disk $0 \\le r \\le ${CONE_H}$. In polar coordinates ($dA = r\\,dr\\,d\\theta$): $$A = \\iint_D ${texNum(CONE_TILT)}\\,dA = \\int_0^{2\\pi}\\!\\!\\int_0^{${CONE_H}} \\sqrt2\\,r\\,dr\\,d\\theta.$$`,
        `Inner: $\\sqrt2\\Big[\\frac{r^2}{2}\\Big]_0^{${CONE_H}} = ${texNum(CONE_H * CONE_H / 2)}\\sqrt2$. Outer: $2\\pi\\cdot ${texNum(CONE_H * CONE_H / 2)}\\sqrt2 = ${texNum(CONE_A)}$.`,
        `Check: that is $\\sqrt2$ times the shadow's area $${texNum(CONE_SHADOW)}$. (Without the $\\sqrt2$ you'd have only the shadow.)`,
      ],
    },

    // 5
    {
      id: 'scalar-integral',
      title: 'Integrating a function over a surface',
      scene(s) {
        const card = s.defCard({ kind: 'definition', title: 'Surface integral of a function', y: 100, width: 880, tex: '\\iint_S f\\,dS = \\iint_D f(\\Phi(u,v))\\,|\\Phi_u\\times\\Phi_v|\\,du\\,dv', visible: false });
        const sp = s.space3d({ x: 700, y: 360, size: 330, range: [[-1.2, 1.2], [-1.2, 1.2], [0, 1.2]], floor: true, ticks: 0, yaw: CAM[0], pitch: 24, visible: false });
        const S = sp.parametric(P.sphere({ r: 1, phi: [0, PI / 2] }), { colorBy: (x, y, z) => z, opacity: 0.85, mesh: [12, 4], res: [32, 12], visible: false });
        const hot = S.patch(-0.1, 0.3, 0.25, 0.55, { color: C.purple, visible: false });
        const cold = S.patch(-0.1, 0.3, 1.2, 1.5, { color: C.purple, visible: false });
        const pin = (th, ph) => [Math.sin(ph) * Math.cos(th) * 1.05, Math.sin(ph) * Math.sin(th) * 1.05, Math.cos(ph) * 1.05];
        const hotL = sp.label3d(pin(0.3, 0.4), `f \\approx ${Math.cos(0.4).toFixed(1)}`, { size: 30, anchor: 'right', backing: true, visible: false });
        const coldL = sp.label3d(pin(0.3, 1.35), `f \\approx ${Math.cos(1.35).toFixed(1)}`, { size: 30, anchor: 'right', backing: true, visible: false });
        const r1 = left(s, 'f = z = \\cos\\varphi', 195);
        const n1 = left(s, '\\text{unit sphere: } z = \\rho\\cos\\varphi,\\ \\rho = 1', 240, { size: 28, color: C.muted });
        const r2 = left(s, 'dS = \\sin\\varphi\\,d\\varphi\\,d\\theta', 290);
        const n2 = left(s, '|\\vec N| = R^2\\sin\\varphi \\text{ with } R = 1', 335, { size: 28, color: C.muted });
        const r3a = left(s, '\\iint_S z\\,dS', 320, { size: 32 });
        const r3 = left(s, '= \\int_0^{2\\pi}\\!\\!\\int_0^{\\pi/2} \\cos\\varphi\\sin\\varphi\\,d\\varphi\\,d\\theta', 415, { size: 30 });
        const r3b = left(s, `\\text{inner: } \\Big[\\dfrac{\\sin^2\\varphi}{2}\\Big]_0^{\\pi/2} = ${dfrac(texNum(HEMI_INNER))}`, 412, { size: 30 });
        const r4 = left(s, `= 2\\pi\\cdot ${dfrac(texNum(HEMI_INNER))} = \\col{green}{${texNum(HEMI)}}`, 500, { size: 32 });
        return { card, sp, S, hot, cold, hotL, coldL, r1, n1, r2, n2, r3a, r3, r3b, r4 };
      },
      steps: [
        {
          say: 'Now weight each patch\'s area by a function $f${f}. If $f${f} is the density of a thin metal sheet, this adds up its mass: where $f${f} is big, near the top, a patch counts for more.',
          do: async (s, o) => {
            await o.card.reveal();
            await o.sp.draw();
            await o.S.grow({ along: 'v', duration: 1200 });
            await s.all(o.hot.fadeIn({ shift: [0, 0] }), o.hotL.fadeIn());
            await s.all(o.cold.fadeIn({ shift: [0, 0] }), o.coldL.fadeIn());
          },
        },
        {
          say: 'Take $f = z${f equals z} on the upper unit hemisphere. In spherical angles, $f = \\cos\\varphi${f equals cosine phi}, and with radius one, $dS = \\sin\\varphi\\,d\\varphi\\,d\\theta${d S equals sine phi d phi d theta}.',
          do: async (s, o) => {
            await s.all(o.r1.write(), o.n1.fadeIn({ delay: 500 }));
            await s.all(o.r2.write(), o.n2.fadeIn({ delay: 500 }));
          },
          hold: 2000,
        },
        {
          say: 'Multiply them and integrate over the upper half: $\\varphi${phi} from zero to $\\frac{\\pi}{2}${pi over two}, $\\theta${theta} all the way around.',
          do: async (s, o) => {
            await s.all(o.n1.fadeOut(), o.n2.fadeOut());
            await o.r2.shift(0, 245 - 290);
            await o.r3a.write();
            await o.r3.write();
          },
          hold: 2500,
        },
        {
          say: 'The inner integral is one half, and the outer one multiplies by two pi. The answer is $\\pi${pi}.',
          do: async (s, o) => {
            await s.all(o.r1.fadeOut(), o.r2.fadeOut());
            await s.all(o.r3a.shift(0, -100), o.r3.shift(0, -100));
            await o.r3b.write();
            await o.r4.write();
            await o.sp.orbit(30, 4000);
          },
        },
      ],
    },

    // 6
    {
      id: 'cylinder-integral',
      title: 'On a cylinder',
      scene(s) {
        const sp = s.space3d({ x: 706, y: 290, size: 320, range: [[-2.3, 2.3], [-2.3, 2.3], [0, 3.3]], floor: true, ticks: 0, yaw: CAM[0], pitch: CAM[1], visible: false });
        const S = sp.parametric(P.cylinder({ r: CYL_R, h: [0, CYL_H] }), { color: C.blue, opacity: 0.55, mesh: [12, 4], res: [36, 6], visible: false });
        const ns = S.normals({ n: [8, 2], length: 0.6, color: C.purple, visible: false });
        const nv = S.normalAt(-1.2, 2.4, { length: 0.9, color: C.purple, visible: false });
        const nTip = cylPhi(-1.2, 2.4).map((c, i) => (i < 2 ? c * (1 + 0.9 / CYL_R) : c));
        const nl = sp.label3d(nTip, '|\\vec N| = 2', { size: 30, color: C.purple, anchor: 'below', backing: true, visible: false });
        const r1 = left(s, '\\Phi(\\theta, z) = \\langle 2\\cos\\theta,\\ 2\\sin\\theta,\\ z\\rangle', 70, { size: 32 });
        const rb = left(s, `0 \\le \\theta \\le 2\\pi,\\quad 0 \\le z \\le ${CYL_H}`, 125, { size: 30 });
        const r4 = left(s, `x^2 + y^2 = 4\\cos^2\\theta + 4\\sin^2\\theta = ${CYL_F}`, 180, { size: 30 });
        const pt = left(s, '\\col{orange}{\\Phi_\\theta = \\langle -2\\sin\\theta, 2\\cos\\theta, 0\\rangle}', 236, { size: 30 });
        const pz = left(s, '\\col{teal}{\\Phi_z = \\langle 0,\\ 0,\\ 1\\rangle}', 297, { size: 30 });
        const r2 = left(s, '\\Phi_\\theta \\times \\Phi_z = \\langle 2\\cos\\theta,\\ 2\\sin\\theta,\\ 0\\rangle', 352, { size: 30 });
        const r3 = left(s, `\\col{purple}{|\\vec N| = \\sqrt{4\\cos^2\\theta + 4\\sin^2\\theta} = ${CYL_N}}`, 412, { size: 30 });
        const r5a = left(s, '\\iint_S (x^2 + y^2)\\,dS', 252, { size: 30 });
        const r5 = left(s, `= \\int_0^{2\\pi}\\!\\!\\int_0^{${CYL_H}} ${CYL_F}\\cdot ${CYL_N}\\,dz\\,d\\theta`, 342, { size: 30 });
        const r6 = left(s, `\\text{inner: } \\int_0^{${CYL_H}} ${CYL_F * CYL_N}\\,dz = ${CYL_INNER}`, 330, { size: 30 });
        const r7 = left(s, `\\text{outer: } \\int_0^{2\\pi} ${CYL_INNER}\\,d\\theta = \\col{green}{${texNum(CYL_I)}}`, 430, { size: 32 });
        return { sp, S, ns, nv, nl, r1, rb, r4, pt, pz, r2, r3, r5a, r5, r6, r7 };
      },
      steps: [
        {
          say: 'Integrate $x^2 + y^2${x squared plus y squared} over the cylinder of radius two, from height zero to three, parametrized by $\\theta${theta} and $z${z}. On the cylinder, $x^2 + y^2${x squared plus y squared} is just four.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ duration: 1200 });
            await s.all(o.r1.write(), o.rb.fadeIn({ delay: 600 }));
            await o.r4.write();
          },
          hold: 2000,
        },
        {
          say: 'Differentiate in each parameter, then cross. The normal $\\Phi_\\theta \\times \\Phi_z${phi sub theta cross phi sub z} points straight out from the axis, and its length is the radius: two.',
          do: async (s, o) => {
            await o.pt.write();
            await o.pz.write();
            await o.r2.write();
            await o.ns.draw({ lag: 40 });
            await s.all(o.nv.grow(), o.nl.fadeIn({ delay: 500 }), o.r3.write());
          },
          hold: 2500,
        },
        {
          say: 'So the integrand is four times two, a constant, over the parameter rectangle: $\\theta${theta} two pi around, $z${z} three high.',
          do: async (s, o) => {
            await s.all(o.pt.fadeOut(), o.pz.fadeOut(), o.r2.fadeOut(), o.r3.fadeOut());
            await o.r5a.write();
            await o.r5.write();
          },
          hold: 2500,
        },
        {
          say: 'Integrate $z${z} first: eight times three is twenty-four. Then going around in $\\theta${theta} multiplies by $2\\pi${two pi}: forty-eight pi.',
          do: async (s, o) => {
            await s.all(o.rb.fadeOut(), o.r4.fadeOut());
            await s.all(o.r5a.shift(0, -110), o.r5.shift(0, -110));
            await o.r6.write();
            await o.r7.write();
            await o.sp.orbit(50, 4000);
          },
        },
      ],
    },

    // 7
    {
      id: 'fill-ds',
      kind: 'blanks',
      title: 'Fill in the blanks',
      say: 'Compute the normal of this plane, its length, and the area over the unit square.',
      prompt: 'For $\\Phi(u,v) = \\langle u,\\ v,\\ 3 - u - v\\rangle$ over $0 \\le u \\le 1$, $0 \\le v \\le 1$: fill in the normal, its length and the area (exact values; `sqrt(…)` works).',
      figure(s) {
        const sp = s.space3d({ x: 480, y: 300, size: 500, range: [[0, 1.4], [0, 1.4], [0, 3.2]], floor: true, ticks: 1, yaw: CAM[0], pitch: CAM[1] });
        sp.parametric({ fn: PL, u: [0, 1], v: [0, 1], edges: ['u0', 'u1', 'v0', 'v1'] }, { color: C.blue, opacity: 0.75, mesh: [4, 4], res: [4, 4] });
        sp.region([0, 1, 0, 1], { color: C.yellow, opacity: 0.4 });
      },
      lines: [
        [{ tex: '\\Phi_u \\times \\Phi_v = \\langle \\blank{n1}, \\blank{n2}, \\blank{n3} \\rangle', blanks: {
          n1: { answer: { type: 'number', value: String(PL_N[0]) }, hint: '$\\Phi_u = \\langle 1, 0, -1\\rangle$ and $\\Phi_v = \\langle 0, 1, -1\\rangle$.' },
          n2: { answer: { type: 'number', value: String(PL_N[1]) } },
          n3: { answer: { type: 'number', value: String(PL_N[2]) } },
        } }],
        [{ tex: '|\\Phi_u \\times \\Phi_v| = \\blank{len}', blanks: { len: { answer: { type: 'number', value: PL_KEY }, width: 3, hint: 'The length of $\\langle a, b, c\\rangle$ is $\\sqrt{a^2 + b^2 + c^2}$.' } } }],
        [{ tex: 'A = \\int_0^1\\!\\!\\int_0^1 |\\vec N|\\,du\\,dv = \\blank{area}', blanks: { area: { answer: { type: 'number', value: keyed('sqrt(3)', PL_A, 'fill area') }, width: 3, hint: 'The length is a constant; the square has area 1.' } } }],
      ],
      solution: [
        `$\\Phi_u = \\langle 1, 0, -1\\rangle$, $\\Phi_v = \\langle 0, 1, -1\\rangle$, so $$\\Phi_u\\times\\Phi_v = \\langle 0\\cdot(-1) - (-1)\\cdot 1,\\ (-1)\\cdot 0 - 1\\cdot(-1),\\ 1\\cdot 1 - 0\\cdot 0\\rangle = ${texVecInt(PL_N)}.$$`,
        `Its length is $\\sqrt{1^2 + 1^2 + 1^2} = ${texNum(PL_LEN)}$, the same everywhere: a plane tilts the same amount at every point.`,
        `So $$A = \\int_0^1\\!\\!\\int_0^1 ${texNum(PL_LEN)}\\,du\\,dv = ${texNum(PL_LEN)}\\cdot 1\\cdot 1 = ${texNum(PL_A)},$$ about $1.73$ times the unit-square shadow.`,
      ],
    },

    // 8
    {
      id: 'mistake-shadow',
      title: 'The trap: integrating over the shadow',
      scene(s) {
        const sp = bowlSpace(s, { x: 740, size: 320, floor: false });
        const S = sp.surface(BOWL, { domain: { disk: R3 }, color: C.blue, opacity: 0.45, mesh: 8, res: 30, visible: false });
        const shadow = sp.region({ disk: R3 }, { color: C.yellow, opacity: 0.35, visible: false });
        const d = 0.3;
        const inBox = [-d / 2, d / 2, -d / 2, d / 2];
        const outBox = [OUT_X - d / 2, OUT_X + d / 2, -d / 2, d / 2];
        const pIn = S.patch(...inBox, { color: C.green, visible: false });
        const pOut = S.patch(...outBox, { color: C.green, visible: false });
        const sIn = sp.region(inBox, { color: C.orange, opacity: 0.7, z: 0.01, visible: false });
        const sOut = sp.region(outBox, { color: C.orange, opacity: 0.7, z: 0.01, visible: false });
        const lIn = sp.label3d([0, d / 2 + 0.05, 0.05], `\\times ${T_IN.toFixed(1)}`, { size: 30, color: C.green, anchor: 'right', backing: true, visible: false });
        const lOut = sp.label3d([OUT_X, d / 2 + 0.1, BOWL(OUT_X, d / 2 + 0.1)], `\\times ${T_OUT.toFixed(1)}`, { size: 30, color: C.green, anchor: 'right', backing: true, visible: false });
        const wrong = left(s, `\\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} r\\,dr\\,d\\theta = 2\\pi\\cdot ${SH_INNER} = ${texNum(SHADOW)}`, 110, { color: C.yellow, size: 32 });
        const note = left(s, '\\text{= the shadow\'s area}', 190, { size: 30, color: C.yellow });
        const right = left(s, `\\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} \\part{t}{\\sqrt{1 + 4r^2}}\\,r\\,dr\\,d\\theta = \\col{green}{${texNum(PARA_A)}}`, 310, { size: 30 });
        const tf = left(s, `\\text{tilt: } \\sqrt{1 + 0} = ${T_IN_I} \\text{ up to } \\sqrt{1 + ${RIM_4R2}} = ${T_RIM_I}`, 400, { size: 30 });
        const cmp = left(s, `${texNum(PARA_A)} \\approx ${PARA_A.toFixed(2)} \\quad\\text{vs}\\quad ${texNum(SHADOW)} \\approx ${SHADOW.toFixed(2)}`, 480, { size: 30 });
        return { sp, S, shadow, pIn, pOut, sIn, sOut, lIn, lOut, wrong, note, right, tf, cmp };
      },
      steps: [
        {
          say: 'Here\'s the trap: setting up the paraboloid\'s area and leaving out $|\\vec N|${the length of N}. What\'s left, $\\iint_D 1\\,dA${the double integral over D of one, d A}, is just the area of the shadow: two pi.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ duration: 1000 });
            await o.wrong.write();
            await s.all(o.shadow.fadeIn({ shift: [0, 0] }), o.note.fadeIn());
          },
        },
        {
          say: 'Compare two patches with the same shadow. At the bottom the bowl is flat, and the patch is the size of its shadow. Near the rim it\'s steep, and the patch is two and a half times bigger.',
          do: async (s, o) => {
            await s.all(o.sIn.fadeIn({ shift: [0, 0] }), o.sOut.fadeIn({ shift: [0, 0] }));
            await s.all(o.pIn.fadeIn({ shift: [0, 0] }), o.pOut.fadeIn({ shift: [0, 0] }));
            await s.all(o.lIn.fadeIn(), o.lOut.fadeIn());
          },
        },
        {
          say: 'That tilt factor, $\\sqrt{1 + 4r^2}${root of one plus four r squared}, is the whole point. Leave it out and you get two pi; keep it and you get thirteen pi over three, more than twice as much.',
          do: async (s, o) => {
            await s.strike(o.wrong, { color: 'yellow' });
            await o.right.write();
            await s.ring([o.right, 't'], { color: 'green' });
            await o.tf.fadeIn();
            await o.cmp.fadeIn();
          },
        },
      ],
    },

    // 9
    {
      id: 'try-orientation',
      kind: 'try',
      title: 'Your turn',
      say: 'Quick question: what if the normal points to the other side?',
      prompt: 'If you replace $\\vec N = \\Phi_u\\times\\Phi_v$ by $-\\vec N$ (the normal pointing to the other side of the surface, e.g. by swapping $u$ and $v$), what happens to $\\iint_S f\\,dS$?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'It stays the same', why: 'Right: $dS = |\\vec N|\\,du\\,dv$ uses only the length, and $|-\\vec N| = |\\vec N|$.' },
        { id: 'negates', label: 'It changes sign', why: 'That would need an integral that uses the vector $\\vec N$ itself, not its length (chapter 5 has those). $dS$ only uses $|\\vec N|$.' },
        { id: 'zero', label: 'It becomes zero', why: 'Nothing cancels: you compute with one parametrization, and every patch still has positive area.' },
        { id: 'depends', label: 'It depends on $f$', why: 'The factor $|\\vec N|$ is the same for both normals, whatever $f$ is.' },
      ],
      hint: 'Which part of $\\vec N$ does $dS$ use?',
      solution: [
        '$\\iint_S f\\,dS = \\iint_D f(\\Phi)\\,|\\Phi_u\\times\\Phi_v|\\,du\\,dv$ only uses the **length** of the normal.',
        'Swapping $u$ and $v$ flips $\\Phi_u\\times\\Phi_v$ to $\\Phi_v\\times\\Phi_u = -\\vec N$, but $|-\\vec N| = |\\vec N|$. Areas and masses are positive both ways: the integral **stays the same**.',
      ],
    },

    // 10
    {
      id: 'wo-surface-area',
      kind: 'workout',
      title: 'Work it out',
      say: 'A plane over a region. Find the tilt factor first.',
      ...WO_AREA,
      generate(rand) {
        const [a, b] = rand.pick([[2, 2], [4, 8], [8, 4]]);
        const tri = rand.pick([true, false]);
        let m = rand.int(1, 4);
        let n = rand.int(1, 4);
        if (tri && (m * n) % 2) n += 1;
        return areaItem({ a, b, c: rand.int(6, 12), m, n, tri });
      },
    },

    // 11
    {
      id: 'cp-ds',
      kind: 'explain',
      title: 'Explain it back',
      say: 'In your own words: where does the formula for d S come from?',
      prompt: 'Why is $dS = |\\Phi_u\\times\\Phi_v|\\,du\\,dv$? Explain as if to a classmate.',
      points: [
        '$\\Phi$ maps a small $du$ by $dv$ rectangle of parameters to a small patch of the surface.',
        'The patch is nearly the parallelogram with sides $\\Phi_u\\,du$ and $\\Phi_v\\,dv$ (the tangent vectors times the steps).',
        'The area of a parallelogram is the length of the cross product of its sides: $|\\Phi_u\\times\\Phi_v|\\,du\\,dv$.',
        'It is the surface version of $ds = |\\vec r\\,\'(t)|\\,dt$ for curves.',
      ],
    },

    // 12
    {
      id: 'summary-surface',
      title: 'What you have now',
      scene(s) {
        const mk = (x, range) => s.space3d({ x, y: 240, size: 250, range, ticks: 0, yaw: CAM[0], pitch: 22, visible: false });
        const a = mk(185, 1.3);
        const sphere = a.parametric(P.sphere({ r: 1 }), { color: C.blue, opacity: 0.5, mesh: [10, 6], res: [28, 16], visible: false });
        const patch = sphere.patch(TH_P[0], TH_P[1], PHI_EQ[0], PHI_EQ[1], { color: C.yellow, visible: false });
        const b = mk(480, [[-1.5, 1.5], [-1.5, 1.5], [0, 2.1]]);
        const bowl = b.surface(BOWL, { domain: { disk: R3 }, color: C.blue, opacity: 0.7, mesh: 6, res: 24, visible: false });
        const sh = b.region({ disk: R3 }, { color: C.yellow, opacity: 0.35, visible: false });
        const c = mk(775, [[-1.1, 1.1], [-1.1, 1.1], [0, 1.1]]);
        const hemi = c.parametric(P.sphere({ r: 1, phi: [0, PI / 2] }), { colorBy: (x, y, z) => z, opacity: 0.85, mesh: [10, 4], res: [28, 10], visible: false });
        const caps = [
          ['dS = |\\vec N|\\,du\\,dv', 185],
          ['\\sqrt{1 + g_x^2 + g_y^2}\\,dA', 480],
          ['\\iint_S f\\,dS', 775],
        ].map(([t, x]) => s.tex(t, { x, y: 478, size: 32, visible: false }));
        const next = s.text('Next: vector fields', { x: 480, y: 552, size: 30, color: C.muted, visible: false });
        return { a, sphere, patch, b, bowl, sh, c, hemi, caps, next };
      },
      steps: [
        {
          say: 'A patch of surface has area $|\\vec N|\\,du\\,dv${the length of N, d u d v}: the parallelogram of the two tangent vectors.',
          do: async (s, o) => {
            await o.a.draw();
            await s.all(o.sphere.grow({ along: 'v', duration: 1000 }), o.caps[0].fadeIn());
            await o.patch.fadeIn({ shift: [0, 0] });
          },
        },
        {
          say: 'On a graph the normal length is $\\sqrt{1 + g_x^2 + g_y^2}${root of one plus g x squared plus g y squared}. That is at least one, so a graph never has less area than its shadow.',
          do: async (s, o) => {
            await o.b.draw();
            await s.all(o.bowl.grow({ duration: 1000 }), o.sh.fadeIn({ shift: [0, 0] }), o.caps[1].fadeIn());
          },
        },
        {
          say: 'And weighting by a function gives $\\iint_S f\\,dS${the surface integral of f d S}, like the mass of a sheet. That completes chapter four. Next: vector fields.',
          do: async (s, o) => {
            await o.c.draw();
            await s.all(o.hemi.grow({ along: 'v', duration: 1000 }), o.caps[2].fadeIn());
            await o.next.fadeIn();
            await s.all(o.a.orbit(40, 4000), o.b.orbit(40, 4000), o.c.orbit(40, 4000));
          },
        },
      ],
    },
  ],
};

/** ⟨a, b, c⟩ of integers in TeX. */
function texVecInt(v) {
  return `\\langle ${v.join(', ')}\\rangle`;
}
