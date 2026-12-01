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
const R_PIC = 2;
/** The two patches: same dθ, dφ, one at the equator and one near the pole (θ, φ ranges). */
const TH_P = [-0.75, -0.35];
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

/** Beat 6: f = x² + y² on the cylinder r = 2, 0 ≤ z ≤ 3. */
const CYL_R = 2;
const CYL_H = 3;
const cylPhi = (th, z) => [CYL_R * Math.cos(th), CYL_R * Math.sin(th), z];
const CYL_N = intOf(norm(normalOf(cylPhi, 0.9, 1)), 'cylinder |N|'); // 2
const RSQ = fn('x^2 + y^2', ['x', 'y', 'z']);
const CYL_F = intOf(RSQ(...cylPhi(0.4, 1)), 'x² + y² on the cylinder'); // 4
const CYL_I = surfaceIntegral(RSQ, cylPhi, 0, TAU, 0, CYL_H);
keyed('48pi', CYL_I, 'cylinder integral');

/** Beat 7: the plane Φ = ⟨u, v, 3 − u − v⟩ over the unit square. */
const PL = (u, v) => [u, v, 3 - u - v];
const PL_N = normalOf(PL, 0.3, 0.6).map((c, i) => intOf(c, `plane N${i}`));
const PL_LEN = norm(PL_N);
const PL_A = surfaceArea(PL, 0, 1, 0, 1);
const PL_KEY = keyed('sqrt(3)', PL_LEN, 'plane |N|');
keyed('sqrt(3)', PL_A, 'plane area');

/** Beat 8: tilt factors at the centre and near the rim. */
const T_IN = tilt(BOWL, 0, 0);
const T_OUT = tilt(BOWL, 1.15, 0);
const T_RIM = tilt(BOWL, R3, 0); // 3

// ---------------------------------------------------------------- workout: area of a plane over a region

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
    ? m === n ? `the triangle $x, y \\ge 0$, $x + y \\le ${m}$` : `the triangle with vertices $(0,0)$, $(${m},0)$, $(0,${n})$`
    : `the rectangle $0 \\le x \\le ${m}$, $0 \\le y \\le ${n}$`;
  const shadowTex = tri ? `\\tfrac12\\cdot ${m}\\cdot ${n} = ${texNum(shadow)}` : `${m}\\cdot ${n} = ${shadow}`;
  return {
    prompt: `Find the area of the part of the plane $${plane}$ whose projection onto the $xy$-plane is ${region}. Give the exact value.`,
    answer: { type: 'number', value: key },
    hints: [
      `Write the plane as a graph: $z = ${c} - ${a}x - ${b}y$. Then $|\\vec N| = \\sqrt{1 + g_x^2 + g_y^2}$.`,
      'For a plane that factor is a constant, so the area is the factor times the area of the shadow.',
    ],
    solution: [
      `As a graph, $z = g(x, y) = ${c} - ${a}x - ${b}y$, so $g_x = -${a}$, $g_y = -${b}$ and $|\\vec N| = \\sqrt{1 + ${a * a} + ${b * b}} = ${k}$.`,
      `$$A = \\iint_D ${k}\\,dA = ${k}\\cdot\\text{area}(D).$$ The shadow $D$ is ${region}, with area $${shadowTex}$.`,
      `So $A = ${k}\\cdot ${texNum(shadow)} = ${texNum(value)}$.`,
      `Check: the plane tilts, so its area must beat the shadow's $${texNum(shadow)}$; $|\\vec N| = ${k}$ says by a factor of $${k}$ everywhere.`,
    ],
  };
}
const WO_AREA = areaItem({ a: 2, b: 2, c: 8, m: 2, n: 2, tri: true });
assert(WO_AREA.answer.value === '6', 'wo-surface-area is PLAN\'s 6');

// ---------------------------------------------------------------- scene helpers

const left = (s, tex, y, opts = {}) => s.tex(tex, { x: 50, y, size: 34, anchor: [0, 0.5], visible: false, ...opts });

function bowlSpace(s, { x = 670, y = 290, size = 390, visible = false } = {}) {
  return s.space3d({ x, y, size, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.2]], floor: true, yaw: CAM[0], pitch: CAM[1], visible });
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
        const sp = s.space3d({ x: 658, y: 270, size: 430, range: [[-1.6, 1.6], [-1.6, 1.6], [0, 2.4]], floor: true, yaw: CAM[0], pitch: 30, visible: false });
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
        const hero = left(s, '\\Phi(u, v) = \\langle u,\\ v,\\ u^2 + v^2\\rangle', 70, { size: 36 });
        const r1 = left(s, '\\Delta S \\approx \\big|\\col{orange}{\\Phi_u\\,du} \\times \\col{teal}{\\Phi_v\\,dv}\\big|', 160);
        const r2 = left(s, '= |\\Phi_u \\times \\Phi_v|\\,du\\,dv', 230);
        const r3 = left(s, '\\col{green}{dS = |\\Phi_u \\times \\Phi_v|\\,du\\,dv}', 315, { size: 38 });
        const r4 = left(s, '\\text{curves: } ds = |\\vec r\\,\'(t)|\\,dt', 390, { size: 30, color: C.muted });
        const r5 = left(s, `\\text{here } |\\vec N| = ${N1TEX} \\approx ${norm(N1).toFixed(2)}`, 475, { size: 32, color: C.yellow });
        return { sp, S, shadow, patch, drops, vu, vv, vl, par, hero, r1, r2, r3, r4, r5 };
      },
      steps: [
        {
          say: 'Here is the bowl $z = x^2 + y^2${z equals x squared plus y squared}, written as a parametric surface: $\\Phi(u, v) = \\langle u, v, u^2 + v^2\\rangle${phi of u v equals the vector u, v, u squared plus v squared}. Take a tiny rectangle of parameters, $du${d u} by $dv${d v}. Phi lifts it onto the bowl as a small curved patch.',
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
        },
        {
          say: 'At this corner the normal has length $\\sqrt{3}${root three}, so the patch is about one point seven times bigger than its shadow on the floor. The bowl is tilted there, and tilt stretches area.',
          do: async (s, o) => {
            await o.r5.write();
            await s.all(o.shadow.indicate(), o.patch.indicate());
            await o.sp.orbit(30, 3500);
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
        sp.label3d(Phi2(TH_P[1], phM).map((c) => c * 1.12), 'R\\,d\\varphi', { size: 30, color: C.teal, anchor: 'right', backing: true, parent: labs });
        sp.label3d(Phi2(thM, PHI_EQ[1]).map((c) => c * 1.12), 'R\\sin\\varphi\\,d\\theta', { size: 30, color: C.orange, anchor: 'below', backing: true, parent: labs });
        const rows = [
          ['\\Phi = R\\,\\langle \\sin\\varphi\\cos\\theta,\\ \\sin\\varphi\\sin\\theta,\\ \\cos\\varphi\\rangle', 75],
          ['\\col{blue}{\\Phi_\\varphi \\times \\Phi_\\theta = R\\sin\\varphi\\;\\Phi}', 165],
          ['\\col{blue}{|\\Phi_\\varphi \\times \\Phi_\\theta| = R^2\\sin\\varphi}', 235],
          ['A = \\int_0^{2\\pi}\\!\\!\\int_0^{\\pi} R^2\\sin\\varphi\\,d\\varphi\\,d\\theta', 340],
          [`= 2\\pi R^2\\cdot ${texNum(SPH_INNER)} = \\col{green}{${texNum(SPH_AREA1 / PI)}\\pi R^2}`, 440],
        ].map(([t, y]) => left(s, t, y, { size: 32 }));
        return { sp, S, eq, pole, labs, rows };
      },
      steps: [
        {
          say: 'The sphere of radius $R${R}, parametrized by the spherical angles $\\varphi${phi} and $\\theta${theta}. Equal steps in the angles don\'t give equal patches: the patch near the pole is pinched.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ along: 'v', duration: 1400 });
            await o.rows[0].write();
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
          },
        },
        {
          say: 'Integrate $\\varphi${phi} from zero to $\\pi${pi} and $\\theta${theta} all the way around. The inner integral of sine is two, so the area is $4\\pi R^2${four pi R squared}.',
          do: async (s, o) => {
            await o.rows[3].write();
            await o.rows[4].write();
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
        const sp = bowlSpace(s, { x: 705, size: 360 });
        const S = sp.surface(BOWL, { domain: { disk: R3 }, color: C.blue, opacity: 0.7, mesh: 8, res: 30, visible: false });
        const shadow = sp.region({ disk: R3 }, { color: C.yellow, opacity: 0.4, visible: false });
        const sLab = sp.label3d([0.3, -R3 - 0.1, 0], `\\text{shadow } ${texNum(SHADOW)}`, { size: 30, color: C.yellow, anchor: 'right', backing: true, visible: false });
        const rows = [
          ['\\col{blue}{\\vec N = \\langle -2x,\\ -2y,\\ 1\\rangle}', 70],
          ['\\col{blue}{|\\vec N| = \\sqrt{1 + 4x^2 + 4y^2}}', 145],
          ['A = \\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} \\sqrt{1 + 4r^2}\\;r\\,dr\\,d\\theta', 245],
          ['= 2\\pi\\cdot\\frac{1}{12}\\Big[(1 + 4r^2)^{3/2}\\Big]_0^{\\sqrt2}', 345],
          [`= \\frac{\\pi}{6}(${texNum(TOP27)} - 1) = \\col{green}{${texNum(PARA_A)}}`, 450],
        ].map(([t, y]) => left(s, t, y, { size: 32 }));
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
          },
        },
        {
          say: 'The shadow is a disk of radius $\\sqrt{2}${root two}, so go polar, and remember the extra $r${r}. Then substitute $u = 1 + 4r^2${u equals one plus four r squared}.',
          do: async (s, o) => {
            await o.shadow.fadeIn({ shift: [0, 0] });
            await o.rows[2].write();
            await o.rows[3].write();
          },
        },
        {
          say: 'That gives $\\frac{\\pi}{6}(27 - 1)${pi over six, times twenty-seven minus one}: thirteen pi over three. More than the shadow\'s two pi, because the surface tilts.',
          do: async (s, o) => {
            await o.rows[4].write();
            await o.sLab.fadeIn();
            await o.sp.orbit(55, 4500);
          },
        },
      ],
    },

    // lab
    {
      id: 'lab-surface-area',
      kind: 'lab',
      title: 'Surface area in the lab',
      say: 'The flux calculator also measures surface area. Compare the bowl with its shadow, then make the bowl taller.',
      prompt: 'The lab\u2019s **flux calculator** takes any parametrization $\\Phi(u, v)$ and works out $|\\Phi_u\\times\\Phi_v|$ and the surface area $\\iint_D |\\Phi_u\\times\\Phi_v|\\,du\\,dv$ for you.',
      tool: 'flux',
      hide: ['presets', 'notes', 'flip', 'arrows', 'normals', 'ambient', 'boundary'],
      example: {
        values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', 'sqrt(2)'], V: ['0', '2pi'], F: ['0', '0', '1'], flip: false },
        steps: [
          { note: 'The bowl $z = x^2 + y^2$ up to height $2$, in polar parameters. Its area is $\\frac{13\\pi}{3} \\approx 13.61$. The flux of the upward field $\\langle 0, 0, 1\\rangle$ only counts the shadow, the disk of area $2\\pi \\approx 6.28$: the tilt makes the difference.' },
          { note: 'Any surface works: the sphere of radius $2$ has area $16\\pi \\approx 50.27$.', values: { Phi: ['R sin u cos v', 'R sin u sin v', 'R cos u'], U: ['0', 'pi'], V: ['0', '2pi'] }, params: { R: 2 } },
        ],
      },
      task: {
        prompt: 'Back to the bowl $z = x^2 + y^2$. Find the area of the part **up to height $z = 6$**.',
        start: { values: { Phi: ['u cos v', 'u sin v', 'u^2'], U: ['0', 'sqrt(2)'], V: ['0', '2pi'] } },
        check(snap, h) {
          const r = snap.results;
          const P = snap.values.Phi ?? [];
          if (r.error) return r.error;
          if (typeof r.area !== 'number') return false;
          if (!h.sameExpr(P[2], `(${P[0]})^2 + (${P[1]})^2`, ['u', 'v'])) return 'Keep the surface on the bowl: $z$ must equal $x^2 + y^2$.';
          const target = (62 * Math.PI) / 3;
          if (h.near(r.area, target, 1e-4)) return true;
          return `The area is $${r.area.toFixed(3)}$. Make the bowl reach height $6$: the height is $u^2$, so how far does $u$ go? Keep $v$ all the way around.`;
        },
        hint: 'Only the $u$-range changes: the rim is where $u^2 = 6$.',
        solution: { values: { U: ['0', 'sqrt(6)'] }, note: 'With $0 \\le u \\le \\sqrt6$: $\\int_0^{2\\pi}\\!\\int_0^{\\sqrt6} u\\sqrt{1 + 4u^2}\\,du\\,dv = \\frac{\\pi}{6}\\big(25^{3/2} - 1\\big) = \\frac{62\\pi}{3} \\approx 64.93$.' },
        success: '**$\\frac{62\\pi}{3}$.** Three times the height gives almost five times the area: the bowl gets steeper as it rises, so each ring of the shadow stands for more and more surface.',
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
        `With $g = \\sqrt{x^2 + y^2}$: $g_x = \\frac{x}{\\sqrt{x^2+y^2}}$, $g_y = \\frac{y}{\\sqrt{x^2+y^2}}$, so $g_x^2 + g_y^2 = 1$ and $|\\vec N| = \\sqrt{1 + 1} = ${texNum(CONE_TILT)}$ everywhere.`,
        `The shadow is the disk $x^2 + y^2 \\le ${CONE_H * CONE_H}$, area $${texNum(CONE_SHADOW)}$. So $A = ${texNum(CONE_TILT)}\\cdot ${texNum(CONE_SHADOW)} = ${texNum(CONE_A)}$.`,
        `Check in polar: $\\int_0^{2\\pi}\\!\\int_0^{${CONE_H}} \\sqrt2\\,r\\,dr\\,d\\theta = \\sqrt2\\cdot 2\\pi\\cdot ${texNum(CONE_H * CONE_H / 2)} = ${texNum(CONE_A)}$. (Without the $\\sqrt2$ you'd have the shadow, $${texNum(CONE_SHADOW)}$.)`,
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
        const hot = S.patch(-0.6, -0.2, 0.25, 0.55, { color: C.purple, visible: false });
        const cold = S.patch(-0.6, -0.2, 1.2, 1.5, { color: C.purple, visible: false });
        const pin = (th, ph) => [Math.sin(ph) * Math.cos(th) * 1.05, Math.sin(ph) * Math.sin(th) * 1.05, Math.cos(ph) * 1.05];
        const hotL = sp.label3d(pin(-0.2, 0.4), `f \\approx ${Math.cos(0.4).toFixed(1)}`, { size: 30, anchor: 'right', backing: true, visible: false });
        const coldL = sp.label3d(pin(-0.2, 1.35), `f \\approx ${Math.cos(1.35).toFixed(1)}`, { size: 30, anchor: 'right', backing: true, visible: false });
        const r1 = left(s, 'f = z = \\cos\\varphi', 230);
        const r2 = left(s, 'dS = \\sin\\varphi\\,d\\varphi\\,d\\theta', 295);
        const r3 = left(s, '\\int_0^{2\\pi}\\!\\!\\int_0^{\\pi/2} \\cos\\varphi\\sin\\varphi\\,d\\varphi\\,d\\theta', 385);
        const r4 = left(s, `= 2\\pi\\cdot ${texNum(HEMI_INNER)} = \\col{green}{${texNum(HEMI)}}`, 480);
        return { card, sp, S, hot, cold, hotL, coldL, r1, r2, r3, r4 };
      },
      steps: [
        {
          say: 'Now weight each patch by a function $f${f}. If $f${f} is the density of a thin metal sheet, this adds up its mass: heavy patches count more.',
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
            await o.r1.write();
            await o.r2.write();
          },
        },
        {
          say: 'The inner integral is one half, and the outer one multiplies by two pi. The answer is $\\pi${pi}.',
          do: async (s, o) => {
            await o.r3.write();
            await o.r4.write();
            await o.sp.orbit(50, 4000);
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
        const r1 = left(s, '\\Phi(\\theta, z) = \\langle 2\\cos\\theta,\\ 2\\sin\\theta,\\ z\\rangle', 80, { size: 32 });
        const r2 = left(s, '\\Phi_\\theta \\times \\Phi_z = \\langle 2\\cos\\theta,\\ 2\\sin\\theta,\\ 0\\rangle', 160, { size: 30 });
        const r3 = left(s, `|\\vec N| = ${CYL_N}`, 230, { color: C.purple });
        const r4 = left(s, `x^2 + y^2 = ${CYL_F} \\text{ on } S`, 305);
        const r5 = left(s, '\\iint_S (x^2 + y^2)\\,dS', 385, { size: 32 });
        const r6 = left(s, `= \\int_0^{2\\pi}\\!\\!\\int_0^{${CYL_H}} ${CYL_F}\\cdot ${CYL_N}\\,dz\\,d\\theta = \\col{green}{${texNum(CYL_I)}}`, 475, { size: 32 });
        return { sp, S, ns, nv, nl, r1, r2, r3, r4, r5, r6 };
      },
      steps: [
        {
          say: 'Integrate $x^2 + y^2${x squared plus y squared} over the cylinder of radius two, from height zero to three. On the cylinder, $x^2 + y^2${x squared plus y squared} is just four.',
          do: async (s, o) => {
            await o.sp.draw();
            await o.S.grow({ duration: 1200 });
            await o.r1.write();
            await o.r4.write();
          },
        },
        {
          say: 'Parametrize by $\\theta${theta} and $z${z}. The normal points straight out from the axis, and its length is the radius: two.',
          do: async (s, o) => {
            await o.r2.write();
            await o.ns.draw({ lag: 40 });
            await s.all(o.nv.grow(), o.nl.fadeIn({ delay: 500 }), o.r3.write());
          },
        },
        {
          say: 'So the integrand is four times two, a constant, over a rectangle of area two pi by three. Forty-eight pi.',
          do: async (s, o) => {
            await o.r5.write();
            await o.r6.write();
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
      prompt: 'For $\\Phi(u,v) = \\langle u,\\ v,\\ 3 - u - v\\rangle$ over $0 \\le u \\le 1$, $0 \\le v \\le 1$: fill in the normal, its length and the area (exact values: `sqrt(…)` works).',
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
        `$\\Phi_u = \\langle 1, 0, -1\\rangle$, $\\Phi_v = \\langle 0, 1, -1\\rangle$, so $\\Phi_u\\times\\Phi_v = ${texVecInt(PL_N)}$.`,
        `Its length is $\\sqrt{1 + 1 + 1} = ${texNum(PL_LEN)}$, the same everywhere: a plane tilts the same amount at every point.`,
        `So the area is $${texNum(PL_LEN)}\\cdot 1 = ${texNum(PL_A)}$, about $1.73$ times the unit-square shadow.`,
      ],
    },

    // 8
    {
      id: 'mistake-shadow',
      title: 'The trap: integrating over the shadow',
      scene(s) {
        const sp = bowlSpace(s, { x: 705, size: 360 });
        const S = sp.surface(BOWL, { domain: { disk: R3 }, color: C.blue, opacity: 0.45, mesh: 8, res: 30, visible: false });
        const shadow = sp.region({ disk: R3 }, { color: C.yellow, opacity: 0.35, visible: false });
        const d = 0.3;
        const inBox = [-d / 2, d / 2, -d / 2, d / 2];
        const outBox = [-1.0 - d, -1.0, -d / 2, d / 2];
        const pIn = S.patch(...inBox, { color: C.green, visible: false });
        const pOut = S.patch(...outBox, { color: C.green, visible: false });
        const sIn = sp.region(inBox, { color: C.orange, opacity: 0.7, z: 0.01, visible: false });
        const sOut = sp.region(outBox, { color: C.orange, opacity: 0.7, z: 0.01, visible: false });
        const lIn = sp.label3d([0, 0, 0.45], `\\times ${T_IN.toFixed(1)}`, { size: 30, color: C.green, anchor: 'left', backing: true, visible: false });
        const lOut = sp.label3d([-1.15, 0, BOWL(1.15, 0) + 0.25], `\\times ${T_OUT.toFixed(1)}`, { size: 30, color: C.green, anchor: 'left', backing: true, visible: false });
        const wrong = left(s, `\\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} r\\,dr\\,d\\theta = ${texNum(SHADOW)}`, 110, { color: C.yellow, size: 34 });
        const note = left(s, '\\text{= the shadow\'s area}', 190, { size: 30, color: C.yellow });
        const right = left(s, `\\int_0^{2\\pi}\\!\\!\\int_0^{\\sqrt2} \\part{t}{\\sqrt{1 + 4r^2}}\\,r\\,dr\\,d\\theta = \\col{green}{${texNum(PARA_A)}}`, 310, { size: 30 });
        const tf = left(s, `\\text{tilt: } ${texNum(T_IN)} \\text{ at the bottom, } ${texNum(T_RIM)} \\text{ at the rim}`, 400, { size: 30 });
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
      say: 'Quick question about orientation.',
      prompt: 'If you replace $\\vec N = \\Phi_u\\times\\Phi_v$ by $-\\vec N$ (the opposite orientation, e.g. by swapping $u$ and $v$), what happens to $\\iint_S f\\,dS$?',
      answer: { type: 'choice', value: 'same' },
      choices: [
        { id: 'same', label: 'It stays the same', why: 'Right: $dS = |\\vec N|\\,du\\,dv$ uses only the length, and $|-\\vec N| = |\\vec N|$.' },
        { id: 'negates', label: 'It changes sign', why: 'That happens for flux integrals $\\iint_S \\vec F\\cdot d\\vec S$, which use $\\vec N$ itself. Coming in chapter 5.' },
        { id: 'zero', label: 'It becomes zero', why: 'Nothing cancels: you compute with one parametrization, and every patch still has positive area.' },
        { id: 'depends', label: 'It depends on $f$', why: 'The factor $|\\vec N|$ is the same for both orientations, whatever $f$ is.' },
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
          say: 'You know the standard ones: $R^2\\sin\\varphi${R squared sine phi} on a sphere, $R${R} on a cylinder, and $\\sqrt{1 + g_x^2 + g_y^2}${root of one plus g x squared plus g y squared} on a graph, never smaller than the shadow.',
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
